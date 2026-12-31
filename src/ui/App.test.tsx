import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";

/**
 * Phaser checks `window.CanvasRenderingContext2D` when the module loads
 * (jsdom 31 + @napi-rs/canvas give a working getContext but not the global
 * class), so expose it before importing anything that pulls Phaser.
 */
const w = window as unknown as Record<string, unknown>;
if (w.CanvasRenderingContext2D === undefined) {
  w.CanvasRenderingContext2D = createCanvas(1, 1).getContext("2d").constructor;
}

// Imported AFTER the global is in place: App statically imports GameCanvas.
const App = (await import("../App")).default;
const { useGameStore } = await import("../stores/gameStore");
const { useScoresStore } = await import("../stores/scoresStore");
const { useSettingsStore } = await import("../stores/settingsStore");
const { useClimateStore } = await import("../stores/climateStore");

describe("App phase routing and accessibility", () => {
  beforeEach(() => {
    localStorage.clear();
    useScoresStore.getState().clear();
    useSettingsStore.getState().reset();
    // `recordedRun` reset: the auto-save guard persists across tests otherwise.
    useGameStore.setState({
      phase: "menu",
      life: 100,
      maxLife: 100,
      ammo: 50,
      score: 0,
      wave: 1,
      recordedRun: null,
    });
  });

  it("renders the start menu with title and Start button", () => {
    render(<App />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("adnroseus")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
  });

  it("starts the intro with the Start button, and the run after it", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(useGameStore.getState().phase).toBe("intro");
    expect(screen.getByTestId("video-player")).toBeInTheDocument();
    // Finishing the intro sequence starts the fresh run. The opening intro
    // shows only acts 1 and 2 (act 3 plays at game over): skip both.
    fireEvent.click(screen.getByTestId("video-skip"));
    await screen.findByText("Acto II — Invasión marina");
    fireEvent.click(screen.getByTestId("video-skip"));
    await waitFor(() => expect(useGameStore.getState().phase).toBe("playing"));
  });

  it("aborts the intro with Escape back to the menu", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(useGameStore.getState().phase).toBe("intro");
    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" }));
    expect(useGameStore.getState().phase).toBe("menu");
    expect(screen.queryByTestId("video-player")).not.toBeInTheDocument();
  });

  it("pauses with Escape and resumes with Escape", () => {
    render(<App />);
    useGameStore.setState({ phase: "playing" });
    expect(screen.queryByText("Pausa")).not.toBeInTheDocument(); // no pause menu yet

    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" }));
    expect(useGameStore.getState().phase).toBe("paused");
    expect(screen.getByText("Pausa")).toBeInTheDocument();

    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" }));
    expect(useGameStore.getState().phase).toBe("playing");
  });

  it("closes an open field log with Escape without pausing the game", () => {
    render(<App />);
    useGameStore.setState({ phase: "playing" });
    act(() => {
      useGameStore.getState().setReadingLog(true);
      useClimateStore.getState().openLog("vents");
    });

    expect(screen.getByTestId("climate-log-overlay")).toBeInTheDocument();

    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" }));
    expect(useClimateStore.getState().openLogId).toBeNull();
    expect(useGameStore.getState().readingLog).toBe(false);
    // The run is still going: Escape closed the log, it did not open pause.
    expect(useGameStore.getState().phase).toBe("playing");
    expect(screen.queryByText("Pausa")).not.toBeInTheDocument();
  });

  it("auto-saves the score to the leaderboard on game over (direct set keeps tests simple)", () => {
    useGameStore.setState({ phase: "gameOver", score: 350, wave: 3 });
    render(<App />);
    expect(screen.getAllByText("Game over").length).toBeGreaterThan(0);
    expect(useScoresStore.getState().entries.some((e) => e.score === 350 && e.wave === 3)).toBe(
      true,
    );
  });

  it("applies high-contrast and reduce-motion classes from settings", () => {
    useSettingsStore.setState({ highContrast: true, reduceMotion: true });
    const { container } = render(<App />);
    const main = container.querySelector("main");
    expect(main?.classList.contains("high-contrast")).toBe(true);
    expect(main?.classList.contains("reduce-motion")).toBe(true);
  });

  it("traps Tab focus inside the pause menu (last wraps to first)", () => {
    useGameStore.setState({ phase: "paused" });
    render(<App />);
    const dialog = screen.getByRole("dialog");
    const buttons = [...dialog.querySelectorAll("button")];
    buttons[buttons.length - 1].focus(); // "Menú principal"
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]); // "Reanudar"
  });

  it("shows the act-3 video when the player dies, then the score screen", async () => {
    render(<App />);
    useGameStore.setState({ phase: "playing", score: 350, wave: 3 });
    act(() => {
      useGameStore.getState().takeDamage(200); // dies -> intro with act 3
    });
    expect(useGameStore.getState().phase).toBe("intro");
    expect(useGameStore.getState().introMode).toBe("gameover");
    await screen.findByText("Acto III — Amenaza terrestre");
    // The run is already recorded (score survives the score screen).
    expect(useScoresStore.getState().entries.some((e) => e.score === 350)).toBe(true);
    // Skipping the cinematic leads to the score screen with the score intact.
    fireEvent.click(screen.getByTestId("video-skip"));
    await waitFor(() => expect(useGameStore.getState().phase).toBe("gameOver"));
    expect(useGameStore.getState().score).toBe(350);
  });

  it("snapshots the run when pausing and clears it on game over", () => {
    useGameStore.setState({ phase: "playing", score: 120, wave: 2, life: 80, ammo: 33 });
    render(<App />);
    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" })); // pause
    const saved = JSON.parse(localStorage.getItem("adnroseus-saved-run") ?? "null");
    expect(saved).toEqual({ wave: 2, score: 120, life: 80, ammo: 33 });

    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" })); // resume
    act(() => {
      useGameStore.getState().takeDamage(200); // dies while playing -> intro (act 3)
    });
    expect(localStorage.getItem("adnroseus-saved-run")).toBeNull();
  });

  it("keeps the game functional offline (remote submission marked failed)", () => {
    useGameStore.setState({ phase: "gameOver", score: 90, wave: 1 });
    render(<App />);
    // No VITE_POCKETBASE_URL in tests: leaving the game-over screen submits
    // best-effort, degrades to "failed", and the local entry stays.
    fireEvent.click(screen.getByRole("button", { name: "Menú principal" }));
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().entries.some((e) => e.score === 90)).toBe(true);
  });
});
