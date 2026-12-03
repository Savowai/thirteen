import { secureRandomInt } from "@thirteen/rules";
import { TABLE_CODE_ALPHABET, TABLE_CODE_LENGTH, tableCodeSchema } from "@thirteen/shared";
import { verifyToken } from "./auth.ts";
import type { WorkerEnv } from "./env.ts";

export { TableObject } from "./table-object.ts";

const newCode = () =>
  Array.from(
    { length: TABLE_CODE_LENGTH },
    () => TABLE_CODE_ALPHABET[secureRandomInt(TABLE_CODE_ALPHABET.length)],
  ).join("");

function originAllowed(origin: string | null, env: WorkerEnv): boolean {
  if (!origin) return true; // Non browser clients. Every action still needs a valid token.
  if (env.AUTH_MODE === "dev") return true;
  return (env.ALLOWED_ORIGINS ?? "").split(",").includes(origin);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    if (!originAllowed(origin, env)) return new Response("Forbidden", { status: 403 });
    const cors: Record<string, string> = origin
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          Vary: "Origin",
        }
      : {};
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    if (url.pathname === "/health") return Response.json({ ok: true }, { headers: cors });

    if (url.pathname === "/tables" && request.method === "POST") {
      const token = request.headers.get("Authorization")?.replace(/^Bearer /, "") ?? "";
      const user = await verifyToken(token, env);
      if (!user) return new Response("Unauthorized", { status: 401, headers: cors });
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newCode();
        if (await env.TABLES.get(env.TABLES.idFromName(code)).create(code, user.userId)) {
          return Response.json({ code }, { status: 201, headers: cors });
        }
      }
      return new Response("Try again", { status: 503, headers: cors });
    }

    const match = /^\/tables\/([^/]+)\/ws$/.exec(url.pathname);
    const code = tableCodeSchema.safeParse(match?.[1]?.toUpperCase());
    if (code.success) return env.TABLES.get(env.TABLES.idFromName(code.data)).fetch(request);

    return new Response("Not found", { status: 404, headers: cors });
  },
} satisfies ExportedHandler<WorkerEnv>;
