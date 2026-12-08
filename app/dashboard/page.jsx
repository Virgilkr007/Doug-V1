import { redirect } from "next/navigation";
import { signOutAction } from "../auth/actions";
import DashboardLibrary from "./dashboard-library";
import { createSupabaseServerClient } from "../../src/infrastructure/supabase/server";

export const dynamic = "force-dynamic";

/** Verify the account on the server and load only rows visible under the owner's RLS policy. */
export default async function DashboardPage() {
  let supabase;
  try { supabase = await createSupabaseServerClient(); } catch { redirect("/auth?mode=signin&setup=required"); }
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/auth?mode=signin");
  const { data: documents, error } = await supabase.from("documents").select("id,name,category,sensitivity,mime_type,size_bytes,created_at,storage_path,encryption_version,content_iv,key_wrap_salt,key_wrap_iv,wrapped_document_key").order("created_at", { ascending: false });
  return <DashboardLibrary email={user.email || ""} userId={user.id} initialDocuments={documents || []} initialError={error ? "Document index is not ready. Apply the Supabase database setup from the project guide." : ""} signOutAction={signOutAction}/>;
}


