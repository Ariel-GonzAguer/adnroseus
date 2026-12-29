import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ATTEMPTS_RATE_LIMIT_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  PbServiceError,
  SCORE_RATE_LIMIT_MESSAGE,
  fetchTopScores,
  loadRun,
  maxCoherentScore,
  loadCredentials,
  randomPassword,
  saveCredentials,
  saveRun,
  signUpOrIn,
  submitScore,
  validateScoreInput,
  validateUsername,
  type PbClientLike,
} from "./pb";

/** Configurable fake of the PocketBase client subset used by the service. */
function fakeClient(overrides: {
  create?: (name: string, data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  authWithPassword?: (name: string, password: string) => Promise<Record<string, unknown>>;
  getList?: (
    name: string,
    page: number,
    perPage: number,
    options?: { sort?: string; filter?: string },
  ) => Promise<{ items: Array<Record<string, unknown>> }>;
  getFirstListItem?: (name: string, filter: string) => Promise<Record<string, unknown>>;
  update?: (
    name: string,
    id: string,
    data: Record<string, unknown>,
  ) => Promise<Record<string, unknown>>;
  record?: { id: string } | null;
}): PbClientLike {
  return {
    collection(name: string) {
      return {
        create: (data) =>
          overrides.create?.(name, data) ?? Promise.resolve({ id: "rec_1", ...data }),
        getList: (page, perPage, options) =>
          overrides.getList?.(name, page, perPage, options) ?? Promise.resolve({ items: [] }),
        getFirstListItem: (filter) =>
          overrides.getFirstListItem?.(name, filter) ?? Promise.resolve({}),
        update: (id, data) =>
          overrides.update?.(name, id, data) ?? Promise.resolve({ id, ...data }),
        authWithPassword: (username, password) =>
          overrides.authWithPassword?.(username, password) ?? Promise.resolve({ id: "player_1" }),
      };
    },
    authStore: { record: overrides.record !== undefined ? overrides.record : { id: "player_1" } },
  };
}

/** Builds an SDK-like ClientResponseError shape. */
function httpError(status: number, message = "backend error", data?: Record<string, unknown>) {
  return Object.assign(new Error(message), { status, response: { data } });
}

beforeEach(() => {
  localStorage.clear();
});

describe("validateUsername", () => {
  it.each(["Ariel", "Player_01", "Player_01 - x", "  ab  ", "x".repeat(30)])(
    "accepts valid username %j",
    (value) => {
      expect(validateUsername(value)).toBeNull();
    },
  );

  it.each([
    ["", "Ingresá un nombre de jugador."],
    ["   ", "Ingresá un nombre de jugador."],
    [" A ", "El nombre debe tener entre 2 y 30 caracteres."],
    ["x".repeat(31), "El nombre debe tener entre 2 y 30 caracteres."],
    ["Anónimo", "Usá solo letras, números, espacios, _ o -."],
    ["bad!", "Usá solo letras, números, espacios, _ o -."],
  ])("rejects invalid username %j", (value, message) => {
    expect(validateUsername(value)).toBe(message);
  });
});

describe("validateScoreInput", () => {
  it("accepts valid score/wave pairs including the boundaries", () => {
    expect(validateScoreInput({ score: 470, wave: 3 })).toBeNull();
    expect(validateScoreInput({ score: 0, wave: 0 })).toBeNull();
    // A perfect run clearing every wave up to 35 scores 73,500.
    expect(validateScoreInput({ score: 73_500, wave: 35 })).toBeNull();
    expect(validateScoreInput({ score: maxCoherentScore(35), wave: 35 })).toBeNull();
    expect(validateScoreInput({ score: maxCoherentScore(500), wave: 500 })).toBeNull();
  });

  it.each([
    [{ score: 1.5, wave: 1 }, "números enteros"],
    [{ score: 10, wave: 1.2 }, "números enteros"],
    [{ score: -1, wave: 1 }, "no puede ser negativo"],
    [{ score: 10, wave: -1 }, "no puede ser negativa"],
    [{ score: 10, wave: 501 }, "no puede superar 500"],
    [{ score: 2_000_001, wave: 500 }, "no puede superar 2000000"],
    [{ score: 1, wave: 0 }, "no es coherente"],
    [{ score: maxCoherentScore(1) + 1, wave: 1 }, "no es coherente"],
    [{ score: maxCoherentScore(35) + 1, wave: 35 }, "no es coherente"],
  ])("rejects invalid input %j", (input, message) => {
    expect(validateScoreInput(input)).toContain(message);
  });
});

describe("randomPassword", () => {
  it("generates alphanumeric passwords of the requested length", () => {
    const pw = randomPassword(16);
    expect(pw).toHaveLength(16);
    expect(pw).toMatch(/^[a-zA-Z0-9]+$/);
  });
});

describe("signUpOrIn", () => {
  it("creates the player with trimmed username and no email fields, then persists credentials", async () => {
    const create = vi.fn().mockResolvedValue({ id: "player_1" });
    const auth = vi.fn().mockResolvedValue({ id: "player_1" });
    const client = fakeClient({
      create: (_n, d) => create(d),
      authWithPassword: (u, p) => auth(u, p),
    });

    const player = await signUpOrIn("  Ariel  ", client);

    expect(player.id).toBe("player_1");
    expect(create).toHaveBeenCalledWith({
      username: "Ariel",
      password: expect.any(String),
      passwordConfirm: expect.any(String),
    });
    const payload = create.mock.calls[0][0] as Record<string, unknown>;
    expect(payload.password).toBe(payload.passwordConfirm);
    expect(String(payload.password).length).toBeGreaterThanOrEqual(8);
    expect(payload).not.toHaveProperty("email");
    expect(payload).not.toHaveProperty("emailVisibility");
    expect(loadCredentials()?.name).toBe("Ariel");
    expect(loadCredentials()?.password).toBe(payload.password);
  });

  it("reuses stored credentials on a second call (no duplicate user)", async () => {
    const create = vi.fn().mockResolvedValue({ id: "player_1" });
    const auth = vi.fn().mockResolvedValue({ id: "player_1" });
    const client = fakeClient({
      create: (_n, d) => create(d),
      authWithPassword: (u, p) => auth(u, p),
    });

    await signUpOrIn("Ariel", client);
    await signUpOrIn("Ariel", client);

    expect(create).toHaveBeenCalledTimes(1);
    expect(auth).toHaveBeenCalledTimes(2);
  });

  it.each(["A", "Anónimo", "x".repeat(31), ""])(
    "rejects invalid username %j locally without calling the backend",
    async (badName) => {
      const create = vi.fn();
      const auth = vi.fn();
      const client = fakeClient({ create, authWithPassword: auth });

      await expect(signUpOrIn(badName, client)).rejects.toMatchObject({
        name: "PbServiceError",
        kind: "validation",
      });
      expect(create).not.toHaveBeenCalled();
      expect(auth).not.toHaveBeenCalled();
    },
  );

  it("maps auth 400 to a generic invalid-credentials error without trying to sign up", async () => {
    saveCredentials({ name: "Ariel", password: "password123" });
    const create = vi.fn();
    const auth = vi.fn().mockRejectedValue(httpError(400, "Failed to authenticate."));
    const client = fakeClient({ create, authWithPassword: auth });

    await expect(signUpOrIn("Ariel", client)).rejects.toMatchObject({
      name: "PbServiceError",
      message: INVALID_CREDENTIALS_MESSAGE,
      status: 400,
      kind: "auth",
    });
    expect(auth).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();
  });

  it("maps create 400 unique violation to a friendly validation message", async () => {
    const auth = vi.fn();
    const client = fakeClient({
      create: () =>
        Promise.reject(
          httpError(400, "Failed to create record.", {
            username: { code: "validation_not_unique", message: "Already exists." },
          }),
        ),
      authWithPassword: auth,
    });

    await expect(signUpOrIn("Ariel", client)).rejects.toMatchObject({
      kind: "validation",
      status: 400,
      message: "Ese nombre ya está en uso. Probá con otro.",
    });
    expect(auth).not.toHaveBeenCalled();
  });

  it("maps 429 on create to a clear rate-limit error without retrying", async () => {
    const create = vi.fn().mockRejectedValue(httpError(429, "Too many requests"));
    const auth = vi.fn();
    const client = fakeClient({ create, authWithPassword: auth });

    await expect(signUpOrIn("Ariel", client)).rejects.toMatchObject({
      kind: "rate-limit",
      status: 429,
      message: ATTEMPTS_RATE_LIMIT_MESSAGE,
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(auth).not.toHaveBeenCalled();
  });

  it("maps 429 on stored-credential login to rate-limit without creating a player", async () => {
    saveCredentials({ name: "Ariel", password: "password123" });
    const create = vi.fn();
    const auth = vi.fn().mockRejectedValue(httpError(429, "Too many requests"));
    const client = fakeClient({ create, authWithPassword: auth });

    await expect(signUpOrIn("Ariel", client)).rejects.toMatchObject({
      kind: "rate-limit",
      status: 429,
    });
    expect(auth).toHaveBeenCalledTimes(1);
    expect(create).not.toHaveBeenCalled();
  });

  it("propagates network errors as PbServiceError", async () => {
    const client = fakeClient({ create: () => Promise.reject(new Error("network down")) });
    await expect(signUpOrIn("Ariel", client)).rejects.toMatchObject({
      name: "PbServiceError",
      kind: "offline",
    });
  });
});

describe("submitScore", () => {
  it("maps score/wave and the authenticated player id without sending name", async () => {
    let captured: Record<string, unknown> | null = null;
    const client = fakeClient({
      create: (_name, data) => {
        captured = data;
        return Promise.resolve({ id: "rec_1", ...data });
      },
    });
    const record = await submitScore({ score: 470, wave: 3 }, client);
    expect(captured).toEqual({ score: 470, wave: 3, player: "player_1" });
    expect(captured).not.toHaveProperty("name");
    expect(record.score).toBe(470);
  });

  it("validates score/wave locally before calling the backend", async () => {
    const create = vi.fn();
    const client = fakeClient({ create });

    await expect(submitScore({ score: 9000, wave: 1 }, client)).rejects.toMatchObject({
      name: "PbServiceError",
      kind: "validation",
    });
    await expect(submitScore({ score: 1, wave: 501 }, client)).rejects.toMatchObject({
      name: "PbServiceError",
      kind: "validation",
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("requires an authenticated player", async () => {
    const client = fakeClient({ record: null });
    await expect(submitScore({ score: 1, wave: 1 }, client)).rejects.toBeInstanceOf(PbServiceError);
  });

  it("maps 429 to a clear message and does not retry automatically", async () => {
    const create = vi.fn().mockRejectedValue(httpError(429, "Too many requests"));
    const client = fakeClient({ create });

    await expect(submitScore({ score: 1, wave: 1 }, client)).rejects.toMatchObject({
      name: "PbServiceError",
      status: 429,
      kind: "rate-limit",
      message: SCORE_RATE_LIMIT_MESSAGE,
    });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("maps 400 validation to a friendly message", async () => {
    const client = fakeClient({
      create: () => Promise.reject(httpError(400, "Failed to create record.")),
    });
    await expect(submitScore({ score: 1, wave: 1 }, client)).rejects.toMatchObject({
      status: 400,
      kind: "validation",
    });
  });

  it("wraps network errors", async () => {
    const client = fakeClient({ create: () => Promise.reject(new Error("offline")) });
    await expect(submitScore({ score: 1, wave: 1 }, client)).rejects.toMatchObject({
      name: "PbServiceError",
      kind: "offline",
    });
  });
});

describe("fetchTopScores", () => {
  it("requests the first page sorted by score and created desc", async () => {
    let opts: { sort?: string; filter?: string } | undefined;
    const client = fakeClient({
      getList: (name, page, perPage, options) => {
        opts = options;
        void name;
        void page;
        void perPage;
        return Promise.resolve({
          items: [
            { id: "a", name: "A", score: 300, wave: 2, player: "p", created: "" },
            { id: "b", name: "B", score: 100, wave: 1, player: "p", created: "" },
          ],
        });
      },
    });

    const top = await fetchTopScores(2, client);

    expect(opts?.sort).toBe("-score,-created");
    expect(top.map((t) => t.score)).toEqual([300, 100]);
  });

  it("breaks equal-score ties by created descending (newest first)", async () => {
    const client = fakeClient({
      getList: () =>
        Promise.resolve({
          items: [
            {
              id: "old",
              name: "Old",
              score: 200,
              wave: 2,
              player: "p",
              created: "2026-01-01T00:00:00.000Z",
            },
            {
              id: "new",
              name: "New",
              score: 200,
              wave: 2,
              player: "p",
              created: "2026-03-01T00:00:00.000Z",
            },
            {
              id: "best",
              name: "Best",
              score: 300,
              wave: 3,
              player: "p",
              created: "2026-02-01T00:00:00.000Z",
            },
          ],
        }),
    });

    const top = await fetchTopScores(3, client);
    expect(top.map((t) => t.id)).toEqual(["best", "new", "old"]);
  });

  it("wraps network errors", async () => {
    const client = fakeClient({ getList: () => Promise.reject(new Error("offline")) });
    await expect(fetchTopScores(10, client)).rejects.toBeInstanceOf(PbServiceError);
  });
});

describe("saveRun/loadRun", () => {
  it("creates the run once and then updates the same record", async () => {
    let created = 0;
    let updated = 0;
    const client = fakeClient({
      create: () => {
        created++;
        return Promise.resolve({ id: "run_1" });
      },
      update: () => {
        updated++;
        return Promise.resolve({ id: "run_1" });
      },
    });

    await saveRun({ wave: 1, score: 0, life: 100, ammo: 50 }, client);
    await saveRun({ wave: 2, score: 50, life: 80, ammo: 40 }, client);

    expect(created).toBe(1);
    expect(updated).toBe(1);
    expect(localStorage.getItem("adnroseus-run-id:player_1")).toBe("run_1");
  });

  it("round-trips the payload through loadRun", async () => {
    const client = fakeClient({
      getFirstListItem: () =>
        Promise.resolve({ id: "run_1", payload: { wave: 3, score: 120, life: 60, ammo: 12 } }),
    });
    const run = await loadRun(client);
    expect(run).toEqual({ wave: 3, score: 120, life: 60, ammo: 12 });
  });

  it("returns null when there is no saved run (404)", async () => {
    const notFound = Object.assign(new Error("not found"), { status: 404 });
    const client = fakeClient({ getFirstListItem: () => Promise.reject(notFound) });
    await expect(loadRun(client)).resolves.toBeNull();
  });

  it("requires an authenticated player", async () => {
    const client = fakeClient({ record: null });
    await expect(loadRun(client)).rejects.toBeInstanceOf(PbServiceError);
  });
});
