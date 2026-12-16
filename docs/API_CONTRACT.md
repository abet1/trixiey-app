# HTTP contract v1

Planned same-origin JSON endpoints under `/api/v1`. All require a verified, currently allowed session except explicitly machine-authenticated dispatch. The public invitation screen receives no private records. POST /api/auth/session requires an exact Origin and a valid X-Bloom-Invite header. Successful consumption returns 204 and an HttpOnly device cookie. GET returns expiry only for an authorized browser. Same-origin DELETE clears the browser cookie.

## Implemented in Phase 04

The current client uses a single aggregate endpoint. The individual routes under Resources below are planned. No generic worksheet or query interface is exposed.

- GET `/api/v1/workspace` returns 200 with `{data: Snapshot, zone, csrf}`. Keep the CSRF token in memory. It is bound to the authenticated session.
- POST the same path with the exact configured Origin, application/json, X-Bloom-CSRF, Idempotency-Key and one revision condition. Send `If-None-Match: *` on creation or `If-Match: "1"` for an existing revision of 1. Send `{key,id,fields}` with full writable fields or `{key,id,archive:true}`. Success returns the updated aggregate with status 200. Reuse both UUIDs and the identical body after transport failure.
- Keys are tasks (including subtasks), events, subjects, schedules, semesters, settings (including nickname) and sessions (create only). Messages are read-only. See src/server/repositories/mutations.ts for strict payloads. Client timestamps for audit and task completion are rejected. Missing or invalid sessions receive 401 before any read, and invalid origin or CSRF receives 403. The error contract below applies.

## Conventions

- HTTPS in deployment. Private responses including errors use `Cache-Control: private, no-store`. Reject cross-origin mutations and invalid CSRF proof. No cross-origin credential sharing. Require application/json for body operations. Limit input to 64 KiB. Never accept credentials via query.
- Success is `{data:T, meta?:{nextCursor:string|null}}`. Lists return arrays with opaque cursor and limit (default 50, max 100). Use stable ID as final sort key. Refresh on concurrent changes. Windows use `from` inclusive, `to` exclusive local dates, max 93 days. Invalid windows fail validation.
- Fields and types follow the [schema](DATABASE_SCHEMA.md). Public entity DTOs contain business fields plus id, revision and audit times. Omit lastMutationId, transport secrets and infrastructure records. Create body requires client UUID plus required writable fields. Singleton IDs and natural keys are server-derived. PATCH sends changed fields only, explicit null clears optional fields. Omitted fields remain. Reject unknown or immutable fields.
- All user writes require `Idempotency-Key` UUID. Changes to existing records require `If-Match` with quoted decimal revision. For first singleton or exception PUT use `If-None-Match: *`. Return revision ETag for individual resources. Replays use the schema rules. Use 201 for creation, 200 for reads, updates and matching replays, 204 for successful unsubscribe.
- Text limits in Unicode code points are 160 for names and titles, 4,000 for notes and 12,000 for message bodies. Required strings must contain non-whitespace. Defaults for optional references are null. Durations 1–180 minutes, cycles 1–12. Date/time ranges and relationships validated on server.
- Error shape is `{"error":{"code":"INVALID_INPUT","fields":{"dueTime":"DATE_REQUIRED"},"requestId":"opaque"}}`. Fields optional. Never echo user values. Map malformed JSON 400, unauthenticated 401, unauthorized or CSRF 403, missing 404, duplicate/conflicting reference 409, stale revision 412, oversized 413, wrong media 415, validation 422, missing precondition 428, quota 429 with Retry-After, unexpected 500, unavailable configuration or upstream 503. Retry reads with backoff and ambiguous writes only with original keys.

## Resources

For each collection below support GET list, POST create, GET and PATCH `/{id}`. POST `/{id}/archive` with empty object sets archivedAt server-side and returns the record. No arbitrary worksheet endpoints. Lists exclude archived records unless `archived=true`. Completion uses writable `completed:bool` mapped to server timestamp or null. Reject direct writes to audit, archive and completion timestamps.

| Collection | Query options and writable fields |
| --- | --- |
| /semesters | Name and dates. |
| /subjects | Filter semesterId. All business fields except archive. |
| /schedules | Filter subjectId. Weekday, subject, time pair, room and validity. GET /schedules/{id}/preview?from&to returns occurrences and overlap keys. |
| /events | Window, kind, subjectId. Event business fields except archive. |
| /tasks | Window, q, status=open/completed/overdue, subjectId, priority, sort=due/priority/created, direction=asc/desc. Task business fields with completion mapping. Detail includes ordered subtasks. |
| /subtasks | Require taskId on list. Parent fixed after create. Title, position and completion mapping. |
| /messages | Management view including future entries. Filter kind. All content fields, enabled and showOn. |

## Other operations

| Method and path | Input → result |
| --- | --- |
| GET, PUT /profile and /settings | Read or replace respective singleton business fields → DTO or null on uninitialized GET. |
| GET /home | Local today → greeting, daily message, classes, task counts, today and overdue lists, upcoming deadlines and exam summaries with days remaining. |
| GET /calendar | Required window and optional subjectId → ordered array of kind, sourceId, occurrenceKey if recurring, title, date/time bounds, subjectId and completion flag when applicable. Views supply their own windows. |
| GET, PUT /schedules/{id}/exceptions/{originalDate} | Read or set action and replacement fields → exception DTO or null on absent GET. Restore with action restore. |
| POST /focus-sessions | Immutable session ID, subjectId, phase, cycleIndex, plannedSeconds, startedAt, endedAt, segments and outcome → verified session including computed activeMs. |
| GET /focus-sessions | Window by end date, optional subjectId and phase → paginated history. |
| GET /insights | Required window → activeMs, completedFocus, completedTasks, daily and Monday-week buckets plus per-subject totals including null. Include intersecting intervals. |
| GET /garden | Lifetime flower count, unlocked species, milestone progress and paginated flowers keyed by session ID, ordered by endedAt then id. |
| GET /letters | Released enabled letters through today, newest first, and permanent dedication. |
| GET /notifications | Enabled flags, quiet hours, subscription IDs and status only. Browser determines local permission. |
| POST /push/subscriptions | HTTPS endpoint, p256dh, auth, optional expiresAt → validated subscription ID, revision and enabled state. |
| DELETE /push/subscriptions/{id} | Disable delivery and retire keys. Repeated removal succeeds safely. |
| POST /push/test | subscriptionId → accepted or suppressed with reason. Honor quiet hours and rate limit. |
| GET /export | Download no-store versioned JSON attachment per [privacy plan](SECURITY_AND_PRIVACY.md). |
| GET /internal/dispatch | Vercel bearer only. Compute window on server → aggregate attempted, accepted, skipped and failed counts. Force dynamic, no redirects. |
| POST /internal/dispatch-script | Optional, disabled initially. Separate bearer and timestamped request ID with replay checks. Same evaluator, no caller-specified recipients or text. |

Example POST /tasks body with synthetic ID and normal default priority

    {"id":"840bc677-36ac-40bb-b610-3b4838fcaac1","title":"Practice quiz","dueDate":"2030-01-10"}

A PATCH with `{"completed":true}` on that resource returns completedAt set once. An unchanged replay preserves that time. A different operation against the previous revision returns 412.
