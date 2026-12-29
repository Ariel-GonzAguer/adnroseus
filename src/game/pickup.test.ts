import { describe, expect, it } from "vitest";
import { randomWalkablePoint, shouldSpawnCat } from "./pickup";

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
