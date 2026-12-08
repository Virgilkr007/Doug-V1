-- V2 optional client-side SPII encryption envelope.
-- Existing SPII records remain version 0 (provider-managed encryption only)
-- and are never silently represented as client-side encrypted.

alter table public.documents
  add column if not exists encryption_version smallint not null default 0,
  add column if not exists content_iv text,
  add column if not exists key_wrap_salt text,
  add column if not exists key_wrap_iv text,
  add column if not exists wrapped_document_key text;

alter table public.documents
  drop constraint if exists documents_encryption_version_check,
  add constraint documents_encryption_version_check
    check (encryption_version in (0, 1)),
  drop constraint if exists documents_encryption_envelope_check,
  add constraint documents_encryption_envelope_check check (
    (encryption_version = 0 and content_iv is null and key_wrap_salt is null
      and key_wrap_iv is null and wrapped_document_key is null)
    or
    (encryption_version = 1 and sensitivity = 'SPII' and content_iv is not null
      and key_wrap_salt is not null and key_wrap_iv is not null and wrapped_document_key is not null)
  );

-- New SPII rows must declare an encryption envelope. Existing version-0 SPII
-- rows are grandfathered, so they can still be read and deleted. The browser
-- client remains responsible for actually encrypting bytes before upload.
create or replace function public.enforce_spii_encryption_for_new_rows()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.sensitivity = 'SPII' and new.encryption_version = 0 then
      raise exception 'New SPII documents require the client-side encryption envelope.';
    end if;
    return new;
  end if;

  if new.sensitivity = 'SPII' and new.encryption_version = 0
      and (old.sensitivity is distinct from 'SPII' or old.encryption_version is distinct from 0) then
    raise exception 'New SPII documents require the client-side encryption envelope.';
  end if;
  return new;
end;
$$;

drop trigger if exists documents_require_spii_encryption on public.documents;
create trigger documents_require_spii_encryption
  before insert or update on public.documents
  for each row execute function public.enforce_spii_encryption_for_new_rows();

create table if not exists public.document_vaults (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  version smallint not null check (version = 1),
  kdf text not null check (kdf = 'PBKDF2-HMAC-SHA-256'),
  kdf_iterations integer not null check (kdf_iterations = 600000),
  kdf_salt text not null,
  passphrase_iv text not null,
  wrapped_vault_key text not null,
  recovery_iv text not null,
  recovery_wrapped_vault_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.document_vaults enable row level security;
revoke all on table public.document_vaults from anon;
grant select, insert, update on table public.document_vaults to authenticated;

drop policy if exists "Owners can read their document vault" on public.document_vaults;
create policy "Owners can read their document vault"
  on public.document_vaults for select to authenticated
  using ((select auth.uid()) = owner_id);
drop policy if exists "Owners can create their document vault" on public.document_vaults;
create policy "Owners can create their document vault"
  on public.document_vaults for insert to authenticated
  with check ((select auth.uid()) = owner_id);
drop policy if exists "Owners can update their document vault" on public.document_vaults;
create policy "Owners can update their document vault"
  on public.document_vaults for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- AES-GCM adds a 128-bit authentication tag (16 bytes) to each file.
update storage.buckets
set file_size_limit = 20971536,
    allowed_mime_types = array['application/pdf','image/png','image/jpeg','image/webp','application/octet-stream']
where id = 'doug-documents';

