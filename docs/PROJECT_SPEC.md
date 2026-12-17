# Bloom product specification

One shared planner intended for one student. Anyone who reaches the site can read and edit it. English interface, Manila dates and Monday-start weeks by default. The device timezone must never silently shift a deadline. Preferences and thresholds below are proposed defaults pending confirmation in [Progress](../PROGRESS.md).

## Getting in and moving around

1. Open directly to Home without enrollment. Keep old login bookmarks working by redirecting to Home.
2. In Settings, confirm display name, nickname and timezone. Offer semester setup or skip to an empty Home. Returning users go directly Home. No notification prompt on entry.
3. Keep Home, Calendar, Tasks, Focus and Garden in the bottom bar. The profile menu links to Settings, Subjects, Class Schedule, Semester Management, Letters, Notifications and About Bloom. About links to permanent Made for You. Support direct links and preserve list position on Back.
4. Every screen distinguishes loading, empty, unavailable and saved states. Keep unsaved edits in memory on failure, offer retry with the same operation ID and confirm discard. On conflict offer reload and review.

## Home

Greet Gom by configured nickname according to local morning, afternoon or evening. Show the daily message, next and remaining classes in time order, today's tasks with completed/total progress, overdue work separately, next seven days of deadlines and nearest exam countdown. Use dated tasks due today as the denominator, including completed ones. At zero show an empty state. Quick actions open Add task, Add event and Start focus. Tapping a summary opens the corresponding filtered view. No sample records in a new account.

## Academic setup and calendar

- Create a named semester with inclusive dates, then assign subjects with title, optional code, professor, room and color. Select an active semester for defaults. Overlapping terms may coexist. Archiving preserves history and hides a term from default lists. Block date edits that invalidate dependencies.
- Add one or more weekday and local start/end pairs per subject with optional room override. Preview the next occurrence. Same-day only in V1. Warn about overlap, allow deliberate confirmation. Edit a series with impact preview, or tap a date to cancel, move or restore that occurrence. Preserve the original date as identity even when moved across weeks. Reject moves outside the term. Require resolution of exceptions orphaned by series edits.
- Calendar opens this month. Switch month/week/agenda, swipe or use previous/next, jump to Today, select a date and open a record. Include classes, tasks with a date, events and exams. Show all-day entries before timed entries. Expose overlaps individually. Undated tasks stay in Tasks.
- Create a timed or all-day event with optional subject. Exam, semester break and custom countdown are event kinds. Count down to the start by local calendar days, showing Today at zero. All-day spans include both dates. Timed spans exclude their end instant. Show In progress after the start, Ended today after a timed finish and Past on subsequent days. Finished entries remain in calendar history and leave the Home countdown list. Tasks supply deadline countdowns without a duplicate event.

## Tasks

Create with title alone. Optionally add due date, time, subject, priority, notes and ordered subtasks. Edit, check, reopen or archive. A date alone becomes overdue at the next local midnight, a timed deadline at its instant if still open. Checking all subtasks offers parent completion. Parent completion is explicit and leaves child states intact. Reopening clears completion time. Search title and notes case-insensitively. Combine status, subject, priority and date filters. Today includes all tasks due on the current local date. Upcoming lists open tasks due after today. Sort by deadline (undated last), priority (urgent, high, normal, low) or newest creation, with stable ID ties. Clear filters in one tap.

## Focus, insights and garden

- Select an optional task and subject and start a 25-minute focus. A linked task selects its subject. Pause, resume or confirm reset. Offer a 5-minute break after completion, 15 after every fourth completed focus. Breaks and subsequent sessions require a tap. Duration or cycle changes affect future starts. Restore the active phase on return. Explain best-effort alerts.
- Show pending sync separately. Count only active focus seconds, capped at plan, including partial work from a recorded reset. Exclude pauses and breaks. Show history and insights from Focus, with daily and weekly totals, completed focus count, currently completed tasks by completion date and seconds by subject including unassigned. Split time at local midnight. Credit completion on the finish date.
- My Little Garden grows one flower per distinct persisted full focus. Order by finish instant then session UUID, with that UUID identifying the flower. The first four flowers are daisies, five through nine are tulips and ten onward are sunflowers. Show up to ten per plot with an equivalent journal. Inactivity and archived subjects never remove flowers.
- Award First Bloom on the first flower, unlock tulips at five sessions and sunflowers at ten. Award Growing Strong at five hours of active focus, Little Wins at 25 currently completed tasks, Wildflower Garden at 50 full focus sessions and In Full Bloom at 25 hours of active focus. Count recorded partial focus toward time only. Reopening or archiving a task can reduce Little Wins progress.
- Reports always use Monday through Sunday in the workspace timezone, independent of the calendar display preference. Home links to the seven-day chart and daily or weekly subject breakdown. Completed task counts use completion instants, separate from progress on work due today.

## Personal space and control

Letters opens today's eligible letter and past letters. Future letters stay off reading surfaces until their local date. A date-specific greeting overrides a rotating daily pool. Made for You stays reachable even when empty. Use editable private content with a neutral empty state. Maintain entries and future drafts privately with the local messages importer. The planner has no draft browser. Initial gift content may be entered privately by the authorized data owner before handover. Date display is a presentation rule, not encryption.

Settings edits profile, timezone, focus defaults and privacy preferences. Provide export, local data clearing with pending-work warning. Notifications explains installation and support, offers explicit enable, test and disable, daily and deadline switches, and quiet hours spanning midnight. Unsupported or denied devices retain in-app reminders. Default to off and generic lock-screen text.

## Boundaries

No hidden administrator, third-party analytics, behavioral monitoring, shared accounts, paid-service dependency, guaranteed background alarm or offline academic editing. Export and account transfer follow the [privacy plan](SECURITY_AND_PRIVACY.md).
