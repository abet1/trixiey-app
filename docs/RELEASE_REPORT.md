# Bloom 1.0.0 release report

**Decision on 18 December 2026 — hold release.** The local candidate passes the automated checks. Production deployment, real-device acceptance and infrastructure handoff have not occurred. There is no release tag or verified CI run for this working tree.

## Release blockers

1. **Access and privacy.** By owner decision the planner is publicly readable and editable, including released letters, profile, schedules and history. Knowledge of the URL offers no identity assurance. The Google service account protects the file, not the web app. Do not use private content on a reachable deployment. An approved, tested boundary over pages and APIs is necessary for private use. The old Google Sign-In and invitation criteria have been superseded. No end-user OAuth flow is active or verified. Verify the intended hosted exposure and owner-only operations before release.
2. **Persistence and recovery.** A read-only development check succeeded. Live create, update, archive, ambiguous failure, quota, export and restore journeys against the release candidate remain unverified. Complete a synthetic rehearsal in an authorized isolated environment. Confirm a clean production target with no fake academic data under the [initialization procedure](DEPLOYMENT_GUIDE.md).
3. **Hardware and reminders.** Complete the [physical iPhone checklist](IPHONE_ACCEPTANCE_TEST.md). Actual permission, standalone storage, Web Push, offline relaunch, suspension, keyboard, VoiceOver and screen locking remain unverified. Validate Vercel scheduling and one real device subscription before offering notifications. Only run the optional Apps Script checks if enabled.
4. **Change control.** The local tree already contained earlier uncommitted work. Review the complete release diff, establish a release commit, verify clean-install CI for that revision, check account ownership, distribution rights, quotas and rollback, then obtain explicit approval. No production data, hosted project, DNS, GitHub or scheduler changes were made.

## Evidence from this checkout

Windows, Node 24.14.0, npm 11.1.0, Next.js 16.5.1, Vitest 4.1.12 and Playwright 1.66.0. Commands ran from the checked npm prefix.

| Check | Observed result |
| --- | --- |
| `npm.cmd audit --registry=https://registry.npmjs.org` | 0 known vulnerabilities reported. This is a point-in-time advisory check. |
| `npm.cmd ls --depth=0` and `npm.cmd ci --dry-run --ignore-scripts --no-audit --no-fund --offline` | Lockfile dry run passed. Installed tree also listed @emnapi/runtime, @img/sharp-wasm32 and tslib as extraneous. No fresh install or remote CI run claimed. |
| `npm.cmd run lint` and `npm.cmd run typecheck` | Passed with zero ESLint warnings and no TypeScript errors. |
| `npm.cmd run test` | 101 passed in 15 files, including integration tests using isolated fixtures. |
| `npm.cmd run build` | Production build passed, including server-only export and dispatch routes. |
| `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2 --reporter=dot` | 102 passed in Chromium and WebKit in 3.3 minutes. Includes real local service worker checks. Browser planner workflows use intercepted synthetic responses. |
| Development service account | Read-only title and batch read through Bloom's repository. All 14 worksheets, v5 marker, row mappings and singleton counts passed. Write methods were disabled. No record contents captured. |
| Local recovery rehearsal | Synthetic data restored under the same workbook ID. Canonical export reconciled. A different workbook ID was rejected. Rotated owner proof rejected the old key. No live rollback or account transfer performed. |
| Warm read fixture | 30 reads spaced 10 ms apart, 1,000 tasks and 500 sessions, 83 ms p95 for in-memory metadata, batch read, validation, projection and JSON serialization. One metadata and one batch read per load. Excludes Google, network, retries, browser rendering and hosted latency. Live p95 target under two seconds remains open. |

## Feature and acceptance review

The audit used the [specification](PROJECT_SPEC.md), [phase criteria](DEVELOPMENT_ROADMAP.md), [test plan](TEST_PLAN.md), source, prior progress and executed tests. The table distinguishes implementation and test coverage from outstanding acceptance.

| Phase | Reviewed behavior and evidence |
| --- | --- |
| 00 | Repository inventory, documentation links, 14-tab schema, phase history, privacy and release decisions. The current direct-entry decision takes precedence over early private-login plans. |
| 01 | App Router, strict types, local fonts, dependency lock, environment separation, ignore rules, npm scripts and CI configuration. Fresh CI still required. |
| 02 | Five primary tabs, header actions, dialog focus, keyboard navigation, status and error states, reduced motion, portrait widths 320, 375, 390, 430, 768 and 1440 CSS px, landscape and enlarged text. Manual accessibility acceptance remains open. |
| 03 | Synthetic repository confined to tests. Checked runtime imports and production configuration for placeholders, TODOs, sample fallback and stale actions. Missing Sheets configuration shows an error. No production sample seeding or fallback store was found. |
| 04 | Direct planner entry, fixed local redirects, origin and workspace proof checks, Zod validation, hidden message filtering, v5 header mappings, RAW append and update tests, bounded read retries, stale revisions, missing references and duplicate reconciliation. No claim of authenticated planner reads or live write verification. |
| 05 | Semester activation and archive, editable subjects, recurring classes, date bounds, multiple meetings, overlap confirmation, timetable and list, cancellation, rescheduling and restoration. Academic retries retain identifiers. |
| 06 | Home greeting, daily task counts, overdue work, deadlines, countdowns and quick actions. Calendar month, week, agenda, date selection, swiping, all-day and timed intervals. Task CRUD, search, filters, priorities, ordering, undated work, steps, reopening and error recovery. Timed and date-only deadlines tested around Manila midnight. |
| 07 | Focus and break durations, pause and resume, reset, cycle selection, task and subject links, session history, IndexedDB queue, suspension reconciliation, offline retry, multi-tab ownership, rejected storage and lost responses. Sound after suspension is best effort. |
| 08 | Distinct persisted full sessions, flower identities and plots, journal, seven milestone thresholds, no inactivity loss, partial study time, Monday reporting week, midnight splits, chart and subject totals. |
| 09 | Time-based greetings, profile settings, onboarding, deterministic daily messages, dated reveals, permanent letter, accessible reader, About and empty states. Timezone is shown read-only in Settings. Changing Profile.timezone is an owner operation in Sheets. Public edits must not move the server's letter reveal boundary. |
| 10 | Manifest, icons, installation help, safe areas, neutral offline page, network-only academic writes, local countdown recovery, cache allowlist, update waiting and cleanup. Standalone emulation is supplemental. |
| 11 | Permission only on explicit Enable, separate authenticated device settings, private-by-default alerts, quiet windows, removal and expiry, VAPID request generation, safe click targets, scheduler auth, replay checks and logical logs. Delivery provider responses were simulated. |
| 12 | Per-download authentication, canonical export with archives and drafts, secure failure responses, safe initialization preview, private workbook recovery instructions, changelog and owner handoff. Real account recovery and approvals pending. |

Routes reviewed include /, /calendar, /tasks, /focus, /garden, /semesters, /subjects, /schedule, /letters, /notifications, /settings, /about, /welcome, /home and /login. The last two are compatibility redirects. The workspace, notification status and unlock, subscription, test, export and both internal dispatch endpoints are documented in the [API contract](API_CONTRACT.md).

## Security and quality findings

- **Public workspace risk remains.** The write proof is available to any reader. Origin checks help with cross-site requests but cannot stop a determined visitor from changing records, consuming quota or influencing reminders. Infrastructure access controls are necessary for confidentiality and abuse prevention. No sensitive data should be entered under the public policy.
- **Private operations.** Export validates the exact origin and independent random key on each request before reading Sheets. Only a hash is configured. A push session cannot authorize export. Alerts use signed, scoped HttpOnly cookies, Secure on HTTPS, Strict SameSite, exact origin for writes, validated provider endpoints, AES-GCM envelopes and blocked redirects. Separate scheduler bearers, bounded time slots and persisted logs limit ordinary replay. No new tracking or administrator account.
- **Exposure checks.** Reviewed Git ignores, added deployment exclusions for local credentials, private snapshots, test artifacts and downloads, and checked browser bundles for server credential names and configured values. Targeted scans are not a formal penetration test. Keep downloaded account keys outside the checkout. Publicly committed profile defaults remain visible. Worker caches only known public recovery resources and icons. Pages and private API responses are excluded from its cache. Fixed route allowlists prevent arbitrary notification redirects.
- **Corrections.** Added confirmation before discarding edited sheets, retained IDs on academic retries, reset all task filters and sort together, exposed the nearest exam in the visible countdowns, provided honest empty task copy and supported month/week swiping. Production initialization now previews without writes and blocks automatic reconstruction of missing tables in populated workbooks. Added indexing discouragement and restricted form and worker destinations. These headers do not provide authentication.
- **Operational limits.** Sheets writes can race across functions. Multi-tab and network retries handle common duplicates but cannot guarantee atomic updates. A partially appended task and its steps can require reconciliation. Full snapshots grow with history. The owner export rejects oversized files. Push logs can suppress an ambiguous send. Neither push nor alarms are guaranteed. Independent devices can run overlapping timers. A browser update or cleared storage may remove unsynced work. No full screen-reader audit, live load test or arbitrary DST transition certification was performed.

## Configuration and sign-off

Use the [deployment guide](DEPLOYMENT_GUIDE.md) for separate credentials, exact origins, server write secret, Sheets configuration, owner export hash, reserved inactive OAuth redirects, optional VAPID settings and daily Vercel Hobby schedule. Use [notifications setup](NOTIFICATIONS_SETUP.md) for lock-screen privacy and optional Apps Script, then the [owner handoff](OWNER_HANDOFF.md) for credential rotation, developer removal and private recovery. Store evidence privately. Record pass, fail or blocked for every required device and live check before reconsidering this decision.
