/** Table constants shared by web and server. Message schemas arrive in phase 2. */
export const SEATS = 4;
export const SORT_PHASE_MS = 60_000;
export const TURN_MS = 45_000;
export const DISCONNECT_GRACE_MS = 60_000;
export const EMPTY_TABLE_TTL_MS = 30 * 60_000;
export const TABLE_CODE_LENGTH = 6;

export type TableStatus = "waiting" | "sorting" | "playing" | "finished";
