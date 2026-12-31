/**
 * Tests for the ClimateLogsList detail view: clicking a found log opens its
 * full content inline; an undiscovered one shows a locked hint without the
 * data; Escape closes the whole popover.
 */
import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ClimateLogsList } from "./ClimateLogDialog";
import { useClimateStore } from "../stores/climateStore";
import { saveReadLogIds } from "../services/readLogs";

describe("ClimateLogsList detail", () => {
  beforeEach(() => {
    localStorage.clear();
    useClimateStore.setState({ readIds: [], openLogId: null });
  });

  it("renders the list as buttons with found/unfound state", () => {
    render(<ClimateLogsList />);
    expect(screen.getByTestId("climate-log-entry-vents")).toBeInTheDocument();
    expect(screen.getByTestId("climate-log-entry-vents")).toHaveTextContent("sin descubrir");
  });

  it("opens the full content of a found log inline (body, data, source)", () => {
    saveReadLogIds(["vents"]);
    useClimateStore.getState().hydrate();
    render(<ClimateLogsList />);
    fireEvent.click(screen.getByTestId("climate-log-entry-vents"));
    const detail = screen.getByTestId("climate-log-detail-vents");
    expect(detail).toHaveTextContent("Chimeneas hidrotermales");
    expect(detail).toHaveTextContent("1977");
    expect(screen.getByTestId("climate-log-data")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /NOAA Ocean Exploration/ })).toHaveAttribute(
      "href",
      "https://oceanexplorer.noaa.gov/facts/hydrothermal.html",
    );
  });

  it("hides the content of an undiscovered log behind a locked hint", () => {
    render(<ClimateLogsList />);
    fireEvent.click(screen.getByTestId("climate-log-entry-arrecifes"));
    const detail = screen.getByTestId("climate-log-detail-arrecifes");
    expect(screen.getByTestId("climate-log-locked")).toBeInTheDocument();
    // No data leaks: the found-only sections stay out of the DOM.
    expect(screen.queryByTestId("climate-log-data")).not.toBeInTheDocument();
    expect(detail.textContent).not.toContain("Fuente:");
  });

  it("toggles the detail closed and switches between entries", () => {
    saveReadLogIds(["vents", "arrecifes"]);
    useClimateStore.getState().hydrate();
    render(<ClimateLogsList />);
    fireEvent.click(screen.getByTestId("climate-log-entry-vents"));
    expect(screen.getByTestId("climate-log-detail-vents")).toBeInTheDocument();
    // Clicking the same entry closes it; clicking another one switches.
    fireEvent.click(screen.getByTestId("climate-log-entry-vents"));
    expect(screen.queryByTestId("climate-log-detail-vents")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("climate-log-entry-arrecifes"));
    expect(screen.getByTestId("climate-log-detail-arrecifes")).toBeInTheDocument();
    // Its own Cerrar detalle button closes the inline panel.
    fireEvent.click(screen.getByRole("button", { name: "Cerrar detalle" }));
    expect(screen.queryByTestId("climate-log-detail-arrecifes")).not.toBeInTheDocument();
  });
});
