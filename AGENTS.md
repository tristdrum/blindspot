# Blindspot

This is a personal project. Keep the existing lowercase copy, typography, themes, reveal behaviour and delivery choices. Do not add font weights. Use conventional commits without co-author trailers.

## Verify changes

Use Node 24, npm and Deno 2. Run `npm ci`, `npx playwright install --only-shell chromium` and `npm run check`. The check compiles both runtimes, builds with synthetic configuration, runs offline desktop and mobile tests and checks the compressed entry size. No development server or production credentials are required. Do not run a dev server. Run `npm run build` with real public configuration for a release. Never deploy the browser test build.

Keep dependencies pinned and both lockfiles current. Review major changes to Tailwind and Lucide against screenshots and the social icons. Check TypeScript against the supported range in typescript-eslint. Do not raise the entry budget to pass a regression.

## Release boundaries

- Use the personal Supabase launcher `~/.local/bin/supabase-personal` for hosted operations on Trist's Mac. Verify project and organisation, then review a migration dry run. Do not reuse credentials from another account.
- Only the Supabase URL and publishable key go into Vite. Keep provider, signing, mail and scheduler secrets out of source, logs, shell arguments and the client bundle. Never log feedback text.
- Preserve the order and failure behaviour in [the function runbook](EDGE_FUNCTION_SETUP.md). Use the public client without a sender session for nickname lookup, review and submission. Require signed review and CipherStash encryption on all inserts. Read feedback through the authenticated list function. Keep the digest notification-only. Test with synthetic data and clean it up.
- Git deploys the frontend. Changes to Supabase functions, secrets or migrations require a separate release. Verify the domain and the deployed functions independently.

## Analytics

Use [the aggregate report](scripts/activity-report.sql). Keep all visitor collection off feedback pages. Count successful submissions only through daily database totals. Preserve the fixed activity vocabulary, daily rollover, short deduplication retention, opt-outs and URL redaction in both Vercel scripts. Never record raw links, field input or user identities in activity metrics. Verify changes with the offline browser and Edge tests and check the deployed activity function independently.
