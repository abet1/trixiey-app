# Connect Bloom to Google

Use a trusted computer and keep sensitive values in private files or the hosting environment manager. Never put keys or a real workbook link in chat, commits, screenshots, issue reports or CI output. Do not use the public repository as a backup. No app administrator or shared password is required.

## 1. Isolate the two environments

| Setting | Local development | Production |
| --- | --- | --- |
| BLOOM_ENV | development | production |
| Spreadsheet title | Bloom_Database_Dev | Bloom_Database |
| APP_ORIGIN | http://localhost:3000 | Your exact HTTPS origin without a trailing slash |

Use separate Google Cloud projects, service accounts, private keys, workbooks and server write secrets. Each spreadsheet owner must trust whoever controls its editor account and hosting secrets. Never give a preview deployment production credentials. Leave previews disabled or configure an isolated development environment with an approved fixed origin. The app rejects inconsistent Vercel and Bloom stages. Do not set BLOOM_ENV to production in local development.

## 2. Create the workbook and service account

1. In [Google Sheets](https://sheets.google.com/) create a blank spreadsheet under the intended owner. Set the exact title above. Under Share set General access to Restricted. Avoid shared folders or shared drives that grant inherited permissions. Keep the default blank Sheet1 or remove it after initialization.
2. In the private URL, the text between `/spreadsheets/d/` and `/edit` is BLOOM_SPREADSHEET_ID. The numeric gid identifies one tab and is not the spreadsheet ID.
3. In [Google Cloud Console](https://console.cloud.google.com/) select or create the environment's project. Open APIs & Services → Library, select Google Sheets API and click Enable. No Drive API or billing integration is needed by this code.
4. Open IAM & Admin → Service Accounts → Create service account. Give it an environment-specific name. Skip project roles, user delegation and domain-wide delegation. Open the new account → Keys → Add key → Create new key → JSON. If organization policy blocks key creation, contact its administrator. Do not weaken the policy. Keep the downloaded file outside the repository in protected storage.
5. Copy only the JSON client_email and private_key into the corresponding private configuration fields. The key must include both PEM markers. For dotenv use a double-quoted string with escaped newlines as in the downloaded JSON. For hosted settings use the full multiline value without surrounding quote characters. Do not paste the entire JSON into either variable.
6. As spreadsheet owner, open Share on this workbook only. Add this environment's service account client_email as Editor. Do not share a folder or grant project Editor. Verify the other environment's service account is absent. The server requests only the [Sheets scope](https://developers.google.com/workspace/sheets/api/scopes). File access is bounded by sharing and the service account's other grants. See [service account guidance](https://developers.google.com/identity/protocols/oauth2/service-account).

## 3. Configure and initialize

Use Node 24 and run npm ci from the repository root after confirming npm prefix. Copy .env.example to .env.local only if it does not already exist. Set APP_ORIGIN and BLOOM_ENV as above, BLOOM_DATA_MODE=sheets, BLOOM_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY. BLOOM_DEVICE_SECRET is retained as the server key for workspace write proofs. It does not restrict readers or identify visitors. Generate it privately using a password manager with 64 random lowercase hex characters. Never use a NEXT_PUBLIC_ prefix. Keep .env.local and .private ignored.

For Phase 04 through 08 workbooks follow the [v5 migration](DATABASE_SCHEMA.md) before using the new app. The initializer is for new or compatible workbooks.

1. Stop app writers and background jobs. Take a private copy of any existing workbook. Check the target title, ID and grant. In a trusted checkout with the intended .env.local run `npm.cmd run db:init -- development`. The command argument must match BLOOM_ENV. For a production bootstrap use a separate trusted, isolated checkout with a temporary production .env.local, then preview with `npm.cmd run db:init -- production`. After explicit approval use `npm.cmd run db:init -- production --apply` only on a clean reviewed target. See [production checks](DEPLOYMENT_GUIDE.md). Remove that temporary file after use. Never run the production bootstrap from CI.
2. The initializer creates missing tabs, writes headers only on empty tabs, and fills missing Profile, Settings and SchemaMeta rows. It validates the 14 sheets against [the schema](DATABASE_SCHEMA.md). Repeat the same command and verify row counts do not grow. No academic examples are inserted. Leave existing unknown tabs alone.
3. If initialization reports MIGRATION_REQUIRED, INVALID_RECORD or a duplicate conflict, pause. Do not clear or rename populated columns. Compare the exact column order and field types, snapshot the workbook, document a migration including field mapping, data checks and rollback, and test on a copy. For the old Settings header, explicitly add the trailing sunday boolean with false for Monday or true for Sunday under an approved migration and update the schema digest only after validation. Never delete SchemaMeta to force a match.

## 4. Open Bloom

Run npm run dev and open the regular APP_ORIGIN. Home and deep links work immediately, even in a fresh browser. The app uses the server service account for Sheets. Keep Sheets sharing restricted. There is no invitation, sign-in or consent screen.

**Anyone who can reach the site can read the planner and released messages, and can change planner records.** A private spreadsheet does not make the app private. Keep sensitive information out of the workspace. To restrict access later, protect the entire origin including the API or take it offline. Rotating the write secret alone does not restrict access.

## Verification and recovery

Check Home and a direct route in a clean browser. With a development workbook, verify a synthetic task survives reload. Check APP_ORIGIN exactly matches the browser origin for saving. Preserve legacy named ranges during recovery. See [recovery](DATABASE_SCHEMA.md).

## Private letters

Messages are optional. A new planner starts with an empty mailbox. Only the trusted workbook owner needs the command line. There is no second account or web editor. Anyone with access to the underlying spreadsheet can read drafts, so keep sharing restricted. The planner withholds future messages from its workspace API.

1. Use a private checkout with Node 24, the correct `.env.local` and a v5 workbook. Verify `npm.cmd prefix`. In PowerShell, create a local file once. The copy step refuses to overwrite an existing file.

```powershell
New-Item -ItemType Directory -Force -Path .private | Out-Null
git check-ignore .private/messages.json
[System.IO.File]::Copy("$PWD/seeds/messages.example.json", "$PWD/.private/messages.json", $false)
```

2. Confirm Git ignores the destination. **Replace the placeholders in .private/messages.json with shareable messages and dates only.** Keep the tracked example fictional. Use synthetic entries only in development. Store the file and any backup privately. No credentials or real letters belong in chat, Git, screenshots or build logs.
3. Keep each key stable and unique within the workbook. Use 1–64 lowercase letters, digits or hyphens, starting with a letter or digit. Supply title (up to 160 characters or null), body (1–12,000 characters of plain text, with `\n` for a newline), enabled (true or false), kind and showOn. Use UTF-8 JSON.

| Kind | showOn | When it appears |
| --- | --- | --- |
| daily | null | One rotating note per local day, stable while the enabled pool stays the same |
| dated | YYYY-MM-DD | Replaces the daily note only on that local date, one enabled per date |
| letter | YYYY-MM-DD | From local midnight on that date onward |
| dedication | null | The permanent Made for You letter, one enabled |

4. Stop other writers and back up privately. Preview with `npm.cmd run messages:import -- development`. This validates the whole file and prints only the pending count. To write the reviewed entries run `npm.cmd run messages:import -- development --apply`. Repeat the preview and expect zero. Each key updates its existing message. Omitted keys are unchanged. Use the same key with enabled set to false to withdraw an entry. Writes are individually verified, so an interruption can leave a partial import. Preview again before resuming with the same keys.
5. For deployment use the isolated production checkout with its own private file and matching production credentials. Preview with `npm.cmd run messages:import -- production`, then apply with `npm.cmd run messages:import -- production --apply` only when ready. Reload Bloom after edits. Verify Home and Letters show the same note and About links to the permanent envelope. Dates use Profile.timezone, initially Asia/Manila.
