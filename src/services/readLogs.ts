/**
 * Local persistence for collected climate field logs (REQ-049): which log
 * ids the player has already read, per browser. Pure helpers around
 * localStorage with silent degradation: if storage fails the game keeps
 * running and the logs simply respawn.
 */
import type { ClimateLog } from "../content/climateLogs";

/** localStorage key holding the read log ids as a JSON array. */
const STORAGE_KEY = "adn-climate-logs-read";

/**
 * Reads the persisted read-log ids.
 *
 * @returns Stored ids; empty array when missing or unreadable.
 *
 * @example
 * ```ts
 * loadReadLogIds() // ["acidificacion"] (or [] on a fresh browser)
 * ```
 */
export function loadReadLogIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return []; // storage disabled or corrupted: play on without progress
  }
}

/**
 * Persists the read-log ids.
 *
 * @param ids Ids marked as read (stored as-is; failures are ignored).
 *
 * @example
 * ```ts
 * saveReadLogIds(["acidificacion", "vents"])
 * ```
 */
export function saveReadLogIds(ids: readonly string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Quota/private mode: keep playing, just don't persist.
  }
}

/**
 * Filters the logs down to the ones the player has not read yet.
 *
 * @param logs All field logs (may be empty).
 * @param readIds Ids already collected in this browser.
 * @returns Logs that should still appear in the map.
 *
 * @example
 * ```ts
 * unreadLogs(CLIMATE_LOGS, ["vents"]) // the other three
 * unreadLogs([], ["vents"]) // []
 * ```
 */
export function unreadLogs(logs: readonly ClimateLog[], readIds: readonly string[]): ClimateLog[] {
  const read = new Set(readIds);
  return logs.filter((log) => !read.has(log.id));
}
