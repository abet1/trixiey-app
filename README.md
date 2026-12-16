# Bloom

*A little space to grow.*

A private, iPhone-first academic planner for Trixiey (Gom), a BS Psychology student. Bloom will bring her timetable, assignments, focus sessions and a little garden together in a Safari-installable web app.

**Phase 04 - Private invitations and Sheets.** Open a one-time link on your own device and choose Open Bloom. The browser remembers access for 90 days. All private pages and the workspace API verify the device cookie. Sample data is confined to tests.

## Run locally

Use Node.js 24 (see `.nvmrc`) and npm. From the repository root, verify that `npm prefix` prints this folder. On Windows use `npm.cmd` and `npx.cmd` if PowerShell blocks the script shims.

```sh
npm ci
npx playwright install chromium webkit
npm run dev
```

Follow [private setup](docs/GOOGLE_SETUP.md) for the development workbook, service account and device secret. Run npm run db:init -- development and npm run invite. Open the link from the new ignored .private/invite-*.txt file while the local server is running. Keep the link private. Stop the server with Ctrl+C.

Edit `config/personalization.ts` for the server-only defaults. The shell uses the app name, tagline, nickname and timezone. The GitHub repository is public by owner choice, so the supplied recipient details are visible in source. Never add secrets, letters, schedules or account information. Imports use `@/*` for src and `@config/*` for config.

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
| What will Gom experience? | [Product flows and rules](docs/PROJECT_SPEC.md) |
| How will it fit together? | [Architecture and proposed tree](docs/ARCHITECTURE.md) |
| What will each sheet store? | [Schema and reconciliation](docs/DATABASE_SCHEMA.md) |
| How will it look and feel? | [Design system](docs/DESIGN_SYSTEM.md) |
| What can clients request? | [HTTP contracts](docs/API_CONTRACT.md) |
| When is each feature complete? | [Phases 00–12](docs/DEVELOPMENT_ROADMAP.md) |
| How will we verify it? | [Test plan](docs/TEST_PLAN.md) |
| Who can access data? | [Security and privacy](docs/SECURITY_AND_PRIVACY.md) |
| How will setup and handover work? | [Deployment guide](docs/DEPLOYMENT_GUIDE.md) |

Deployment and live Google verification are pending. Await a separate request before starting another phase.
