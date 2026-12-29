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
      mutations: 0,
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

  it("hides the mutation indicator while no organism has mutated", () => {
    render(<Hud />);
    expect(screen.queryByTestId("hud-mutations")).not.toBeInTheDocument();
  });

  it("shows the highest mutation count with sanguis accent", () => {
    useGameStore.setState({ mutations: 2 });
    render(<Hud />);
    const mut = screen.getByTestId("hud-mutations");
    expect(mut).toHaveTextContent("Mut 2");
    expect(mut.className).toContain("text-sanguis-400");
  });

  it("marks critical health with aria-live assertive and sanguis color", () => {
    useGameStore.setState({ life: 20 });
    render(<Hud />);
    const critical = screen.getByText("20%");
    expect(critical).toHaveAttribute("aria-live", "assertive");
    expect(critical.className).toContain("text-sanguis-400");
  });

  it("does not announce when health is high", () => {
    useGameStore.setState({ life: 80 });
    render(<Hud />);
    const pct = screen.getByText("80%");
    expect(pct).toHaveAttribute("aria-live", "off");
    expect(pct.className).not.toContain("text-sanguis-400");
  });

  it("does not capture mouse events", () => {
    render(<Hud />);
    expect(screen.getByTestId("hud").className).toContain("pointer-events-none");
  });
});
