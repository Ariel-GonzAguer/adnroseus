/**
 * Playback policy shared by the video player and its tests (REQ-001/002):
 * whether the environment must not autoplay. Kept out of `VideoPlayer.tsx`
 * so that file only exports components (fast-refresh friendly).
 */
import { useSettingsStore } from "../stores/settingsStore";

/**
 * Whether the environment should not autoplay videos: reduced motion is on
 * or the device is touch-only (mobile browsers block autoplay with sound).
 *
 * @returns True when the player must offer a play button instead.
 *
 * @example
 * ```ts
 * manualPlayback() // true on phones
 * ```
 */
export function manualPlayback(): boolean {
  const reduceMotion = useSettingsStore.getState().reduceMotion;
  const touch =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  return reduceMotion || touch;
}
