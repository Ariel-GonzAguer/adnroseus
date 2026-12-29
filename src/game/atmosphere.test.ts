/**
 * Unit tests for the pure ocean helpers: texel wrap, underwater fog,
 * caustics, sway, per-cell growth variants and ambient particles.
 */
import { describe, expect, it } from "vitest";
import {
  CAUSTIC_PERIOD_MS,
  FOG_CUTOFF,
  FOG_WATER,
  MAX_BUBBLES,
  MAX_SNOW,
  bubbles,
  causticPhase,
  floorTexel,
  fogMix,
  fogStrength,
  growthVariant,
  snowParticles,
  swayPhase,
} from "./atmosphere";

describe("floorTexel", () => {
  it("maps world coordinates to integer texel cells", () => {
    expect(floorTexel(0, 0, 64)).toEqual({ tx: 0, ty: 0 });
    expect(floorTexel(1.5, 0.25, 64)).toEqual({ tx: 32, ty: 16 });
    expect(floorTexel(0.999, 0.001, 64)).toEqual({ tx: 63, ty: 0 });
  });

  it("wraps negative coordinates instead of returning negative texels", () => {
    expect(floorTexel(-0.25, -1.25, 64)).toEqual({ tx: 48, ty: 48 });
    expect(floorTexel(-1, -1, 64)).toEqual({ tx: 0, ty: 0 });
    const { tx, ty } = floorTexel(-3.7, -0.01, 100);
    expect(tx).toBeGreaterThanOrEqual(0);
    expect(tx).toBeLessThan(100);
    expect(ty).toBeGreaterThanOrEqual(0);
    expect(ty).toBeLessThan(100);
  });

  it("is periodic with the tile size", () => {
    expect(floorTexel(2.3, 5.7, 64)).toEqual(floorTexel(2.3 + 3, 5.7 + 2, 64));
  });
});

describe("fogMix / fogStrength", () => {
  it("returns the original color at distance 0", () => {
    expect(fogMix(0xff0000, 0)).toBe(0xff0000);
    expect(fogMix(0x336699, 0)).toBe(0x336699);
    expect(fogStrength(0)).toEqual([0, 0, 0]);
  });

  it("returns the exact water color at and beyond the cutoff", () => {
    expect(fogMix(0xff0000, FOG_CUTOFF)).toBe(0x0a1a2a);
    expect(fogMix(0xffffff, FOG_CUTOFF + 10)).toBe(0x0a1a2a);
    expect(fogStrength(FOG_CUTOFF)).toEqual([1, 1, 1]);
  });

  it("attenuates red faster than blue at the same distance (3 distances)", () => {
    for (const dist of [1.5, 4, 7]) {
      const [sr, sg, sb] = fogStrength(dist);
      expect(sr).toBeGreaterThan(sg);
      expect(sg).toBeGreaterThan(sb);
      expect(sb).toBeGreaterThanOrEqual(0);
      expect(sr).toBeLessThanOrEqual(1);
    }
    // A pure red wall loses most of its red while keeping more blue.
    const near = fogMix(0xff0000, 2);
    const far = fogMix(0xff0000, 7);
    const redNear = (near >> 16) & 0xff;
    const blueNear = near & 0xff;
    const redFar = (far >> 16) & 0xff;
    const blueFar = far & 0xff;
    expect(redFar / redNear).toBeLessThan(blueFar / blueNear);
  });

  it("moves every channel toward the water color", () => {
    const mixed = fogMix(0xffffff, 4);
    const r = (mixed >> 16) & 0xff;
    const g = (mixed >> 8) & 0xff;
    const b = mixed & 0xff;
    expect(r).toBeGreaterThan(FOG_WATER.r);
    expect(r).toBeLessThan(255);
    expect(g).toBeGreaterThan(FOG_WATER.g);
    expect(b).toBeGreaterThan(FOG_WATER.b);
  });
});

describe("causticPhase", () => {
  it("is deterministic for the same inputs", () => {
    expect(causticPhase(1000, 3, 4)).toBe(causticPhase(1000, 3, 4));
    expect(causticPhase(1234.5, 7, 9)).toBe(causticPhase(1234.5, 7, 9));
  });

  it("is periodic with CAUSTIC_PERIOD_MS and stays in [-1, 1]", () => {
    expect(causticPhase(1000, 3, 4)).toBeCloseTo(causticPhase(1000 + CAUSTIC_PERIOD_MS, 3, 4), 10);
    for (let t = 0; t < 12000; t += 333) {
      const v = causticPhase(t, t % 17, t % 11);
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("changes over time and space", () => {
    expect(causticPhase(0, 0, 0)).not.toBeCloseTo(causticPhase(500, 0, 0), 3);
    expect(causticPhase(0, 2, 0)).not.toBeCloseTo(causticPhase(0, 9, 0), 3);
  });
});

describe("swayPhase", () => {
  it("is deterministic and periodic", () => {
    expect(swayPhase(4.5, 600)).toBe(swayPhase(4.5, 600));
    expect(swayPhase(4.5, 600)).toBeCloseTo(swayPhase(4.5, 600 + 2400), 10);
    expect(swayPhase(4.5, 0)).not.toBeCloseTo(swayPhase(4.5, 600), 3);
  });

  it("gives different phases to different coordinates", () => {
    expect(swayPhase(1.5, 300)).not.toBeCloseTo(swayPhase(9.25, 300), 3);
  });
});

describe("growthVariant", () => {
  it("is stable for the same cell and side", () => {
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) {
        expect(growthVariant(x, y, 0, 4)).toBe(growthVariant(x, y, 0, 4));
      }
    }
  });

  it("spreads across 100 cells without collapsing to one variant", () => {
    const counts = [0, 0, 0, 0];
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) {
        const v = growthVariant(x, y, x % 2, 4);
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(4);
        counts[v]++;
      }
    }
    // Every variant shows up and none dominates completely.
    for (const count of counts) {
      expect(count).toBeGreaterThan(10);
    }
  });

  it("distinguishes cells and sides", () => {
    const values = new Set<number>();
    for (let x = 0; x < 10; x++) {
      for (let y = 0; y < 10; y++) {
        values.add(growthVariant(x, y, 0, 8));
        values.add(growthVariant(x, y, 1, 8));
      }
    }
    expect(values.size).toBeGreaterThan(1);
    expect(growthVariant(1, 2, 0, 1)).toBe(0);
  });
});

describe("marine snow and bubbles", () => {
  it("creates at most MAX_SNOW particles with screen-space fields", () => {
    const snow = snowParticles(0, 1000, 320, 240, false);
    expect(snow.length).toBe(MAX_SNOW);
    expect(MAX_SNOW).toBeLessThanOrEqual(60);
    for (const p of snow) {
      expect(p.width).toBeGreaterThan(0);
      expect(p.alpha).toBeGreaterThan(0);
      expect(p.alpha).toBeLessThanOrEqual(1);
    }
  });

  it("parallax depends on dir and time, but not on time with reduceMotion", () => {
    const a = snowParticles(0, 1000, 320, 240, false);
    const b = snowParticles(0.6, 1000, 320, 240, false);
    const c = snowParticles(0, 1600, 320, 240, false);
    const differs = (p: typeof a, q: typeof a) =>
      p.some((v, i) => Math.abs(v.x - q[i].x) > 0.5 || Math.abs(v.y - q[i].y) > 0.5);
    expect(differs(a, b)).toBe(true);
    expect(differs(a, c)).toBe(true);

    const frozen0 = snowParticles(0.6, 0, 320, 240, true);
    const frozen1 = snowParticles(0.6, 5000, 320, 240, true);
    expect(frozen1).toEqual(frozen0);
    // Reduced motion still keeps the directional parallax.
    expect(differs(frozen0, snowParticles(0, 0, 320, 240, true))).toBe(true);
  });

  it("emits at most MAX_BUBBLES rising bubbles and none with reduceMotion", () => {
    const b = bubbles(1000, 320, 240, false);
    expect(b.length).toBe(MAX_BUBBLES);
    expect(MAX_BUBBLES).toBeLessThanOrEqual(12);
    expect(bubbles(1000, 320, 240, true)).toEqual([]);
    // Deterministic: no Math.random in the particle field.
    expect(bubbles(1000, 320, 240, false)).toEqual(b);
  });
});
