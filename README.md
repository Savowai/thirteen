# Thirteen

Invite only online card game of Thirteen (Tien Len) for exactly 4 human players, installable as a PWA.

## Status
Phase 5 of 6 complete: installable app, invite only accounts and device tests. Deploy is next.

## Layout
| Path | Contents |
| --- | --- |
| `apps/web` | Next.js client (phase 3) |
| `apps/server` | Cloudflare Worker and Durable Objects (phase 2) |
| `packages/rules` | Pure TypeScript rules engine |
| `packages/shared` | Shared types, constants, message schemas |
| `docs` | Build prompt and project history |

## Run
Needs Node 20 or later and pnpm 10.

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm e2e     # browser tests on iPhone and Android sizes (first: pnpm --filter @thirteen/web exec playwright install chromium webkit)
pnpm play    # server, web app and 3 test bots, no accounts; open the printed link
pnpm local   # server and web app with real accounts at http://localhost:3000
```

See [CLAUDE.md](CLAUDE.md) for architecture and conventions, and [PLAN.md](PLAN.md) for the plan.
