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

## Phase 02 · 2026-12-15 · Design system and application shell

The user specified UI work for Phase 02, superseding the original access milestone. Reviewed the project files, documentation and installed Next.js routing guides. Updated the roadmap to keep access control pending before any private data is enabled. No dependency changes, real records, credentials, persistence, server operations or deployments.

- Built [design tokens and components](docs/DESIGN_SYSTEM.md), original illustrations for five species, a sunflower mascot, floral corners, notebook art and a meadow greeting. Kept the locally served Nunito and Playfair Display fonts.
- Home uses `/` with a `/home` redirect. The previous welcome remains at `/welcome`. The shared shell provides a skip link, settings and notification sheets, and persistent labeled navigation to Home, Calendar, Tasks, Focus and Garden.
- The shell intentionally displays Gom and the Manila timezone. Anyone accessing this preview can see them. Use synthetic tasks only. Weekly and monthly selection, temporary tasks and week-start preference share in-memory state. Reloading resets it. Focus previews a timer without recovery or history. Garden shows a guide without awarding flowers. Notifications do not request permission or send anything.

### Reproduce the checks

From the repository root on Windows with the existing dependencies and Playwright browsers installed, confirm that `npm.cmd prefix` prints this checkout. For a fresh install see [README](README.md#run-locally). Run these commands in PowerShell.

```powershell
$env:NEXT_TELEMETRY_DISABLED='1'
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
$env:BLOOM_TEST_PRODUCTION='1'
$env:BLOOM_SCREENSHOTS='1'
npm.cmd run test:e2e -- --workers=2
```

| Local check | Outcome |
| --- | --- |
| ESLint and strict typecheck | Both passed, no warnings or diagnostics. |
| Vitest | 22/22 passed, including 13 contrast pairs, 3 date cases and 6 environment cases. |
| Production build | Passed, including the five main routes, redirect and welcome. |
| Playwright | 22/22 passed across Chromium and WebKit. Covered all five routes at 320, 375, 390, 430, 768 and 1440 CSS px, plus 200% root type, landscape navigation, reduced motion, modal focus, keyboard tabs and temporary tasks. |

An existing Next dev server on port 3000 blocked a second dev instance. It was left running. The production test option starts the built app on loopback port 3173. The initial browser run exposed a focus restoration issue in both engines. Fixed cleanup timing and pointer focus before opening dialogs. A targeted grep retry hit Windows shell quoting, then the full suite passed. Terminal color warnings did not affect results.

### Visual review

Captured 30 Chromium viewport screenshots under ignored `out/phase02` (five routes × six widths). Reviewed Home on phone, tablet and desktop, plus representative Calendar, Tasks, Focus and Garden images. Adjusted the cloud and decorative accents behind the tagline on small screens and checked the revised phone captures. No page-level horizontal overflow was detected in the tested views. Short screens scroll to reveal content below the dock.

The browser runs do not verify physical iPhone insets, iOS keyboard behavior, VoiceOver or standalone mode. No production account checks were run. No credentials are needed to preview locally. [GitHub Actions](https://github.com/abet1/trixiey-app/actions/workflows/checks.yml) records hosted checks separately for each push.

**Stopped after Phase 02.**

## Phase 03 · 2026-12-15 · Interactive frontend prototype

The requested prototype supersedes the original Phase 03 storage milestone. Preserved the five-tab shell, welcome route, local fonts, original SVGs and Phase 02 controls. Added the [typed repository boundary](docs/ARCHITECTURE.md#phase-03-prototype-boundary), an in-memory implementation and a single reactive workspace. No new dependencies or external services.

**Fictional data only.** The four Psychology subjects, weekly classes, rooms, professors, deadlines, letters and prior sessions are examples relative to the current Manila day. They do not describe Gom’s actual university records. This build displays a persistent label. No credentials are needed. Any supplied BLOOM_DATA_MODE other than prototype fails configuration validation. No API or failed backend request can switch to mock records.

### Manual review

From this checkout verify `npm.cmd prefix` matches the project path. Follow [README](README.md#run-locally) for fresh installation. Run `npm.cmd run dev` and open [Home](http://localhost:3000). Use a single tab and fictional entries throughout. A full reload restores the examples.

1. Check the greeting, daily progress and focus total. Select a day in the week strip to see its schedule and tasks. Scroll for deadlines, the next exam and the rotating note.
2. In Calendar switch between Month, Week and Agenda. Add an exam for today. Check the Home countdown, rename it by opening the schedule entry and confirm deletion. The next exam should return. Try an end time before the start to see validation.
3. In Tasks search for working memory. Tap the title to edit the due date, notes, priority and subtasks. Use the sliders to filter and sort. Check the parent, review Home, Calendar and notifications, then reopen it. Search for a nonexistent title to see the empty state. Cancel and then confirm removal of a test task.
4. In Focus set one-minute durations, select a subject and start. Pause and resume, then visit Garden before completion. One completed focus adds one flower and updates weekly minutes. A break adds no flower. Inspect session history, milestones and the reset confirmation.
5. Open the gear. Add a semester, choose it as the default, create a subject and schedule a weekly class within the term. Check Home and Calendar. Overlaps require confirmation. Linked records block removal. Open Letters, toggle reminder settings, test quiet hours, edit the nickname and read About Bloom.

### Checks and screenshots

Verified on Windows with the existing dependencies. Reproduce the local run in PowerShell with port 3173 free.

```powershell
$env:NEXT_TELEMETRY_DISABLED='1'
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
$env:BLOOM_TEST_PRODUCTION='1'
$env:BLOOM_SCREENSHOTS='1'
npm.cmd run test:e2e -- --workers=2
```

| Gate | Final result |
| --- | --- |
| ESLint, strict TypeScript | Both passed. Corrected an initial calendar syntax error. |
| Vitest | 26/26 passed, including fixture isolation, revision conflicts, term boundaries, task projections, mode rejection and session credit. |
| Next.js production build | Passed. No Google configuration required. |
| Playwright | 32/32 passed across Chromium and WebKit. The first task test matched two progress labels. Both are now asserted separately. Terminal color warnings only. |

Captured 37 Chromium screenshots in ignored `out/phase03/`. Primary names use `<width>-<route>.png` for Home, Calendar, Tasks, Focus and Garden at 320, 375, 390, 430, 768 and 1440 px. Secondary images are `390-Subjects.png`, `390-Class-schedule.png`, `390-Semester-management.png`, `390-Letters.png`, `390-Notifications.png`, `390-Settings.png` and `390-About-Bloom.png`. Reviewed representative mobile and tablet captures. Adjusted the narrow header and checked `320-Home.png` and `320-Tasks.png` again. The automated checks also cover enlarged type and landscape navigation.

### Limitations

No authentication, Sheets, device notifications, offline persistence, real letters or background alarm guarantee. Use localhost or HTTPS for browser UUID support. Each instance is temporary. Weekly edits apply to the full series. The prototype credits completed sessions to their finish date and displays the ten most recent blooms while retaining the full count. Physical iPhone, VoiceOver and deployment remain untested. [GitHub Actions](https://github.com/abet1/trixiey-app/actions/workflows/checks.yml) reports hosted checks for each push. The loading skeleton and retry state handle initialization. The live data path and account controls remain deferred.

**Stopped after Phase 03.**

## Phase 04 · 2026-12-15 · Google authentication and Sheets persistence

The owner requested authentication and persistence for this phase. The original roadmap's remaining academic exception and restore work is deferred. No later phase, deployment, commit or push was started.

### Delivered

- Pinned next-auth 4.24.15 and google-auth-library 11.4.0 in the npm lockfile. Auth.js uses Google identity scopes, PKCE, state and nonce. Server checks require verified email, an exact allowlist and a Google subject pinned in production. The login is neutral. Every planner page, the layout and the workspace API independently require a valid session. Sign-out remains available when storage fails.
- Replaced the shell's in-memory repository with a protected aggregate [workspace API](docs/API_CONTRACT.md). Only tests import fictional records. A missing credential, malformed workbook or upstream outage cannot switch the app to sample data.
- Added a server-only service account client, typed row repositories, strict field mappings and Zod validation for [all 14 worksheets](docs/DATABASE_SCHEMA.md). Added Settings.sunday for the existing week-start preference. Initialization stops on incompatible headers or schema markers. It creates missing tabs and headers and seeds only Profile, Settings and SchemaMeta.
- Implemented batched reads, RAW writes, UTC audit timestamps, civil dates, server revision checks, UUID reconciliation, bounded read retries and quota reporting. Writes are verified by rereading. Stable keys handle replay of the latest confirmed change. A transport retry keeps the original operation and row IDs.

### Local verification

Windows, Node 24, local package.json and matching `npm.cmd prefix` confirmed. Installed with `npm.cmd exec --yes --package=npm@11.21.3 -- npm install --save-exact next-auth@4.24.15 google-auth-library@11.4.0 --no-fund`. npm reported zero vulnerabilities and a transitive node-domexception deprecation warning.

The initial production build revealed cached signed-out redirects. Requiring dynamic page rendering fixed the issue. Browser tests also exposed a synthetic repository replacing caller UUIDs. The fixture now preserves those IDs. A WebKit run exceeded five-second assertions during concurrent checks. The final run sequences the gates and allows 15 seconds for browser assertions.

| Final command in PowerShell | Result |
| --- | --- |
| `npm.cmd run lint` | Passed with zero warnings |
| `npm.cmd run typecheck` | Passed with zero diagnostics |
| `npm.cmd run test` | 34/34 passed across six files |
| `npm.cmd run build` | Passed. All planner pages and both API routes are dynamic |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2` | 38/38 passed in Chromium and WebKit against the production build on loopback, 320–1440 px |

The build and browser run used local networking permission. Node reported a color-output flag conflict in the browser runner. Git ignore checks covered .env.local, the private enrollment output and screenshots.

Local screenshots of the neutral 320 px login are in ignored `out/phase04/login-chromium.png` and `out/phase04/login-webkit.png`. Chromium review showed the bouquet, tagline, invitation and button fitting the screen without personal content. Browser access tests cover all 13 planner paths, direct GET and POST, invalid claims, expired and malformed cookies, CSRF rejection, authorized sessions, storage failure and sign-out. Workflow tests intercept browser requests with synthetic data. The API integration test uses a real encrypted test cookie with a simulated workbook.

### Manual verification and limits

No private Google credentials were available. `node --conditions=react-server scripts/init-db.mts` without an environment argument and `node scripts/identify.mts` without configuration both safely declined to proceed. Google consent, enrollment, token exchange, spreadsheet sharing, initialization on Google, real persistence after reload, hosted deployment and physical iPhone checks remain unverified.

1. Follow [Google setup](docs/GOOGLE_SETUP.md) privately. Create Bloom_Database_Dev and a dedicated service account. Configure the web client, exact local callback, secret, allowed identity and database settings in an ignored .env.local.
2. Run `npm.cmd run db:init -- development` twice with writers stopped. Confirm stable counts and headers. Start `npm.cmd run dev`. Test approved and denied accounts, create synthetic records, reload and verify each change, sign out and check direct API denial.
3. Use separate production resources and an HTTPS origin. Complete the local subject enrollment in the guide before enabling production. Never send credentials in chat or add them to Git.

The current endpoint covers the existing planner workflows. The resource-specific routes remain planned. Messages are read-only, notification delivery is disabled and running timers still reset on reload. Sheets lacks transactional revision checks. Simultaneous writers can lose edits or create conflicting physical rows. Partial multi-tab saves require inspection before resubmission. See the [recovery procedure](docs/DATABASE_SCHEMA.md). Use one writer at a time.

**Stopped after Phase 04.**

### 2026-12-16 · Live development workbook

Verified the service account against the supplied key locally, configured the ignored .env.local and confirmed Git ignores both files. Ran `npm.cmd run db:init -- development` successfully against Google Sheets. All 14 required worksheets validated. A second live initialization with write methods disabled completed without requesting changes. A batched read confirmed one row each for Profile, Settings and SchemaMeta. Node emitted a module-type performance warning. No academic test data was added. Google user sign-in, end-to-end planner saves and production remain unverified. The planner still requires sign-in pending a separate access change.

### 2026-12-16 · Phase 04 access revision

Removed Google Sign-In, the OAuth enrollment utility and next-auth at the owner's request. The service account still connects to Sheets. Use [private invitations](docs/GOOGLE_SETUP.md) with `npm.cmd run invite`. A one-time link expires after 24 hours. The first browser to redeem it gets a signed HttpOnly cookie for 90 days. Settings can forget that browser. Rotate the signing secret to revoke all access. Preserve the random redemption markers in workbook named ranges.

After checking the package root, ran `npm.cmd uninstall next-auth --no-fund --no-audit`, `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test` (34 passed), `npm.cmd run build` and `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2` (38 passed in Chromium and WebKit). All succeeded. A separate loopback test with the development service account successfully redeemed a fresh invite, denied replay, read the private workspace and cleared the cookie. It added one named range on the schema header and changed no academic records. The Git index was checked for local credentials and workbook identifiers. Deployment, physical phone testing and live academic edits remain unverified.
