/**
 * Red-cat health pickup: pure spawn logic, no Phaser. The engine owns the
 * actual cat position; these helpers decide when to spawn it. Healing is
 * delegated to the store's `heal()` (clamped at maxLife, tested there).
 */

/** Seconds between red-cat spawns (while none is active). */
export const CAT_SPAWN_INTERVAL = 15;
/** Grid units: contact radius for collecting the cat. */
export const CAT_PICKUP_RADIUS = 0.6;
/** Hit points restored when the cat is collected. */
export const CAT_HEAL_AMOUNT = 30;

/**
 * Whether a new cat should spawn now.
 *
 * @param now current engine time (ms)
 * @param lastSpawnAt time of the last spawn attempt (ms)
 * @param interval spawn interval in ms
 * @returns true when `interval` has elapsed since the last attempt
 *
 * @example
 * ```ts
 * shouldSpawnCat(16000, 1000, 15000) // true
 * shouldSpawnCat(15000, 1000, 15000) // false
 * ```
 */
export function shouldSpawnCat(now: number, lastSpawnAt: number, interval: number): boolean {
  return now - lastSpawnAt >= interval;
}

/**
 * Picks a random walkable tile center from the map grid.
 *
 * @param isWalkable predicate over grid cells (col,row) => boolean
 * @param cols map width in cells
 * @param rows map height in cells
 * @param random RNG function (injectable for tests)
 * @returns center coordinates of a walkable cell
 *
 * @example
 * ```ts
 * randomWalkablePoint((c, r) => grid[r][c] === 0, 28, 24)
 * // => { x: 5.5, y: 3.5 }
 * ```
 */
export function randomWalkablePoint(
  isWalkable: (col: number, row: number) => boolean,
  cols: number,
  rows: number,
  random: () => number = Math.random,
): { x: number; y: number } {
  for (let i = 0; i < 200; i++) {
    const col = Math.floor(random() * cols);
    const row = Math.floor(random() * rows);
    if (isWalkable(col, row)) return { x: col + 0.5, y: row + 0.5 };
  }
  return { x: -1, y: -1 }; // unreachable in valid maps; engine treats as "off"
}
