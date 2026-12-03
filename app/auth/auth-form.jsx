"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowLeft, ArrowUpRight, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { signInAction, signUpAction, requestPasswordResetAction } from "./actions";

const initialState = { error: "", success: "" };

export default function AuthForm({ initialMode = "signup" }) {
  const [mode, setMode] = useState(initialMode);
  const [state, action, pending] = useActionState(mode === "signup" ? signUpAction : mode === "signin" ? signInAction : requestPasswordResetAction, initialState);
  const title = mode === "signup" ? "Make room for peace of mind" : mode === "signin" ? "Welcome back" : "Reset your password";
  return <main className="app-frame min-h-screen px-5 py-8" data-palette="burgundy" data-mode="light">
    <header className="mx-auto flex max-w-6xl items-center justify-between"><Link href="/" className="flex items-center gap-3 no-underline"><span className="grid h-10 w-10 place-items-center rounded-[15px] brand-fill text-lg font-black text-white">d</span><span className="text-[19px] font-bold tracking-[-.04em]">doug<span className="brand-text">.</span></span></Link><Link href="/" className="muted flex items-center gap-2 text-xs no-underline"><ArrowLeft size={14}/> Back home</Link></header>
    <div className="mx-auto grid min-h-[calc(100vh-100px)] max-w-6xl items-center gap-12 py-12 lg:grid-cols-[1.1fr_.9fr]">
      <section className="hidden lg:block"><div className="mb-5 inline-flex items-center gap-2 rounded-full soft-fill px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.12em] brand-text"><ShieldCheck size={14}/> A private place for what matters</div><h1 className="m-0 max-w-[540px] text-[52px] font-semibold leading-[1.07] tracking-[-.055em]">Your details, kept safe by your <span className="brand-text">dawg.</span></h1><p className="muted mt-5 max-w-[420px] text-[15px] leading-7">A little more peace of mind starts with knowing where your important records are.</p><div className="surface mt-10 max-w-[460px] rounded-[22px] p-5"><div className="mb-3 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl soft-fill brand-text"><LockKeyhole size={18}/></span><div><p className="m-0 text-sm font-semibold">Private by default</p><p className="muted m-0 mt-1 text-xs">Your library belongs to you.</p></div></div><p className="muted m-0 text-xs leading-5">Account access is verified on the server. Database policies and private storage keep each library scoped to its owner.</p></div></section>
      <section className="surface mx-auto w-full max-w-[440px] rounded-[27px] p-6 shadow-soft sm:p-9"><p className="muted mb-2 text-[10px] font-bold uppercase tracking-[.16em]">Start with Doug</p><h2 className="m-0 text-[27px] font-semibold tracking-[-.04em]">{title}</h2><p className="muted mb-7 mt-2 text-sm">{mode === "signup" ? "Create your private records space." : mode === "signin" ? "Sign in to your records space." : "We’ll send a secure link if that address has an account."}</p>
        <form action={action} className="space-y-4">{mode === "signup" && <label className="block"><span className="mb-2 block text-xs font-semibold">Your name</span><input required name="fullName" autoComplete="name" maxLength={100} placeholder="e.g. Oluwa" className="surface h-12 w-full rounded-xl px-4 text-sm outline-none focus:border-[var(--brand)]"/></label>}
          <label className="block"><span className="mb-2 block text-xs font-semibold">Email address</span><span className="surface flex h-12 items-center gap-2 rounded-xl px-4"><Mail size={16} className="muted"/><input required name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" className="w-full bg-transparent text-sm outline-none"/></span></label>
          {mode !== "reset" && <label className="block"><span className="mb-2 block text-xs font-semibold">Password</span><span className="surface flex h-12 items-center gap-2 rounded-xl px-4"><LockKeyhole size={16} className="muted"/><input required name="password" minLength={8} maxLength={128} type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="At least 8 characters" className="w-full bg-transparent text-sm outline-none"/></span></label>}
          {state.error && <p role="alert" className="m-0 rounded-xl bg-red-50 p-3 text-xs text-red-800">{state.error}</p>}{state.success && <p role="status" className="m-0 rounded-xl soft-fill p-3 text-xs brand-text">{state.success}</p>}
          <button disabled={pending} type="submit" className="brand-fill focus-ring flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-60">{pending ? "Please wait…" : mode === "signup" ? "Create my account" : mode === "signin" ? "Sign in" : "Send reset link"}<ArrowUpRight size={15}/></button>
        </form><div className="my-6 h-px bg-[var(--line)]"/><div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-3 text-xs"><span className="muted">{mode === "signup" ? "Already have an account?" : mode === "signin" ? "New to Doug?" : "Remembered your password?"}</span><button type="button" onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="font-semibold brand-text">{mode === "signup" ? "Sign in" : "Create an account"}</button>{mode === "signin" && <button type="button" onClick={() => setMode("reset")} className="basis-full font-semibold brand-text">Forgot password?</button>}</div>
      </section>
    </div>
  </main>;
}

