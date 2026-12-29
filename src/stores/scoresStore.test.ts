import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  INVALID_CREDENTIALS_MESSAGE,
  PbServiceError,
  SCORE_RATE_LIMIT_MESSAGE,
} from "../services/pb";

const pbMocks = vi.hoisted(() => ({
  isConfigured: vi.fn(() => false),
  signUpOrIn: vi.fn(async (_username: string) => ({ id: "player_1" })),
  submitScore: vi.fn(async (_input: { score: number; wave: number }) => ({ id: "rec_1" })),
}));

vi.mock("../services/pb", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/pb")>();
  return {
    ...actual,
    isConfigured: pbMocks.isConfigured,
    signUpOrIn: pbMocks.signUpOrIn,
    submitScore: pbMocks.submitScore,
  };
});

const { useScoresStore, latestEntry, RATE_LIMIT_COOLDOWN_MS, MAX_ENTRIES } =
  await import("./scoresStore");

beforeEach(() => {
  localStorage.clear();
  useScoresStore.setState({
    entries: [],
    remoteStatus: "idle",
    remoteError: null,
    remoteUsername: null,
    cooldownUntil: null,
  });
  pbMocks.isConfigured.mockReturnValue(false);
  pbMocks.signUpOrIn.mockReset();
  pbMocks.signUpOrIn.mockResolvedValue({ id: "player_1" });
  pbMocks.submitScore.mockReset();
  pbMocks.submitScore.mockResolvedValue({ id: "rec_1" });
});

describe("useScoresStore", () => {
  it("keeps entries sorted by score descending", () => {
    useScoresStore.getState().addEntry({ score: 100, wave: 1 });
    useScoresStore.getState().addEntry({ score: 300, wave: 3 });
    useScoresStore.getState().addEntry({ score: 200, wave: 2 });
    expect(useScoresStore.getState().entries.map((e) => e.score)).toEqual([300, 200, 100]);
  });

  it("cuts the board to the top 10", () => {
    for (let i = 1; i <= 12; i++) {
      useScoresStore.getState().addEntry({ score: i * 10, wave: i });
    }
    const entries = useScoresStore.getState().entries;
    expect(entries).toHaveLength(MAX_ENTRIES);
    expect(entries[0].score).toBe(120);
    expect(entries[9].score).toBe(30); // lowest scores dropped
  });

  it("renames the most recent entry (same-run name edit)", () => {
    useScoresStore.getState().addEntry({ score: 100, wave: 1, date: "2026-01-01T00:00:00Z" });
    useScoresStore.getState().addEntry({ score: 300, wave: 2 });
    useScoresStore.getState().renameLatest("Ariel");
    const newest = [...useScoresStore.getState().entries].sort((a, b) =>
      a.date < b.date ? 1 : -1,
    )[0];
    expect(newest.name).toBe("Ariel");
    expect(newest.score).toBe(300);
  });

  it("persists to localStorage", () => {
    useScoresStore.getState().addEntry({ score: 250, wave: 2, name: "Ana" });
    const raw = localStorage.getItem("adnroseus-scores");
    expect(raw).not.toBeNull();
    expect(raw).toContain('"score":250');
    expect(raw).toContain("Ana");
  });

  it("addEntry resets remote status/error but keeps the 429 cooldown", () => {
    const cooldown = Date.now() + 10_000;
    useScoresStore.setState({
      remoteStatus: "failed",
      remoteError: "boom",
      cooldownUntil: cooldown,
    });
    useScoresStore.getState().addEntry({ score: 10, wave: 1 });
    expect(useScoresStore.getState().remoteStatus).toBe("idle");
    expect(useScoresStore.getState().remoteError).toBeNull();
    expect(useScoresStore.getState().cooldownUntil).toBe(cooldown);
  });
});

describe("latestEntry", () => {
  it("returns the newest entry by date", () => {
    const entries = [
      { score: 100, wave: 1, date: "2026-01-01T00:00:00Z" },
      { score: 300, wave: 2, date: "2026-01-02T00:00:00Z" },
    ];
    expect(latestEntry(entries)?.score).toBe(300);
    expect(latestEntry([])).toBeNull();
  });
});

describe("submitRemote", () => {
  it("marks failed when the backend is not configured", async () => {
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1, username: "Ariel" });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().remoteError).toBeNull();
    expect(pbMocks.signUpOrIn).not.toHaveBeenCalled();
    expect(pbMocks.submitScore).not.toHaveBeenCalled();
  });

  it("validates the username locally before calling the backend", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1, username: "A" });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().remoteError).toContain("entre 2 y 30");
    expect(pbMocks.signUpOrIn).not.toHaveBeenCalled();
    expect(pbMocks.submitScore).not.toHaveBeenCalled();

    await useScoresStore.getState().submitRemote({ score: 10, wave: 1 });
    expect(useScoresStore.getState().remoteError).toContain("Ingresá un nombre");
    expect(pbMocks.signUpOrIn).not.toHaveBeenCalled();
  });

  it("validates score/wave locally before calling the backend", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    await useScoresStore.getState().submitRemote({ score: 9000, wave: 1, username: "Ariel" });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().remoteError).toContain("no es coherente");
    expect(pbMocks.signUpOrIn).not.toHaveBeenCalled();
    expect(pbMocks.submitScore).not.toHaveBeenCalled();
  });

  it("sends the score with the username identity and no name in the score payload", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    await useScoresStore.getState().submitRemote({ score: 470, wave: 3, username: " Ariel " });
    expect(pbMocks.signUpOrIn).toHaveBeenCalledWith("Ariel");
    expect(pbMocks.submitScore).toHaveBeenCalledWith({ score: 470, wave: 3 });
    expect(pbMocks.submitScore.mock.calls[0][0]).not.toHaveProperty("name");
    expect(useScoresStore.getState().remoteStatus).toBe("sent");
    expect(useScoresStore.getState().remoteError).toBeNull();
    expect(useScoresStore.getState().remoteUsername).toBe("Ariel");
  });

  it("surfaces the generic invalid-credentials message on 400 auth errors", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    pbMocks.signUpOrIn.mockRejectedValueOnce(
      new PbServiceError(INVALID_CREDENTIALS_MESSAGE, { status: 400, kind: "auth" }),
    );
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1, username: "Ariel" });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().remoteError).toBe(INVALID_CREDENTIALS_MESSAGE);
    expect(useScoresStore.getState().remoteUsername).toBeNull();
    expect(pbMocks.submitScore).not.toHaveBeenCalled();
  });

  it("shows the 429 message once and blocks local retries during the cooldown", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    pbMocks.submitScore.mockRejectedValueOnce(
      new PbServiceError(SCORE_RATE_LIMIT_MESSAGE, { status: 429, kind: "rate-limit" }),
    );

    await useScoresStore.getState().submitRemote({ score: 470, wave: 3, username: "Ariel" });
    const state = useScoresStore.getState();
    expect(state.remoteStatus).toBe("failed");
    expect(state.remoteError).toBe(SCORE_RATE_LIMIT_MESSAGE);
    expect(state.remoteUsername).toBe("Ariel");
    expect(state.cooldownUntil).toBeGreaterThan(Date.now());
    expect(state.cooldownUntil).toBeLessThanOrEqual(Date.now() + RATE_LIMIT_COOLDOWN_MS);
    expect(pbMocks.signUpOrIn).toHaveBeenCalledTimes(1);
    expect(pbMocks.submitScore).toHaveBeenCalledTimes(1);

    // Immediate local retry: same clear error, no extra backend call.
    await useScoresStore.getState().submitRemote({ score: 470, wave: 3, username: "Ariel" });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().remoteError).toBe(SCORE_RATE_LIMIT_MESSAGE);
    expect(pbMocks.signUpOrIn).toHaveBeenCalledTimes(1);
    expect(pbMocks.submitScore).toHaveBeenCalledTimes(1);

    // After the cooldown expires a manual retry is allowed again.
    useScoresStore.setState({ cooldownUntil: Date.now() - 1 });
    await useScoresStore.getState().submitRemote({ score: 470, wave: 3, username: "Ariel" });
    expect(useScoresStore.getState().remoteStatus).toBe("sent");
    expect(pbMocks.submitScore).toHaveBeenCalledTimes(2);
  });

  it("also cools down when signUpOrIn itself is rate-limited", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    pbMocks.signUpOrIn.mockRejectedValueOnce(
      new PbServiceError("Demasiados intentos.", { status: 429, kind: "rate-limit" }),
    );
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1, username: "Ariel" });
    expect(useScoresStore.getState().remoteError).toBe("Demasiados intentos.");
    expect(useScoresStore.getState().cooldownUntil).toBeGreaterThan(Date.now());
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1, username: "Ariel" });
    expect(pbMocks.signUpOrIn).toHaveBeenCalledTimes(1);
    expect(pbMocks.submitScore).not.toHaveBeenCalled();
  });

  it("propagates network failure messages", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    pbMocks.submitScore.mockRejectedValueOnce(new Error("offline"));
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1, username: "Ariel" });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(useScoresStore.getState().remoteError).toBe("offline");
  });
});
