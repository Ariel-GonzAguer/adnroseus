/**
 * Copy tests for the climate hook and game-over lines (REQ-050): tone rules
 * (no moral imperatives, no guilt) and the wave-based selection.
 */
import { describe, expect, it } from "vitest";
import { CLIMATE_GAME_OVER_LINES, climateGameOverLine, climateHook } from "./climateCopy";
import { CLIMATE_LOGS } from "./climateLogs";
import { gameOverLines, premiseLong, premiseShort } from "./lore";

describe("climateHook", () => {
  it("is the agreed landing hook", () => {
    expect(climateHook).toBe("El océano se calienta. Algo despierta.");
  });
});

describe("climateGameOverLine", () => {
  it("follows the stress bands (calm, rising, accelerating, saturated)", () => {
    expect(climateGameOverLine(1)).toBe(CLIMATE_GAME_OVER_LINES[0]);
    expect(climateGameOverLine(2)).toBe(CLIMATE_GAME_OVER_LINES[0]);
    expect(climateGameOverLine(3)).toBe(CLIMATE_GAME_OVER_LINES[1]);
    expect(climateGameOverLine(5)).toBe(CLIMATE_GAME_OVER_LINES[1]);
    expect(climateGameOverLine(6)).toBe(CLIMATE_GAME_OVER_LINES[2]);
    expect(climateGameOverLine(9)).toBe(CLIMATE_GAME_OVER_LINES[2]);
    expect(climateGameOverLine(10)).toBe(CLIMATE_GAME_OVER_LINES[3]);
    expect(climateGameOverLine(50)).toBe(CLIMATE_GAME_OVER_LINES[3]);
  });

  it("is deterministic and falls back safely on invalid waves", () => {
    expect(climateGameOverLine(4)).toBe(climateGameOverLine(4));
    expect(CLIMATE_GAME_OVER_LINES).toContain(climateGameOverLine(Number.NaN));
    expect(CLIMATE_GAME_OVER_LINES).toContain(climateGameOverLine(0));
  });
});

describe("tone blacklist (no preaching, no guilt)", () => {
  const banned = [
    "deberías",
    "deberias",
    "deberían",
    "tienes que",
    "tenés que",
    "tu culpa",
    "tú puedes",
    "salva el planeta",
    "haz tu parte",
    "hacé tu parte",
    "arrepent",
    "responsabilidad es tuya",
  ];

  it("keeps every shipped narrative string free of moral imperatives", () => {
    const all = [
      climateHook,
      ...CLIMATE_GAME_OVER_LINES,
      ...CLIMATE_LOGS.map((log) => `${log.title} ${log.body}`),
      premiseShort,
      premiseLong,
      ...gameOverLines,
    ];
    for (const text of all) {
      const low = text.toLowerCase();
      for (const phrase of banned) {
        expect(low.includes(phrase), `"${phrase}" in "${text.slice(0, 60)}..."`).toBe(false);
      }
    }
  });

  it("never implies shooting fixes the climate", () => {
    const all = [climateHook, ...CLIMATE_GAME_OVER_LINES].join(" ").toLowerCase();
    expect(all).not.toMatch(/dispar|tiro|caza/);
  });
});
