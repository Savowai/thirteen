// Local solo testing: starts the game server and web app, then seats 3 test bots.
import { spawn } from "node:child_process";

const children = [];
const run = (args) => {
  const child = spawn("pnpm", args, { stdio: ["ignore", "inherit", "inherit"], detached: true });
  children.push(child);
  return child;
};
const stop = () => {
  for (const child of children) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
  }
  process.exit();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

async function ready(url) {
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  console.error(`${url} did not start`);
  stop();
}

run(["--filter", "@thirteen/server", "dev"]);
run(["--filter", "@thirteen/web", "dev"]);
await ready("http://127.0.0.1:8787/health");
await ready("http://localhost:3000");

const server = "http://127.0.0.1:8787";
const res = await fetch(`${server}/tables`, { method: "POST", headers: { Authorization: "Bearer dev:bot-0:Bot Ada" } });
const { code } = await res.json();
run(["--filter", "@thirteen/server", "bots", code]);
console.log(`\n  Play here: http://localhost:3000/t/${code}\n  Ctrl+C stops everything.\n`);
