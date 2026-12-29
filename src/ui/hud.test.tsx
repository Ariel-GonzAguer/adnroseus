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

  it("shows the ocean stress meter with pH and temperature anomaly (REQ-047)", () => {
    render(<Hud />);
    const meter = screen.getByTestId("hud-climate");
    expect(meter).toHaveTextContent("pH 8.1");
    expect(meter).toHaveTextContent("+0.0 °C");
    expect(meter).toHaveAttribute(
      "aria-label",
      "Estrés oceánico: pH 8.1, anomalía térmica 0.0 grados Celsius",
    );
    // Static AA token shared with the rest of the HUD: no animation classes.
    expect(meter).toHaveClass("text-bio-300/70");
  });

  it("derives the meter from the wave: wave 10 saturates pH and anomaly", () => {
    useGameStore.setState({ wave: 10 });
    render(<Hud />);
    const meter = screen.getByTestId("hud-climate");
    expect(meter).toHaveTextContent("pH 7.7");
    expect(meter).toHaveTextContent("+2.0 °C");
  });

  it("hides the accelerated-mutation hint on low waves (waves 1-2)", () => {
    useGameStore.setState({ wave: 1 });
    render(<Hud />);
    expect(screen.queryByTestId("hud-stress-hint")).not.toBeInTheDocument();
  });

  it("announces the accelerated mutation once climate pressure kicks in (REQ-048)", () => {
    useGameStore.setState({ wave: 9 });
    render(<Hud />);
    const hint = screen.getByTestId("hud-stress-hint");
    expect(hint).toHaveTextContent("Mutación acelerada por oleada");
    expect(hint.className).toContain("text-sanguis-400");
  });

  it("shows the same meter after restoring a saved run at wave N (REQ-047)", () => {
    useGameStore.setState({ wave: 7 });
    const { unmount } = render(<Hud />);
    const playedToSeven = screen.getByTestId("hud-climate").textContent;
    unmount();

    // Real "Continuar (wave 7)" flow: from the menu, restore() writes the
    // saved wave straight into the store (gameStore.restore).
    useGameStore.setState({ phase: "menu", wave: 2 });
    useGameStore.getState().restore({ wave: 7, score: 500, life: 80, ammo: 20 });
    render(<Hud />);
    expect(useGameStore.getState().wave).toBe(7);
    expect(screen.getByTestId("hud-climate").textContent).toBe(playedToSeven);
  });
});
