# Working on Bloom

Build only the phase explicitly requested. Stop at its boundary. Phase 00 is documentation only. Treat the brief and [product spec](docs/PROJECT_SPEC.md) as scope and the [roadmap](docs/DEVELOPMENT_ROADMAP.md) as sequence.

## Before editing

1. Inspect the working tree, branch, local instructions and existing changes. Preserve unrelated work.
2. Read this file, README, PROGRESS and the docs index. Review affected contracts, phase dependencies, test cases and blockers. Check the actual implementation against them.
3. Identify required tools and verify stable compatibility against official documentation. Keep dependencies minimal. Resolve uncertainties that affect safety or scope with the owner before making those choices.
4. Before running npm scripts, confirm a local package.json exists and npm prefix matches this checkout. Never run gates against an ancestor package.

## Implementation rules

- Use strict TypeScript, App Router and small feature modules. Keep time and recurrence rules pure and testable with an injected clock. Default to Asia/Manila.
- Follow the design system. Check touch, accessibility, reduced motion and standalone iPhone behavior.
- Authorize every private page, operation and data access on the server. Fail closed. Keep Sheets behind server repositories. Validate with Zod, write RAW and design retries before adding mutations.
- Never add tracking, a second user, production test switches or fallback stores. Use synthetic fixtures in tests only. Keep real identities, messages, academic records, keys, browser state and exports out of Git, logs and screenshots.
- Keep development isolated from production. Do not assume access to external accounts or publish without authorization.

## At the phase boundary

Run the [test gates](docs/TEST_PLAN.md), including lint, typecheck, relevant tests and production build. Inspect the diff and untracked files for private material. Update affected documents and PROGRESS with commands, actual outcomes, manual setup, decisions, skipped checks, risks and open questions. Distinguish blocked, failed and unrun checks. Summarize the result and stop. Never start the next phase automatically.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
