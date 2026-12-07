"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDownAZ,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Check,
  FileText,
  FolderOpen,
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

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Housing", "Work", "Legal", "Awards", "Family", "Other"];
const SENSITIVITY_GROUPS = [
  { value: "Regular", description: "Everyday records" },
  { value: "PII", description: "Personal identifying information" },
  { value: "SPII", description: "Sensitive personal information" },
];
const SENSITIVITY_FILTERS = ["All", "Regular", "PII", "SPII"];
const SORT_OPTIONS = [
  { value: "newest", label: "Newest first", Icon: ArrowDownWideNarrow },
  { value: "oldest", label: "Oldest first", Icon: ArrowUpNarrowWide },
  { value: "name", label: "Name A–Z", Icon: ArrowDownAZ },
];

const normalizeSensitivity = (value) => value === "General" ? "Regular" : value;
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
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialError);
  const fileRef = useRef(null);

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
    setMessage("");
  }

  /** Clear the staged browser file and require its classification to be entered again. */
  function clearStagedFile() {
    setSelectedFile(null);
    setCategory("");
    setSensitivity("");
    if (fileRef.current) fileRef.current.value = "";
  }

  /** Save the private object first, then its searchable metadata; undo the object if indexing fails. */
  async function uploadFile() {
    if (!selectedFile || !category || !sensitivity || busy) return;
    setBusy(true);
    setMessage("");
    let storagePath = "";

    try {
      const supabase = createSupabaseBrowserClient();
      const extension = selectedFile.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 10) || "bin";
      storagePath = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: storageError } = await supabase.storage
        .from("doug-documents")
        .upload(storagePath, selectedFile, { contentType: selectedFile.type, upsert: false });
      if (storageError) throw storageError;

      const { data, error: rowError } = await supabase
        .from("documents")
        .insert({
          owner_id: userId,
          name: selectedFile.name.slice(0, 255),
          category,
          sensitivity,
          mime_type: selectedFile.type,
          size_bytes: selectedFile.size,
          storage_path: storagePath,
        })
        .select("id,name,category,sensitivity,mime_type,size_bytes,created_at,storage_path")
        .single();

      if (rowError) {
        await supabase.storage.from("doug-documents").remove([storagePath]);
        throw rowError;
      }

      setDocuments((rows) => [data, ...rows]);
      clearStagedFile();
      setMessage("Document added to your private library.");
    } catch {
      setMessage("Upload failed. Your file is still staged so you can retry or adjust its details.");
    } finally {
      setBusy(false);
    }
  }

  /** Download through the authenticated private bucket rather than creating a public URL. */
  async function downloadDocument(document) {
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.storage.from("doug-documents").download(document.storage_path);
      if (error) throw error;
      const link = window.document.createElement("a");
      const objectUrl = URL.createObjectURL(data);
      link.href = objectUrl;
      link.download = document.name;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch {
      setMessage("Download failed. Your private file may not be available right now.");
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

  /** Normalize the legacy V1 label so existing General records appear under Regular. */
  const counts = useMemo(() => ({
    All: documents.length,
    Regular: documents.filter((doc) => normalizeSensitivity(doc.sensitivity) === "Regular").length,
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

        {selectedFile && <div className="mt-5 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold">Step 1 · Document type</span>
            <select
              aria-label="Document type"
              required
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="surface h-11 w-full rounded-xl px-3 text-sm"
            >
              <option value="" disabled>Select a document type</option>
              {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <span className="muted mt-1.5 block text-[10px]">Choose the area this record belongs to.</span>
          </label>

          {category ? <fieldset className="m-0 border-0 p-0">
              <legend className="mb-2 text-xs font-semibold">Step 2 · Sensitivity group</legend>
              <div className="grid grid-cols-3 gap-2">
                {SENSITIVITY_GROUPS.map((group) => <button
                  key={group.value}
                  type="button"
                  aria-pressed={sensitivity === group.value}
                  onClick={() => setSensitivity(group.value)}
                  className={`sensitivity-choice focus-ring rounded-xl border p-3 text-left ${sensitivity === group.value ? "sensitivity-choice-selected" : ""}`}
                >
                  <span className="flex items-center justify-between gap-1 text-xs font-bold">
                    {group.value}
                    {sensitivity === group.value && <Check size={13}/>}
                  </span>
                  <span className="muted mt-1 block text-[9px] leading-4">{group.description}</span>
                </button>)}
              </div>
            </fieldset> : <div className="muted flex min-h-16 items-center text-xs">Select a document type first to choose its sensitivity group.</div>}
        </div>}

        {selectedFile && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
          <p className="muted m-0 max-w-xl text-[10px]">You choose this label. Doug does not scan documents to classify their contents.</p>
          <button
            type="button"
            disabled={busy || !category || !sensitivity}
            onClick={uploadFile}
            className="brand-fill focus-ring flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15}/>{busy ? "Uploading…" : "Upload and save"}
          </button>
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
            key={filter}
            type="button"
            aria-pressed={sensitivityFilter === filter}
            onClick={() => setSensitivityFilter(filter)}
            className={`sensitivity-filter rounded-xl px-3 py-2 text-xs font-semibold ${sensitivityFilter === filter ? "sensitivity-filter-selected" : ""}`}
          >
            {filter === "All" ? "All documents" : filter}<span className="ml-2 opacity-70">{counts[filter]}</span>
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
                <span className={`sensitivity-badge sensitivity-badge-${group.toLowerCase()} rounded-lg px-2.5 py-1.5 text-[10px] font-semibold`}>{group}</span>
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
