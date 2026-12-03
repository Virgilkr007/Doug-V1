# Netlify hosting workflow

## Why Netlify

Netlify Free currently permits commercial projects. Its Next.js adapter supports App Router, SSR, Server Actions, route handlers, and other major Next.js features. The free tier includes 300 credits per month with a hard limit; services can pause when the allowance is exhausted. Provider terms and quotas can change, so recheck before launch.

Official references:

- [Netlify Free plan and commercial use](https://www.netlify.com/solutions/web-applications/)
- [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [How Netlify credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)

## Deploy this project

1. Push the Doug project to a Git provider supported by Netlify.
2. Import the repository in Netlify and choose Next.js when prompted.
3. If the repository is the parent workspace, set the Netlify base directory to `outputs/doug`. If Doug is its own repository, use the repository root.
4. Use `npm run build` as the build command. Netlify's Next.js adapter configures the runtime automatically.
5. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` only after the Supabase project is ready. Do not add a service-role key to client-visible variables.
6. Deploy a preview first. Confirm the overview and auth routes load, then verify environment-specific Supabase redirect URLs.

For local development, run `npm run dev` from this directory.

## Credit awareness

Netlify's current usage model charges credits for production deploys, compute, bandwidth, and requests. The Free plan has a hard monthly cap and no automatic paid overage. Keep production deployments deliberate and monitor usage in the Netlify dashboard. V1's 100-user target is not a guarantee that all app usage will fit within free credits.

## Doug data boundary

Netlify hosts the Next.js app and its server functions. Supabase remains responsible for authentication, PostgreSQL data, and private document objects. Do not use Netlify's site assets as a personal-document store. Before accepting real documents, implement Supabase RLS, private Storage policies, retention/deletion handling, and backup/restore procedures.

No Netlify site has been linked or deployed yet. Deployment requires a Netlify account and repository connection; this workspace currently has no Git remote.
