import { describe, expect, it } from "vitest";
import { buildLabMap } from "./map";
import { castRays } from "./raycaster";

describe("castRays", () => {
  const map = buildLabMap();
  const fov = Math.PI / 3;

  it("returns one hit per column", () => {
    const hits = castRays(map, { x: 2.5, y: 2.5 }, 0, fov, 160);
    expect(hits).toHaveLength(160);
    for (let i = 0; i < 160; i++) {
      expect(hits[i].column).toBe(i);
    }
  });

  it("hits the border wall in closed maps (never infinite)", () => {
    const results = [0, Math.PI / 2, Math.PI, 1.23].flatMap((d) =>
      castRays(map, { x: 2.5, y: 2.5 }, d, fov, 60),
    );
    expect(results.every((h) => Number.isFinite(h.distance))).toBe(true);
  });

  it("is fisheye-corrected: center ray hits the facing wall squarely", () => {
    // Looking +x from (2.5, 2.5): the inner wall at x=8 spans y [2..10], so the
    // center ray (dir=0) hits it at 8 - 2.5 = 5.5 units.
    const hits = castRays(map, { x: 2.5, y: 2.5 }, 0, fov, 161);
    const center = hits[80];
    expect(center.distance).toBeCloseTo(5.5, 3);
  });

  it("computes wallX in [0,1) centered on the hit for straight-ahead rays", () => {
    // dir=0 from y=2.5: the x-side wall is struck at y=2.5 → wallX 0.5.
    const hitsX = castRays(map, { x: 2.5, y: 2.5 }, 0, fov, 161);
    const centerX = hitsX[80];
    expect(centerX.wallX).toBeGreaterThanOrEqual(0);
    expect(centerX.wallX).toBeLessThan(1);
    expect(centerX.wallX).toBeCloseTo(0.5, 3);
    // dir=-PI/2 from x=2.5: the y-side border is struck at x=2.5 → 0.5.
    const hitsY = castRays(map, { x: 2.5, y: 2.5 }, -Math.PI / 2, fov, 161);
    const centerY = hitsY[80];
    expect(centerY.side).toBe(1);
    expect(centerY.wallX).toBeCloseTo(0.5, 3);
  });

  it("value and side are consistent for border walls", () => {
    const hits = castRays(map, { x: 2.5, y: 2.5 }, 0, fov, 161);
    for (const h of hits) {
      expect(h.value).toBe(1);
      expect([0, 1]).toContain(h.side);
    }
  });

  it("handles positions on fractional cells", () => {
    const hits = castRays(map, { x: 5.3, y: 7.7 }, 2.2, fov, 80);
    expect(hits.every((h) => Number.isFinite(h.distance))).toBe(true);
  });
});
