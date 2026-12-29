/**
 * Pure mote-field logic for the ambient background canvas, split from the
 * component so fast refresh and tests can import it without React.
 */

export interface Mote {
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
