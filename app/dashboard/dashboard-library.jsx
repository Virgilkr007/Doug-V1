"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { FileText, FolderOpen, LogOut, Plus, Search, ShieldCheck, Download, Trash2 } from "lucide-react";
import { createSupabaseBrowserClient } from "../../src/infrastructure/supabase/browser";

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp"]);
const CATEGORIES = ["Identity", "Education", "Health", "Finance", "Housing", "Work", "Legal", "Awards", "Family", "Other"];
const SENSITIVITY = ["General", "PII", "SPII"];
const formatBytes = (bytes) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Owns browser-side private storage actions; all reads and writes remain subject to Supabase RLS. */
export default function DashboardLibrary({ email, userId, initialDocuments, initialError, signOutAction }) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Identity");
  const [sensitivity, setSensitivity] = useState("General");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(initialError);
  const fileRef = useRef(null);

  async function uploadFile(file) {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) { setMessage("Choose a PDF, PNG, JPG, or WebP file."); return; }
    if (file.size > MAX_FILE_BYTES) { setMessage("Files must be 20 MB or smaller."); return; }
    setBusy(true); setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const extension = file.name.split(".").pop()?.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 10) || "bin";
      const storagePath = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: storageError } = await supabase.storage.from("doug-documents").upload(storagePath, file, { contentType: file.type, upsert: false });
      if (storageError) throw storageError;
      const { data, error: rowError } = await supabase.from("documents").insert({ owner_id: userId, name: file.name.slice(0, 255), category, sensitivity, mime_type: file.type, size_bytes: file.size, storage_path: storagePath }).select("id,name,category,sensitivity,mime_type,size_bytes,created_at,storage_path").single();
      if (rowError) { await supabase.storage.from("doug-documents").remove([storagePath]); throw rowError; }
      setDocuments((rows) => [data, ...rows]);
      setMessage("Document added to your private library.");
    } catch { setMessage("Upload failed. Check your connection and Supabase setup, then try again."); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function downloadDocument(document) {
    setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.storage.from("doug-documents").download(document.storage_path);
      if (error) throw error;
      const link = window.document.createElement("a");
      const objectUrl = URL.createObjectURL(data); link.href = objectUrl; link.download = document.name; link.click(); URL.revokeObjectURL(objectUrl);
    } catch { setMessage("Download failed. Your private file may not be available right now."); }
  }

  async function deleteDocument(document) {
    if (!window.confirm(`Delete “${document.name}” permanently?`)) return;
    setBusy(true); setMessage("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: storageError } = await supabase.storage.from("doug-documents").remove([document.storage_path]);
      if (storageError) throw storageError;
      const { error: rowError } = await supabase.from("documents").delete().eq("id", document.id);
      if (rowError) throw rowError;
      setDocuments((rows) => rows.filter((row) => row.id !== document.id));
      setMessage("Document deleted.");
    } catch { setMessage("Delete was not completed. Refresh the page before retrying."); }
    finally { setBusy(false); }
  }

  const visible = documents.filter((doc) => `${doc.name} ${doc.category} ${doc.sensitivity}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="app-frame min-h-screen" data-palette="burgundy" data-mode="light">
    <header className="surface sticky top-0 z-10 border-x-0 border-t-0"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8"><Link href="/" className="flex items-center gap-3 no-underline"><span className="grid h-10 w-10 place-items-center rounded-[15px] brand-fill text-lg font-black text-white">d</span><span className="text-[19px] font-bold tracking-[-.04em]">doug<span className="brand-text">.</span></span></Link><div className="flex items-center gap-3"><span className="muted hidden text-xs sm:block">{email}</span><form action={signOutAction}><button className="surface flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold"><LogOut size={14}/> Sign out</button></form></div></div></header>
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8"><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="muted mb-2 text-[10px] font-bold uppercase tracking-[.16em]">Your private library</p><h1 className="m-0 text-[34px] font-semibold tracking-[-.05em]">Your documents</h1><p className="muted mb-0 mt-2 text-sm">Your important records, in one place.</p></div><div className="flex items-center gap-2 rounded-xl soft-fill px-3 py-2 text-xs font-medium brand-text"><ShieldCheck size={15}/> Private storage</div></div>
      {message && <p role="status" className="mt-6 rounded-xl soft-fill p-3 text-sm brand-text">{message}</p>}
      <div className="surface mt-7 rounded-2xl p-4 sm:p-5"><div className="flex flex-wrap items-center gap-3"><label className="surface flex h-11 min-w-[200px] flex-1 items-center gap-2 rounded-xl px-3"><Search size={16} className="muted"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your records" className="w-full bg-transparent text-sm outline-none"/></label><select aria-label="Document category" value={category} onChange={(event) => setCategory(event.target.value)} className="surface h-11 rounded-xl px-3 text-xs">{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Sensitivity classification" value={sensitivity} onChange={(event) => setSensitivity(event.target.value)} className="surface h-11 rounded-xl px-3 text-xs">{SENSITIVITY.map((item) => <option key={item}>{item}</option>)}</select><input ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => uploadFile(event.target.files?.[0])}/><button disabled={busy} onClick={() => fileRef.current?.click()} className="brand-fill focus-ring flex h-11 items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:opacity-60"><Plus size={15}/>{busy ? "Working…" : "Add document"}</button></div><p className="muted mb-0 mt-3 text-[10px]">PDF, PNG, JPG, or WebP · up to 20 MB · sensitivity labels help you organize and are not a legal certification.</p></div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--line)]">{visible.length ? visible.map((doc) => <article key={doc.id} className="surface flex flex-wrap items-center justify-between gap-4 border-x-0 border-t-0 p-4 last:border-b-0 sm:px-5"><div className="flex min-w-0 items-center gap-3"><span className="doc-icon soft-fill brand-text"><FileText size={18}/></span><div className="min-w-0"><p className="m-0 truncate text-sm font-semibold">{doc.name}</p><p className="muted m-0 mt-1 text-[10px]">{doc.category} · {doc.sensitivity} · {formatBytes(doc.size_bytes)}</p></div></div><div className="flex items-center gap-2"><button aria-label={`Download ${doc.name}`} onClick={() => downloadDocument(doc)} className="surface grid h-9 w-9 place-items-center rounded-lg"><Download size={15}/></button><button disabled={busy} aria-label={`Delete ${doc.name}`} onClick={() => deleteDocument(doc)} className="surface grid h-9 w-9 place-items-center rounded-lg text-red-700"><Trash2 size={15}/></button></div></article>) : <div className="surface grid min-h-64 place-items-center p-8 text-center"><div><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl soft-fill brand-text"><FolderOpen size={22}/></span><h2 className="mt-4 text-base font-semibold">{documents.length ? "No matching documents" : "Your library is ready"}</h2><p className="muted mt-2 max-w-sm text-sm">{documents.length ? "Try another search." : "Add your first record. Your uploaded file stays private to your account."}</p>{documents.length === 0 && <button onClick={() => fileRef.current?.click()} className="brand-fill mt-2 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold"><Plus size={14}/> Add a document</button>}</div></div>}</div>
      <p className="muted mt-5 text-[10px]">Uploads are limited to 20 MB per file. Client-side encryption is planned as an optional premium feature in V2.</p>
    </section>
  </main>;
}

