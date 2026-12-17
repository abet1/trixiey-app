# HTTP contract v1

The workspace API is public to anyone who can reach Bloom. No invitation or browser session is needed for planner access. Keep service account credentials on the server.

## Implemented through Phase 12

Academic data uses a single aggregate endpoint. Device notifications use separate routes. The individual routes under Resources below are planned. No generic worksheet or query interface is exposed.

- GET `/api/v1/workspace` returns 200 with `{data: Snapshot, zone, csrf, timerOwner}`. Keep the CSRF token in memory. The server derives this write proof from the configured origin, environment, workbook ID and secret. Every reader receives it. It does not establish identity.
- POST the same path with the exact configured Origin, application/json, X-Bloom-CSRF, Idempotency-Key and one revision condition. Send `If-None-Match: *` on creation or `If-Match: "1"` for an existing revision of 1. Send `{key,id,fields}` with full writable fields or `{key,id,archive:true}`. Success returns the updated aggregate with status 200. Reuse both UUIDs and the identical body after transport failure.
- Keys are tasks (including subtasks), events, subjects, schedules, exceptions, semesters, settings (including displayName, nickname, program, greeting, showMascot, decorativeMotion and welcomeDone) and sessions (create only). Messages are read-only. See src/server/repositories/mutations.ts for strict payloads. Client timestamps for audit and task completion are rejected. Invalid server configuration returns 503. Invalid origin or write proof returns 403. The error contract below applies.

### Owner export

POST `/api/v1/export` from the exact configured origin with an empty body, no query and an Authorization bearer containing the high-entropy export key. Verify its SHA-256 hash against BLOOM_EXPORT_KEY_HASH on every request before Sheets access. Require a fresh key even if an alert cookie exists. No reusable export session is issued. GET is unsupported.

Returns a private no-store JSON attachment with schemaVersion, generatedAt, timezone and eleven canonical arrays under records. Includes archived data and future drafts. Excludes all transport records, mutation IDs and schema metadata. See [owner guidance](OWNER_HANDOFF.md). A missing or incorrect key returns 401, origin or query rejection 403, oversized export 413 and unavailable configuration or persistence 503. No partial download on failure.

### Device alerts and schedulers

All paths below start with /api/v1. Responses are private no-store. Device writes require the exact configured Origin. JSON bodies are strict and limited to 8 KiB. Errors contain a single error code string. See [notification setup](NOTIFICATIONS_SETUP.md).

| Method and path | Contract |
| --- | --- |
| GET /notifications | Configuration and unlock status. Only an unlocked browser receives the public key and its own saved choices. |
| POST /notifications | Supply {key} to obtain a signed, HttpOnly, SameSite Strict push session for 90 days. |
| POST /push/subscriptions | Requires unlock. Supply {subscription,choices} with the browser's PushSubscription JSON, category and privacy switches and quiet hours. Refreshes the cookie bound to this device. |
| DELETE /push/subscriptions | Retires the device in the signed session and clears the cookie. |
| POST /push/test | Requires a bound session and {requestId} UUID. One test per minute per device, respecting quiet hours. No recipient or text override. |
| GET /internal/dispatch | Vercel bearer only, daily UTC slot during hour 00. |
| POST /internal/dispatch-script | Separate optional bearer, X-Bloom-Time in epoch ms within five minutes, X-Bloom-Request equal to floor(timestamp / 900000). |

Schedulers accept no query or body and return aggregate counts with a replay flag for duplicate or older slots. Browser cookies cannot authorize scheduled sends.

### Letters and personalization

GET and successful POST responses use the server clock in Profile.timezone. Only enabled, unarchived messages are eligible. Return at most one daily note stamped with the local date, one permanent dedication and all released letters newest first. A dated note matches only that day and takes precedence over the sorted daily rotation. Future titles, dates, IDs and bodies never enter the response. There is no read receipt or messages write endpoint. Settings changes update the profile and preferences together with one revision check on Settings.

### Garden and study reports

The client derives flowers, milestones, daily and weekly reports from shared workspace sessions and tasks. The repository collapses equivalent physical session rows before projection. One flower has the same UUID as its full focus session. The local pending queue supplies sync status separately. Garden, Home and Focus share the existing workspace. No additional API call or writable reward field is needed.

### Focus sessions

The shared workspace includes timerOwner, an opaque partition based on environment and the single workbook profile UUID. Session writes also require this value in X-Bloom-Owner. It confers no access. The server checks session, CSRF and workspace identity on each write.

Use the start UUID as both id and Idempotency-Key for a create-only sessions command. Send phase (focus, short or long), subjectId and taskId (nullable UUIDs), plannedSeconds (whole minutes from 60 through 10800 seconds), cycleIndex (1–12), segments (ordered pairs of UTC instants with milliseconds), activeMs, endedAt and outcome (completed or abandoned). Breaks carry no academic links. Referenced rows must exist and linked task and subject must agree when both specify a subject. A previously archived row can still identify historical work.

The server checks segment sums, boundaries, order and the planned duration. A completion ends at the final active interval and reaches exactly the plan. Partial work can end after its last active interval when paused. The returned snapshot includes all terminal results. Match the immutable fields before removing an item from the local queue. A divergent result stays local for review.

### Calendar and task commands

- The events key accepts title, kind (event, exam, break or countdown), optional subjectId (UUID or null), startDate, endDate, startTime, endTime, allDay, color and notes. Dates are YYYY-MM-DD in the workspace timezone. All-day spans include both dates and require null times. Timed spans require HH:mm at each end and a strictly later exclusive end. The server derives allDay from the stored time pair on read. Send a named color from the schema.
- The tasks key accepts title, subjectId, priority (urgent, high, normal or low), dueDate, dueTime, notes, completed and an ordered array of up to 100 subtasks with id, title and completed. Send null for absent subject, date or time. A time requires a date. Send empty text for absent notes. Keep step IDs on edits. Omitting an existing step archives it. Completion timestamps are server-owned. Set completed to false to reopen.
- New links require an available subject. An existing historical link may stay unchanged. Archive operations remove the item from all views. Dated tasks appear by projection only. Reuse the same IDs and mutation key for an unchanged retry. Reload before resolving stale edits or conflicting IDs.

### Academic commands

The snapshot includes visible weekly series and their exceptions. pastSubjects contains ID, name and color for historical references. Subjects include notes. Schedules require classType, notes, weekday (Monday 1 to Sunday 7), subjectId, startTime, endTime and room. Send empty strings for optional text. Settings.activeSemesterId is nullable. Archive commands preserve children and study history.

For exceptions send scheduleId, originalDate, action, newDate, startTime, endTime and room. The server derives a UUID from the schedule and original date on creation. Use the returned UUID and revision for subsequent edits. A move requires a date within the semester and an increasing pair of local times. Cancel and restore require all four replacement fields to be null. A move retains its original occurrence key.

An unconfirmed conflict returns 409 OVERLAP before writing, with error.conflict containing subjectId, date, startTime and endTime. The editor displays this warning and resubmits with confirmOverlap set to true only after explicit confirmation. Changing any input resets confirmation.

## Conventions

- HTTPS in deployment. Workspace responses including errors use `Cache-Control: private, no-store`. Reject cross-origin mutations and invalid CSRF proof. No cross-origin credential sharing. Require application/json for body operations. Limit input to 64 KiB. Never accept credentials via query.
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

## Other operations

| Method and path | Input → result |
| --- | --- |
| GET, PUT /profile and /settings | Read or replace respective singleton business fields → DTO or null on uninitialized GET. |
| GET /home | Local today → greeting, daily message, classes, task counts, today and overdue lists, upcoming deadlines and exam summaries with days remaining. |
| GET /calendar | Required window and optional subjectId → ordered array of kind, sourceId, occurrenceKey if recurring, title, date/time bounds, subjectId and completion flag when applicable. Views supply their own windows. |
| GET, PUT /schedules/{id}/exceptions/{originalDate} | Read or set action and replacement fields → exception DTO or null on absent GET. Restore with action restore. |
| POST /focus-sessions | Immutable session ID, subjectId, taskId, phase, cycleIndex, plannedSeconds, endedAt, segments, activeMs and outcome → verified session including computed activeMs. |
| GET /focus-sessions | Window by end date, optional subjectId and phase → paginated history. |
| GET /insights | Required window → activeMs, completedFocus, completedTasks, daily and Monday-week buckets plus per-subject totals including null. Include intersecting intervals. |
| GET /garden | Lifetime flower count, unlocked species, milestone progress and paginated flowers keyed by session ID, ordered by endedAt then id. |
| GET /letters | Released enabled letters through today, newest first, and permanent dedication. |

Example POST /tasks body with synthetic ID and normal default priority

    {"id":"840bc677-36ac-40bb-b610-3b4838fcaac1","title":"Practice quiz","dueDate":"2030-01-10"}

A PATCH with `{"completed":true}` on that resource returns completedAt set once. An unchanged replay preserves that time. A different operation against the previous revision returns 412.
