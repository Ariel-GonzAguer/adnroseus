/**
 * Embedded inline video (the act-3 clip lives inside the game-over screen,
 * under the defeat copy and above the score form). Autoplays with sound when
 * the browser allows it, falls back to muted playback otherwise, and never
 * autoplays under reduce-motion (controls stay for manual playback).
 */
import { useEffect, useRef } from "react";
import { useSettingsStore } from "../stores/settingsStore";
import { markClipSeen } from "../services/seenVideos";

/**
 * An inline, controls-visible video player for embedding inside dialogs.
 *
 * @param src Video url under `public/` (e.g. "videos/3.mp4").
 * @param title Accessible name and sr-only caption.
 * @param id Clip id marked as seen once playback starts.
 *
 * @example
 * ```tsx
 * <InlineVideo src="videos/3.mp4" title="Acto III — Amenaza terrestre" id="acto-3" />
 * ```
 */
export function InlineVideo({ src, title, id }: { src: string; title: string; id: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);

  // Autoplay attempt with sound; browsers that block it get a muted retry.
  // Reduce-motion skips autoplay entirely (manual playback via controls).
  // jsdom's play() returns undefined: normalize with Promise.resolve.
  useEffect(() => {
    if (reduceMotion) return;
    const video = videoRef.current;
    if (!video) return;
    Promise.resolve(video.play())
      .catch(() => {
        video.muted = true;
        Promise.resolve(video.play()).catch(() => undefined);
      })
      .catch(() => undefined);
  }, [reduceMotion]);

  /** Marks the clip as seen when playback actually starts. */
  function onPlay(): void {
    markClipSeen(id);
  }

  return (
    <figure className="w-full" data-testid="inline-video">
      <video
        ref={videoRef}
        src={src}
        className="w-full rounded-[14px_6px_16px_8px/8px_16px_6px_14px] border border-bio-500/40"
        playsInline
        controls
        preload="metadata"
        onPlay={onPlay}
        aria-label={title}
      />
      <figcaption className="sr-only">{title}</figcaption>
    </figure>
  );
}
