/**
 * Tests for the cat-video dialog: renders only when open, keeps the game
 * frozen while visible and closes through the player (button or last clip).
 */
import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CatVideoDialog } from "./CatVideoDialog";
import { useCatVideoStore } from "../stores/catVideoStore";
import { useGameStore } from "../stores/gameStore";
import { useSettingsStore } from "../stores/settingsStore";
import { markClipSeen } from "../services/seenVideos";

describe("CatVideoDialog", () => {
  beforeEach(() => {
    localStorage.clear();
    useCatVideoStore.setState({ discovered: false, open: false });
    useGameStore.setState({ phase: "playing", readingLog: false });
    useSettingsStore.setState({ reduceMotion: false });
    // jsdom lacks matchMedia: fine pointer (desktop) by default.
    window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  });

  it("renders nothing while the secret is closed", () => {
    const { container } = render(<CatVideoDialog />);
    expect(container.querySelector('[data-testid="cat-video-dialog"]')).toBeNull();
  });

  it("opens over the frozen game with autoplay video and skip button", () => {
    useCatVideoStore.setState({ discovered: true, open: true });
    useGameStore.setState({ phase: "playing", readingLog: true });
    render(<CatVideoDialog />);
    expect(screen.getByTestId("cat-video-dialog")).toBeInTheDocument();
    expect(screen.getByTestId("video-player-title")).toHaveTextContent("El gato del laboratorio");
    expect(screen.getByTestId("video-element")).toHaveAttribute("autoplay");
  });

  it("offers manual playback with reduce-motion instead of autoplay", () => {
    useSettingsStore.setState({ reduceMotion: true });
    useCatVideoStore.setState({ discovered: true, open: true });
    useGameStore.setState({ phase: "playing", readingLog: true });
    render(<CatVideoDialog />);
    expect(screen.getByTestId("video-play-manual")).toBeInTheDocument();
    expect(screen.getByTestId("video-element")).not.toHaveAttribute("autoplay");
  });

  it("closing the player resumes the game (readingLog cleared)", () => {
    useCatVideoStore.setState({ discovered: true, open: true });
    useGameStore.setState({ phase: "playing", readingLog: true });
    render(<CatVideoDialog />);
    fireEvent.click(screen.getByTestId("video-skip"));
    expect(useCatVideoStore.getState().open).toBe(false);
    expect(useGameStore.getState().readingLog).toBe(false);
    expect(screen.queryByTestId("cat-video-dialog")).not.toBeInTheDocument();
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
