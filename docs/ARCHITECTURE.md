# Architecture

## Phase 04 application boundary

Every planner page and its layout check the signed browser session on the server. The browser uses RemoteRepository through the existing AcademicRepository contract in src/domain/repository.ts. The workspace route authenticates independently, validates each command and builds a fresh snapshot from server-only repositories. The browser keeps the active snapshot in memory. Reloading fetches the current workbook.

The service account is independent from device access. The server checks the workbook title and loads planner sheets in one values.batchGet. It joins tasks with subtasks, combines Profile and Settings preferences and projects completed session summaries. Delivery logs and subscription data stay outside the snapshot. A write stages validated changes, appends new records by tab, batches cell edits and reads back affected sheets. See [recovery limits](DATABASE_SCHEMA.md).

Only automated tests import the fictional repository in tests/fixtures. Playwright intercepts requests for UI workflows and runs separate access tests against the actual server. There is no mock data mode or fallback. The following sections describe the longer-term plan.

## Proposed tree from Phase 01 onward

    docs/                           planning and living contracts
    src/app/
      (public)/                     invitation, denied, neutral offline fallback
      (private)/                    home, calendar, tasks, focus, garden
                                    settings, subjects, schedule, semesters
                                    letters, notifications, about, made-for-you
      api/auth/session/             browser invitation and cookie
      api/v1/                       resource and scheduler route handlers
      manifest.ts                   standalone metadata
    src/components/                 primitives, navigation, illustrations
    src/features/                   forms and interactive views per domain
    src/domain/                     pure dates, recurrence, timer, rewards, Zod schemas
    src/server/
      auth/                         identity, session and scheduler guards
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

Next.js App Router with strict TypeScript and React Server Components for initial private reads. Use client components for forms, views and timers. Tailwind CSS handles tokens and layout, Lucide React provides icons. Each page independently invokes an authorization guard. Each handler authenticates, checks origin for writes, parses Zod input and invokes a service with the authorized principal. Server Components call those same services directly. Only minimal view models cross the boundary. Disable static rendering and shared caching for private content.

Use Node runtime for device authorization, Google Sheets API and VAPID signing. Repositories batch by worksheet and range, decode typed records and validate headers. Share reads only within one request. After a confirmed mutation refresh affected views. A failed Sheets read is an unavailable view, never an empty success. See [schema](DATABASE_SCHEMA.md) and [contracts](API_CONTRACT.md).

## Time and projections

Use date-fns with a compatible timezone adapter after compatibility checks. Parse civil dates as calendar values in the profile IANA zone. Store absolute instants in UTC. Changing zone reinterprets floating academic dates and wall times after preview, leaves recorded instants fixed and regroups insights. Reject nonexistent or ambiguous wall times until disambiguation is supported. Use half-open query intervals and inclusive semester boundaries.

Expand schedules only over the requested intersection with the term. Key by schedule ID and original local date. Apply exceptions before filtering and separately include moves into the window from outside it. Union by key, then merge dated tasks and events. Home, Calendar and reminders reuse these projections. Compute insights, achievements and flowers from canonical records on demand. No mutable counter or reward sheet.

## Timer recovery protocol

1. One active timer per installation. Persist random session UUID, phase, plan, cycle position, optional subject ID, closed active intervals, current start, state and last transition in IndexedDB. Bind to an opaque account namespace. Do not store tokens, names or course content. Use a transactional revision check across tabs and notify other tabs of changes.
2. Persist before acknowledging transitions. Live elapsed equals closed interval duration plus time since the open start, clamped to the plan. Derive target from remaining duration at resume. UI ticks only repaint. On pause close the interval. Reset saves an abandoned record if work occurred. A late wake closes at the calculated target, never at wake time. Detect backward clock jumps and request review. Device clock accuracy remains a limitation.
3. Recompute on open, visibility change and reconnection. In one local transaction finalize, advance cycle only on completed focus and enqueue the immutable result under its UUID. Repeated resumes cannot create a second reward. No automatic catch-up through breaks.
4. On authenticated reconnect replay matching pending results in order and remove only upon matching acknowledgment. Quarantine conflicting payloads. Keep sync errors visible. Do not merge active timers across devices. Storage denial requires a clear warning before starting a nonrecoverable timer. Eviction may lose unsynced work.

## PWA and delivery

Use a standalone manifest, root scope, Apple touch icon and maskable icons. Precache a versioned public allowlist only. On failed navigation show a neutral offline shell that can compute remaining time locally without exposing academic content. No offline access to protected pages. Require fresh online authorization for sync. Purge obsolete static caches on activation without discarding pending work. Defer incompatible worker upgrades until timer state is migrated.

A daily authenticated Vercel invocation evaluates enabled subscriptions, current local time, quiet hours and upcoming deadlines. Default to one digest of daily encouragement and open tasks due in the next 24 hours. Skip quiet periods and stale reminders, show upcoming items in-app regardless. Use a separate authenticated Apps Script trigger only if finer timing becomes necessary. Worker displays generic push text and opens an authenticated destination on tap. No polling loop or scheduled infrastructure for the timer.

## Capacity decisions

Single-user data permits bounded scans initially. Measure row growth, response size and requests per screen with synthetic volumes. Batch reads, cap windows, back off on quota errors and avoid writes on ticks. Revisit storage if measured latency or concurrent writers exceed Sheets capabilities. No paid upgrades by default.
