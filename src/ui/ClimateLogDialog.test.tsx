/**
 * UI tests for the climate field logs (REQ-049): pickup dialog accessibility,
 * the menu list of found logs, localStorage persistence and the
 * nothing-walkable / empty-module fallbacks.
 */
import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { ClimateLogDialog, ClimateLogsButton, ClimateLogsList } from "./ClimateLogDialog";
import { CLIMATE_LOGS } from "../content/climateLogs";
import { useClimateStore } from "../stores/climateStore";
import { useGameStore } from "../stores/gameStore";
import { loadReadLogIds, saveReadLogIds, unreadLogs } from "../services/readLogs";
import { pickupSpots } from "../game/pickup";
import { buildLabMap } from "../game/map";

/** Phaser needs the real 2D context class on window before any import. */
const w = window as unknown as Record<string, unknown>;
if (w.CanvasRenderingContext2D === undefined) {
  w.CanvasRenderingContext2D = createCanvas(1, 1).getContext("2d").constructor;
}

describe("ClimateLogDialog", () => {
  beforeEach(() => {
    localStorage.clear();
    useClimateStore.setState({ readIds: [], openLogId: null });
    useGameStore.setState({ phase: "playing", readingLog: false });
  });

  it("renders nothing while no log is open", () => {
    render(<ClimateLogDialog />);
    expect(screen.queryByTestId("climate-log-overlay")).not.toBeInTheDocument();
  });

  it("shows the log title, body, cited data and an accessible source link", () => {
    useClimateStore.setState({ openLogId: "vents" });
    render(<ClimateLogDialog />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByTestId("climate-log-title")).toHaveTextContent(
      "Bitácora: Chimeneas hidrotermales",
    );
    expect(screen.getByText(/En 1977/)).toBeInTheDocument();
    const data = screen.getByTestId("climate-log-data");
    expect(data.textContent).toContain("1977");
    expect(data.textContent).toContain(">400 °C");
    const link = screen.getByRole("link", { name: /Fuente: NOAA Ocean Exploration/ });
    expect(link).toHaveAttribute("href", "https://oceanexplorer.noaa.gov/facts/hydrothermal.html");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });

  it("marks the log as read (persisted) when the pickup opens the dialog", () => {
    useClimateStore.getState().openLog("acidificacion");
    expect(useClimateStore.getState().readIds).toContain("acidificacion");
    expect(loadReadLogIds()).toContain("acidificacion");
  });

  it("closes with the Seguir button and resumes the frozen game", () => {
    useClimateStore.setState({ openLogId: "arrecifes" });
    useGameStore.setState({ readingLog: true });
    render(<ClimateLogDialog />);
    fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
    expect(useClimateStore.getState().openLogId).toBeNull();
    expect(useGameStore.getState().readingLog).toBe(false);
  });

  it("traps Tab focus inside the pickup dialog (last wraps to first)", () => {
    useClimateStore.setState({ openLogId: "vents" });
    render(<ClimateLogDialog />);
    const dialog = screen.getByRole("dialog");
    const focusables = [...dialog.querySelectorAll<HTMLElement>("a[href], button")];
    expect(focusables.length).toBeGreaterThan(1);
    // Opening the dialog already moved focus to the first focusable element.
    expect(document.activeElement).toBe(focusables[0]);
    focusables[focusables.length - 1].focus(); // "Seguir"
    fireEvent.keyDown(document.activeElement!, { key: "Tab" });
    expect(document.activeElement).toBe(focusables[0]);
  });
});

describe("ClimateLogsButton + ClimateLogsList", () => {
  beforeEach(() => {
    localStorage.clear();
    useClimateStore.setState({ readIds: [], openLogId: null });
  });

  it("button shows the collected count and opens the popover on click", () => {
    useClimateStore.setState({ readIds: ["vents", "arrecifes"] });
    let opened = 0;
    render(<ClimateLogsButton className="x" onClick={() => opened++} />);
    const button = screen.getByTestId("climate-logs-toggle");
    expect(button).toHaveTextContent("Bitácoras (2/6)");
    fireEvent.click(button);
    expect(opened).toBe(1);
  });

  it("list marks found vs missing logs (rendered inside the popover)", () => {
    useClimateStore.setState({ readIds: ["vents", "arrecifes"] });
    render(<ClimateLogsList />);
    const list = screen.getByTestId("climate-logs-list");
    expect(list.textContent).toContain("Chimeneas hidrotermales · encontrada");
    expect(list.textContent).toContain("Acidificación · sin descubrir");
  });
});

describe("readLogs persistence (REQ-049)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("round-trips read ids through localStorage", () => {
    saveReadLogIds(["vents", "acidificacion"]);
    expect(loadReadLogIds()).toEqual(["vents", "acidificacion"]);
  });

  it("degrades silently when storage throws (the game keeps running)", () => {
    const failing = {
      getItem: () => {
        throw new Error("quota");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {},
    };
    const original = window.localStorage;
    Object.defineProperty(window, "localStorage", { value: failing, configurable: true });
    try {
      expect(loadReadLogIds()).toEqual([]);
      expect(() => saveReadLogIds(["vents"])).not.toThrow();
    } finally {
      Object.defineProperty(window, "localStorage", { value: original, configurable: true });
    }
  });

  it("unreadLogs handles an empty module and read ids", () => {
    expect(unreadLogs(CLIMATE_LOGS, ["vents"]).map((l) => l.id)).toEqual([
      "acidificacion",
      "arrecifes",
      "calor-oxigeno",
      "adn-atcg",
      "avisos",
    ]);
    expect(unreadLogs([], ["vents"])).toEqual([]);
  });

  it("an empty or fully-read module yields no spots and no errors (fallback)", () => {
    expect(pickupSpots(unreadLogs([], []).length, buildLabMap(), Math.random)).toEqual([]);
    const allRead = CLIMATE_LOGS.map((log) => log.id);
    expect(
      pickupSpots(unreadLogs(CLIMATE_LOGS, allRead).length, buildLabMap(), Math.random),
    ).toEqual([]);
  });
});
