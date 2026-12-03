import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../src/infrastructure/supabase/server";

/** Exchange the one-time PKCE code and accept only same-site redirect paths. */
export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedNext = requestUrl.searchParams.get("next") || "/dashboard";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/dashboard";
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, requestUrl.origin));
  }
  return NextResponse.redirect(new URL("/auth?error=confirmation", requestUrl.origin));
}

