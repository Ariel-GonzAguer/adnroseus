import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  isConfigured,
  SCORE_RATE_LIMIT_MESSAGE,
  signUpOrIn,
  submitScore,
  validateScoreInput,
  validateUsername,
} from "../services/pb";

/** One saved run in the local leaderboard. */
export interface ScoreEntry {
  /** Final score of the run. */
  score: number;
  /** Wave reached when the run ended. */
  wave: number;
  /** Optional player name shown on the board (mirrors the authenticated username). */
  name?: string;
  /** ISO date of the run (also used as its id). */
  date: string;
}

/** Local leaderboard state (top 10, persisted to localStorage). */
export interface ScoresState {
  /** Saved runs, best first (max 10). */
  entries: ScoreEntry[];
  /** Add a finished run; keeps only the top 10 by score. Date is optional (tests). */
  addEntry: (entry: Omit<ScoreEntry, "date"> & { date?: string }) => void;
  /** Set the player name of the most recent entry (same-run edit). */
  renameLatest: (name: string) => void;
  /** Remote submission status for the latest finished run. */
  remoteStatus: "idle" | "sending" | "sent" | "failed";
  /** User-facing reason of the last remote failure (validation, 429, offline...). */
  remoteError: string | null;
  /** Username authenticated for the current session (locked once authentication succeeds). */
  remoteUsername: string | null;
  /** Epoch ms until which local retries are blocked after a 429. */
  cooldownUntil: number | null;
  /** Best-effort submission of the finished run to the PocketBase leaderboard. */
  submitRemote: (entry: { score: number; wave: number; username?: string }) => Promise<void>;
  /** Remove every entry. */
  clear: () => void;
}

/** Maximum number of entries kept on the board. */
export const MAX_ENTRIES = 10;
/** Local retry cooldown after a 429 from the backend (server allows 1 score / 30s). */
export const RATE_LIMIT_COOLDOWN_MS = 30_000;

/**
 * Sorts by score descending; ties keep the earlier (left) entry first.
 *
 * @param entries Unsorted entries.
 * @returns New array sorted by score descending.
 *
 * @example
 * ```ts
 * sortByScore([{ score: 100, wave: 1, date: "" }, { score: 300, wave: 2, date: "" }])[0].score // 300
 * ```
 */
export function sortByScore(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score);
}

/**
 * Returns the newest entry by date (the just-finished run).
 *
 * @param entries Board entries.
 * @returns The newest entry, or null on an empty board.
 *
 * @example
 * ```ts
 * latestEntry(useScoresStore.getState().entries)?.score
 * ```
 */
export function latestEntry(entries: ScoreEntry[]): ScoreEntry | null {
  if (entries.length === 0) return null;
  return entries.reduce((newest, e) => (e.date > newest.date ? e : newest), entries[0]);
}

/**
 * Local leaderboard store persisted to localStorage (no backend in Phase 3;
 * PocketBase backs this up in Phase 4).
 *
 * @example
 * ```ts
 * useScoresStore.getState().addEntry({ score: 300, wave: 2 })
 * const entries = useScoresStore((s) => s.entries)
 * ```
 */
export const useScoresStore = create<ScoresState>()(
  persist(
    (set, get) => ({
      entries: [],
      remoteStatus: "idle",
      remoteError: null,
      remoteUsername: null,
      cooldownUntil: null,
      addEntry: (entry) =>
        set((state) => ({
          entries: sortByScore([
            ...state.entries,
            { ...entry, date: entry.date ?? new Date().toISOString() },
          ]).slice(0, MAX_ENTRIES),
          // A new finished run starts a fresh submission attempt; the 429
          // cooldown is kept so retries stay blocked across runs.
          remoteStatus: "idle",
          remoteError: null,
        })),
      submitRemote: async (entry) => {
        if (get().remoteStatus === "sending") return;
        if (!isConfigured()) {
          set({ remoteStatus: "failed", remoteError: null });
          return;
        }
        const now = Date.now();
        const cooldownUntil = get().cooldownUntil;
        if (cooldownUntil !== null && now < cooldownUntil) {
          set({ remoteStatus: "failed", remoteError: SCORE_RATE_LIMIT_MESSAGE });
          return;
        }
        const username = (entry.username ?? "").trim();
        const validationError =
          validateUsername(username) ??
          validateScoreInput({ score: entry.score, wave: entry.wave });
        if (validationError) {
          set({ remoteStatus: "failed", remoteError: validationError });
          return;
        }
        set({ remoteStatus: "sending", remoteError: null });
        try {
          await signUpOrIn(username);
          // Identity is now authenticated; lock the displayed username even
          // if the score submission itself is rate-limited below.
          set({ remoteUsername: username });
          await submitScore({ score: entry.score, wave: entry.wave });
          set({ remoteStatus: "sent", remoteError: null, cooldownUntil: null });
        } catch (error) {
          const status = (error as { status?: number }).status;
          const kind = (error as { kind?: string }).kind;
          const message =
            error instanceof Error && error.message
              ? error.message
              : "No se pudo enviar el puntaje.";
          if (status === 429 || kind === "rate-limit") {
            set({
              remoteStatus: "failed",
              remoteError: message,
              cooldownUntil: Date.now() + RATE_LIMIT_COOLDOWN_MS,
            });
          } else {
            set({ remoteStatus: "failed", remoteError: message });
          }
        }
      },
      renameLatest: (name) =>
        set((state) => {
          if (state.entries.length === 0) return state;
          let latestIdx = 0;
          for (let i = 1; i < state.entries.length; i++) {
            if (state.entries[i].date > state.entries[latestIdx].date) latestIdx = i;
          }
          const entries = state.entries.map((e, i) => (i === latestIdx ? { ...e, name } : e));
          return { entries };
        }),
      clear: () =>
        set({
          entries: [],
          remoteStatus: "idle",
          remoteError: null,
          remoteUsername: null,
          cooldownUntil: null,
        }),
    }),
    {
      name: "adnroseus-scores",
      // Only the board is persisted; remote status/error/cooldown are session state.
      partialize: (state) => ({ entries: state.entries }),
    },
  ),
);
