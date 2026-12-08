# Decision log

## Accepted

### Product model is SaaS

Doug is a hosted software service with an open-source codebase. The earlier FaaS wording is corrected to SaaS.

### Modular monolith

V1 will keep one application deployable with explicit module boundaries and clean architecture inside modules.

### Client-side encryption is V2

Client-side encryption is not part of V1. Keep it as a possible premium V2 feature. V1 still needs private access controls, transport security, provider-managed encryption at rest, and honest product copy.

### Brand palette

Burgundy, glossy light pink, and black are the brand directions. Each offers light, dark, and system/default modes.

### Application and hosting stack

Use Next.js, Tailwind CSS, and Framer Motion for the web interface, with JavaScript and Supabase for the application/data platform. Use Netlify Free as the initial host; watch the 300-credit monthly hard limit and review plan terms and usage before launch.

## Needs a decision

- Supabase project region and plan.
- Initial launch jurisdiction and privacy obligations.
- File size, quota, and supported format limits.
- Folder semantics and retention behavior.
- Meaning of “Appflow” and whether it names a specific integration platform.
