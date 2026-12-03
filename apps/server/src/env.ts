import type { AuthEnv } from "./auth.ts";
import type { TableObject } from "./table-object.ts";

export interface WorkerEnv extends AuthEnv {
  TABLES: DurableObjectNamespace<TableObject>;
  /** Comma separated web origins allowed to call the server. */
  ALLOWED_ORIGINS?: string;
  /** Timer overrides in milliseconds, for tests. */
  SORT_MS?: string;
  TURN_MS?: string;
  AWAY_MS?: string;
  GRACE_MS?: string;
  EMPTY_MS?: string;
}
