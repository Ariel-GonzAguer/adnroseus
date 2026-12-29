/**
 * Pure helpers for the abyssal ocean look: floor/ceiling texel wrap,
 * channel-dependent underwater fog, caustics, kelp sway, wall growth
 * variants and ambient particles (marine snow + bubbles).
 *
 * No canvas, no Phaser, no `Math.random`: every value is a deterministic
 * function of its inputs, so the renderer stays testable and frame-stable.
 */

const TAU = Math.PI * 2;

/** RGB water color distant surfaces dissolve into (#0a1a2a family). */
export const FOG_WATER = { r: 10, g: 26, b: 42 } as const;
/** Packed water color (0x0a1a2a). */
export const FOG_COLOR = 0x0a1a2a;
/** At or beyond this distance everything dissolves into the water color. */
export const FOG_CUTOFF = 9;
/** Period (ms) of the caustic animation. */
export const CAUSTIC_PERIOD_MS = 6000;
/** Period (ms) of the kelp/prop sway animation. */
export const SWAY_PERIOD_MS = 2400;
/** Maximum marine snow particles drawn per frame. */
export const MAX_SNOW = 48;
/** Maximum rising bubbles drawn per frame. */
export const MAX_BUBBLES = 12;

/** One ambient particle in screen space (px). */
export interface Particle {
  x: number;
  y: number;
  width: number;
  height: number;
  alpha: number;
}

/**
 * Wraps a world coordinate (grid units) into an integer texel cell of a
 * repeating `texSize` tile. Works for negative coordinates (true floor
 * modulo, not truncation).
 *
 * @param worldX World x in grid units (1 unit = one tile repeat).
 * @param worldY World y in grid units.
 * @param texSize Tile size in texels per grid unit.
 * @returns Integer texel coordinates in [0, texSize).
 *
 * @example
 * ```ts
 * floorTexel(0, 0, 64) // { tx: 0, ty: 0 }
 * floorTexel(1.5, 0.25, 64) // { tx: 32, ty: 16 }
 * floorTexel(-0.25, -1.25, 64) // { tx: 48, ty: 48 } (wraps, never negative)
 * ```
 */
export function floorTexel(
  worldX: number,
  worldY: number,
  texSize: number,
): { tx: number; ty: number } {
  const wrap = (v: number) => {
    const cell = Math.floor(v * texSize) % texSize;
    // `cell || 0` normalizes -0 (negative exact multiples) to +0.
    return cell < 0 ? cell + texSize : cell || 0;
  };
  return { tx: wrap(worldX), ty: wrap(worldY) };
}

/**
 * Per-channel fog strength (0 = original color, 1 = full water color) at a
 * distance. Red absorbs fastest, then green, then blue (real water optics).
 *
 * @param dist Perpendicular distance in grid units.
 * @returns `[r, g, b]` mix factors in [0, 1]; all 1 at/after {@link FOG_CUTOFF}.
 *
 * @example
 * ```ts
 * fogStrength(0) // [0, 0, 0]
 * fogStrength(FOG_CUTOFF) // [1, 1, 1]
 * fogStrength(4)[0] > fogStrength(4)[2] // red mixes in faster than blue
 * ```
 */
export function fogStrength(dist: number): [number, number, number] {
  if (dist <= 0) return [0, 0, 0];
  const t = Math.min(1, dist / FOG_CUTOFF);
  if (t >= 1) return [1, 1, 1];
  return [Math.pow(t, 0.6), Math.pow(t, 0.85), Math.pow(t, 1.1)];
}

/**
 * Mixes a 0xRRGGBB color toward the water color by distance. At `dist = 0`
 * the original color is returned; at `dist >= FOG_CUTOFF` the exact water
 * color is returned. Red attenuates before blue.
 *
 * @param color Source color packed as 0xRRGGBB.
 * @param dist Perpendicular distance in grid units.
 * @returns Mixed color packed as 0xRRGGBB.
 *
 * @example
 * ```ts
 * fogMix(0xff0000, 0) // 0xff0000
 * fogMix(0xff0000, FOG_CUTOFF) // 0x0a1a2a
 * fogMix(0xff0000, 4) // red-dominant color shifted toward teal
 * ```
 */
export function fogMix(color: number, dist: number): number {
  const [sr, sg, sb] = fogStrength(dist);
  if (sr === 0 && sg === 0 && sb === 0) return color;
  if (sr === 1 && sg === 1 && sb === 1) return FOG_COLOR;
  const r = (color >> 16) & 0xff;
  const g = (color >> 8) & 0xff;
  const b = color & 0xff;
  const mr = Math.round(r * (1 - sr) + FOG_WATER.r * sr);
  const mg = Math.round(g * (1 - sg) + FOG_WATER.g * sg);
  const mb = Math.round(b * (1 - sb) + FOG_WATER.b * sb);
  return (mr << 16) | (mg << 8) | mb;
}

/**
 * Deterministic, periodic caustic wave value for a time and screen cell.
 * Period is {@link CAUSTIC_PERIOD_MS}.
 *
 * @param time Scene time in ms.
 * @param x Horizontal cell coordinate.
 * @param y Vertical cell coordinate.
 * @returns Value in [-1, 1].
 *
 * @example
 * ```ts
 * causticPhase(1000, 3, 4) // same value on every call
 * causticPhase(1000, 3, 4) === causticPhase(1000 + CAUSTIC_PERIOD_MS, 3, 4) // true
 * ```
 */
export function causticPhase(time: number, x: number, y: number): number {
  const ph =
    (((time % CAUSTIC_PERIOD_MS) + CAUSTIC_PERIOD_MS) % CAUSTIC_PERIOD_MS) / CAUSTIC_PERIOD_MS;
  const a =
    Math.sin(TAU * ph + x * 0.37 + y * 1.13) + 0.5 * Math.sin(TAU * 2 * ph + x * 0.71 - y * 0.59);
  return a / 1.5;
}

/**
 * Deterministic sway phase for a wall prop (kelp/anemone) at a coordinate
 * and time. Pure: same inputs -> same value; periodic in time.
 *
 * @param coord Stable coordinate of the prop (grid units).
 * @param time Scene time in ms (pass 0 under reduce-motion).
 * @returns Value in [-1, 1].
 *
 * @example
 * ```ts
 * swayPhase(4.5, 0) // static under reduce-motion
 * swayPhase(4.5, 600) // different phase while animating
 * ```
 */
export function swayPhase(coord: number, time: number): number {
  const ph = (((time % SWAY_PERIOD_MS) + SWAY_PERIOD_MS) % SWAY_PERIOD_MS) / SWAY_PERIOD_MS;
  return Math.sin(TAU * ph + coord * 1.7);
}

/** 32-bit integer hash of three integers (deterministic, no allocations). */
function hashInt3(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Stable growth-layer variant for a wall face. Same `(mapX, mapY, side)`
 * always maps to the same variant (no frame-to-frame flicker).
 *
 * @param mapX Wall cell column.
 * @param mapY Wall cell row.
 * @param side Hit side (0 = x-side, 1 = y-side).
 * @param count Number of available variants (> 0).
 * @returns Variant index in [0, count).
 *
 * @example
 * ```ts
 * growthVariant(8, 4, 0, 4) // 0..3, stable across frames
 * growthVariant(8, 5, 0, 4) // may differ from the neighbour cell
 * ```
 */
export function growthVariant(mapX: number, mapY: number, side: number, count: number): number {
  if (count <= 1) return 0;
  return hashInt3(mapX, mapY, side * 7919 + 17) % count;
}

/** Deterministic pseudo-random float in [0, 1) from an integer index. */
function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Marine snow particles: 48 ambient specks drifting down, with parallax
 * depending on the player's look direction. Deterministic from `(dir,
 * time, index)`; under `reduceMotion` time is ignored (static field).
 *
 * @param dir Player look direction in radians (drives parallax).
 * @param time Scene time in ms.
 * @param w Screen width in px.
 * @param h Screen height in px.
 * @param reduceMotion Freeze the time phase.
 * @returns Up to {@link MAX_SNOW} particles in screen space.
 *
 * @example
 * ```ts
 * snowParticles(0, 1000, 320, 240, false) // 48 particles
 * snowParticles(0, 1000, 320, 240, true) // identical to time = 0
 * ```
 */
export function snowParticles(
  dir: number,
  time: number,
  w: number,
  h: number,
  reduceMotion: boolean,
): Particle[] {
  const t = reduceMotion ? 0 : time;
  const out: Particle[] = [];
  const spanX = w + 40;
  for (let i = 0; i < MAX_SNOW; i++) {
    const depth = 0.35 + 0.65 * hash01(i * 3.1 + 1.7);
    const speedY = 5 + 11 * hash01(i * 5.3 + 2.1);
    const drift = 5 + 13 * hash01(i * 7.7 + 0.3);
    const bx = hash01(i * 1.9 + 4.4) * w;
    const by = hash01(i * 2.3 + 9.1) * h;
    const x = mod(bx + dir * 48 * depth + (t / 1000) * drift - 20, spanX) - 20;
    const y = mod(by - (t / 1000) * speedY, h);
    const size = depth < 0.55 ? 1 : depth < 0.85 ? 2 : 3;
    out.push({ x, y, width: size, height: size, alpha: 0.16 + 0.4 * depth });
  }
  return out;
}

/**
 * Occasional rising bubbles, deterministic per index (no `Math.random`).
 * Empty under `reduceMotion` (animation disabled).
 *
 * @param time Scene time in ms.
 * @param w Screen width in px.
 * @param h Screen height in px.
 * @param reduceMotion When true, bubbles are disabled.
 * @returns Up to {@link MAX_BUBBLES} particles in screen space.
 *
 * @example
 * ```ts
 * bubbles(1000, 320, 240, false) // rising particles
 * bubbles(1000, 320, 240, true) // []
 * ```
 */
export function bubbles(time: number, w: number, h: number, reduceMotion: boolean): Particle[] {
  if (reduceMotion) return [];
  const out: Particle[] = [];
  const spanY = h + 24;
  for (let i = 0; i < MAX_BUBBLES; i++) {
    const speed = 24 + 30 * hash01(i * 6.1 + 1.1);
    const baseX = hash01(i * 4.7 + 3.3) * w;
    const x = mod(baseX + Math.sin((time / 1000) * 1.6 + i * 1.9) * 5, w);
    const y = h + 12 - mod((time / 1000) * speed + hash01(i * 8.9 + 0.7) * spanY, spanY);
    const size = 2 + Math.floor(hash01(i * 2.9 + 5.5) * 3);
    out.push({ x, y, width: size, height: size, alpha: 0.22 + 0.26 * hash01(i * 9.3 + 4.2) });
  }
  return out;
}

/** Positive modulo helper. */
function mod(v: number, m: number): number {
  return ((v % m) + m) % m;
}
