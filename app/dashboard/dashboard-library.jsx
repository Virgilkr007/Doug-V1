"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowDownAZ,
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpNarrowWide,
  Check,
  FileText,
  FolderOpen,
  LockKeyhole,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Download,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "../../src/infrastructure/supabase/browser";
import DougLogo from "../../src/presentation/components/doug-logo";
import ThemeToggle from "../../src/presentation/components/theme-toggle";
import {
  createClientVault,
  decryptDocument as decryptSpIiDocument,
  downloadRecoveryCode,
  encryptDocument as encryptSpIiDocument,
  resetClientVaultPassphrase,
  unlockClientVault,
} from "../../src/modules/documents/security/client-vault";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Housing", "Work", "Legal", "Awards", "Family", "Other"];
const SENSITIVITY_GROUPS = [
  { value: "General", description: "Everyday records", Icon: FileText },
  { value: "PII", description: "Personal identifying information", Icon: ShieldCheck },
  { value: "SPII", description: "Highly sensitive personal information", Icon: LockKeyhole },
];
const SENSITIVITY_FILTERS = [
  { value: "All", label: "All documents" },
  { value: "General", label: "General" },
  { value: "PII", label: "PII" },
  { value: "SPII", label: "SPII" },
];
const SORT_OPTIONS = [
  { value: "newest", label: "Newest first", Icon: ArrowDownWideNarrow },
  { value: "oldest", label: "Oldest first", Icon: ArrowUpNarrowWide },
  { value: "name", label: "Name A–Z", Icon: ArrowDownAZ },
];

const normalizeSensitivity = (value) => value === "Regular" ? "General" : value;
const formatBytes = (bytes) => bytes < 1024 * 1024
  ? `${Math.max(1, Math.round(bytes / 1024))} KB`
  : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const formatDate = (value) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));

/** Owns browser-side private storage actions; all reads and writes remain subject to Supabase RLS. */
export default function DashboardLibrary({ email, userId, initialDocuments, initialError, signOutAction }) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sensitivity, setSensitivity] = useState("");
  const [sensitivityFilter, setSensitivityFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadStep, setUploadStep] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialError);
  const [vaultRecord, setVaultRecord] = useState(null);
  const [vaultLoading, setVaultLoading] = useState(true);
  const [vaultUnavailable, setVaultUnavailable] = useState(false);
  const [vaultKey, setVaultKey] = useState(null);
  const [vaultMode, setVaultMode] = useState("unlock");
  const [vaultPassphrase, setVaultPassphrase] = useState("");
  const [vaultPassphraseConfirm, setVaultPassphraseConfirm] = useState("");
  const [vaultRecoveryCode, setVaultRecoveryCode] = useState("");
  const [pendingRecoveryCode, setPendingRecoveryCode] = useState("");
  const [recoveryCodeSaved, setRecoveryCodeSaved] = useState(false);
  const lastVaultActivity = useRef(0);
  const fileRef = useRef(null);

  useEffect(() => {
    let active = true;
    createSupabaseBrowserClient()
      .from("document_vaults")
      .select("owner_id,version,kdf,kdf_iterations,kdf_salt,passphrase_iv,wrapped_vault_key,recovery_iv,recovery_wrapped_vault_key")
      .eq("owner_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error && error.code !== "PGRST116") {
          setVaultUnavailable(true);
          setMessage("SPII vault setup is not available yet. Apply the encrypted-vault Supabase migration first.");
        }
        setVaultRecord(data || null);
        setVaultLoading(false);
      }).catch(() => {
        if (!active) return;
        setVaultUnavailable(true);
        setVaultLoading(false);
        setMessage("Could not check SPII vault status. Refresh and try again.");
      });
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    if (!vaultKey) return undefined;
    const markActive = () => { lastVaultActivity.current = Date.now(); };
    const lockIfIdle = window.setInterval(() => {
      if (Date.now() - lastVaultActivity.current >= 15 * 60 * 1000) {
        setVaultKey(null);
        setMessage("SPII vault locked after 15 minutes of inactivity.");
      }
    }, 60_000);
    window.addEventListener("pointerdown", markActive);
    window.addEventListener("keydown", markActive);
    window.addEventListener("touchstart", markActive);
    return () => {
      window.clearInterval(lockIfIdle);
      window.removeEventListener("pointerdown", markActive);
      window.removeEventListener("keydown", markActive);
      window.removeEventListener("touchstart", markActive);
    };
  }, [vaultKey]);

  /** Create the random vault key locally and persist only its wrapped envelopes. */
  async function setupVault() {
    if (vaultPassphrase !== vaultPassphraseConfirm) {
      setMessage("The vault passphrases do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const created = await createClientVault(vaultPassphrase, userId);
      const { data, error } = await createSupabaseBrowserClient()
        .from("document_vaults")
        .insert({ owner_id: userId, ...created.record })
        .select("owner_id,version,kdf,kdf_iterations,kdf_salt,passphrase_iv,wrapped_vault_key,recovery_iv,recovery_wrapped_vault_key")
        .single();
      if (error) throw error;
      setVaultRecord(data);
      setVaultKey(created.vaultKey);
      lastVaultActivity.current = Date.now();
      setPendingRecoveryCode(created.recoveryCode);
      setRecoveryCodeSaved(false);
      setVaultPassphrase("");
      setVaultPassphraseConfirm("");
      setMessage("Vault created. Save the recovery code before uploading SPII.");
    } catch (error) {
      setMessage(error.message || "Could not create the encrypted vault.");
    } finally {
      setBusy(false);
    }
  }

  /** Unlock only in this tab; neither the passphrase nor the key is persisted. */
  async function unlockVault() {
    setBusy(true);
    setMessage("");
    try {
      const key = await unlockClientVault(vaultPassphrase, vaultRecord, userId);
      setVaultKey(key);
      setVaultPassphrase("");
      lastVaultActivity.current = Date.now();
      setMessage("SPII vault unlocked for this tab.");
    } catch (error) {
      setMessage(error.message || "Could not unlock the SPII vault.");
    } finally {
      setBusy(false);
    }
  }

  /** Use the offline recovery code to wrap the same vault key with a new passphrase. */
  async function recoverVault() {
    if (vaultPassphrase !== vaultPassphraseConfirm) {
      setMessage("The new vault passphrases do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const recovered = await resetClientVaultPassphrase(vaultRecoveryCode, vaultPassphrase, vaultRecord, userId);
      const { error } = await createSupabaseBrowserClient()
        .from("document_vaults")
        .update({
          kdf_salt: recovered.record.kdf_salt,
          passphrase_iv: recovered.record.passphrase_iv,
          wrapped_vault_key: recovered.record.wrapped_vault_key,
          updated_at: new Date().toISOString(),
        })
        .eq("owner_id", userId);
      if (error) throw error;
      setVaultRecord({ ...recovered.record, owner_id: userId });
      setVaultKey(recovered.vaultKey);
      setVaultPassphrase("");
      setVaultPassphraseConfirm("");
      setVaultRecoveryCode("");
      setVaultMode("unlock");
      lastVaultActivity.current = Date.now();
      setMessage("Passphrase reset. Your recovery code remains unchanged.");
    } catch (error) {
      setMessage(error.message || "Vault recovery failed.");
    } finally {
      setBusy(false);
    }
  }

  /** Validate dropped or selected content before keeping it in the upload staging area. */
  function stageFile(file) {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setMessage("Choose a PDF, PNG, JPG, or WebP file.");
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      setMessage("Choose a file larger than 0 bytes and no larger than 20 MB.");
      return;
    }
    setSelectedFile(file);
    setCategory("");
    setSensitivity("");
    setUploadStep(1);
    setMessage("");
  }

  /** Clear the staged browser file and require its classification to be entered again. */
  function clearStagedFile() {
    setSelectedFile(null);
    setCategory("");
    setSensitivity("");
    setUploadStep(0);
    if (fileRef.current) fileRef.current.value = "";
  }

  /** Save the private object first, then its searchable metadata; undo the object if indexing fails. */
  async function uploadFile() {
    if (!selectedFile || !category || !sensitivity || busy) return;
    if (sensitivity === "SPII" && (!vaultRecord || !vaultKey || (pendingRecoveryCode && !recoveryCodeSaved))) {
      setMessage("Set up and unlock your SPII vault, then save its recovery code before uploading.");
      return;
    }
    setBusy(true);
    setMessage("");
    let storagePath = "";

    try {
      const supabase = createSupabaseBrowserClient();
      const documentId = crypto.randomUUID();
      const extension = selectedFile.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 10) || "bin";
      const encrypted = sensitivity === "SPII"
        ? await encryptSpIiDocument(selectedFile, vaultKey, userId, documentId)
        : null;
      const uploadObject = encrypted?.ciphertext || selectedFile;
      storagePath = `${userId}/${documentId}${encrypted ? "" : `.${extension}`}`;
      const { error: storageError } = await supabase.storage
        .from("doug-documents")
        .upload(storagePath, uploadObject, {
          contentType: encrypted ? "application/octet-stream" : selectedFile.type,
          upsert: false,
        });
      if (storageError) throw storageError;

      const { data, error: rowError } = await supabase
        .from("documents")
        .insert({
          id: documentId,
          owner_id: userId,
          name: selectedFile.name.slice(0, 255),
          category,
          sensitivity,
          mime_type: selectedFile.type,
          size_bytes: selectedFile.size,
          storage_path: storagePath,
          encryption_version: encrypted?.metadata.encryption_version || 0,
          content_iv: encrypted?.metadata.content_iv || null,
          key_wrap_salt: encrypted?.metadata.key_wrap_salt || null,
          key_wrap_iv: encrypted?.metadata.key_wrap_iv || null,
          wrapped_document_key: encrypted?.metadata.wrapped_document_key || null,
        })
        .select("id,name,category,sensitivity,mime_type,size_bytes,created_at,storage_path,encryption_version,content_iv,key_wrap_salt,key_wrap_iv,wrapped_document_key")
        .single();

      if (rowError) {
        await supabase.storage.from("doug-documents").remove([storagePath]);
        throw rowError;
      }

      setDocuments((rows) => [data, ...rows]);
      clearStagedFile();
      setMessage(encrypted
        ? "SPII document encrypted on this device and added to your private library."
        : "Document added to your private library.");
    } catch (error) {
      setMessage(error.message || "Upload failed. Your file is still staged so you can retry or adjust its details.");
    } finally {
      setBusy(false);
    }
  }

  /** Download through the authenticated private bucket rather than creating a public URL. */
  async function downloadDocument(document) {
    setMessage("");
    if (document.encryption_version === 1 && !vaultKey) {
      setVaultMode("unlock");
      setMessage("Unlock the SPII vault before downloading this encrypted document.");
      return;
    }
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.storage.from("doug-documents").download(document.storage_path);
      if (error) throw error;
      const downloadable = document.encryption_version === 1
        ? await decryptSpIiDocument(data, document, vaultKey, userId, document.id, document.mime_type)
        : data;
      const link = window.document.createElement("a");
      const objectUrl = URL.createObjectURL(downloadable);
      link.href = objectUrl;
      link.download = document.name;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setMessage(error.message || "Download failed. Your private file may not be available right now.");
    }
  }

  /** Remove both the stored object and its owner-scoped metadata row. */
  async function deleteDocument(document) {
    if (!window.confirm(`Delete “${document.name}” permanently?`)) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: storageError } = await supabase.storage.from("doug-documents").remove([document.storage_path]);
      if (storageError) throw storageError;
      const { error: rowError } = await supabase.from("documents").delete().eq("id", document.id);
      if (rowError) throw rowError;
      setDocuments((rows) => rows.filter((row) => row.id !== document.id));
      setMessage("Document deleted.");
    } catch {
      setMessage("Delete was not completed. Refresh the page before retrying.");
    } finally {
      setBusy(false);
    }
  }

  /** Normalize records created during the short-lived Regular label migration. */
  const counts = useMemo(() => ({
    All: documents.length,
    General: documents.filter((doc) => normalizeSensitivity(doc.sensitivity) === "General").length,
    PII: documents.filter((doc) => normalizeSensitivity(doc.sensitivity) === "PII").length,
    SPII: documents.filter((doc) => normalizeSensitivity(doc.sensitivity) === "SPII").length,
  }), [documents]);

  /** Apply the chosen sensitivity filter and text search before sorting the result set. */
  const visibleDocuments = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return documents
      .filter((doc) => sensitivityFilter === "All" || normalizeSensitivity(doc.sensitivity) === sensitivityFilter)
      .filter((doc) => `${doc.name} ${doc.category} ${normalizeSensitivity(doc.sensitivity)}`.toLowerCase().includes(normalizedQuery))
      .sort((left, right) => {
        if (sortBy === "name") return left.name.localeCompare(right.name, undefined, { sensitivity: "base" });
        const dateDifference = new Date(left.created_at).getTime() - new Date(right.created_at).getTime();
        return sortBy === "oldest" ? dateDifference : -dateDifference;
      });
  }, [documents, query, sensitivityFilter, sortBy]);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    stageFile(event.dataTransfer.files?.[0]);
  }

  return <main className="app-frame min-h-screen">
    <header className="surface sticky top-0 z-10 border-x-0 border-t-0">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="no-underline"><DougLogo/></Link>
        <div className="flex items-center gap-3">
          <ThemeToggle/>
          <span className="muted hidden text-xs sm:block">{email}</span>
          <form action={signOutAction}>
            <button className="surface flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"><LogOut size={14}/> Sign out</button>
          </form>
        </div>
      </div>
    </header>

    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="muted mb-2 text-[10px] font-bold uppercase tracking-[.16em]">Your private library</p>
          <h1 className="m-0 text-[34px] font-semibold tracking-[-.05em]">Your documents</h1>
          <p className="muted mb-0 mt-2 text-sm">Your important records, in one place.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl soft-fill px-3 py-2 text-xs font-medium brand-text"><ShieldCheck size={15}/> Private storage</div>
      </div>

      {message && <p role="status" className="mt-6 rounded-xl soft-fill p-3 text-sm brand-text">{message}</p>}

      <section aria-labelledby="vault-heading" className="surface mt-7 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="muted mb-2 text-[10px] font-bold uppercase tracking-[.16em]">SPII protection</p>
            <h2 id="vault-heading" className="m-0 text-base font-semibold">Client-side encrypted vault</h2>
            <p className="muted mb-0 mt-1 max-w-2xl text-xs leading-5">
              SPII file contents are encrypted in this browser before upload. Doug stores the encrypted bytes and key envelopes;
              filenames, categories, sensitivity labels, sizes, and dates remain visible to the service.
            </p>
          </div>
          {vaultKey && <button
            type="button"
            onClick={() => { setVaultKey(null); setMessage("SPII vault locked in this tab."); }}
            className="surface flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-semibold"
          ><LockKeyhole size={14}/> Lock vault</button>}
        </div>

        {vaultLoading && <p className="muted mb-0 mt-4 text-xs">Checking vault setup…</p>}
        {!vaultLoading && vaultUnavailable && <p role="alert" className="mt-4 rounded-xl soft-fill p-3 text-xs brand-text">
          The encrypted-vault database migration is not available. SPII uploads stay blocked until it is applied.
        </p>}

        {!vaultLoading && !vaultUnavailable && pendingRecoveryCode && <div className="mt-5 rounded-2xl soft-fill p-4 sm:p-5">
          <h3 className="m-0 text-sm font-semibold">Save your recovery code now</h3>
          <p className="muted mt-2 text-xs leading-5">
            Keep this code offline and separate from your Doug login. It can reset the vault passphrase. Doug cannot resend it;
            if both the passphrase and recovery code are lost, encrypted files cannot be recovered.
          </p>
          <code className="block select-all break-all rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 text-xs">{pendingRecoveryCode}</code>
          <button type="button" onClick={() => downloadRecoveryCode(pendingRecoveryCode)} className="surface mt-3 rounded-xl px-3 py-2 text-xs font-semibold">
            Download recovery code
          </button>
          <label className="mt-4 flex items-start gap-2 text-xs leading-5">
            <input type="checkbox" checked={recoveryCodeSaved} onChange={(event) => setRecoveryCodeSaved(event.target.checked)} className="mt-1"/>
            <span>I saved the recovery code somewhere secure and separate from my Doug account.</span>
          </label>
          <button
            type="button"
            disabled={!recoveryCodeSaved}
            onClick={() => { setPendingRecoveryCode(""); setRecoveryCodeSaved(true); }}
            className="brand-fill mt-4 h-10 rounded-xl px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >Continue to SPII upload</button>
        </div>}

        {!vaultLoading && !vaultUnavailable && !pendingRecoveryCode && !vaultRecord && <form
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
          onSubmit={(event) => { event.preventDefault(); setupVault(); }}
        >
          <label className="block text-xs font-semibold">Create a vault passphrase
            <input type="password" autoComplete="new-password" minLength={14} maxLength={256} required value={vaultPassphrase}
              onChange={(event) => setVaultPassphrase(event.target.value)} placeholder="At least 14 characters"
              className="surface mt-2 h-11 w-full rounded-xl px-3 text-sm font-normal outline-none"/>
          </label>
          <label className="block text-xs font-semibold">Confirm passphrase
            <input type="password" autoComplete="new-password" minLength={14} maxLength={256} required value={vaultPassphraseConfirm}
              onChange={(event) => setVaultPassphraseConfirm(event.target.value)} placeholder="Enter it again"
              className="surface mt-2 h-11 w-full rounded-xl px-3 text-sm font-normal outline-none"/>
          </label>
          <button type="submit" disabled={busy || vaultUnavailable} className="brand-fill h-11 rounded-xl px-4 text-xs font-semibold disabled:opacity-50">
            {busy ? "Creating…" : "Set up vault"}
          </button>
          <p className="muted mb-0 text-[10px] leading-4 sm:col-span-3">
            Use at least 14 characters, preferably several unrelated words. This is separate from your Doug sign-in password; Doug cannot reset it without the offline recovery code.
          </p>
        </form>}

        {!vaultLoading && !vaultUnavailable && vaultRecord && vaultKey && !pendingRecoveryCode && <p className="mt-4 flex items-center gap-2 text-xs font-semibold brand-text">
          <ShieldCheck size={15}/> Vault unlocked in this tab. It locks automatically after 15 minutes without activity.
        </p>}

        {!vaultLoading && !vaultUnavailable && vaultRecord && !vaultKey && !pendingRecoveryCode && vaultMode !== "recover" && <form
          className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end"
          onSubmit={(event) => { event.preventDefault(); unlockVault(); }}
        >
          <label className="block text-xs font-semibold">Unlock with vault passphrase
            <input type="password" autoComplete="current-password" maxLength={256} required value={vaultPassphrase}
              onChange={(event) => setVaultPassphrase(event.target.value)}
              className="surface mt-2 h-11 w-full rounded-xl px-3 text-sm font-normal outline-none"/>
          </label>
          <button type="submit" disabled={busy} className="brand-fill h-11 rounded-xl px-4 text-xs font-semibold disabled:opacity-50">
            {busy ? "Unlocking…" : "Unlock vault"}
          </button>
          <button type="button" onClick={() => { setVaultMode("recover"); setVaultPassphrase(""); }} className="surface h-11 rounded-xl px-4 text-xs font-semibold">
            Use recovery code
          </button>
        </form>}

        {!vaultLoading && !vaultUnavailable && vaultRecord && !vaultKey && !pendingRecoveryCode && vaultMode === "recover" && <form
          className="mt-5 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => { event.preventDefault(); recoverVault(); }}
        >
          <label className="block text-xs font-semibold sm:col-span-2">Offline recovery code
            <input type="text" autoComplete="off" required value={vaultRecoveryCode} onChange={(event) => setVaultRecoveryCode(event.target.value)}
              className="surface mt-2 h-11 w-full rounded-xl px-3 font-mono text-xs font-normal outline-none"/>
          </label>
          <label className="block text-xs font-semibold">New vault passphrase
            <input type="password" autoComplete="new-password" minLength={14} maxLength={256} required value={vaultPassphrase}
              onChange={(event) => setVaultPassphrase(event.target.value)} placeholder="At least 14 characters"
              className="surface mt-2 h-11 w-full rounded-xl px-3 text-sm font-normal outline-none"/>
          </label>
          <label className="block text-xs font-semibold">Confirm new passphrase
            <input type="password" autoComplete="new-password" minLength={14} maxLength={256} required value={vaultPassphraseConfirm}
              onChange={(event) => setVaultPassphraseConfirm(event.target.value)}
              className="surface mt-2 h-11 w-full rounded-xl px-3 text-sm font-normal outline-none"/>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className="brand-fill h-11 rounded-xl px-4 text-xs font-semibold disabled:opacity-50">
              {busy ? "Recovering…" : "Reset passphrase"}
            </button>
            <button type="button" onClick={() => { setVaultMode("unlock"); setVaultRecoveryCode(""); setVaultPassphraseConfirm(""); }} className="surface h-11 rounded-xl px-4 text-xs font-semibold">Cancel</button>
          </div>
          <p className="muted mb-0 text-[10px] leading-4 sm:col-span-2">This does not reveal your old passphrase. Keep the same recovery code; it still protects the vault key.</p>
        </form>}
      </section>

      <section aria-labelledby="upload-heading" className="surface mt-7 rounded-2xl p-4 sm:p-5">
        <div className="mb-4">
          <h2 id="upload-heading" className="m-0 text-base font-semibold">Add a document</h2>
          <p className="muted mb-0 mt-1 text-xs">Drop a file here. It will not upload until you review its type and sensitivity.</p>
        </div>

        <div
          onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
          }}
          onDrop={handleDrop}
          className={`dropzone rounded-2xl border border-dashed p-4 transition sm:p-5 ${dragging ? "dropzone-active" : ""}`}
        >
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            aria-label="Choose a document to upload"
            className="sr-only"
            onChange={(event) => stageFile(event.target.files?.[0])}
          />
          {selectedFile ? <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="doc-icon soft-fill brand-text"><FileText size={18}/></span>
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-semibold">{selectedFile.name}</p>
                <p className="muted m-0 mt-1 text-xs">{formatBytes(selectedFile.size)} · Ready for review</p>
              </div>
            </div>
            <button type="button" onClick={clearStagedFile} aria-label="Remove staged file" className="surface grid h-9 w-9 place-items-center rounded-lg"><X size={16}/></button>
          </div> : <div className="flex flex-col items-center justify-center py-5 text-center">
            <span className="soft-fill brand-text grid h-12 w-12 place-items-center rounded-2xl"><UploadCloud size={22}/></span>
            <p className="mb-0 mt-3 text-sm font-semibold">Drag and drop a file to begin</p>
            <p className="muted mb-0 mt-1 text-xs">PDF, PNG, JPG, or WebP · up to 20 MB</p>
            <button type="button" onClick={() => fileRef.current?.click()} className="surface mt-4 rounded-xl px-4 py-2 text-xs font-semibold">Browse files</button>
          </div>}
        </div>

        {selectedFile && <div className="upload-wizard mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="muted mb-1 text-[10px] font-bold uppercase tracking-[.14em]">Upload setup</p>
              <p className="m-0 text-sm font-semibold">{selectedFile.name}</p>
            </div>
            <div className="muted flex items-center gap-2 text-[10px]" aria-label={`Step ${uploadStep} of 2`}>
              <span className={`wizard-step ${uploadStep === 1 ? "wizard-step-current" : "wizard-step-complete"}`}>1 · Type</span>
              <span aria-hidden="true">→</span>
              <span className={`wizard-step ${uploadStep === 2 ? "wizard-step-current" : ""}`}>2 · Sensitivity</span>
            </div>
          </div>

          {uploadStep === 1 && <div className="mt-5">
            <h3 className="m-0 text-base font-semibold">Select document type</h3>
            <p className="muted mb-0 mt-1 text-xs">Choose the area this record belongs to.</p>
            <div role="group" aria-label="Select document type" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {CATEGORIES.map((item) => <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => { setCategory(item); setSensitivity(""); }}
                className={`document-type-card focus-ring rounded-2xl border p-4 text-left ${category === item ? "document-type-card-selected" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{item}</span>
                  {category === item && <Check size={15} aria-hidden="true"/>}
                </span>
                <span className="muted mt-2 block text-[10px]">Document category</span>
              </button>)}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
              <p className="muted m-0 text-[10px]">{category ? `Selected: ${category}` : "Choose one type to continue."}</p>
              <button
                type="button"
                disabled={!category}
                onClick={() => setUploadStep(2)}
                className="brand-fill focus-ring flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next <ArrowRight size={15}/>
              </button>
            </div>
          </div>}

          {uploadStep === 2 && <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="m-0 text-base font-semibold">Select sensitivity group</h3>
                <p className="muted mb-0 mt-1 text-xs">For {category}. Choose how you want this record grouped.</p>
              </div>
              <button type="button" onClick={() => setUploadStep(1)} className="surface flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-semibold">
                <ArrowLeft size={14}/> Back
              </button>
            </div>
            <div role="group" aria-label="Select sensitivity group" className="mt-4 grid gap-3 sm:grid-cols-3">
              {SENSITIVITY_GROUPS.map(({ value, description, Icon }) => <button
                key={value}
                type="button"
                aria-pressed={sensitivity === value}
                onClick={() => setSensitivity(value)}
                className={`sensitivity-choice focus-ring rounded-2xl border p-4 text-left ${sensitivity === value ? "sensitivity-choice-selected" : ""}`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="soft-fill brand-text grid h-10 w-10 place-items-center rounded-xl"><Icon size={19}/></span>
                  {sensitivity === value && <Check size={15} aria-hidden="true"/>}
                </span>
                <span className="mt-4 block text-sm font-semibold">{value}</span>
                <span className="muted mt-1 block text-[10px] leading-4">{description}</span>
                {value === "SPII" && <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold brand-text"><LockKeyhole size={12}/> Encrypted before upload</span>}
              </button>)}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
              <p className="muted m-0 max-w-xl text-[10px]">{sensitivity ? `Selected: ${sensitivity}` : "Choose a group to continue."} Doug does not scan documents to classify their contents.</p>
              <button
                type="button"
                disabled={busy || !sensitivity || (sensitivity === "SPII" && (!vaultKey || !vaultRecord || Boolean(pendingRecoveryCode) || vaultUnavailable))}
                onClick={uploadFile}
                className="brand-fill focus-ring flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={15}/>{busy ? "Encrypting and uploading…" : sensitivity === "SPII" ? "Encrypt and upload" : "Upload and save"}
              </button>
            </div>
          </div>}
        </div>}
      </section>

      <section aria-labelledby="library-heading" className="mt-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="library-heading" className="m-0 text-xl font-semibold tracking-tight">Your library</h2>
            <p className="muted mb-0 mt-1 text-xs">{documents.length} {documents.length === 1 ? "document" : "documents"} saved privately</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="surface flex h-10 min-w-[190px] items-center gap-2 rounded-xl px-3">
              <Search size={15} className="muted"/>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" aria-label="Search records" className="w-full bg-transparent text-xs outline-none"/>
            </label>
            <label className="surface flex h-10 items-center gap-2 rounded-xl px-3">
              <span className="sr-only">Sort documents</span>
              <select aria-label="Sort documents" value={sortBy} onChange={(event) => setSortBy(event.target.value)} className="bg-transparent text-xs outline-none">
                {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div role="group" aria-label="Filter documents by sensitivity" className="mt-5 flex flex-wrap gap-2">
          {SENSITIVITY_FILTERS.map((filter) => <button
            key={filter.value}
            type="button"
            aria-pressed={sensitivityFilter === filter.value}
            onClick={() => setSensitivityFilter(filter.value)}
            className={`sensitivity-filter rounded-xl px-3 py-2 text-xs font-semibold ${sensitivityFilter === filter.value ? "sensitivity-filter-selected" : ""}`}
          >
            {filter.label}<span className="ml-2 opacity-70">{counts[filter.value]}</span>
          </button>)}
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)]">
          {visibleDocuments.length ? visibleDocuments.map((doc) => {
            const group = normalizeSensitivity(doc.sensitivity);
            return <article key={doc.id} className="surface flex flex-wrap items-center justify-between gap-4 border-x-0 border-t-0 p-4 last:border-b-0 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="doc-icon soft-fill brand-text"><FileText size={18}/></span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-sm font-semibold">{doc.name}</p>
                  <p className="muted m-0 mt-1 text-[10px]">{doc.category} · {formatBytes(doc.size_bytes)} · {formatDate(doc.created_at)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex flex-col items-end gap-1">
                  <span className={`sensitivity-badge sensitivity-badge-${group === "General" ? "regular" : group.toLowerCase()} rounded-lg px-2.5 py-1.5 text-[10px] font-semibold`}>{group}</span>
                  {group === "SPII" && <span className="muted text-[9px]" title={doc.encryption_version === 1 ? "Encrypted in your browser before upload" : "This older file is protected by storage encryption only"}>
                    {doc.encryption_version === 1 ? "Client encrypted" : "Legacy · storage only"}
                  </span>}
                </span>
                <button aria-label={`Download ${doc.name}`} onClick={() => downloadDocument(doc)} className="surface grid h-9 w-9 place-items-center rounded-lg"><Download size={15}/></button>
                <button disabled={busy} aria-label={`Delete ${doc.name}`} onClick={() => deleteDocument(doc)} className="surface grid h-9 w-9 place-items-center rounded-lg text-red-700 disabled:opacity-50"><Trash2 size={15}/></button>
              </div>
            </article>;
          }) : <div className="surface grid min-h-64 place-items-center p-8 text-center">
            <div>
              <span className="soft-fill brand-text mx-auto grid h-12 w-12 place-items-center rounded-2xl"><FolderOpen size={22}/></span>
              <h3 className="mt-4 text-base font-semibold">{documents.length ? "No matching documents" : "Your library is ready"}</h3>
              <p className="muted mt-2 max-w-sm text-sm">{documents.length ? "Try another search term or sensitivity filter." : "Add your first record. Your uploaded file stays private to your account."}</p>
              {documents.length === 0 && <button onClick={() => fileRef.current?.click()} className="brand-fill mt-2 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold"><Plus size={14}/> Add a document</button>}
            </div>
          </div>}
        </div>
        <p className="muted mt-4 text-[10px]">Sensitivity labels are selected by you for organization and filtering; they do not represent automated or legal classification.</p>
      </section>
    </section>
  </main>;
}

