import { beforeEach, describe, expect, it, vi } from "vitest";

const pbMocks = vi.hoisted(() => ({
  isConfigured: vi.fn(() => false),
  signUpOrIn: vi.fn(async () => ({ id: "player_1" })),
  submitScore: vi.fn(async () => ({ id: "rec_1" })),
}));

vi.mock("../services/pb", () => pbMocks);

const { useScoresStore, latestEntry } = await import("./scoresStore");

describe("useScoresStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useScoresStore.getState().clear();
    useScoresStore.setState({ remoteStatus: "idle" });
    pbMocks.isConfigured.mockReturnValue(false);
    pbMocks.signUpOrIn.mockClear();
    pbMocks.submitScore.mockClear();
  });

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
    expect(entries).toHaveLength(10);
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
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1 });
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
    expect(pbMocks.submitScore).not.toHaveBeenCalled();
  });

  it("sends the score with the given name when configured", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    await useScoresStore.getState().submitRemote({ score: 470, wave: 3, name: "Ariel" });
    expect(pbMocks.signUpOrIn).toHaveBeenCalledWith("Ariel");
    expect(pbMocks.submitScore).toHaveBeenCalledWith({ name: "Ariel", score: 470, wave: 3 });
    expect(useScoresStore.getState().remoteStatus).toBe("sent");
  });

  it("falls back to Anónimo and marks failed on errors", async () => {
    pbMocks.isConfigured.mockReturnValue(true);
    pbMocks.submitScore.mockRejectedValueOnce(new Error("offline"));
    await useScoresStore.getState().submitRemote({ score: 10, wave: 1 });
    expect(pbMocks.signUpOrIn).toHaveBeenCalledWith("Anónimo");
    expect(useScoresStore.getState().remoteStatus).toBe("failed");
  });
});
