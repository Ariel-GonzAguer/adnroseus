import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { GameOverMenu, PauseMenu, StartMenu } from "./menus";
import { useGameStore } from "../stores/gameStore";
import { useScoresStore } from "../stores/scoresStore";
import { saveLocalRun } from "../services/savedRun";

describe("StartMenu", () => {
  it("shows the leaderboard panel (local source, empty state)", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.getByRole("heading", { name: "Leaderboard" })).toBeInTheDocument();
    expect(screen.getByTestId("leaderboard-source")).toHaveTextContent("Top local");
    expect(screen.getByText(/Todavía no hay partidas/)).toBeInTheDocument();
  });

  it("offers Continuar when there is a saved run", () => {
    saveLocalRun({ wave: 3, score: 250, life: 70, ammo: 20 });
    render(<StartMenu onOpenSettings={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    const s = useGameStore.getState();
    expect(s.phase).toBe("playing");
    expect(s.wave).toBe(3);
    expect(s.score).toBe(250);
    expect(s.life).toBe(70);
    expect(s.ammo).toBe(20);
  });

  it("lists saved runs with position, name and score", () => {
    useScoresStore.getState().addEntry({ score: 500, wave: 4, name: "Ariel" });
    render(<StartMenu onOpenSettings={() => {}} />);
    const list = screen.getByRole("list");
    expect(list).toBeInTheDocument();
    expect(list.textContent).toContain("1. Ariel");
    expect(list.textContent).toContain("500 pts · wave 4");
  });

  it("shows the app version and the Gato Rojo Lab credit with link", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("app-version")).toHaveTextContent(/^v\d+\.\d+\.\d+$/);
    const link = screen.getByRole("link", { name: "Gato Rojo Lab" });
    expect(link).toHaveAttribute("href", "https://gatorojolab.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });
});

describe("PauseMenu", () => {
  it("shows the app version", () => {
    render(<PauseMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("pause-version")).toHaveTextContent(/^v\d+\.\d+\.\d+$/);
  });
});

describe("GameOverMenu", () => {
  beforeEach(() => {
    useScoresStore.getState().clear();
    useScoresStore.setState({ remoteStatus: "idle" });
  });

  it("shows the remote submission status", () => {
    useGameStore.setState({ score: 700, wave: 5 });
    const { rerender } = render(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.queryByTestId("remote-status")?.textContent).toBe("");

    useScoresStore.setState({ remoteStatus: "failed" });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("remote-status")).toHaveTextContent("Sin conexión");

    useScoresStore.setState({ remoteStatus: "sent" });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("remote-status")).toHaveTextContent("leaderboard global");
  });

  it("submits remotely with the typed name when it is confirmed", () => {
    useGameStore.setState({ phase: "gameOver", score: 500, wave: 4 });
    useScoresStore.getState().addEntry({ score: 500, wave: 4 }); // App effect would do this
    render(<GameOverMenu onOpenSettings={() => {}} />);
    fireEvent.input(screen.getByLabelText("Tu nombre para el leaderboard"), {
      target: { value: "Ariel" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nombre" }));
    expect(useScoresStore.getState().entries[0]?.name).toBe("Ariel");
    // Submission attempted (no backend configured in tests -> failed, not idle).
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
  });

  it("does not re-submit while sent or sending, but allows retry after failure", () => {
    useGameStore.setState({ phase: "gameOver", score: 500, wave: 4 });
    useScoresStore.getState().addEntry({ score: 500, wave: 4 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    const nameInput = screen.getByLabelText("Tu nombre para el leaderboard");
    const saveButton = screen.getByRole("button", { name: "Guardar nombre" });

    useScoresStore.setState({ remoteStatus: "sent" });
    fireEvent.input(nameInput, { target: { value: "Ariel" } });
    fireEvent.click(saveButton);
    expect(useScoresStore.getState().remoteStatus).toBe("sent"); // no duplicate

    useScoresStore.setState({ remoteStatus: "failed" });
    fireEvent.click(saveButton);
    expect(useScoresStore.getState().remoteStatus).toBe("failed"); // retried
  });

  it("flushes a pending submission when leaving via Reintentar", () => {
    useGameStore.setState({ phase: "gameOver", score: 60, wave: 1 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    expect(useScoresStore.getState().remoteStatus).toBe("idle");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useGameStore.getState().phase).toBe("playing");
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
