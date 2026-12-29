/**
 * Collectible climate field logs (Phase 11): four entries with real, cited
 * figures. Tone rule: climate is context, never a villain and never the
 * player's fault. Everything ships in the bundle (no runtime fetch), so the
 * game stays fully offline.
 */

/** One cited figure shown inside a log entry. */
export interface ClimateDatum {
  /** Short label, e.g. "pH actual". */
  label: string;
  /** Cited value, e.g. "8.1" or ">99%". */
  value: string;
}

/** A collectible field log: narrative body plus its real source. */
export interface ClimateLog {
  /** Stable id (used for the local "already read" persistence). */
  id: string;
  /** Short title shown on pickup and in the log list. */
  title: string;
  /** Narrative body (<= 220 characters, informative, never preachy). */
  body: string;
  /** Where the figures come from (name + https URL). */
  source: { name: string; url: string };
  /** The real numbers this entry is built on. */
  data: readonly ClimateDatum[];
}

/** The four thematic field logs (one per topic of REQ-049). */
export const CLIMATE_LOGS: readonly ClimateLog[] = [
  {
    id: "acidificacion",
    title: "Acidificación",
    body: "El océano absorbió cerca del 30% del CO2 emitido desde la era industrial. Su pH bajó de 8.2 a 8.1 y el agua es hoy alrededor de un 30% más ácida: los caparazones y los corales crecen más lento.",
    source: {
      name: "NOAA PMEL",
      url: "https://www.pmel.noaa.gov/co2/story/Ocean+Acidification",
    },
    data: [
      { label: "pH actual", value: "8.1" },
      { label: "Cambio desde 1850", value: "-0.1" },
      { label: "Aumento de acidez", value: "~30%" },
    ],
  },
  {
    id: "arrecifes",
    title: "Arrecifes",
    body: "Con 1.5 °C de calentamiento se pierde entre el 70% y el 90% de los corales del mundo. Con 2 °C, más del 99%. Lo que queda para 2100 depende de las emisiones de esta década.",
    source: {
      name: "IPCC SR15",
      url: "https://www.ipcc.ch/sr15/chapter/spm/",
    },
    data: [
      { label: "A 1.5 °C", value: "70-90% perdidos" },
      { label: "A 2 °C", value: ">99% perdidos" },
    ],
  },
  {
    id: "calor-oxigeno",
    title: "Calor y oxígeno",
    body: "El océano absorbió más del 90% del exceso de calor del sistema climático. El agua más cálida guarda menos oxígeno: el mar perdió alrededor del 2% del suyo desde 1960.",
    source: {
      name: "IUCN",
      url: "https://www.iucn.org/resources/issues-brief/ocean-deoxygenation",
    },
    data: [
      { label: "Calor absorbido", value: ">90%" },
      { label: "Oxígeno perdido desde 1960", value: "~2%" },
    ],
  },
  {
    id: "vents",
    title: "Chimeneas hidrotermales",
    body: "En 1977, a unos 2500 metros de profundidad, se descubrieron chimeneas que escupen fluidos de más de 400 °C. A su alrededor viven ecosistemas enteros alimentados por quimiosíntesis, no por luz.",
    source: {
      name: "NOAA Ocean Exploration",
      url: "https://oceanexplorer.noaa.gov/facts/hydrothermal.html",
    },
    data: [
      { label: "Descubrimiento", value: "1977" },
      { label: "Profundidad", value: "~2500 m" },
      { label: "Fluidos", value: ">400 °C" },
    ],
  },
];

/** Longest allowed body for a field log (matches REQ-049). */
export const MAX_LOG_BODY_CHARS = 220;
