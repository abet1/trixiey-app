# Verification plan

## Phase gates

Before any npm invocation verify package.json exists in this checkout and npm prefix resolves to its root. Stop application checks on mismatch. For Phase 00 inspect the file inventory, Markdown targets, phase sequence, worksheet coverage, required navigation, privacy boundaries and Git status. No application scripts exist yet.

From Phase 01 define and run these scripts each phase, recording exact command, outcome, failures and skipped cases in [Progress](../PROGRESS.md).

| Command | Required evidence |
| --- | --- |
| npm run lint | ESLint CLI on source and tests, zero errors or warnings. |
| npm run typecheck | Strict tsc with no emit, zero diagnostics. |
| npm run test | Vitest unit and integration suites, all applicable tests pass. |
| npm run test:e2e | Playwright Chromium and WebKit journeys, failures investigated. Explicitly record any credential-dependent exclusions. |
| npm run build | Production Next.js build completes without private static output, exposed secrets or prerendered records. |

Use deterministic clocks, synthetic UUIDs and fictional data. Stub providers only in test processes. Exercise real authorization and RAW writes separately with owner-approved development resources. Keep private links outside Git and disable traces on private flows. Never use production as a test fixture.

## Risk-based cases

| Area | Scenario and expected result |
| --- | --- |
| Direct entry | Verify Home and deep links without cookies, old bookmarks, no session endpoint, rejected cross-origin and stale-proof writes, configuration errors and timer clearing. |
| Storage | Verify all 14 headers, malformed rows, trailing blanks, literal =1+1 and leading zeros, invalid FK and stale revision. Simulate 429, timeout after commit and racing duplicate writes. No silent overwrite claim. Matching retries produce one logical item, divergence surfaces conflict. |
| Recurrence | Four matching weekdays, cancel one and move another outside window. Expect two inside, one in destination, no original duplicate. Restore both to recover four. Test inclusive first/last dates, cross-month and leap day. |
| Tasks and Home | Check two of three due today → 2/3. Reopen → 1/3. Verify subtasks independent, undated last, case-insensitive search, archived exclusions, date-only overdue at midnight and timed due at exact instant. |
| Calendar | Compare occurrence keys across all views, verify overlapping classes and all-day end inclusion. Change device timezone with profile fixed. Yesterday, Today and tomorrow remain consistent. |
| Timer | Focus 10 min, pause 8, resume 15, reopen 20 late → 1,500 active seconds and one completion. Repeat visibility events, two tabs, offline replay, backward clock and storage refusal. Test reset after 90 seconds and fourth-cycle long break. |
| Analytics | A 25-minute focus beginning 23:50 Sunday splits 600/900 seconds by day and week, one Monday finish. Subject totals plus unassigned equal aggregate. Pauses and breaks add zero. |
| Garden | Validate 0, 1, 4, 5, 9, 10, 49 and 50 full sessions, the 5- and 25-hour thresholds, 25 tasks, duplicate ID, archived subject, large plots, refresh and extended inactivity. Verify the journal and chart with a small viewport and keyboard. Flower count equals qualifying distinct sessions. |
| Messages | Test empty, disabled, future, dated override and midnight rollover. Future body absent from reader payload. Plain text containing markup never executes. |
| PWA | Install, force close, reopen offline, finish, reconnect, update worker with pending queue and clear local timer data. Inspect Cache Storage and HTTP headers. No private page or API cached. |
| Push | Simulate unavailable APIs, denial, double tap, 22:00–07:00 quiet window including 06:59 and excluding 07:00, duplicate cron, invalid secret, malicious endpoint, expired subscription and delivery timeout. No private payload or guaranteed-delivery wording. |
| Privacy | Compare JSON export counts, archived content and schema version. Verify no secret or subscription material. Test fresh owner proof on every download, rotation, local clear warning, transfer denial of old account and backup restore. |

## Release checks

Run manual Safari and Home Screen journeys on a real iPhone, including VoiceOver, large text, reduced motion, safe areas, keyboard, lock, offline and push. Playwright WebKit supplements this pass. Apply [design thresholds](DESIGN_SYSTEM.md). Check empty, loading, failure, retry and success for every write flow.

Benchmark 1,000 tasks and 500 sessions in development. Target at most five Sheets requests for one Home load, zero network activity per timer tick and warm Home data p95 below 2 seconds across 30 spaced loads. Record environment and quota usage. Investigate misses before launch. Block release for unauthorized access, data loss, incorrect timer credit, inaccessible core actions, failed required gates or unverified physical-device flows.

## Phase 10 checks

Use a production build with BLOOM_TEST_PRODUCTION set to 1. The dedicated Playwright PWA suite enables the real worker in Chromium and WebKit. For other WebKit journeys the worker is blocked because it prevents network routing of fictional workspaces. For worker-enabled WebKit tests only, a test-page fetch adapter supplies fictional workspace responses. Navigation, service worker registration, cookie-free access, cache operations, offline mode and IndexedDB use browser implementations. Standalone mode is simulated in browser tests. Complete [physical checks](IPHONE.md) separately.

## Phase 09 checks

Verify the same note appears on Home and Letters after reload. Use synthetic dates just before and after midnight in the configured zone, including a device in a different zone. Inspect the workspace GET and POST projections for absence of all future fields. Check disabled and archived messages, a dated override, an empty mailbox, and a long letter with line breaks and literal markup. Try Escape and Back to letters with reduced motion and with decorative motion disabled. Skip or complete the tour, refresh, then revisit it from Settings. Save alternate profile values and check Home and About. Test the importer preview, invalid rows, a repeated apply and one changed key against an isolated fixture.

## Phase 11 checks

Use `npm run test` for reminder windows, delivery replay, scheduler credentials, encrypted storage, Web Push request construction and worker click targets. Run `npm run test:e2e -- tests/e2e/notifications.spec.ts` for simulated permission denial and subscription management. Complete [real device and scheduler checks](NOTIFICATIONS_SETUP.md) with isolated credentials and synthetic records.

## Phase 12 checks

See [release evidence](RELEASE_REPORT.md), [manual device matrix](IPHONE_ACCEPTANCE_TEST.md) and [owner transfer](OWNER_HANDOFF.md). The local release fixture measures 30 spaced in-memory reads and exercises credential rotation, export reconciliation and rollback with the same workbook ID. Live API timing, account transfer and real hardware acceptance require separate evidence.
