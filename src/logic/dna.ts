/**
 * DNA logic ported from the `mysterious-organism` repo
 * (https://github.com/Ariel-GonzAguer/mysterious-organism).
 *
 * Pure module: no dependencies, safe to test in isolation.
 */

/** The four DNA bases. */
export type DnaBase = "A" | "T" | "C" | "G";

/** A DNA strand is a fixed-length array of 15 bases. */
export type Strand = readonly DnaBase[];

/** Number of bases in a strand (fixed by the original exercise). */
export const STRAND_LENGTH = 15;

const DNA_BASES: readonly DnaBase[] = ["A", "T", "C", "G"];

/**
 * Returns a random DNA base.
 *
 * @returns One of "A", "T", "C", "G".
 *
 * @example
 * ```ts
 * const base = returnRandBase() // "G"
 * ```
 */
export function returnRandBase(): DnaBase {
  return DNA_BASES[Math.floor(Math.random() * DNA_BASES.length)];
}

/**
 * Builds a random DNA strand of exactly 15 bases.
 *
 * @returns A new strand of {@link STRAND_LENGTH} random bases.
 *
 * @example
 * ```ts
 * const strand = mockUpStrand() // ["A", "C", "T", ...]
 * strand.length // 15
 * ```
 */
export function mockUpStrand(): DnaBase[] {
  return Array.from({ length: STRAND_LENGTH }, () => returnRandBase());
}

/** A specimen produced by the factory: numbered organism with a strand. */
export interface Specimen {
  readonly specimenNum: number;
  readonly dna: DnaBase[];
  /**
   * Mutates exactly one random position with a different base.
   * @returns The mutated strand.
   */
  mutate(): DnaBase[];
  /**
   * Percentage of matching positions with another specimen (0-100).
   * @param other Specimen to compare against.
   */
  compareDNA(other: Specimen): number;
  /**
   * True when a single base (C or G, counted separately) reaches >= 60%
   * of the strand, mirroring the original exercise's condition.
   */
  willLikelySurvive(): boolean;
}

/**
 * Picks a base that differs from the given one.
 *
 * @param current Base to avoid.
 * @returns A random base different from `current`.
 */
function pickDifferentBase(current: DnaBase): DnaBase {
  let next = returnRandBase();
  while (next === current) {
    next = returnRandBase();
  }
  return next;
}

/**
 * Factory for a specimen with the `mysterious-organism` behavior.
 *
 * Compared to the original repo, `mutate()` picks a random *index*
 * (not `indexOf(randomValue)`, which always hit the first occurrence)
 * and guarantees the new base differs from the old one.
 *
 * @param number Specimen number.
 * @param dna Initial strand (copied, 15 bases expected).
 * @returns The specimen with `mutate`, `compareDNA` and `willLikelySurvive`.
 *
 * @example
 * ```ts
 * const s = createSpecimen(1, mockUpStrand())
 * s.mutate()
 * s.compareDNA(other) // 73.33
 * s.willLikelySurvive() // true | false
 * ```
 */
export function createSpecimen(number: number, dna: readonly DnaBase[]): Specimen {
  const strand: DnaBase[] = [...dna];

  return {
    specimenNum: number,
    dna: strand,

    mutate() {
      const index = Math.floor(Math.random() * strand.length);
      strand[index] = pickDifferentBase(strand[index]);
      return strand;
    },

    compareDNA(other: Specimen): number {
      let coincidences = 0;
      for (let i = 0; i < strand.length; i++) {
        if (strand[i] === other.dna[i]) {
          coincidences++;
        }
      }
      return (coincidences / strand.length) * 100;
    },

    willLikelySurvive(): boolean {
      let countC = 0;
      let countG = 0;
      for (const base of strand) {
        if (base === "C") countC++;
        else if (base === "G") countG++;
      }
      // Original condition: C >= 60% OR G >= 60% (not their sum).
      return (countC / strand.length) * 100 >= 60 || (countG / strand.length) * 100 >= 60;
    },
  };
}

/**
 * Generates viable specimens (as the original `while` loop did):
 * keeps creating specimens until `target` of them survive, capped by
 * `maxAttempts`.
 *
 * @param target How many viable specimens to collect.
 * @param maxAttempts Upper bound on creation attempts.
 * @returns Up to `target` viable specimens with sequential numbers.
 *
 * @example
 * ```ts
 * const viables = collectViableSpecimens(30, 10000)
 * viables.length // <= 30
 * ```
 */
export function collectViableSpecimens(target: number, maxAttempts: number): Specimen[] {
  const viables: Specimen[] = [];
  let attempts = 0;
  while (viables.length < target && attempts < maxAttempts) {
    const specimen = createSpecimen(attempts + 1, mockUpStrand());
    if (specimen.willLikelySurvive()) {
      viables.push(specimen);
    }
    attempts++;
  }
  return viables;
}
