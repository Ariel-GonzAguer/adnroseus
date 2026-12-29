/**
 * Tests for the rescued-cat counter (REQ-052): localStorage round-trip,
 * one increment per pickup and silent degradation on storage failures.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { loadCatsRescued, rememberCatRescued, saveCatsRescued } from "./catCounter";

describe("catCounter", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts at 0 on a fresh browser", () => {
    expect(loadCatsRescued()).toBe(0);
  });

  it("round-trips through localStorage", () => {
    saveCatsRescued(7);
    expect(loadCatsRescued()).toBe(7);
  });

  it("increments by exactly one per rescued cat and persists", () => {
    expect(rememberCatRescued()).toBe(1);
    expect(rememberCatRescued()).toBe(2);
    expect(rememberCatRescued()).toBe(3);
    expect(loadCatsRescued()).toBe(3);
  });

  it("sanitizes invalid stored values", () => {
    localStorage.setItem("adn-cats-rescued", "-4");
    expect(loadCatsRescued()).toBe(0);
    localStorage.setItem("adn-cats-rescued", "not-a-number");
    expect(loadCatsRescued()).toBe(0);
  });

  it("degrades silently when storage throws (the game keeps running)", () => {
    const failing = {
      getItem: () => {
        throw new Error("quota");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {},
    };
    const original = window.localStorage;
    Object.defineProperty(window, "localStorage", { value: failing, configurable: true });
    try {
      expect(loadCatsRescued()).toBe(0);
      expect(() => rememberCatRescued()).not.toThrow();
    } finally {
      Object.defineProperty(window, "localStorage", { value: original, configurable: true });
    }
  });
});
