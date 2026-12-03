# Thirteen

Invite only online card game of Thirteen (Tien Len) for exactly 4 human players, installable as a PWA.

## Status
Phase 2 of 6 complete: rules engine and authoritative game server.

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
pnpm --filter @thirteen/server dev
```

See [CLAUDE.md](CLAUDE.md) for architecture and conventions, and [PLAN.md](PLAN.md) for the plan.
