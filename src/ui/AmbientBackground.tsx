/**
 * Ambient canvas of slowly drifting bioluminescent motes for menu screens.
 * With `reduce-motion` on, renders a single static frame (no animation
 * loop); with the tab hidden, the loop pauses. Purely decorative.
 */
import { useEffect, useRef } from "react";
import { useSettingsStore } from "../stores/settingsStore";
import { createMotes, drawFrame, stepMotes } from "./ambientMotes";

/**
 * Full-bleed decorative particle layer for overlays.
 *
 * @example
 * ```tsx
 * <AmbientBackground />
 * ```
 */
export function AmbientBackground() {
  const reduceMotion = useSettingsStore((s) => s.reduceMotion);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const motesRef = { current: createMotes(canvas.clientWidth, canvas.clientHeight) };
    const resize = () => {
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      // Resetting width/height clears the transform: re-apply the DPR scale.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame(ctx, motesRef.current, canvas.clientWidth, canvas.clientHeight, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    drawFrame(ctx, motesRef.current, canvas.clientWidth, canvas.clientHeight, 0);
    if (reduceMotion) return () => window.removeEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    let hidden = false;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!hidden) {
        stepMotes(motesRef.current, canvas.clientHeight, dt);
        drawFrame(ctx, motesRef.current, canvas.clientWidth, canvas.clientHeight, now / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden) last = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduceMotion]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full bg-abyss-950"
      data-testid="ambient-background"
    />
  );
}
