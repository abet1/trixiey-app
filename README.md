# Bloom

*A little space to grow.*

An iPhone-first academic planner for Trixiey (gom), a BS Psychology student. Bloom brings her timetable, assignments, focus sessions and a little garden together in an installable web app.

**Direct access.** Open the regular Bloom URL to go straight to Home. Anyone who can reach the site can read the profile, academic history and released letters, and change the planner. There is no sign-in, invitation or device restriction. Only put information here that you are comfortable sharing publicly.

## Run locally

Use Node.js 24 (see `.nvmrc`) and npm. From the repository root, verify that `npm prefix` prints this folder. On Windows use `npm.cmd` and `npx.cmd` if PowerShell blocks the script shims.

```sh
npm ci
npx playwright install chromium webkit
npm run dev
```

Follow [private setup](docs/GOOGLE_SETUP.md) for the development workbook, service account and server write secret. For a fresh workbook run npm run db:init -- development. For Phase 04 through 08 workbooks follow the [v5 migration](docs/DATABASE_SCHEMA.md) first. Open the configured APP_ORIGIN in your browser. Stop the server with Ctrl+C.

Edit `config/personalization.ts` for the server-only defaults. The shell uses the app name, tagline, nickname and timezone. The GitHub repository is public by owner choice, so the supplied recipient details are visible in source. Never add secrets, letters, schedules or account information. Imports use `@/*` for src and `@config/*` for config.

## 1.0.0 release candidate

**Release on hold.** See the [release report](docs/RELEASE_REPORT.md), [changelog](CHANGELOG.md), [deployment guide](docs/DEPLOYMENT_GUIDE.md), [physical iPhone tests](docs/IPHONE_ACCEPTANCE_TEST.md) and [owner handoff and recovery](docs/OWNER_HANDOFF.md).

The full Settings page offers Export planner data. Run `npm run export:key` locally as the owner. Keep the generated key private and configure only BLOOM_EXPORT_KEY_HASH. Each export requires re-entry and includes archived records and unreleased drafts. Keep a separate protected workbook backup.

## Optional device alerts

See [notification setup](docs/NOTIFICATIONS_SETUP.md) for `npm run push:keys`, Vercel Cron, optional Apps Script and real device testing. The planner opens directly. Only device alerts require a separate notification access key. Push stays off until explicitly enabled.

## Install on iPhone

See [installation, recovery and device checks](docs/IPHONE.md). Use the production build on HTTPS. Open Bloom in Safari, finish and sync any active session, then choose Share, Add to Home Screen, Open as Web App and Add. Launch the icon online. Settings includes guidance. Safari and the installed app keep separate local timers.

Development mode skips worker registration. To preview locally on loopback stop the dev server, run npm run build and npm run start, then visit the configured origin. The worker waits for existing windows to close before upgrading. Only a neutral countdown and public recovery files are available on a cold offline start.

## Letters and personalization

On a fresh workbook the profile comes from the server defaults. Open Settings from the gear, then choose Settings for the preferred display name, degree, nickname for greetings, greeting style, sunflower mascot and decorative motion. About Bloom shows the name and degree. The welcome tour on Home is optional. Skip or finish it once, then use Explore Bloom in Settings to revisit it.

**Released messages are readable by anyone with access to the site.** Use only shareable content. Replace the [sample messages](seeds/messages.example.json) with your own letters in a private copy before deployment. The example contains fictional placeholders. Never edit it with personal content. No messages are inserted automatically. See the [private import steps](docs/GOOGLE_SETUP.md#private-letters).

## Focus and recovery

Start Focus in the shared planner. Set 1–180 minutes per phase and 1–12 focus rounds per long break. Changes apply to future starts. A completed round waits for your next tap. A reset keeps active study time as a partial session. Only a full focus earns a flower.

An open planner can finish a timer offline. Reconnect and check Session history for sync status before clearing local data. Reopening the planner needs a connection. The offline page can display remaining time until the next online launch reconciles the timer. Timers are shared across tabs in the same browser profile. Independent devices and separate browser profiles have separate timers. Avoid starting overlapping sessions. Sound needs user interaction and may be silent when iOS suspends the app.

## Weekly classes

Open Calendar and choose Classes. Set up a semester and subject first, then use Add class to choose a weekday and time. The class repeats within the semester in Month, Week, Agenda and Home. Use the pencil under Weekly series to edit every occurrence. Tap a timetable or list entry to move or cancel just that date. The Class schedule shortcut opens the same records.

## My Little Garden

Open Garden or choose See my flowers on Home or Focus. Each full synced focus session plants a flower. Use the arrows to revisit older plots. Flowers stay through breaks and time away. Session history and pending sync details are in Focus.

## Verify and preview

```sh
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
npm run start
```

Playwright launches its own dev server on 127.0.0.1:3173. Leave that port free and stop other Next dev processes in this checkout first. On Linux use `npx playwright install --with-deps chromium webkit` if browser system libraries are missing. The last command serves the production build on port 3000. GitHub Actions runs the checks without app credentials.

For production browser tests, build first and run `$env:BLOOM_TEST_PRODUCTION='1'; npm.cmd run test:e2e -- --workers=2` in PowerShell. This environment flag only selects the Playwright server command. See [Progress](PROGRESS.md) for local results and remaining integration checks. No live Google credentials are required for automated checks.

## Foundation versions

Node 24.14.0, npm 11.1.0 for local scripts and npm 11.21.3 for lockfile resolution. The lockfile records the full dependency tree.

| Area | Selected packages |
| --- | --- |
| Runtime | Next.js 16.5.1, React and React DOM 19.3.1, server-only 0.0.1, Zod 4.6.7 |
| Web Push | web-push 4.0.0, @types/web-push 3.6.4 |
| Sheets access | google-auth-library 11.4.0 |
| Styling | Tailwind CSS and its PostCSS plugin 4.3.5, PostCSS 8.5.35, lucide-react 1.91.0, Fontsource Variable Nunito and Playfair Display 5.3.1 |
| Static checks | TypeScript 5.9.3, ESLint 10.17.0, @next/eslint-plugin-next 16.5.1, typescript-eslint 8.75.0 |
| Type packages | @types/node 24.19.5, @types/react 19.3.3, @types/react-dom 19.3.0 |
| Tests | Vitest 4.1.12, @playwright/test 1.66.0 |

## Reading guide

| Question | Document |
| --- | --- |
| Where did work stop? | [Progress and open decisions](PROGRESS.md) |
| How should contributors work? | [Repository instructions](AGENTS.md) |
| What will gom experience? | [Product flows and rules](docs/PROJECT_SPEC.md) |
| How will it fit together? | [Architecture and proposed tree](docs/ARCHITECTURE.md) |
| What will each sheet store? | [Schema and reconciliation](docs/DATABASE_SCHEMA.md) |
| How will it look and feel? | [Design system](docs/DESIGN_SYSTEM.md) |
| What can clients request? | [HTTP contracts](docs/API_CONTRACT.md) |
| When is each feature complete? | [Phases 00–12](docs/DEVELOPMENT_ROADMAP.md) |
| How will we verify it? | [Test plan](docs/TEST_PLAN.md) |
| Who can access data? | [Security and privacy](docs/SECURITY_AND_PRIVACY.md) |
| How will setup and handover work? | [Deployment guide](docs/DEPLOYMENT_GUIDE.md) |

Production deployment requires owner authorization and completion of the release checks.
