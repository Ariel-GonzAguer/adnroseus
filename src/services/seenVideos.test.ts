/**
 * Tests for the seen-videos persistence (intro clips + cat video secret).
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  CAT_VIDEO_ID,
  isVideoSeen,
  loadSeenVideos,
  markClipSeen,
  saveSeenVideos,
} from "./seenVideos";

describe("seenVideos", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts empty on a fresh browser", () => {
    expect(loadSeenVideos()).toEqual([]);
    expect(isVideoSeen("acto-1")).toBe(false);
  });

  it("marks clips as seen and persists across loads", () => {
    markClipSeen("acto-1");
    markClipSeen("acto-2");
    expect(isVideoSeen("acto-1")).toBe(true);
    expect(isVideoSeen("acto-2")).toBe(true);
    expect(isVideoSeen("acto-3")).toBe(false);
    expect(loadSeenVideos()).toEqual(["acto-1", "acto-2"]);
  });

  it("marks each id only once", () => {
    markClipSeen("acto-1");
    markClipSeen("acto-1");
    expect(loadSeenVideos()).toEqual(["acto-1"]);
  });

  it("handles the cat-video secret id", () => {
    markClipSeen(CAT_VIDEO_ID);
    expect(isVideoSeen(CAT_VIDEO_ID)).toBe(true);
  });

  it("degrades silently with corrupted storage", () => {
    localStorage.setItem("adnroseus.seenVideos", "{not json");
    expect(loadSeenVideos()).toEqual([]);
    expect(isVideoSeen("acto-1")).toBe(false);
  });

  it("saves a full list (used by discovery flows)", () => {
    saveSeenVideos(["acto-3", CAT_VIDEO_ID]);
    expect(loadSeenVideos()).toEqual(["acto-3", CAT_VIDEO_ID]);
  });
});
