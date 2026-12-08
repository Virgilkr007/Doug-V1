# Doug roadmap

## Phase 0 — Product and system decisions

- Confirm target jurisdiction, document limits, folder behavior, and supported types.
- Select framework, hosting/deployment approach, and Supabase project plan.
- Define retention, backups, account deletion, support, and incident handling.
- Review data model and RLS/storage policy plan before schema work.

**Hosting note:** Start on Netlify Free. Its free plan currently permits commercial use but has a 300-credit monthly hard limit; monitor usage and plan a paid tier or migration before the app outgrows it.

## Phase 1 — V1 foundation

- Application shell, auth, route protection, and session lifecycle.
- First-use tour/demo and theme selection.
- Private document upload and metadata persistence.
- Library browse/search, document retrieval, organization, and deletion.
- User-managed categories and PII/SPII sensitivity labels.
- In-product activity history, account settings, and operational monitoring.
- Security, accessibility, and 100-user readiness review.

## Phase 2 — V1 release

- Verify policy behavior and cross-user isolation.
- Verify backup/restore and data deletion operations.
- Validate upload failures, retry behavior, and storage cleanup.
- Publish setup/deployment docs and release notes.

## V2 work in progress

- Optional client-side SPII encryption: AES-GCM key hierarchy, passphrase setup/unlock, offline recovery code, and encrypted uploads/downloads. Implementation is in progress; apply the additive Supabase migration and complete the security verification/release gate in `architecture/SPII_ENCRYPTION.md` before production use.

## Later V2 candidates

- Browser extension for explicit capture.
- Appflow/external application integrations.
- User-reviewed form-filling assistance.
- Usage records for integrations Doug can observe reliably.

## Release gate

V1 is ready only when core document flows work end to end, ownership rules have automated coverage, data lifecycle behavior is documented, and operational recovery has been rehearsed.

