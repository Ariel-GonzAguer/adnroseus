/**
 * Unit tests for the pure climate model: the ocean stress meter (REQ-047)
 * and the climate-driven extra mutations per wave (REQ-048).
 */
import { describe, expect, it } from "vitest";
import {
  BASE_PH,
  MAX_STRESS_MUTATIONS,
  MAX_STRESS_WAVE,
  oceanStress,
  stressMutations,
} from "./climate";

describe("oceanStress", () => {
  it("returns the baseline ocean at wave 1", () => {
    const base = oceanStress(1);
    expect(base.level).toBe(0);
    expect(base.ph).toBe(8.1);
    expect(base.tempAnomaly).toBe(0);
    expect(BASE_PH).toBe(8.1);
  });

  it("saturates at MAX_STRESS_WAVE and stays there for higher waves", () => {
    const full = oceanStress(MAX_STRESS_WAVE);
    expect(full.level).toBe(1);
    expect(full.ph).toBe(7.7);
    expect(full.tempAnomaly).toBe(2);
    for (let wave = MAX_STRESS_WAVE; wave <= 15; wave++) {
      expect(oceanStress(wave)).toEqual(full);
    }
  });

  it("is monotonically non-decreasing across waves 1..15 (level in 0..1)", () => {
    let prev = oceanStress(1);
    for (let wave = 2; wave <= 15; wave++) {
      const cur = oceanStress(wave);
      expect(cur.level).toBeGreaterThanOrEqual(prev.level);
      expect(cur.level).toBeGreaterThanOrEqual(0);
      expect(cur.level).toBeLessThanOrEqual(1);
      expect(cur.ph).toBeLessThanOrEqual(prev.ph);
      expect(cur.tempAnomaly).toBeGreaterThanOrEqual(prev.tempAnomaly);
      prev = cur;
    }
  });

  it("is pure and deterministic (same input, same output)", () => {
    for (let wave = 1; wave <= 15; wave++) {
      expect(oceanStress(wave)).toEqual(oceanStress(wave));
    }
    // Values are derived from the wave only: calling with a fresh context
    // (a second call) cannot drift.
    expect(oceanStress(4).level).toBeCloseTo(3 / 9, 10);
  });

  it("falls back to wave 1 for out-of-range input", () => {
    expect(oceanStress(0)).toEqual(oceanStress(1));
    expect(oceanStress(-7)).toEqual(oceanStress(1));
    expect(oceanStress(Number.NaN)).toEqual(oceanStress(1));
  });
});

describe("stressMutations", () => {
  it("adds no mutations on waves 1-2 (unchanged game start)", () => {
    expect(stressMutations(1)).toBe(0);
    expect(stressMutations(2)).toBe(0);
  });

  it("grows +1 every two waves up to the explicit cap", () => {
    expect(stressMutations(3)).toBe(1);
    expect(stressMutations(4)).toBe(1);
    expect(stressMutations(5)).toBe(2);
    expect(stressMutations(7)).toBe(3);
    expect(stressMutations(9)).toBe(MAX_STRESS_MUTATIONS);
    expect(MAX_STRESS_MUTATIONS).toBe(4);
  });

  it("never decreases with the wave and stays capped across 1..15", () => {
    let prev = stressMutations(1);
    for (let wave = 2; wave <= 15; wave++) {
      const cur = stressMutations(wave);
      expect(cur).toBeGreaterThanOrEqual(prev);
      expect(cur).toBeLessThanOrEqual(MAX_STRESS_MUTATIONS);
      prev = cur;
    }
    expect(stressMutations(15)).toBe(MAX_STRESS_MUTATIONS);
  });

  it("falls back to 0 mutations for out-of-range input", () => {
    expect(stressMutations(0)).toBe(0);
    expect(stressMutations(Number.NaN)).toBe(0);
  });
});
