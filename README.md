# Doug

Doug is an open-source SaaS for keeping a person's essential records organized, searchable, private, and available when needed. The product starts with secure document storage and grows into a trusted personal records hub.

> **Working catchphrase:** Your details, kept safe by your dawg.

This repository is the product blueprint and application scaffold. The workflow is intentionally visible across product, architecture, design, implementation, and delivery documents.

## Product decisions

- **Product model:** SaaS (not FaaS), with an open-source codebase.
- **Architecture:** Modular monolith with clean boundaries between UI, application rules, and infrastructure.
- **Stack:** JavaScript, Next.js, Tailwind CSS, Framer Motion, and Supabase.
- **Hosting:** Netlify Free is the initial deployment target. It allows commercial use within its current 300-credit monthly hard limit.
- **V1 target:** A deliberately small first release, designed and load-checked for 100 users, with authentication, authorization, private document storage, and auditability.
- **V1 encryption:** Server-side/storage-provider encryption and sound key handling. Client-side/zero-knowledge encryption is excluded from V1.
- **V2 backlog:** Optional premium client-side encryption, browser extension, app integrations, and form-filling assistance.

## Workflow at a glance

1. Agree on product requirements and threat boundaries (`product/`).
2. Review system boundaries, data model, and access controls (`architecture/`).
3. Approve design tokens and interaction patterns (`design/`).
4. Implement one vertical slice at a time using the module structure in `src/`.
5. Add migration, unit, integration, and end-to-end coverage as each slice is built (`supabase/`, `tests/`).
6. Review release readiness against the staged plan (`roadmap/`).

See [`workflow/WORKFLOW.md`](workflow/WORKFLOW.md) for the working agreement and complete delivery loop.
See [`workflow/NETLIFY_HOSTING.md`](workflow/NETLIFY_HOSTING.md) for deployment setup and free-plan limits.

## Repository map

```text
app/           Next.js routes and interactive first UI slice
product/       Product brief, scope, and requirements
architecture/ System boundaries, data model, security decisions
design/        Brand tokens, themes, and UX flow
workflow/      How decisions and implementation move from idea to release
roadmap/       V1 milestones and V2 backlog
src/           Modular monolith application scaffold
supabase/      Database migrations and seed data
tests/         Unit, integration, and end-to-end test locations
extension/     Reserved for the V2 browser extension
appflow/       App integration and capture workflow notes
```

## Current status

The product blueprint, multi-folder scaffold, and first interactive UI slice are in place. Supabase integration and a deployable production data flow are not implemented yet.

