import { describe, expect, it } from "vitest";
import { buildLabMap } from "./map";
import { pickupSpots, randomWalkablePoint, shouldSpawnCat } from "./pickup";

describe("shouldSpawnCat", () => {
  it("waits for the full interval and fires right after it", () => {
    expect(shouldSpawnCat(1000, 0, 15_000)).toBe(false);
    expect(shouldSpawnCat(16_000, 1000, 15_000)).toBe(true);
  });
});

describe("randomWalkablePoint", () => {
  it("returns the center of a walkable cell", () => {
    // First roll picks col 2, second roll picks row 3.
    const rolls = [0.25, 0.35];
    const p = randomWalkablePoint(
      (c, r) => c === 2 && r === 3,
      10,
      10,
      () => {
        const v = rolls.shift() ?? 0;
        rolls.push(v);
        return v;
      },
    );
    expect(p).toEqual({ x: 2.5, y: 3.5 });
  });

  it("falls back to an off-map point when nothing is walkable", () => {
    const p = randomWalkablePoint(
      () => false,
      4,
      4,
      () => 0.5,
    );
    expect(p).toEqual({ x: -1, y: -1 });
  });
});

describe("pickupSpots (climate field logs, REQ-049)", () => {
  it("returns as many distinct walkable cells as requested on buildLabMap()", () => {
    const map = buildLabMap();
    const spots = pickupSpots(4, map, Math.random);
    expect(spots.length).toBe(4);
    const keys = new Set(spots.map((s) => `${s.x},${s.y}`));
    expect(keys.size).toBe(4);
    for (const spot of spots) {
      expect(map[Math.floor(spot.y)]?.[Math.floor(spot.x)]).toBe(0);
      // Cell centers, never wall-adjacent fractional positions.
      expect(spot.x % 0.5).toBe(0);
      expect(spot.y % 0.5).toBe(0);
    }
  });

  it("is deterministic with the same RNG sequence", () => {
    const a = pickupSpots(3, buildLabMap(), seeded(7));
    const b = pickupSpots(3, buildLabMap(), seeded(7));
    expect(a).toEqual(b);
  });

  it("never repeats a cell and covers at most the walkable cells", () => {
    const map = [
      [1, 0, 0],
      [0, 1, 0],
    ];
    const spots = pickupSpots(10, map, Math.random);
    expect(spots.length).toBe(4); // only 4 walkable cells exist
    const keys = new Set(spots.map((s) => `${s.x},${s.y}`));
    expect(keys.size).toBe(4);
  });

  it("returns nothing when the map has no walkable cells or count is 0", () => {
    expect(
      pickupSpots(
        4,
        [
          [1, 1],
          [1, 1],
        ],
        Math.random,
      ),
    ).toEqual([]);
    expect(pickupSpots(0, buildLabMap(), Math.random)).toEqual([]);
  });
});

/** Deterministic LCG for tests: same seed, same sequence. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}
