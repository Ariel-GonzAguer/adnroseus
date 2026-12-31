/**
 * Lore copy guarantees: length limits for menus and the intro script,
 * content of the premise and the three acts in order.
 */
import { describe, expect, it } from "vitest";
import {
  catVideoNotice,
  gameOverLine,
  gameOverLines,
  introClips,
  premiseLong,
  premiseShort,
  startClips,
} from "./lore";

describe("premiseShort", () => {
  it("fits the start screen limit", () => {
    expect(premiseShort.length).toBeGreaterThan(10);
    expect(premiseShort.length).toBeLessThanOrEqual(220);
  });

  it("names the only barrier: extermination at the bottom", () => {
    expect(premiseShort.toLowerCase()).toContain("extermin");
    expect(premiseShort.toLowerCase()).toContain("barrera");
    expect(premiseShort.toLowerCase()).toContain("fondo");
  });
});

describe("premiseLong", () => {
  it("fits the intro script limit", () => {
    expect(premiseLong.length).toBeLessThanOrEqual(900);
    expect(premiseLong.length).toBeGreaterThan(300);
  });

  it("covers the three acts in order: vent, marine invasion, land threat", () => {
    const act1 = premiseLong.indexOf("Acto I");
    const act2 = premiseLong.indexOf("Acto II");
    const act3 = premiseLong.indexOf("Acto III");
    expect(act1).toBeGreaterThanOrEqual(0);
    expect(act2).toBeGreaterThan(act1);
    expect(act3).toBeGreaterThan(act2);

    const vent = premiseLong.slice(act1, act2).toLowerCase();
    const marine = premiseLong.slice(act2, act3).toLowerCase();
    const land = premiseLong.slice(act3).toLowerCase();

    expect(vent).toContain("vent");
    expect(vent).toContain("sanguis roseus");
    expect(marine).toContain("marin");
    expect(marine).toMatch(/devora|marea/);
    expect(land).toContain("tierra");
    expect(land).toContain("oxígeno");
  });

  it("frames extermination as defense, not sport", () => {
    expect(premiseLong.toLowerCase()).toContain("barrera");
  });
});

describe("gameOverLines", () => {
  it("has at least three non-empty closing lines", () => {
    expect(gameOverLines.length).toBeGreaterThanOrEqual(3);
    for (const line of gameOverLines) {
      expect(line.trim().length).toBeGreaterThan(10);
      expect(line.length).toBeLessThanOrEqual(160);
    }
  });

  it("picks a line per wave deterministically and cycles all of them", () => {
    expect(gameOverLine(1)).toBe(gameOverLines[0]);
    expect(gameOverLine(1)).toBe(gameOverLine(1));
    const seen = new Set<string>();
    for (let wave = 1; wave <= gameOverLines.length; wave++) {
      seen.add(gameOverLine(wave));
    }
    expect(seen.size).toBe(gameOverLines.length);
    // Out-of-range or invalid waves fall back to a valid line.
    expect(gameOverLines).toContain(gameOverLine(0));
    expect(gameOverLines).toContain(gameOverLine(-4));
    expect(gameOverLines).toContain(gameOverLine(Number.NaN));
  });
});

describe("introClips", () => {
  it("lists the three acts in playback order with video paths and titles", () => {
    expect(introClips.map((c) => c.id)).toEqual(["acto-1", "acto-2", "acto-3"]);
    expect(introClips.map((c) => c.src)).toEqual(["videos/1.mp4", "videos/2.mp4", "videos/3.mp4"]);
    for (const clip of introClips) {
      expect(clip.title).toMatch(/^Acto [IV]+ — /);
    }
  });

  it("startClips returns only acts 1 and 2 (act 3 plays at game over)", () => {
    expect(startClips().map((c) => c.id)).toEqual(["acto-1", "acto-2"]);
  });
});

describe("catVideoNotice", () => {
  it("announces the unexpected video in document voice, no agent rules", () => {
    expect(catVideoNotice.title).toContain("video");
    expect(catVideoNotice.title).toContain("no esperado");
    expect(catVideoNotice.body.length).toBeGreaterThan(40);
    expect(catVideoNotice.body.length).toBeLessThanOrEqual(400);
    // Tone blacklist: no agent rules, no file paths, no imperative openers.
    expect(catVideoNotice.body).not.toMatch(/src\/|\.ts\b|agente/i);
    expect(catVideoNotice.body).not.toMatch(/^(Debés|Tienes que|Deberías)/);
  });
});
