/**
 * PocketBase service: the only module that talks to the backend. Typed
 * helpers for the leaderboard and saved runs; stores and UI never import the
 * SDK directly. A missing/invalid config degrades to catchable errors so the
 * game stays fully playable offline (Phase 3 behavior).
 */
import PocketBase from "pocketbase";

/** Final score submitted to the leaderboard. */
export interface ScoreInput {
  /** Player display name. */
  name: string;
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

/** Service-level failure (config missing, network, backend rule rejection). */
export class PbServiceError extends Error {
  /**
   * @param message Human-readable reason.
   * @param cause Original error, when any.
   *
   * @example
   * ```ts
   * try { await submitScore(input) } catch (e) { if (e instanceof PbServiceError) showOffline() }
   * ```
   */
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "PbServiceError";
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
    throw new PbServiceError("VITE_POCKETBASE_URL is not configured; running offline");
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
 * Silent sign-up/sign-in for the player. Reuses locally stored credentials
 * when the name matches (idempotent across reloads); creates the player
 * otherwise. If the name is taken by another local profile, fails with a
 * clear error so the UI can ask for another name.
 *
 * @param name Player display name (also the username).
 * @param client Optional client override (tests).
 * @returns The authenticated player record.
 * @throws {PbServiceError} On network errors or taken names.
 *
 * @example
 * ```ts
 * const player = await signUpOrIn("Ariel")
 * ```
 */
export async function signUpOrIn(
  name: string,
  client: PbClientLike = getPb(),
): Promise<{ id: string }> {
  const stored = loadCredentials();
  if (stored?.name === name && stored.password) {
    try {
      await client.collection("players").authWithPassword(name, stored.password);
      return client.authStore.record as { id: string };
    } catch {
      // Stale local credentials: fall through and try a fresh sign-up.
    }
  }

  const password = stored?.password || randomPassword();
  try {
    await client.collection("players").create({
      username: name,
      password,
      passwordConfirm: password,
    });
  } catch (cause) {
    throw new PbServiceError(`Could not create player "${name}" (taken or offline)`, { cause });
  }
  await client.collection("players").authWithPassword(name, password);
  saveCredentials({ name, password });
  return client.authStore.record as { id: string };
}

/**
 * Submits a finished run to the remote leaderboard (requires an
 * authenticated player).
 *
 * @param input Final name/score/wave.
 * @param client Optional client override (tests).
 * @returns The created `scores` record.
 * @throws {PbServiceError} When not authenticated or on network errors.
 *
 * @example
 * ```ts
 * const record = await submitScore({ name: "Ariel", score: 470, wave: 3 })
 * ```
 */
export async function submitScore(
  input: ScoreInput,
  client: PbClientLike = getPb(),
): Promise<ScoreRecord> {
  const playerId = client.authStore.record?.id;
  if (!playerId) throw new PbServiceError("No authenticated player; call signUpOrIn first");
  try {
    const record = await client.collection("scores").create({
      name: input.name,
      score: input.score,
      wave: input.wave,
      player: playerId,
    });
    return record as unknown as ScoreRecord;
  } catch (cause) {
    throw new PbServiceError("Could not submit score", { cause });
  }
}

/**
 * Fetches the remote top scores.
 *
 * @param limit Max entries (default 10).
 * @param client Optional client override (tests).
 * @returns Entries sorted by score descending.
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
    const list = await client.collection("scores").getList(1, limit, { sort: "-score" });
    return list.items as unknown as ScoreRecord[];
  } catch (cause) {
    throw new PbServiceError("Could not fetch leaderboard", { cause });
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
    if ((cause as { status?: number })?.status === 404) return null;
    throw new PbServiceError("Could not load run", { cause });
  }
}
