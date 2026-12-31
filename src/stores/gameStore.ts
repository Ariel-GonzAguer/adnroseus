import { create } from "zustand";
import { CHEAT_MAX_LIFE } from "../game/cheatCode";

/** Screen phases of a run. */
export type GamePhase = "menu" | "intro" | "playing" | "paused" | "gameOver";

/** Player vitals and score for the current run. */
export interface GameState {
  phase: GamePhase;
  /** Player hit points, 0..maxLife. */
  life: number;
  /** Player max hit points for the current run. */
  maxLife: number;
  /** Current ammo, 0 = out of ammo. */
  ammo: number;
  /** Score of the current run. */
  score: number;
  /** Current wave number, starting at 1. */
  wave: number;
  /** Highest mutation count among living organisms (0 = none mutated). */
  mutations: number;
  /** True while a field-log dialog is open: the engine freezes updates. */
  readingLog: boolean;
  /** Start a new run from the menu or game-over screen. */
  start: () => void;
  /** Restore a saved run: menu -> playing with the given vitals (Continuar). */
  restore: (saved: { wave: number; score: number; life: number; ammo: number }) => void;
  /** Pause while playing. No-op in other phases. */
  pause: () => void;
  /** Resume while paused. No-op in other phases. */
  resume: () => void;
  /** End the run (player died): playing -> gameOver. */
  gameOver: () => void;
  /** Return to the menu from anywhere. */
  toMenu: () => void;
  /** Apply damage: clamps life at 0 and triggers gameOver at 0. */
  takeDamage: (amount: number) => void;
  /** Heal: clamps life at maxLife. */
  heal: (amount: number) => void;
  /** Spend one ammo round; returns false when already at 0. */
  spendAmmo: () => boolean;
  /** Add ammo, capped at 999. */
  addAmmo: (amount: number) => void;
  /** Add points to the score. */
  addScore: (points: number) => void;
  /** Set the current wave number (called by the engine on wave change). */
  setWave: (wave: number) => void;
  /** Set the highest mutation count among living organisms (called by the engine). */
  setMutations: (count: number) => void;
  /** Open/close the field-log reading mode (freezes gameplay while open). */
  setReadingLog: (reading: boolean) => void;
  /** Arm the desktop `grl66` cheat: next started run gets +60% max life. */
  armCheat: () => void;
  /** Whether the `grl66` cheat is armed for the next started run. */
  cheatLife: boolean;
  /** Which intro sequence plays: opening acts (start) or the game-over act. */
  introMode: "start" | "gameover";
  /** Score:wave key already recorded to the leaderboard this run (null = none). */
  recordedRun: string | null;
  /** Enter the intro cinematic: menu/gameOver -> intro (Start/Reintentar). */
  playIntro: (mode?: "start" | "gameover") => void;
  /** Leave the intro: gameover mode returns to the menu, start starts fresh. */
  finishIntro: () => void;
  /** Cancel the intro and go back to the menu: intro -> menu. */
  abortIntro: () => void;
}

/** Initial values of a run. */
const INITIAL = {
  life: 100,
  maxLife: 100,
  ammo: 50,
  score: 0,
  wave: 1,
  mutations: 0,
  readingLog: false,
  cheatLife: false,
  introMode: "start",
  recordedRun: null,
} as const;

/** Vitals for a fresh run, honoring the armed `grl66` cheat. */
function freshVitals(cheat: boolean): { life: number; maxLife: number } {
  const maxLife = cheat ? CHEAT_MAX_LIFE : INITIAL.maxLife;
  return { life: maxLife, maxLife };
}

/** Legal phase transitions: from -> allowed destinations. */
const TRANSITIONS: Record<GamePhase, readonly GamePhase[]> = {
  menu: ["intro", "playing"],
  intro: ["playing", "menu"],
  playing: ["paused", "intro", "gameOver", "menu"],
  paused: ["playing", "menu"],
  gameOver: ["intro", "playing", "menu"],
};

/**
 * Returns whether moving from one phase to another is legal.
 *
 * @param from Current phase.
 * @param to Target phase.
 * @returns True when the transition is allowed.
 *
 * @example
 * ```ts
 * canTransition('menu', 'playing') // true
 * canTransition('menu', 'paused') // false
 * ```
 */
export function canTransition(from: GamePhase, to: GamePhase): boolean {
  return TRANSITIONS[from].includes(to);
}

/**
 * Game state store (not persisted: a run lives in memory only).
 *
 * @example
 * ```ts
 * useGameStore.getState().start()
 * const phase = useGameStore((s) => s.phase)
 * ```
 */
export const useGameStore = create<GameState>((set, get) => {
  /** Moves to `next` only when the transition is legal. */
  function transition(next: GamePhase): boolean {
    const { phase } = get();
    if (!canTransition(phase, next)) return false;
    set({ phase: next });
    return true;
  }

  return {
    phase: "menu",
    ...INITIAL,

    start: () => {
      if (!transition("playing")) return;
      const cheat = get().cheatLife;
      set({ ...INITIAL, ...freshVitals(cheat), cheatLife: false });
    },
    restore: (saved) => {
      if (!transition("playing")) return;
      set({
        wave: Math.max(1, saved.wave),
        score: Math.max(0, saved.score),
        life: Math.min(INITIAL.maxLife, Math.max(0, saved.life)),
        ammo: Math.max(0, saved.ammo),
        readingLog: false,
      });
    },
    pause: () => transition("paused"),
    resume: () => transition("playing"),
    gameOver: () => transition("gameOver"),
    toMenu: () => {
      if (transition("menu")) set({ ...INITIAL });
    },

    takeDamage: (amount) => {
      const { phase, life, maxLife } = get();
      if (phase !== "playing" || amount <= 0) return;
      const nextLife = Math.max(0, Math.min(maxLife, life - amount));
      if (nextLife === 0) {
        // Death leads to the act-3 cinematic before the score screen. The
        // introMode and the phase change in ONE set so subscribers (App's
        // auto-save checks introMode === "gameover") see a consistent state.
        if (canTransition(phase, "intro")) {
          set({ life: 0, phase: "intro", introMode: "gameover" });
        } else if (canTransition(phase, "gameOver")) {
          set({ life: 0, phase: "gameOver" });
        }
        return;
      }
      set({ life: nextLife });
    },

    heal: (amount) => {
      const { phase, life, maxLife } = get();
      if (phase !== "playing" || amount <= 0) return;
      set({ life: Math.min(maxLife, life + amount) });
    },

    spendAmmo: () => {
      const { phase, ammo } = get();
      if (phase !== "playing" || ammo <= 0) return false;
      set({ ammo: ammo - 1 });
      return true;
    },

    addAmmo: (amount) => {
      const { phase, ammo } = get();
      if (phase !== "playing" || amount <= 0) return;
      set({ ammo: Math.min(999, ammo + amount) });
    },

    addScore: (points) => {
      const { phase, score } = get();
      if (phase !== "playing" || points <= 0) return;
      set({ score: score + points });
    },

    setWave: (wave) => {
      const { phase, wave: current } = get();
      if (phase !== "playing" || wave === current) return;
      set({ wave: Math.max(1, wave) });
    },

    setMutations: (count) => {
      const { phase, mutations } = get();
      if (phase !== "playing") return;
      const next = Math.max(0, count);
      if (next === mutations) return;
      set({ mutations: next });
    },

    setReadingLog: (reading) => {
      const { phase, readingLog } = get();
      if (phase !== "playing" || reading === readingLog) return;
      set({ readingLog: reading });
    },

    armCheat: () => set({ cheatLife: true }),

    playIntro: (mode = "start") => {
      const { phase } = get();
      if (phase === "menu" && transition("intro")) {
        // Fresh run prepared; the armed cheat survives the reset: it applies
        // to the run that starts after the intro.
        const cheat = get().cheatLife;
        set({ ...INITIAL, cheatLife: cheat, introMode: mode });
      } else if (phase === "gameOver" && transition("intro")) {
        // Replay the act-3 cinematic from the score screen (Videos list or
        // explicit request); the score stays for the return.
        set({ introMode: mode });
      }
    },

    finishIntro: () => {
      const { introMode, score, wave } = get();
      // The game-over act returns to the game-over screen with its score
      // intact; the opening acts start the fresh run.
      if (introMode === "gameover") {
        if (transition("menu")) {
          // Keep the run recorded so re-entering gameOver does not duplicate
          // the local leaderboard entry (App's auto-save guard).
          set({ ...INITIAL, phase: "gameOver", score, wave, recordedRun: `${score}:${wave}` });
        }
        return;
      }
      if (!transition("playing")) return;
      const cheat = get().cheatLife;
      set({ ...INITIAL, ...freshVitals(cheat), cheatLife: false });
    },

    abortIntro: () => transition("menu"),
  };
});
