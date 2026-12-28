import { beforeEach, describe, expect, it } from "vitest";
import { canTransition, useGameStore } from "./gameStore";

describe("canTransition", () => {
  it("allows only legal phase transitions", () => {
    expect(canTransition("menu", "playing")).toBe(true);
    expect(canTransition("playing", "paused")).toBe(true);
    expect(canTransition("paused", "playing")).toBe(true);
    expect(canTransition("playing", "gameOver")).toBe(true);
    expect(canTransition("gameOver", "playing")).toBe(true);
    expect(canTransition("gameOver", "menu")).toBe(true);

    expect(canTransition("menu", "paused")).toBe(false);
    expect(canTransition("menu", "gameOver")).toBe(false);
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

  it("takeDamage clamps at 0 and triggers gameOver", () => {
    useGameStore.getState().start();
    useGameStore.getState().takeDamage(150);
    const s = useGameStore.getState();
    expect(s.life).toBe(0);
    expect(s.phase).toBe("gameOver");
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
});
