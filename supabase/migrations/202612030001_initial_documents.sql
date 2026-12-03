-- Doug V1: private document metadata and a private Storage bucket.
-- Apply in the Supabase SQL editor or with the Supabase CLI after selecting the project.
create extension if not exists pgcrypto;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 255),
  category text not null check (category in ('Identity','Education','Health','Finance','Housing','Work','Legal','Awards','Family','Other')),
  sensitivity text not null check (sensitivity in ('General','PII','SPII')),
  mime_type text not null check (mime_type in ('application/pdf','image/png','image/jpeg','image/webp')),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  constraint documents_storage_path_owner check (split_part(storage_path, '/', 1) = owner_id::text)
);

-- Supports both owner-scoped RLS filters and the library's newest-first list.
create index if not exists documents_owner_created_at_idx
  on public.documents (owner_id, created_at desc);

alter table public.documents enable row level security;
revoke all on table public.documents from anon;
grant select, insert, update, delete on table public.documents to authenticated;

drop policy if exists "Owners can read their documents" on public.documents;
create policy "Owners can read their documents" on public.documents for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "Owners can add their documents" on public.documents;
create policy "Owners can add their documents" on public.documents for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "Owners can update their documents" on public.documents;
create policy "Owners can update their documents" on public.documents for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "Owners can delete their documents" on public.documents;
create policy "Owners can delete their documents" on public.documents for delete to authenticated using ((select auth.uid()) = owner_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('doug-documents', 'doug-documents', false, 20971520, array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 20971520, allowed_mime_types = array['application/pdf','image/png','image/jpeg','image/webp'];

drop policy if exists "Owners can read their private document objects" on storage.objects;
create policy "Owners can read their private document objects" on storage.objects for select to authenticated using (bucket_id = 'doug-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Owners can upload their private document objects" on storage.objects;
create policy "Owners can upload their private document objects" on storage.objects for insert to authenticated with check (bucket_id = 'doug-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Owners can update their private document objects" on storage.objects;
create policy "Owners can update their private document objects" on storage.objects for update to authenticated using (bucket_id = 'doug-documents' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'doug-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Owners can delete their private document objects" on storage.objects;
create policy "Owners can delete their private document objects" on storage.objects for delete to authenticated using (bucket_id = 'doug-documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

