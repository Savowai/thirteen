# Hosting: the free setup for the web demo

Researched 2026-12-02. Recheck limits before deploy.

## What the demo needs
| Job | Why | Service | Cost |
| --- | --- | --- | --- |
| Serve the app | Pages, install to home screen | Vercel Hobby (already have) | Free |
| Referee | Holds hidden hands, shuffles, validates, runs 60 s and 45 s timers, pushes every play to 4 phones | Cloudflare Workers + Durable Objects | Free |
| Memory | Logins, invites, wins | Supabase | Free |

## Why not Vercel alone
Vercel Functions support WebSockets, but on Hobby each connection closes at 300 s, players can land on different instances, and shared state needs an outside store. A separate store and timer workaround would still be needed.

## Why Cloudflare
One Durable Object per table is one always consistent referee with built in alarms. Free plan: 100,000 requests a day, SQLite backed objects. Far above a few friend tables.

## Why Supabase
Ready made auth with password reset, plus Postgres. Free: 500 MB, 50,000 monthly users, 2 active projects.
* Pauses after about 7 idle days. Plan: a daily Vercel cron that reads one row
* Built in email only reaches team members. Plan: free custom SMTP (for example a Gmail app password), or admin password reset

## Alternative with one fewer account
Vercel + Supabase only (Supabase Realtime, referee in Vercel Functions). Works, but timers have no server clock between requests and phases 2 onward get more complex. Not recommended.

## Owner steps
Create free Cloudflare and Supabase accounts. Not needed until phase 4 (Supabase) and phase 6 (Cloudflare).
