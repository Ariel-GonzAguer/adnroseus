/**
 * PocketBase service: the only module that talks to the backend. Typed
 * helpers for the leaderboard and saved runs; stores and UI never import the
 * SDK directly. A missing/invalid config degrades to catchable errors so the
 * game stays fully playable offline (Phase 3 behavior).
 */
import PocketBase from "pocketbase";

/** Final score submitted to the leaderboard. The server derives the displayed
 * name from the authenticated player's username, so it is not part of it. */
export interface ScoreInput {
  /** Final score of the run. */
  score: number;
  /** Wave reached when the run ended. */
  wave: number;
}

/** A leaderboard entry as stored in the `scores` collection. */
export interface ScoreRecord {
  id: string;
  name: string;
  score: number;
  wave: number;
  /** Id of the owning player record. */
  player: string;
  /** ISO UTC creation timestamp (also used to break score ties). */
  created: string;
}

/** Serializable snapshot of a run (no Phaser references). */
export interface SavedRunState {
  wave: number;
  score: number;
  life: number;
  ammo: number;
}

/** Minimal structural subset of the PocketBase client used by the service. */
export interface PbClientLike {
  collection(name: string): {
    create(data: Record<string, unknown>): Promise<Record<string, unknown>>;
    getList(
      page: number,
      perPage: number,
      options?: { sort?: string; filter?: string },
    ): Promise<{ items: Array<Record<string, unknown>> }>;
    getFirstListItem(filter: string): Promise<Record<string, unknown>>;
    update(id: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
    authWithPassword(username: string, password: string): Promise<Record<string, unknown>>;
  };
  readonly authStore: { record: { id: string } | null };
}

/** Category of a service failure, used by callers to react without parsing text. */
export type PbErrorKind = "validation" | "auth" | "rate-limit" | "offline" | "unknown";

/** Backend validation limits mirrored locally before calling PocketBase. */
export const MAX_WAVE = 500;
export const MAX_SCORE = 2_000_000;

/**
 * Maximum score a perfect run can reach by clearing every wave up to `wave`
 * (100 pts per kill, `3 + w` organisms per wave => `50w^2 + 350w`), with a
 * 20% safety margin and capped at {@link MAX_SCORE}.
 *
 * @param wave Wave reached when the run ended.
 * @returns Highest coherent score for that wave.
 *
 * @example
 * ```ts
 * maxCoherentScore(1) // 4800
 * maxCoherentScore(35) // 88200 (a perfect wave-35 run scores 73500)
 * ```
 */
export function maxCoherentScore(wave: number): number {
  return Math.min(MAX_SCORE, Math.round((50 * wave * wave + 350 * wave) * 1.2));
}

/** Allowed player username: 2..30 chars of ASCII letters, digits, space, _ or -. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_\- ]{2,30}$/;

/** User-facing messages for the backend's anti-abuse responses. */
export const SCORE_RATE_LIMIT_MESSAGE = "Esperá unos segundos antes de enviar otro puntaje.";
export const ATTEMPTS_RATE_LIMIT_MESSAGE =
  "Demasiados intentos. Esperá unos minutos antes de reintentar.";
export const INVALID_CREDENTIALS_MESSAGE = "Usuario o contraseña inválidos.";

/** Service-level failure (config missing, network, backend rule rejection). */
export class PbServiceError extends Error {
  /** HTTP-like status reported by PocketBase (undefined for local/network failures). */
  readonly status?: number;
  /** Machine-readable failure category. */
  readonly kind: PbErrorKind;

  /**
   * @param message Human-readable reason.
   * @param options Original cause, status and failure category.
   *
   * @example
   * ```ts
   * try { await submitScore(input) } catch (e) {
   *   if (e instanceof PbServiceError && e.status === 429) showRateLimit(e.message)
   * }
   * ```
   */
  constructor(message: string, options?: { cause?: unknown; status?: number; kind?: PbErrorKind }) {
    super(message, { cause: options?.cause });
    this.name = "PbServiceError";
    this.status = options?.status;
    this.kind = options?.kind ?? "unknown";
  }
}

/** localStorage key of the silently created player credentials. */
export const CREDENTIALS_KEY = "adnroseus-pb-credentials";
/** localStorage key prefix of the saved-run record id (suffixed per player). */
export const RUN_ID_KEY = "adnroseus-run-id";

/** Reads the instance URL from Vite env (undefined outside Vite too). */
function envUrl(): string | undefined {
  return (import.meta.env ?? {}).VITE_POCKETBASE_URL as string | undefined;
}

/**
 * Reads an HTTP-like status from a PocketBase SDK error, when present.
 *
 * @param error Unknown thrown value.
 * @returns Numeric status or undefined.
 *
 * @example
 * ```ts
 * errorStatus({ status: 429 }) // 429
 * errorStatus(new Error("offline")) // undefined
 * ```
 */
function errorStatus(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" ? status : undefined;
}

/**
 * Extracts PocketBase field validation codes from `error.response.data`.
 *
 * @param error Unknown thrown value.
 * @returns Field validation codes (empty when absent).
 *
 * @example
 * ```ts
 * validationCodes({ response: { data: { username: { code: "validation_not_unique" } } } })
 * // ["validation_not_unique"]
 * ```
 */
function validationCodes(error: unknown): string[] {
  const data = (error as { response?: { data?: unknown } } | null)?.response?.data;
  if (!data || typeof data !== "object") return [];
  return Object.values(data as Record<string, unknown>)
    .map((field) =>
      field && typeof field === "object" ? (field as { code?: unknown }).code : undefined,
    )
    .filter((code): code is string => typeof code === "string");
}

/**
 * True when the error represents a network/offline failure (no HTTP status).
 *
 * @param error Unknown thrown value.
 * @returns True when there is no HTTP status or it is 0.
 *
 * @example
 * ```ts
 * isOffline(new TypeError("Failed to fetch")) // true
 * isOffline({ status: 400 }) // false
 * ```
 */
function isOffline(error: unknown): boolean {
  const status = errorStatus(error);
  return status === undefined || status === 0;
}

/**
 * Validates a player username locally, matching the backend rule
 * (`^[A-Za-z0-9_\- ]{2,30}$` after trimming). Does not call the backend.
 *
 * @param username Raw user input.
 * @returns User-facing error message, or null when valid.
 *
 * @example
 * ```ts
 * validateUsername("  Ariel_01 ") // null
 * validateUsername("Anónimo") // "Usá solo letras, números, espacios, _ o -."
 * ```
 */
export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (trimmed.length === 0) return "Ingresá un nombre de jugador.";
  if (trimmed.length < 2 || trimmed.length > 30) {
    return "El nombre debe tener entre 2 y 30 caracteres.";
  }
  if (!USERNAME_PATTERN.test(trimmed)) {
    return "Usá solo letras, números, espacios, _ o -.";
  }
  return null;
}

/**
 * Validates a score/wave pair locally before hitting the backend:
 * integers >= 0, wave <= 500, score <= 2,000,000 and
 * score <= maxCoherentScore(wave) (the perfect-run maximum plus 20%).
 *
 * @param input Final score and wave.
 * @returns User-facing error message, or null when valid.
 *
 * @example
 * ```ts
 * validateScoreInput({ score: 470, wave: 3 }) // null
 * validateScoreInput({ score: 9000, wave: 1 }) // "El puntaje no es coherente con la oleada alcanzada."
 * ```
 */
export function validateScoreInput(input: { score: number; wave: number }): string | null {
  const { score, wave } = input;
  if (!Number.isInteger(score) || !Number.isInteger(wave)) {
    return "El puntaje y la oleada deben ser números enteros.";
  }
  if (score < 0) return "El puntaje no puede ser negativo.";
  if (wave < 0) return "La oleada no puede ser negativa.";
  if (wave > MAX_WAVE) return `La oleada no puede superar ${MAX_WAVE}.`;
  if (score > MAX_SCORE) return `El puntaje no puede superar ${MAX_SCORE}.`;
  if (score > maxCoherentScore(wave)) {
    return "El puntaje no es coherente con la oleada alcanzada.";
  }
  return null;
}

/** Whether remote features are configured (URL present). */
export function isConfigured(): boolean {
  return typeof envUrl() === "string" && envUrl() !== "";
}

let client: PbClientLike | null = null;

/**
 * Shared PocketBase client (created lazily so a missing env does not break
 * module import).
 *
 * @returns The singleton client.
 * @throws {PbServiceError} When `VITE_POCKETBASE_URL` is not configured.
 *
 * @example
 * ```ts
 * const pb = getPb()
 * ```
 */
export function getPb(): PbClientLike {
  if (client) return client;
  const url = envUrl();
  if (!url) {
    throw new PbServiceError("VITE_POCKETBASE_URL is not configured; running offline", {
      kind: "offline",
    });
  }
  client = new PocketBase(url) as unknown as PbClientLike;
  return client;
}

/** Loads the locally persisted player credentials (or null). */
export function loadCredentials(): { name: string; password: string } | null {
  try {
    const raw = localStorage.getItem(CREDENTIALS_KEY);
    return raw ? (JSON.parse(raw) as { name: string; password: string }) : null;
  } catch {
    return null;
  }
}

/** Persists the player credentials locally. */
export function saveCredentials(credentials: { name: string; password: string }): void {
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials));
}

/**
 * Generates a random local-part password for the silent sign-up (not a
 * security boundary, just avoids trivially guessable credentials).
 *
 * @param length Desired length (default 24).
 * @returns Random alphanumeric string.
 *
 * @example
 * ```ts
 * randomPassword() // "aB3xZ9..." (24 chars)
 * ```
 */
export function randomPassword(length = 24): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

/**
 * Maps a failed `players` auth call to a generic, non-enumerating error.
 *
 * @param cause Original SDK/network error.
 * @returns User-facing PbServiceError.
 *
 * @example
 * ```ts
 * mapAuthError({ status: 400 }).message // "Usuario o contraseña inválidos."
 * ```
 */
function mapAuthError(cause: unknown): PbServiceError {
  const status = errorStatus(cause);
  if (status === 429) {
    return new PbServiceError(ATTEMPTS_RATE_LIMIT_MESSAGE, { cause, status, kind: "rate-limit" });
  }
  if (isOffline(cause)) {
    return new PbServiceError("No se pudo conectar con el servidor.", { cause, kind: "offline" });
  }
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    // Invalid password and nonexistent user both return 400 "Failed to authenticate.";
    // always surface the same generic message so the reason cannot be enumerated.
    return new PbServiceError(INVALID_CREDENTIALS_MESSAGE, { cause, status: 400, kind: "auth" });
  }
  return new PbServiceError("No se pudo iniciar sesión. Intentá más tarde.", {
    cause,
    status,
    kind: "unknown",
  });
}

/**
 * Maps a failed `players` create call to a friendly validation/rate-limit error.
 *
 * @param cause Original SDK/network error.
 * @returns User-facing PbServiceError.
 *
 * @example
 * ```ts
 * mapCreateError({ status: 429 }).message // "Demasiados intentos..."
 * ```
 */
function mapCreateError(cause: unknown): PbServiceError {
  const status = errorStatus(cause);
  if (status === 429) {
    return new PbServiceError(ATTEMPTS_RATE_LIMIT_MESSAGE, { cause, status, kind: "rate-limit" });
  }
  if (isOffline(cause)) {
    return new PbServiceError("No se pudo conectar con el servidor.", { cause, kind: "offline" });
  }
  if (status === 400) {
    const message = validationCodes(cause).includes("validation_not_unique")
      ? "Ese nombre ya está en uso. Probá con otro."
      : "El nombre de usuario no es válido. Revisá el formato.";
    return new PbServiceError(message, { cause, status, kind: "validation" });
  }
  return new PbServiceError("No se pudo crear el jugador. Intentá más tarde.", {
    cause,
    status,
    kind: "unknown",
  });
}

/**
 * Silent sign-up/sign-in for the player. Validates the username locally,
 * reuses locally stored credentials when the name matches (idempotent across
 * reloads) and creates the player otherwise. Only `username`, `password` and
 * `passwordConfirm` are sent (the backend discards email fields).
 *
 * @param rawName Player username (trimmed and validated locally).
 * @param client Optional client override (tests).
 * @returns The authenticated player record.
 * @throws {PbServiceError} On invalid username, invalid credentials, rate limits or network errors.
 *
 * @example
 * ```ts
 * const player = await signUpOrIn("  Ariel  ")
 * ```
 */
export async function signUpOrIn(
  rawName: string,
  client: PbClientLike = getPb(),
): Promise<{ id: string }> {
  const username = rawName.trim();
  const validationError = validateUsername(username);
  if (validationError) {
    throw new PbServiceError(validationError, { kind: "validation" });
  }

  const stored = loadCredentials();
  if (stored?.name.trim() === username && stored.password) {
    try {
      await client.collection("players").authWithPassword(username, stored.password);
      return client.authStore.record as { id: string };
    } catch (cause) {
      throw mapAuthError(cause);
    }
  }

  const password = randomPassword();
  try {
    await client.collection("players").create({
      username,
      password,
      passwordConfirm: password,
    });
  } catch (cause) {
    throw mapCreateError(cause);
  }
  // Persist before auth so a rate-limited/transient auth failure can retry as login.
  saveCredentials({ name: username, password });
  try {
    await client.collection("players").authWithPassword(username, password);
  } catch (cause) {
    throw mapAuthError(cause);
  }
  return client.authStore.record as { id: string };
}

/**
 * Submits a finished run to the remote leaderboard (requires an
 * authenticated player). Validates score/wave locally before any network
 * call; the payload carries no name because the server uses the player's
 * username. HTTP 429 is reported clearly and never retried automatically.
 *
 * @param input Final score/wave.
 * @param client Optional client override (tests).
 * @returns The created `scores` record.
 * @throws {PbServiceError} On invalid score, missing auth, rate limit or network errors.
 *
 * @example
 * ```ts
 * const record = await submitScore({ score: 470, wave: 3 })
 * ```
 */
export async function submitScore(
  input: ScoreInput,
  client: PbClientLike = getPb(),
): Promise<ScoreRecord> {
  const validationError = validateScoreInput(input);
  if (validationError) {
    throw new PbServiceError(validationError, { kind: "validation" });
  }
  const playerId = client.authStore.record?.id;
  if (!playerId) {
    throw new PbServiceError("No authenticated player; call signUpOrIn first", {
      status: 401,
      kind: "auth",
    });
  }
  try {
    const record = await client.collection("scores").create({
      score: input.score,
      wave: input.wave,
      player: playerId,
    });
    return record as unknown as ScoreRecord;
  } catch (cause) {
    const status = errorStatus(cause);
    if (status === 429) {
      throw new PbServiceError(SCORE_RATE_LIMIT_MESSAGE, {
        cause,
        status,
        kind: "rate-limit",
      });
    }
    if (status === 400) {
      throw new PbServiceError("El servidor rechazó el puntaje: revisá que sea válido.", {
        cause,
        status,
        kind: "validation",
      });
    }
    if (isOffline(cause)) {
      throw new PbServiceError("No se pudo enviar el puntaje: sin conexión.", {
        cause,
        kind: "offline",
      });
    }
    throw new PbServiceError("No se pudo enviar el puntaje. Intentá más tarde.", {
      cause,
      status,
      kind: "unknown",
    });
  }
}

/**
 * Fetches the remote top scores, breaking ties by `created` (newest first).
 *
 * @param limit Max entries (default 10).
 * @param client Optional client override (tests).
 * @returns Entries sorted by score descending, then created descending.
 * @throws {PbServiceError} On network errors.
 *
 * @example
 * ```ts
 * const top = await fetchTopScores(10)
 * ```
 */
export async function fetchTopScores(
  limit = 10,
  client: PbClientLike = getPb(),
): Promise<ScoreRecord[]> {
  try {
    const list = await client.collection("scores").getList(1, limit, { sort: "-score,-created" });
    const items = [...(list.items as unknown as ScoreRecord[])];
    items.sort(
      (a, b) => b.score - a.score || String(b.created ?? "").localeCompare(String(a.created ?? "")),
    );
    return items;
  } catch (cause) {
    throw new PbServiceError("Could not fetch leaderboard", { cause, kind: "offline" });
  }
}

/**
 * Creates or updates the saved run of the authenticated player.
 *
 * @param state Serializable snapshot of the run.
 * @param client Optional client override (tests).
 * @throws {PbServiceError} When not authenticated or on network errors.
 *
 * @example
 * ```ts
 * await saveRun({ wave: 2, score: 120, life: 80, ammo: 30 })
 * ```
 */
export async function saveRun(state: SavedRunState, client: PbClientLike = getPb()): Promise<void> {
  const playerId = client.authStore.record?.id;
  if (!playerId) throw new PbServiceError("No authenticated player; call signUpOrIn first");
  // Run id is scoped per player so switching profiles cannot update someone
  // else's record (the backend rule would reject it anyway).
  const runIdStorageKey = `${RUN_ID_KEY}:${playerId}`;
  const existingId = localStorage.getItem(runIdStorageKey);
  try {
    if (existingId) {
      await client.collection("runs").update(existingId, { player: playerId, payload: state });
    } else {
      const created = await client.collection("runs").create({ player: playerId, payload: state });
      localStorage.setItem(runIdStorageKey, String(created.id ?? ""));
    }
  } catch (cause) {
    throw new PbServiceError("Could not save run", { cause });
  }
}

/**
 * Loads the authenticated player's saved run, or null when there is none.
 *
 * @param client Optional client override (tests).
 * @returns The saved snapshot, or null.
 * @throws {PbServiceError} On network errors (missing run is not an error).
 *
 * @example
 * ```ts
 * const run = await loadRun() // null when nothing saved
 * ```
 */
export async function loadRun(client: PbClientLike = getPb()): Promise<SavedRunState | null> {
  const playerId = client.authStore.record?.id;
  if (!playerId) throw new PbServiceError("No authenticated player; call signUpOrIn first");
  try {
    const record = await client.collection("runs").getFirstListItem(`player = "${playerId}"`);
    return (record.payload as SavedRunState) ?? null;
  } catch (cause) {
    // PocketBase 404 = no saved run yet: not an error.
    if (errorStatus(cause) === 404) return null;
    throw new PbServiceError("Could not load run", { cause });
  }
}
