import { describe, expect, it } from "vitest";
import {
  CRITICAL_COLOR,
  HEALTHY_COLOR,
  MID_COLOR,
  damageColor,
  damageFeedback,
  lifeBarGeom,
  radarPoint,
} from "./combatFeedback";

describe("damageColor", () => {
  it("is rose when healthy, deep red near death", () => {
    expect(damageColor(1)).toBe(HEALTHY_COLOR);
    expect(damageColor(0)).toBe(CRITICAL_COLOR);
  });

  it("crosses crimson at half life and changes on every step", () => {
    expect(damageColor(0.5)).toBe(MID_COLOR);
    expect(damageColor(0.9)).not.toBe(damageColor(0.8));
    expect(damageColor(0.2)).not.toBe(damageColor(0.1));
  });

  it("clamps out-of-range fractions", () => {
    expect(damageColor(5)).toBe(HEALTHY_COLOR);
    expect(damageColor(-3)).toBe(CRITICAL_COLOR);
  });
});

describe("damageFeedback", () => {
  it("returns no overlay before damage or after the fade", () => {
    expect(damageFeedback(1000, 0, false).alpha).toBe(0);
    expect(damageFeedback(1000, 1000, false).alpha).toBeGreaterThan(0);
    expect(damageFeedback(1600, 1000, false).alpha).toBe(0);
  });

  it("fades linearly over ~500 ms", () => {
    const start = damageFeedback(1000, 1000, false).alpha;
    const mid = damageFeedback(1250, 1000, false).alpha;
    expect(start).toBeCloseTo(0.45);
    expect(mid).toBeCloseTo(0.225);
    expect(mid).toBeLessThan(start);
  });

  it("uses a static lower alpha under reduce-motion", () => {
    expect(damageFeedback(1250, 1000, true).alpha).toBe(0.25);
  });
});

describe("radarPoint", () => {
  it("places an object straight ahead above the center", () => {
    const p = radarPoint(0, 0, 0, 2, 0, 8);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(-0.25);
  });

  it("rotates with the look direction", () => {
    // Facing +y: an object at +y is straight ahead.
    const p = radarPoint(0, 0, Math.PI / 2, 0, 2, 8);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(-0.25);
  });

  it("pins far objects to the ring edge", () => {
    const p = radarPoint(0, 0, 0, 99, 0, 8);
    expect(Math.hypot(p.x, p.y)).toBeCloseTo(0.92);
  });

  it("keeps an object at the player exactly centered", () => {
    const p = radarPoint(3, 4, 1.2, 3, 4, 8);
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBeCloseTo(0);
  });
});

describe("lifeBarGeom", () => {
  it("centers the bar above the billboard with proportional fill", () => {
    const bar = lifeBarGeom(160, 30, 100, 0.5);
    expect(bar.x).toBe(130);
    expect(bar.y).toBe(92);
    expect(bar.w).toBe(60);
    expect(bar.h).toBe(5);
    expect(bar.fillW).toBe(30);
  });

  it("clamps negative life to zero fill", () => {
    expect(lifeBarGeom(160, 30, 100, -0.5).fillW).toBe(0);
  });
});
