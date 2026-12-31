/**
 * Tests for the `grl66` cheat: rotating key buffer detection and the
 * +60% max life constant (REQ-006).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { CHEAT_MAX_LIFE, CHEAT_SEQUENCE, feedCheatKey, resetCheatBuffer } from "./cheatCode";

/** Feeds a whole string one character at a time. */
function feed(text: string): boolean[] {
  return [...text].map(feedCheatKey);
}

describe("cheatCode", () => {
  beforeEach(() => {
    resetCheatBuffer();
  });

  it("fires exactly when the full sequence is typed", () => {
    const hits = feed("grl66");
    expect(hits).toEqual([false, false, false, false, true]);
  });

  it("ignores noise before and keeps partial state after", () => {
    const hits = feed("xxgrl66");
    // The buffer rotates, so a full sequence inside noise still fires once.
    expect(hits.filter(Boolean)).toHaveLength(1);
  });

  it("does not fire for a broken sequence", () => {
    const hits = feed("grl6");
    expect(hits.some(Boolean)).toBe(false);
  });

  it("is case-insensitive", () => {
    expect(feed("GRL66").some(Boolean)).toBe(true);
  });

  it("requires a new full typing after firing (no auto-repeat)", () => {
    feed("grl66");
    expect(feed("6").some(Boolean)).toBe(false);
    expect(feed("grl66").filter(Boolean)).toHaveLength(1);
  });

  it("ignores multi-character keys", () => {
    expect(feedCheatKey("Tab")).toBe(false);
    expect(feedCheatKey("Escape")).toBe(false);
  });

  it("uses the documented sequence and grants +60% life", () => {
    expect(CHEAT_SEQUENCE).toBe("grl66");
    expect(CHEAT_MAX_LIFE).toBe(160);
  });
});
