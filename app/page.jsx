import Link from "next/link";
import { ArrowRight, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <main className="app-frame min-h-screen" data-palette="burgundy" data-mode="system">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-7 sm:px-8">
        <Link href="/" className="flex items-center gap-3 no-underline">
          <span className="grid h-10 w-10 place-items-center rounded-[15px] brand-fill text-lg font-black text-white">d</span>
          <span className="text-[19px] font-bold tracking-[-.04em] text-[var(--ink)]">doug<span className="brand-text">.</span></span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/auth?mode=signin" className="muted no-underline hover:text-[var(--ink)]">Sign in</Link>
          <Link href="/auth" className="brand-fill focus-ring rounded-xl px-4 py-2.5 text-xs font-semibold no-underline">Create account</Link>
        </nav>
      </header>
      <section className="mx-auto grid min-h-[76vh] max-w-6xl items-center gap-12 px-5 py-12 lg:grid-cols-[1.1fr_.9fr] sm:px-8">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full soft-fill px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] brand-text"><Sparkles size={14}/> Your records, together</div>
          <h1 className="m-0 max-w-[650px] text-[42px] font-semibold leading-[1.06] tracking-[-.055em] sm:text-[58px]">Your important documents deserve a <span className="brand-text">home.</span></h1>
          <p className="muted mt-5 max-w-[500px] text-[15px] leading-7">Keep life’s essential records organized and close at hand. Private by default, and under your control.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/auth" className="brand-fill focus-ring inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-semibold no-underline">Create your private library <ArrowRight size={16}/></Link><Link href="/auth?mode=signin" className="surface focus-ring inline-flex h-12 items-center rounded-xl px-5 text-sm font-semibold no-underline text-[var(--ink)]">Sign in</Link></div>
          <p className="muted mt-5 text-[11px]">Your documents are stored in private Supabase Storage, protected by per-account access policies.</p>
        </div>
        <div className="relative overflow-hidden rounded-[28px] p-7 text-white shadow-soft sm:p-9" style={{background:"linear-gradient(135deg,#65152f 0%,#8b2549 58%,#bf6584 130%)"}}>
          <div className="relative z-10"><div className="mb-6 grid h-14 w-14 place-items-center rounded-[19px] border border-white/25 bg-white/10 backdrop-blur-sm"><ShieldCheck size={25}/></div><h2 className="m-0 max-w-[340px] text-[25px] font-semibold leading-tight tracking-[-.035em] sm:text-[30px]">Your records belong to you.</h2><ul className="mt-6 space-y-4 p-0 text-sm text-white/85"><li className="flex items-center gap-3"><LockKeyhole size={16} className="text-pink-200"/> Private document storage</li><li className="flex items-center gap-3"><ShieldCheck size={16} className="text-pink-200"/> Access rules enforced by the database</li><li className="flex items-center gap-3"><Sparkles size={16} className="text-pink-200"/> Clear categories and sensitivity labels</li></ul></div>
          <div aria-hidden="true" className="absolute -right-14 -top-16 h-[270px] w-[270px] rounded-full border border-white/10"><div className="absolute inset-8 rounded-full border border-white/10"/><div className="absolute inset-16 rounded-full border border-white/10"/></div>
        </div>
      </section>
      <footer className="muted mx-auto flex max-w-6xl flex-col gap-2 px-5 pb-8 text-[10px] sm:flex-row sm:justify-between sm:px-8"><span>Doug · Your details, kept safe by your dawg.</span><span>Client-side encryption is planned as an optional premium feature in V2.</span></footer>
    </main>
  );
}
