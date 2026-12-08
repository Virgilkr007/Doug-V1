# Application source layout

```text
app/                         Route and application composition
modules/auth/                Authentication and session use cases
modules/documents/           Upload, library, retrieval, organization, deletion
modules/classification/      Category and sensitivity rules
modules/audit/               In-product activity history
modules/sharing/             Reserved; no V1 sharing behavior
modules/settings/            Preferences and account settings
shared/ui/                   Reusable accessible UI components
shared/lib/                  Framework-neutral helpers
infrastructure/supabase/     Supabase clients and adapters
```

The SPII browser encryption boundary lives in `modules/documents/security/client-vault.js`. It must remain client-only and use the Web Crypto API; do not move passphrases, recovery codes, plaintext, or unwrapped keys into a server action or Supabase adapter.

Each module should eventually contain its own `domain/`, `application/`, `infrastructure/`, and `ui/` folders where needed. Add these when the first vertical slice is implemented; avoid empty abstraction layers that have no use yet.

Use JavaScript modules with focused functions and JSDoc comments for public contracts and non-obvious decisions. Keep comments useful and current rather than narrating every line.

