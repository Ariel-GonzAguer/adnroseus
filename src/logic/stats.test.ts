import { describe, expect, it } from "vitest";
import { type DnaBase, type Strand } from "./dna";
import { deriveStats, STAT_RANGES } from "./stats";

/** Builds an explicit strand for deterministic assertions. */
function strand(...bases: DnaBase[]): DnaBase[] {
  return bases;
}

/** Fills a 15-base strand with a repeated base. */
function fill(base: DnaBase): DnaBase[] {
  return Array.from({ length: 15 }, () => base);
}

describe("deriveStats", () => {
  it("is deterministic: same strand, same stats", () => {
    const dna = strand("A", "T", "C", "G", "A", "T", "C", "G", "A", "T", "C", "G", "A", "T", "C");
    expect(deriveStats(dna)).toEqual(deriveStats([...dna]));
  });

  it("returns the minimum stats for an all-A/T strand", () => {
    // All T: no GC, max T, no A.
    const allT = deriveStats(fill("T"));
    expect(allT.life).toBe(STAT_RANGES.life.min);
    expect(allT.damage).toBe(STAT_RANGES.damage.max);
    expect(allT.speed).toBe(STAT_RANGES.speed.min);
  });

  it("returns the maximum stats for an all-C/G strand with all A", () => {
    // All C: max GC, no T, no A.
    const allC = deriveStats(fill("C"));
    expect(allC.life).toBe(STAT_RANGES.life.max);
    expect(allC.damage).toBe(STAT_RANGES.damage.min);
    expect(allC.speed).toBe(STAT_RANGES.speed.min);

    // All A: no GC, no T, max A.
    const allA = deriveStats(fill("A"));
    expect(allA.life).toBe(STAT_RANGES.life.min);
    expect(allA.damage).toBe(STAT_RANGES.damage.min);
    expect(allA.speed).toBe(STAT_RANGES.speed.max);

    // All G: max GC (same life as all C).
    const allG = deriveStats(fill("G"));
    expect(allG.life).toBe(STAT_RANGES.life.max);
  });

  it("handles mixed strands within documented ranges", () => {
    const samples: Strand[] = [
      fill("A"),
      fill("T"),
      fill("C"),
      fill("G"),
      strand("A", "T", "C", "G", "A", "T", "C", "G", "A", "T", "C", "G", "A", "T", "C"),
      strand("C", "C", "C", "C", "C", "G", "G", "G", "G", "G", "A", "A", "T", "T", "T"),
    ];
    for (const dna of samples) {
      const s = deriveStats(dna);
      expect(s.life).toBeGreaterThanOrEqual(STAT_RANGES.life.min);
      expect(s.life).toBeLessThanOrEqual(STAT_RANGES.life.max);
      expect(s.damage).toBeGreaterThanOrEqual(STAT_RANGES.damage.min);
      expect(s.damage).toBeLessThanOrEqual(STAT_RANGES.damage.max);
      expect(s.speed).toBeGreaterThanOrEqual(STAT_RANGES.speed.min);
      expect(s.speed).toBeLessThanOrEqual(STAT_RANGES.speed.max);
    }
  });

  it("keeps stats close for strands with >= 60% similarity", () => {
    // base: 15 positions; variant differs in exactly 6 positions (60% match).
    const base = strand("A", "A", "A", "A", "A", "A", "A", "A", "A", "T", "T", "T", "T", "T", "T");
    const variant = strand(
      "C",
      "C",
      "C",
      "C",
      "C",
      "C",
      "A",
      "A",
      "A",
      "T",
      "T",
      "T",
      "T",
      "T",
      "T",
    );
    // Sanity: 9 of 15 positions match.
    const matches = base.filter((b, i) => b === variant[i]).length;
    expect(matches).toBe(9);

    const a = deriveStats(base);
    const b = deriveStats(variant);
    // Bounded deltas: life <= 24, damage <= 7, speed <= 20 (see JSDoc).
    expect(Math.abs(a.life - b.life)).toBeLessThanOrEqual(24);
    expect(Math.abs(a.damage - b.damage)).toBeLessThanOrEqual(7);
    expect(Math.abs(a.speed - b.speed)).toBeLessThanOrEqual(20);
  });

  it("distinguishes extreme genomes", () => {
    const tough = deriveStats(fill("C"));
    const fragile = deriveStats(fill("T"));
    expect(tough.life).toBeGreaterThan(fragile.life);
    expect(fragile.damage).toBeGreaterThan(tough.damage);
  });
});
