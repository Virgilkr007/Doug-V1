import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnvironment } from "./env";

/** Create a browser client that shares the auth session through secure cookies. */
export function createSupabaseBrowserClient() {
  const config = getSupabaseEnvironment();
  if (!config) throw new Error("Supabase is not configured. Add the public URL and publishable key.");
  return createBrowserClient(config.url, config.key);
}

