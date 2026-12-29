import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Accessibility and comfort preferences, persisted to localStorage. */
export interface SettingsState {
  /** Reduce screen shake and heavy motion effects. */
  reduceMotion: boolean;
  /** Increase UI contrast (brighter text/backgrounds). */
  highContrast: boolean;
  /** Mouse look sensitivity, 0.5 (slow) .. 2 (fast). */
  sensitivity: number;
  /** Toggle the reduce-motion preference. */
  setReduceMotion: (value: boolean) => void;
  /** Toggle the high-contrast preference. */
  setHighContrast: (value: boolean) => void;
  /** Set sensitivity, clamped to [0.5, 2]. */
  setSensitivity: (value: number) => void;
  /** Reset all settings to safe defaults. */
  reset: () => void;
}

/** Safe defaults: motion allowed (unless the OS prefers reduced), normal contrast, medium sensitivity. */
const defaults = {
  reduceMotion:
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  highContrast: false,
  sensitivity: 1,
};

/**
 * Settings store with localStorage persistence.
 *
 * @example
 * ```ts
 * useSettingsStore.getState().setReduceMotion(true)
 * const reduce = useSettingsStore((s) => s.reduceMotion)
 * ```
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,
      setReduceMotion: (value) => set({ reduceMotion: value }),
      setHighContrast: (value) => set({ highContrast: value }),
      setSensitivity: (value) => set({ sensitivity: Math.min(2, Math.max(0.5, value)) }),
      reset: () => set(defaults),
    }),
    { name: "adnroseus-settings" },
  ),
);
