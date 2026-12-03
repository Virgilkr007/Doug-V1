# Doug architecture

## Shape

Doug is a modular monolith. A single deployable application is divided into modules with explicit ownership and small interfaces. Clean architecture is applied inside each module:

```text
Presentation (pages/components)
        ↓
Application (use cases, input/output contracts)
        ↓
Domain (entities, validation, policy decisions)
        ↓
Infrastructure (Supabase/auth/storage adapters)
```

Dependencies point inward. Domain rules do not import UI or Supabase SDK code. Modules communicate through documented application interfaces rather than reaching into each other's internals.

## Proposed module ownership

- `auth`: account/session flow and auth-related UI state.
- `documents`: document metadata, upload lifecycle, listing, retrieval, organization, deletion.
- `classification`: user-selected category and sensitivity labels.
- `audit`: append-only records of meaningful in-product actions.
- `sharing`: reserved boundary; disabled in V1 until consent and access model are designed.
- `settings`: preferences, theme, quota display, account actions.
- `shared`: reusable UI primitives and infrastructure-neutral utilities only.

## Supabase responsibilities

- Auth: identity and session primitives.
- Postgres: user-owned document metadata, categories, preferences, and audit entries.
- Storage: private object bucket for document bytes.
- Row Level Security: enforce ownership for every user-scoped row.
- Storage policies: enforce ownership/path rules for every object operation.
- Edge Functions: add only for operations that cannot be safely done through RLS and a trusted server boundary; keep them in the same product boundary.

## Data ownership starting point

Every user-owned row includes `owner_id` referencing the authenticated identity, with indexes and constraints defined in migrations. Do not trust a client-supplied owner identifier. File object paths use an opaque user-scoped prefix and generated identifier, not a document name. Metadata stores the original display name separately.

Initial entities to validate before schema implementation:

- `profiles`: minimal user preferences and onboarding state.
- `documents`: owner, storage key, display name, MIME type, byte size, checksum if justified, category, sensitivity label, timestamps, lifecycle state.
- `folders`: optional hierarchy if folder semantics are confirmed.
- `document_events`: owner, document reference, action, timestamp, safe context fields.

## Security and privacy baseline

- Private storage bucket; no public object URLs.
- Short-lived signed access only after an authorized user request.
- RLS tests for owner and non-owner access on select/insert/update/delete.
- Validate file size/type and normalize names before storage; do not trust browser MIME claims alone.
- Treat uploaded content as untrusted; preview safely and avoid executing active content.
- Avoid logging document contents, secrets, or unnecessary PII.
- Deletion flow must account for both metadata and stored bytes, and report partial failure honestly.
- Use provider-managed encryption at rest and TLS for transport in V1. Doug does not claim client-side/zero-knowledge encryption in V1.
- Define backup, retention, account deletion, and incident response before public launch.

## Initial repository boundaries

`src/modules/<module>/` owns domain and application logic for that module. `src/infrastructure/supabase/` contains client setup and adapters. `src/app/` composes routes and modules. `supabase/migrations/` is the source of truth for schema and policies. `tests/` mirrors the risk levels and user journeys.

The web framework is Next.js. The API/server boundary will be selected per feature: prefer server-side authorization and Supabase RLS, never client-side hiding alone. Netlify Free is the initial host, with usage monitored against its monthly credit hard limit.
