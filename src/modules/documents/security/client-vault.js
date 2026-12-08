/**
 * Browser-only encryption primitives for Doug's optional SPII vault.
 *
 * File content is encrypted before it is sent to Supabase. The passphrase and
 * recovery code never leave this module's caller; only wrapped keys and
 * ciphertext are persisted. This module must only be imported by client code.
 */

const VAULT_VERSION = 1;
const AES_KEY_BITS = 256;
const AES_GCM_TAG_BITS = 128;
const GCM_IV_BYTES = 12;
const KDF_SALT_BYTES = 16;
const KEY_BYTES = 32;
const PBKDF2_ITERATIONS = 600_000;
const encoder = new TextEncoder();

function cryptoApi() {
  if (!globalThis.isSecureContext || !globalThis.crypto?.subtle) {
    throw new Error("Doug's encrypted vault requires a secure browser context.");
  }
  return globalThis.crypto;
}

function randomBytes(length) {
  return cryptoApi().getRandomValues(new Uint8Array(length));
}

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
}

function fromBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/u.test(value)) {
    throw new Error("Invalid encrypted-vault data.");
  }
  const padded = value.replaceAll("-", "+").replaceAll("_", "/")
    + "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function aad(...parts) {
  // Domain separation makes wrapped vault keys, file keys, and file contents
  // non-interchangeable, and binds each envelope to its owner and document.
  return encoder.encode(["Doug", `v${VAULT_VERSION}`, ...parts].join("\u0000"));
}

async function derivePassphraseKey(passphrase, salt) {
  if (typeof passphrase !== "string" || passphrase.length < 14 || passphrase.length > 256) {
    throw new Error("Use a passphrase between 14 and 256 characters.");
  }
  const material = await cryptoApi().subtle.importKey(
    "raw", encoder.encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"],
  );
  return cryptoApi().subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS },
    material,
    { name: "AES-GCM", length: AES_KEY_BITS },
    false,
    ["encrypt", "decrypt"],
  );
}

async function importAesKey(rawKey, extractable = false) {
  return cryptoApi().subtle.importKey(
    "raw", rawKey, { name: "AES-GCM", length: AES_KEY_BITS }, extractable, ["encrypt", "decrypt"],
  );
}

async function importVaultKey(rawKey) {
  // HKDF key material is non-extractable and can only derive document keys.
  return cryptoApi().subtle.importKey("raw", rawKey, "HKDF", false, ["deriveKey"]);
}

async function sealRawKey(rawKey, wrappingKey, additionalData) {
  const iv = randomBytes(GCM_IV_BYTES);
  const ciphertext = await cryptoApi().subtle.encrypt(
    { name: "AES-GCM", iv, additionalData, tagLength: AES_GCM_TAG_BITS }, wrappingKey, rawKey,
  );
  return { iv: toBase64Url(iv), ciphertext: toBase64Url(new Uint8Array(ciphertext)) };
}

async function openRawKey(envelope, wrappingKey, additionalData) {
  const raw = await cryptoApi().subtle.decrypt(
    {
      name: "AES-GCM",
      iv: fromBase64Url(envelope.iv),
      additionalData,
      tagLength: AES_GCM_TAG_BITS,
    },
    wrappingKey,
    fromBase64Url(envelope.ciphertext),
  );
  if (raw.byteLength !== KEY_BYTES) throw new Error("Invalid encrypted-vault key length.");
  return new Uint8Array(raw);
}

/** Create a random vault key wrapped independently by a passphrase and recovery code. */
export async function createClientVault(passphrase, ownerId) {
  const vaultKeyBytes = randomBytes(KEY_BYTES);
  const recoveryBytes = randomBytes(KEY_BYTES);
  const salt = randomBytes(KDF_SALT_BYTES);
  try {
    const passphraseKey = await derivePassphraseKey(passphrase, salt);
    const recoveryKey = await importAesKey(recoveryBytes);
    const passphraseEnvelope = await sealRawKey(vaultKeyBytes, passphraseKey, aad("vault-key", ownerId, "passphrase"));
    const recoveryEnvelope = await sealRawKey(vaultKeyBytes, recoveryKey, aad("vault-key", ownerId, "recovery"));
    const vaultKey = await importVaultKey(vaultKeyBytes);
    return {
      vaultKey,
      recoveryCode: toBase64Url(recoveryBytes),
      record: {
        version: VAULT_VERSION,
        kdf: "PBKDF2-HMAC-SHA-256",
        kdf_iterations: PBKDF2_ITERATIONS,
        kdf_salt: toBase64Url(salt),
        passphrase_iv: passphraseEnvelope.iv,
        wrapped_vault_key: passphraseEnvelope.ciphertext,
        recovery_iv: recoveryEnvelope.iv,
        recovery_wrapped_vault_key: recoveryEnvelope.ciphertext,
      },
    };
  } finally {
    vaultKeyBytes.fill(0);
    recoveryBytes.fill(0);
  }
}

/** Unlock an existing vault. Authentication failures intentionally share one message. */
export async function unlockClientVault(passphrase, record, ownerId) {
  if (record?.version !== VAULT_VERSION || record?.kdf !== "PBKDF2-HMAC-SHA-256"
    || record?.kdf_iterations !== PBKDF2_ITERATIONS) {
    throw new Error("This vault version is not supported by this Doug build.");
  }
  const salt = fromBase64Url(record.kdf_salt);
  if (salt.length !== KDF_SALT_BYTES) throw new Error("Invalid encrypted-vault data.");
  const wrappingKey = await derivePassphraseKey(passphrase, salt);
  let rawKey;
  try {
    rawKey = await openRawKey(
      { iv: record.passphrase_iv, ciphertext: record.wrapped_vault_key },
      wrappingKey,
      aad("vault-key", ownerId, "passphrase"),
    );
    return await importVaultKey(rawKey);
  } catch {
    throw new Error("Passphrase was not accepted, or the encrypted-vault data is damaged.");
  } finally {
    rawKey?.fill(0);
  }
}

/** Recover the vault with the one-time recovery code and replace its passphrase wrapper. */
export async function resetClientVaultPassphrase(recoveryCode, newPassphrase, record, ownerId) {
  if (record?.version !== VAULT_VERSION) throw new Error("This vault version is not supported.");
  const recoveryBytes = fromBase64Url(recoveryCode.trim());
  if (recoveryBytes.length !== KEY_BYTES) throw new Error("The recovery code is invalid.");
  const salt = randomBytes(KDF_SALT_BYTES);
  let rawKey;
  try {
    const recoveryKey = await importAesKey(recoveryBytes);
    const wrappingKey = await derivePassphraseKey(newPassphrase, salt);
    rawKey = await openRawKey(
      { iv: record.recovery_iv, ciphertext: record.recovery_wrapped_vault_key },
      recoveryKey,
      aad("vault-key", ownerId, "recovery"),
    );
    const envelope = await sealRawKey(rawKey, wrappingKey, aad("vault-key", ownerId, "passphrase"));
    const vaultKey = await importVaultKey(rawKey);
    return {
      vaultKey,
      record: {
        ...record,
        kdf_salt: toBase64Url(salt),
        passphrase_iv: envelope.iv,
        wrapped_vault_key: envelope.ciphertext,
      },
    };
  } catch {
    throw new Error("Recovery code was not accepted, or encrypted-vault data is damaged.");
  } finally {
    rawKey?.fill(0);
    recoveryBytes.fill(0);
  }
}

async function deriveDocumentWrappingKey(vaultKey, ownerId, documentId, salt) {
  return cryptoApi().subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt,
      info: aad("document-key-wrap", ownerId, documentId),
    },
    vaultKey,
    { name: "AES-GCM", length: AES_KEY_BITS },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Encrypt a file and wrap its unique data key before returning any upload bytes. */
export async function encryptDocument(file, vaultKey, ownerId, documentId) {
  const dataKeyBytes = randomBytes(KEY_BYTES);
  const contentIv = randomBytes(GCM_IV_BYTES);
  const wrappingSalt = randomBytes(KDF_SALT_BYTES);
  const wrappingIv = randomBytes(GCM_IV_BYTES);
  let plaintext;
  try {
    const dataKey = await importAesKey(dataKeyBytes);
    plaintext = await file.arrayBuffer();
    const encryptedContent = await cryptoApi().subtle.encrypt(
      {
        name: "AES-GCM",
        iv: contentIv,
        additionalData: aad("document-content", ownerId, documentId),
        tagLength: AES_GCM_TAG_BITS,
      },
      dataKey,
      plaintext,
    );
    // HKDF derives a unique wrapping key from the non-extractable vault key
    // and this document's random salt plus immutable owner/document IDs.
    const wrappingKey = await deriveDocumentWrappingKey(vaultKey, ownerId, documentId, wrappingSalt);
    const wrappedDataKey = await cryptoApi().subtle.encrypt(
      {
        name: "AES-GCM",
        iv: wrappingIv,
        additionalData: aad("document-key", ownerId, documentId),
        tagLength: AES_GCM_TAG_BITS,
      },
      wrappingKey,
      dataKeyBytes,
    );
    return {
      ciphertext: new Blob([encryptedContent], { type: "application/octet-stream" }),
      metadata: {
        encryption_version: VAULT_VERSION,
        content_iv: toBase64Url(contentIv),
        key_wrap_salt: toBase64Url(wrappingSalt),
        key_wrap_iv: toBase64Url(wrappingIv),
        wrapped_document_key: toBase64Url(new Uint8Array(wrappedDataKey)),
      },
    };
  } finally {
    dataKeyBytes.fill(0);
    if (plaintext) new Uint8Array(plaintext).fill(0);
  }
}

/** Authenticate and decrypt one SPII file; tampering or metadata swapping fails closed. */
export async function decryptDocument(ciphertext, metadata, vaultKey, ownerId, documentId, mimeType) {
  if (metadata?.encryption_version !== VAULT_VERSION) {
    throw new Error("This document encryption version is not supported.");
  }
  const salt = fromBase64Url(metadata.key_wrap_salt);
  if (salt.length !== KDF_SALT_BYTES) throw new Error("Invalid encrypted-document data.");
  const wrappingKey = await deriveDocumentWrappingKey(vaultKey, ownerId, documentId, salt);
  let dataKeyBytes;
  let plaintext;
  try {
    dataKeyBytes = new Uint8Array(await cryptoApi().subtle.decrypt(
      {
        name: "AES-GCM",
        iv: fromBase64Url(metadata.key_wrap_iv),
        additionalData: aad("document-key", ownerId, documentId),
        tagLength: AES_GCM_TAG_BITS,
      },
      wrappingKey,
      fromBase64Url(metadata.wrapped_document_key),
    ));
    if (dataKeyBytes.length !== KEY_BYTES) throw new Error("Invalid encrypted-document key length.");
    const dataKey = await importAesKey(dataKeyBytes);
    const encryptedBytes = await ciphertext.arrayBuffer();
    plaintext = await cryptoApi().subtle.decrypt(
      {
        name: "AES-GCM",
        iv: fromBase64Url(metadata.content_iv),
        additionalData: aad("document-content", ownerId, documentId),
        tagLength: AES_GCM_TAG_BITS,
      },
      dataKey,
      encryptedBytes,
    );
    const file = new Blob([plaintext], { type: mimeType || "application/octet-stream" });
    new Uint8Array(plaintext).fill(0);
    plaintext = null;
    return file;
  } catch {
    throw new Error("Decryption failed. The file or its encryption metadata may be damaged.");
  } finally {
    dataKeyBytes?.fill(0);
    if (plaintext) new Uint8Array(plaintext).fill(0);
  }
}

/** Export a newly generated recovery code as a local text download. */
export function downloadRecoveryCode(code) {
  const blob = new Blob([
    "Doug SPII vault recovery code\n\n",
    `${code}\n\n`,
    "Keep this code offline and separate from your Doug login. Anyone with this code and access to your account can reset your vault passphrase. Doug cannot resend it.\n",
  ], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = globalThis.document.createElement("a");
  link.href = url;
  link.download = "doug-vault-recovery-code.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const CLIENT_VAULT_VERSION = VAULT_VERSION;

