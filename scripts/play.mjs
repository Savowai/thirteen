// Local solo testing: runs the game server and web app (reusing any already running),
// then seats 3 test bots at a new table.
import { spawn } from "node:child_process";
import { createConnection } from "node:net";

const SERVER = "http://127.0.0.1:8787";
const WEB = "http://localhost:3000";
const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
  }
  setTimeout(() => process.exit(code), 500);
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
process.on("SIGHUP", () => stop());

function run(args) {
  const child = spawn("pnpm", args, { stdio: ["ignore", "inherit", "inherit"], detached: true });
  children.push(child);
  child.on("exit", (code) => {
    if (stopping) return;
    console.error(`\n  "pnpm ${args.join(" ")}" stopped unexpectedly.`);
    stop(code || 1);
  });
}

const healthy = async (url) => {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(30_000) })).ok;
  } catch {
    return false;
  }
};

const portBusy = (port) =>
  new Promise((resolve) => {
    const socket = createConnection({ port, host: "localhost" });
    socket.once("connect", () => (socket.destroy(), resolve(true)));
    socket.once("error", () => resolve(false));
  });

async function ensure(name, port, url, args) {
  if (await portBusy(port)) {
    if (await healthy(url)) return console.log(`  Using the ${name} already running on port ${port}.`);
    console.error(`\n  Port ${port} is in use but the ${name} is not answering. Free it with:\n  lsof -ti :${port} | xargs kill\n`);
    return stop(1);
  }
  run(args);
  for (let i = 0; i < 120 && !stopping; i++) {
    if (await healthy(url)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!stopping) {
    console.error(`\n  The ${name} did not start.`);
    stop(1);
  }
}

await ensure("game server", 8787, `${SERVER}/health`, ["--filter", "@thirteen/server", "dev"]);
if (!stopping) await ensure("web app", 3000, WEB, ["--filter", "@thirteen/web", "dev"]);
if (!stopping) {
  const res = await fetch(`${SERVER}/tables`, { method: "POST", headers: { Authorization: "Bearer dev:bot-0:Bot Ada" } });
  if (!res.ok) {
    console.error(`\n  Could not create a table (${res.status}). Is the server on port 8787 running in dev mode?`);
    stop(1);
  } else {
    const { code } = await res.json();
    run(["--filter", "@thirteen/server", "bots", code]);
    console.log(`\n  Play here: ${WEB}/t/${code}\n  Ctrl+C stops what this command started.\n`);
  }
}
