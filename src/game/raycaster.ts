/**
 * Pure DDA raycaster for a grid map (classic FPS raycasting style).
 *
 * No canvas, no Phaser: input -> output, fully testable.
 */
import type { WorldMap } from "./map";

/** One cast ray: column index, perpendicular distance and hit wall side. */
export interface RayHit {
  /** Column of the screen this ray serves. */
  column: number;
  /** Perpendicular (fisheye-corrected) distance to the wall. */
  distance: number;
  /** Which axis the wall was hit on (0 = x-side, 1 = y-side). */
  side: 0 | 1;
  /** The wall grid value that was hit. */
  value: number;
  /** Horizontal hit coordinate inside the wall face, 0..1 (for texturing). */
  wallX: number;
  /** Column of the wall cell that was hit (for per-cell growth variants). */
  mapX: number;
  /** Row of the wall cell that was hit (for per-cell growth variants). */
  mapY: number;
}

/**
 * Casts `numColumns` rays from `pos` along `dir` spread by `fov`.
 *
 * Uses the classic DDA grid traversal. Distances are perpendicular
 * (projected on the camera plane), which removes fisheye.
 *
 * @param map Grid map (non-zero = wall).
 * @param pos Player position in grid units (x, y).
 * @param dir Player look angle in radians.
 * @param fov Field of view in radians (e.g. Math.PI / 3).
 * @param numColumns Number of rays (one per screen column).
 * @returns One {@link RayHit} per column, in order.
 *
 * @example
 * ```ts
 * const hits = castRays(map, { x: 2.5, y: 2.5 }, 0, Math.PI / 3, 320)
 * hits[160].distance // distance straight ahead
 * ```
 */
export function castRays(
  map: WorldMap,
  pos: { x: number; y: number },
  dir: number,
  fov: number,
  numColumns: number,
): RayHit[] {
  const hits: RayHit[] = [];
  for (let column = 0; column < numColumns; column++) {
    // Camera plane from -fov/2 to +fov/2.
    const offset = numColumns === 1 ? 0 : (column / (numColumns - 1) - 0.5) * fov;
    const rayAngle = dir + offset;
    const rayDirX = Math.cos(rayAngle);
    const rayDirY = Math.sin(rayAngle);

    // Current grid cell.
    let mapX = Math.floor(pos.x);
    let mapY = Math.floor(pos.y);
    if (map[mapY] === undefined || map[mapY][mapX] === undefined) {
      hits.push({
        column,
        distance: Number.POSITIVE_INFINITY,
        side: 0,
        value: 0,
        wallX: 0,
        mapX: -1,
        mapY: -1,
      });
      continue;
    }

    // DDA setup.
    const deltaDistX = rayDirX === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / rayDirX);
    const deltaDistY = rayDirY === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / rayDirY);
    const stepX = rayDirX < 0 ? -1 : 1;
    const stepY = rayDirY < 0 ? -1 : 1;
    let sideDistX = rayDirX < 0 ? (pos.x - mapX) * deltaDistX : (mapX + 1 - pos.x) * deltaDistX;
    let sideDistY = rayDirY < 0 ? (pos.y - mapY) * deltaDistY : (mapY + 1 - pos.y) * deltaDistY;

    // Traverse until a wall or the map edge (closed borders guarantee a hit).
    let side: 0 | 1 = 0;
    let value = 0;
    let hit = false;
    let guard = 0;
    while (!hit && guard < 512) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      if (map[mapY] === undefined || map[mapY][mapX] === undefined) break;
      if (map[mapY][mapX] !== 0) {
        hit = true;
        value = map[mapY][mapX];
      }
      guard++;
    }

    if (!hit) {
      hits.push({
        column,
        distance: Number.POSITIVE_INFINITY,
        side: 0,
        value: 0,
        wallX: 0,
        mapX: -1,
        mapY: -1,
      });
      continue;
    }

    // Perpendicular distance (fisheye correction).
    const perpDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
    // Horizontal hit coordinate inside the wall face (0..1), flipped per
    // ray direction so textures don't mirror between opposite views.
    let wallX = side === 0 ? pos.y + perpDist * rayDirY : pos.x + perpDist * rayDirX;
    wallX -= Math.floor(wallX);
    if (side === 0 && rayDirX > 0) wallX = 1 - wallX;
    if (side === 1 && rayDirY < 0) wallX = 1 - wallX;
    hits.push({ column, distance: Math.max(perpDist, 0.01), side, value, wallX, mapX, mapY });
  }
  return hits;
}
