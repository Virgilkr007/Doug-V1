# Appflow integrations (V2 candidate)

Appflow is recorded as the working name for Doug's application integration and capture flow, pending confirmation of whether it refers to a specific platform or product.

## Intended user flow

1. User opens an external application or site.
2. User deliberately chooses **Save to Doug** through an approved integration.
3. Doug explains what information or document will be sent and where it will be stored.
4. User confirms the capture and chooses a category/sensitivity label.
5. Doug stores the document privately and records the integration, timestamp, and user action.
6. The user can inspect and revoke the integration from settings.

## Guardrails before build

- No silent page observation or background collection.
- Request only permissions needed for a user-initiated save action.
- Make the destination, data fields, and account visible before confirmation.
- Record usage only for events the integration can observe accurately.
- Define token storage, revocation, failure handling, and data deletion behavior.
- Form filling must show proposed values and require user review before submission.

This flow is outside V1 and should be implemented only after the core library is dependable.
