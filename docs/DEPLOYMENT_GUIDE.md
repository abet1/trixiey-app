# Future deployment guide

No external setup has been performed. The owner must supply account access and private values outside version control. Use synthetic data until release checks pass.

## Dependencies and local work

1. In Phase 01 verify supported Node LTS across local, CI and Vercel. Check stable Next.js, React, strict TypeScript, Tailwind, ESLint, Lucide React, date-fns, timezone adapter, Zod, Vitest and Playwright compatibility. Pin the runtime, commit npm lockfile and record versions. Add Google, auth and Web Push libraries only in their phases.
2. Review [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) and [Auth.js installation](https://authjs.dev/getting-started/installation). The latter illustrates a beta. Confirm a supported stable Auth.js/Next.js combination before committing to versions. If unavailable document the conflict and seek a decision before adopting a prerelease or substituting technology.
3. After scaffolding, use npm ci, install Playwright browsers, configure ignored local environment values, then npm run dev. Provide scripts from the [test plan](TEST_PLAN.md). Keep local secrets, exports, traces, auth state and keys ignored before creation. Commit only placeholder variable names.
4. Use a private GitHub repository. Run pull-request checks with synthetic data and no production credentials. Keep preview isolated with a fixed approved callback origin or disable private features by failing closed. Never route previews to production data.

## Proposed configuration

| Scope | Names and purpose |
| --- | --- |
| Server identity | APP_ORIGIN, AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, BLOOM_ALLOWED_EMAIL, BLOOM_ALLOWED_SUB. Map explicitly to the chosen stable Auth.js version. |
| Server database | GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY, BLOOM_SPREADSHEET_ID. Preserve key newlines. |
| Server delivery | VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET. Optional separate SCRIPT_DISPATCH_SECRET only when enabled. |
| Public | NEXT_PUBLIC_VAPID_PUBLIC_KEY only. |

Validate required settings at server use. Missing auth or data configuration blocks protected operations. Missing optional push configuration disables delivery. Separate development and production credentials, spreadsheets, OAuth clients, keys and deployments. Never print environment values.

## Provision and release

1. Create isolated Google Cloud configurations. Enable Sheets API. Create a dedicated service account per environment. Create private Bloom_Database and a separate development workbook. Share each only with its owner and matching service account as editor. Initialize all [headers](DATABASE_SCHEMA.md), verify version, test RAW round trip and confirm unrelated access denied. Keep backups outside the repository.
2. Configure a Google web OAuth client and consent audience for the authorized account. Register exact origins and callback path `/api/auth/callback/google` for each environment after verifying the selected auth version. Check testing-mode restrictions. Configure verified identity privately. No public signup.
3. Link the private repository to a personal Vercel Hobby project only with authorization. Choose supported Node runtime and HTTPS origin. Set scoped environment variables, disable analytics and session capture, verify logs redact data. Run production build and smoke checks against safe staging before production promotion.
4. Validate [Next.js PWA guidance](https://nextjs.org/docs/app/guides/progressive-web-apps). Provide 192 and 512 px manifest icons plus maskable and 180 px Apple touch assets. On iPhone Safari open the HTTPS site, Share → Add to Home Screen, enable web app mode if offered, add and launch from icon. Verify standalone sign-in, safe areas and offline timer restoration.
5. Generate distinct VAPID pairs privately. Follow [WebKit push guidance](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). Target iOS 16.4+ Home Screen web apps with runtime capability checks. Tap Enable only after an explanation, test generic delivery, quiet hours, denial and unsubscribe.
6. Configure one production Vercel cron GET to `/api/v1/internal/dispatch` with `0 0 * * *` (00:00 UTC, 08:00 Manila nominal). Verify Authorization bearer delivery with CRON_SECRET. [Hobby scheduling](https://vercel.com/i/event-driven-architecture) has hourly precision. Check [cron management](https://vercel.com/docs/cron-jobs/manage-cron-jobs) before release. No precise alarms. Optional Apps Script may only invoke the separate protected route with its own secret and replay controls. Disable overlapping schedules and review quotas before enabling.
7. Review [Sheets limits](https://developers.google.com/workspace/sheets/api/limits) and [RAW behavior](https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueInputOption). At planning time read and write limits each include 60 requests/minute/user/project and 300/minute/project. Recheck current Hobby, function, build, GitHub and Google quotas. Batch and throttle, leave headroom, disable optional scheduling before adding cost. No paid upgrade without approval.

## Release and rollback

Record release commit, schema version and sanitized smoke results. Verify identity denial, writable test record in isolated staging, export, timer recovery, cache contents and scheduled authorization. For failure pause writes and dispatch, roll back to the last compatible deployment, restore the protected pre-migration snapshot if necessary after reconciling intervening writes, verify counts and permissions, then resume. Rotate any exposed secret before reopening.
