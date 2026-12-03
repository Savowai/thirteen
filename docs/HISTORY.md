# Thirteen: project history

Backup log so nothing is lost when a chat compacts. Update as work happens. Newest log entries go at the bottom.

## Current status
* Phase 1 merged into main on 2026-12-02 (PR 1, CI passed). 63 tests pass
* Full spec: [BUILD_PROMPT.md](BUILD_PROMPT.md)
* Hosting research: [HOSTING.md](HOSTING.md)

## Next
1. Owner: confirm the hosting setup (recommended: Vercel + Cloudflare + Supabase, all free)
2. Phase 2 on branch `phase-2-server`: Durable Object game server and headless bot tests (runs locally, no accounts needed)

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
