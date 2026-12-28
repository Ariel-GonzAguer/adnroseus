import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { GameOverMenu, PauseMenu, StartMenu } from "./menus";
import { useGameStore } from "../stores/gameStore";
import { useScoresStore } from "../stores/scoresStore";

describe("StartMenu", () => {
  it("shows the leaderboard panel (empty state)", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.getByText("Leaderboard local")).toBeInTheDocument();
    expect(screen.getByText(/Todavía no hay partidas/)).toBeInTheDocument();
  });

  it("lists saved runs with position, name and score", () => {
    useScoresStore.getState().addEntry({ score: 500, wave: 4, name: "Ariel" });
    render(<StartMenu onOpenSettings={() => {}} />);
    const list = screen.getByRole("list");
    expect(list).toBeInTheDocument();
    expect(list.textContent).toContain("1. Ariel");
    expect(list.textContent).toContain("500 pts · wave 4");
  });
});

describe("GameOverMenu", () => {
  beforeEach(() => {
    useScoresStore.getState().clear();
  });

  it("shows the final score and wave", () => {
    useGameStore.setState({ score: 700, wave: 5 });
    const { container } = render(<GameOverMenu onOpenSettings={() => {}} />);
    expect(container.textContent).toContain("700");
    expect(container.textContent).toContain("Wave 5");
  });

  it("saves an optional player name into the latest leaderboard entry", () => {
    useScoresStore.getState().addEntry({ score: 700, wave: 5 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    fireEvent.change(screen.getByLabelText(/Tu nombre para el leaderboard/), {
      target: { value: "Ariel" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nombre" }));
    const named = useScoresStore.getState().entries.filter((e) => e.name === "Ariel");
    expect(named).toHaveLength(1);
    expect(named[0].score).toBe(700);
  });
});

describe("PauseMenu", () => {
  it("offers resume, settings and menu actions", () => {
    render(<PauseMenu onOpenSettings={() => {}} />);
    expect(screen.getByRole("button", { name: "Reanudar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ajustes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menú principal" })).toBeInTheDocument();
  });
});
