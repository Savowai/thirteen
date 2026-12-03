import { expect, test, type Page } from "@playwright/test";

// A stand in for Supabase, so the tests never create real accounts.
const WEB = "http://localhost:3102";
const SUPABASE = "https://brmibsjzpbhzzvmofdwf.supabase.co";
const ID = "00000000-0000-4000-8000-000000000001";

test.use({ serviceWorkers: "block" });

const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const token = () => `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: ID, exp: Math.floor(Date.now() / 1000) + 3600 })}.c2ln`;

async function fakeSupabase(page: Page, invites: Record<string, number>) {
  const calls: Record<string, unknown>[] = [];
  let username = "";
  await page.route(`${SUPABASE}/**`, async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    const send = (json: unknown, status = 200) => route.fulfill({ status, json, headers });
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (pathname.endsWith("/rpc/invite_is_open")) return send((invites[request.postDataJSON().p_token] ?? 0) > 0);
    if (pathname.endsWith("/functions/v1/accounts")) {
      const body = request.postDataJSON();
      calls.push(body);
      if (body.action === "signup") invites[body.invite]!--;
      if (body.action === "login" && body.password !== "correct horse") return send({ error: "Wrong username or password." }, 401);
      username = body.username;
      return send({ session: { access_token: token(), refresh_token: "refresh" } });
    }
    if (pathname.endsWith("/auth/v1/user")) return send({ id: ID, aud: "authenticated", email: "player@example.test" });
    if (pathname.endsWith("/rest/v1/profiles")) return send([{ username, avatar: 2, is_admin: false, wins: 3, games: 9 }]);
    if (pathname.endsWith("/rest/v1/blocks")) return send([]);
    if (pathname.endsWith("/auth/v1/logout")) return route.fulfill({ status: 204, headers });
    return send({}, 404);
  });
  return calls;
}

async function signUp(page: Page, name: string) {
  await page.getByLabel("Username").fill(name);
  await page.getByLabel(/^Email/).fill("player@example.test");
  await page.getByLabel(/^Password/).fill("correct horse");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("link", { name: `My Profile: ${name}` })).toBeVisible();
}

test("a personal invite signs up once", async ({ page }) => {
  const calls = await fakeSupabase(page, { personal: 1 });
  await page.goto(`${WEB}/invite/personal`);
  await signUp(page, "Ann");
  expect(calls[0]).toMatchObject({ action: "signup", invite: "personal", username: "Ann" });
  await page.getByRole("link", { name: "My Profile: Ann" }).click();
  await expect(page.getByText("3 wins in 9 games")).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await page.goto(`${WEB}/invite/personal`);
  await expect(page.getByText("This invite has been used")).toBeVisible();
});

test("a group invite can be used by several people", async ({ browser }) => {
  const invites = { group: 2 };
  for (const name of ["Ben", "Cat"]) {
    const context = await browser.newContext({ serviceWorkers: "block" });
    const page = await context.newPage();
    await fakeSupabase(page, invites);
    await page.goto(`${WEB}/invite/group`);
    await signUp(page, name);
    await context.close();
  }
  expect(invites.group).toBe(0);
});

test("everyone signed out can log in or create an account", async ({ page }) => {
  await fakeSupabase(page, { a1b2c3d4e5f6a7b8: 1 });
  await page.goto(`${WEB}/invite/a1b2c3d4e5f6a7b8`);
  await page.getByRole("tab", { name: "Log in" }).click();
  await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
  await page.goto(WEB);
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByLabel("Paste your invite link").fill(`${WEB}/invite/a1b2c3d4e5f6a7b8`);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel(/^Username, shown/)).toBeVisible();
});

test("a table link asks a signed out player to log in", async ({ page }) => {
  await fakeSupabase(page, {});
  await page.goto(`${WEB}/t/ABCDEF`);
  await expect(page.getByRole("heading", { name: "Join table ABCDEF" })).toBeVisible();
  await page.getByLabel("Username").fill("Ann");
  await page.getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Wrong username or password.")).toBeVisible();
});

test("the app can be installed and has an offline page", async ({ page, request }) => {
  const manifest = await (await request.get(`${WEB}/manifest.webmanifest`)).json();
  expect(manifest.display).toBe("standalone");
  for (const icon of manifest.icons) expect((await request.get(WEB + icon.src)).ok()).toBe(true);
  for (const path of ["/sw.js", "/offline.html", "/icons/apple-touch-icon.png"]) expect((await request.get(WEB + path)).ok()).toBe(true);
  await fakeSupabase(page, {});
  await page.goto(WEB);
  await expect(page.locator('link[rel="apple-touch-startup-image"]').first()).toBeAttached();
});
