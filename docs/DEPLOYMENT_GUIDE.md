# Bloom 1.0.0 deployment guide

**Release on hold.** Prepare an isolated rehearsal first. No command in this guide grants permission to deploy, share a workbook or change a production resource. Get explicit approval for each live environment and its data before proceeding. Record results in the [release report](RELEASE_REPORT.md).

## 1. Choose the access boundary

Bloom opens immediately. Anyone reaching the web app can read and edit the shared planner and read released messages through the API. An unlisted address, robots directive, write proof or private Google Sheet does not make the planner private. Keep this build restricted to shareable data. For private academics, stop until a separately approved access layer covers both pages and APIs and has passed direct-request and installed-device tests. Verify the published repository and its history are appropriate for the recipient.

Google Sign-In was removed by owner decision. The server uses a service account. There is **no active OAuth callback**, no end-user Google token and no use for an OAuth client secret in this build. Do not register a live callback or enable an unused OAuth client. If Google sign-in is separately approved and implemented later, reserve these exact values for separate web clients, substituting the final domain.

| Context | Planned origin | Planned redirect URI |
| --- | --- | --- |
| Development | `http://localhost:3000` | `http://localhost:3000/api/auth/callback/google` |
| Production | `https://bloom.example` | `https://bloom.example/api/auth/callback/google` |

Follow [Google's exact redirect matching rules](https://developers.google.com/identity/protocols/oauth2/web-server). Recheck the actual callback path, verified identity, allowlist, cookie scope and fail-closed authorization before using them. Never use a wildcard, rotating preview URL or retired invitation link.

## 2. Prepare a trusted release checkout

1. Review all changed and untracked paths including configuration, icons, service worker, scripts, tests and lockfile. Record the reviewed commit and confirm CI is green on that exact revision. Do not upload a working directory that contains credential downloads. Prefer a fresh Git checkout. The supplied ignores are defense in depth.
2. Use Node 24.x and npm with the repository root as the working directory. Check `npm.cmd prefix` equals that directory and `package.json` exists. On Windows run the following in PowerShell, stopping at any failure. Use npm and npx on other platforms.

```powershell
npm.cmd ci
npm.cmd audit
npx.cmd playwright install chromium webkit
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
$env:BLOOM_TEST_PRODUCTION='1'
npm.cmd run test:e2e -- --workers=2 --reporter=dot
```

3. Keep port 3173 free. The browser suite blanks provider credentials and uses synthetic data. For local production-mode verification separately run `npm.cmd run start` and open the configured development origin. A production build by itself does not authorize live data access.

## 3. Isolate credentials and storage

Follow [Google setup](GOOGLE_SETUP.md) to create the correct owner-controlled restricted workbook, enable Sheets API, and share that file alone with its dedicated service account as Editor. Keep service account IAM privileges minimal. Use independent projects, spreadsheets and secrets for development and production. Never share the credentials file with the recipient as part of installing the app.

Configure local values in ignored `.env.local`. Configure the hosted values in [Vercel environment settings](https://vercel.com/docs/environment-variables) scoped to Production only. Avoid inherited production values in Preview. Use a separate development workbook and fixed approved origin for a rehearsal, or leave preview credentials unset. Verify exact names against [.env.example](../.env.example).

| Setting | Required value |
| --- | --- |
| BLOOM_ENV | `development` for local and isolated previews, `production` for the final production deployment |
| BLOOM_DATA_MODE | `sheets` |
| APP_ORIGIN | Canonical origin only, no slash or path. Use localhost for development and HTTPS for production. |
| BLOOM_DEVICE_SECRET | A unique 32-byte random value encoded as 64 lowercase hex characters, generated privately with a password manager. Binds write proofs to origin, stage and workbook. |
| BLOOM_SPREADSHEET_ID | Development targets Bloom_Database_Dev. Production targets Bloom_Database. Use the spreadsheet ID, never a tab gid. |
| GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY | Service account client email and full PEM. Preserve newlines or use literal backslash-n sequences. Omit surrounding dotenv quotes in Vercel. |
| BLOOM_EXPORT_KEY_HASH | Run `npm.cmd run export:key` in a trusted checkout. Transfer the owner key from the ignored file to the owner's password manager. Only the hash line's value goes on the server. Use independent keys per environment. |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY | Only the public part of the optional VAPID pair is browser-visible. |
| VAPID_PRIVATE_KEY, VAPID_SUBJECT, PUSH_ACCESS_KEY, PUSH_STORAGE_KEY, CRON_SECRET | Distinct server settings for opt-in delivery. Follow [notification setup](NOTIFICATIONS_SETUP.md). |
| SCRIPT_DISPATCH_SECRET | Optional separate scheduler secret. Omit unless deliberately enabling Apps Script. |

No Google credential, recipient key or owner key belongs in a NEXT_PUBLIC variable, URL, log or screenshot. The signed HTTPS alert cookie uses HttpOnly, SameSite Strict and Secure. The export endpoint requires the owner key on each request, independently of alert cookies. Verify the denial paths described below.

## 4. Initialize a clean production workbook

1. Use a separate trusted checkout with a temporary production `.env.local` only after authorization. Check for inherited environment overrides. Manually cross-check the workbook owner, ID, exact title and service account. Start with an empty restricted spreadsheet. Leave the blank default Sheet1 alone. Stop all writers, deployment traffic and schedulers. Never run initialization on a build hook or in CI.
2. Run `npm.cmd run db:init -- production` to inspect the proposed changes without writing. A new spreadsheet should report 14 new tabs, 14 headers and three defaults. Review mismatches before continuing. Existing installations need a private backup and [schema review](DATABASE_SCHEMA.md) first. Never delete headers or SchemaMeta to bypass validation.
3. After explicit authorization run `npm.cmd run db:init -- production --apply`. Repeat the preview. Expect zero changes. Inspect all 14 worksheet headers, v5 SchemaMeta, one Profile, one Settings, and zero academic, message, subscription and log records on a new workbook. No fixtures or sample seeds are applied. Verify the initial public profile is intentional.
4. If any write is uncertain, stop and inspect before repeating. Missing tables in a populated production workbook require recovery or a migration plan. Remove temporary production credentials from the checkout securely. Never run a local dev server with those credentials.
5. In the **isolated rehearsal only**, round-trip synthetic subjects, an occurrence exception, dated and undated tasks, a timer and an archived record. Verify [RAW writes](https://developers.google.com/workspace/sheets/api/reference/rest/v4/ValueInputOption) with a literal leading equals sign. Compare exports and rehearse [same-ID restore](OWNER_HANDOFF.md). Do not create demonstration records in production.

## 5. Prepare Vercel Hobby

1. Verify the owner's intended personal use and plan eligibility, project ownership, usage limits and absence of unintended paid services. Use a separate staging project or isolated Preview with matching development variables. Check production branch, repository access and automatic deployment settings before connecting Git. Importing or pushing can trigger deployment.
2. Use the Next.js preset, repository root, Node 24.x, install command `npm ci`, build command `npm run build` and framework-managed output. Disable remote tracking, session replay, unnecessary integrations and request body logging. Confirm a canonical HTTPS domain and update APP_ORIGIN to match it exactly. Verify credentials on the correct deployment scope. Rebuild after environment changes.
3. Obtain release authorization before creating a deployment or promoting a build. Verify the built revision, runtime and public assets. Check that client bundles, traces and deployment file lists exclude all private files. Check [Vercel function limits](https://vercel.com/docs/functions/limitations) for aggregate responses. An export above 4,000,000 bytes returns 413. Use a protected workbook backup instead.
4. [vercel.json](../vercel.json) schedules one daily GET to `/api/v1/internal/dispatch` with `0 0 * * *`. The [Hobby limit](https://vercel.com/docs/cron-jobs/usage-and-pricing) is daily frequency and hour-level precision. The server accepts 00:00–00:59 UTC, 08:00–08:59 Manila. Verify the [Vercel bearer](https://vercel.com/docs/cron-jobs/manage-cron-jobs) is delivered without redirects. Leave cron disabled in the project when push is unconfigured. The separate optional 15-minute Apps Script only calls the protected POST. Do not deploy a second Vercel schedule.
5. Review [Sheets quotas](https://developers.google.com/workspace/sheets/api/limits). Measure the complete request including provider latency, retries and serialization in isolated staging. Use 30 spaced warm loads with 1,000 synthetic tasks and 500 sessions, target p95 below two seconds and at most five Sheets calls per Home load. Stop if quotas tighten. Check for no provider traffic on ordinary timer ticks.

## 6. Verify before promotion

- Test Home and all deep links, /home and /login aliases, empty setup, offline writes and recovery. Check origin and revision rejection, export without a valid key, a previous rotated key, a cookie-only test send and both dispatch routes without their own bearer. Expect denial before protected data access. Test valid requests only against authorized isolated resources. Review [Next.js data security](https://nextjs.org/docs/app/guides/data-security).
- Check no-store on APIs, no secrets in browser assets, no private cache entries, only allowed notification destinations, and no unsolicited permission prompts. Verify visible error recovery without a fallback store. Complete the [physical checklist](IPHONE_ACCEPTANCE_TEST.md).
- Record owner approval, release commit, environment, schema, aggregate checks, device results and outstanding risks. Never declare readiness while required checks remain unverified.

## 7. Roll back safely

Block incoming writes and scheduler access first. Preserve current data privately. Record outstanding device queues before they replay. Restore the last compatible build and review its environment values, public access policy and schedule. Old deployments may still contain retired secrets. Use the [restore procedure](OWNER_HANDOFF.md) only when data rollback is needed. Compare counts and verify the schema, export, push revocations, offline queue and installed worker update before reopening. Revoke obsolete deployments and credentials. Never revert to the prior invitation build against an incompatible v5 workbook.
