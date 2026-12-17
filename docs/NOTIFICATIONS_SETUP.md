# Bloom notifications

Push starts off. Opening Bloom or unlocking alerts never requests OS permission. The planner remains open to everyone with its URL. **Anyone with the URL can change academic content that influences reminders.** Use fictional data for testing. A separate notification key authenticates the recipient for device settings and test sends. It gives no extra planner privileges. In-app reminders work without push.

## Set up the server

1. Finish [Sheets setup](GOOGLE_SETUP.md) for the target environment. Use separate development and production workbooks, origins and secrets. Confirm the v5 headers are intact, including the reserved PushSubscriptions and NotificationLog tabs. Stop for a manual migration review if either contains old plaintext subscriptions or incompatible data.
2. From the repository root on Node 24, verify `npm prefix`, run `npm ci` and then `npm run push:keys`. The script creates an exclusive, ignored `.private/push-<timestamp>.env` file and prints only its path. Restrict access to that directory. Transfer the values through a password manager. Keep keys out of Git, screenshots, tickets and chat.
3. Replace the placeholder contact with a working operator email prefixed by `mailto:`. The contact may be visible to push providers. Copy the values below into ignored `.env.local` for development or Vercel project environment variables scoped to Production. Keep the existing `BLOOM_DEVICE_SECRET` distinct. Set `APP_ORIGIN` to the exact browser origin without a path or trailing slash. Use HTTPS outside loopback.
4. Rebuild and restart. To exercise the production service worker locally use `npm run build` followed by `npm run start` at the configured localhost origin with the development workbook. On Vercel redeploy after configuring variables. Use a separate HTTPS setup for a physical iPhone. Never route previews to production Sheets.

| Variable | Use |
| --- | --- |
| NEXT_PUBLIC_VAPID_PUBLIC_KEY | Public application server key for browser subscription. |
| VAPID_PRIVATE_KEY | Matching server-only signing key. Keep the pair stable across deployments. |
| VAPID_SUBJECT | Operator contact, for example `mailto:operator@example.org`. |
| PUSH_ACCESS_KEY | Share **only this key** privately with the intended recipient to unlock alerts. |
| PUSH_STORAGE_KEY | Encrypts device records and signs device sessions. Back it up securely. |
| CRON_SECRET | Dedicated Vercel bearer for the daily job. |
| SCRIPT_DISPATCH_SECRET | Optional independent bearer. Omit from the server unless using Apps Script. |

The last four keys must each be distinct 64-character lowercase hexadecimal values. No provider keys, scheduler credentials or Sheets credentials belong in the browser. Bloom uses the existing service worker and a Node server route as described in the [Next.js PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps).

## Test an iPhone

1. Use an iPhone on iOS 16.4 or later. Open Bloom in Safari, use Share → Add to Home Screen, enable Open as Web App if offered, then launch the Home Screen icon. See [Apple Web Push](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers) and [WebKit Home Screen requirements](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). An ordinary iPhone browser tab displays installation help. The standalone app may have separate storage.
2. Open Notifications. Confirm no permission dialog. Enter the notification access key on this device and tap **Unlock alerts**. A signed HttpOnly, SameSite Strict cookie lasts 90 days from unlock or save. Unlock again after expiry. Losing the cookie does not cancel a push subscription.
3. Select reminder types and quiet hours. Leave lock-screen details off. Tap **Enable notifications** and grant permission. If denied, check iOS Settings → Notifications → Bloom, then reopen the app. A blocked browser keeps in-app reminders available.
4. Outside quiet hours tap **Send test notification** once. Lock the phone, check for generic text, then tap the notification to open Bloom. Repeat on a second device. Disable one and verify the other still works. Disable before clearing browser data or changing devices. Browser permission can also be revoked in device settings.
5. Verify quiet suppression, iOS Focus, permission denial, screen lock, notifications after closing the app and navigating from a notification on real hardware. Browser emulation cannot confirm these behaviors. OS policy, network conditions and suspension affect delivery. There is no continuous background timer or guaranteed Pomodoro alarm.

## Daily summaries on Vercel

The sole job in `vercel.json` calls `GET /api/v1/internal/dispatch` at `0 0 * * *` UTC. This is nominally 08:00 in Asia/Manila. [Vercel Hobby](https://vercel.com/docs/cron-jobs/usage-and-pricing) allows daily frequency with hour-level timing. Expect 08:00–08:59 Manila. The server accepts only the scheduled UTC hour and records the UTC day. Changing the schedule requires updating that guard. The profile timezone affects reminder selection, while the cron expression stays in UTC.

Verify the production job and invocation history in Vercel. Vercel supplies `Authorization: Bearer <CRON_SECRET>` automatically. Use the final deployment route without a redirect. [Cron management](https://vercel.com/docs/cron-jobs/manage-cron-jobs) describes authorization, overlapping invocations and the absence of automatic retries. A missed or quiet daily run is skipped. **Apps Script is optional.**

- One digest per enabled device per local date combines the selected categories. The daily switch includes remaining classes. Examination and assignment switches include upcoming timed exams and open deadlines within 24 local hours and today's date-only items. Encouragement adds a brief supportive message. No selected content means no send.
- Generic alerts hide names, counts and titles. Detailed digests include counts. Detailed advance reminders can include titles, subject names and times, visible to anyone near the lock screen.
- Quiet hours use the profile timezone, Asia/Manila by default. The default interval includes 22:00 and ends just before 07:00. Tests also respect saved quiet hours. Change settings with **Save reminders**. Delivery TTL is limited to the quiet boundary for scheduled reminders, up to one hour for summaries or 15 minutes for advance reminders. A push already accepted may arrive late.

## Optional advance reminders

1. Create a private standalone project at [Apps Script](https://script.google.com/). Copy [notifications.gs](../scripts/notifications.gs) into the editor. Never grant project editor access to anyone who should not see the scheduler credential.
2. In Project Settings → [Script Properties](https://developers.google.com/apps-script/guides/properties) add `BLOOM_ORIGIN` with the canonical HTTPS origin, no slash, and `SCRIPT_DISPATCH_SECRET` matching the optional server variable. Do not add other secrets. Redeploy the server with that variable.
3. Run `installBloomTrigger` once, approve the requested trigger and external request access and confirm one clock trigger under Triggers. It replaces this user's prior matching triggers. No web app deployment or spreadsheet access is required. Check Executions for failures. Running `dispatchBloom` manually can deliver a real reminder and consume the current slot.
4. The [time-driven trigger](https://developers.google.com/apps-script/reference/script/clock-trigger-builder) runs approximately every 15 minutes. The separate POST checks its own bearer, an epoch-millisecond timestamp within five minutes and a matching 15-minute slot. The server records the highest processed slot. To stop advance alerts remove the trigger, remove the server's optional secret and redeploy.

Timed exams and assignments are eligible with more than 30 and at most 60 minutes left. Opted-in classes use the next 30 minutes including reschedules and excluding cancellations. Each tick picks at most one nearest unsent item per device. Late arrivals outside the window, past events, completed tasks and missed days do not build a backlog. Daily and advance reminders have distinct purposes and IDs.

## Limits, retention and troubleshooting

- A 15-minute trigger normally makes about 96 requests per day. [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) currently list 20,000 consumer or 100,000 Workspace URL Fetch calls per day and trigger runtime of 90 minutes or six hours respectively. [Sheets limits](https://developers.google.com/workspace/sheets/api/limits) include 60 reads and 60 writes per user per project per minute, 300 of each per project per minute. Check current limits before enabling. Each tick reads a batch plus log and device checks around writes. This design targets a few personal devices.
- A deterministic per-device log key covers category and local day, occurrence and time, or test UUID. Bloom writes and checks a pending row before sending. Accepted means the provider accepted the request. A timeout or failed final write may leave a failed or pending record. Replays skip existing records, including ambiguous ones. This conservative policy can miss a message. Sheets cannot enforce atomic uniqueness across concurrent functions. Simultaneous writers can still conflict or duplicate delivery. No exactly-once guarantee.
- Logs contain status, timing, operational codes and identifiers, never payload text or endpoints. The daily job clears delivery logs older than 30 days and those for retired devices. Two rolling scheduler records remain. Disabled, expired and HTTP 404/410 devices lose their encrypted delivery data. Provider retention and workbook version history are separate.
- For missing setup check distinct secrets, matching VAPID pair, contact, correct origin and deployment environment. A 401 indicates missing or wrong credentials, 403 an unexpected browser origin, 409 quiet time and 429 a test within one minute. Check the latest worker is active by closing all Bloom windows and reopening online. For invalid subscriptions disable and enable again. Only reviewed HTTPS push providers are accepted. Check the provider hostname without logging subscription URLs.
- Rotate a leaked access key and redeploy to invalidate management cookies. Existing deliveries continue until disabled. For suspected abuse pause both schedulers and review the private workbook. Before replacing VAPID or storage keys disable affected subscriptions, preserve a protected backup and plan re-enrollment. Losing the storage key makes existing records unreadable. Keep logs, traces, and real notifications private.
