/**
 * Pure climate model for Phase 11: the ocean stress meter shown on the HUD
 * and the extra mutations climate pressure adds to each spawned wave.
 *
 * Everything here is derived from the wave number, so saved runs need no new
 * fields: `restore()` recomputes the meter for free. No global state, no
 * `Math.random`, no Phaser imports (unit-testable in isolation).
 */

/** Wave at which the ocean stress meter saturates (>= this wave = level 1). */
export const MAX_STRESS_WAVE = 10;

/** Cap for the extra mutations applied on spawn (REQ-048). */
export const MAX_STRESS_MUTATIONS = 4;

/** Ocean pH at wave 1 (pre-industrial surface average, NOAA PMEL). */
export const BASE_PH = 8.1;

/** How far the displayed pH drops by the time the meter saturates. */
export const PH_DROP = 0.4;

/** Surface temperature anomaly (°C) reached when the meter saturates. */
export const MAX_TEMP_ANOMALY = 2.0;

/** State of the ocean for a given wave, shown on the HUD. */
export interface OceanStress {
  /** Surface pH (8.1 at wave 1, down to 7.7 at saturation). */
  ph: number;
  /** Surface temperature anomaly in °C (0.0 at wave 1, up to +2.0). */
  tempAnomaly: number;
  /** Normalized stress 0..1, monotonically non-decreasing with the wave. */
  level: number;
}

/**
 * Normalizes any wave-like input into a usable wave number (>= 1).
 *
 * @param wave Wave-like value (may be fractional, 0, negative or NaN).
 * @returns The wave clamped to >= 1.
 *
 * @example
 * ```ts
 * safeWave(3.9) // 3
 * safeWave(Number.NaN) // 1
 * ```
 */
function safeWave(wave: number): number {
  return Number.isFinite(wave) ? Math.max(1, Math.floor(wave)) : 1;
}

/**
 * Ocean stress for a wave: `level` grows linearly from wave 1 to
 * {@link MAX_STRESS_WAVE} and saturates at 1; pH and the temperature
 * anomaly are derived from that level.
 *
 * @param wave Wave number (>= 1; out-of-range values fall back to wave 1).
 * @returns The stress values for that wave.
 *
 * @example
 * ```ts
 * oceanStress(1)  // { ph: 8.1, tempAnomaly: 0, level: 0 }
 * oceanStress(10) // { ph: 7.7, tempAnomaly: 2, level: 1 }
 * oceanStress(15) // { ph: 7.7, tempAnomaly: 2, level: 1 } (saturated)
 * ```
 */
export function oceanStress(wave: number): OceanStress {
  const safe = safeWave(wave);
  const level = Math.min(1, (safe - 1) / (MAX_STRESS_WAVE - 1));
  return {
    ph: Math.round((BASE_PH - PH_DROP * level) * 100) / 100,
    tempAnomaly: Math.round(MAX_TEMP_ANOMALY * level * 10) / 10,
    level,
  };
}

/**
 * Extra mutations climate pressure adds to every organism of a wave
 * (REQ-048): 0 on waves 1-2 (the game start feels unchanged), then +1 every
 * two waves, capped at {@link MAX_STRESS_MUTATIONS}.
 *
 * @param wave Wave number (>= 1; out-of-range values fall back to wave 1).
 * @returns Extra mutations for each spawned organism of that wave.
 *
 * @example
 * ```ts
 * stressMutations(1)  // 0
 * stressMutations(2)  // 0
 * stressMutations(5)  // 2
 * stressMutations(15) // 4 (capped)
 * ```
 */
export function stressMutations(wave: number): number {
  const safe = safeWave(wave);
  return Math.min(MAX_STRESS_MUTATIONS, Math.floor((safe - 1) / 2));
}
