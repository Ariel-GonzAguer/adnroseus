/**
 * Saved-run helpers: a local snapshot (localStorage) guarantees "Continuar"
 * works offline, and a remote copy in PocketBase `runs` is kept best-effort
 * when the player has a profile.
 */
import { useGameStore } from "../stores/gameStore";
import { loadCredentials, saveRun, signUpOrIn, type SavedRunState } from "./pb";

/** localStorage key of the local run snapshot. */
export const SAVED_RUN_KEY = "adnroseus-saved-run";

/**
 * Persists a run snapshot locally.
 *
 * @param state Serializable snapshot of the current run.
 *
 * @example
 * ```ts
 * saveLocalRun({ wave: 2, score: 80, life: 90, ammo: 30 })
 * ```
 */
export function saveLocalRun(state: SavedRunState): void {
  localStorage.setItem(SAVED_RUN_KEY, JSON.stringify(state));
}

/**
 * Reads the local run snapshot.
 *
 * @returns The saved state, or null when missing/corrupted.
 *
 * @example
 * ```ts
 * peekSavedRun()?.wave // 2
 * ```
 */
export function peekSavedRun(): SavedRunState | null {
  try {
    const raw = localStorage.getItem(SAVED_RUN_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<SavedRunState>) : null;
    if (!parsed || typeof parsed.wave !== "number" || typeof parsed.score !== "number") return null;
    return {
      wave: parsed.wave,
      score: parsed.score,
      life: typeof parsed.life === "number" ? parsed.life : 100,
      ammo: typeof parsed.ammo === "number" ? parsed.ammo : 0,
    };
  } catch {
    return null;
  }
}

/** Removes the local run snapshot (called when a run ends). */
export function clearLocalRun(): void {
  localStorage.removeItem(SAVED_RUN_KEY);
}

/**
 * Snapshots the current run from the store: local always, remote best-effort
 * (only when a PocketBase URL is configured and a player profile exists or
 * can be signed in silently with stored credentials).
 *
 * @returns void; never throws (remote failures are swallowed by design).
 *
 * @example
 * ```ts
 * snapshotRun() // call when pausing or going back to the menu
 * ```
 */
export function snapshotRun(): void {
  const { wave, score, life, ammo } = useGameStore.getState();
  const state: SavedRunState = { wave, score, life, ammo };
  saveLocalRun(state);
  void snapshotRemote(state);
}

/** Remote copy of the snapshot; failures are silent (local is the fallback). */
async function snapshotRemote(state: SavedRunState): Promise<void> {
  try {
    const stored = loadCredentials();
    if (!stored) return; // No profile yet: local-only session.
    await signUpOrIn(stored.name); // Re-authenticate (authStore is not persisted).
    await saveRun(state);
  } catch {
    // Best-effort: offline or profile issues keep the local snapshot only.
  }
}

/** Re-exports for convenience of UI callers. */
export type { SavedRunState };
