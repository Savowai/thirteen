# Thirteen: project history

Backup log so nothing is lost when a chat compacts. Update as work happens. Newest log entries go at the bottom.

## Current status
* All 6 phases built and deployed. Web https://thirteen-phi.vercel.app, server https://thirteen-server.thirteen-server.workers.dev
* Full spec: [BUILD_PROMPT.md](BUILD_PROMPT.md). Hosting: [HOSTING.md](HOSTING.md). Guide: [HOME_SCREEN.md](HOME_SCREEN.md)

## Next
1. Owner creates the admin account with the one use owner invite (given in chat, never committed), then invites players
2. First real four player game on the live site; confirm wins appear in My Profile
3. Password reset email still needs a mail provider (for example a Gmail app password set as Supabase SMTP, the live site added to the redirect allow list, then NEXT_PUBLIC_EMAIL_RESET=true). Until then the host resets passwords

## Done
* Created `~/Desktop/thirteen`, PLAN.md, CLAUDE.md, this file
* Saved the full build prompt and merged it into PLAN.md
* pnpm monorepo, README, .gitignore, .env.example, CI workflow
* `packages/rules`: cards, combos, bomb order, validation, deal, turns, passing, instant wins, scoring, move generator
* `packages/shared`: table constants
* Created private repo https://github.com/Savowai/thirteen, opened PR https://github.com/Savowai/thirteen/pull/1 (not merged)

## Original brief (owner, 2026-12-02)
**Task:** project folder `thirteen`, build "Thirteen" (Tien Len), a 4 player online card game. Plan first, then build in phases. A full build prompt will follow.

**Repo:** private GitHub repo `thirteen` under Savowai via gh CLI. pnpm monorepo: `apps/web`, `apps/server`, `packages/rules`, `packages/shared`. README, CLAUDE.md. Branches and PRs, push every phase. No secrets committed. Invite `DarrowSayda` with write access, but show the username and permission and wait for a yes first.

**Stack (free tiers only):** Next.js, TypeScript, Tailwind on Vercel as an installable PWA (iPhone Safari, Android Chrome, desktop). Cloudflare Durable Objects (one per table) as authoritative server. Supabase for auth and wins.

**Accounts:** invite only. Admin page with unlimited single use links plus a group link with optional cap and expiry. Username and password login.

**Tables:** private only, exactly 4 humans, no CPUs. 6 character code and share link. 1 minute sort timer before each game with Ready (starts early if all 4 ready). 45 second turn timer. Always visible turn indicator. Table chat with usernames. If someone leaves mid game, the game ends with no points and the table waits for a new 4th.

**Deal:** server side crypto Fisher Yates, 13 each, clients only see their own hand, server validates every play.

**Design:** green felt, wood rail, gold buttons, round avatars at 4 seats, fanned hand at bottom, original art.

## Rule rulings
1. 3 of spades must be in the first play of every game, in any combo
2. Pass means out until the round resets
3. Bombs only on your turn
4. Instant win only on four 2s or a 3 through A run
5. Finishing on a 2 is allowed
6. Game stops at the first winner
7. Winner gets 1 point, others 0. Rematch and Reset Scores buttons
8. Bombs beat any play. Only a higher bomb beats a bomb
9. Bomb ladder, weakest to strongest: back to back triples (more triples beat fewer, same length higher wins), 3 pair runs, 4 pair runs, 5 pair runs and up (same count higher wins), four of a kind (only beaten by a higher four of a kind)

## Rulings added by the full spec (these supersede open questions)
10. A 2 is never part of a run or bomb sequence
11. Any pair run beats any triple run; longer beats shorter; same length by top card. Four of a kind beats all, only a higher one beats it
12. A bomb can top any play, can be led, only on your turn, never after passing that round
13. Turn timeout auto passes (45 s)
14. Disconnect: seat held 60 s with auto pass, then game voided and table back to waiting
15. 3 of spades holder leads every game, including rematches

16. Timeout while leading: lowest card played as a single (3 of spades only on the opening, since it is gone afterwards). Confirmed 2026-12-02
17. Owner ruling: a 3 through A run beats four 2s

## Engine defaults chosen where the spec is silent (owner may override)
* Between two full runs the higher ace wins

## Technical decisions (proposed, not yet confirmed by owner)
* Replaced synthetic email idea: the spec requires email for password reset, so store real email and look up username server side
* Server verifies the Supabase JWT on socket connect
* Durable Object alarms drive timers, state in SQLite storage (free tier)
* Clients receive only their own hand plus others' card counts
* Row level security on Supabase tables

## Setup log
### 2026-12-02
* `gh` logged in: `Savowai` (active) and `asebjunior`
* `Savowai/thirteen` not found, name appears free
* GitHub user `DarrowSayda` exists. Not invited
* Present: Node v26.0.0, git 2.50.1, Vercel CLI
* Not found: pnpm, wrangler, Supabase CLI
* Owner must sign in to Cloudflare and Supabase themselves
* Owner set autocompact to auto (near 400k) and asked for this history file
* Received full build prompt (7 parts), saved to docs/BUILD_PROMPT.md
* Installed pnpm 10.34.9 globally via npm
* Rules engine written and tested with vitest; typecheck clean
* Risks noted: Supabase default email only reaches team members; free projects pause when idle
* Owner approved the `DarrowSayda` invite; sent with write permission (pending their acceptance)
* Owner: do not ask them to pull or merge pull requests. Claude merges once checks pass
* Owner asked for the most feasible FREE way to run the demo for at least 4 users, and why Supabase and Cloudflare are needed
* Vercel checked: Hobby plan, team `asebjunior-7914s-projects`, no marketplace integrations installed, no thirteen project yet
* Wrote docs/HOSTING.md; recommended keeping the spec stack
* Owner: stop asking them to do tasks; say exactly when each account is needed and what is needed from them; until then keep working
* Owner asked about connectors: Supabase and Cloudflare Developer Platform connectors exist, neither connected yet. Cloudflare deploy needs a wrangler browser login
* Phase 2 built: shared message schemas, table state machine, Durable Object, worker, dev auth, bots, unit and WebSocket integration tests

## Phase 2 decisions (chosen where the spec is silent)
* Waiting room: the deal happens when 4 are seated and all tap Ready
* Rematch starts when all 4 tap it
* A disconnected player's turn is auto passed after 5 s (seat held 60 s)
* Host is the creator while seated, else the longest seated player. Removal only outside a game; removed players can rejoin with the code
* A seat's table score leaves with the player
* Plain hibernating WebSockets, not PartyServer
* Table codes use an alphabet without 0, O, 1, I, L
* Auth fails closed until phase 4; dev tokens only with AUTH_MODE=dev
* Phase 2 merged (PR 2)
* Phase 3 built: lobby stub, table screen, SVG cards and avatars, fan with drag arrange, timers, turn banner, chat and emotes, sounds, vibration, wake lock, rematch, reset, leave, share link, rules help, scoreboard
* Verified in the built in browser at iPhone size against 3 bots: full game, rematch, chat, drag arrange, reload restores hand, leave. No console errors
* Preview entries `thirteen-server` and `thirteen-web` added to ~/Desktop/.claude/launch.json
* Phase 3 merged (PR 3)
* Owner hit "address in use" running `pnpm play` a second time. Fixed: the script reuses a running server and web app, explains a stuck port, and stops cleanly if a child dies. next-env.d.ts is now gitignored

## Phase 4: accounts
* Free Supabase project `thirteen` (ref `brmibsjzpbhzzvmofdwf`, us-west-1, org Savowai, $0)
* Migration `supabase/migrations/0001_accounts.sql`: invites, profiles, blocks, reports, row level security; signup consumes an invite inside the database. 10 of 10 SQL checks passed in a rolled back transaction
* Edge function `supabase/functions/accounts`: signup, login by username (10 failures per 15 min), delete, admin remove and password reset. The service role key stays inside Supabase, so the owner never handles it
* Game server verifies the Supabase token and reads the profile; records results through the secret checked `record_game` function
* Web: log in, invite signup, profile, admin, block and report, privacy, support, password reset page
* Verified: typecheck, 63 rules and 20 server tests, web build, account pages against the live project, table with 3 bots in dev mode
* Not yet verified: signup and admin flows with a real account (needs the owner's account)
* Phase 4 merged (PR 4)

## Phase 5: phone app and device tests
* Manifest, original icons and iOS launch screens (`pnpm --filter @thirteen/web icons`), service worker with offline page, install hint, security headers, Escape closes dialogs
* Playwright: iPhone 14, iPhone SE and Pixel 7. Four players by link through a full game and rematch; personal and group invite signup against a stand in Supabase so no real accounts are made. 15 of 15 passed
* Polish: opening hint no longer covers side seats; edge cards no longer clipped
* Owner signed in to Cloudflare with `wrangler login` (2026-12-02)
* CI runs the browser tests on Android only: the four player game on Linux WebKit exceeded 3 minutes. All three device sizes pass locally

## Phase 6: deploy (2026-12-03)
* Cloudflare Worker deployed; wrangler registered the workers.dev subdomain `thirteen-server`
* Vercel project `thirteen` with root `apps/web`; NEXT_PUBLIC_GAME_SERVER_URL set for production
* STATS_SECRET generated and set with wrangler; only its hash is stored in `server_secrets`
* Daily Vercel cron hits /api/keepalive so Supabase does not pause
* Live checks: pages, manifest, service worker and keep alive 200; server health 200, missing or dev token 401, foreign origin 403
* Signed out players now get Log in and Create account tabs everywhere; creating still needs an invite (paste the link)
