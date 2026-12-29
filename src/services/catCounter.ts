/**
 * Persistent counter of rescued ginger cats (REQ-052): one increment every
 * time the player picks up the red-cat health pack, kept per browser in
 * localStorage. Silent degradation: if storage fails the game keeps running
 * and the counter simply stops persisting.
 */

/** localStorage key holding the rescued-cat count. */
const STORAGE_KEY = "adn-cats-rescued";

/**
 * Reads the persisted rescued-cat count.
 *
 * @returns Stored count; 0 when missing, unreadable or negative.
 *
 * @example
 * ```ts
 * loadCatsRescued() // 3 (or 0 on a fresh browser)
 * ```
 */
export function loadCatsRescued(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

/**
 * Persists the rescued-cat count.
 *
 * @param count Value to store (failures are ignored).
 *
 * @example
 * ```ts
 * saveCatsRescued(4)
 * ```
 */
export function saveCatsRescued(count: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Math.max(0, Math.floor(count))));
  } catch {
    // Quota/private mode: keep playing, just don't persist.
  }
}

/**
 * Registers one more rescued cat and returns the new count.
 *
 * @returns The updated count (safe to ignore when the caller does not need it).
 *
 * @example
 * ```ts
 * rememberCatRescued() // 1 on a fresh browser
 * ```
 */
export function rememberCatRescued(): number {
  const next = loadCatsRescued() + 1;
  saveCatsRescued(next);
  return next;
}
