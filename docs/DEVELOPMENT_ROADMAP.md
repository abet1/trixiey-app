# Delivery roadmap · 00–12

One separately requested phase per turn. Each depends on the prior accepted phase and the prerequisites below. Apply [shared gates](TEST_PLAN.md) every time. Record incomplete manual checks and stop at the requested boundary. Do not expose incomplete private screens publicly.

| Phase | Work and dependencies | Acceptance evidence |
| --- | --- | --- |
| 00 · Plan | Inspect repository and brief. Establish living documents only. | 12 requested Markdown files, 14 worksheet definitions, all 13 phases, valid internal links, risks and verification status recorded. No application files. |
| 01 · Foundation | Verify stable dependency matrix, scaffold App Router, strict TS, Tailwind, local fonts, Lucide, test tooling, lockfile, ignores and CI. | Clean install, lint, typecheck, unit, browser and build pass. Neutral public entry renders at 320 and 430 px without overflow. No private content or secrets. |
| 02 · Design system and shell | Shared controls, original floral art, five primary routes, settings and notification previews. No backend. | Responsive from 320 to 1440 px, keyboard and reduced motion checks, screenshots and production build. |
| 03 · Interactive prototype | Typed in-memory repository, fictional semester, linked primary screens, academic editors and secondary navigation. | Shared task, event and session changes verified across routes. Prototype labeled, reload resets data, no live access. |
| 04 · Academics | Build semesters, subjects, schedules, exceptions, term selection and archive flows. | Boundary weekdays, overlaps, cancellation, move in/out of range and restore pass. Invalid foreign keys blocked. Archived term preserves history. |
| 05 · Tasks | Add task and subtask editing, completion, filtering, search and sorting. | Title-only and timed tasks survive reload. Reopen, overdue thresholds, combined filters, stable sorting and retry cases pass. |
| 06 · Calendar | Merge recurrence and tasks with events, exams, breaks and countdowns. | Month, week and agenda agree on the same day. No duplicated moved classes. Today, past and future counts and all-day boundaries pass. |
| 07 · Focus | Implement state machine, subject selection, IndexedDB recovery, pending queue, history and active-time aggregation. | Pause excludes idle time. Refresh, late wake and reconnect yield one canonical completion. Four focus completions offer long break. Reset earns none. |
| 08 · Garden and insights | Group study and task history, derive rewards, add original flower artwork and accessible summaries. | Totals reconcile across midnight and subjects. All five unlock thresholds pass. Duplicate retries and inactivity do not alter counts. |
| 09 · Home and letters | Compose Home, quick actions, greetings, configurable messages, Letters, About and permanent Made for You. | Home matches calendar and tasks for same date. Empty account works. Date rollover changes eligible content. All personal copy editable without admin access. |
| 10 · PWA | Add manifest, icons, safe areas, neutral fallback, worker versioning and offline timer integration. | Real iPhone installs, reopens standalone and restores suspended timer offline. Cache audit finds zero private responses. Offline academic writes unavailable. |
| 11 · Notifications | Provision VAPID and daily Vercel cron. Add consent, reminders, quiet hours, testing, unsubscribe and delivery log. | No prompt before tap. Unsupported, denied, accepted, expired, quiet and replay cases verified. Invalid scheduler auth rejected. Apps Script stays optional. |
| 12 · Release | Finish privacy controls, export and transfer rehearsal. Audit accessibility, quotas, security, performance, backup, rollback and deployment with owner authorization. | Export reconciles with canonical data. Handover and rollback rehearsed on isolated data. Required iPhone checks and CI green. No unresolved critical/high defects. Owner confirms production access and free-tier setup before release. |

The requested Phase 02 and 03 scopes deferred access control and Google Sheets storage. Before enabling private data, separately schedule Google OAuth, Auth.js, page and service guards, sign-out, the denial test matrix and isolated storage provisioning. Verify all 14 headers, RAW writes, migrations, retries and conflict handling. Remove the prototype entry point before live use. No production bypass or test login route.

When blocked by account access, record the exact unavailable verification. Do not replace it with a production bypass or silently advance.
