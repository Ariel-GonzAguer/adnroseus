import { describe, expect, it } from "vitest";
import { checkConsistency, readVersionSource } from "./publicar-version.mjs";

describe("readVersionSource", () => {
  it("extracts the version from the TS source", () => {
    expect(readVersionSource('export const version = "0.4.0";')).toBe("0.4.0");
  });

  it("returns null for missing or invalid versions", () => {
    expect(readVersionSource("export const version = 4;")).toBeNull();
    expect(readVersionSource("")).toBeNull();
  });
});

describe("checkConsistency", () => {
  it("passes when everything agrees (dist optional)", () => {
    const result = checkConsistency({
      packageVersion: "0.4.0",
      sourceVersion: "0.4.0",
      distVersion: null,
    });
    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
  });

  it("passes with a matching dist version", () => {
    const result = checkConsistency({
      packageVersion: "0.4.0",
      sourceVersion: "0.4.0",
      distVersion: "0.4.0",
    });
    expect(result.ok).toBe(true);
  });

  it("reports a dist mismatch", () => {
    const result = checkConsistency({
      packageVersion: "0.4.0",
      sourceVersion: "0.4.0",
      distVersion: "0.3.0",
    });
    expect(result.ok).toBe(false);
    expect(result.problems[0]).toContain("dist/version.json");
  });

  it("reports an invalid or missing source", () => {
    const result = checkConsistency({
      packageVersion: "0.4.0",
      sourceVersion: null,
      distVersion: null,
    });
    expect(result.ok).toBe(false);
    expect(result.problems[0]).toContain("version.ts");
  });
});
