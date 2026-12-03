import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../../src/infrastructure/supabase/server";
import { updatePasswordAction } from "./actions";
import DougLogo from "../../../src/presentation/components/doug-logo";
import ThemeToggle from "../../../src/presentation/components/theme-toggle";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  let supabase;
  try { supabase = await createSupabaseServerClient(); } catch { redirect("/auth"); }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  return <main className="app-frame grid min-h-screen place-items-center px-5"><section className="surface w-full max-w-md rounded-3xl p-8"><div className="flex items-center justify-between"><Link href="/" className="no-underline"><DougLogo/></Link><ThemeToggle/></div><h1 className="mt-7 text-2xl font-semibold">Choose a new password</h1><form action={updatePasswordAction} className="mt-6 space-y-4"><label className="block text-sm">New password<input required name="password" type="password" minLength={8} maxLength={128} className="surface mt-2 h-12 w-full rounded-xl px-4"/></label><button className="brand-fill h-12 w-full rounded-xl font-semibold">Update password</button></form></section></main>;
}

