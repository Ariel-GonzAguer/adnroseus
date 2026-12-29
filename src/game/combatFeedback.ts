/**
 * Pure combat-feedback helpers: per-hit organism color, player damage flash
 * timing, radar projection and life-bar geometry. No React, no Phaser.
 */

/** Healthy organism color (rose, sanguis accent from PRODUCT.md). */
export const HEALTHY_COLOR = 0xff7590;
/** Mid-damage crimson (two-segment gradient midpoint). */
export const MID_COLOR = 0xd92638;
/** Near-death deep blood red. */
export const CRITICAL_COLOR = 0x8f1d33;

/**
 * Interpolates the organism color by remaining-life fraction: rose when
 * healthy, crimson at half life, deep red near death. Every shot lowers
 * `lifeFrac`, so every hit shifts the color visibly.
 *
 * @param lifeFrac remaining life as 0..1 (1 = full health)
 * @returns 0xRRGGBB color for the organism body
 *
 * @example
 * ```ts
 * damageColor(1) // 0xff7590 (healthy rose)
 * damageColor(0.5) // 0xe63950 (crimson)
 * damageColor(0) // 0x8f1d33 (deep red)
 * ```
 */
export function damageColor(lifeFrac: number): number {
  const f = clamp01(lifeFrac);
  if (f >= 0.5) {
    // Quadratic ease: the color leaves rose quickly on the first hits and
    // only fully returns to it at perfect health.
    const k = (f - 0.5) * 2;
    return lerp(MID_COLOR, HEALTHY_COLOR, k * k);
  }
  return lerp(CRITICAL_COLOR, MID_COLOR, f * 2);
}

/**
 * Player damage-flash feedback for one frame.
 *
 * @param now current time in ms
 * @param damageAt time of the last damage taken (ms); 0 = none
 * @param reduceMotion when true, a static low-alpha overlay instead of a fade
 * @returns overlay alpha for this frame (0 = no flash)
 *
 * @example
 * ```ts
 * damageFeedback(1200, 1000, false).alpha // ~0.27 (fading out)
 * damageFeedback(2000, 1000, false).alpha // 0 (flash over)
 * ```
 */
export function damageFeedback(
  now: number,
  damageAt: number,
  reduceMotion: boolean,
): { alpha: number } {
  const DURATION = 500;
  const elapsed = now - damageAt;
  if (damageAt <= 0 || elapsed < 0 || elapsed >= DURATION) return { alpha: 0 };
  if (reduceMotion) return { alpha: 0.25 };
  const k = 1 - elapsed / DURATION;
  return { alpha: 0.45 * k };
}

/**
 * Projects a world point onto the radar: the player sits at the center and
 * "up" on the radar is the player's look direction. Points beyond `range`
 * are clamped to the ring edge.
 *
 * @param playerX player x (grid units)
 * @param playerY player y (grid units)
 * @param playerDir player look direction (radians)
 * @param objX object x (grid units)
 * @param objY object y (grid units)
 * @param range radar range in grid units
 * @returns radar-space point -1..1 (y = -1 is forward), or null off-range
 *
 * @example
 * ```ts
 * radarPoint(0, 0, 0, 2, 0, 8) // straight ahead: { x: 0, y: -0.25 }
 * radarPoint(0, 0, 0, 99, 0, 8) // out of range: clamped to the edge
 * ```
 */
export function radarPoint(
  playerX: number,
  playerY: number,
  playerDir: number,
  objX: number,
  objY: number,
  range: number,
): { x: number; y: number } {
  const dx = objX - playerX;
  const dy = objY - playerY;
  // Forward/strafe components in the player's frame; forward points up (-y).
  const forward = dx * Math.cos(playerDir) + dy * Math.sin(playerDir);
  const strafe = -dx * Math.sin(playerDir) + dy * Math.cos(playerDir);
  let nx = strafe / range;
  let ny = -forward / range;
  const len = Math.hypot(nx, ny);
  if (len > 1) {
    // Keep off-range blips pinned at the ring edge.
    nx = (nx / len) * 0.92;
    ny = (ny / len) * 0.92;
  }
  return { x: nx, y: ny };
}

/**
 * Geometry of an organism's floating life bar.
 *
 * @param screenX center x of the organism on screen (px)
 * @param halfW half width of the organism billboard (px)
 * @param top y of the billboard top edge (px)
 * @param lifeFrac remaining life as 0..1
 * @returns bar rect and inner fill width in px
 *
 * @example
 * ```ts
 * lifeBarGeom(160, 30, 100, 0.5)
 * // => { x: 130, y: 92, w: 60, h: 5, fillW: 30 }
 * ```
 */
export function lifeBarGeom(
  screenX: number,
  halfW: number,
  top: number,
  lifeFrac: number,
): { x: number; y: number; w: number; h: number; fillW: number } {
  const w = Math.max(2, halfW * 2);
  const h = 5;
  const y = top - 8;
  const fillFrac = clamp01(lifeFrac);
  return { x: screenX - halfW, y, w, h, fillW: w * fillFrac };
}

/** Clamps a value to 0..1. */
function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Linear interpolation between two 0xRRGGBB colors (k in 0..1). */
function lerp(from: number, to: number, k: number): number {
  const a = clamp01(k);
  const fr = (from >> 16) & 0xff;
  const fg = (from >> 8) & 0xff;
  const fb = from & 0xff;
  const tr = (to >> 16) & 0xff;
  const tg = (to >> 8) & 0xff;
  const tb = to & 0xff;
  return (
    (Math.round(fr + (tr - fr) * a) << 16) |
    (Math.round(fg + (tg - fg) * a) << 8) |
    Math.round(fb + (tb - fb) * a)
  );
}
