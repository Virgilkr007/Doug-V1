# Verification plan

- `unit/`: domain validation, classification, and use-case behavior.
- `integration/`: Supabase adapters, migrations, RLS, and storage policy behavior.
- `e2e/`: signup, first tour, upload, retrieve, organize, and delete journeys.

For any sensitive operation, cover both the owning user and a different authenticated user. Use synthetic fixtures only.
