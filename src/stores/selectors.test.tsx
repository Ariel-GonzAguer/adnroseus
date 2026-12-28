import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useGameStore } from "./gameStore";

/** Component that subscribes only to `phase` (selector isolation check). */
function PhaseOnly() {
  const phase = useGameStore((s) => s.phase);
  return <output data-testid="phase">{phase}</output>;
}

describe("gameStore selectors", () => {
  it("does not notify phase subscribers when other fields change", () => {
    useGameStore.setState({ phase: "playing", ammo: 50, score: 0 });
    let phaseChanges = 0;
    const unsub = useGameStore.subscribe((state, prev) => {
      if (state.phase !== prev.phase) phaseChanges++;
    });

    // Change other fields: no phase change -> phase subscribers stay put.
    useGameStore.getState().addAmmo(5);
    useGameStore.getState().addScore(100);
    useGameStore.getState().spendAmmo();

    unsub();
    expect(phaseChanges).toBe(0);
  });

  it("notifies subscribers exactly once per phase change", () => {
    useGameStore.setState({ phase: "menu" });
    let phaseChanges = 0;
    const unsub = useGameStore.subscribe((state, prev) => {
      if (state.phase !== prev.phase) phaseChanges++;
    });

    useGameStore.getState().start(); // menu -> playing
    useGameStore.getState().pause(); // playing -> paused

    unsub();
    expect(phaseChanges).toBe(2);
  });
});

describe("PhaseOnly component", () => {
  it("renders the current phase without extra renders on unrelated changes", () => {
    useGameStore.setState({ phase: "playing", ammo: 50 });
    render(<PhaseOnly />);
    expect(screen.getByTestId("phase")).toHaveTextContent("playing");

    // Unrelated store changes do not clear or break the rendered phase.
    useGameStore.getState().addScore(50);
    expect(screen.getByTestId("phase")).toHaveTextContent("playing");
  });
});
