# Thirteen (Tien Len): instructions for Claude

4 player online card game. Private repo `Savowai/thirteen`.

## After any compaction or new session
Reread this file and [docs/HISTORY.md](docs/HISTORY.md) before doing anything else. The full spec is [docs/BUILD_PROMPT.md](docs/BUILD_PROMPT.md) and the plan is [PLAN.md](PLAN.md).

## Keep the history current
Update docs/HISTORY.md as you go: every decision, rule ruling, setup step, what is done and what is next. Do it in the same branch as the related work.

## Architecture
* `packages/rules`: pure TypeScript, no I/O. The single source of truth for legality. Server decides; client uses it only to grey out illegal plays and explain why.
* `packages/shared`: types, constants and message schemas used by web and server.
* `apps/server`: Cloudflare Worker, one Durable Object per table, authoritative (shuffle, deal, validation, timers, turns). Clients only receive their own hand plus public info.
* `apps/web`: Next.js App Router, Tailwind, Framer Motion, PWA.
* Supabase: auth, profiles, invites, stats.

## Rules engine notes
A card is an integer 0..51 = rank * 4 + suit, so numeric order is game order (0 = 3 of spades, 51 = 2 of hearts). Seats 0..3 are clockwise. Main entry points: `newGame`, `applyAction`, `validatePlay`, `timeoutAction`, `legalPlays`.

## Server notes
* `src/table.ts` is the whole table state machine, with no I/O and an injected clock. `src/table-object.ts` is a thin Durable Object shell (hibernating WebSockets, one alarm, state in SQLite backed storage).
* Protocol: `packages/shared/src/protocol.ts`. `POST /tables` creates a table; `GET /tables/:code/ws` upgrades; the first message must be `join` with a token.
* Auth: `src/auth.ts` fails closed. `AUTH_MODE=dev` (local and tests only, never in deploy config) accepts `dev:<id>:<name>:<avatar>`. Otherwise the token is checked with Supabase and the profile read with it.
* Bots in `apps/server/bots` are for tests and local development only. The real game has no CPU players.

## Run locally
`pnpm install`, `pnpm test`, `pnpm typecheck`.
`pnpm play` starts the server (8787), web app (3000) and 3 bots, and prints a table link.

## Web notes
* `lib/useTable.ts` owns the socket and reconnects. `components/TableScreen.tsx` is the table.
* `lib/account.ts` holds sign in state and tokens. `lib/identity.ts` is the dev only name picker (`NEXT_PUBLIC_AUTH_MODE=dev`).
* Database changes go in `supabase/migrations`; account actions needing the service role live in `supabase/functions/accounts`.
* Tailwind 4: custom button classes are declared with `@utility` in `app/globals.css`.
* All art is original inline SVG; sounds are synthesised.

## Deploy
Live. Web: `vercel deploy --prod` from the repo root (project `thirteen`, root `apps/web`, https://thirteen-phi.vercel.app). Server: `pnpm --filter @thirteen/server run deploy` (https://thirteen-server.thirteen-server.workers.dev). Database: Supabase `brmibsjzpbhzzvmofdwf`.

## Coding conventions
* TypeScript strict. No `any`.
* Relative imports in packages use `.ts` extensions.
* Every rule change needs a test in `packages/rules/test`.
* Validate every client message on the server. Never send another player's cards.

## Working rules
1. Build in phases. One branch and PR per phase into main. Push after every phase. Merge the PR yourself once checks pass; do not ask the owner to pull or merge.
2. Never commit secrets.
3. `DarrowSayda` was invited with write access after owner approval. Ask before any other invite or access change.
4. Free tiers only. Never create paid accounts or buy anything. If something does not fit a free tier, say so and propose the closest free option.
5. After each phase: push, summarize what works, say how to test, list what the owner must do.
6. Original art only.
7. Owner style: no dashes of any kind in prose written for the owner. Finished work first, no preamble.
