# Security and privacy

## Trust boundaries

Bloom serves only Gom. No administrator, impersonation, tracking, external analytics, advertising, session replay or undisclosed reporting. Hosting, Google identity, spreadsheet owners/editors, deployment operators and push infrastructure have distinct access. Tell the recipient who controls each before use. Restrict infrastructure access and remove unnecessary collaborators. A private UI cannot prevent a spreadsheet editor reading its contents.

## Identity and authorization

- Use Auth.js Google OIDC with openid, email and profile only. Use the provider's validated issuer, audience, expiry, state and nonce protections. Require an explicit true email_verified and exact configured email after trimming and lowercasing. Never strip plus tags, match a domain alone or infer identity from display name. Pin the validated Google sub in production as a second check. Missing identity configuration denies access.
- Obtain sub privately through an owner-supervised validated identity flow before production enablement. No automatic enrollment of the first visitor. Never print claims or expose a discovery endpoint. See [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect).
- Issue short-lived secure HttpOnly SameSite cookies via Auth.js. Keep only necessary verified claims server-readable. Recheck current allowlist and session expiry for every protected page, action, API and service entry. Reject unauthorized access before Sheets reads. Client navigation guards are cosmetic. Rotate session secret on transfer or compromise.
- Require trusted origin and CSRF validation for browser mutations. Do not trust arbitrary forwarded host headers. Restrict redirect destinations to same-origin paths. Use HTTPS, restrictive CSP tested with Next.js, frame denial, nosniff and no-referrer. Render personal content as text. Disable debug output and redact error details.
- Scheduler routes accept only their specific high-entropy server bearer over TLS. Compare securely, reject missing configuration and reject session cookies as authority. Bound execution and retries. Optional script requests require fresh timestamp within five minutes and unseen ID. Never pass secrets in URLs.
- Validate push targets against reviewed browser push provider origins, disallow redirects, local/private destinations and arbitrary ports. Validate subscription key lengths. Bound tests per subscription, initially one per minute. Never expose stored endpoint or keys in responses.

## Data lifecycle

Use a dedicated service account with Sheets scope only and access only to the relevant private spreadsheet. No Drive-wide permissions or user OAuth token storage. Keep server secrets in environment configuration and optional scheduler secret in restricted script properties. Only the VAPID public key may be published. Browser receives necessary authorized view data and its own browser-generated subscription. Never deliver raw sheets.

No private response in CDN, worker cache or persistent client query cache. Persist only minimal timer state as described in [architecture](ARCHITECTURE.md). Local device users may see remaining time. Hide private views on session expiry and revalidate on restored navigation. Warn before discarding unsynced work. Sign-out clears local private state across tabs, disables this device's subscription when online and ends session. If offline, offer local clearing and explain pending server revocation. Disable all push via settings independently.

Keep academic history and messages until owner-directed removal. Proposed retention is 30 days for sanitized notification logs. Retire invalid subscriptions on 404/410, erase their delivery material and dependent logs together. Retain only operational error code, request ID and coarse timing in application logs. Review provider retention separately. No request bodies, identifiers, messages, addresses, cookies, tokens, subscription URLs or real fixtures in Git, CI output or traces.

Export after recent authentication (within 10 minutes). Include schema version, generatedAt, timezone and canonical arrays for Profile through Settings in schema order, including archived records and private drafts. Exclude credentials, transport records, internal mutation keys and migration metadata. Warn about unsynced timer results and sensitive download. JSON export is portable user data. A protected workbook snapshot is required for complete rollback.

## Ownership, deletion and incidents

1. Obtain explicit authorization and a private backup. Pause writes, cron and optional triggers. Confirm which data may transfer. For unrelated recipients start with a clean database.
2. Transfer or recreate private GitHub, hosting, Google Cloud, OAuth and spreadsheet ownership under recipient control. Re-share only with the replacement service identity. Verify redirect URLs and independently verify the authorized Google identity. Replace the single allowlist entry without overlap.
3. Rotate OAuth, service, session, scheduler and VAPID credentials. Revoke old keys, grants, collaborators and subscriptions. Clear old device state. Verify old access denied, new access works, export reconciles and reminders require fresh consent. Resume scheduling only after validation.
4. For deletion offer export first, stop dispatch, revoke sessions and sharing, clear devices, remove records and owner-controlled backups, and explain provider retention limits. No silent deletion.
5. On suspected exposure disable affected access first, rotate compromised keys, review sanitized audit evidence, inform Gom, recover from a verified snapshot if necessary and rerun denial tests before reopening.
