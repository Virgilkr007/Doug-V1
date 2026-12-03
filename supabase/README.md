# Supabase workspace

- `migrations/` contains ordered schema, index, RLS, and storage policy changes.
- `seed/` contains safe local development/demo data only; never use real personal documents.

Before the first schema migration, agree the document/folder model, ownership rules, quota model, deletion lifecycle, and supported file types. Every user-scoped table and storage operation must have an authorization policy and cross-user access coverage.
