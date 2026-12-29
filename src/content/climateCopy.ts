/**
 * Climate narrative copy (Phase 11, REQ-050): the landing hook and the
 * game-over context line. Kept separate from the Phase 10 lore so the intro
 * video (Phase 6) can consume the lore untouched. Tone rule: informative,
 * never preachy, never guilt-driven, never implying shooting solves the
 * climate.
 */

/** Landing hook shown next to the sanguis roseus premise. */
export const climateHook = "El océano se calienta. Algo despierta.";

/** Game-over context lines, picked by the ocean stress reached. */
export const CLIMATE_GAME_OVER_LINES: readonly string[] = [
  "El océano apenas empieza a cambiar.",
  "El agua está más cálida y ácida que hace una década.",
  "El estrés del océano acelera la mutación de sanguis roseus.",
  "Con el océano saturado, cada oleada muta más rápido que la anterior.",
];

/**
 * Picks the climate context line for the wave reached. Deterministic and
 * aligned with the stress meter: waves 1-2 (calm), 3-5 (rising), 6-9
 * (accelerating), 10+ (saturated).
 *
 * @param wave Wave reached when the run ended (>= 1; invalid falls back to 1).
 * @returns One of {@link CLIMATE_GAME_OVER_LINES}.
 *
 * @example
 * ```ts
 * climateGameOverLine(1) // "El océano apenas empieza a cambiar."
 * climateGameOverLine(12) // "Con el océano saturado, ..."
 * ```
 */
export function climateGameOverLine(wave: number): string {
  const safe = Number.isFinite(wave) ? Math.max(1, Math.floor(wave)) : 1;
  if (safe <= 2) return CLIMATE_GAME_OVER_LINES[0];
  if (safe <= 5) return CLIMATE_GAME_OVER_LINES[1];
  if (safe <= 9) return CLIMATE_GAME_OVER_LINES[2];
  return CLIMATE_GAME_OVER_LINES[3];
}
