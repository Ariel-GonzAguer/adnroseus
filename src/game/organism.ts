/**
 * Organism entities and the wave manager. Wraps `Specimen` from Phase 1:
 * every enemy is a specimen whose DNA mutates when damaged, re-deriving its
 * stats. The manager is framework-free: the Phaser scene drives it each frame.
 */
import { canWalkTo, type WorldMap } from "./map";
import { deriveStats, type OrganismStats } from "../logic/stats";
import { createSpecimen, mockUpStrand, type DnaBase, type Specimen } from "../logic/dna";
import { angleOffset, distance, type Vec2 } from "./geometry";
import { stressMutations } from "./climate";

/** AI states of an organism. */
export type OrganismState = "idle" | "chase" | "dead";

/** A live organism in the world. */
export interface Organism {
  /** DNA specimen from Phase 1 (mutates when damaged but alive). */
  specimen: Specimen;
  /** Stats derived from the current DNA. */
  stats: OrganismStats;
  /** Current hit points (starts at stats.life). */
  life: number;
  /** AI state. */
  state: OrganismState;
  /** Cooldown before it can damage the player again (ms). */
  hitCooldown: number;
  /** Mutation counter. */
  mutations: number;
  /** World position in grid units. */
  pos: Vec2;
}

/** AI tuning constants. */
export const CHASE_RANGE = 8;
export const ATTACK_RANGE = 0.8;
export const ATTACK_COOLDOWN_MS = 1000;
export const ORGANISM_RADIUS = 0.3;

/** Score awarded per kill. */
export const KILL_SCORE = 100;

/** Grid units: maximum distance a shot can reach. */
export const SHOT_RANGE = 9;

/**
 * Hit detection is visual: a shot hits only when the crosshair direction
 * falls within the organism's apparent body (its radius subtends
 * atan(ORGANISM_RADIUS / distance)), so what you see is what you can hit.
 * This floor keeps very close shots forgiving (the body fills the screen).
 */
export const SHOT_MIN_CONE_ANGLE = 0.01;

/**
 * Creates an organism from the Phase 1 DNA logic.
 *
 * @param id Specimen number (any positive integer; drives the random DNA).
 * @param dna Initial strand (defaults to a random strand).
 * @returns The organism with derived stats and full life.
 *
 * @example
 * ```ts
 * const org = createOrganism(1)
 * org.stats.life // 60..120 depending on DNA
 * ```
 */
export function createOrganism(id: number, dna?: DnaBase[]): Organism {
  const specimen = createSpecimen(id, dna ?? mockUpStrand());
  const stats = deriveStats(specimen.dna);
  return {
    specimen,
    stats,
    life: stats.life,
    state: "idle",
    hitCooldown: 0,
    mutations: 0,
    pos: { x: 0, y: 0 },
  };
}

/**
 * Applies the climate-driven extra mutations of a wave to a freshly spawned
 * organism (REQ-048): mutates its DNA `count` times, re-derives the stats and
 * restores full life. Base combat behavior is untouched: surviving a shot
 * still mutates exactly once via {@link damageOrganism}.
 *
 * @param organism Freshly spawned organism (mutations 0, full life).
 * @param count Extra mutations for this wave (0 on low waves).
 *
 * @example
 * ```ts
 * const org = createOrganism(1)
 * applyStressMutations(org, stressMutations(9)) // org.mutations === 4
 * ```
 */
export function applyStressMutations(organism: Organism, count: number): void {
  const extra = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  for (let i = 0; i < extra; i++) {
    organism.specimen.mutate();
  }
  organism.mutations += extra;
  organism.stats = deriveStats(organism.specimen.dna);
  organism.life = organism.stats.life;
}

/**
 * Applies damage to an organism: if it survives, its DNA mutates and stats
 * re-derive. Death is reported so the manager can score and respawn.
 *
 * @param organism Target organism.
 * @param amount Incoming damage.
 * @returns `true` when the organism died.
 *
 * @example
 * ```ts
 * const died = damageOrganism(org, 15)
 * if (died) score += 100
 * ```
 */
export function damageOrganism(organism: Organism, amount: number): boolean {
  organism.life -= amount;
  if (organism.life <= 0) {
    organism.state = "dead";
    return true;
  }
  organism.specimen.mutate();
  organism.mutations++;
  organism.stats = deriveStats(organism.specimen.dna);
  return false;
}

/**
 * Grid line of sight (approximate): samples the segment every 0.25 units.
 *
 * @param map World map.
 * @param from Origin point.
 * @param to Target point.
 * @returns True when no sampled cell is a wall.
 *
 * @example
 * ```ts
 * hasLineOfSight(map, { x: 2.5, y: 2.5 }, { x: 6.5, y: 2.5 }) // true
 * hasLineOfSight(map, { x: 2.5, y: 2.5 }, { x: 12.5, y: 2.5 }) // false (x=8 wall)
 * ```
 */
export function hasLineOfSight(map: WorldMap, from: Vec2, to: Vec2): boolean {
  const steps = Math.max(1, Math.ceil(distance(from, to) / 0.25));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = from.x + (to.x - from.x) * t;
    const y = from.y + (to.y - from.y) * t;
    const row = map[Math.floor(y)];
    if (row === undefined || row[Math.floor(x)] !== 0) {
      return false;
    }
  }
  return true;
}

/**
 * Moves an organism toward the player when in chase range with line of
 * sight. Axis-separated wall collision, same as the player.
 *
 * @param organism Target organism.
 * @param playerPos Player position.
 * @param map World map.
 * @param dt Delta time in seconds.
 */
export function updateOrganism(
  organism: Organism,
  playerPos: Vec2,
  map: WorldMap,
  dt: number,
): void {
  if (organism.state === "dead") return;
  organism.hitCooldown = Math.max(0, organism.hitCooldown - dt * 1000);
  const dist = distance(organism.pos, playerPos);
  if (dist > CHASE_RANGE || !hasLineOfSight(map, organism.pos, playerPos)) {
    organism.state = "idle";
    return;
  }
  organism.state = "chase";
  if (dist < ATTACK_RANGE) return;
  const speed = organism.stats.speed / 100;
  const dx = playerPos.x - organism.pos.x;
  const dy = playerPos.y - organism.pos.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = organism.pos.x + (dx / len) * speed * dt;
  const ny = organism.pos.y + (dy / len) * speed * dt;
  organism.pos.x = canWalkTo(map, nx, organism.pos.y, ORGANISM_RADIUS) ? nx : organism.pos.x;
  organism.pos.y = canWalkTo(map, organism.pos.x, ny, ORGANISM_RADIUS) ? ny : organism.pos.y;
}

/**
 * Whether the organism can hurt the player right now: in chase state, inside
 * attack range and with its cooldown expired.
 *
 * @param organism Target organism.
 * @param playerPos Player position.
 * @returns True when an attack lands this frame.
 */
export function canAttackPlayer(organism: Organism, playerPos: Vec2): boolean {
  return (
    organism.state === "chase" &&
    organism.hitCooldown === 0 &&
    distance(organism.pos, playerPos) < ATTACK_RANGE
  );
}

/**
 * Resets the organism's attack cooldown after landing a hit.
 *
 * @param organism Target organism.
 */
export function markAttacked(organism: Organism): void {
  organism.hitCooldown = ATTACK_COOLDOWN_MS;
}

/** Fixed spawn spots (deterministic for Phase 2). */
const SPAWN_SPOTS: Array<[number, number]> = [
  [12.5, 12.5],
  [18.5, 8.5],
  [24.5, 14.5],
  [26.5, 20.5],
  [16.5, 22.5],
];

/**
 * Wave manager: spawns organisms, tracks the wave number and reports deaths.
 * The Phaser scene calls `update` each frame and reacts to `onKill`.
 */
export class OrganismManager {
  private map: WorldMap;
  private organisms: Organism[] = [];
  private waveNumber = 0;

  /**
   * @param map World map for collision and line of sight.
   * @param onKill Callback fired once per kill (score, HUD feedback).
   */
  constructor(map: WorldMap, onKill: (organism: Organism) => void = () => {}) {
    this.map = map;
    this.onKill = onKill;
  }

  /** Kill callback. */
  private onKill: (organism: Organism) => void;

  /** Current wave number (starts at 1 after the first spawn). */
  get wave(): number {
    return this.waveNumber;
  }

  /**
   * Prepares the next `spawnWave()` call to land on the given wave (used to
   * restore a saved run without replaying waves).
   *
   * @param target Wave the next spawn should produce (>= 1).
   *
   * @example
   * ```ts
   * manager.seekWave(3); manager.spawnWave(); // manager.wave === 3, 6 organisms
   * ```
   */
  seekWave(target: number): void {
    this.waveNumber = Math.max(0, target - 1);
  }

  /** Live organisms (read-only view for rendering). */
  get all(): readonly Organism[] {
    return this.organisms;
  }

  /** Number of living organisms in the current wave. */
  get alive(): number {
    return this.organisms.length;
  }

  /**
   * Spawns the next wave: 3 + wave organisms at the fixed spots (wrapping
   * around the list when the wave grows). Climate pressure adds
   * `stressMutations(wave)` extra mutations to every organism (REQ-048).
   *
   * @returns The spawned organisms.
   */
  spawnWave(): readonly Organism[] {
    this.waveNumber++;
    this.organisms = [];
    const count = 3 + this.waveNumber;
    const extra = stressMutations(this.waveNumber);
    const spawned: Organism[] = [];
    for (let i = 0; i < count; i++) {
      const [x, y] = SPAWN_SPOTS[i % SPAWN_SPOTS.length];
      const org = createOrganism(this.waveNumber * 100 + i);
      if (extra > 0) applyStressMutations(org, extra);
      org.pos = { x: x + (i % 2) * 0.2, y: y + (i % 3) * 0.1 };
      this.organisms.push(org);
      spawned.push(org);
    }
    return spawned;
  }

  /**
   * Advances the simulation one frame: AI, movement and death cleanup
   * (firing `onKill` per dead organism).
   *
   * @param playerPos Player position.
   * @param dt Delta time in seconds.
   */
  update(playerPos: Vec2, dt: number): void {
    for (const org of this.organisms) {
      updateOrganism(org, playerPos, this.map, dt);
    }
    const dead = this.organisms.filter((o) => o.state === "dead");
    if (dead.length > 0) {
      this.organisms = this.organisms.filter((o) => o.state !== "dead");
      for (const org of dead) this.onKill(org);
    }
  }

  /**
   * Applies the player's shot to every organism whose apparent body covers
   * the crosshair direction, with line of sight (walls block shots).
   *
   * @param playerPos Player position.
   * @param dir Look direction in radians.
   * @param fov Field of view in radians (unused; kept for signature stability: the hitbox is the organism's apparent body).
   * @param damage Damage per shot.
   * @returns Number of organisms hit (for the hit marker).
   *
   * @example
   * ```ts
   * // Player at (10.5, 10.5) aiming +x: at distance 6 the body subtends
   * // +-2.9°, so a target 15° off is NOT hit, one 1° off is.
   * manager.applyShot({ x: 10.5, y: 10.5 }, 0, Math.PI / 3, 12)
   * ```
   */
  applyShot(playerPos: Vec2, dir: number, fov: number, damage: number): number {
    void fov;
    let hits = 0;
    for (const org of this.organisms) {
      const dist = distance(org.pos, playerPos);
      if (dist > SHOT_RANGE) continue;
      const off = Math.abs(angleOffset(dir, playerPos, org.pos));
      // Visual hitbox: the organism is hit only when the aim direction falls
      // within the angle its body subtends (radius over distance), floored
      // so touching distance stays forgiving. What you see is what you hit.
      const bodyAngle = Math.max(Math.atan2(ORGANISM_RADIUS, dist), SHOT_MIN_CONE_ANGLE);
      if (off > bodyAngle) continue;
      if (!hasLineOfSight(this.map, playerPos, org.pos)) continue;
      hits++;
      damageOrganism(org, damage);
    }
    return hits;
  }
}
