-- Match the user-facing sensitivity group name in the upload and filter UI.
-- This preserves records created while the value was temporarily named Regular.
alter table public.documents
  drop constraint if exists documents_sensitivity_check;

update public.documents
set sensitivity = 'General'
where sensitivity = 'Regular';

alter table public.documents
  add constraint documents_sensitivity_check
  check (sensitivity in ('General', 'PII', 'SPII'));
