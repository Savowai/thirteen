/** A deliberately small filter: whole words only, so ordinary words are not mangled. */
const BLOCKED = [
  "fuck", "fucker", "fucking", "motherfucker", "shit", "bitch", "cunt", "asshole",
  "dick", "pussy", "nigger", "nigga", "faggot", "retard", "whore", "slut",
];
const PATTERN = new RegExp(`\\b(${BLOCKED.join("|")})(s|es)?\\b`, "gi");

export const filterProfanity = (text: string): string =>
  text.replace(PATTERN, (word) => "*".repeat(word.length));

/** Strips control characters and collapses whitespace. */
export const cleanText = (text: string): string =>
  filterProfanity(text.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim());
