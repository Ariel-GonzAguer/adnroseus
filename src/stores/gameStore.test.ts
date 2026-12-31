import { beforeEach, describe, expect, it } from "vitest";
import { canTransition, useGameStore } from "./gameStore";
import { introClips, startClips } from "../content/lore";

describe("canTransition", () => {
  it("allows only legal phase transitions", () => {
    expect(canTransition("menu", "intro")).toBe(true);
    expect(canTransition("menu", "playing")).toBe(true);
    expect(canTransition("intro", "playing")).toBe(true);
    expect(canTransition("intro", "menu")).toBe(true);
    expect(canTransition("playing", "paused")).toBe(true);
    expect(canTransition("paused", "playing")).toBe(true);
    expect(canTransition("playing", "gameOver")).toBe(true);
    expect(canTransition("gameOver", "intro")).toBe(true);
    expect(canTransition("gameOver", "playing")).toBe(true);
    expect(canTransition("gameOver", "menu")).toBe(true);

    expect(canTransition("menu", "paused")).toBe(false);
    expect(canTransition("menu", "gameOver")).toBe(false);
    expect(canTransition("intro", "paused")).toBe(false);
    expect(canTransition("intro", "gameOver")).toBe(false);
    expect(canTransition("paused", "gameOver")).toBe(false);
    expect(canTransition("gameOver", "paused")).toBe(false);
  });
});

describe("useGameStore", () => {
  beforeEach(() => {
    useGameStore.setState({
      phase: "menu",
      life: 100,
      maxLife: 100,
      ammo: 50,
      score: 0,
    });
  });

  it("starts in the menu with initial vitals", () => {
    const s = useGameStore.getState();
    expect(s.phase).toBe("menu");
    expect(s.life).toBe(100);
    expect(s.ammo).toBe(50);
    expect(s.score).toBe(0);
  });

  it("start moves menu -> playing and resets vitals", () => {
    useGameStore.getState().start();
    expect(useGameStore.getState().phase).toBe("playing");

    // End a run, then restart: vitals are reset.
    useGameStore.getState().takeDamage(40);
    useGameStore.getState().gameOver();
    expect(useGameStore.getState().phase).toBe("gameOver");
    useGameStore.getState().start();
    const s = useGameStore.getState();
    expect(s.phase).toBe("playing");
    expect(s.life).toBe(100);
    expect(s.score).toBe(0);
  });

  it("pause and resume only work between playing and paused", () => {
    // From menu: pause is a no-op.
    useGameStore.getState().pause();
    expect(useGameStore.getState().phase).toBe("menu");

    useGameStore.getState().start();
    useGameStore.getState().pause();
    expect(useGameStore.getState().phase).toBe("paused");
    useGameStore.getState().resume();
    expect(useGameStore.getState().phase).toBe("playing");
  });

  it("ignores vitals actions when not playing", () => {
    useGameStore.getState().takeDamage(10);
    expect(useGameStore.getState().life).toBe(100);

    useGameStore.getState().start();
    useGameStore.getState().pause();
    useGameStore.getState().takeDamage(10);
    expect(useGameStore.getState().life).toBe(100);
  });

  it("takeDamage clamps at 0 and leads to the act-3 intro before gameOver", () => {
    useGameStore.getState().start();
    useGameStore.getState().takeDamage(150);
    const s = useGameStore.getState();
    expect(s.life).toBe(0);
    // Death plays the terrestrial-threat cinematic first (introMode gameover),
    // then the score screen (finishIntro -> gameOver).
    expect(s.phase).toBe("intro");
    expect(s.introMode).toBe("gameover");
    s.finishIntro();
    const after = useGameStore.getState();
    expect(after.phase).toBe("gameOver");
    expect(after.score).toBe(0); // fresh INITIAL vitals; score/wave restored below
    expect(after.wave).toBe(1);
  });

  it("heal clamps at maxLife", () => {
    useGameStore.getState().start();
    useGameStore.getState().takeDamage(30);
    useGameStore.getState().heal(999);
    expect(useGameStore.getState().life).toBe(100);
  });

  it("spendAmmo decrements and fails at 0", () => {
    useGameStore.getState().start();
    expect(useGameStore.getState().spendAmmo()).toBe(true);
    expect(useGameStore.getState().ammo).toBe(49);

    useGameStore.setState({ ammo: 0 });
    expect(useGameStore.getState().spendAmmo()).toBe(false);
    expect(useGameStore.getState().ammo).toBe(0);
  });

  it("addAmmo caps at 999 and addScore only counts positive points while playing", () => {
    useGameStore.getState().start();
    useGameStore.getState().addAmmo(10000);
    expect(useGameStore.getState().ammo).toBe(999);

    useGameStore.getState().addScore(100);
    useGameStore.getState().addScore(-50);
    expect(useGameStore.getState().score).toBe(100);
  });

  it("playIntro moves menu -> intro and resets vitals; finishIntro starts a fresh run", () => {
    useGameStore.setState({ score: 999, wave: 5, life: 12 });
    useGameStore.getState().playIntro();
    expect(useGameStore.getState().phase).toBe("intro");
    expect(useGameStore.getState().score).toBe(0); // fresh run prepared

    useGameStore.getState().finishIntro();
    const s = useGameStore.getState();
    expect(s.phase).toBe("playing");
    expect(s.life).toBe(100);
    expect(s.score).toBe(0);
    expect(s.wave).toBe(1);
  });

  it("playIntro from gameOver keeps score, finishIntro returns to the game-over screen", () => {
    useGameStore.setState({ phase: "gameOver", score: 700, wave: 4 });
    useGameStore.getState().playIntro("gameover");
    expect(useGameStore.getState().phase).toBe("intro");
    expect(useGameStore.getState().introMode).toBe("gameover");
    expect(useGameStore.getState().score).toBe(700); // game-over screen keeps its score

    // The game-over act ends: back to the game-over screen, not a new run.
    useGameStore.getState().finishIntro();
    const s = useGameStore.getState();
    expect(s.phase).toBe("gameOver");
    expect(s.score).toBe(700);
    expect(s.wave).toBe(4);
  });

  it("the gameover intro plays only act 3, the start intro only acts 1-2", () => {
    expect(startClips().map((c) => c.id)).toEqual(["acto-1", "acto-2"]);
    expect(introClips.map((c) => c.id)).toEqual(["acto-1", "acto-2", "acto-3"]);
  });

  it("abortIntro returns to the menu without starting a run", () => {
    useGameStore.getState().playIntro();
    useGameStore.getState().abortIntro();
    expect(useGameStore.getState().phase).toBe("menu");
    expect(useGameStore.getState().life).toBe(100);
  });

  it("the grl66 cheat grants maxLife 160 for the next started run only", () => {
    useGameStore.getState().armCheat();
    useGameStore.getState().playIntro();
    useGameStore.getState().finishIntro();
    let s = useGameStore.getState();
    expect(s.maxLife).toBe(160);
    expect(s.life).toBe(160);

    // Cheats are one-shot: the next run is back to normal.
    useGameStore.getState().gameOver();
    useGameStore.getState().playIntro();
    useGameStore.getState().finishIntro();
    s = useGameStore.getState();
    expect(s.maxLife).toBe(100);
    expect(s.life).toBe(100);
  });

  it("the cheat does not survive a page reload (fresh store state is clean)", () => {
    // Direct state set mimics a fresh module load: no cheat armed.
    useGameStore.setState({ phase: "menu", cheatLife: false });
    useGameStore.getState().start();
    expect(useGameStore.getState().maxLife).toBe(100);
  });

  it("start() honors an armed cheat without the intro too", () => {
    useGameStore.getState().armCheat();
    useGameStore.getState().start();
    const s = useGameStore.getState();
    expect(s.phase).toBe("playing");
    expect(s.maxLife).toBe(160);
    expect(s.life).toBe(160);
    expect(useGameStore.getState().cheatLife).toBe(false);
  });
});
