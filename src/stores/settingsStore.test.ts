import { beforeEach, describe, expect, it } from "vitest";
import { useSettingsStore } from "./settingsStore";

describe("useSettingsStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.getState().reset();
  });

  it("starts with safe defaults", () => {
    const s = useSettingsStore.getState();
    expect(s.reduceMotion).toBe(false);
    expect(s.highContrast).toBe(false);
    expect(s.sensitivity).toBe(1);
  });

  it("updates preferences", () => {
    useSettingsStore.getState().setReduceMotion(true);
    useSettingsStore.getState().setHighContrast(true);
    expect(useSettingsStore.getState().reduceMotion).toBe(true);
    expect(useSettingsStore.getState().highContrast).toBe(true);
  });

  it("clamps sensitivity to [0.5, 2]", () => {
    useSettingsStore.getState().setSensitivity(99);
    expect(useSettingsStore.getState().sensitivity).toBe(2);
    useSettingsStore.getState().setSensitivity(0.1);
    expect(useSettingsStore.getState().sensitivity).toBe(0.5);
    useSettingsStore.getState().setSensitivity(1.5);
    expect(useSettingsStore.getState().sensitivity).toBe(1.5);
  });

  it("persists to localStorage and rehydrates", async () => {
    useSettingsStore.getState().setReduceMotion(true);
    const raw = localStorage.getItem("adnroseus-settings");
    expect(raw).not.toBeNull();
    expect(raw).toContain('"reduceMotion":true');

    // Simulate a reload: storage keeps the value, memory is wiped, then
    // rehydrate() restores it.
    useSettingsStore.setState({ reduceMotion: false });
    expect(useSettingsStore.getState().reduceMotion).toBe(false);
    localStorage.setItem(
      "adnroseus-settings",
      JSON.stringify({
        state: { reduceMotion: true, highContrast: false, sensitivity: 1 },
        version: 0,
      }),
    );
    await useSettingsStore.persist.rehydrate();
    expect(useSettingsStore.getState().reduceMotion).toBe(true);
  });

  it("reset restores defaults", () => {
    useSettingsStore.getState().setHighContrast(true);
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().highContrast).toBe(false);
  });
});
