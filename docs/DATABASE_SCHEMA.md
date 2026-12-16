# Bloom_Database · schema v1

One private spreadsheet per environment. Production title **Bloom_Database**. Address by configured ID. Each worksheet has one fixed header row, one entity per subsequent row and no formulas. The order is common columns followed by listed fields in order. Row positions never identify entities.

## Codec

Common columns on all 14 tabs (including SchemaMeta) are `id:uuid, createdAt:instant, updatedAt:instant, revision:int, lastMutationId:uuid`. Use stable UUIDv4 for entities and operations unless deterministic UUIDv5 is specified. Revision starts at 1 and increments on edits. Server assigns audit times. Use an environment-specific fixed namespace and versioned, unambiguous tuple encoding for derived UUIDs.

- `str` is trimmed plain text, `int` a safe integer, `bool` a native boolean. `enum(...)` stores one exact string. `?` permits null represented by a blank cell. Normalize optional empty text to null. Pad missing trailing cells before parsing.
- `instant` is an RFC 3339 UTC ISO string with milliseconds and Z. `date` is YYYY-MM-DD. `time` is HH:mm on a 24-hour clock. `zone` is an IANA string. Store all as RAW text. `intervals` is JSON text encoding ordered, non-overlapping pairs of start and end instants. Never store serialized credentials in JSON.
- Every foreign key below is a UUID referencing the named tab's id. Single tenant, no email or profile column on every record. Validate references in services before writing. Reject extraneous fields.

## Exact additional columns

| Worksheet | Columns | Rules and links |
| --- | --- | --- |
| Profile | `displayName:str, nickname:str, program:str?, timezone:zone` | Singleton, default Asia/Manila. Device signing material lives outside Sheets. |
| Semesters | `name:str, startDate:date, endDate:date, archivedAt:instant?` | Start ≤ end. |
| Subjects | `semesterId:uuid, name:str, code:str?, professor:str?, room:str?, color:str, archivedAt:instant?` | Semesters parent. Color is a design token. |
| Schedules | `subjectId:uuid, weekday:int, startTime:time, endTime:time, room:str?, validFrom:date?, validTo:date?, archivedAt:instant?` | Subjects parent. ISO weekday 1–7. Bounds inherit term, start before end. |
| ScheduleExceptions | `scheduleId:uuid, originalDate:date, action:enum(cancel,move,restore), newDate:date?, startTime:time?, endTime:time?, room:str?` | Schedules parent. Unique original occurrence. Only move requires replacement date and both times. Restore ignores overrides. |
| Events | `title:str, kind:enum(event,exam,break,countdown), subjectId:uuid?, semesterId:uuid?, startDate:date, startTime:time?, endDate:date, endTime:time?, notes:str?, archivedAt:instant?` | Subjects and Semesters must agree. Both times blank for all-day inclusive end date. Timed end strictly after start. |
| Tasks | `title:str, subjectId:uuid?, dueDate:date?, dueTime:time?, priority:enum(low,normal,high), notes:str?, completedAt:instant?, archivedAt:instant?` | Optional Subjects link. Time needs date. Normal default. Null completion means open. |
| Subtasks | `taskId:uuid, title:str, position:int, completedAt:instant?, archivedAt:instant?` | Tasks parent. Nonnegative order then ID. |
| FocusSessions | `subjectId:uuid?, phase:enum(focus,short,long), cycleIndex:int, plannedSeconds:int, startedAt:instant, endedAt:instant, segments:intervals, activeMs:int, outcome:enum(completed,abandoned)` | Optional Subjects link. Immutable terminal record. ID from local timer. Validate intervals within bounds, sum milliseconds server-side. Completed iff sum equals plan × 1000. |
| Messages | `kind:enum(daily,dated,letter,dedication), title:str?, body:str, showOn:date?, enabled:bool, archivedAt:instant?` | Only dated and letter require dates. One enabled dedication and one active dated greeting per date. Rotate daily by local day ordinal over ID-sorted enabled pool. |
| Settings | `activeSemesterId:uuid?, focusMin:int, shortMin:int, longMin:int, cycleLength:int, pushEnabled:bool, dailyEnabled:bool, deadlineEnabled:bool, quietStart:time?, quietEnd:time?, sunday:bool` | Singleton. Optional Semesters link. Defaults 25/5/15/4, switches false. Quiet pair both present or absent, unequal. Sunday start defaults to false. |
| PushSubscriptions | `endpoint:str, p256dh:str, auth:str, expiresAt:instant?, disabledAt:instant?` | Sensitive delivery material. One per endpoint. Clear retired secrets on purge. |
| NotificationLog | `subscriptionId:uuid, kind:enum(digest,test,deadline), windowKey:str, status:enum(pending,accepted,failed,skipped), attempts:int, attemptedAt:instant?, errorCode:str?` | PushSubscriptions parent. No message body. Accepted means push service accepted. |
| SchemaMeta | `version:int, migrationKey:str, appliedAt:instant, headerDigest:str` | Append one row per verified migration. Unique migration key, SHA-256 of canonical headers. |

## Persistence and recovery

A redeemed invitation creates one unique BloomInvite_ named range on SchemaMeta!A1. This is spreadsheet metadata only. Preserve these markers during migration and rotate the device secret after restoring a backup.

Phase 04 adds the existing week-start preference as the final Settings column. An older header requires an explicit migration. See [setup](GOOGLE_SETUP.md). The header digest is SHA-256 of JSON-encoded ordered pairs of tab names and header arrays. UUIDv5 uses the URL namespace with a JSON tuple containing bloom-v1, workbook ID, tab and natural key parts. Copying an initialized workbook to a different ID requires a reviewed ID and reference migration.

The initializer preflights all existing tabs before changes. Runtime reads check the schema marker and each requested header. Single-user writes use lastMutationId and record UUID, with no blind append retries. Separate append requests and updates are not atomic. An interrupted task save may leave a parent or some steps saved. Refresh and compare before resubmitting. Stop concurrent writers and use a private backup for repairs. Keep each underlying sheet contiguous and do not manually reorder or delete rows during use.

- Use deterministic IDs for singletons by tab, exception by schedule and original date, subscription by hashed endpoint, schema record by migration key and notification by subscription, kind and window key (local date for digest, task ID and deadline for optional single reminders, request UUID for tests). Other creates keep their initial UUID across retries. A focus UUID also identifies its one potential flower.
- Validate schema version and exact headers before use. Never auto-create missing production sheets on request. Read unformatted values. Use Sheets values append/update/batchUpdate with **RAW**. Validate target ID and expected revision immediately before edits. Never sort underlying tabs during service. Batch related changes where possible and verify by rereading.
- Replayed creation with equal normalized input returns existing record. Different data under same ID is a conflict. For edits recognize the last mutation ID plus matching result, otherwise require current revision. After an ambiguous timeout reread by key before retrying. Use bounded jittered backoff for 429 and transient failures.
- Sheets lacks transactional read-check-write isolation. Overlapping requests can append twice or overwrite each other despite revision checks. Collapse identical logical duplicates before projections. For divergent duplicates block affected writes, snapshot privately, compare revisions and payloads under maintenance, merge with owner review, rewire references, retain one canonical row and verify counts before reopening. Never sum duplicates. Lost updates may require backup recovery.
- Before dispatch check the logical log key, write pending and reread. Suppress accepted and unresolved pending duplicates. Review ambiguous delivery before retry. Concurrent sends and missed deliveries remain possible. No exactly-once guarantee.
- Archive academic records instead of cascading deletions. Exclude archived ancestry from future class expansion, preserve independent tasks, events and history. Clear active selection when archiving its term. Never reuse IDs. Purge disabled push data with associated logs under the retention plan.
- Migrations run outside request handling. Pause writers, snapshot, validate old headers, transform a development copy, verify relationships and counts, apply and record SchemaMeta last. Restore snapshot and compatible code on failure.
