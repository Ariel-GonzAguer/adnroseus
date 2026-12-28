import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { useGameStore } from "../stores/gameStore";
/**
 * Phaser checks `window.CanvasRenderingContext2D` when the module loads to
 * detect canvas support (jsdom 31 + @napi-rs/canvas provide a working
 * getContext but not the global class), so we expose the real class from
 * @napi-rs/canvas before importing Phaser anywhere.
 */
const w = window as unknown as Record<string, unknown>;
if (w.CanvasRenderingContext2D === undefined) {
  w.CanvasRenderingContext2D = createCanvas(1, 1).getContext("2d").constructor;
}

// Imported AFTER the global is in place: Phaser reads it at import time.
const { GameCanvas } = await import("./GameCanvas");

describe("GameCanvas smoke test", () => {
  beforeEach(() => {
    useGameStore.setState({ phase: "playing", life: 100, maxLife: 100, ammo: 50, score: 0 });
  });

  it("mounts the Phaser canvas without crashing", () => {
    const { unmount } = render(<GameCanvas />);
    expect(document.querySelector("canvas")).toBeTruthy();
    unmount();
  });

  it("pauses the game when the window loses focus", () => {
    render(<GameCanvas />);
    expect(useGameStore.getState().phase).toBe("playing");
    window.dispatchEvent(new window.FocusEvent("blur"));
    expect(useGameStore.getState().phase).toBe("paused");
  });
});
