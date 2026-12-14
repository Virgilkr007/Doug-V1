"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowDownAZ,
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpNarrowWide,
  Check,
  FileText,
  FolderOpen,
  ExternalLink,
  Image as ImageIcon,
  LockKeyhole,
  LogOut,
  Pencil,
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
  const [previewUrls, setPreviewUrls] = useState({});
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [sensitivity, setSensitivity] = useState("");
  const [sensitivityFilter, setSensitivityFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedFile, setSelectedFile] = useState(null);
  const [editingDocument, setEditingDocument] = useState(null);
  const [editName, setEditName] = useState("");
  const [replacementFile, setReplacementFile] = useState(null);
  const [editFeedback, setEditFeedback] = useState("");
  const [uploadStep, setUploadStep] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialError);
  const fileRef = useRef(null);
  const editFileRef = useRef(null);

  /** Build image and PDF previews only for records that are not classified as SPII. */
  useEffect(() => {
    let cancelled = false;
    const objectUrls = [];

    async function loadPreviews() {
      const previewableDocuments = documents.filter((doc) => normalizeSensitivity(doc.sensitivity) !== "SPII");
      if (!previewableDocuments.length) {
        setPreviewUrls({});
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const entries = await Promise.all(previewableDocuments.map(async (doc) => {
        try {
          const { data, error } = await supabase.storage.from("doug-documents").download(doc.storage_path);
          if (error || !data) return [doc.id, null];
          const url = URL.createObjectURL(data);
          objectUrls.push(url);
          return [doc.id, url];
        } catch {
          return [doc.id, null];
        }
      }));

      if (!cancelled) setPreviewUrls(Object.fromEntries(entries));
      else objectUrls.forEach((url) => URL.revokeObjectURL(url));
    }

    loadPreviews();
    return () => {
      cancelled = true;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [documents]);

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

  /** Download through the authenticated private bucket; only General can use the external edit path. */
  async function downloadDocument(document, forEditing = false) {
    if (forEditing && normalizeSensitivity(document.sensitivity) !== "General") {
      setEditFeedback("External editing is available for General documents only.");
      return;
    }
    if (forEditing) setEditFeedback("");
    else setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (forEditing) {
        const { data: record, error: recordError } = await supabase.from("documents").select("sensitivity").eq("id", document.id).maybeSingle();
        if (recordError || normalizeSensitivity(record?.sensitivity) !== "General") {
          setEditFeedback("External editing is available for General documents only.");
          return;
        }
      }
      const { data, error } = await supabase.storage.from("doug-documents").download(document.storage_path);
      if (error) throw error;
      const link = window.document.createElement("a");
      const objectUrl = URL.createObjectURL(data);
      link.href = objectUrl;
      link.download = document.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      if (forEditing) setEditFeedback("Working copy downloaded. Edit it in your preferred app, then choose the edited file here to save it back to Doug.");
    } catch {
      if (forEditing) setEditFeedback("Could not download a working copy. Your private file may not be available right now.");
      else setMessage("Download failed. Your private file may not be available right now.");
    }
  }

  /** Open the metadata editor without loading the document contents. */
  function startDocumentEdit(document) {
    setEditingDocument(document);
    setEditName(document.name);
    setReplacementFile(null);
    setEditFeedback("");
    setMessage("");
    if (editFileRef.current) editFileRef.current.value = "";
  }

  /** Close the edit dialog and discard any unsaved replacement selection. */
  function closeDocumentEdit() {
    setEditingDocument(null);
    setEditName("");
    setReplacementFile(null);
    setEditFeedback("");
    if (editFileRef.current) editFileRef.current.value = "";
  }

  /** Save a new name and, for General only, optionally replace the private file with its edited copy. */
  async function saveDocumentEdit() {
    if (!editingDocument || busy) return;
    const name = editName.trim();
    if (!name || name.length > 255) {
      setEditFeedback("Enter a document name between 1 and 255 characters.");
      return;
    }
    if (replacementFile) {
      if (normalizeSensitivity(editingDocument.sensitivity) !== "General") {
        setEditFeedback("Only General documents can be replaced through the external editing workflow.");
        return;
      }
      if (!ALLOWED_TYPES.has(replacementFile.type) || replacementFile.size === 0 || replacementFile.size > MAX_FILE_BYTES) {
        setEditFeedback("Choose a PDF, PNG, JPG, or WebP file no larger than 20 MB.");
        return;
      }
    }

    setBusy(true);
    setEditFeedback("");
    let newStoragePath = "";
    try {
      const supabase = createSupabaseBrowserClient();
      const changes = { name };
      if (replacementFile) {
        const { data: record, error: recordError } = await supabase.from("documents").select("sensitivity").eq("id", editingDocument.id).maybeSingle();
        if (recordError || normalizeSensitivity(record?.sensitivity) !== "General") {
          setEditFeedback("Only General documents can be replaced through the external editing workflow.");
          return;
        }
        const extension = replacementFile.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 10) || "bin";
        newStoragePath = `${userId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("doug-documents")
          .upload(newStoragePath, replacementFile, { contentType: replacementFile.type, upsert: false });
        if (uploadError) throw uploadError;
        changes.storage_path = newStoragePath;
        changes.mime_type = replacementFile.type;
        changes.size_bytes = replacementFile.size;
      }

      const { data, error } = await supabase
        .from("documents")
        .update(changes)
        .eq("id", editingDocument.id)
        .select("id,name,category,sensitivity,mime_type,size_bytes,created_at,storage_path")
        .single();
      if (error) {
        if (newStoragePath) await supabase.storage.from("doug-documents").remove([newStoragePath]);
        throw error;
      }

      let oldFileRemoved = true;
      if (newStoragePath) {
        try {
          const { error: removeError } = await supabase.storage.from("doug-documents").remove([editingDocument.storage_path]);
          oldFileRemoved = !removeError;
        } catch {
          oldFileRemoved = false;
        }
      }
      setDocuments((rows) => rows.map((row) => row.id === data.id ? data : row));
      closeDocumentEdit();
      setMessage(oldFileRemoved ? "Document changes saved." : "Document changes saved, but the previous private copy could not be removed.");
    } catch {
      setEditFeedback("Changes could not be saved. Your existing document is still available; review the details and retry.");
    } finally {
      setBusy(false);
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
                {value === "SPII" && <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold brand-text"><LockKeyhole size={12}/> Encrypted at rest</span>}
              </button>)}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
              <p className="muted m-0 max-w-xl text-[10px]">{sensitivity ? `Selected: ${sensitivity}` : "Choose a group to continue."} Doug does not scan documents to classify their contents.</p>
              <button
                type="button"
                disabled={busy || !sensitivity}
                onClick={uploadFile}
                className="brand-fill focus-ring flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={15}/>{busy ? "Uploading…" : "Upload and save"}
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

        <div className="mt-4">
          {visibleDocuments.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDocuments.map((doc) => {
            const group = normalizeSensitivity(doc.sensitivity);
            const isSpii = group === "SPII";
            const previewUrl = isSpii ? null : previewUrls[doc.id];
            const isImage = doc.mime_type?.startsWith("image/");
            const isPdf = doc.mime_type === "application/pdf";
            return <article key={doc.id} className="surface overflow-hidden rounded-2xl border border-[var(--line)]">
              <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-black/[.035] dark:bg-white/[.035]">
                {isSpii ? <div className="flex flex-col items-center gap-3 px-6 text-center">
                  <span className="soft-fill brand-text grid h-14 w-14 place-items-center rounded-2xl"><LockKeyhole size={24}/></span>
                  <p className="m-0 text-xs font-semibold">SPII preview withheld</p>
                  <p className="muted m-0 max-w-48 text-[10px]">Sensitive documents are not rendered in the library.</p>
                </div> : previewUrl && isImage ? <Image src={previewUrl} alt={`Preview of ${doc.name}`} width={800} height={600} unoptimized className="h-full w-full object-contain"/> : previewUrl && isPdf ? <iframe src={`${previewUrl}#page=1&toolbar=0&navpanes=0`} title={`Preview of ${doc.name}`} className="h-full w-full border-0"/> : <div className="flex flex-col items-center gap-2 text-center">
                  <span className="soft-fill brand-text grid h-14 w-14 place-items-center rounded-2xl">{isImage ? <ImageIcon size={25}/> : <FileText size={25}/>}</span>
                  <span className="muted text-[10px]">{previewUrl ? "Preview unavailable" : "Preparing preview…"}</span>
                </div>}
              </div>
              <div className="p-4">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold" title={doc.name}>{doc.name}</p>
                    <p className="muted m-0 mt-1 text-[10px]">{doc.category} · {formatBytes(doc.size_bytes)}</p>
                  </div>
                  <span className={`sensitivity-badge sensitivity-badge-${group === "General" ? "regular" : group.toLowerCase()} shrink-0 rounded-lg px-2 py-1.5 text-[10px] font-semibold`}>{group}</span>
                </div>
                <div className="muted mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3 text-[10px]">
                  <span>Uploaded {formatDate(doc.created_at)}</span>
                  <div className="flex items-center gap-2">
                    <button disabled={busy} aria-label={`Edit ${doc.name}`} onClick={() => startDocumentEdit(doc)} className="surface grid h-8 w-8 place-items-center rounded-lg disabled:opacity-50"><Pencil size={14}/></button>
                    <button aria-label={`Download ${doc.name}`} onClick={() => downloadDocument(doc)} className="surface grid h-8 w-8 place-items-center rounded-lg"><Download size={14}/></button>
                    <button disabled={busy} aria-label={`Delete ${doc.name}`} onClick={() => deleteDocument(doc)} className="surface grid h-8 w-8 place-items-center rounded-lg text-red-700 disabled:opacity-50"><Trash2 size={14}/></button>
                  </div>
                </div>
              </div>
            </article>;
          })}</div> : <div className="surface grid min-h-64 place-items-center rounded-2xl border border-[var(--line)] p-8 text-center">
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
    {editingDocument && <div className="fixed inset-0 z-30 grid place-items-center bg-black/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) closeDocumentEdit(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="edit-document-heading" onKeyDown={(event) => { if (event.key === "Escape" && !busy) closeDocumentEdit(); }} className="surface w-full max-w-lg rounded-2xl border border-[var(--line)] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="muted mb-1 text-[10px] font-bold uppercase tracking-[.14em]">{normalizeSensitivity(editingDocument.sensitivity)} document</p>
            <h2 id="edit-document-heading" className="m-0 text-lg font-semibold">Edit document</h2>
          </div>
          <button type="button" disabled={busy} onClick={closeDocumentEdit} aria-label="Close edit dialog" className="surface grid h-9 w-9 place-items-center rounded-lg disabled:opacity-50"><X size={16}/></button>
        </div>

        <label className="mt-5 block text-xs font-semibold" htmlFor="edit-document-name">Document name</label>
        <input id="edit-document-name" autoFocus maxLength={255} value={editName} onChange={(event) => setEditName(event.target.value)} className="surface focus-ring mt-2 h-11 w-full rounded-xl px-3 text-sm outline-none"/>

        {normalizeSensitivity(editingDocument.sensitivity) === "General" ? <div className="mt-5 rounded-xl border border-[var(--line)] p-4">
          <h3 className="m-0 text-sm font-semibold">Edit outside Doug</h3>
          <p className="muted mb-3 mt-1 text-xs leading-relaxed">Download a working copy to edit in your preferred desktop app or browser based editor. When finished, select the edited PDF or image below to replace the saved copy.</p>
          <button type="button" onClick={() => downloadDocument(editingDocument, true)} className="surface inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold"><ExternalLink size={14}/> Download working copy</button>
          <label className="mt-4 block text-xs font-semibold" htmlFor="edited-document-file">Edited file to save back</label>
          <input
            ref={editFileRef}
            id="edited-document-file"
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(event) => setReplacementFile(event.target.files?.[0] ?? null)}
            className="surface mt-2 block w-full rounded-xl p-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:px-3 file:py-2"
          />
          <p className="muted mb-0 mt-2 text-[10px]">{replacementFile ? `Selected: ${replacementFile.name} · ${formatBytes(replacementFile.size)}` : "No replacement selected. Saving will only rename the document."}</p>
        </div> : <p className="muted mb-0 mt-4 rounded-xl soft-fill p-3 text-xs leading-relaxed">You can rename this record here. Opening and replacing files through the external editing workflow is available for General documents only.</p>}

        {editFeedback && <p role="status" className="mt-4 rounded-xl soft-fill p-3 text-xs brand-text">{editFeedback}</p>}

        <div className="mt-5 flex justify-end gap-2 border-t border-[var(--line)] pt-4">
          <button type="button" disabled={busy} onClick={closeDocumentEdit} className="surface h-10 rounded-xl px-4 text-xs font-semibold disabled:opacity-50">Cancel</button>
          <button type="button" disabled={busy} onClick={saveDocumentEdit} className="brand-fill h-10 rounded-xl px-4 text-xs font-semibold disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </section>
    </div>}
  </main>;
}
