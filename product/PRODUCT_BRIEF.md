# Doug product brief

## Problem

People accumulate essential records across paper, devices, inboxes, and services. They struggle to find the right version, know where a document has been used, and retrieve it during time-sensitive requests.

## Vision

Doug gives each person a private, organized record of important documents across life events, with clear control over access and use.

## Intended users

- Individuals managing identity, education, employment, health-adjacent, financial, and family records.
- People who need to retrieve documents quickly for applications, reviews, renewals, and life events.

## Product principles

1. **Private by default:** Every record belongs to an authenticated user and is inaccessible to other users unless an explicit sharing feature is later designed.
2. **Useful before clever:** V1 makes upload, organization, retrieval, and deletion dependable before adding browser or app automation.
3. **Visible control:** Users can understand what Doug stores and what actions have happened to their records.
4. **Minimal collection:** Store only the metadata needed to operate the product and user-selected classification.
5. **Engineering discipline:** Security and failure handling are part of each feature's acceptance criteria.

## V1 scope

- Sign up, sign in, sign out, password recovery, and session handling.
- Private account setup and a guided first-use tour/demo.
- Upload files and folders, with validation, progress, retry, and clear error states.
- Browse, search, preview/download, organize, and delete records.
- User-managed document categories and sensitivity labels, including PII and SPII.
- Private storage and per-user authorization enforced in the database and storage policy layer.
- Activity history for important actions within Doug: upload, view/download where observable, rename/move, classification change, and deletion.
- Account settings, theme selection, data export/delete request path, and support entry point.
- Initial capacity target: 100 users. This is an operating target, not a security certification or scale guarantee.

## V1 exclusions

- Client-side/zero-knowledge encryption. Record as a premium V2 option; see `../roadmap/ROADMAP.md`.
- Browser plug-in/extension.
- Automatic observation of activity on third-party sites.
- External application integrations or automatic capture.
- Autofill of applications and forms.
- Shared accounts, delegated access, or public links until their threat model and consent UX are specified.
- Automated document recognition/classification unless separately prioritized.

## V2 candidates

- Optional premium client-side encryption with explicit recovery/key-loss design.
- Browser extension with explicit user-initiated capture and per-site disclosure.
- Appflow integrations for user-approved save/import actions from external applications.
- Form/application assistance that fills only after user review and confirmation.
- Per-site record of information usage, scoped to integrations Doug can reliably observe and explain.

## Success measures for V1

- A new user can create an account and complete the first-use tour without assistance.
- A user can upload, locate, download, organize, and delete a document with clear feedback.
- Cross-account reads/writes fail in authorization checks, including direct API/storage attempts.
- Failed or interrupted uploads do not silently create corrupt or misleading records.
- The team can explain and inspect important in-product record actions.
- The service can support the first 100 users within an agreed storage and operating budget.

## Open product decisions

- Which file types, per-file size, total storage quota, and retention defaults are supported?
- Is folder upload represented as folders, tags, or both?
- What exactly qualifies as SPII in Doug's classification vocabulary, and is classification user-assigned or inferred?
- Which jurisdictions and privacy obligations are in the initial launch scope?
- Which hosting region and Supabase plan are appropriate?
- Does "Appflow" refer to a specific integration platform/product, or is it the name for Doug's app integration workflow? Treat it as a V2 integration concept until clarified.
