import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { buildLabMap, type WorldMap } from "./map";
import {
  createOrganism,
  damageOrganism,
  hasLineOfSight,
  updateOrganism,
  OrganismManager,
  canAttackPlayer,
  markAttacked,
  KILL_SCORE,
} from "./organism";
import { stressMutations } from "./climate";
import { angleOffset, distance, spriteHeight, spriteScreenX } from "./geometry";
import type { DnaBase } from "../logic/dna";

/**
 * Phaser reads `window.CanvasRenderingContext2D` at import time (jsdom 31 +
 * @napi-rs/canvas give a working getContext but not the global class), so
 * expose it before the dynamic import below (same pattern as
 * GameCanvas.test.tsx).
 */
const w = window as unknown as Record<string, unknown>;
if (w.CanvasRenderingContext2D === undefined) {
  w.CanvasRenderingContext2D = createCanvas(1, 1).getContext("2d").constructor;
}
// Imported AFTER the global is in place.
const {
  shouldFire,
  SHOOT_COOLDOWN,
  nextDir,
  shotFeedback,
  MUZZLE_FLASH_MS,
  HIT_MARKER_MS,
  initialWave,
  keyboardEnabled,
} = await import("./engine");

describe("createOrganism", () => {
  it("derives stats from DNA and starts at full life", () => {
    const org = createOrganism(1, [
      "C",
      "C",
      "C",
      "C",
      "C",
      "C",
      "C",
      "C",
      "C",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
    ]);
    expect(org.life).toBe(org.stats.life);
    expect(org.stats.life).toBeGreaterThan(90); // GC-heavy strand: tough
    expect(org.state).toBe("idle");
  });
});

describe("damageOrganism", () => {
  it("mutates DNA and re-derives stats when it survives", () => {
    const dna: DnaBase[] = [
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
      "A",
    ];
    const org = createOrganism(1, dna);
    const before = [...org.specimen.dna];
    const statsBefore = { ...org.stats };

    const died = damageOrganism(org, 5);

    expect(died).toBe(false);
    expect(org.mutations).toBe(1);
    expect(org.specimen.dna).not.toEqual(before); // exactly one base changed
    // Stats re-derived: same formulas, new counts.
    const expected = deriveStatsFor(org.specimen.dna);
    expect(org.stats).toEqual(expected);
    expect(org.stats).not.toEqual(statsBefore); // all-A -> after mutation stats move
  });

  it("dies and reports death when life reaches 0", () => {
    const org = createOrganism(2);
    const died = damageOrganism(org, org.life + 10);
    expect(died).toBe(true);
    expect(org.state).toBe("dead");
  });
});

describe("updateOrganism", () => {
  const map = buildLabMap();

  it("chases the player with line of sight and moves closer", () => {
    const org = createOrganism(1);
    org.pos = { x: 5.5, y: 2.5 };
    const player = { x: 3.5, y: 2.5 };
    updateOrganism(org, player, map, 0.5);
    expect(org.state).toBe("chase");
    expect(distance(org.pos, player)).toBeLessThan(2.0);
  });

  it("stays idle without line of sight", () => {
    const org = createOrganism(2);
    org.pos = { x: 5.5, y: 3.5 };
    const player = { x: 2.5, y: 16.5 }; // behind the long y=16 wall
    updateOrganism(org, player, map, 0.5);
    expect(org.state).toBe("idle");
  });

  it("damages the player only inside attack range (manager handles it)", () => {
    const org = createOrganism(3);
    org.pos = { x: 2.5, y: 2.5 };
    const player = { x: 9.5, y: 2.5 }; // beyond 8 range... x=8 wall at y=2: LOS blocked
    updateOrganism(org, player, map, 0.5);
    expect(org.state).toBe("idle");
  });
});

describe("hasLineOfSight", () => {
  const map = buildLabMap();

  it("is true in open space", () => {
    expect(hasLineOfSight(map, { x: 2.5, y: 2.5 }, { x: 6.5, y: 2.5 })).toBe(true);
  });

  it("is false through the x=8 wall", () => {
    expect(hasLineOfSight(map, { x: 2.5, y: 2.5 }, { x: 12.5, y: 2.5 })).toBe(false);
  });
});

describe("angleOffset", () => {
  it("is 0 when the target is straight ahead", () => {
    expect(angleOffset(0, { x: 0, y: 0 }, { x: 5, y: 0 })).toBeCloseTo(0, 6);
  });

  it("is +PI/2 when the target is directly to the right (y+)", () => {
    expect(angleOffset(0, { x: 0, y: 0 }, { x: 0, y: 5 })).toBeCloseTo(Math.PI / 2, 6);
  });

  it("normalizes to [-PI, PI]", () => {
    const a = angleOffset(0, { x: 0, y: 0 }, { x: -5, y: 0.001 });
    expect(Math.abs(a)).toBeLessThanOrEqual(Math.PI);
  });
});

describe("initialWave", () => {
  it("returns the restored wave when continuing a playing run", () => {
    expect(initialWave({ phase: "playing", wave: 3 })).toBe(3);
  });
  it("returns 1 for a fresh run (menu or wave reset)", () => {
    expect(initialWave({ phase: "menu", wave: 5 })).toBe(1);
    expect(initialWave({ phase: "playing", wave: 1 })).toBe(1);
  });
});

describe("OrganismManager", () => {
  const map = buildLabMap();
  const FOV = Math.PI / 3;

  it("seekWave makes the next spawn land on the target wave (restore)", () => {
    const manager = new OrganismManager(map);
    manager.seekWave(3);
    manager.spawnWave();
    expect(manager.wave).toBe(3);
    expect(manager.alive).toBe(6); // 3 + wave
  });

  it("seekWave clamps values below 1 (fresh run is wave 1)", () => {
    const manager = new OrganismManager(map);
    manager.seekWave(0);
    manager.spawnWave();
    expect(manager.wave).toBe(1);
    expect(manager.alive).toBe(4); // 3 + wave
  });

  it("fires onKill once per dead organism and removes it (muerte → score wiring)", () => {
    const kills: number[] = [];
    const manager = new OrganismManager(map, () => kills.push(KILL_SCORE));
    manager.spawnWave();
    const aliveBefore = manager.alive;
    const victim = manager.all[0];
    damageOrganism(victim, victim.life + 10); // force death

    manager.update({ x: 2.5, y: 2.5 }, 0.016);

    expect(kills).toEqual([KILL_SCORE]);
    expect(manager.alive).toBe(aliveBefore - 1);
    expect(manager.all).not.toContain(victim);
  });

  it("applyShot hits organisms in the cone with line of sight", () => {
    const manager = new OrganismManager(map);
    manager.spawnWave();
    const target = manager.all[0];
    target.pos = { x: 4.5, y: 2.5 }; // open corridor ahead of the player
    const before = target.life;

    const hits = manager.applyShot({ x: 2.5, y: 2.5 }, 0, FOV, 5);

    expect(hits).toBeGreaterThanOrEqual(1);
    expect(target.life).toBeLessThan(before);
  });

  it("applyShot does not shoot through walls", () => {
    const manager = new OrganismManager(map);
    manager.spawnWave();
    const hidden = manager.all[0];
    hidden.pos = { x: 12.5, y: 2.5 }; // behind the x=8 wall, inside the cone
    const before = hidden.life;

    manager.applyShot({ x: 2.5, y: 2.5 }, 0, FOV, 5);

    expect(hidden.life).toBe(before);
    expect(hasLineOfSight(map, { x: 2.5, y: 2.5 }, hidden.pos)).toBe(false);
  });
});

describe("applyShot tuning (visual body hitbox + range)", () => {
  const FOV = Math.PI / 3;
  const open: WorldMap = Array.from({ length: 20 }, () => Array.from({ length: 20 }, () => 0));
  const player = { x: 10.5, y: 10.5 };

  it("misses a target 11° off the aim at distance 6 (body subtends ~2.9°)", () => {
    const manager = new OrganismManager(open);
    manager.spawnWave();
    const wide = manager.all[0];
    const angle = (11 * Math.PI) / 180;
    wide.pos = { x: player.x + 6 * Math.cos(angle), y: player.y + 6 * Math.sin(angle) };
    const before = wide.life;

    expect(manager.applyShot(player, 0, FOV, 5)).toBe(0);
    expect(wide.life).toBe(before);
  });

  it("misses a target 5° off the aim at distance 6", () => {
    const manager = new OrganismManager(open);
    manager.spawnWave();
    const wide = manager.all[0];
    const angle = (5 * Math.PI) / 180;
    wide.pos = { x: player.x + 6 * Math.cos(angle), y: player.y + 6 * Math.sin(angle) };
    const before = wide.life;

    expect(manager.applyShot(player, 0, FOV, 5)).toBe(0);
    expect(wide.life).toBe(before);
  });

  it("hits a target near the aim (1° off at distance 6, inside the body)", () => {
    const manager = new OrganismManager(open);
    manager.spawnWave();
    const target = manager.all[0];
    const angle = (1 * Math.PI) / 180;
    target.pos = { x: player.x + 6 * Math.cos(angle), y: player.y + 6 * Math.sin(angle) };
    const before = target.life;

    expect(manager.applyShot(player, 0, FOV, 5)).toBe(1);
    expect(target.life).toBeLessThan(before);
  });

  it("hits a very close target slightly off-aim (body fills the view up close)", () => {
    const manager = new OrganismManager(open);
    manager.spawnWave();
    const target = manager.all[0];
    // 4° off at distance 0.8: atan(0.3/0.8) ≈ 20.5° covers it.
    const angle = (4 * Math.PI) / 180;
    target.pos = { x: player.x + 0.8 * Math.cos(angle), y: player.y + 0.8 * Math.sin(angle) };
    const before = target.life;

    expect(manager.applyShot(player, 0, FOV, 5)).toBe(1);
    expect(target.life).toBeLessThan(before);
  });

  it("does not reach targets beyond SHOT_RANGE (10 cells)", () => {
    const manager = new OrganismManager(open);
    manager.spawnWave();
    const far = manager.all[0];
    far.pos = { x: player.x + 10, y: player.y };
    const before = far.life;

    expect(manager.applyShot(player, 0, FOV, 5)).toBe(0);
    expect(far.life).toBe(before);
  });
});

describe("keyboardEnabled (Phaser keys must not eat typing)", () => {
  it("is enabled only while playing and not reading a field log", () => {
    expect(keyboardEnabled("playing", false)).toBe(true);
    expect(keyboardEnabled("playing", true)).toBe(false);
    expect(keyboardEnabled("paused", false)).toBe(false);
    expect(keyboardEnabled("gameOver", false)).toBe(false); // typing the name works
    expect(keyboardEnabled("menu", false)).toBe(false);
  });
});

describe("contact damage cooldown", () => {
  const map = buildLabMap();

  it("can attack once in range, then the cooldown blocks until it expires", () => {
    const org = createOrganism(1);
    org.pos = { x: 2.5, y: 2.5 };
    const player = { x: 2.9, y: 2.5 }; // inside ATTACK_RANGE
    org.state = "chase";

    expect(canAttackPlayer(org, player)).toBe(true);

    markAttacked(org);
    expect(org.hitCooldown).toBe(1000);
    expect(canAttackPlayer(org, player)).toBe(false);

    updateOrganism(org, player, map, 1.0); // 1 s later the cooldown expires
    expect(org.hitCooldown).toBe(0);
    expect(canAttackPlayer(org, player)).toBe(true);
  });
});

describe("shoot cooldown gate", () => {
  it("requires intent, expired cooldown and ammo (the gate used by handleShooting)", () => {
    expect(shouldFire(0, true, 10)).toBe(true);
    expect(shouldFire(SHOOT_COOLDOWN, true, 10)).toBe(false); // just fired
    expect(shouldFire(0, false, 10)).toBe(false); // not pressing
    expect(shouldFire(0, true, 0)).toBe(false); // no ammo
  });

  it("uses a cooldown of at least 250 ms", () => {
    expect(SHOOT_COOLDOWN).toBeGreaterThanOrEqual(250);
  });
});

describe("settings → engine wiring", () => {
  it("sensitivity scales keyboard turn speed (nextDir, used by handleInput)", () => {
    const dt = 0.1;
    const base = nextDir(0, false, true, 0, 1, dt);
    expect(base).toBeCloseTo(0.26, 6); // TURN_SPEED * dt
    expect(nextDir(0, false, true, 0, 2, dt)).toBeCloseTo(base * 2, 6); // doubled
    expect(nextDir(0, false, true, 0, 0.5, dt)).toBeCloseTo(base / 2, 6); // halved
  });

  it("sensitivity scales mouse look (nextDir with mouseDx)", () => {
    const base = nextDir(0, false, false, 100, 1, 0);
    expect(base).toBeCloseTo(0.22, 6); // 100 px * MOUSE_SENSITIVITY
    expect(nextDir(0, false, false, 100, 2, 0)).toBeCloseTo(base * 2, 6);
  });

  it("turn direction is signed (left negative, right positive)", () => {
    expect(nextDir(0, true, false, 0, 1, 0.1)).toBeLessThan(0);
    expect(nextDir(0, false, true, 0, 1, 0.1)).toBeGreaterThan(0);
  });

  it("reduceMotion suppresses muzzle flash and hit marker (shotFeedback)", () => {
    expect(shotFeedback(true, 1)).toEqual({ muzzle: 0, hit: 0 });
    expect(shotFeedback(true, 0)).toEqual({ muzzle: 0, hit: 0 });
  });

  it("with motion allowed, a shot flashes the muzzle and marks hits only", () => {
    expect(shotFeedback(false, 2)).toEqual({ muzzle: MUZZLE_FLASH_MS, hit: HIT_MARKER_MS });
    expect(shotFeedback(false, 0)).toEqual({ muzzle: MUZZLE_FLASH_MS, hit: 0 });
  });
});

describe("spawnWave with climate stress (REQ-048)", () => {
  it("applies stressMutations(wave) extra mutations and re-derives stats at full life", () => {
    const manager = new OrganismManager(buildLabMap());
    manager.seekWave(9); // stressMutations(9) === 4
    const spawned = manager.spawnWave();
    expect(manager.wave).toBe(9);
    for (const org of spawned) {
      expect(org.mutations).toBe(stressMutations(9));
      expect(org.stats).toEqual(deriveStatsFor(org.specimen.dna));
      expect(org.life).toBe(org.stats.life);
    }
  });

  it("leaves low waves unchanged (waves 1-2 spawn with 0 mutations)", () => {
    for (const wave of [1, 2]) {
      const manager = new OrganismManager(buildLabMap());
      manager.seekWave(wave);
      for (const org of manager.spawnWave()) {
        expect(org.mutations).toBe(0);
      }
    }
  });

  it("damageOrganism still mutates exactly once per surviving shot on any wave", () => {
    const manager = new OrganismManager(buildLabMap());
    manager.seekWave(9); // spawns with 4 stress mutations
    const org = manager.spawnWave()[0];
    expect(org.mutations).toBe(4);

    const died = damageOrganism(org, 1);
    expect(died).toBe(false);
    expect(org.mutations).toBe(5); // +1 exactly, regardless of the wave
  });

  it("seekWave + spawnWave keeps the stress mutations consistent on restore", () => {
    const manager = new OrganismManager(buildLabMap());
    manager.seekWave(5); // stressMutations(5) === 2
    const spawned = manager.spawnWave();
    expect(spawned.every((o) => o.mutations === 2)).toBe(true);
  });
});

describe("sprite projection", () => {
  const FOV = Math.PI / 3;

  it("projects a centered sprite to the screen center", () => {
    expect(spriteScreenX(0, FOV, 800)).toBeCloseTo(400, 6);
  });

  it("projects off-axis sprites proportionally", () => {
    expect(spriteScreenX(FOV / 4, FOV, 800)).toBeCloseTo(600, 6);
    expect(spriteScreenX(-FOV / 4, FOV, 800)).toBeCloseTo(200, 6);
  });

  it("scales sprite height inversely with distance", () => {
    expect(spriteHeight(4, 600, 0.9)).toBeCloseTo(135, 6);
    expect(spriteHeight(8, 600, 0.9)).toBeCloseTo(spriteHeight(4, 600, 0.9) / 2, 6);
  });
});

/** Re-derives stats from a strand (same formulas as Phase 1). */
function deriveStatsFor(dna: readonly string[]) {
  const n = dna.length;
  const gc = dna.filter((b) => b === "C" || b === "G").length / n;
  const t = dna.filter((b) => b === "T").length / n;
  const a = dna.filter((b) => b === "A").length / n;
  return {
    life: Math.round(60 + gc * 60),
    damage: Math.round(8 + t * 17),
    speed: Math.round(70 + a * 50),
  };
}
