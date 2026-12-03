# Doug

Doug is an open-source SaaS for keeping a person's essential records organized, searchable, private, and available when needed. The product starts with secure document storage and grows into a trusted personal records hub.

> **Working catchphrase:** Your details, kept safe by your dawg.

The product blueprint and implementation workflow are intentionally visible across product, architecture, design, implementation, and delivery documents.

## Product decisions

- **Product model:** SaaS (not FaaS), with an open-source codebase.
- **Architecture:** Modular monolith with clean boundaries between UI, application rules, and infrastructure.
- **Stack:** JavaScript, Next.js, Tailwind CSS, Framer Motion, and Supabase.
- **Hosting:** Netlify Free is the current deployment target; verify current platform limits before relying on them for production capacity.
- **V1 target:** A deliberately small first release designed for 100 users, with authentication, authorization, private document storage, and auditability.
- **V1 encryption:** Supabase-managed encryption at rest and transport security. Client-side/zero-knowledge encryption is excluded from V1.
- **V2 backlog:** Optional premium client-side encryption, browser extension, app integrations, and form-filling assistance.

## Workflow at a glance

1. Agree on product requirements and threat boundaries (`product/`).
2. Review system boundaries, data model, and access controls (`architecture/`).
3. Approve design tokens and interaction patterns (`design/`).
4. Implement vertical slices using the module structure in `src/`.
5. Add migrations and verification coverage as each slice is built (`supabase/`, `tests/`).
6. Review release readiness against the staged plan (`roadmap/`).

See [`workflow/WORKFLOW.md`](workflow/WORKFLOW.md) for the working agreement and complete delivery loop.
See [`workflow/NETLIFY_HOSTING.md`](workflow/NETLIFY_HOSTING.md) for deployment setup.
See [`supabase/README.md`](supabase/README.md) for Supabase auth, local setup, and deployment configuration.

## Repository map

```text
app/           Next.js routes and interactive UI
product/       Product brief, scope, and requirements
architecture/  System boundaries, data model, security decisions
design/        Brand tokens, themes, and UX flow
workflow/      How decisions and implementation move from idea to release
roadmap/       V1 milestones and V2 backlog
src/           Modular monolith application and infrastructure
supabase/      Database migrations and setup guide
tests/         Verification locations (add as requested per working agreement)
extension/     Reserved for the V2 browser extension
appflow/       App integration and capture workflow notes
```

## Current status

The Supabase project is connected, the documents migration is applied and verified, and the exact production/development auth callbacks are configured. Netlify has the public Supabase URL/key and site URL, and the latest auth-enabled build is live privately. The public landing page and signup route are verified; an end-to-end signup still needs a real mailbox, and public visibility remains a deliberate final step.
