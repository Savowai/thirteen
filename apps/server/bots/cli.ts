/**
 * Local development only: seats bots at a table.
 *   pnpm bots            creates a table and seats 3 bots
 *   pnpm bots ABC234     seats 3 bots at that table
 *   pnpm bots ABC234 4   seats 4 bots
 */
import { Bot, createRemoteTable, devToken } from "./bot.ts";

const server = process.env.GAME_SERVER_URL ?? "http://127.0.0.1:8787";
const [codeArg, countArg] = process.argv.slice(2);
const names = ["Bot Ada", "Bot Ben", "Bot Cy", "Bot Dee"];
const count = Number(countArg ?? 3);
const code = codeArg?.toUpperCase() ?? (await createRemoteTable(server, devToken("bot-0", names[0]!)));

for (let i = 0; i < count; i++) {
  new Bot(server, code, devToken(`bot-${i}`, names[i]!, i + 1), {
    autoReady: true,
    autoPlay: true,
    autoRematch: true,
    delayMs: 900,
  }).connect();
}
console.log(`Seated ${count} bots at table ${code} on ${server}. Ctrl+C to remove them.`);
setInterval(() => {}, 60_000);
