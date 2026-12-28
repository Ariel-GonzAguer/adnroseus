/** Grid world map used by the raycaster and movement. */

/** A row of the grid: 0 = empty, non-zero = wall id. */
export type MapRow = readonly number[];

/** A world map: array of rows, each row a column strip. */
export type WorldMap = readonly MapRow[];

/**
 * Builds a closed 32x32 map: solid border, a few inner walls and rooms.
 * Deterministic (no randomness) so tests and gameplay see the same world.
 *
 * @returns The 32x32 grid with closed borders.
 *
 * @example
 * ```ts
 * const map = buildLabMap()
 * map[0][0] // 1 (border wall)
 * ```
 */
export function buildLabMap(): WorldMap {
  const size = 32;
  const grid: number[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0),
  );

  // Closed border.
  for (let i = 0; i < size; i++) {
    grid[0][i] = 1;
    grid[size - 1][i] = 1;
    grid[i][0] = 1;
    grid[i][size - 1] = 1;
  }

  // Inner structures: corridors and rooms (deterministic layout).
  const walls: Array<[number, number]> = [
    // Vertical wall at x=8, y in [2..10] with a gap at y=6 (doorway).
    ...sequence(2, 10)
      .filter((y) => y !== 6)
      .map((y) => [8, y] as [number, number]),
    // Horizontal wall at y=16, x in [14..22] with a gap at x=18.
    ...sequence(14, 22)
      .filter((x) => x !== 18)
      .map((x) => [x, 16] as [number, number]),
    // A room in the top-right quadrant: top wall and right wall.
    ...sequence(20, 28).map((x) => [x, 6] as [number, number]),
    ...sequence(6, 12).map((y) => [28, y] as [number, number]),
  ];
  for (const [x, y] of walls) {
    grid[y][x] = 1;
  }

  return grid;
}

/** Inclusive integer sequence helper. */
function sequence(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) {
    out.push(i);
  }
  return out;
}

/**
 * Checks whether a circle of `radius` at (x, y) fits in walkable space.
 *
 * @param map Grid map.
 * @param x Position x in grid units.
 * @param y Position y in grid units.
 * @param radius Collision radius in grid units (e.g. 0.25).
 * @returns True when the circle does not intersect any wall cell.
 *
 * @example
 * ```ts
 * canWalkTo(map, 2.5, 2.5, 0.25) // true (open floor)
 * canWalkTo(map, 1.1, 2.5, 0.25) // false (border wall at x=1)
 * ```
 */
export function canWalkTo(map: WorldMap, x: number, y: number, radius: number): boolean {
  const points: Array<[number, number]> = [
    [x, y],
    [x - radius, y],
    [x + radius, y],
    [x, y - radius],
    [x, y + radius],
  ];
  for (const [px, py] of points) {
    const cx = Math.floor(px);
    const cy = Math.floor(py);
    const row = map[cy];
    if (row === undefined || row[cx] === undefined || row[cx] !== 0) {
      return false;
    }
  }
  return true;
}
