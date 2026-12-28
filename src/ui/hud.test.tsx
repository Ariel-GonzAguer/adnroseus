import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { Hud } from "./GameCanvas";
import { useGameStore } from "../stores/gameStore";

describe("Hud", () => {
  beforeEach(() => {
    useGameStore.setState({
      phase: "playing",
      life: 100,
      maxLife: 100,
      ammo: 50,
      score: 0,
      wave: 1,
    });
  });

  it("renders life, ammo and score from the store", () => {
    render(<Hud />);
    expect(screen.getByTestId("hud")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("renders the current wave", () => {
    useGameStore.setState({ wave: 3 });
    render(<Hud />);
    expect(screen.getByText("Wave 3")).toBeInTheDocument();
  });

  it("marks critical health with aria-live assertive and red color", () => {
    useGameStore.setState({ life: 20 });
    render(<Hud />);
    const critical = screen.getByText("20%");
    expect(critical).toHaveAttribute("aria-live", "assertive");
    expect(critical.className).toContain("text-red-400");
  });

  it("does not announce when health is high", () => {
    useGameStore.setState({ life: 80 });
    render(<Hud />);
    const pct = screen.getByText("80%");
    expect(pct).toHaveAttribute("aria-live", "off");
    expect(pct.className).not.toContain("text-red-400");
  });

  it("does not capture mouse events", () => {
    render(<Hud />);
    expect(screen.getByTestId("hud").className).toContain("pointer-events-none");
  });
});
