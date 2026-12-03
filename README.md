# Thirteen

Invite only online card game of Thirteen (Tien Len) for exactly 4 human players, installable as a PWA.

## Status
All 6 phases built. Live at https://thirteen-phi.vercel.app (invite only). Home screen guide: [docs/HOME_SCREEN.md](docs/HOME_SCREEN.md).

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
