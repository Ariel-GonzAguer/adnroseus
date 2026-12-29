/**
 * Shared lore copy for the game: who `sanguis roseus` is, why it is
 * exterminated, and what the player is defending. Consumed by the start and
 * game-over menus now and by the intro script (Phase 6) later, so every
 * surface tells the same story.
 *
 * Tone: the threat is an infestation, not a sport; the climate is context,
 * never a villain. No preachiness.
 */

/** Short premise shown on the start screen (<= 220 characters). */
export const premiseShort =
  "Sanguis roseus coloniza las chimeneas hidrotermales y devora la vida marina. Si muta para sobrevivir fuera del agua, llega a la costa y después a tierra. Exterminarlo en el fondo es la única barrera.";

/**
 * Long premise written as a three-act script for the intro video
 * (<= 900 characters): Act I the vent, Act II the marine invasion, Act III
 * the terrestrial threat.
 */
export const premiseLong = [
  "Acto I — El vent. En una chimenea hidrotermal del fondo abisal nace sanguis roseus: una colonia rosada que crece donde la luz no llega y aprende a alimentarse de lo que encuentra.",
  "Acto II — Invasión marina. La colonia se expande por el arrecife y devora algas, corales y peces. Cada ejemplar que sobrevive a un golpe muta, y la marea rosa avanza sin pausa sobre la vida del océano.",
  "Acto III — Amenaza terrestre. Algunas mutaciones toleran el oxígeno y sobreviven fuera del agua. Si el fondo no se limpia, sanguis roseus llega a la costa y después a tierra. No es una cacería: es la última barrera.",
].join("\n\n");

/** Closing lines for the game-over screen, picked by the wave reached. */
export const gameOverLines: readonly string[] = [
  "El fondo resiste. Sanguis roseus vuelve a los vents, por ahora.",
  "Brote contenido: la vida marina respira un turno más.",
  "La barrera aguanta. Todavía no llega a la costa.",
  "Otra oleada frenada en el arrecife. El océano sigue siendo océano.",
];

/**
 * Picks a closing line for the wave reached. Deterministic, and every line
 * shows up across the first waves so the message rotates as runs vary.
 *
 * @param wave Wave reached when the run ended (>= 1).
 * @returns One of {@link gameOverLines}.
 *
 * @example
 * ```ts
 * gameOverLine(1) // first line
 * gameOverLine(9) // a different line (cycles by wave)
 * ```
 */
export function gameOverLine(wave: number): string {
  const safe = Number.isFinite(wave) ? Math.max(1, Math.floor(wave)) : 1;
  return gameOverLines[(safe - 1) % gameOverLines.length];
}
