/** 2D vector used across the raycaster, organisms and engine. */
export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Euclidean distance between two points.
 *
 * @param from Origin point.
 * @param to Target point.
 * @returns Distance in grid units.
 *
 * @example
 * ```ts
 * distance({ x: 0, y: 0 }, { x: 3, y: 4 }) // 5
 * ```
 */
export function distance(from: Vec2, to: Vec2): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/**
 * Signed angle between the look direction and a target, normalized to
 * [-PI, PI]. Positive means the target sits on the +y side of the view axis.
 *
 * @param dir Look angle in radians.
 * @param from Origin point.
 * @param to Target point.
 * @returns Angle offset in radians.
 *
 * @example
 * ```ts
 * angleOffset(0, { x: 0, y: 0 }, { x: 5, y: 0 }) // 0
 * angleOffset(0, { x: 0, y: 0 }, { x: 0, y: 5 }) // ~PI/2
 * ```
 */
export function angleOffset(dir: number, from: Vec2, to: Vec2): number {
  const a = Math.atan2(to.y - from.y, to.x - from.x) - dir;
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * Projects a sprite's screen x-center from its angle offset (billboard).
 *
 * @param angleOffset Angle between look direction and sprite (radians).
 * @param fov Field of view in radians.
 * @param width Screen width in pixels.
 * @returns Center x in pixels (0..width).
 *
 * @example
 * ```ts
 * spriteScreenX(0, Math.PI / 3, 800) // 400: dead ahead is the screen center
 * ```
 */
export function spriteScreenX(angleOffset: number, fov: number, width: number): number {
  return (angleOffset / fov + 0.5) * width;
}

/**
 * Projected sprite height in pixels for a distance (billboard scaling).
 *
 * @param dist Perpendicular distance from the player.
 * @param height Screen height in pixels.
 * @param size Relative sprite size.
 * @returns Height in pixels; farther sprites are smaller.
 *
 * @example
 * ```ts
 * spriteHeight(4, 600, 0.9) // 135
 * spriteHeight(8, 600, 0.9) // 67.5: half the height at twice the distance
 * ```
 */
export function spriteHeight(dist: number, height: number, size: number): number {
  return (height / dist) * size;
}
