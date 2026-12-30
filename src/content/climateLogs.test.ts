/**
 * Structure tests for the climate field logs (REQ-049): real data with real
 * sources, bodies within the dialog budget, ids stable for persistence.
 */
import { describe, expect, it } from "vitest";
import { CLIMATE_LOGS, MAX_LOG_BODY_CHARS, type ClimateLog } from "./climateLogs";

describe("CLIMATE_LOGS", () => {
  it("ships six entries with unique ids", () => {
    expect(CLIMATE_LOGS.length).toBe(6);
    const ids = new Set(CLIMATE_LOGS.map((log) => log.id));
    expect(ids.size).toBe(CLIMATE_LOGS.length);
  });

  it("covers the agreed topics (acidification, reefs, heat/oxygen, vents, ATCG, warnings)", () => {
    expect(CLIMATE_LOGS[0]?.id).toBe("acidificacion");
    expect(CLIMATE_LOGS[1]?.id).toBe("arrecifes");
    expect(CLIMATE_LOGS[2]?.id).toBe("calor-oxigeno");
    expect(CLIMATE_LOGS[3]?.id).toBe("vents");
    expect(CLIMATE_LOGS[4]?.id).toBe("adn-atcg");
    expect(CLIMATE_LOGS[5]?.id).toBe("avisos");
  });

  it("keeps every body within 220 characters and non-empty", () => {
    for (const log of CLIMATE_LOGS) {
      expect(log.body.length, log.id).toBeGreaterThan(40);
      expect(log.body.length, log.id).toBeLessThanOrEqual(MAX_LOG_BODY_CHARS);
    }
  });

  it("cites an https source with a name for every entry", () => {
    for (const log of CLIMATE_LOGS) {
      expect(log.source.name, log.id).toMatch(/\S/);
      expect(log.source.url, log.id).toMatch(/^https:\/\//);
    }
  });

  it("carries real, citable figures in every entry", () => {
    for (const log of CLIMATE_LOGS) {
      expect(log.data.length, log.id).toBeGreaterThanOrEqual(2);
      for (const datum of log.data) {
        expect(datum.label, log.id).toMatch(/\S/);
        expect(datum.value, log.id).toMatch(/\d/);
      }
    }
  });

  it("names the key figures the spec requires", () => {
    const text = (log: ClimateLog) =>
      `${log.body} ${log.data.map((d) => `${d.label} ${d.value}`).join(" ")}`;
    const acid = text(CLIMATE_LOGS[0]);
    expect(acid).toContain("8.1");
    expect(acid).toContain("30%");
    const reefs = text(CLIMATE_LOGS[1]);
    expect(reefs).toContain("1.5 °C");
    expect(reefs).toContain("2 °C");
    expect(reefs).toContain("99%");
    const heat = text(CLIMATE_LOGS[2]);
    expect(heat).toContain("90%");
    expect(heat).toContain("1960");
    const vents = text(CLIMATE_LOGS[3]);
    expect(vents).toContain("1977");
    expect(vents).toContain("400 °C");
    expect(vents).toContain("2500");
    const atcg = text(CLIMATE_LOGS[4]);
    expect(atcg).toContain("adenina");
    expect(atcg).toContain("guanina");
    expect(atcg).toContain("15 bases");
    const warnings = text(CLIMATE_LOGS[5]);
    expect(warnings).toContain("Exxon");
    expect(warnings).toContain("1977");
    expect(warnings).toContain("gobiernos");
  });

  it("stays informative, never preachy or guilt-driven", () => {
    const banned = [
      "deberías",
      "deberias",
      "tienes que",
      "tenés que",
      "tu culpa",
      "salva el planeta",
      "haz tu parte",
      "hacé tu parte",
    ];
    for (const log of CLIMATE_LOGS) {
      const low = `${log.title} ${log.body}`.toLowerCase();
      for (const phrase of banned) {
        expect(low.includes(phrase), `${log.id}: "${phrase}"`).toBe(false);
      }
    }
  });
});
