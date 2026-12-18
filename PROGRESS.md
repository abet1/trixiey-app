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

## Phase 05 · 2026-12-16 · Semesters, subjects and class schedules

The owner specified academics for Phase 05. Task expansion from the earlier roadmap is deferred.

### Implementation

- Added editable terms and one nullable active semester through Settings. Active status sets the default for new subjects. All unarchived terms contribute classes within their inclusive dates, including overlapping terms.
- Subject forms include a named color swatch, code, professor, optional notes and room. Weekly meetings include local weekday, time, room, class type and separate notes. Archiving hides affected classes, preserves links and history, and clears the active selection when needed.
- Home, Calendar and the weekly timetable use the same civil date projection. Asia/Manila is the default. The list view includes class notes. ScheduleExceptions stores one deterministic record per changed original date. Moving, cancelling and restoring never generate future class rows.
- Server validation checks active parents, date and time bounds, dependent exceptions, revision and reference integrity. Server overlap warnings include the affected subject, date and times. Save anyway confirms the conflict. Editing fields resets confirmation. Editors keep the draft on failure.
- Added the [schema v2 migration and recovery plan](docs/DATABASE_SCHEMA.md) and updated the [workspace contract](docs/API_CONTRACT.md). No new packages.

### Checks and results

Confirmed package.json and matching `npm.cmd prefix`. The first type check identified incomplete fields and generic snapshot typing during implementation. The first full Playwright run passed 40 of 42 cases. An old test matched both an occurrence and the weekly series during navigation. It now waits for Home and checks the schedule link. Added an archive and history workflow.

| Final command | Result |
| --- | --- |
| `npm.cmd run lint` | Passed with zero warnings |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run test` | 43/43 passed across seven files |
| `npm.cmd run build` | Passed. Private routes remain dynamic |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2` | 44/44 passed across Chromium and WebKit |

Reviewed 320 px fixture screenshots at `out/phase05/week-chromium.png` and `out/phase05/week-webkit.png`. The compact heading, week controls, day labels and meeting times fit within the viewport. The automated suite also exercises list mode, 375 px overlap confirmation and the existing shell width matrix. Physical iPhone, VoiceOver and hosted deployment remain unverified.

### Development workbook

Verified the migration and repeat run on an in-memory copy of the live development workbook. Its academic grids were empty. Ran `npm.cmd run db:migrate -- development` twice. The first command saved a private local snapshot under ignored .private, changed the Subjects and Schedules headers and added the SchemaMeta v2 marker. Readback matched the transformed copy. The repeat validated v2 with no further writes. Node emitted a module-type performance warning.

An isolated production build on loopback with development configuration denied anonymous API access and redeemed a test invitation, adding one named range. The authorized workspace read, Manila timezone, three academic routes and cookie removal passed. Academic mutation tests used synthetic fixtures. No academic rows were added to Google. Production was untouched. Existing v1 deployments must follow the migration procedure before using the new build. Sheets still lacks transactional isolation between concurrent writers.

### Manual review

1. Run `npm.cmd run dev` and open Bloom in a remembered browser. If needed, run `npm.cmd run invite` separately and open the resulting private localhost link.
2. In Settings open Semester management, create a term spanning today and make it active. Add a subject and two weekly classes. Check both views, including an overlapping time and a back-to-back time.
3. Tap one meeting to move it across weeks. Compare Home and Calendar, then use Changed classes to cancel and restore it. Reload to verify persistence. Archive the active term and verify that the selection clears and history remains.

**Stopped after Phase 05.**

## Phase 06 · 2026-12-16 · Calendar, tasks and academic countdowns

### Delivered

- Home and the three Calendar views use the same civil-day projection. It merges weekly meetings and exceptions with events and dated tasks. Dates use the workspace timezone, Asia/Manila by default. A task has one ID and never creates an Events row. Clearing its deadline removes it from Calendar.
- Quick add uses the selected day on Home and Calendar. Tasks starts undated except in Today. The editor supports four priorities, subject, notes, deadline, time, ordered subtasks, explicit completion and reopening. Deletion archives the record after confirmation. Search includes steps. Combine status, subject, priority and deadline filters and sort by deadline, priority or newest.
- Home links daily progress to Today. Upcoming deadlines count local calendar days. Open date-only tasks become overdue at the following local midnight and timed tasks at their due minute. Completed tasks leave reminders. Exams, semester breaks and custom countdowns use start dates. All-day ranges include their last day. Timed ranges exclude their end. Finished events stay in calendar history with an end or past label.
- The server validates time pairs, intervals, priorities, colors, dates, subject references and step ownership. Clients wait for the confirmed snapshot. Failed writes retain drafts and reuse creation and operation IDs for unchanged retries. Separate Sheets appends and updates still lack transactional isolation. Refresh before resolving conflicts or abandoning a save with an uncertain result.

### Development workbook

Ran the [v3 migration](docs/DATABASE_SCHEMA.md) twice in memory on a copy of the development workbook. Its academic grids were empty. Verified unchanged entity rows, then ran `npm.cmd run db:migrate -- development` twice. The first run backed up the managed grids under ignored .private, added Events.color and the calendar-v3 schema marker and verified readback. The second validated v3 with no changes. Node reported a module-type performance warning. Existing v1 and v2 installations need the documented migration before starting this build.

An isolated production build on loopback with a temporary development signing key rejected anonymous workspace reads. Authenticated reads of the upgraded Google workbook, timezone, Calendar and Tasks pages and clearing the test cookie passed. CRUD and failure tests used synthetic data. No academic rows were written to Google. No production workbook, deployment or physical iPhone was tested.

### Checks

Verified local package.json and `npm.cmd prefix`. The first browser suite passed 52 cases. Added a clock rollover check after connecting the Today filter to Home. A simulated future leap day exceeded the test session expiry on visibility change. Moved the test to the previous leap day to exercise the same midnight transition with a valid session.

| Final command | Result |
| --- | --- |
| `npm.cmd run lint` | Passed with zero warnings |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run test` | 50/50 passed across eight files |
| `npm.cmd run build` | Passed with dynamic private routes |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2` | 54/54 passed across Chromium and WebKit, including the midnight case in a Los Angeles browser |
| `git diff --check` | Passed. Reviewed changed and untracked files for local credentials and checked ignore rules for screenshots and private snapshots |

Reviewed the 320 px synthetic screenshots at `out/phase06/month-chromium.png`, `out/phase06/month-webkit.png`, `out/phase06/tasks-chromium.png` and `out/phase06/tasks-webkit.png`. Month controls and task tabs fit without horizontal scrolling. The shell suite checks widths of 320, 375, 390, 430, 768 and 1440 px.

### Manual review

1. Run `npm.cmd run dev` and open a remembered development browser. If needed, use `npm.cmd run invite` and open the ignored private link.
2. From Calendar, add a two-day break and a timed exam. Compare month, week, agenda and Home. Move the exam and check the countdown. Confirm deletion removes it everywhere.
3. Add an undated task. Add a subject, steps and deadline, then check it on Calendar. Open Today from Home, reopen it, remove its date and reload. Check that Tasks still lists it and Calendar does not.
4. In a test environment, interrupt a save and verify the draft survives. Retry unchanged and check for one record. Review small-screen keyboard interaction, touch targets and VoiceOver on an iPhone.

**Stopped after Phase 06.**

## Phase 07 · 2026-12-16 to 2026-12-17 · Focus timer and session history

### Delivered

- Focus, short break and long break use 25, 5 and 15 minutes by default. Settings allow 1–180 whole minutes and 1–12 rounds per long break, default four. Running and paused sessions retain the plan from their start. Subjects and tasks are optional.
- Start, pause, resume, reset, skip break and completion are explicit state transitions. A running phase uses the start instant plus the remaining plan. Pausing closes an active interval. Returning late completes only that phase at its target. A completed phase offers the next mode and waits for Start. Confirming a reset keeps positive active focus time as a partial record without a flower or cycle credit. Breaks add no study time. Totals split active intervals at local midnight.
- IndexedDB stores one workspace record for timer state, local mute preference and pending results. The authenticated environment and profile ID partition records. Tabs use transactional revision checks, BroadcastChannel and a Web Lock for sync. The immutable session UUID also identifies the operation on every retry. Only matching acknowledgments remove queued results. Conflicts stay visible for review. See [recovery protocol](docs/ARCHITECTURE.md).
- The Focus view includes a floral progress ring, reduced-motion support, gesture-enabled chime, mute control, settings sheet, history, pending status and retry. A confirmed online sign-out clears timer partitions across this browser. Cancel to keep unsynced work. Expiry leaves the recovery state for reauthorization. A failed offline sign-out keeps the queue and requires reconnecting.

### Development and limits

Verified the [v4 migration](docs/DATABASE_SCHEMA.md) twice on an in-memory development copy. The academic grids were empty. Ran `npm.cmd run db:migrate -- development` twice. The first run saved a private snapshot under ignored .private, added FocusSessions.taskId and the focus-v4 marker and verified all grids. The second run validated v4 without writes. Node reported a module-type performance warning. Existing v1–v3 workbooks require migration. No production workbook was changed.

Every browser profile has its own run and cycle counter, initially seeded from completed history. Independent devices can overlap. Sheets does not provide transactional isolation between writers. Duplicate session IDs with identical immutable data and operation ID count once even when server audit times differ. Divergent records require review. Device clock changes can affect timing. Correct a backward clock and retry. Site-data eviction can lose pending results. Timer recovery requires IndexedDB, Web Locks and BroadcastChannel.

Offline finishing works in an already loaded, authorized planner. Opening a closed private page still needs an online workspace read. iOS can suspend the app or audio. Completion sound is best effort and may need another tap after reload. Physical iPhone sleep, actual speaker output, VoiceOver and hosted production remain unverified.

### Verification

Confirmed the checkout package.json and matching `npm.cmd prefix`. The production build on loopback with a temporary signing key denied anonymous API access, read the actual development v4 workspace and its timer partition and Manila timezone, opened the protected Focus page and cleared the test cookie. Session mutations, retries and outage simulations used synthetic records. No live study session was added.

The first targeted Playwright run found an ambiguous alert locator and a check that read the local queue before sync. Scoped the alert and waited for acknowledgment in both tabs. The full suite initially passed 64 of 66 tests. Updated the existing sign-out test to confirm the new warning. A later WebKit run caught a rapid Pause and Reset sequence using a stale revision. Controls now wait for the IndexedDB write to finish, and stale reset confirmations display a review message.

Reviewed the paused timer with synthetic data at 320 px in `out/phase07/focus-chromium.png` and `out/phase07/focus-webkit.png`. The dial, mode selector and controls fit without horizontal scrolling. Task selection and history are reachable below the fold.

After reconnecting to the workspace, repeated the gates for the revision guard. The first `npm.cmd run test` on the slower host passed 59 of 60. The authorization test exceeded the five-second limit. A single worker and longer command-line timeout passed all cases with the same assertions.

| Command | Result |
| --- | --- |
| `npm.cmd run lint` | Passed with zero warnings |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run test -- --maxWorkers=1 --testTimeout=30000` | 60/60 passed across nine files |
| `npm.cmd run build` | Passed. Focus, the planner pages and private API remain dynamic |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=1` | 66/66 passed, 33 Chromium and 33 WebKit, including rapid Pause and Reset |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=1 --project=webkit --repeat-each=3 -g "focus controls and garden guide"` | 3/3 additional WebKit runs passed |
| `git diff --check` | Passed. Checked 60 modified and untracked files for local secrets and confirmed exclusions for .env.local, snapshots and screenshots |

### Manual review

1. Run `npm.cmd run dev` and open the authorized development planner. Use `npm.cmd run invite` for a private one-time link if needed. Open Focus and set one-minute durations and a two-round cycle for a short trial.
2. Choose a task, start and pause. Reload, wait and resume. Compare a second tab. Lock the phone through the deadline, then reopen. Check for one completed result, the offered break and no automatic start.
3. Skip the break. Finish the second round with the loaded page offline. Reconnect, check for a single synced result and the long break. Confirm the warning before forgetting this browser, then cancel to keep access.
4. Check that reset retains only active time, breaks add no study minutes and mute is remembered. Restore preferred durations afterward.

**Stopped after Phase 07.**

## Phase 08 · 2026-12-17 · My Little Garden, achievements and study analytics

### Delivered

- Garden and Home use authenticated FocusSessions and Tasks from the existing v4 workspace. No new worksheet, migration, credentials, counters or packages. Pending timer records stay separate until confirmed. The Sheets reader collapses multiple physical rows for the same immutable session when only server audit times or delivery IDs differ. Conflicting study values still fail closed.
- A full focus with recorded active time matching the plan earns one flower keyed by its session UUID. Finish instant and UUID determine the order. Flowers 1–4 are daisies, 5–9 tulips and 10 onward sunflowers. Earlier flowers remain in their plots. A new illustrated landscape shows at most ten blooms, with plot navigation, a text journal and reduced-motion support. Inactivity has no effect.
- First Bloom, tulips and sunflowers unlock at 1, 5 and 10 full sessions. Growing Strong and In Full Bloom require 5 and 25 hours of active study. Little Wins uses 25 currently completed, unarchived tasks and Wildflower Garden uses 50 full sessions. Reopening or archiving tasks can change Little Wins progress.
- The seven-day chart and subject breakdown use Monday through Sunday in the workspace timezone (Asia/Manila by default), even with Sunday-first calendar display. Reports split active intervals at local midnight, count full sessions by finish date and count tasks by completion date. Partial work contributes time only. Breaks and pauses add zero. Archived subject labels and unassigned time remain visible. Home links to study details and keeps deadline progress separate.

### Checks

Verified package.json and matching `npm.cmd prefix` in the checkout. Unit and repository tests include exact thresholds, duplicate and conflicting physical records, stable order, extended inactivity, the Sunday/Monday boundary, pauses, partial sessions and empty data. The targeted production browser run `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 garden.spec.ts` passed 6/6.

| Command | Result |
| --- | --- |
| `npm.cmd run lint` | Passed with zero warnings |
| `npm.cmd run typecheck` | Passed |
| `npm.cmd run test` | 75/75 passed across ten files |
| `npm.cmd run build` | Passed. Garden, Home and Focus remain dynamic |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2` | 72/72 passed, 36 Chromium and 36 WebKit |
| `git diff --check` | Passed. Reviewed the diff and untracked files. A scan of all 70 changed and untracked files found no local credentials. Confirmed screenshots and private backups are ignored |

### Manual review

1. Use `npm.cmd run dev` in this checkout and open Bloom on a remembered development browser. For a new browser use `npm.cmd run invite` and the ignored private link. A Phase 07 workbook needs no changes.
2. Compare the Home summary with Garden. Choose a day and week, switch the subject breakdown, and check the journal and milestone details. Confirm a break and a partial reset earn no flower. Complete and sync a full focus, reload and check for one new bloom.
3. Review the local synthetic screenshots in `out/phase08/`. The empty plot at 320 px and five- and sixty-session gardens at 390 px cover the zero state, placement and pagination. Study and badges screenshots show subject totals and all seven earned milestones.

No test records were written to Google. The browser tests used synthetic data with a Los Angeles device clock and Manila reporting. Live personal activity, hosted deployment, physical iPhone and VoiceOver were not tested in this phase.

**Stopped after Phase 08.**

## Phase 09 · 2026-12-17 · Letters and personalization

### What changed

Home greets the profile nickname using the configured local time. Morning runs until noon, afternoon until 18:00 and evening until midnight. Settings offers two fixed alternatives, an editable name, nickname and degree, and switches for the sunflower mascot and decorative motion. About Bloom shows the preferred name and program privately. An optional inline Home tour saves completion or Skip to Settings, with replay through Explore Bloom.

The server projects one daily encouragement from enabled, unarchived messages sorted by UUID using the profile’s local calendar day ordinal. A matching dated note takes precedence. Both workspace read and write responses withhold future messages including titles, dates and IDs. Home and Letters share the result. Crossing midnight prompts a refresh on the next visible clock tick or return to the app. A connection is needed for new content. Special letters remain available after release. The permanent Made for You envelope and quiet empty states stay reachable. The reader preserves plain text and paragraph breaks and supports keyboard dismissal, focus return and reduced motion. No read receipts, monitoring, location collection, administrator login, reports or new dependencies were added.

### Database and personal letters

- Tested v5 twice on an in-memory copy of the development workbook. Verified that existing records were unchanged. Ran `npm.cmd run db:migrate -- development` twice. The first run wrote a private backup to ignored .private, added four Settings headers and the personalization-v5 marker, then verified readback. The second validated v5 without writes. For other existing workbooks follow the [migration procedure](docs/DATABASE_SCHEMA.md). New ones use `npm.cmd run db:init -- development`.
- Verified a read-only preview of the sample with development v5 and write methods disabled. Actual imports and preference changes were tested with synthetic worksheets only. No private or sample letter was added to the live workbook. No production changes. Node reported the existing module-type performance warning.
- **Replace the fictional examples in a private copy of [messages.example.json](seeds/messages.example.json) before deployment.** See [private letters](docs/GOOGLE_SETUP.md#private-letters). The importer reads only ignored `.private/messages.json`. Preview with `npm.cmd run messages:import -- development` and apply reviewed test entries with `npm.cmd run messages:import -- development --apply`. Stable keys update existing rows. An interrupted import can be partial, so preview again before resuming. Limit spreadsheet access because workbook editors can see future drafts.

### Verification

Confirmed local package.json and matching `npm.cmd prefix`. An early lint run flagged the unused v4 fixture digest while the migration test was pending. The completed test uses it.

- `npm.cmd run lint` and `npm.cmd run typecheck` passed.
- `npm.cmd run test` passed 80 tests in 11 files, including date rollover, daily rotation, authenticated read and write filtering, onboarding persistence, migration and import replay.
- `npm.cmd run build` passed. Private pages remain dynamic. Checked 36 client and prerendered assets for local secrets, profile literals and example copy.
- `git -c core.safecrlf=false diff --check` passed. Checked changed and untracked files for local credentials and confirmed ignores for .env.local, private JSON, migration snapshots and screenshots.

- `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 --reporter=dot` passed all 82 Chromium and WebKit tests in 2 minutes on the local build with synthetic workspaces. Includes a live page crossing local midnight, literal markup, profile saves, tour completion and skipping, focus restoration, reduced motion and Letters at 320, 375, 390, 430, 768 and 1440 CSS pixels. Playwright workers reported a console color warning.

### Manual review

Run `npm.cmd run dev` and open the authorized development planner. On first Home visit, skip or finish the tour, refresh and verify it stays dismissed. Try Explore Bloom from Settings, edit the nickname and greeting, save and return to Home. Check About for the name and degree. In Letters, try the permanent and dated envelopes, Escape and Back to letters, then disable decorative animation. An empty workbook should offer a quiet mailbox. Test long text on a physical iPhone before handover. Physical iPhone and production checks were not run.

Inspected the 390px Letters list and 320px reader with fictional content. Local captures are in ignored `out/phase09/letters-chromium.png`, `out/phase09/read-chromium.png`, `out/phase09/letters-webkit.png` and `out/phase09/read-webkit.png`.

**Stopped after Phase 09.**

## Phase 10 · 2026-12-17 · Progressive Web App and iPhone optimization

### Scope and decisions

- Read the project instructions, docs index, prior progress, timer and device-session contracts, local Next.js guides and current [Next.js PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps), [Apple install guide](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios), [WebKit cookie guidance](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/), [safe areas](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) and [storage policy](https://webkit.org/blog/14403/updates-to-storage-policy/).
- Added an App Router manifest with stable root ID, scope and launch URL, standalone mode and cream theme. Drew the sunflower in art/bloom.svg and rendered opaque 192px, 512px, maskable 512px and Apple 180px PNGs using the installed Sharp library. No new runtime packages or schema changes.
- Registered the production worker on secure origins. Only seven fixed public recovery files are precached. Installation omits credentials, checks the public marker and MIME types, and rejects redirects. Authentication, APIs and personal data stay out of Cache Storage. HTTP errors and redirects pass through. Versioned updates wait for open windows to close. Activation removes old Bloom public caches and preserves unrelated caches and IndexedDB.
- The neutral fallback reads only a separate display record in the existing timer transaction. It shows remaining or paused time and pending status without academic content. A closed planner reaching zero offline finalizes once upon authenticated reconnect using the original deadline. A loaded planner retains its existing offline timer queue. Academic saves blocked by offline status keep the editor open for explicit retry.
- Settings and login include the installation guide and detect standalone mode. A masked same-origin invitation field lets the installed app redeem a fresh link through the existing device session route. Safe insets, dynamic viewport height, keyboard-aware dialog layout and dock, scrollable forms and 16px minimum input text support small screens.

### Local verification

Confirmed package.json and matching `npm.cmd prefix`. Used Node 24 and the existing npm lockfile.

- `npm.cmd run lint` and `npm.cmd run typecheck` passed.
- `npm.cmd run test` passed all 84 tests in 12 files. Coverage includes recovery projection privacy, clock boundaries, worker exclusions, navigation errors, rejected install responses and cache cleanup.
- `npm.cmd run build` passed. The manifest is static and private routes are dynamic. Scanned 42 public, client and prerendered assets for local credentials, profile literals and example messages. Checked ignored files and scanned the working tree for credentials.
- Initial targeted Playwright checks exposed an ambiguous heading selector and [worker interference with WebKit network mocks](https://playwright.dev/docs/network#missing-network-events-and-service-workers). Tightened the selector. WebKit uses a test-page fixture only for the synthetic workspace in the worker suite. Other WebKit suites block workers to preserve request routing. An invitation test also timed out on a same-document hash transition. Login now bypasses the worker, and the browser test follows an external-style navigation into the invitation and verifies fragment removal. The targeted WebKit rerun passed.

- `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 --reporter=dot` passed all 92 Chromium and WebKit tests in 2.5 minutes. The production worker ran in both dedicated PWA suites. Checked the public cache allowlist, unrelated-cache preservation, redirects and cookie persistence on reload, simulated standalone help, offline draft retry after rotation, offline timer reload at 15:00 and exactly one sync after the deadline. Shell widths covered 320, 375, 390, 430, 768 and 1440 CSS pixels. Workers logged a harmless console color warning.
- `git -c core.safecrlf=false diff --check` passed. Local synthetic screenshots are in ignored `out/phase10/guide-chromium.png`, `out/phase10/offline-chromium.png`, `out/phase10/guide-webkit.png` and `out/phase10/offline-webkit.png`.

### Manual installation and remaining checks

Use `npm.cmd run build` then `npm.cmd run start` on the configured loopback origin for local preview. For an iPhone, follow [installation and access recovery](docs/IPHONE.md) on an authorized HTTPS origin. Verify the real Home Screen cookie transfer, separate sign-out, native keyboard and safe areas, VoiceOver, display zoom, gestures, lock and force-quit behavior, storage eviction and update with pending work. Browser emulation cannot confirm these. No physical iPhone, production deployment, live private data edits or push notifications were used.

**Stopped after Phase 10.**

## 2026-12-18 - Direct entry after Phase 10

The owner explicitly chose read and edit access for anyone with the regular URL. This replaces the earlier browser invitations. No automatic device enrollment, administrator or alternate sign-in remains. Anyone who reaches the deployment can read the profile, academic data and released messages, change settings and modify planner records. Do not add sensitive material. Keep the Google workbook restricted. The server still validates worksheet data, filters future messages, and keeps credentials off the client.

Completed the existing partial direct-entry changes. Removed the obsolete invitation CLI, prompt, session endpoint and test cookies. Legacy /login bookmarks discard the old invitation fragment and route to Home. The /home alias redirects before the app loads the workbook. Settings retains local timer clearing with an explicit unsynced-work warning. The worker uses bloom-public-v2. The server keeps BLOOM_DEVICE_SECRET as the write proof key for compatibility. Every reader can obtain a valid proof. Origin checks and proof validation reduce cross-site and stale-workbook writes without identifying a visitor.

### Verification

- Confirmed the local package.json and matching npm.cmd prefix. Ran npm.cmd run lint and npm.cmd run test. Lint passed, as did all 84 Vitest tests in 12 files. The workspace tests cover cookie-free access, unreleased letters, invalid origins, missing proofs, changed workbooks and mismatched timer owners.
- A clean Chromium profile opened Home on loopback using the development Sheets repository with no cookies. Only API reads were allowed. No live records were changed or captured.
- The first production browser run passed 88 of 90 checks. Chromium and WebKit both found the /home shortcut could stall when the workspace was unavailable. Moved the redirect outside the planner shell and added a direct HTTP redirect assertion.

### Manual review

Run npm.cmd run dev and visit http://localhost:3000/ using the configured development origin. Open a private window, visit /login and then /calendar directly, and confirm the planner loads without an invitation. In Settings, review Clear local timer data and cancel to keep pending work. For an installed copy, close and reopen online to pick up the update. See [iPhone setup](docs/IPHONE.md). No production deployment, physical iPhone test or GitHub push was performed.

### Final checks after the shortcut fix

- `npm.cmd run typecheck` and `npm.cmd run build` passed. The obsolete session endpoint is absent. Both aliases redirect before loading the planner.
- `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=4 --reporter=dot` passed 89 of 90 checks including all direct access, legacy bookmark, timer and offline cases. The WebKit profile test exceeded its 30-second timeout under concurrent load. `npm.cmd run test:e2e -- --project=webkit --workers=1 tests/e2e/letters.spec.ts:50` with the same environment passed on the unchanged build in 14.4 seconds. All 90 passed across the two runs.
- `git -c core.safecrlf=false diff --check` and a local credential scan of changed and untracked files passed. No subsequent phase started.

## Phase 11 - opt-in Web Push and reminders

Direct entry is unchanged. Anyone with the URL can still read and edit the planner. Because this is a public workspace, notification actions use a separate recipient key and a signed 90-day device cookie. This authenticates possession of the key, without Google Sign-In or a planner invitation. No public workspace write can enroll a device, edit its preferences or trigger a test. Shared planner edits can still affect reminders. Generic lock-screen text is the default.

- Added per-device choices, deliberate permission request, installation and denial guidance, test and disable controls. Existing worker displays visible alerts and validates notification destinations. The server validates browser endpoints and keys, stores subscriptions and choices in authenticated ciphertext and retires expired endpoints.
- Added daily Vercel Cron and an independent optional Apps Script source. Digest and advance reminders use profile-local time, bounded windows, quiet hours, current class exceptions and open tasks. Dispatch reads exclude letters, focus history and subtasks. Deterministic device and reminder IDs, durable scheduler slots, pending log reservations and no blind retries reduce duplicate sends. Ambiguous outcomes can miss deliveries. Concurrent Sheets writes can still conflict or duplicate them.
- Added web-push 4.0.0 and @types/web-push 3.6.4 to npm and the lockfile. The v5 worksheet headers stay unchanged. Do not load legacy plaintext delivery records. See [notification setup and official references](docs/NOTIFICATIONS_SETUP.md) for operator instructions, quotas and limitations.

### Setup and verification

1. From the checkout on Node 24 confirm `npm.cmd prefix`, then use `npm.cmd ci` and `npx.cmd playwright install chromium webkit` on a fresh machine. Configure isolated Sheets environments as in [Google setup](docs/GOOGLE_SETUP.md).
2. Run `npm.cmd run push:keys` separately for each environment, replace the generated contact placeholder and configure the private variables outside Git. Share only the dedicated alert unlock key privately with the intended recipient. Rebuild and start with `npm.cmd run build` and `npm.cmd run start`. The worker requires a production build. Use HTTPS on the iPhone.
3. Verify opt-in, generic and detailed displays, quiet hours, a test send, independent devices and removal. Confirm production Cron dispatch during 00:00-00:59 UTC. Only install the separate private Apps Script trigger if advance alerts are wanted. No guarantees about delivery time, background alarms or exactly-once delivery.

### Local results

- Confirmed the checkout prefix before running npm. `npm.cmd run lint`, `npm.cmd run typecheck` and `npm.cmd run test` passed, 97 tests in 14 files. Tests use synthetic records, test-only keys, real Web Push payload generation and simulated network responses.
- A local Node VM check of `scripts/notifications.gs` with simulated Apps Script services verified idempotent installation, the 15-minute trigger, target validation, bearer and request slot. No real scheduler was installed.
- The first production Playwright run passed 92 checks. An added subscription test initially called the Playwright request URL accessor incorrectly. Correcting the test fixture made all four targeted enable and denial checks pass with `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- tests/e2e/notifications.spec.ts --workers=2 --reporter=dot`.
- Final `npm.cmd run build` passed. With `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 --reporter=dot` all 96 Chromium and WebKit checks passed in 3.1 minutes, including simulated iPhone installation, unsupported APIs, denied permission, opt-in, device test and unsubscribe at 320 CSS pixels.
- `git -c core.safecrlf=false diff --check` and the local credential scan passed. The 24 production browser JavaScript chunks checked contained no server credential names or configured secret values.
- No live subscriptions, real keys, production environment changes, external pushes, physical iPhone or hosted scheduler runs were performed. Deployment and real delivery remain unverified. No Phase 12 work.

## Phase 12 - 2026-12-18 - Release audit and handoff

**1.0.0 release candidate, on hold.** See the [release report](docs/RELEASE_REPORT.md) for the Phase 00-11 acceptance review, security findings and outstanding checks. The starting main checkout included earlier uncommitted phase work. It was retained. No deployment, push, release tag, scheduler installation, production access or account change was performed.

- Preserved the owner's explicit public planner choice. Anyone reaching the app can read and change the workspace. No Google login or active OAuth callback exists. Recorded conditional future redirects. Private use needs a separate tested access boundary.
- Added a fresh owner-authenticated POST export in full Settings, using only an independently generated SHA-256 verifier on the server. Canonical arrays include archives and drafts and omit credentials, transport records and mutation IDs. Verified denial, rotation, same-workbook fixture recovery and rejection of a copy with a different ID.
- Production database setup now previews by default and requires explicit application. Interrupted or incomplete populated workbooks require review. Added deployment ignores, stronger form and worker directives, draft dismissal confirmation, stable academic retry identifiers, calendar gestures, filter reset, empty progress and visible exam fixes.
- Prepared [deployment](docs/DEPLOYMENT_GUIDE.md), [device acceptance](docs/IPHONE_ACCEPTANCE_TEST.md), [handoff and backup](docs/OWNER_HANDOFF.md), [changelog](CHANGELOG.md) and updated related contracts. Version numbers in the manifest and lockfile now agree.

### Executed locally

Verified package.json and npm prefix before scripts on Node 24.14.0 and npm 11.1.0.

| Command or check | Result |
| --- | --- |
| `npm.cmd audit --registry=https://registry.npmjs.org` | 0 advisories reported. |
| `npm.cmd ls --depth=0` and `npm.cmd ci --dry-run --ignore-scripts --no-audit --no-fund --offline` | Lock dry run passed. Three extraneous installed packages recorded in release report. No fresh installation claimed. |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Passed. |
| `npm.cmd run test` | 101 passed across 15 unit and integration files. Warm synthetic 30-load p95 83 ms with 1,000 tasks, 500 sessions and two repository read calls per load. Live latency excluded. |
| `npm.cmd run build` | Passed. |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 --reporter=dot` | 102 passed in Chromium and WebKit in 3.3 minutes. |
| Development Google service account | A read-only check via `node --conditions=react-server --env-file=.env.local --input-type=module` required the development stage, disabled create, append and update, verified the expected title, loaded 14 managed worksheets and checked v5 schema, rows and singleton counts. Passed. No live writes. |
| `git -c core.safecrlf=false diff --check`, relative Markdown links, targeted credential checks | Passed. Scanned 184 repository files for inventory and local links, 151 changed or new files for local secrets and 24 generated client chunks for server credential names or configured values. No broken local file targets. |

### Required owner follow-up

Follow the deployment guide from a trusted clean checkout. Generate a private export key with `npm.cmd run export:key` and configure only BLOOM_EXPORT_KEY_HASH. Do not share real keys here. Complete an approved isolated live write and restore rehearsal, verify the actual hosted access policy, credential rotation and push delivery, then record real device results and CI for the exact release revision. Production initialization, third-party deployment, live scheduling, ownership transfer and physical iPhone checks remain unexecuted. No production-ready sign-off. Phase 12 ends here.

### GitHub checks after Phase 12

The initial [release branch checks](https://github.com/abet1/trixiey-app/actions/runs/50109230656) failed in WebKit during a deadline edit. A rerun also exposed a two-tab start race. The [next run](https://github.com/abet1/trixiey-app/actions/runs/50164074326) passed the simultaneous-start test but still timed out waiting for a task update. Both tabs now issue Start against the same timer revision. Clearing a deadline recreates both native editors. Browser tests cover keyboard submission, the update payload and a separate pointer save followed by reload.

Local verification passed with `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test` (101 tests), `npm.cmd run build` and `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- tests/e2e/calendar.spec.ts --workers=2 --reporter=dot` (14 tests). See [Bloom checks](https://github.com/abet1/trixiey-app/actions/workflows/checks.yml) for the full run on each revision. These checks do not deploy or certify live services and physical devices.

## 2026-12-18 · Nickname, Garden and weekly classes

- The default nickname is `gom`. The workspace displays the old capitalized default in lowercase even on existing workbooks. Custom nicknames remain unchanged. No migration is needed.
- Garden now shows illustrated plots, a screen reader list of species and gentle copy. Each distinct full synced focus still grows a flower. Removed study reports, the flower journal, badges and the Home study summary. Focus still shows individual sessions and sync status. Existing records stay intact.
- Calendar → Classes shares the timetable, list, weekly series editor and one-date changes with Class schedule. Browsing a week carries the selected date across views. Saved meetings appear automatically within the semester, using the existing recurrence rules.

### Review

Use a test semester and subject. Add a class under Calendar → Classes, edit the time with the pencil under Weekly series, then check Month, Week, Agenda and the next week. Move one date from the timetable and check that the next occurrence is unchanged. Complete one focus, let it sync and revisit Garden after a refresh. Check that a break adds no flower. Local fixture screenshots are under `out/calendar/classes-*.png` and `out/garden/`.

Local checks passed with `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run test` (92 unit and integration tests) and `npm.cmd run build`. Retired tests for removed reports and badges. Added coverage for existing profile nicknames, flower ordering, pauses and weekly edits. No production spreadsheet edits, Vercel deployment or physical iPhone verification.

`$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 --reporter=dot` passed all 106 Playwright tests across Chromium and WebKit with synthetic data. Reviewed the 320px Classes screenshots in both engines and the empty, five-flower and paged Garden in Chromium. Browser emulation leaves the [physical iPhone checks](docs/IPHONE_ACCEPTANCE_TEST.md) open. `git diff --check` passed.
