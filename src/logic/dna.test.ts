import { describe, expect, it, vi } from "vitest";
import {
  collectViableSpecimens,
  createSpecimen,
  mockUpStrand,
  returnRandBase,
  STRAND_LENGTH,
  type DnaBase,
} from "./dna";

/** Builds an explicit strand for deterministic assertions. */
function strand(...bases: DnaBase[]): DnaBase[] {
  return bases;
}

describe("returnRandBase", () => {
  it("only returns valid bases over many samples", () => {
    const valid = new Set(["A", "T", "C", "G"]);
    for (let i = 0; i < 500; i++) {
      expect(valid.has(returnRandBase())).toBe(true);
    }
  });
});

describe("mockUpStrand", () => {
  it("returns exactly 15 bases", () => {
    const s = mockUpStrand();
    expect(s).toHaveLength(STRAND_LENGTH);
    expect(s).toHaveLength(15);
  });

  it("returns only valid bases", () => {
    const valid = new Set(["A", "T", "C", "G"]);
    for (let i = 0; i < 100; i++) {
      for (const base of mockUpStrand()) {
        expect(valid.has(base)).toBe(true);
      }
    }
  });
});

describe("createSpecimen().mutate", () => {
  it("changes exactly one position and never keeps the same base", () => {
    // First call picks the index (0 -> position 0), the rest pick the new base
    // (0.5 -> "C", which differs from the current "A").
    vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValue(0.5);
    const original = strand(
      "A",
      "T",
      "C",
      "G",
      "A",
      "T",
      "C",
      "G",
      "A",
      "T",
      "C",
      "G",
      "A",
      "T",
      "C",
    );
    const s = createSpecimen(1, original);
    const before = [...s.dna];

    s.mutate();

    expect(s.dna).toHaveLength(15);
    // Exactly one position differs.
    const diffs = s.dna.filter((b, i) => b !== before[i]);
    expect(diffs).toHaveLength(1);
    // The mutated base differs from the previous one (bug fix vs original repo).
    expect(s.dna[0]).not.toBe(before[0]);
    vi.restoreAllMocks();
  });

  it("picks a random index, not the first occurrence of a random value", () => {
    // First call: 0.99 -> index floor(0.99 * 15) = 14. Then base picks return
    // 0.5 -> "C" (differs from the current "A").
    vi.spyOn(Math, "random").mockReturnValueOnce(0.99).mockReturnValue(0.5);
    const original = strand(
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
    );
    const s = createSpecimen(1, original);

    s.mutate();

    // Only the last position may change; positions 0..13 stay identical.
    expect(s.dna.slice(0, 14)).toEqual(original.slice(0, 14));
    expect(s.dna[14]).not.toBe("A");
    vi.restoreAllMocks();
  });

  it("mutates repeatedly without changing strand length", () => {
    const s = createSpecimen(1, mockUpStrand());
    for (let i = 0; i < 20; i++) {
      s.mutate();
      expect(s.dna).toHaveLength(15);
    }
  });
});

describe("createSpecimen().compareDNA", () => {
  it("returns 100 for identical strands", () => {
    const dna = strand("A", "T", "C", "G", "A", "T", "C", "G", "A", "T", "C", "G", "A", "T", "C");
    const a = createSpecimen(1, dna);
    const b = createSpecimen(2, dna);
    expect(a.compareDNA(b)).toBe(100);
  });

  it("returns 0 for fully different strands", () => {
    const a = createSpecimen(1, strand(...(Array(15).fill("A") as DnaBase[])));
    const b = createSpecimen(2, strand(...(Array(15).fill("T") as DnaBase[])));
    expect(a.compareDNA(b)).toBe(0);
  });

  it("returns the percentage of matching positions", () => {
    // 9 of 15 match -> 60%.
    const a = createSpecimen(
      1,
      strand("A", "A", "A", "A", "A", "A", "A", "A", "A", "T", "T", "T", "T", "T", "T"),
    );
    const b = createSpecimen(
      2,
      strand("A", "A", "A", "A", "A", "A", "A", "A", "A", "C", "C", "C", "C", "C", "C"),
    );
    expect(a.compareDNA(b)).toBe(60);
  });

  it("is symmetric", () => {
    const a = createSpecimen(1, mockUpStrand());
    const b = createSpecimen(2, mockUpStrand());
    expect(a.compareDNA(b)).toBe(b.compareDNA(a));
  });
});

describe("createSpecimen().willLikelySurvive", () => {
  it("is true when C alone reaches 60% (9 of 15)", () => {
    const dna = strand("C", "C", "C", "C", "C", "C", "C", "C", "C", "A", "A", "A", "A", "A", "A");
    expect(createSpecimen(1, dna).willLikelySurvive()).toBe(true);
  });

  it("is true when G alone reaches 60% (9 of 15)", () => {
    const dna = strand("G", "G", "G", "G", "G", "G", "G", "G", "G", "T", "T", "T", "T", "T", "T");
    expect(createSpecimen(1, dna).willLikelySurvive()).toBe(true);
  });

  it("is false when neither C nor G reaches 60% individually, even if summed", () => {
    // C = 8, G = 7: together 15/15, but the original condition does not sum.
    const dna = strand("C", "C", "C", "C", "C", "C", "C", "C", "G", "G", "G", "G", "G", "G", "G");
    expect(createSpecimen(1, dna).willLikelySurvive()).toBe(false);
  });

  it("is false when no base reaches the threshold", () => {
    const dna = strand("A", "A", "A", "A", "A", "A", "A", "A", "T", "T", "T", "T", "T", "T", "T");
    expect(createSpecimen(1, dna).willLikelySurvive()).toBe(false);
  });
});

describe("collectViableSpecimens", () => {
  it("collects only viable specimens up to the target", () => {
    const viables = collectViableSpecimens(5, 10000);
    expect(viables.length).toBeLessThanOrEqual(5);
    for (const s of viables) {
      expect(s.willLikelySurvive()).toBe(true);
    }
  });

  it("respects the attempt cap", () => {
    const viables = collectViableSpecimens(10, 3);
    expect(viables.length).toBeLessThanOrEqual(3);
  });
});
