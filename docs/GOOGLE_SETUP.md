# Connect Bloom to Google

Use a trusted computer and keep sensitive values in private files or the hosting environment manager. Never put keys, invitation links, a real workbook link or a session cookie in chat, commits, screenshots, issue reports or CI output. Do not use the public repository as a backup. No app administrator or shared password is required.

## 1. Isolate the two environments

| Setting | Local development | Production |
| --- | --- | --- |
| BLOOM_ENV | development | production |
| Spreadsheet title | Bloom_Database_Dev | Bloom_Database |
| APP_ORIGIN | http://localhost:3000 | Your exact HTTPS origin without a trailing slash |

Use separate Google Cloud projects, service accounts, private keys, workbooks and device secrets. Each spreadsheet owner must trust whoever controls its editor account and hosting secrets. Never give a preview deployment production credentials. Leave previews disabled or configure an isolated development environment with an approved fixed origin. The app rejects inconsistent Vercel and Bloom stages. Do not set BLOOM_ENV to production in local development.

## 2. Create the workbook and service account

1. In [Google Sheets](https://sheets.google.com/) create a blank spreadsheet under the intended owner. Set the exact title above. Under Share set General access to Restricted. Avoid shared folders or shared drives that grant inherited permissions. Keep the default blank Sheet1 or remove it after initialization.
2. In the private URL, the text between `/spreadsheets/d/` and `/edit` is BLOOM_SPREADSHEET_ID. The numeric gid identifies one tab and is not the spreadsheet ID.
3. In [Google Cloud Console](https://console.cloud.google.com/) select or create the environment's project. Open APIs & Services → Library, select Google Sheets API and click Enable. No Drive API or billing integration is needed by this code.
4. Open IAM & Admin → Service Accounts → Create service account. Give it an environment-specific name. Skip project roles, user delegation and domain-wide delegation. Open the new account → Keys → Add key → Create new key → JSON. If organization policy blocks key creation, contact its administrator. Do not weaken the policy. Keep the downloaded file outside the repository in protected storage.
5. Copy only the JSON client_email and private_key into the corresponding private configuration fields. The key must include both PEM markers. For dotenv use a double-quoted string with escaped newlines as in the downloaded JSON. For hosted settings use the full multiline value without surrounding quote characters. Do not paste the entire JSON into either variable.
6. As spreadsheet owner, open Share on this workbook only. Add this environment's service account client_email as Editor. Do not share a folder or grant project Editor. Verify the other environment's service account is absent. The server requests only the [Sheets scope](https://developers.google.com/workspace/sheets/api/scopes). File access is bounded by sharing and the service account's other grants. See [service account guidance](https://developers.google.com/identity/protocols/oauth2/service-account).

## 3. Configure and initialize

Use Node 24 and run npm ci from the repository root after confirming npm prefix. Copy .env.example to .env.local only if it does not already exist. Set APP_ORIGIN and BLOOM_ENV as above, BLOOM_DATA_MODE=sheets, BLOOM_SPREADSHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY. Generate BLOOM_DEVICE_SECRET privately using a password manager with 64 random lowercase hex characters. Never use a NEXT_PUBLIC_ prefix. Keep .env.local and .private ignored.

1. Stop app writers and background jobs. Take a private copy of any existing workbook. Check the target title, ID and grant. In a trusted checkout with the intended .env.local run `npm.cmd run db:init -- development`. The command argument must match BLOOM_ENV. For a production bootstrap use a separate trusted, isolated checkout with a temporary production .env.local, then run `npm.cmd run db:init -- production`. Remove that temporary file after use. Never run the production bootstrap from CI.
2. The initializer creates missing tabs, writes headers only on empty tabs, and fills missing Profile, Settings and SchemaMeta rows. It validates the 14 sheets against [the schema](DATABASE_SCHEMA.md). Repeat the same command and verify row counts do not grow. No academic examples are inserted. Leave existing unknown tabs alone.
3. If initialization reports MIGRATION_REQUIRED, INVALID_RECORD or a duplicate conflict, pause. Do not clear or rename populated columns. Compare the exact column order and field types, snapshot the workbook, document a migration including field mapping, data checks and rollback, and test on a copy. For the old Settings header, explicitly add the trailing sunday boolean with false for Monday or true for Sunday under an approved migration and update the schema digest only after validation. Never delete SchemaMeta to force a match.

## 4. Remember a browser

1. Start development with npm run dev. In another terminal run npm run invite. Open the new .private/invite-*.txt file privately. This command uses the origin, stage and secret in .env.local. A localhost link only works on this computer.
2. Open the entire link including its fragment. Select Open Bloom once. The fragment is removed from the address bar and the token is submitted only on confirmation. The first person to redeem the link receives access. It expires unused after 24 hours. Delete the file after use and keep the link out of chat, logs and screenshots.
3. Visit / directly in that browser for 90 days. Settings > Forget this browser clears local access. A new browser, cleared cookies or expiry requires a fresh link. Rotate the signing secret and restart or redeploy to invalidate all cookies and outstanding invitations.
4. For a phone, first deploy on HTTPS with private production variables. Generate the invitation from a trusted isolated checkout with the same production APP_ORIGIN, BLOOM_ENV and BLOOM_DEVICE_SECRET. The invite command needs no spreadsheet key. Share the link privately with the intended recipient only.

## Verification and recovery

Check that a private window redirects to /login and GET /api/v1/workspace returns 401. In development, verify a fresh link opens the planner, reusing it elsewhere fails, a synthetic task survives reload and Forget this browser restores denial. A used link leaves a random named range on SchemaMeta!A1. Preserve these markers. If redemption stalls, check workbook access and issue a fresh link. For an uncertain save reload before retrying. See [recovery](DATABASE_SCHEMA.md).
