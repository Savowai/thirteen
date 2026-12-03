export const SEATS = 4;
export const SORT_PHASE_MS = 60_000;
export const TURN_MS = 45_000;
/** Delay before a disconnected player's turn is auto passed, so a quick app switch survives. */
export const AWAY_TURN_MS = 5_000;
export const DISCONNECT_GRACE_MS = 60_000;
export const EMPTY_TABLE_TTL_MS = 30 * 60_000;
export const TABLE_CODE_LENGTH = 6;
/** No 0/O or 1/I/L, so codes are easy to read aloud. */
export const TABLE_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CHAT_MAX_LENGTH = 200;
export const AVATAR_COUNT = 8;
export const USERNAME_PATTERN = /^[A-Za-z0-9_ ]{1,20}$/;
export const CHAT_HISTORY = 50;
export const EMOTES = ["👍", "😂", "😮", "😢", "🔥", "👏"] as const;
