/**
 * Zustand store for the hidden cat-video pickup (Phase 6 spec REQ-004):
 * whether it was discovered in this browser and whether its dialog is open.
 * The engine triggers discovery on contact; React renders the dialog.
 */
import { create } from "zustand";
import { CAT_VIDEO_ID, isVideoSeen, markClipSeen } from "../services/seenVideos";
import { rememberCatRescued } from "../services/catCounter";

/** State + actions for the cat-video secret. */
export interface CatVideoState {
  /** True once the pickup was ever collected (persisted per browser). */
  discovered: boolean;
  /** Whether the cat-video dialog is open right now (freezes the game). */
  open: boolean;
  /** Loads the persisted discovery state (call once on mount). */
  hydrate: () => void;
  /** Marks the pickup as found and opens its dialog (used by the engine). */
  discover: () => void;
  /** Closes the dialog (the game resumes). */
  close: () => void;
}

/**
 * Global cat-video store.
 *
 * @example
 * ```ts
 * useCatVideoStore.getState().discover() // pickup contact
 * useCatVideoStore.getState().close() // dialog closed
 * ```
 */
export const useCatVideoStore = create<CatVideoState>((set, get) => ({
  discovered: false,
  open: false,
  hydrate: () => {
    set({ discovered: isVideoSeen(CAT_VIDEO_ID), open: false });
  },
  discover: () => {
    const first = !get().discovered;
    markClipSeen(CAT_VIDEO_ID);
    // Discovery counts as one rescued-cat increment only the first time
    // (the rescued-cat health pickups keep counting on their own).
    if (first) rememberCatRescued();
    set({ discovered: true, open: true });
  },
  close: () => set({ open: false }),
}));
