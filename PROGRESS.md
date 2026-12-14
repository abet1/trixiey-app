# Bloom progress

## Phase 00 · 2026-12-14 · Planning only

Initial checkout on main had no commits, tracked files, AGENTS.md, README, PROGRESS, docs or application manifest. Reviewed the supplied brief. Created the three root documents and nine planning documents linked in the [README](README.md). No application code, dependency installation, account setup, production connection or deployment. Phase 01 has not started.

### Decisions

- One verified identity, isolated service account, typed server repositories and RAW Sheets writes. Keep course data online and recover only minimal timer state locally.
- Derive calendar, study totals and garden rewards from canonical records. Use stable operation IDs, conflict reporting and reconciliation without an exactly-once promise.
- Default to Manila civil time, opt-in generic reminders and a daily digest. No precise delivery or background alarm guarantee.
- Reviewed official Next.js, Auth.js, Google identity, Sheets, WebKit and Vercel references linked in [deployment](docs/DEPLOYMENT_GUIDE.md) and [security](docs/SECURITY_AND_PRIVACY.md).

### Verification

- Bloom lint, strict TypeScript, Vitest, Playwright and production build are blocked. There is no local package.json or source tree.
- Attempted npm run lint, npm run typecheck, npm run test, npm run test:e2e and npm run build. npm resolved an unrelated ancestor package named quest. Lint exited 1, the three middle scripts were missing and the build invocation was interrupted. None validates Bloom. No parent files were intentionally edited. Future gates require checking the local manifest and package root first.
- A Python inventory and cross-reference check passed for 12 Markdown documents, 30 local links, phases 00–12 in sequence, all 14 named worksheets in order and all 12 navigation destinations. Git status showed only the requested documents. External links were not exhaustively tested.

### Open decisions and manual dependencies

1. Which stable Auth.js release supports the selected stable Next.js and React versions? Verify before pinning. The current installation guide shows a beta.
2. Who will control Google Cloud, spreadsheet, GitHub and Vercel at handover? Confirm the authorized identity privately and validate a secure sub provisioning method. No accounts or access assumed.
3. Confirm iPhone/iOS test coverage, Monday week start, timezone-change behavior, focus qualification, proposed unlock thresholds, quiet hours, digest timing and 30-day log retention. Decide whether partial resets should count toward study time as proposed.
4. Confirm whether daily delivery suffices before considering Apps Script. Verify actual free quotas and provider terms before launch.
5. The owner supplies personal copy and academic details privately later. No invented letters, emails or schedules. See the [setup guide](docs/DEPLOYMENT_GUIDE.md) for phase-specific configuration.

Phase 00 stopped here until Phase 01 was explicitly requested.

## Phase 01 · 2026-12-15 · Project initialization

Read the project instructions, progress and planning documents before scaffolding this previously uncommitted checkout. Preserved the Phase 00 documents. Added the Next.js App Router shell, strict TypeScript and aliases, Tailwind, local variable fonts, original daisy illustration, server-only personalization, optional Zod origin validation, ignore rules, test configuration, CI and directory placeholders. The public root is the only page. No identity, storage, academic features, notifications or deployment were added.

See [README](README.md) for exact versions and local startup steps. Node 24.14.0 is pinned in .nvmrc. Reviewed [Node releases](https://nodejs.org/en/about/previous-releases), [Vercel runtimes](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), [Next.js](https://nextjs.org/docs/app/getting-started/installation), [Tailwind](https://tailwindcss.com/docs/installation/framework-guides/nextjs), [Vitest](https://vitest.dev/guide/) and [Playwright](https://playwright.dev/docs/intro). Deferred date handling and authentication dependencies until needed. Stable Auth.js compatibility remains a Phase 02 prerequisite.

### Setup observations

- Confirmed the local manifest and npm prefix before project commands. The sandbox blocked registry DNS. Outside it, npm 11.1.0 crashed while resolving Vitest peers on a fresh unlocked install. Used `npm.cmd exec --yes --package=npm@11 -- npm install --no-fund` to resolve with npm 11.21.3 without changing global npm.
- Replaced deprecated ESLint 9 and the conflicting preset with ESLint 10 plus Next and TypeScript plugins. Regenerated with `npm.cmd exec --yes --package=npm@11.21.3 -- npm install --package-lock-only --no-fund --prefer-offline`. Resolution warned about peer overrides during the transition. Audit reported zero vulnerabilities.
- `node node_modules/playwright-core/cli.js install --only-shell chromium webkit` installed the Windows browser binaries. No physical iPhone, standalone PWA or remote deployment was tested.
- The owner confirmed public GitHub publication including the specified recipient defaults and planning documents. This overrides the earlier private-repository assumption for source only. Keep all future personal data, credentials, real accounts and schedules out of Git.

### Local results on Windows

| Command | Result |
| --- | --- |
| `npm.cmd ci --prefer-offline --no-fund` | Passed with npm 11.1.0, 208 installed, zero reported vulnerabilities. `npm.cmd ls --depth=0` also listed optional Sharp WASM support packages @emnapi/runtime, @img/sharp-wasm32 and tslib as extraneous. |
| `npm.cmd run lint` | Passed with zero warnings. |
| `npm.cmd run typecheck` | Next route generation and strict tsc passed. |
| `npm.cmd run test` | 6/6 passed. Initial malformed URL validation threw, then reported the same field twice. A single nonthrowing refinement fixed both cases. |
| `npm.cmd run test:e2e` | 4/4 passed in Chromium and WebKit at 320 and 430 px. Checked welcome copy, no horizontal overflow and no recipient details in HTML. Playwright emitted a harmless terminal color warning. |
| `npm.cmd run build` | Passed. The sandbox first blocked Turbopack loopback connections. Retrying with local networking retained cached errors, so the failed cache was moved under ignored out/phase01 and a clean rebuild succeeded. |

Checked the static client files, welcome HTML and React payload for name, nickname and degree. No matches. No Google or Vercel setup needed. Follow the [local commands](README.md#run-locally) from the repository root. GitHub Actions results are separate from these local checks.

**Phase 01 stops here.** No Phase 02 work started.
