/**
 * Ambient canvas of slowly drifting bioluminescent motes for menu screens.
 * With `reduce-motion` on, renders a single static frame (no animation
 * loop); with the tab hidden, the loop pauses. Purely decorative.
 */
import { useEffect, useRef } from "react";
import { useSettingsStore } from "../stores/settingsStore";

interface Mote {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
  amp: number;
  hue: "bio" | "sanguis";
}

/** Hues of the abyss world: cold cyan majority, rare pink-blood accents. */
const COLORS = {
  bio: ["103, 232, 249", "34, 211, 238"],
  sanguis: ["255, 117, 144", "255, 77, 109"],
};

/**
 * Creates a mote field sized to the canvas.
 *
 * @param width canvas width in CSS px
 * @param height canvas height in CSS px
 * @returns list of motes with position, size and drift parameters
 *
 * @example
 * ```ts
 * const motes = createMotes(800, 600);
 * ```
 */
export function createMotes(width: number, height: number): Mote[] {
  const count = Math.min(48, Math.max(24, Math.round((width * height) / 30000)));
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 0.8 + Math.random() * 2.2,
    vy: 4 + Math.random() * 10,
    phase: Math.random() * Math.PI * 2,
    amp: 4 + Math.random() * 10,
    hue: Math.random() < 0.82 ? "bio" : "sanguis",
  }));
}

/**
 * Draws one animation frame of the mote field.
 *
 * @param ctx 2D context to draw on
 * @param motes mote list (mutated in place: y decreases, wraps at top)
 * @param width canvas width in CSS px
 * @param height canvas height in CSS px
 * @param t time in seconds, drives the horizontal wobble
 *
 * @example
 * ```ts
 * drawFrame(ctx, motes, 800, 600, performance.now() / 1000);
 * ```
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  motes: Mote[],
  width: number,
  height: number,
  t: number,
): void {
  ctx.clearRect(0, 0, width, height);
  for (const m of motes) {
    const x = m.x + Math.sin(t * 0.4 + m.phase) * m.amp;
    const palette = COLORS[m.hue];
    const color = palette[Math.floor(m.phase) % palette.length];
    const twinkle = 0.35 + 0.3 * Math.sin(t * 0.8 + m.phase * 3);
    const gradient = ctx.createRadialGradient(x, m.y, 0, x, m.y, m.r * 4);
    gradient.addColorStop(0, `rgba(${color}, ${twinkle.toFixed(2)})`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, m.y, m.r * 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Advances mote positions by one step of `dt` seconds, wrapping at the top.
 *
 * @param motes mote list to mutate
 * @param height canvas height in CSS px (wrap boundary)
 * @param dt seconds since the previous step
 *
 * @example
 * ```ts
 * stepMotes(motes, 600, 1 / 60);
 * ```
 */
export function stepMotes(motes: Mote[], height: number, dt: number): void {
  for (const m of motes) {
    m.y -= m.vy * dt;
    if (m.y < -m.r * 4) {
      m.y = height + m.r * 4;
      m.x = Math.random() * window.innerWidth;
    }
  }
}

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
