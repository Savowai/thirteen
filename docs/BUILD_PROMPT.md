# Thirteen: Claude Code build prompt (final, approved by Adam Dec 3 2026)

You are building "Thirteen", an online multiplayer card game. Exactly 4 human players play the card game Thirteen (Tien Len) in real time at private tables. Read this whole brief, plan, then build in the phases at the end. Only ask me when something truly blocks you.

## Goal for this version: free, invite only web demo
- An installable web app (PWA). Invited friends open a link, tap Add to Home Screen, and it opens full screen like a native app.
- It must work for every invited user: iPhone Safari (iOS 16.4 and later), Android Chrome, and desktop Chrome, Safari and Edge. Test all of them.
- Invite only: nobody can sign up without an invite. No App Store, no Apple fees.
- Private tables only. No public matchmaking. No CPU players.
- Everything runs on free tiers. Do not create paid accounts or buy anything. A native iOS app with Game Center comes later and is out of scope now; keep the rules engine and server reusable for it.

## Repo and collaboration (do this first)
- Create a new PRIVATE GitHub repo named `thirteen` under the Savowai GitHub account (github.com/Savowai). Use the gh CLI on this Mac.
- Monorepo with pnpm workspaces: `/apps/web` (client), `/apps/server` (game server), `/packages/rules` (rules engine), `/packages/shared` (types and message schemas), `/docs`.
- Add a README, a .gitignore, and a CLAUDE.md that explains the architecture, how to run everything locally, how to deploy, and the coding conventions, so any Claude session (mine or my collaborator's) can pick up the work.
- Work on branches with pull requests into main. Push after every phase.
- Invite my collaborator with write access: GitHub username DarrowSayda. Before you send that invite, show me the exact username and permission level and wait for my yes.
- Never commit secrets. Use gitignored .env files and an `.env.example`.

## Stack (free tiers)
- Client: Next.js (App Router), TypeScript, Tailwind, Framer Motion for card animation. Deployed on Vercel. PWA manifest, icons, splash screens, service worker for the app shell.
- Game server: Cloudflare Workers with Durable Objects (one Durable Object per table) using PartyServer or plain WebSockets. Authoritative: it shuffles with a secure RNG, deals, validates every play, runs the timers and controls turns. Clients only ever receive their own hand plus public info (card counts, current play).
- Accounts and stats: Supabase (Postgres plus Auth).
- If any choice here does not fit the free tiers, tell me and propose the closest free option before switching.

## Accounts and invites
- Sign up only with an invite. I am the admin and manage invites from a simple admin page, with no cap on how many:
  - Personal invite links: one per friend, single use, I can make as many as I want and copy each one to text.
  - Group invite link: one reusable link I can send to a group chat, with an optional max number of sign ups and an optional expiry, that I can turn off anytime.
  - The admin page shows who joined with which invite, and lets me revoke an unused invite or remove a user.
- Signing up and joining a table are separate: once friends have accounts, any player can invite them to a table with the 6 character table code or table link.
- Login: username and password through Supabase Auth, with email for password reset. Sessions persist so the home screen app stays logged in.
- Username shown everywhere (table seats, chat, scoreboard). Optional avatar picked from a set of original avatars.
- Account deletion from the profile page.

## Lobby (private tables only)
- Home: Create Table, Join with Code, My Profile.
- Create Table gives a 6 character code and a share link. Sharing uses the Web Share API (falls back to copy link). Opening the link takes you to sign in, then straight into that table.
- Table states: waiting (4 seats, each shows ready status), sorting, playing, finished.
- Host can remove players before the game starts. The deal happens only when 4 players are seated.
- After a game: Rematch button (same 4 players, new deal) and Reset Scores button (host only, sets the table scoreboard to zero). Leave Table button.

## Rules engine
Pure TypeScript in `/packages/rules`, no I/O, fully unit tested, shared by server and client (client uses it only to grey out illegal plays and explain why; the server decides).
- Deck: standard 52 cards, no jokers. 4 players, 13 cards each.
- Rank low to high: 3 4 5 6 7 8 9 10 J Q K A 2. Suit tiebreak low to high: spades, clubs, diamonds, hearts. 3 of spades is the lowest card, 2 of hearts the highest.
- Normal combos: single, pair, triple, run (3 or more consecutive ranks, any suits). A 2 can never be part of a run or of any bomb sequence.
- A normal play beats the current play only if it is the same combo type and same length with a higher top card (compare rank, then suit of the highest card).
- First play: in EVERY game the holder of the 3 of spades leads, and their first play must contain the 3 of spades in any legal combo (single, pair, triple, run, or a bomb).
- Turns go clockwise. Passing locks you out until the round resets. When all other active players have passed, the last player to play clears the pile and leads anything.
- Bombs, weakest group to strongest group:
  1. Triple runs: triples of consecutive ranks, 2 or more triples long (333 444, 333 444 555, and so on). A longer triple run beats a shorter one. Same length: higher top card wins (444 555 beats 333 444; 444 555 666 beats 333 444 555 and any 2 triple run).
  2. Pair runs: pairs of consecutive ranks, 3 or more pairs long (33 44 55, then 4 pairs, 5 pairs, and so on). Any pair run beats any triple run. A longer pair run beats a shorter one. Same length: higher top card wins.
  3. Four of a kind: the strongest bomb. Beats every triple run and pair run. Only a higher four of a kind beats it.
- A bomb can be played on top of ANY play: any single, pair, triple or run of any length, including 2s. The only thing that beats a bomb is a stronger bomb by the order above.
- When a bomb is on the pile, the next play must be a stronger bomb.
- Bombs can only be played on your own turn, never out of turn, and never after you have passed in that round. A bomb can also be led like any combo.
- Instant wins, checked right after the deal before the sort phase: holding all four 2s, or holding a 3 through A run (one of each rank from 3 to A). No other instant wins.
- Finishing your hand on a 2 is allowed.
- The game ends the moment the first player empties their hand. That player wins.
- Scoring: winner gets 1 point, the other three get 0. Each table keeps a running scoreboard across rematches until Reset Scores. Each user's lifetime wins and games played are saved to their profile.

## Gameplay
- Sort phase: after the deal, a 1 minute timer to arrange your hand by drag and drop (plus Sort by Rank and Sort by Suit buttons). Each player taps Ready. If all 4 are Ready before the minute is up, play starts at once; otherwise it starts when the timer ends.
- Turn timer: 45 seconds, auto pass on timeout. Timer ring around the active player's avatar.
- Whose turn it is always shows: highlighted seat with a glowing ring, plus a banner ("Your turn" or "Darrow's turn"). A settings toggle hides the banner; the seat highlight always stays.
- Tap cards to select, then Play. Illegal selections show a short reason. Pass button.
- Center shows the current play and who played it. Show who has passed this round and each opponent's card count.
- In game text chat for the 4 players, in a collapsible panel in a corner, messages labeled with usernames, unread badge, length limit, basic profanity filter, mute per player. Plus 6 quick emote reactions.
- Sound effects with a toggle. Vibration on plays and bombs where the device supports it.

## Connections and leaving
- Disconnect or app in background (common on phones): hold the seat for 60 seconds and auto pass their turns. Reconnecting restores the full game state, including the sort phase.
- After 60 seconds, or if a player leaves: the game ends with no winner and no points, and the table returns to waiting so a replacement can join by code.
- Never leave a table stuck. Idle empty tables close after 30 minutes.

## Safety
- Report and block players. A blocked player's chat is hidden from you.
- No real money, no coins, no betting, no ads, no purchases.
- Simple privacy page and support page in the app.

## Design direction
Original art only. Two reference designs set the mood, not the assets:
- Table: deep green felt with a soft radial vignette and fine texture, framed by a warm polished wood rail.
- Accents: muted gold for primary buttons, borders and the active turn glow. Menus and dialogs are dark maroon or brown panels with thin gold borders.
- Type: an elegant serif for titles and the logo, a clean sans for buttons and small labels.
- Layout: portrait first. Four seats around the table: you at the bottom, opponents top, left and right. Each seat is a round avatar with a name plate, card count and timer ring. Center area holds the current play. Your hand is a fanned row at the bottom, selected cards lift up. Top bar: menu, sound, rules help, scoreboard. Chat button in a corner.
- Cards: clean white faces, crisp classic suit symbols, large corner indices readable on a small phone, simple custom card back. Build them as SVG.
- Motion: smooth deal, cards slide to the center, the pile clears with a gentle sweep, small celebration for the winner. Respect reduced motion settings.
- Mobile polish: respect safe areas and the notch, no accidental zoom or text selection, large tap targets, keep the screen awake during a game.
- Do not copy any other product's art, logos, avatars or branding.

## Testing
- Rules engine: unit tests for every combo, bombs on top of every kind of normal play, every bomb comparison in the order above, the 3 of spades opening rule, instant wins and passing lockout, plus a randomized simulation of 10,000 games checking invariants (52 cards, no duplicates, legal turns only, every game ends).
- Server: integration tests where 4 headless bot clients play full games over WebSockets, including disconnect and reconnect, the sort phase Ready logic, and turn timeouts.
- Client: Playwright tests for sign up with personal and group invite links, create table, join by link, and a full game with 4 browser contexts. Check iPhone and Android viewports.
- A local dev script that starts everything and fills 3 seats with test bots so I can play a full game alone in one browser.

## Phases
1. Repo setup, CLAUDE.md, rules engine with tests.
2. Game server with Durable Objects; headless bots play full games.
3. Web table UI against the local server.
4. Accounts, invite codes, lobby, share links, rematch and reset.
5. PWA install, mobile polish, cross device testing.
6. Deploy: Vercel for the client, Cloudflare for the server, Supabase project. Give me the live link and a short guide I can text friends on how to add it to their home screen on iPhone and Android.

After each phase: push, summarize what works, tell me how to test it, and list anything I need to do myself.

## Things I do myself (list them, do not do them)
Create or connect free Cloudflare, Supabase and Vercel accounts and paste keys into .env, and approve the GitHub invite to DarrowSayda.
