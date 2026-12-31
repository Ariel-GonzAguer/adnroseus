/**
 * Local persistence for seen intro clips and the discovered cat video
 * (REQ-003/REQ-004): which video ids the player has watched or unlocked,
 * per browser. Pure helpers around localStorage with silent degradation.
 */
/** localStorage key holding the seen/unlocked video ids as a JSON array. */
const STORAGE_KEY = "adnroseus.seenVideos";

/** Id of the hidden cat-video secret (unlocked by finding its pickup). */
export const CAT_VIDEO_ID = "cat-video";

/**
 * Reads the persisted seen-video ids.
 *
 * @returns Stored ids; empty array when missing or unreadable.
 *
 * @example
 * ```ts
 * loadSeenVideos() // ["acto-1"] (or [] on a fresh browser)
 * ```
 */
export function loadSeenVideos(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

/**
 * Persists the seen-video ids.
 *
 * @param ids Ids to store (failures are ignored).
 *
 * @example
 * ```ts
 * saveSeenVideos(["acto-1", CAT_VIDEO_ID])
 * ```
 */
export function saveSeenVideos(ids: readonly string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Quota/private mode: keep playing, just don't persist.
  }
}

/**
 * Marks one video id as seen/unlocked and persists the set.
 *
 * @param id Clip or secret id (e.g. "acto-2", {@link CAT_VIDEO_ID}).
 *
 * @example
 * ```ts
 * markClipSeen("acto-1")
 * ```
 */
export function markClipSeen(id: string): void {
  const seen = new Set(loadSeenVideos());
  seen.add(id);
  saveSeenVideos([...seen]);
}

/**
 * Whether a video id has been seen/unlocked in this browser.
 *
 * @param id Clip or secret id.
 * @returns True when already watched (or unlocked for the cat video).
 *
 * @example
 * ```ts
 * isVideoSeen("acto-1") // false on a fresh browser
 * ```
 */
export function isVideoSeen(id: string): boolean {
  return loadSeenVideos().includes(id);
}
