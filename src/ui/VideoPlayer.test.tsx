/**
 * Tests for the accessible video player: sequence and skip, manual playback
 * under reduce-motion/touch, missing-file fallback and focus behavior.
 */
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { VideoPlayer, type PlayerClip } from "./VideoPlayer";
import { manualPlayback } from "./playbackPolicy";
import { useSettingsStore } from "../stores/settingsStore";

const clips: PlayerClip[] = [
  { id: "acto-1", src: "videos/1.mp4", title: "Acto I — El vent" },
  { id: "acto-2", src: "videos/2.mp4", title: "Acto II — Invasión marina" },
];

describe("manualPlayback", () => {
  afterEach(() => {
    useSettingsStore.setState({ reduceMotion: false });
    (window as { matchMedia?: unknown }).matchMedia = undefined;
  });

  it("is true with reduce-motion or coarse pointer, false on fine-pointer desktop", () => {
    useSettingsStore.setState({ reduceMotion: true });
    expect(manualPlayback()).toBe(true);

    useSettingsStore.setState({ reduceMotion: false });
    window.matchMedia = (query: string) =>
      ({ matches: query === "(pointer: coarse)" }) as MediaQueryList;
    expect(manualPlayback()).toBe(true);

    window.matchMedia = () => ({ matches: false }) as MediaQueryList;
    expect(manualPlayback()).toBe(false);
  });
});

describe("VideoPlayer", () => {
  beforeEach(() => {
    useSettingsStore.setState({ reduceMotion: false });
    window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  });

  it("plays clips in order: skip advances and finishing the last closes", () => {
    const watched: string[] = [];
    let closed = false;
    render(
      <VideoPlayer
        clips={clips}
        onClose={() => {
          closed = true;
        }}
        onClipWatched={(id) => watched.push(id)}
      />,
    );
    expect(screen.getByTestId("video-player-title")).toHaveTextContent("Acto I");
    fireEvent.click(screen.getByTestId("video-skip"));
    expect(watched).toEqual(["acto-1"]);
    expect(screen.getByTestId("video-player-title")).toHaveTextContent("Acto II");
    // Last clip shows "Empezar" instead of "Saltar".
    expect(screen.getByTestId("video-skip")).toHaveTextContent("Empezar");
    fireEvent.click(screen.getByTestId("video-skip"));
    expect(watched).toEqual(["acto-1", "acto-2"]);
    expect(closed).toBe(true);
  });

  it("does not report the same clip twice", () => {
    const watched: string[] = [];
    const { unmount } = render(
      <VideoPlayer clips={clips} onClose={() => {}} onClipWatched={(id) => watched.push(id)} />,
    );
    fireEvent.click(screen.getByTestId("video-skip"));
    expect(watched).toEqual(["acto-1"]);
    unmount();
  });

  it("shows a missing-file message when the video errors, then continues", () => {
    let closed = false;
    render(<VideoPlayer clips={clips} onClose={() => (closed = true)} />);
    const video = screen.getByTestId("video-element");
    fireEvent.error(video);
    expect(screen.getByTestId("video-missing")).toBeInTheDocument();
    // Skipping the broken clip moves on; the next clip renders its own video.
    fireEvent.click(screen.getByTestId("video-skip"));
    expect(screen.getByTestId("video-element")).toBeInTheDocument();
    expect(closed).toBe(false);
  });

  it("closes when the last clip ends naturally", async () => {
    let closed = false;
    render(<VideoPlayer clips={clips} onClose={() => (closed = true)} />);
    fireEvent.click(screen.getByTestId("video-skip"));
    fireEvent.ended(screen.getByTestId("video-element"));
    await waitFor(() => expect(closed).toBe(true));
  });

  it("offers manual playback and hides autoplay when reduce-motion is on", () => {
    useSettingsStore.setState({ reduceMotion: true });
    render(<VideoPlayer clips={clips} onClose={() => {}} />);
    expect(screen.getByTestId("video-play-manual")).toBeInTheDocument();
    expect(screen.getByTestId("video-element")).not.toHaveAttribute("autoplay");
    expect(screen.getByText(/movimiento reducido/)).toBeInTheDocument();
  });

  it("traps focus on the skip button and advances with a click", () => {
    render(<VideoPlayer clips={clips} onClose={() => {}} />);
    const skip = screen.getByTestId("video-skip");
    // useFocusTrap focuses the first focusable element: the Skip button.
    expect(document.activeElement).toBe(skip);
    // Click activation covers both Enter and Space for buttons.
    fireEvent.click(skip);
    expect(screen.getByTestId("video-player-title")).toHaveTextContent("Acto II");
  });

  it("renders the narrative hint when provided", () => {
    render(<VideoPlayer clips={clips} onClose={() => {}} showHint="El gato hizo guardia." />);
    expect(screen.getByTestId("video-player-hint")).toHaveTextContent("El gato hizo guardia.");
  });

  it("renders nothing for an empty clip list (defensive)", () => {
    const { container } = render(<VideoPlayer clips={[]} onClose={() => {}} />);
    expect(container.querySelector('[data-testid="video-player"]')).toBeNull();
  });
});
