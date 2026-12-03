import { describe, expect, it } from "vitest";
import { verifyToken } from "../src/auth.ts";

const env = { SUPABASE_URL: "https://x.test", SUPABASE_PUBLISHABLE_KEY: "pk" };
const jwt = "aaa.bbb.ccc";
const answer = (profiles: unknown[], userStatus = 200): typeof fetch =>
  (async (input) =>
    String(input).includes("/auth/v1/user")
      ? Response.json({ id: "u1" }, { status: userStatus })
      : Response.json(profiles)) as typeof fetch;

describe("tokens", () => {
  it("refuses dev tokens outside dev mode", async () => {
    expect(await verifyToken("dev:a:Ann", env)).toBeNull();
    expect(await verifyToken("dev:a:Ann", { AUTH_MODE: "dev" })).toMatchObject({ userId: "a" });
  });

  it("accepts a Supabase user who has a profile", async () => {
    const user = await verifyToken(jwt, env, answer([{ username: "Ann", avatar: 2 }]));
    expect(user).toEqual({ userId: "u1", username: "Ann", avatar: 2 });
  });

  it("fails closed for bad, removed or unconfigured accounts", async () => {
    expect(await verifyToken(jwt, env, answer([], 401))).toBeNull();
    expect(await verifyToken(jwt, env, answer([]))).toBeNull();
    expect(await verifyToken(jwt, {}, answer([{ username: "Ann", avatar: 0 }]))).toBeNull();
    expect(await verifyToken("junk", env, answer([]))).toBeNull();
  });
});
