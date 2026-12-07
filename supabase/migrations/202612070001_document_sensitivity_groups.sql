-- Rename the V1 "General" sensitivity group to "Regular" for a clearer
-- user-facing filter. Keep existing document assignments during the update.
alter table public.documents
  drop constraint if exists documents_sensitivity_check;

update public.documents
set sensitivity = 'Regular'
where sensitivity = 'General';

alter table public.documents
  add constraint documents_sensitivity_check
  check (sensitivity in ('Regular', 'PII', 'SPII'));
