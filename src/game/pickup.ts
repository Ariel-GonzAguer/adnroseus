/**
 * Red-cat health pickup: pure spawn logic, no Phaser. The engine owns the
 * actual cat position; these helpers decide when to spawn it. Healing is
 * delegated to the store's `heal()` (clamped at maxLife, tested there).
 */
import type { WorldMap } from "./map";

/** Seconds between red-cat spawns (while none is active). */
export const CAT_SPAWN_INTERVAL = 15;
/** Grid units: contact radius for collecting the cat. */
export const CAT_PICKUP_RADIUS = 0.6;
/** Hit points restored when the cat is collected. */
export const CAT_HEAL_AMOUNT = 30;
/** Grid units: contact radius for collecting a climate field log. */
export const LOG_PICKUP_RADIUS = 0.6;
/** Seconds between ammo box spawns (independent of other pickups). */
export const AMMO_SPAWN_INTERVAL = 20;
/** Maximum ammo boxes on the map at the same time. */
export const AMMO_MAX_ACTIVE = 6;
/** Rounds restored when an ammo box is collected. */
export const AMMO_REFILL_AMOUNT = 30;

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
 * Whether a new ammo box should spawn now: the interval elapsed and the map
 * still has room under the cap.
 *
 * @param now current engine time (ms)
 * @param lastSpawnAt time of the last spawn attempt (ms)
 * @param interval spawn interval in ms
 * @param activeCount ammo boxes currently on the map
 * @param maxActive maximum simultaneous ammo boxes
 * @returns true when a new box is due and allowed
 *
 * @example
 * ```ts
 * shouldSpawnAmmo(21000, 0, 20000, 3, 6) // true
 * shouldSpawnAmmo(21000, 0, 20000, 6, 6) // false: cap reached
 * shouldSpawnAmmo(15000, 0, 20000, 0, 6) // false: too soon
 * ```
 */
export function shouldSpawnAmmo(
  now: number,
  lastSpawnAt: number,
  interval: number,
  activeCount: number,
  maxActive: number,
): boolean {
  return now - lastSpawnAt >= interval && activeCount < maxActive;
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

/**
 * Picks distinct walkable cell centers for collectible placement (used for
 * the climate field logs). Samples without replacement, so every returned
 * spot is on a different cell and always walkable.
 *
 * @param count How many spots are needed (e.g. `logs.length`).
 * @param map World map grid (0 = walkable).
 * @param random RNG function (injectable for tests).
 * @returns Up to `count` distinct walkable cell centers.
 *
 * @example
 * ```ts
 * pickupSpots(4, buildLabMap(), seededRandom) // => 4 distinct cells
 * pickupSpots(4, emptyMap) // => [] (nothing walkable, engine skips logs)
 * ```
 */
export function pickupSpots(
  count: number,
  map: WorldMap,
  random: () => number = Math.random,
): Array<{ x: number; y: number }> {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  const walkable: Array<{ x: number; y: number }> = [];
  for (let row = 0; row < map.length; row++) {
    const line = map[row] ?? [];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === 0) walkable.push({ x: col + 0.5, y: row + 0.5 });
    }
  }
  // Fisher-Yates with the injected RNG: sampling without replacement.
  for (let i = walkable.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = walkable[i];
    walkable[i] = walkable[j];
    walkable[j] = tmp;
  }
  return walkable.slice(0, Math.min(safeCount, walkable.length));
}
