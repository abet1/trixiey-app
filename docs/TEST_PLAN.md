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

Use deterministic clocks, synthetic UUIDs and fictional data. Stub providers only in test processes. Exercise real authorization and RAW writes separately with owner-approved development resources. Keep OAuth state files outside Git and disable traces on private flows. Never use production as a test fixture.

## Risk-based cases

| Area | Scenario and expected result |
| --- | --- |
| Identity | Test absent email or sub config, false or absent verification, wrong email, wrong sub, expired session, invalid origin, direct nested URL and direct API. Deny each before storage. Verify allowlisted success and sign-out Back navigation. |
| Storage | Verify all 14 headers, malformed rows, trailing blanks, literal =1+1 and leading zeros, invalid FK and stale revision. Simulate 429, timeout after commit and racing duplicate writes. No silent overwrite claim. Matching retries produce one logical item, divergence surfaces conflict. |
| Recurrence | Four matching weekdays, cancel one and move another outside window. Expect two inside, one in destination, no original duplicate. Restore both to recover four. Test inclusive first/last dates, cross-month and leap day. |
| Tasks and Home | Check two of three due today → 2/3. Reopen → 1/3. Verify subtasks independent, undated last, case-insensitive search, archived exclusions, date-only overdue at midnight and timed due at exact instant. |
| Calendar | Compare occurrence keys across all views, verify overlapping classes and all-day end inclusion. Change device timezone with profile fixed. Yesterday, Today and tomorrow remain consistent. |
| Timer | Focus 10 min, pause 8, resume 15, reopen 20 late → 1,500 active seconds and one completion. Repeat visibility events, two tabs, offline replay, backward clock and storage refusal. Test reset after 90 seconds and fourth-cycle long break. |
| Analytics | A 25-minute focus beginning 23:50 Sunday splits 600/900 seconds by day and week, one Monday finish. Subject totals plus unassigned equal aggregate. Pauses and breaks add zero. |
| Garden | Validate 0, 1, 2, 3, 7, 14 and 30 completions, duplicate ID, archived subject and 30 inactive days. Flower count equals qualifying distinct sessions. |
| Messages | Test empty, disabled, future, dated override and midnight rollover. Future body absent from reader payload. Plain text containing markup never executes. |
| PWA | Install, force close, reopen offline, finish, reconnect, update worker with pending queue and sign out. Inspect Cache Storage and HTTP headers. No private page or API cached. |
| Push | Simulate unavailable APIs, denial, double tap, 22:00–07:00 quiet window including 06:59 and excluding 07:00, duplicate cron, invalid secret, malicious endpoint, expired subscription and delivery timeout. No private payload or guaranteed-delivery wording. |
| Privacy | Compare JSON export counts, archived content and schema version. Verify no secret or subscription material. Test recent-auth expiry, local clear warning, transfer denial of old account and backup restore. |

## Release checks

Run manual Safari and Home Screen journeys on a real iPhone, including VoiceOver, large text, reduced motion, safe areas, keyboard, lock, offline and push. Playwright WebKit supplements this pass. Apply [design thresholds](DESIGN_SYSTEM.md). Check empty, loading, failure, retry and success for every write flow.

Benchmark 1,000 tasks and 500 sessions in development. Target at most five Sheets requests for one Home load, zero network activity per timer tick and warm Home data p95 below 2 seconds across 30 spaced loads. Record environment and quota usage. Investigate misses before launch. Block release for unauthorized access, data loss, incorrect timer credit, inaccessible core actions, failed required gates or unverified physical-device flows.
