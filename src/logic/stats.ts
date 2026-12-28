/**
 * Deterministic game stats derived from a DNA strand.
 *
 * Pure module: same strand in, same stats out, no randomness. This is what
 * makes mutations meaningful in gameplay — a creature's genome directly
 * drives its life, damage and speed.
 */
import type { DnaBase, Strand } from "./dna";

/** Combat stats of an organism. */
export interface OrganismStats {
  /** Hit points: 60 (all A/T) .. 120 (all C/G). Higher GC = tougher. */
  life: number;
  /** Damage per hit: 8 (no T) .. 25 (all T). Higher T = more aggressive. */
  damage: number;
  /** Movement speed: 70 (no A) .. 120 (all A). Higher A = faster. */
  speed: number;
}

/** Stat ranges (documented bounds, enforced by tests). */
export const STAT_RANGES = {
  life: { min: 60, max: 120 },
  damage: { min: 8, max: 25 },
  speed: { min: 70, max: 120 },
} as const;

/**
 * Counts occurrences of a single base in a strand.
 *
 * @param dna Strand to inspect.
 * @param base Base to count ("A", "T", "C" or "G").
 * @returns How many times the base appears.
 *
 * @example
 * ```ts
 * countBase(['A', 'C', 'C'], 'C') // 2
 * ```
 */
function countBase(dna: Strand, base: DnaBase): number {
  let count = 0;
  for (const b of dna) {
    if (b === base) count++;
  }
  return count;
}

/**
 * Derives combat stats from a strand.
 *
 * Formulas (n = 15 bases):
 * - life   = 60 + (C+G)/n * 60   → GC content = resilience
 * - damage = 8  +  T   /n * 17   → thymine content = aggression
 * - speed  = 70 +  A   /n * 50   → adenine content = agility
 *
 * Because every stat is a linear function of base counts, two strands that
 * match in >= 9 of 15 positions (60% similarity) differ in at most 6 counts,
 * so each stat stays within a bounded delta (life <= 24, damage <= 7,
 * speed <= 20). See stats.test.ts.
 *
 * @param dna Strand of {@link STRAND_LENGTH} bases (any length is tolerated;
 * ratios use `dna.length` as denominator).
 * @returns Deterministic stats within {@link STAT_RANGES}.
 *
 * @example
 * ```ts
 * const stats = deriveStats(mockUpStrand())
 * // { life: 92, damage: 15, speed: 97 }
 * ```
 */
export function deriveStats(dna: Strand): OrganismStats {
  const n = dna.length;
  if (n === 0) {
    return {
      life: STAT_RANGES.life.min,
      damage: STAT_RANGES.damage.min,
      speed: STAT_RANGES.speed.min,
    };
  }

  const gc = (countBase(dna, "C") + countBase(dna, "G")) / n;
  const t = countBase(dna, "T") / n;
  const a = countBase(dna, "A") / n;

  return {
    life: Math.round(STAT_RANGES.life.min + gc * (STAT_RANGES.life.max - STAT_RANGES.life.min)),
    damage: Math.round(
      STAT_RANGES.damage.min + t * (STAT_RANGES.damage.max - STAT_RANGES.damage.min),
    ),
    speed: Math.round(STAT_RANGES.speed.min + a * (STAT_RANGES.speed.max - STAT_RANGES.speed.min)),
  };
}
