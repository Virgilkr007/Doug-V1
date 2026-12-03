"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "../../src/infrastructure/supabase/server";

const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

/** Sign up with email/password; Supabase confirmation settings determine whether email verification is required. */
export async function signUpAction(_previous, formData) {
  const parsed = credentialsSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const fullName = String(formData.get("fullName") || "").trim().slice(0, 100);
  if (!parsed.success || !fullName) return { error: "Enter your name, a valid email, and a password of at least 8 characters." };
  let supabase;
  try { supabase = await createSupabaseServerClient(); } catch { return { error: "Account services are not configured yet. Please try again later." }; }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { data, error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { data: { full_name: fullName }, emailRedirectTo: `${siteUrl}/auth/callback?next=/dashboard` },
  });
  if (error) return { error: "We couldn’t create the account with those details. Check them and try again." };
  if (data.session) redirect("/dashboard");
  return { success: "Check your inbox for a confirmation link to finish creating your account." };
}

/** Authenticate an existing user and route them to their protected library. */
export async function signInAction(_previous, formData) {
  const parsed = credentialsSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter a valid email and password." };
  let supabase;
  try { supabase = await createSupabaseServerClient(); } catch { return { error: "Account services are not configured yet. Please try again later." }; }
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "We couldn’t sign you in. Check your details or confirm your email." };
  redirect("/dashboard");
}

/** Send a password recovery link without revealing whether the account exists. */
export async function requestPasswordResetAction(_previous, formData) {
  const email = z.string().trim().email().safeParse(formData.get("email"));
  if (!email.success) return { error: "Enter a valid email address." };
  try {
    const supabase = await createSupabaseServerClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${siteUrl}/auth/callback?next=/auth/reset-password` });
  } catch { return { error: "Password recovery is not available right now. Please try again later." }; }
  return { success: "If an account uses that address, a password reset link is on its way." };
}

/** Sign out and return to the public landing page. */
export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}

