# Bloom owner handoff

**Pending owner acceptance.** No accounts, files or access have been transferred. Assign the recipient, data owner, recovery contact and infrastructure owner before changing anything. Record approvals, dates, role names and validation results privately. Never put account identifiers, keys, letters, exports or screenshots with live data into an issue or this repository.

## Explain the boundaries first

- Anyone with a reachable deployment URL can read and edit the shared planner and see released messages. The private spreadsheet protects direct file access. It does not prevent access through the public app. A public repository also exposes committed personalization and history. Restrict the hosting boundary or use only content approved for public sharing.
- The recipient controls personal data, retention and who may keep a copy. Spreadsheet owners and editors can read unreleased drafts. Hosting operators with server access can also access them. Give the recipient this information before collecting real records. No activity reports, hidden admin, remote analytics or location tracking are required.
- The alert key authenticates a device for push controls. The owner export key authorizes all academic records and drafts. Provide them separately and only to intended holders. The developer should retain neither after transfer.

## Download the portable export

1. On a trusted device check Focus history in Safari, the installed application and every other browser. Finish or pause work as appropriate. Wait until completed sessions have synced. Record any unresolved queue before clearing local storage.
2. Use the gear, then **Settings → Export planner data**. Enter the owner's download key each time and choose **Download private JSON**. Never use the hash, the push key or a Google key. Keep the downloaded file in encrypted owner-controlled storage. Check browser downloads, cloud sync and shared-device access.
3. Verify schemaVersion 5, generatedAt, timezone and eleven arrays inside records. Compare canonical UUID counts for Profile, Semesters, Subjects, Schedules, ScheduleExceptions, Events, Tasks, Subtasks, FocusSessions, Messages and Settings. Compare a few linked records, archived rows, drafts and a completed timer against the workbook. Identical duplicate physical rows yield one logical record. Incompatible duplicate rows block the export.
4. The export excludes unsynced timers, cookies, account keys, push devices, dispatch logs, schema markers and internal mutation IDs. A failure or size limit does not produce a partial file. Check the origin, hash and schema, then retry. JSON is for portability. Keep a full workbook backup for rollback.

## Back up and restore the private workbook

Before every migration, infrastructure handoff or destructive change, and at a regular owner-approved interval, perform the following with explicit authorization.

1. Put the deployment behind maintenance access covering APIs and previous deployment URLs. Stop dispatch, Apps Script and imports. Wait for active requests to settle and users to sync. Record the release, schema version, target workbook ID, spreadsheet sharing, named ranges, timezone and per-tab counts in a private recovery log.
2. In the original Google Sheet name the current version. Make an owner-only restricted copy including all 14 tabs, verify access in its destination folder and verify counts and cell types. Keep an independent protected backup and the matching code revision. Store replacement keys and recovery material separately. Retain only the copies the owner approved. Keep archives outside the repo and avoid opening raw user text as formulas in a CSV tool.
3. Rehearse on a separate synthetic development workbook first. Save the baseline export and named version, make a reversible synthetic change, stop writers, then restore that version **in the original workbook** using [Google version history](https://support.google.com/docs/answer/190843). Measure recovery time and compare the post-restore export, excluding generatedAt. A copied workbook gets a different ID. Deterministic Profile, Settings, exceptions, schema and notification identifiers depend on the original ID. Do not point the app at a copy.
4. For an authorized real restore, first preserve the current damaged or newer state separately. Identify intervening writes and obtain approval for the recovery point. Restore the selected version in place, preserve workbook ID and title, and pair it with the matching code. If the original is gone, stop. A new ID needs an explicit offline migration to rebuild the dependent keys and validate references. Never paste portable JSON into worksheets or run the initializer to repair missing history.
5. While still isolated verify restricted sharing, service-account scope, exact headers, schema marker, profile timezone, class exceptions, session totals and export reconciliation. Run the production **preview only** on v5 and expect zero proposed changes. Review any restored subscriptions and delivery logs. A restore can revive revoked devices or repeat reminders. Keep dispatch stopped until stale subscriptions have been retired, owners reconfirm consent and delivery windows are reconciled.
6. Review pending local session IDs and conflicts before replaying them. Validate old key denial and the current owner's access. Reopen approved routes, then enable one daily schedule and only the intended optional trigger. Confirm the installed app loads the current worker. Document the recovery and review outdated copies with the owner.

## Transfer control

| Asset | Owner actions and checks |
| --- | --- |
| Repository and CI | Transfer or invite the new owner using the platform's supported ownership controls. Confirm access to branches, Actions, repository settings and the exact release revision. Review visibility, history, branch rules, deployment links, actions permissions, deploy keys and tokens. |
| Vercel and DNS | Transfer the project where eligible or recreate it in the owner's account after approval. Confirm Hobby eligibility, domain ownership, certificates, environment scopes, build settings, deployment protection and scheduler ownership. Remove stale aliases, previews and old accessible deployments. |
| Google Drive | Transfer the original workbook where account policies allow. Verify the owner can recover a named version. Keep the file Restricted and grant only the intended service account file-level edit access. A copy is not a drop-in ownership transfer. |
| Google Cloud | Give the owner control of the project and account recovery, check Sheets API and quotas, issue a new least-privilege service account credential, and share the workbook only as required. No end-user OAuth client is active. Review and remove any obsolete test clients or grants. |
| Optional Apps Script | The recipient creates a private project, copies the reviewed source, sets new Script Properties and installs one trigger under their own identity. Have the old creator delete their trigger. Rotate the server secret even when an old trigger cannot be removed. [Trigger ownership](https://developers.google.com/apps-script/guides/triggers/installable). |
| Device and secrets | Owner controls the password manager, recovery codes and second factors. Review devices and browser profiles separately. Enable push only on devices the recipient approves. |

## Rotate, verify, remove access

1. Keep writers paused during the transition. Set a new server write secret. Generate a fresh owner key with `npm run export:key`, install only the hash and confirm the prior key fails. Refresh the client after rotation. Retire any copied downloads and plaintext bootstrap files securely.
2. Use [Google service-account key guidance](https://cloud.google.com/iam/docs/best-practices-for-managing-service-account-keys). Test the replacement with the correct restricted workbook before disabling and deleting the old credential. Remove the old service account from file sharing when replacing it. Verify revocation.
3. Rotate both scheduler bearers independently. Replace the alert access key to invalidate management cookies. This alone does not stop existing subscriptions. Before changing storage or VAPID keys, disable old subscriptions under the prior keys and verify retirement. Re-enroll with the recipient's deliberate consent. For unreachable devices stop dispatch and reconcile rows under maintenance before enabling again.
4. Rebuild with new values. Review rollback deployments and old workers. Verify old credentials fail and the owner can administer infrastructure and export records. Remove developer IAM roles, file shares, repository collaborators, deploy keys, Vercel and DNS access, Apps Script editors, tokens, local secrets and unnecessary backups. Removing developer roles cannot block public planner access.
5. The owner signs off after confirming recovery access without developer help. If a secret leaks, suspend affected access and scheduling, rotate, assess affected records and versions, notify the owner and repeat denial tests before reopening.

## Maintenance

Monthly, review access grants, backup age, provider quotas, push failures, dependency advisories and the last successful CI run. Before upgrades review release notes and lockfile changes, test on synthetic fixtures and repeat the device checklist. Rehearse restore after schema changes. Keep worker cache versioning aligned with recovery files. Review retention and deletion with the owner, including exports, device queues, encrypted subscriptions and provider history. No monitoring or recurring reports are installed by this guide.
