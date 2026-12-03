"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, ArrowDownToLine, ArrowUpRight, Bell, Check, ChevronDown, CircleHelp, Clock3, FileBadge, FileHeart, FileText, Folder, Grid2X2, LockKeyhole, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Sparkles, Trash2, UploadCloud, X } from "lucide-react";

const starterDocs = [
  { id: 1, name: "Birth certificate", category: "Identity", date: "Updated 2 days ago", kind: "PDF", color: "rose", icon: FileBadge },
  { id: 2, name: "University transcript", category: "Education", date: "Updated 1 week ago", kind: "PDF", color: "amber", icon: FileText },
  { id: 3, name: "Health insurance card", category: "Health", date: "Updated 3 weeks ago", kind: "Image", color: "green", icon: FileHeart },
  { id: 4, name: "Passport", category: "Identity", date: "Updated 1 month ago", kind: "PDF", color: "blue", icon: FileBadge },
];

const tourSteps = [
  { title: "Your records, in one calm place.", body: "Doug is a private home for the documents you reach for across life: identity, education, health, work, and everything in between.", icon: ShieldCheck },
  { title: "Add a document when you’re ready.", body: "Upload a file or folder, choose where it belongs, and give it a sensitivity label. In V1, nothing is collected from other apps behind your back.", icon: UploadCloud },
  { title: "Find it quickly. Stay in control.", body: "Search your library, review its activity, and remove a record when you no longer need it. Your library starts private to you.", icon: LockKeyhole },
];

function Brand({ compact = false }) {
  return <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-[15px] brand-fill shadow-sm"><span className="text-[19px] font-black">d</span></div>{!compact && <div><div className="text-[19px] font-bold tracking-[-.04em]">doug<span className="brand-text">.</span></div><div className="muted -mt-0.5 text-[10px] font-semibold uppercase tracking-[.17em]">your records, together</div></div>}</div>;
}

export default function Home() {
  const [palette, setPalette] = useState("burgundy");
  const [mode, setMode] = useState("light");
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [docs, setDocs] = useState(starterDocs);
  const [tour, setTour] = useState(0);
  const [showTour, setShowTour] = useState(false);
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => docs.filter((d) => `${d.name} ${d.category}`.toLowerCase().includes(query.toLowerCase())), [docs, query]);
  const categories = [{ name: "Identity", count: 8, hue: "rose" }, { name: "Education", count: 5, hue: "amber" }, { name: "Health", count: 4, hue: "green" }, { name: "Work & awards", count: 6, hue: "blue" }];
  const showNotice = (message) => { setNotice(message); window.setTimeout(() => setNotice(""), 2600); };
  const upload = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setDocs((current) => [...files.map((file, i) => ({ id: Date.now() + i, name: file.name.replace(/\.[^/.]+$/, ""), category: "Unsorted", date: "Added just now", kind: file.type.includes("image") ? "Image" : "File", color: "rose", icon: FileText })), ...current]);
    showNotice(`${files.length} ${files.length === 1 ? "file" : "files"} added to this demo library`);
    event.target.value = "";
  };
  const cycleMode = () => setMode((value) => value === "light" ? "dark" : value === "dark" ? "system" : "light");

  return <main className="app-frame" data-palette={palette} data-mode={mode}>
    <div className="mx-auto flex min-h-screen max-w-[1600px]">
      <aside className="surface hidden w-[246px] shrink-0 flex-col border-y-0 border-l-0 px-5 py-7 lg:flex">
        <Brand />
        <button onClick={() => { setTour(0); setShowTour(true); }} className="focus-ring mt-10 flex items-center gap-3 rounded-2xl px-3 py-3 text-left text-[13px] font-semibold transition hover:bg-[var(--surface-soft)]"><span className="grid h-9 w-9 place-items-center rounded-xl soft-fill brand-text"><Sparkles size={17}/></span><span>Take the Doug tour</span><ArrowUpRight className="muted ml-auto" size={15}/></button>
        <p className="muted mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[.16em]">Workspace</p>
        <nav className="space-y-1" aria-label="Main navigation">{[{n:"Overview",icon:Grid2X2},{n:"My documents",icon:Folder},{n:"Activity",icon:Clock3}].map(({n,icon:Icon})=><button key={n} onClick={()=>setActive(n)} className={`focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium ${active===n?"soft-fill brand-text":"muted hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"}`}><Icon size={17}/>{n}{n==="My documents"&&<span className="ml-auto text-[11px] opacity-65">{docs.length}</span>}</button>)}</nav>
        <p className="muted mb-3 mt-9 px-3 text-[10px] font-bold uppercase tracking-[.16em]">Your collections</p>
        <nav className="space-y-1" aria-label="Document collections">{categories.map((c)=><button key={c.name} onClick={()=>{setActive("My documents");setQuery(c.name)}} className="focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium muted hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"><span className={`h-2 w-2 rounded-full dot-${c.hue}`}/>{c.name}<span className="ml-auto text-[11px] opacity-65">{c.count}</span></button>)}<button className="focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] muted hover:bg-[var(--surface-soft)]" onClick={()=>showNotice("Custom collections are coming in the next slice.")}><Plus size={15}/>New collection</button></nav>
        <div className="mt-auto rounded-2xl p-4" style={{background:"var(--surface-soft)"}}><div className="mb-2 flex items-center gap-2 brand-text"><ShieldCheck size={17}/><span className="text-xs font-bold">Private by default</span></div><p className="muted m-0 text-[11px] leading-5">Your library is visible only to you. Sharing controls will come after the core library is ready.</p></div>
        <button onClick={()=>showNotice("Settings panel is in the next workflow slice.")} className="focus-ring muted mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] hover:bg-[var(--surface-soft)]"><Settings2 size={17}/>Settings</button>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="surface sticky top-0 z-20 flex h-[76px] items-center justify-between border-x-0 border-t-0 px-5 sm:px-8">
          <div className="flex items-center gap-3 lg:hidden"><Brand compact/><span className="text-sm font-semibold">doug<span className="brand-text">.</span></span></div>
          <div className="hidden items-center gap-2 text-xs muted lg:flex"><span>My space</span><span className="opacity-40">/</span><span className="font-semibold text-[var(--ink)]">{active}</span></div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <label className="surface flex h-10 w-10 items-center justify-center rounded-xl sm:w-[220px] sm:justify-start sm:px-3"><Search size={16} className="muted shrink-0"/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search your documents" aria-label="Search documents" className="hidden w-full bg-transparent pl-2 text-xs outline-none placeholder:text-[var(--muted)] sm:block"/><kbd className="ml-auto hidden rounded border border-[var(--line)] px-1.5 py-0.5 text-[10px] muted sm:block">⌘ K</kbd></label>
            <button onClick={cycleMode} className="focus-ring surface hidden h-10 items-center gap-2 rounded-xl px-3 text-xs capitalize sm:flex" title="Cycle light, dark, and system theme"><span className="h-2 w-2 rounded-full brand-fill"/>{mode}<ChevronDown size={13}/></button>
            <select aria-label="Color theme" value={palette} onChange={(e)=>setPalette(e.target.value)} className="surface focus-ring hidden h-10 rounded-xl px-2 text-xs sm:block"><option value="burgundy">Burgundy</option><option value="pink">Glossy pink</option><option value="black">Black</option></select>
            <button onClick={()=>showNotice("You’re all caught up.")} aria-label="Notifications" className="focus-ring surface grid h-10 w-10 place-items-center rounded-xl muted"><Bell size={16}/></button>
            <Link href="/auth" aria-label="Sign in or create an account" className="focus-ring grid h-9 w-9 place-items-center rounded-full brand-fill text-xs font-bold no-underline">OA</Link>
          </div>
        </header>

        <div className="mx-auto max-w-[1180px] px-5 pb-14 pt-8 sm:px-8 sm:pt-10">
          <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:.35}} className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div><div className="muted mb-2 text-xs">Wednesday, 3 December 2026</div><h1 className="m-0 text-[30px] font-semibold tracking-[-.045em] sm:text-[36px]">Good to see you, Oluwa<span className="brand-text">.</span></h1><p className="muted mb-0 mt-2 text-sm">The important things, right where you need them.</p></div>
            <label className="focus-ring brand-fill flex h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm transition hover:brightness-110"><UploadCloud size={17}/> Add documents<input type="file" multiple onChange={upload} className="sr-only"/></label>
          </motion.div>

          <div className="mb-7 grid gap-4 md:grid-cols-[1.55fr_1fr]">
            <div className="relative min-h-[205px] overflow-hidden rounded-[25px] p-6 text-white shadow-soft sm:p-8" style={{background:"linear-gradient(120deg,#65152f 0%,#8b2549 55%,#bf6584 125%)"}}>
              <div className="relative z-10 max-w-[430px]"><div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em]"><span className="h-1.5 w-1.5 rounded-full bg-[#f7b3c8]"/>Your personal records, together</div><h2 className="m-0 text-[25px] font-semibold leading-tight tracking-[-.035em] sm:text-[30px]">A little more peace of mind, one document at a time.</h2><button onClick={()=>{setTour(0);setShowTour(true)}} className="mt-5 flex items-center gap-2 text-xs font-semibold text-white/85 hover:text-white">See how Doug works <ArrowUpRight size={14}/></button></div>
              <div aria-hidden="true" className="absolute -right-9 -top-16 h-[270px] w-[270px] rounded-full border border-white/10"><div className="absolute inset-7 rounded-full border border-white/10"/><div className="absolute inset-14 rounded-full border border-white/10"/><div className="absolute right-[68px] top-[80px] grid h-[82px] w-[82px] rotate-[-8deg] place-items-center rounded-[24px] border border-white/30 bg-white/15 shadow-2xl backdrop-blur-sm"><FileHeart size={34}/></div></div>
            </div>
            <div className="surface flex min-h-[205px] flex-col justify-between rounded-[25px] p-6 sm:p-7"><div className="flex items-start justify-between"><div><p className="muted m-0 text-xs font-medium">Your library</p><div className="mt-2 text-[42px] font-semibold tracking-[-.06em]">{docs.length+19}<span className="muted ml-2 text-sm font-normal tracking-normal">records</span></div></div><div className="grid h-11 w-11 place-items-center rounded-2xl soft-fill brand-text"><Archive size={20}/></div></div><div><div className="mb-2 flex justify-between text-[11px]"><span className="muted">Storage used</span><span className="font-semibold">186 MB <span className="muted font-normal">of 2 GB</span></span></div><div className="h-1.5 overflow-hidden rounded-full" style={{background:"var(--surface-soft)"}}><div className="h-full w-[12%] rounded-full brand-fill"/></div></div></div>
          </div>

          <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{label:"Identity",count:"08",icon:FileBadge,hue:"rose"},{label:"Education",count:"05",icon:FileText,hue:"amber"},{label:"Health",count:"04",icon:FileHeart,hue:"green"},{label:"Work & awards",count:"06",icon:Folder,hue:"blue"}].map(({label,count,icon:Icon,hue},i)=><motion.button whileHover={{y:-2}} key={label} onClick={()=>{setActive("My documents");setQuery(label)}} className="surface focus-ring rounded-2xl p-4 text-left transition hover:shadow-soft sm:p-5"><div className="mb-5 flex items-center justify-between"><span className={`icon-tile hue-${hue}`}><Icon size={17}/></span><MoreHorizontal size={17} className="muted"/></div><div className="text-[23px] font-semibold tracking-[-.04em]">{count}</div><div className="muted mt-1 text-[11px] sm:text-xs">{label}</div></motion.button>)}</div>

          <section className="surface overflow-hidden rounded-[23px]">
            <div className="flex flex-col justify-between gap-3 border-b border-[var(--line)] px-5 py-5 sm:flex-row sm:items-center sm:px-6"><div><h2 className="m-0 text-[16px] font-semibold tracking-[-.02em]">{active === "Activity" ? "Recent activity" : "Recently added"}</h2><p className="muted mb-0 mt-1 text-xs">A short path back to what matters.</p></div><button onClick={()=>{setActive("My documents");setQuery("")}} className="focus-ring flex items-center gap-1 text-xs font-semibold brand-text">View all documents <ArrowUpRight size={14}/></button></div>
            <div>{filtered.length ? filtered.slice(0,5).map((doc)=>{const Icon=doc.icon;return <div key={doc.id} className="group flex items-center gap-3 border-b border-[var(--line)] px-5 py-3.5 last:border-0 sm:gap-4 sm:px-6"><span className={`doc-icon hue-${doc.color}`}><Icon size={18}/></span><div className="min-w-0 flex-1"><div className="truncate text-[13px] font-semibold">{doc.name}</div><div className="muted mt-1 text-[10px]">{doc.date}</div></div><span className="hidden rounded-full px-2.5 py-1 text-[10px] font-medium soft-fill brand-text sm:inline-flex">{doc.category}</span><span className="muted hidden text-[10px] sm:block">{doc.kind}</span><button onClick={()=>showNotice(`${doc.name} is ready to preview in this demo.`)} aria-label={`Preview ${doc.name}`} className="focus-ring grid h-8 w-8 place-items-center rounded-lg muted hover:bg-[var(--surface-soft)]"><ArrowDownToLine size={15}/></button><button onClick={()=>{setDocs((current)=>current.filter((item)=>item.id!==doc.id));showNotice("Removed from the demo library.")}} aria-label={`Remove ${doc.name}`} className="focus-ring hidden h-8 w-8 place-items-center rounded-lg text-rose-400 hover:bg-rose-50 group-hover:grid"><Trash2 size={14}/></button></div>}) : <div className="px-6 py-12 text-center"><Search size={20} className="muted mx-auto mb-3"/><p className="m-0 text-sm font-medium">No documents match “{query}”</p><button className="mt-2 text-xs brand-text" onClick={()=>setQuery("")}>Clear search</button></div>}</div>
            <div className="flex items-center justify-center border-t border-[var(--line)] py-3 text-[10px] muted">Showing {Math.min(filtered.length,5)} of {filtered.length} documents</div>
          </section>

          <div className="muted mt-6 flex flex-col items-center justify-between gap-2 text-[10px] sm:flex-row"><span className="flex items-center gap-1.5"><LockKeyhole size={12}/> Your library is private to you</span><span>Doug is in demo mode · Your uploads stay in this browser session only</span></div>
        </div>
      </section>
    </div>

    <nav className="surface fixed inset-x-0 bottom-0 z-30 flex justify-around border-x-0 border-b-0 px-3 py-2 lg:hidden" aria-label="Mobile navigation">{[{n:"Overview",icon:Grid2X2},{n:"Documents",icon:Folder},{n:"Activity",icon:Clock3},{n:"Help",icon:CircleHelp}].map(({n,icon:Icon})=><button key={n} onClick={()=>setActive(n==="Documents"?"My documents":n)} className={`focus-ring flex min-w-[58px] flex-col items-center gap-1 rounded-lg px-2 py-1 text-[9px] ${active===n||active==="My documents"&&n==="Documents"?"brand-text":"muted"}`}><Icon size={17}/>{n}</button>)}</nav>

    <AnimatePresence>{showTour&&<motion.div className="fixed inset-0 z-50 grid place-items-center bg-[#1b0b12]/55 p-4 backdrop-blur-sm" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><motion.div initial={{opacity:0,y:20,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:10}} className="surface relative w-full max-w-[470px] rounded-[27px] p-7 shadow-2xl sm:p-9"><button onClick={()=>setShowTour(false)} aria-label="Close tour" className="focus-ring absolute right-5 top-5 grid h-9 w-9 place-items-center rounded-xl muted hover:bg-[var(--surface-soft)]"><X size={17}/></button>{(()=>{const StepIcon=tourSteps[tour].icon;return <><div className="mb-6 grid h-14 w-14 place-items-center rounded-[19px] soft-fill brand-text"><StepIcon size={25}/></div><p className="muted mb-2 text-[10px] font-bold uppercase tracking-[.15em]">Doug tour · {tour+1} of {tourSteps.length}</p><h2 className="m-0 max-w-[330px] text-[27px] font-semibold leading-tight tracking-[-.04em]">{tourSteps[tour].title}</h2><p className="muted mb-0 mt-3 text-sm leading-6">{tourSteps[tour].body}</p><div className="mt-7 flex items-center justify-between"><div className="flex gap-1.5">{tourSteps.map((_,i)=><span key={i} className={`h-1.5 rounded-full ${tour===i?"w-6 brand-fill":"w-1.5 bg-[var(--line)]"}`}/>)}</div><button onClick={()=>tour<tourSteps.length-1?setTour(tour+1):setShowTour(false)} className="focus-ring brand-fill flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold">{tour===tourSteps.length-1?"Explore my library":"Continue"}<ArrowUpRight size={14}/></button></div></>})()}</motion.div></motion.div>}</AnimatePresence>
    <AnimatePresence>{notice&&<motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0,y:5}} className="fixed bottom-20 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-xl bg-[#271820] px-4 py-3 text-xs font-medium text-white shadow-xl lg:bottom-6"><Check size={15} className="text-pink-300"/>{notice}</motion.div>}</AnimatePresence>
  </main>;
}
