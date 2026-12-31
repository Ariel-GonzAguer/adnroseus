/**
 * Tests for the cat-video secret store: discovery persistence, dialog
 * open/close and the one-time rescued-cat increment (REQ-004).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { useCatVideoStore } from "./catVideoStore";
import { loadCatsRescued, saveCatsRescued } from "../services/catCounter";
import { loadSeenVideos } from "../services/seenVideos";

describe("catVideoStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useCatVideoStore.setState({ discovered: false, open: false });
  });

  it("starts undiscovered with the dialog closed", () => {
    const s = useCatVideoStore.getState();
    expect(s.discovered).toBe(false);
    expect(s.open).toBe(false);
  });

  it("hydrate reads the persisted discovery state", () => {
    localStorage.setItem("adnroseus.seenVideos", JSON.stringify(["cat-video"]));
    useCatVideoStore.getState().hydrate();
    expect(useCatVideoStore.getState().discovered).toBe(true);
    expect(useCatVideoStore.getState().open).toBe(false);
  });

  it("discover opens the dialog, marks seen and counts one rescued cat", () => {
    saveCatsRescued(2);
    useCatVideoStore.getState().discover();
    const s = useCatVideoStore.getState();
    expect(s.discovered).toBe(true);
    expect(s.open).toBe(true);
    expect(loadSeenVideos()).toContain("cat-video");
    expect(loadCatsRescued()).toBe(3);
  });

  it("counts the rescued cat only on first discovery", () => {
    saveCatsRescued(1);
    useCatVideoStore.getState().discover();
    useCatVideoStore.getState().close();
    useCatVideoStore.setState({ discovered: true, open: false });
    useCatVideoStore.getState().discover();
    useCatVideoStore.getState().close();
    expect(loadCatsRescued()).toBe(2);
    expect(useCatVideoStore.getState().open).toBe(false);
  });

  it("close shuts the dialog and keeps the discovery", () => {
    useCatVideoStore.getState().discover();
    useCatVideoStore.getState().close();
    const s = useCatVideoStore.getState();
    expect(s.open).toBe(false);
    expect(s.discovered).toBe(true);
  });
});
