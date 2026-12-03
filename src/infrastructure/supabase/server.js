import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseEnvironment } from "./env";

/** Create a server client whose auth cookies are read and refreshed per request. */
export async function createSupabaseServerClient() {
  const config = getSupabaseEnvironment();
  if (!config) throw new Error("Supabase is not configured. Add the public URL and publishable key.");
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() { return cookieStore.getAll(); },
      setAll(cookiesToSet) {
        try { cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
        catch { /* Server Components cannot write cookies; proxy.js handles refreshes. */ }
      },
    },
  });
}

