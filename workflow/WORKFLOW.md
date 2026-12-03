# Doug working workflow

This is the shared engineering loop for turning each requirement into a reviewable, safe change. Requirements and constraints can evolve; update the relevant decision record before building dependent behavior.

## End-to-end delivery loop

1. **Capture the problem:** Write the user, need, expected outcome, and constraints in `product/`.
2. **Set acceptance criteria:** Describe normal flow, empty state, failure state, access rules, and observable success.
3. **Check security and data impact:** Identify sensitive fields, storage paths, permissions, retention, and audit events.
4. **Choose the smallest vertical slice:** Include UI, application logic, persistence, and feedback for one complete user outcome.
5. **Design the data contract:** Record tables, ownership, policies, storage behavior, and migration plan before wiring screens.
6. **Implement by module:** Keep UI, use cases, domain rules, and Supabase adapters in their designated boundaries.
7. **Verify the slice:** Add and run relevant unit/integration/e2e checks, then inspect the user journey and access boundaries.
8. **Review:** Check acceptance criteria, accessibility, error handling, privacy, and docs. Keep risky assumptions visible.
9. **Release deliberately:** Apply migrations in a controlled order, verify environment configuration, monitor errors, and document rollback steps.
10. **Learn and update:** Record user feedback, operational issues, and decisions before starting the next slice.

## Suggested V1 vertical slices

1. Authentication, session boundaries, and account shell.
2. First-use demo/tour and empty document library.
3. Upload one file with validation, private storage, and metadata record.
4. Browse, preview/download, search, and organize.
5. Classification and sensitivity labels.
6. Delete, recovery/retention behavior, and activity history.
7. Settings, theme choice, export/delete path, and release readiness.

## Definition of done for a slice

- Acceptance criteria cover success, loading, empty, and failure states.
- Authorization is enforced server-side/database-side; UI hiding is not treated as access control.
- Sensitive data is not written to logs or analytics without a reviewed reason.
- Database/storage changes have a migration and rollback/recovery note.
- Tests cover the risky business rules and access boundaries.
- The user-facing flow is keyboard accessible and works on narrow screens.
- Documentation and known limitations match the implementation.

## Collaboration cadence

- We will work in visible increments: show the current decision, folder/module being changed, and the next dependency.
- New constraints from the product owner take precedence and are added to the product brief or a decision record.
- Before choosing a framework, launch jurisdiction, file quotas, or encryption behavior, document the tradeoff and resolve the decision.
