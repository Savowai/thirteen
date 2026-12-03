import { defineConfig, devices } from "@playwright/test";

const GAME = "http://127.0.0.1:8788";
const web = (port: number, dir: string, env: Record<string, string>) => ({
  command: `pnpm exec next build && pnpm exec next start -p ${port}`,
  url: `http://localhost:${port}`,
  env: { NEXT_DIST_DIR: dir, ...env },
  timeout: 240_000,
  reuseExistingServer: false,
});

/** Table tests use the local dev sign in; account tests use the real sign in against a stand in Supabase. */
export default defineConfig({
  testDir: "e2e",
  timeout: 180_000,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "iphone", use: { ...devices["iPhone 14"] } },
    { name: "small-iphone", use: { ...devices["iPhone SE (3rd gen)"] } },
    { name: "android", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "pnpm --filter @thirteen/server exec wrangler dev --port 8788 --inspector-port 9331 --persist-to .wrangler/e2e --var AUTH_MODE:dev",
      url: `${GAME}/health`,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    web(3101, ".next-e2e", { NEXT_PUBLIC_AUTH_MODE: "dev", NEXT_PUBLIC_GAME_SERVER_URL: GAME }),
    web(3102, ".next-e2e-accounts", { NEXT_PUBLIC_GAME_SERVER_URL: GAME }),
  ],
});
