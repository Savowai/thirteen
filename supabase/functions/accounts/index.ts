// Account actions that need the service role, which Supabase injects here and nowhere else.
import { createClient } from "jsr:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, noSession);
const anon = () => createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, noSession);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });
const fail = (error: string, status = 400) => reply({ error }, status);

const USERNAME = /^[A-Za-z0-9_ ]{1,20}$/;
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;

const text = (v: unknown, max: number) => (typeof v === "string" && v.length <= max ? v : "");
const likeExact = (v: string) => v.replace(/[\\%_]/g, "\\$&");

async function findProfile(username: string) {
  const { data } = await admin.from("profiles").select("id").ilike("username", likeExact(username)).maybeSingle();
  return data;
}

async function signIn(email: string, password: string) {
  const { data } = await anon().auth.signInWithPassword({ email, password });
  return data.session
    ? { access_token: data.session.access_token, refresh_token: data.session.refresh_token }
    : null;
}

async function caller(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
  const { data } = await admin.auth.getUser(token);
  if (!data.user) return null;
  const { data: profile } = await admin.from("profiles").select("is_admin").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, isAdmin: profile?.is_admin === true };
}

async function signup(body: Record<string, unknown>) {
  const invite = text(body.invite, 64);
  const username = text(body.username, 40).trim();
  const email = text(body.email, 200).trim().toLowerCase();
  const password = text(body.password, 72);
  const avatar = Number.isInteger(body.avatar) ? Math.min(7, Math.max(0, body.avatar as number)) : 0;
  if (!USERNAME.test(username)) return fail("Usernames use 1 to 20 letters, numbers, spaces or underscores.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Enter a valid email address.");
  if (password.length < 8) return fail("Use a password of at least 8 characters.");
  const { data: open } = await admin.rpc("invite_is_open", { p_token: invite });
  if (!open) return fail("This invite is no longer valid.");
  if (await findProfile(username)) return fail("That username is taken.");
  // The database trigger consumes the invite atomically, so races cannot exceed its limit.
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { invite, username, avatar },
  });
  if (error) {
    return fail(/already/i.test(error.message) ? "That email already has an account." : "Could not create the account. The invite or username may have just been taken.");
  }
  const session = await signIn(email, password);
  return session ? reply({ session }) : fail("Account created. Please log in.");
}

async function login(body: Record<string, unknown>) {
  const username = text(body.username, 40).trim();
  const password = text(body.password, 72);
  const wrong = () => fail("Wrong username or password.", 401);
  if (!USERNAME.test(username) || !password) return wrong();
  const key = username.toLowerCase();
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const { count } = await admin.from("login_attempts").select("*", { count: "exact", head: true }).eq("username", key).gte("at", since);
  if ((count ?? 0) >= MAX_FAILURES) return fail("Too many attempts. Try again in 15 minutes.", 429);
  const profile = await findProfile(username);
  const email = profile ? (await admin.auth.admin.getUserById(profile.id)).data.user?.email : undefined;
  const session = email ? await signIn(email, password) : null;
  if (session) return reply({ session });
  await admin.from("login_attempts").insert({ username: key });
  await admin.from("login_attempts").delete().lt("at", since);
  return wrong();
}

function temporaryPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => alphabet[b % alphabet.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return fail("Not found", 404);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Bad request");
  }
  if (body.action === "signup") return signup(body);
  if (body.action === "login") return login(body);

  const me = await caller(req);
  if (!me) return fail("Please log in again.", 401);
  if (body.action === "delete") {
    const { error } = await admin.auth.admin.deleteUser(me.id);
    return error ? fail("Could not delete the account.", 500) : reply({ ok: true });
  }
  if (!me.isAdmin) return fail("Admins only.", 403);
  const userId = text(body.userId, 40);
  if (!userId || userId === me.id) return fail("Choose another player.");
  if (body.action === "adminRemove") {
    const { error } = await admin.auth.admin.deleteUser(userId);
    return error ? fail("Could not remove that player.", 500) : reply({ ok: true });
  }
  if (body.action === "adminResetPassword") {
    const password = temporaryPassword();
    const { error } = await admin.auth.admin.updateUserById(userId, { password });
    return error ? fail("Could not reset that password.", 500) : reply({ password });
  }
  return fail("Unknown action");
});
