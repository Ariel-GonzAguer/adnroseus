import { beforeEach, describe, expect, it } from "vitest";
import { useScoresStore } from "./scoresStore";

describe("useScoresStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useScoresStore.getState().clear();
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
    const raw = localStorage.getItem("adn-scores");
    expect(raw).not.toBeNull();
    expect(raw).toContain('"score":250');
    expect(raw).toContain("Ana");
  });
});
