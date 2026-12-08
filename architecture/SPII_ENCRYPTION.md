# SPII client-side encryption

## Decision

Doug V2 encrypts new SPII file contents in the browser with Web Crypto AES-256-GCM before any file bytes are sent to Supabase. The implementation uses standard cryptographic primitives; it does not define a custom cipher. General and PII uploads keep their existing storage flow. V1 and older SPII objects remain provider-encrypted at rest and are explicitly marked as legacy until the user migrates them.

## Key hierarchy

```text
User passphrase --PBKDF2-HMAC-SHA-256 (600,000 rounds, unique salt)--> passphrase KEK
                                                                         |
Recovery code --random 256-bit AES-GCM key-------------------------------+--> wrapped random vault root key
                                                                                     |
                                  HKDF-SHA-256(root, per-document random salt + owner/document IDs)
                                                                                     |
                                                                            AES-GCM wrapping key
                                                                                     |
                                                               wraps fresh random per-file 256-bit DEK
                                                                                     |
                                                        AES-256-GCM encrypts file content with that DEK
```

The passphrase and recovery code never go to Supabase. Doug stores the wrapped vault key, the wrapped per-file keys, salts/IVs, encrypted file bytes, and ordinary document metadata. The recovery code is random and shown once after vault setup; it is not a knowledge question and cannot be resent. Recovery uses the code to unwrap the same vault key and replace the passphrase wrapper. It does not recover or reveal the old passphrase.

## AES-GCM invariants

- Use the browser Web Crypto API only from the HTTPS application (localhost is permitted for development).
- Generate every key, salt, and IV with `crypto.getRandomValues`; never use `Math.random`.
- Each file has its own random 256-bit data-encryption key. The content and wrapped key use separate fresh 96-bit IVs, and both use a 128-bit authentication tag.
- A file key is wrapped under a per-document AES key derived with HKDF-SHA-256 from the random vault root and a random per-document salt. Derivation info binds the key to the authenticated owner and immutable document UUID. AES-GCM additional authenticated data separately binds file bytes and wrapped keys to the owner/document and purpose. Copying ciphertext or metadata to another record therefore fails authentication.
- AAD is not secret. File names, categories, sensitivity, MIME type, byte size, and dates remain visible to Doug/Supabase; only file contents are encrypted in this slice.
- Never retry encryption with a reused `(AES key, IV)` pair. Re-encrypt a retry with a newly generated file key and IVs. File and key authentication failures must fail closed.
- Keep passphrases, recovery code, plaintext, and unwrapped keys out of logs, analytics, URLs, local storage, IndexedDB, and server requests. Keep the non-extractable vault root key in tab memory only; lock it after 15 minutes without interaction and on sign-out/navigation.
- AES-GCM adds a 16-byte tag, included in the private bucket's size limit. The upload must not fall back to plaintext if encryption, vault unlock, migration, or storage fails.

## Recovery and data lifecycle

- A recovery code must be downloaded or safely copied and acknowledged before the first SPII upload can proceed.
- Supabase Auth password reset does not reset the encryption passphrase. A reset requires the offline recovery code and a new passphrase.
- Loss of both passphrase and recovery code means the encrypted content is unrecoverable. Account support cannot bypass this.
- Existing SPII documents have `encryption_version = 0`, remain downloadable as legacy records, and are labeled “Legacy · storage only”. No server-side process can convert those records without a user unlocking/creating the client vault; migration UX must be a separate explicit operation.
- Account deletion removes the vault row and document objects/metadata according to the account deletion workflow. Backups and retention must be evaluated before claiming complete erasure.

## Rollout sequence

1. Review this threat boundary and the code in `src/modules/documents/security/client-vault.js`.
2. Apply `supabase/migrations/202612080001_client_side_spii_encryption.sql` to the intended Supabase project before deploying the UI. The migration is additive and preserves existing records.
3. Run the project lint/build and security-focused checks in the repository workflow, including decrypt/tamper, metadata substitution, wrong passphrase, recovery/reset, migration, and cross-account cases. These checks are required before enabling production SPII use.
4. Deploy to a private preview first. Verify fresh upload, direct bucket contents, download, recovery, lock, and old-record labeling with non-sensitive sample files.
5. Only then promote the feature to production and update privacy/product copy. Do not use real SPII files during preview verification.

## Limits

This protects stored file contents against access to Supabase Storage/database data without the user's passphrase or recovery code. It does not protect against a compromised browser/device, malicious JavaScript delivered by the application origin, screenshots/copies made after decryption, account takeover combined with a user-unlocked vault, or exposed plaintext metadata. Doug's live app must not advertise zero-knowledge or end-to-end encryption without a separate threat-model and security review.

