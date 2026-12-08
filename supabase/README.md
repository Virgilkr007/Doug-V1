# Doug Supabase and Auth Setup

Doug V1 uses Supabase Auth with email and password, plus a private Supabase Storage bucket. The browser receives only the Supabase project URL and publishable key. Never use a service-role key in app code or a `NEXT_PUBLIC_` variable.

## 1. Configure the Supabase project

1. Create or select a Supabase project.
2. In **Authentication → URL Configuration**, set the Site URL to the deployed site URL. Add `http://localhost:3000/auth/callback`, `https://doug-v1.netlify.app/auth/callback`, and the matching `/auth/callback?next=/auth/reset-password` redirect URL as allowed redirects.
3. Configure email confirmation and SMTP for the expected launch behavior. Supabase's default email sender is rate-limited and intended for evaluation.
4. Apply the migrations in order in the Supabase SQL editor, or from the Supabase CLI after linking the intended project:
   - `202612030001_initial_documents.sql` creates the private document index and Storage bucket.
   - `202612070001_document_sensitivity_groups.sql` renames existing `General` labels to `Regular` and constrains the sensitivity values to `Regular`, `PII`, and `SPII`.
   - `202612070002_restore_general_sensitivity_group.sql` uses `General` as the user-facing and stored label, preserving records created while the group was named `Regular`.
   - `202612080001_client_side_spii_encryption.sql` adds the wrapped vault-key metadata, encrypted document envelopes, and the private vault row. Apply this migration before deploying the SPII encryption UI.
5. Copy the **Project URL** and the **publishable key** from Project Settings → API Keys.

## 2. Local environment

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Restart `npm run dev` after changing environment variables. Never commit `.env.local`.

## 3. Netlify environment

In the Doug Netlify site's **Site configuration → Environment variables**, add the same Supabase URL and publishable key, with `NEXT_PUBLIC_SITE_URL=https://doug-v1.netlify.app`. Trigger a new deploy after adding them. Confirm the deployed auth callback works before changing site visibility.

## 4. V1 access and document handling

- `proxy.js` refreshes cookie-backed sessions; protected pages independently call `auth.getUser()` on the server.
- `documents` uses owner-scoped row-level security for select, insert, update, and delete.
- The `doug-documents` Storage bucket is private. Object policies scope every operation to the authenticated user's UUID first path segment.
- Files are restricted to PDF, PNG, JPG, and WebP and a 20 MB maximum. Downloads use authenticated Storage operations, never public URLs.
- Sensitivity groups (General, PII, SPII) organize and filter documents. Users select each label before saving; Doug does not automatically classify document contents, and labels do not claim legal classification.
- New SPII file contents are client-encrypted by the browser before upload after the V2 encryption migration is applied. Existing SPII objects remain legacy provider-encrypted records until the user explicitly migrates them.
- The application stores no SPII vault passphrase or recovery code. The recovery code is generated client-side, shown once, and required for passphrase reset.
- Client-side encryption is excluded from V1 and remains a possible optional premium V2 feature.

## 5. Release walkthrough

`workflow/WORKFLOW.md` tracks the end-to-end build loop. For this slice: code and migration → project config → local signup/confirmation/sign-in/reset → owner isolation and private file actions → production env → private deploy smoke review → explicit visibility change.

