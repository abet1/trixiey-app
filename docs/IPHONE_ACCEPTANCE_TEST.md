# Physical iPhone acceptance test

**Unexecuted. Release remains on hold.** Use real hardware with a trusted HTTPS rehearsal deployment, synthetic records and owner-approved test credentials. Run in Safari and again in the installed app. Browser simulation is supplemental. Check a box only after observing the expected result on the named device.

Record the date, tester, device model, iOS version, release revision, display size, browser or standalone context, pass/fail/blocked and sanitized defect references. Keep real names, tokens, personal content, private URLs and lock-screen photos out of shared evidence.

## Install, update and access

- [ ] Open the canonical HTTPS link in Safari. Verify the Bloom icon, title and install instructions. Use Share → Add to Home Screen, enable Open as Web App where available and add it. Open the icon and confirm standalone status with no Safari toolbar.
- [ ] Confirm direct Home entry without an invitation, Google sign-in or permission prompt. Check /welcome, /home, /login and planner deep links. The old bookmarks should land on Home without retaining invitation data. Confirm the owner understands that any visitor can edit. Stop testing with sensitive data if this boundary is unsuitable.
- [ ] Check private actions from a fresh browser. An incorrect owner key must produce no file. A valid test key must download JSON in Settings. Confirm another export requires re-entry. Verify an old rotated key fails. Securely remove the synthetic download.
- [ ] Unlock alerts separately in each browser context. Confirm an incorrect key is denied and an alert cookie alone cannot export data. Check unlock persistence on reopening. Safari and standalone storage may differ. If they differ, unlock only the desired context. No active Google OAuth flow exists to test.
- [ ] Test an update with a pending timer on an authorized rehearsal build. Close all old app windows and reopen online. Verify the new worker takes control, old Bloom caches retire and the queue survives.

## Layout and feature journeys

- [ ] Check portrait and landscape, notch, Dynamic Island, status area and home indicator. Confirm five visible bottom tabs, active labels, comfortable touch targets, scrolling to the last control and return from Back. Test large text, VoiceOver, Reduce Motion, contrast and a hardware keyboard when available.
- [ ] Confirm greeting, zero-state copy and the optional welcome tour. Skip or finish and reopen. Change profile, week start, greeting, mascot and animation. Check Settings, About, Letters and Notifications from the header. Confirm private draft content is absent from normal reader views.
- [ ] Open each sheet with the keyboard visible. Test date/time pickers, selects, long notes, scrolling, rotation, validation, discard confirmation, retry and return focus. Ensure no save button is covered.
- [ ] Add a synthetic semester, activate it, add a subject and two weekly meetings. Under Calendar > Classes, check both timetable modes, edit a weekly series and verify the new time in Month, Week and Agenda. Confirm overlap warning, exception move, cancellation, restoration, semester boundaries and Home agreement. Archive only test data.
- [ ] Visit month, week and agenda. Use arrows, swipe and Today. Create and edit an all-day event, exam and timed event. Check countdowns, date changes, and deletion. Check tasks with no date and a deadline, all priorities, search, filters, steps, completion, reopening, editing and removal across Home and Calendar.
- [ ] Verify local midnight in the configured timezone on an authorized test setup, including overdue status, a letter reveal, and a focus session crossing midnight. Confirm a changed device timezone does not shift floating academic dates.

## Timer and connectivity

- [ ] Set a short test duration. Link a subject and task, start, pause, wait, resume and navigate away. Refresh, lock the screen past completion and unlock. Verify actual active time, one terminal record, no automatically chained focus and no break credit. Missing sound under suspension is possible.
- [ ] Try mute, reset, short break, long break after the selected cycle, skip and history. Check that a partial reset stays in history and only full focus sessions grow flowers. Reopen Garden and check the plots and VoiceOver flower names.
- [ ] With the installed worker active, go offline. Check the visible status, failed academic save and retained draft. Reconnect and retry explicitly. With a timer running, reopen offline and confirm the neutral fallback reveals no names, tasks or letters.
- [ ] Complete offline, lock, reopen online and verify a single session is synced. Repeat with an interrupted connection and two Safari tabs. Confirm independent standalone storage and check unsynced warnings before clearing local timer data. Do not discard pending real sessions.

## Notifications and sign-off

- [ ] On [supported Home Screen installations](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) confirm no prompt before Enable. Test denial, recovery in Settings → Notifications and deliberate opt-in. Check generic lock-screen text first, then synthetic details by choice. Tap to open a known Bloom route.
- [ ] Check quiet hours spanning midnight, a test notification outside quiet hours, duplicate suppression, another device and disabling one subscription. Test with iOS Focus and a locked screen. Record delivery delays. No exact-time alarm is promised.
- [ ] Observe a daily invocation during its scheduled UTC hour. If Apps Script is enabled check an eligible upcoming class, a canceled meeting and an expired reminder. Verify no burst on reconnect and no unexpected background behavior.
- [ ] Remove synthetic subscriptions and credentials, confirm no residual sensitive downloads and record each unresolved failure. Obtain recipient and release-owner acceptance only after required checks pass. Record intentionally disabled optional integrations separately.
