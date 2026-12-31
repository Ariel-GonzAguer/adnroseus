/**
 * Tests for the ammo-box pickup: spawn cadence, cap and refill (Phase 6
 * feature addition requested by Ariel).
 */
import { describe, expect, it } from "vitest";
import {
  AMMO_MAX_ACTIVE,
  AMMO_REFILL_AMOUNT,
  AMMO_SPAWN_INTERVAL,
  shouldSpawnAmmo,
} from "./pickup";

describe("shouldSpawnAmmo", () => {
  const interval = AMMO_SPAWN_INTERVAL * 1000;

  it("spawns one every 20 seconds while under the cap", () => {
    expect(shouldSpawnAmmo(19999, 0, interval, 0, AMMO_MAX_ACTIVE)).toBe(false);
    expect(shouldSpawnAmmo(20000, 0, interval, 0, AMMO_MAX_ACTIVE)).toBe(true);
  });

  it("stops spawning at the cap of 6 boxes", () => {
    expect(shouldSpawnAmmo(60000, 0, interval, 6, AMMO_MAX_ACTIVE)).toBe(false);
    expect(shouldSpawnAmmo(60000, 0, interval, 5, AMMO_MAX_ACTIVE)).toBe(true);
  });

  it("is independent of the cat spawn interval", () => {
    expect(AMMO_SPAWN_INTERVAL).toBe(20);
    expect(AMMO_SPAWN_INTERVAL).not.toBe(15); // cat interval
  });

  it("refills a meaningful amount of ammo per box", () => {
    // 30 rounds per box: 2 boxes cover the initial 50-round loadout.
    expect(AMMO_REFILL_AMOUNT).toBeGreaterThanOrEqual(20);
    expect(AMMO_REFILL_AMOUNT).toBeLessThanOrEqual(50);
  });

  it("uses the exported cap value consistently", () => {
    expect(AMMO_MAX_ACTIVE).toBe(6);
  });
});
