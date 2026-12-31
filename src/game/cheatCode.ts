/**
 * Desktop easter egg (REQ-006): typing the sequence `grl66` on the start
 * menu arms +60% max life for the next run. Pure rotating-key-buffer logic
 * so tests cover the detection without a DOM.
 */

/** Life granted by the cheat: 60% more than the base 100. */
export const CHEAT_MAX_LIFE = 160;

/** Secret sequence that arms the cheat (lowercase). */
export const CHEAT_SEQUENCE = "grl66";

/** Feedback shown once when the cheat arms (also a test hook). */
export const cheatFeedback = "Vida reforzada para la próxima partida";

/** Rotating buffer of the last typed characters (sequence length). */
let buffer = "";

/**
 * Feeds one typed character into the cheat buffer and reports a hit.
 * Non-letter/digit keys (Tab, Escape, modifiers with keys) are ignored by
 * the caller; here any single character is accepted and the buffer keeps
 * only the last `CHEAT_SEQUENCE.length` characters.
 *
 * @param key Single character typed by the player.
 * @returns True when the buffer matches the cheat sequence (arms it once).
 *
 * @example
 * ```ts
 * feedCheatKey("g"); feedCheatKey("r"); feedCheatKey("l");
 * feedCheatKey("6"); feedCheatKey("6"); // true
 * ```
 */
export function feedCheatKey(key: string): boolean {
  if (typeof key !== "string" || key.length !== 1) return false;
  buffer = (buffer + key.toLowerCase()).slice(-CHEAT_SEQUENCE.length);
  if (buffer !== CHEAT_SEQUENCE) return false;
  buffer = ""; // one activation per complete typing
  return true;
}

/** Clears the typed buffer (used between test cases). */
export function resetCheatBuffer(): void {
  buffer = "";
}
