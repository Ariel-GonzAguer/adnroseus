/**
 * Zustand store for the climate field logs (Phase 11): which logs were
 * read (persisted locally) and which log dialog is open right now. The
 * engine marks collections here; React renders the dialog from it.
 */
import { create } from "zustand";
import { loadReadLogIds, saveReadLogIds } from "../services/readLogs";

/** State + actions for the climate logs. */
export interface ClimateState {
  /** Ids of logs already read in this browser (persisted). */
  readIds: string[];
  /** Id of the log dialog currently open (null = closed). */
  openLogId: string | null;
  /** Loads the persisted ids (call once on mount; safe to re-run). */
  hydrate: () => void;
  /** Marks one log as read and persists the progress. */
  markRead: (id: string) => void;
  /** Marks the log as read and opens its dialog (used by the engine). */
  openLog: (id: string) => void;
  /** Closes the open dialog (the game resumes). */
  closeLog: () => void;
}

/**
 * Global climate-logs store.
 *
 * @example
 * ```ts
 * useClimateStore.getState().openLog("vents") // pickup contact
 * useClimateStore.getState().closeLog() // dialog closed
 * ```
 */
export const useClimateStore = create<ClimateState>((set, get) => ({
  readIds: [],
  openLogId: null,
  hydrate: () => {
    set({ readIds: loadReadLogIds(), openLogId: null });
  },
  markRead: (id) => {
    if (get().readIds.includes(id)) return;
    const next = [...get().readIds, id];
    saveReadLogIds(next);
    set({ readIds: next });
  },
  openLog: (id) => {
    get().markRead(id);
    set({ openLogId: id });
  },
  closeLog: () => {
    set({ openLogId: null });
  },
}));
