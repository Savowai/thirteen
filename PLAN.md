# Thirteen: plan

Spec: [docs/BUILD_PROMPT.md](docs/BUILD_PROMPT.md). Where this plan and the spec differ, the spec wins.

## Phases (one branch and PR each)
| # | Scope | Status |
| --- | --- | --- |
| 1 | Repo setup, CLAUDE.md, rules engine with tests | Done |
| 2 | Durable Object game server; headless bots play full games over WebSockets (disconnect, reconnect, Ready logic, timeouts) | Done |
| 3 | Web table UI against the local server; local dev script with 3 bots | Done |
| 4 | Accounts, invite codes, admin page, lobby, share links, rematch and reset | Next: needs the Supabase account |
| 5 | PWA install, mobile polish, cross device testing (Playwright, iPhone and Android viewports) | |
| 6 | Deploy to Vercel, Cloudflare, Supabase; live link and home screen guide | |

## Server (phase 2)
* PartyServer or plain WebSockets, one Durable Object per table, SQLite storage, alarms for all timers
* States: waiting, sorting (60 s, early start when all Ready), playing, finished
* 45 s turn timer, auto pass on timeout
* Disconnect: seat held 60 s with auto pass, full state restore. After 60 s or Leave: game voided, table back to waiting
* Host removes players before start; Rematch; host only Reset Scores; empty tables close after 30 minutes
* Chat (length limit, profanity filter, mute, 6 emotes), block lists
* Verifies Supabase JWT on connect (stubbed until phase 4)

## Web (phases 3 to 5)
* Portrait first, four seats, timer ring, turn banner with toggle, fanned SVG cards, chat panel, scoreboard, rules help, sounds, vibration, wake lock, reduced motion, safe areas
* Privacy and support pages, report and block

## Accounts (phase 4)
* Supabase Auth with real email (needed for password reset) and a username; server side username to email lookup for login
* Personal single use links, one group link with optional cap and expiry, admin page, account deletion, avatars, lifetime wins and games played

## Rule gaps
| Gap | Resolution |
| --- | --- |
| 2 inside runs or bomb sequences | Settled by spec: never |
| Bombing after passing | Settled by spec: never |
| Disconnect grace | Settled by spec: 60 s, then game voided |
| Turn timeout | Settled by spec: auto pass |
| Timeout while leading (cannot pass), including the opening | Owner confirmed: play the lowest card as a single (the 3 of spades only on the opening) |
| Two instant wins in one deal | Owner ruling: a 3 through A run beats four 2s. Between full runs the higher ace wins (engine default) |

## Free tier risks to settle
See [docs/HOSTING.md](docs/HOSTING.md).

* Supabase built in email only reaches project team members. Password reset needs a free custom SMTP provider (phase 4)
* Free Supabase projects pause after about a week without activity
