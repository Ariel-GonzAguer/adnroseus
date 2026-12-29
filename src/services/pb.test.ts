import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PbServiceError,
  fetchTopScores,
  loadRun,
  loadCredentials,
  randomPassword,
  saveRun,
  signUpOrIn,
  submitScore,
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
    options?: { sort?: string },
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

beforeEach(() => {
  localStorage.clear();
});

describe("randomPassword", () => {
  it("generates alphanumeric passwords of the requested length", () => {
    const pw = randomPassword(16);
    expect(pw).toHaveLength(16);
    expect(pw).toMatch(/^[a-zA-Z0-9]+$/);
  });
});

describe("signUpOrIn", () => {
  it("creates the player and persists credentials on first call", async () => {
    const create = vi.fn().mockResolvedValue({ id: "player_1" });
    const auth = vi.fn().mockResolvedValue({ id: "player_1" });
    const client = fakeClient({
      create: (_n, d) => create(d),
      authWithPassword: (u, p) => auth(u, p),
    });

    const player = await signUpOrIn("Ariel", client);

    expect(player.id).toBe("player_1");
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ username: "Ariel" }));
    expect(loadCredentials()?.name).toBe("Ariel");
    expect(loadCredentials()?.password).toBeTruthy();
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

  it("fails with PbServiceError when the name is taken by another profile", async () => {
    const conflict = Object.assign(new Error("validation"), { status: 400 });
    const client = fakeClient({ create: () => Promise.reject(conflict) });

    await expect(signUpOrIn("Ariel", client)).rejects.toBeInstanceOf(PbServiceError);
  });

  it("propagates network errors as PbServiceError", async () => {
    const client = fakeClient({ create: () => Promise.reject(new Error("network down")) });
    await expect(signUpOrIn("Ariel", client)).rejects.toBeInstanceOf(PbServiceError);
  });
});

describe("submitScore", () => {
  it("maps name/score/wave and the authenticated player id", async () => {
    let captured: Record<string, unknown> | null = null;
    const client = fakeClient({
      create: (_name, data) => {
        captured = data;
        return Promise.resolve({ id: "rec_1", ...data });
      },
    });
    const record = await submitScore({ name: "Ariel", score: 470, wave: 3 }, client);
    expect(captured).toEqual({ name: "Ariel", score: 470, wave: 3, player: "player_1" });
    expect(record.score).toBe(470);
  });

  it("requires an authenticated player", async () => {
    const client = fakeClient({ record: null });
    await expect(submitScore({ name: "A", score: 1, wave: 1 }, client)).rejects.toBeInstanceOf(
      PbServiceError,
    );
  });

  it("wraps network errors", async () => {
    const client = fakeClient({ create: () => Promise.reject(new Error("offline")) });
    await expect(submitScore({ name: "A", score: 1, wave: 1 }, client)).rejects.toBeInstanceOf(
      PbServiceError,
    );
  });
});

describe("fetchTopScores", () => {
  it("requests the first page sorted by score desc with the limit", async () => {
    let opts: { sort?: string } | undefined;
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

    expect(opts?.sort).toBe("-score");
    expect(top.map((t) => t.score)).toEqual([300, 100]);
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
