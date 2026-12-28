import { describe, expect, it } from "vitest";
import { buildLabMap, canWalkTo } from "./map";

describe("buildLabMap", () => {
  it("is 32x32 with closed borders", () => {
    const map = buildLabMap();
    expect(map).toHaveLength(32);
    for (const row of map) {
      expect(row).toHaveLength(32);
    }
    // Closed border: every edge cell is a wall.
    for (let i = 0; i < 32; i++) {
      expect(map[0][i]).not.toBe(0);
      expect(map[31][i]).not.toBe(0);
      expect(map[i][0]).not.toBe(0);
      expect(map[i][31]).not.toBe(0);
    }
  });

  it("is deterministic", () => {
    expect(JSON.stringify(buildLabMap())).toBe(JSON.stringify(buildLabMap()));
  });

  it("has walkable interior", () => {
    const map = buildLabMap();
    const openCells = map.flat().filter((v) => v === 0).length;
    expect(openCells).toBeGreaterThan(200);
    expect(canWalkTo(map, 2.5, 2.5, 0.25)).toBe(true);
  });
});

describe("canWalkTo", () => {
  const map = buildLabMap();

  it("allows open floor", () => {
    expect(canWalkTo(map, 4.5, 4.5, 0.25)).toBe(true);
  });

  it("blocks positions inside walls", () => {
    expect(canWalkTo(map, 0.5, 4.5, 0.25)).toBe(false); // border column
    expect(canWalkTo(map, 8.5, 3.5, 0.25)).toBe(false); // inside the x=8 wall cell
    expect(canWalkTo(map, 7.5, 3.5, 0.25)).toBe(true); // beside the wall, walkable
  });

  it("respects the radius against border walls", () => {
    // Border at x=0: with radius 0.25, x must be >= 0.25+.
    expect(canWalkTo(map, 0.2, 16.5, 0.25)).toBe(false);
    expect(canWalkTo(map, 1.3, 16.5, 0.25)).toBe(true);
  });
});
