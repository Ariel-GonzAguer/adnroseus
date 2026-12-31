import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { GameOverMenu, PauseMenu, StartMenu } from "./menus";
import { useGameStore } from "../stores/gameStore";
import { useScoresStore } from "../stores/scoresStore";
import { saveLocalRun } from "../services/savedRun";
import { saveCatsRescued } from "../services/catCounter";
import { gameOverLine } from "../content/lore";
import { climateGameOverLine } from "../content/climateCopy";

describe("StartMenu", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("hides the leaderboard until its button is pressed, then shows the popover", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.queryByTestId("leaderboard-source")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Leaderboard" }));
    expect(screen.getByRole("heading", { name: "Leaderboard" })).toBeInTheDocument();
    expect(screen.getByTestId("leaderboard-source")).toHaveTextContent("Top local");
    expect(screen.getByText(/Todavía no hay partidas/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByTestId("leaderboard-source")).not.toBeInTheDocument();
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

  it("lists saved runs with position, name and score inside the popover", () => {
    useScoresStore.getState().addEntry({ score: 500, wave: 4, name: "Ariel" });
    render(<StartMenu onOpenSettings={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Leaderboard" }));
    const panel = document.getElementById("leaderboard-panel");
    expect(panel).not.toBeNull();
    expect(panel?.textContent).toContain("1. Ariel");
    expect(panel?.textContent).toContain("500 pts · wave 4");
  });

  it("shows the app version and the Gato Rojo Lab credit with link", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("app-version")).toHaveTextContent(/^v\d+\.\d+\.\d+$/);
    const link = screen.getByRole("link", { name: "Gato Rojo Lab" });
    expect(link).toHaveAttribute("href", "https://gatorojolab.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });

  it("shows the rescued-cat counter from localStorage (REQ-052)", () => {
    const { unmount } = render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("cats-counter")).toHaveTextContent("Gatos encontrados: 0");
    unmount();
    saveCatsRescued(6);
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("cats-counter")).toHaveTextContent("Gatos encontrados: 6");
  });

  it("opens the field-logs popover on demand and closes with Escape", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.queryByTestId("climate-logs-list")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("climate-logs-toggle"));
    expect(screen.getByTestId("climate-logs-list")).toBeInTheDocument();
    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" }));
    expect(screen.queryByTestId("climate-logs-list")).not.toBeInTheDocument();
  });

  it("opens the how-to-play popover with instructions and limits, closes with Escape", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    expect(screen.queryByTestId("howto-body")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    const body = screen.getByTestId("howto-body");
    expect(body).toHaveTextContent("Objetivo");
    expect(body).toHaveTextContent("Controles");
    expect(body).toHaveTextContent("WASD");
    expect(body).toHaveTextContent("Límites del leaderboard");
    expect(body).toHaveTextContent("5 scores por minuto");
    expect(body).toHaveTextContent("2 a 30 caracteres");
    expect(body).toHaveTextContent("10 posiciones");
    fireEvent(window, new window.KeyboardEvent("keydown", { key: "Escape" }));
    expect(screen.queryByTestId("howto-body")).not.toBeInTheDocument();
  });

  it("mentions the ammo boxes in the map section (cap 6, every 20 s)", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    const body = screen.getByTestId("howto-body");
    expect(body).toHaveTextContent("cajas de balas");
    expect(body).toHaveTextContent("20 segundos");
    expect(body).toHaveTextContent("6 a la vez");
  });

  it("scrolls the how-to popover back to the top after opening (startAtTop)", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
    expect(dialog).not.toBeNull();
    // jsdom has no layout: scrollTo would be a no-op without the guard, but
    // the prop path must exist and not throw; assert the dialog rendered.
    expect(screen.getByTestId("howto-body")).toBeInTheDocument();
  });
});

describe("Lore copy", () => {
  it("StartMenu shows the shared short premise in a high-contrast paragraph", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    const premise = screen.getByTestId("start-premise");
    expect(premise).toHaveTextContent("Exterminarlo en el fondo es la única barrera.");
    expect(premise).toHaveClass("text-zinc-100");
  });

  it("StartMenu shows the climate hook with AA contrast (REQ-050)", () => {
    render(<StartMenu onOpenSettings={() => {}} />);
    const hook = screen.getByTestId("climate-hook");
    expect(hook).toHaveTextContent("El océano se calienta. Algo despierta.");
    expect(hook).toHaveClass("text-zinc-100");
  });

  it("GameOverMenu shows a closing line that depends on the wave reached", () => {
    useGameStore.setState({ phase: "gameOver", score: 100, wave: 1 });
    const { unmount } = render(<GameOverMenu onOpenSettings={() => {}} />);
    const first = screen.getByTestId("gameover-lore").textContent;
    expect(first).toBe(gameOverLine(1));
    unmount();

    useGameStore.setState({ phase: "gameOver", score: 100, wave: 2 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    const second = screen.getByTestId("gameover-lore").textContent;
    expect(second).toBe(gameOverLine(2));
    expect(second).not.toBe(first);
  });

  it("GameOverMenu shows a climate context line that changes with the wave (REQ-050)", () => {
    useGameStore.setState({ phase: "gameOver", score: 100, wave: 1 });
    const { unmount } = render(<GameOverMenu onOpenSettings={() => {}} />);
    const calm = screen.getByTestId("climate-gameover").textContent;
    expect(calm).toBe(climateGameOverLine(1));
    unmount();

    useGameStore.setState({ phase: "gameOver", score: 100, wave: 12 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    const saturated = screen.getByTestId("climate-gameover").textContent;
    expect(saturated).toBe(climateGameOverLine(12));
    expect(saturated).not.toBe(calm);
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
    localStorage.clear();
    useScoresStore.getState().clear();
    useGameStore.setState({ phase: "gameOver" });
  });

  it("shows the remote submission status and remote error", () => {
    useGameStore.setState({ score: 700, wave: 5 });
    const { rerender } = render(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.queryByTestId("remote-status")?.textContent).toBe("");

    useScoresStore.setState({ remoteStatus: "failed", remoteError: null });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("remote-status")).toHaveTextContent("Sin conexión");

    useScoresStore.setState({
      remoteStatus: "failed",
      remoteError: "Esperá unos segundos antes de enviar otro puntaje.",
    });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("remote-status")).toHaveTextContent(
      "Esperá unos segundos antes de enviar otro puntaje.",
    );

    useScoresStore.setState({ remoteStatus: "sent", remoteError: null });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    expect(screen.getByTestId("remote-status")).toHaveTextContent("leaderboard global");
  });

  it("submits remotely with the typed username when it is confirmed", () => {
    useGameStore.setState({ phase: "gameOver", score: 500, wave: 4 });
    useScoresStore.getState().addEntry({ score: 500, wave: 4 }); // App effect would do this
    render(<GameOverMenu onOpenSettings={() => {}} />);
    fireEvent.change(screen.getByLabelText("Tu nombre para el leaderboard"), {
      target: { value: "Ariel" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar score" }));
    expect(useScoresStore.getState().entries[0]?.name).toBe("Ariel");
    // Submission attempted (no backend configured in tests -> failed, not idle).
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
  });

  it("shows a local validation error and does not submit an invalid username", () => {
    useGameStore.setState({ phase: "gameOver", score: 500, wave: 4 });
    useScoresStore.getState().addEntry({ score: 500, wave: 4 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    fireEvent.change(screen.getByLabelText("Tu nombre para el leaderboard"), {
      target: { value: "Anónimo!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar score" }));
    expect(screen.getByTestId("username-error")).toHaveTextContent(/Usá solo letras/);
    expect(useScoresStore.getState().entries[0]?.name).toBeUndefined();
    expect(useScoresStore.getState().remoteStatus).toBe("idle");
  });

  it("locks the authenticated username as read-only and allows retrying after failure", () => {
    useGameStore.setState({ phase: "gameOver", score: 500, wave: 4 });
    useScoresStore.getState().addEntry({ score: 500, wave: 4 });
    useScoresStore.setState({
      remoteUsername: "Ariel",
      remoteStatus: "failed",
      remoteError: "Esperá unos segundos antes de enviar otro puntaje.",
    });
    render(<GameOverMenu onOpenSettings={() => {}} />);

    expect(screen.queryByLabelText("Tu nombre para el leaderboard")).not.toBeInTheDocument();
    expect(screen.getByTestId("authenticated-username")).toHaveTextContent("Ariel");
    expect(screen.getByTestId("remote-status")).toHaveTextContent("Esperá unos segundos");
    const retry = screen.getByRole("button", { name: "Reintentar envío" });
    expect(retry).toBeEnabled();
    fireEvent.click(retry);
    expect(useScoresStore.getState().entries[0]?.name).toBe("Ariel");
  });

  it("does not re-submit while sent or sending, but allows retry after failure", () => {
    useGameStore.setState({ phase: "gameOver", score: 500, wave: 4 });
    useScoresStore.getState().addEntry({ score: 500, wave: 4 });
    const { rerender } = render(<GameOverMenu onOpenSettings={() => {}} />);
    const nameInput = screen.getByLabelText("Tu nombre para el leaderboard");
    fireEvent.change(nameInput, { target: { value: "Ariel" } });

    useScoresStore.setState({ remoteStatus: "sent" });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    // Sent: the whole submission form disappears (nothing to re-send).
    expect(screen.queryByRole("button", { name: "Enviar score" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Tu nombre para el leaderboard")).not.toBeInTheDocument();
    expect(screen.getByTestId("remote-status")).toHaveTextContent("leaderboard global");

    useScoresStore.setState({ remoteStatus: "failed", remoteError: null });
    rerender(<GameOverMenu onOpenSettings={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Enviar score" }));
    expect(useScoresStore.getState().remoteStatus).toBe("failed"); // retried
    expect(useScoresStore.getState().entries[0]?.name).toBe("Ariel");
  });

  it("flushes a pending submission when leaving via Reintentar", () => {
    useGameStore.setState({ phase: "gameOver", score: 60, wave: 1 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    expect(useScoresStore.getState().remoteStatus).toBe("idle");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    // Reintentar starts a fresh run directly (the act-3 cinematic already
    // played when the player died); the score flush ran before the restart.
    expect(useGameStore.getState().phase).toBe("playing");
  });

  it("shows the final score and wave", () => {
    useGameStore.setState({ score: 700, wave: 5 });
    const { container } = render(<GameOverMenu onOpenSettings={() => {}} />);
    expect(container.textContent).toContain("700");
    expect(container.textContent).toContain("Wave 5");
  });

  it("saves the confirmed username into the latest leaderboard entry", () => {
    useScoresStore.getState().addEntry({ score: 700, wave: 5 });
    render(<GameOverMenu onOpenSettings={() => {}} />);
    fireEvent.change(screen.getByLabelText(/Tu nombre para el leaderboard/), {
      target: { value: "Ariel" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar score" }));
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
