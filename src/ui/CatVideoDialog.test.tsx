/**
 * Tests for the cat-video notice: renders only when open, keeps the game
 * frozen while visible, and closing resumes the game (keyboard back).
 */
import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CatVideoDialog } from "./CatVideoDialog";
import { useCatVideoStore } from "../stores/catVideoStore";
import { useGameStore } from "../stores/gameStore";
import { markClipSeen } from "../services/seenVideos";

describe("CatVideoDialog", () => {
  beforeEach(() => {
    localStorage.clear();
    useCatVideoStore.setState({ discovered: false, open: false });
    useGameStore.setState({ phase: "playing", readingLog: false });
  });

  it("renders nothing while the secret is closed", () => {
    const { container } = render(<CatVideoDialog />);
    expect(container.querySelector('[data-testid="cat-video-overlay"]')).toBeNull();
  });

  it("shows the unexpected-video notice over the frozen game (no player inside)", () => {
    useCatVideoStore.setState({ discovered: true, open: true });
    useGameStore.setState({ phase: "playing", readingLog: true });
    render(<CatVideoDialog />);
    expect(screen.getByTestId("cat-video-overlay")).toBeInTheDocument();
    expect(screen.getByTestId("cat-video-title")).toHaveTextContent(
      "Se encontró un video no esperado",
    );
    // No nested video player: the notice is a single dialog, so the focus
    // restore on close cannot break the keyboard like the old player did.
    expect(screen.queryByTestId("video-player")).not.toBeInTheDocument();
  });

  it("closing the notice resumes the game (readingLog cleared)", () => {
    useCatVideoStore.setState({ discovered: true, open: true });
    useGameStore.setState({ phase: "playing", readingLog: true });
    render(<CatVideoDialog />);
    fireEvent.click(screen.getByRole("button", { name: "Seguir" }));
    expect(useCatVideoStore.getState().open).toBe(false);
    expect(useGameStore.getState().readingLog).toBe(false);
    expect(screen.queryByTestId("cat-video-overlay")).not.toBeInTheDocument();
  });

  it("discovery persists so the popover can list the video afterwards", () => {
    useCatVideoStore.setState({ discovered: false, open: false });
    useCatVideoStore.getState().discover();
    useCatVideoStore.getState().close();
    // seenVideos now carries the secret id (menus read it to list the video).
    expect(localStorage.getItem("adnroseus.seenVideos")).toContain("cat-video");
    markClipSeen("acto-1"); // unrelated ids coexist
    expect(localStorage.getItem("adnroseus.seenVideos")).toContain("acto-1");
  });
});
