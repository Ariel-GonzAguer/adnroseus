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
export const premiseShort = "Exterminarlo en el fondo es la única barrera.";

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
  "El fondo cede. Sanguis roseus avanza hacia la superficie.",
  "El arrecife no alcanzó: la marea rosa sigue creciendo.",
  "La barrera se rompe: cada vez falta menos para la costa.",
  "El océano retrocede. La colonia gana terreno por minutos.",
];

/** One intro clip: the video file and the act title shown over it. */
export interface IntroClip {
  /** Video url under `public/videos/`. */
  src: string;
  /** Act title rendered on the player (also the popover label). */
  title: string;
  /** Stable id for the seen-videos persistence. */
  id: string;
}

/** The three intro acts, in playback order (1 and 2 at Start, 3 at game over). */
export const introClips: readonly IntroClip[] = [
  { id: "acto-1", src: "videos/1.mp4", title: "Acto I — El vent" },
  { id: "acto-2", src: "videos/2.mp4", title: "Acto II — Invasión marina" },
  { id: "acto-3", src: "videos/3.mp4", title: "Acto III — Amenaza terrestre" },
];

/** Title of the hidden cat-video secret, shown once discovered. */
export const catVideoTitle = "El gato del laboratorio";

/** Cat-video notice shown on pickup: field-log style, no player inside. */
export const catVideoNotice = {
  title: "Se encontró un video no esperado",
  body: "Entre los registros del laboratorio hay una grabación que no figura en ninguna bitácora. Quedó guardada en tu lista de videos: podés verla desde el menú principal, cuando quieras.",
};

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

/**
 * Intro clips that play at Start: act 1 followed by act 2 (act 3 plays on
 * game over). Used by the intro player and the Videos popover.
 *
 * @returns The two opening clips in playback order.
 *
 * @example
 * ```ts
 * startClips() // [{ id: "acto-1", ... }, { id: "acto-2", ... }]
 * ```
 */
export function startClips(): IntroClip[] {
  return introClips.filter((clip) => clip.id !== "acto-3");
}
