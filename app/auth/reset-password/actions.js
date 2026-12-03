"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "../../../src/infrastructure/supabase/server";

/** Update the password only for a user with a valid recovery session. */
export async function updatePasswordAction(formData) {
  const password = z.string().min(8).max(128).safeParse(formData.get("password"));
  if (!password.success) redirect("/auth/reset-password?error=password");
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) redirect("/auth/reset-password?error=update");
  redirect("/dashboard");
}

