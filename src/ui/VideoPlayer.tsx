/**
 * Accessible full-screen video player used by the intro (Start), the
 * game-over cinematic, the Videos popover and the cat-video pickup. One
 * implementation for every case: focus trap, per-clip Skip button, act
 * titles, manual playback under reduce-motion/touch and graceful fallback
 * when a file is missing (REQ-001..REQ-005 of the intro cinematic spec).
 */
import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "./FocusTrap";
import { useSettingsStore } from "../stores/settingsStore";

/** One playable clip handed to the player. */
export interface PlayerClip {
  /** Stable id (used as React key and to report progress). */
  id: string;
  /** Video url under `public/` (e.g. "videos/1.mp4"). */
  src: string;
  /** Title rendered above the video (the act name). */
  title: string;
}

/** Reduced-motion / manual-playback UI copy. */
const MANUAL_HINT = "Reproducción manual (movimiento reducido o pantalla táctil).";

/**
 * Whether the environment should not autoplay videos: reduced motion is on
 * or the device is touch-only (mobile browsers block autoplay with sound).
 *
 * @returns True when the player must offer a play button instead.
 *
 * @example
 * ```ts
 * manualPlayback() // true on phones
 * ```
 */
export function manualPlayback(): boolean {
  const reduceMotion = useSettingsStore.getState().reduceMotion;
  const touch =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;
  return reduceMotion || touch;
}

/**
 * Full-screen video player dialog.
 *
 * @param clips Clips to play in order (missing files are skipped).
 * @param onClose Called when the whole sequence ends or is dismissed.
 * @param onClipWatched Called with each clip id once it is watched (played
 *   through or skipped), so callers can persist progress.
 * @param showHint Optional narrative text shown under the title (cat video).
 *
 * @example
 * ```tsx
 * <VideoPlayer clips={startClips()} onClose={done} onClipWatched={markSeen} />
 * ```
 */
export function VideoPlayer({
  clips,
  onClose,
  onClipWatched,
  showHint = null,
}: {
  clips: readonly PlayerClip[];
  onClose: () => void;
  onClipWatched?: (id: string) => void;
  /** Optional narrative line rendered with the act title. */
  showHint?: string | null;
}) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [manual, setManual] = useState(() => manualPlayback());
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reported = useRef(new Set<string>());
  const clip = clips[index] ?? null;
  const ref = useFocusTrap<HTMLDivElement>(clip !== null);

  // Re-evaluate the manual-playback policy when the clip changes (the
  // setting can be toggled between clips or the dialog may re-open).
  useEffect(() => {
    setManual(manualPlayback());
    setPlaying(false);
    setFailed(false);
    reported.current.clear();
  }, [index, clips]);

  /**
   * Reports the current clip as watched (once) and moves to the next clip,
   * or closes the player after the last one.
   */
  function advance(): void {
    if (clip && !reported.current.has(clip.id)) {
      reported.current.add(clip.id);
      onClipWatched?.(clip.id);
    }
    if (index + 1 < clips.length) setIndex(index + 1);
    else onClose();
  }

  /** Tries manual playback; a failed load falls back to the text card. */
  function playManually(): void {
    setPlaying(true);
    const video = videoRef.current;
    if (!video) return;
    video.play().catch(() => setFailed(true));
  }

  if (!clip) {
    // Empty clip list: nothing to show, close immediately (defensive).
    return null;
  }

  const last = index + 1 >= clips.length;

  return (
    <div
      className="absolute inset-0 z-30 flex flex-col bg-black"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-player-title"
      data-testid="video-player"
      ref={ref}
    >
      <div className="flex items-center justify-between gap-4 p-4 sm:p-6">
        <p
          id="video-player-title"
          className="font-display text-xl text-bio-300 sm:text-2xl"
          data-testid="video-player-title"
        >
          {clip.title}
        </p>
        <button
          type="button"
          onClick={advance}
          data-testid="video-skip"
          className="rounded-[12px_6px_14px_8px/8px_14px_6px_12px] border border-bio-500/40 px-5 py-2 font-bold tracking-wide text-bio-300 uppercase transition-colors hover:border-bio-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bio-300"
        >
          {last ? "Empezar" : "Saltar"}
        </button>
      </div>
      {showHint && (
        <p
          className="max-w-xl self-center px-6 pb-2 text-center text-sm text-zinc-100"
          data-testid="video-player-hint"
        >
          {showHint}
        </p>
      )}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        {failed ? (
          <p
            className="max-w-md px-6 text-center text-sm text-zinc-100"
            data-testid="video-missing"
          >
            El video no está disponible ahora. La historia sigue igual: {clip.title.toLowerCase()}.
          </p>
        ) : (
          <video
            key={clip.id}
            ref={videoRef}
            src={clip.src}
            className="max-h-full max-w-full"
            playsInline
            preload="metadata"
            autoPlay={!manual}
            controls={manual && playing}
            data-testid="video-element"
            onError={() => setFailed(true)}
            onEnded={advance}
          />
        )}
        {manual && !failed && !playing && (
          <button
            type="button"
            onClick={playManually}
            data-testid="video-play-manual"
            className="absolute rounded-[14px_6px_16px_8px/8px_16px_6px_14px] bg-sanguis-600 px-8 py-3 font-bold tracking-wide text-white uppercase shadow-[0_0_18px_rgba(255,77,109,0.35)] transition-colors hover:bg-sanguis-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sanguis-300"
          >
            Ver video
          </button>
        )}
      </div>
      {manual && !failed && (
        <p className="p-4 text-center text-xs text-bio-300/70">{MANUAL_HINT}</p>
      )}
    </div>
  );
}
