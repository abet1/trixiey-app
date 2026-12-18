# Architecture

## Phase 04 application boundary

The planner opens directly for all visitors. The browser uses RemoteRepository with the AcademicRepository contract. The workspace route checks configuration and write proofs, validates commands and builds a fresh snapshot from server-only repositories. All visitors share the same profile. No invitation, session cookie or device check is required.

The service account is independent from device access. The server checks the workbook title and loads planner sheets in one values.batchGet. It joins tasks with subtasks, combines Profile and Settings preferences and projects completed session summaries. Delivery logs and subscription data stay outside the snapshot. A write stages validated changes, appends new records by tab, batches cell edits and reads back affected sheets. See [recovery limits](DATABASE_SCHEMA.md).

Only automated tests import the fictional repository in tests/fixtures. Playwright intercepts requests for UI workflows and runs separate access tests against the actual server. There is no mock data mode or fallback. The following sections describe the longer-term plan.

## Proposed tree from Phase 01 onward

    docs/                           planning and living contracts
    src/app/
      (public)/                     legacy login redirect and public welcome
      (private)/                    home, calendar, tasks, focus, garden
                                    settings, subjects, schedule, semesters
                                    letters, notifications, about, made-for-you
      api/v1/                       resource and scheduler route handlers
      manifest.ts                   standalone metadata
    src/components/                 primitives, navigation, illustrations
    src/features/                   forms and interactive views per domain
    src/domain/                     pure dates, recurrence, timer, rewards, Zod schemas
    src/server/
      auth/                         workspace configuration and write proof
      services/                     use cases, aggregates, DTO projection
      repositories/                 typed sheet interfaces and implementations
      google/                       credentials, batching and codecs
      push/                         delivery and deduplication
    src/client/                     IndexedDB, connectivity and push registration
    public/                         original icons, worker and neutral offline shell
    scripts/                        schema check, migration and reconciliation tools
    tests/{unit,integration,e2e}/   synthetic fixtures, Vitest and Playwright
    .github/workflows/              credential-free CI
    package.json, package-lock.json, tsconfig.json, vercel.json

Paths are proposals. Route groups do not change URLs. Keep dependencies inward toward pure domain functions. No database client, auth secret or Node-only import in shared modules.

## Request path

Next.js App Router with strict TypeScript and React Server Components. Client components provide forms, views and timers. Dynamic planner routes load data through the workspace API. Keep data responses out of shared caches.

Use Node runtime for write proofs, Google Sheets API and VAPID signing. Repositories batch by worksheet and range, decode typed records and validate headers. Share reads only within one request. After a confirmed mutation refresh affected views. A failed Sheets read is an unavailable view, never an empty success. See [schema](DATABASE_SCHEMA.md) and [contracts](API_CONTRACT.md).

## Time and projections

Use Intl.DateTimeFormat with the stored IANA timezone. Parse civil dates as calendar values in the profile IANA zone. Store absolute instants in UTC. The shared planner displays the profile timezone as read-only. Owner changes in Sheets require a review of release dates, quiet hours, and academic times. DST disambiguation is outside the Manila acceptance coverage. Use half-open query intervals and inclusive semester boundaries.

Expand schedules only over the requested intersection with the term. Key by schedule ID and original local date. Apply exceptions before filtering and separately include moves into the window from outside it. Union by key, then merge dated tasks and events. Home, Calendar and reminders reuse these projections. Garden derives flowers from distinct completed full focus sessions on demand. The calendar Classes tab and Class schedule page share the editor, timetable and selected date. No mutable counter or reward sheet.

## Timer recovery protocol

1. One active timer per installation. Persist random session UUID, phase, plan, cycle position, optional subject ID, closed active intervals, current start, state and last transition in IndexedDB. Bind to an opaque workspace namespace. Do not store tokens, names or course content. Use a transactional revision check across tabs and notify other tabs of changes.
2. Persist before acknowledging transitions. Live elapsed equals closed interval duration plus time since the open start, clamped to the plan. Derive target from remaining duration at resume. UI ticks only repaint. On pause close the interval. Reset saves an abandoned record if work occurred. A late wake closes at the calculated target, never at wake time. Detect backward clock jumps and request review. Device clock accuracy remains a limitation.
3. Recompute on open, visibility change and reconnection. In one local transaction finalize, advance cycle only on completed focus and enqueue the immutable result under its UUID. Repeated resumes cannot create a second reward. No automatic catch-up through breaks.
4. On reconnect replay matching pending results in order and remove only upon matching acknowledgment. Quarantine conflicting payloads. Keep sync errors visible. Do not merge active timers across devices. Storage denial blocks starting a timer and shows a warning. Eviction can lose unsynced work.

Phase 07 uses an IndexedDB read/write transaction on a single workspace record for transitions. Compare the expected revision on user actions. Every tab can display and control that one record. A BroadcastChannel announces changes. A Web Lock serializes queue delivery in this origin and browser profile. The timer uses no permanent leader, so closing the starting tab leaves the run recoverable. A losing tab rereads the committed state. The first successful finalization supplies the completion cue. Recheck on open, focus, page restore, visibility changes and reconnection. A clock reversal requires correcting the device time and retrying. A forward clock change can finish one current run early.

The queue stores only IDs, time data, cycle state, local mute preference and outcomes. A retry uses the same UUID for the operation and the session. Delays start at five seconds and cap at five minutes. A matching result already in the validated snapshot clears a lost acknowledgment. A conflict remains flagged for manual reconciliation. Device profiles and other devices have independent counters seeded from completed history. Their independent timers can overlap. The server deduplicates equal IDs and does not infer whether different IDs describe overlapping study.

A loaded planner can finish offline. In the same transaction as a timer read or change, write a display projection under recovery-v1 in the workspaces store. It contains only an absolute deadline, frozen remaining seconds or nulls and a pending flag. The neutral shell reads that projection without opening an owner record. It never modifies a session. On the next online workspace read, the existing timer state machine reconciles the original deadline and delivers queued work. Clear local timer data clears both the projection and timer records. Audio is unlocked by a gesture and may be unavailable after refresh or when iOS suspends the page.

## PWA and delivery

Phase 10 uses an App Router manifest, root scope, an Apple touch icon and a maskable icon. The production worker registers in secure contexts with updateViaCache set to none. The browser installs updates in the background. Waiting workers are announced and activate after controlled windows close. See [the device guide](IPHONE.md).

The worker ignores non-GET requests, API, login and OAuth routes, authentication headers and cross-origin URLs. Same-origin document navigations pass through to the server, including redirects and errors. Only a failed network fetch falls back to the public shell. The worker never writes runtime responses to Cache Storage. Precache a versioned public allowlist only. On failed navigation show a neutral offline shell that can compute remaining time locally without exposing academic content. No offline access to protected pages. Sync only with the matching online workspace. Purge obsolete static caches on activation without discarding pending work. Defer incompatible worker upgrades until timer state is migrated.

The [notification pipeline](NOTIFICATIONS_SETUP.md) uses a signed push-only session and encrypted per-device preferences. A daily authenticated Vercel invocation evaluates summaries and upcoming deadlines. Optional Apps Script checks timed advance reminders on a separate route. The worker always displays a visible notification and limits taps to known planner routes. No polling loop or scheduled infrastructure for the timer.

## Capacity decisions

Single-user data permits bounded scans initially. Measure row growth, response size and requests per screen with synthetic volumes. Batch reads, cap windows, back off on quota errors and avoid writes on ticks. Revisit storage if measured latency or concurrent writers exceed Sheets capabilities. No paid upgrades by default.
