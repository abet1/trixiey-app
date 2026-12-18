# Security and privacy

## Trust boundaries

Bloom is intended for gom, but access is open to every visitor. No administrator, impersonation, tracking, external analytics, advertising, session replay or undisclosed reporting. Hosting, spreadsheet owners/editors, deployment operators and push infrastructure have distinct access. Tell the recipient who controls each before use. Restrict infrastructure access and remove unnecessary collaborators. A private UI cannot prevent a spreadsheet editor reading its contents.

## Direct access

The owner chose immediate public read and edit access. There is no authentication layer on planner pages or the workspace API. Anyone who discovers the URL can read profile details, plans, history and released letters, change settings, and edit or archive records. Keep sensitive data out. The server still filters unreleased letters and omits credentials. Old invitation links and cookies no longer grant any special access. Access can be restricted only with a separate control that covers pages and the API, or by taking the service offline.

- Every reader receives a workspace write proof. It binds requests to a workbook and environment and does not identify visitors.
- Require trusted origin and CSRF validation for browser mutations. Do not trust arbitrary forwarded host headers. Restrict redirect destinations to same-origin paths. Use HTTPS, restrictive CSP tested with Next.js, frame denial, nosniff and no-referrer. Render personal content as text. Disable debug output and redact error details.
- Device notifications require a separate high-entropy unlock key. A signed 90-day HttpOnly SameSite Strict cookie scopes management and test sends to the current browser subscription. Require exact configured Origin. Store endpoint, browser keys and choices in an AES-256-GCM envelope bound to the device row. Keep detailed content off by default because anyone can change planner entries. [Setup and rotation](NOTIFICATIONS_SETUP.md).
- Scheduler routes accept only their specific high-entropy server bearer over TLS. Compare securely, reject missing configuration and reject session cookies as authority. Bound execution and retries. Optional script requests require fresh timestamp within five minutes and unseen ID. Never pass secrets in URLs.
- Validate push targets against reviewed browser push provider origins, disallow redirects, local/private destinations and arbitrary ports. Validate subscription key lengths. Bound tests per subscription, initially one per minute. Never expose stored endpoint or keys in responses.

## Data lifecycle

Use a dedicated service account with Sheets scope only and access only to the relevant private spreadsheet. No Drive-wide permissions or user OAuth token storage. Keep server secrets in environment configuration and optional scheduler secret in restricted script properties. Only the VAPID public key may be published. Browser receives necessary authorized view data and its own browser-generated subscription. Never deliver raw sheets.

No private response in CDN, worker cache or persistent client query cache. Persist only minimal timer state as described in [architecture](ARCHITECTURE.md). Local device users may see remaining time. Settings asks for confirmation before clearing local timer records across tabs. This discards active and unsynced sessions. Saved records stay available.

Keep academic history and messages until owner-directed removal. Daily dispatch clears sanitized delivery logs after 30 days and logs for retired subscriptions. Two scheduler watermarks persist. Retirement on disable, expiry or 404/410 erases subscription material immediately and retains a disabled row. Retain only operational error code, request ID and coarse timing in application logs. Review provider retention separately. No request bodies, identifiers, messages, addresses, cookies, tokens, subscription URLs or real fixtures in Git, CI output or traces.

[Owner export](OWNER_HANDOFF.md) requires a fresh, independent 256-bit bearer for every download over HTTPS. Only its SHA-256 hash is configured server-side. Never expose it through the open workspace. Include schema version, generatedAt, timezone and canonical arrays for Profile through Settings in schema order, including archived records and private drafts. Exclude credentials, transport records, internal mutation keys and migration metadata. Warn about unsynced timer results and sensitive download. JSON export is portable user data. A protected workbook snapshot is required for complete rollback.

## Ownership, deletion and incidents

1. Obtain explicit authorization and a private backup. Pause writes, cron and optional triggers. Confirm which data may transfer. For unrelated recipients start with a clean database.
2. Transfer repository, hosting, Cloud and workbook ownership with the owner. Re-share only with the replacement service account. Verify the rotated owner key, device alert enrollment and intended public planner access.
3. Rotate service, session, scheduler and VAPID credentials. Revoke old keys, grants, collaborators and subscriptions. Clear old device state. Verify old access denied, new access works, export reconciles and reminders require fresh consent. Resume scheduling only after validation.
4. For deletion offer export first, stop dispatch, revoke sessions and sharing, clear devices, remove records and owner-controlled backups, and explain provider retention limits. No silent deletion.
5. On suspected exposure disable affected access first, rotate compromised keys, review sanitized audit evidence, inform gom, recover from a verified snapshot if necessary and rerun denial tests before reopening.

## Phase 10 offline boundary

Only the fixed recovery HTML, script, stylesheet and four icons go into Bloom Cache Storage. Fetch them without credentials, require a successful public-marked response of the expected type, refuse redirects and never add navigation responses. Keep the worker itself uncached. Login, OAuth and API requests bypass the worker. An offline device user can see remaining seconds or pending sync status. The fallback reads no assignment, profile, history, letter, cookie or workspace identifier. Reconnect to load the shared planner. Keep timer and queue data in IndexedDB during upgrades. Check each installed context separately before clearing local timer data. See [iPhone setup](IPHONE.md).
