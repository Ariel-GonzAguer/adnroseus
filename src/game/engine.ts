/**
 * Game engine facade: player state, input, shooting and rendering. Pure
 * helpers live in `geometry.ts` / `organism.ts`; the Phaser glue is here.
 */
import Phaser from "phaser";
import { buildLabMap, canWalkTo, type WorldMap } from "./map";
import { angleOffset, distance } from "./geometry";
import { OrganismManager, canAttackPlayer, markAttacked, KILL_SCORE } from "./organism";
import { useGameStore, type GamePhase } from "../stores/gameStore";
import { useSettingsStore } from "../stores/settingsStore";
import { RenderScene, type SpriteDraw } from "./render";
import { damageFeedback } from "./combatFeedback";
import {
  AMMO_MAX_ACTIVE,
  AMMO_REFILL_AMOUNT,
  AMMO_SPAWN_INTERVAL,
  CAT_HEAL_AMOUNT,
  CAT_PICKUP_RADIUS,
  CAT_SPAWN_INTERVAL,
  LOG_PICKUP_RADIUS,
  pickupSpots,
  randomWalkablePoint,
  shouldSpawnAmmo,
  shouldSpawnCat,
} from "./pickup";
import { CLIMATE_LOGS } from "../content/climateLogs";
import { unreadLogs } from "../services/readLogs";
import { rememberCatRescued } from "../services/catCounter";
import { useClimateStore } from "../stores/climateStore";
import { useCatVideoStore } from "../stores/catVideoStore";
import { consumeLookDelta, externalInput } from "./touchInput";

/** Player field of view. */
export const FOV = Math.PI / 3;
/** Player collision radius in grid units. */
export const PLAYER_RADIUS = 0.25;
/** Player movement speed (grid units per second). */
export const MOVE_SPEED = 3.2;
/** Rotation speed with keyboard (rad/s). */
export const TURN_SPEED = 2.6;
/** Weapon cooldown in ms. */
export const SHOOT_COOLDOWN = 250;
/** Damage per shot. */
export const SHOOT_DAMAGE = 12;
/** Muzzle flash duration in ms. */
export const MUZZLE_FLASH_MS = 60;
/** Hit marker duration in ms. */
export const HIT_MARKER_MS = 80;
/** Mouse look sensitivity (radians per pixel of movementX). */
export const MOUSE_SENSITIVITY = 0.0022;

/**
 * Whether the Phaser keyboard plugin should own key events: only while the
 * run is being played and no field-log dialog is open. Disabled otherwise,
 * WASD/Space reach the focused element (e.g. typing the leaderboard name on
 * the game-over screen) instead of being preventDefault-ed by Phaser.
 *
 * @param phase Current game phase.
 * @param readingLog Whether a field-log dialog is open.
 * @returns True when the keyboard should capture game keys.
 *
 * @example
 * ```ts
 * keyboardEnabled("playing", false) // true
 * keyboardEnabled("gameOver", false) // false (typing works)
 * ```
 */
export function keyboardEnabled(phase: GamePhase, readingLog: boolean): boolean {
  return phase === "playing" && !readingLog;
}

/**
 * Whether the weapon fires this frame: intent + expired cooldown + ammo.
 *
 * @param shootCooldown Remaining cooldown in ms (0 = ready).
 * @param wantsShoot Whether the fire key is held.
 * @param ammo Current ammo count.
 * @returns True when a shot should be attempted.
 *
 * @example
 * ```ts
 * shouldFire(0, true, 10) // true
 * shouldFire(120, true, 10) // false: still cooling down
 * shouldFire(0, true, 0) // false: no ammo
 * ```
 */
export function shouldFire(shootCooldown: number, wantsShoot: boolean, ammo: number): boolean {
  return wantsShoot && shootCooldown === 0 && ammo > 0;
}

/**
 * Wave the scene should land on when it boots: the restored run's wave when
 * continuing a saved run, 1 for a fresh run. Keeps `create()` logic pure and
 * testable without booting Phaser.
 *
 * @param state Snapshot of the game store.
 * @returns Target wave number (>= 1).
 *
 * @example
 * ```ts
 * initialWave({ phase: "playing", wave: 3 }) // 3 (Continuar)
 * initialWave({ phase: "menu", wave: 1 }) // 1 (fresh run)
 * ```
 */
export function initialWave(state: { phase: GamePhase; wave: number }): number {
  return state.phase === "playing" && state.wave > 1 ? state.wave : 1;
}

/**
 * Next player direction from keyboard turn and mouse look, scaled by the
 * user's sensitivity setting (0.5..2).
 *
 * @param dir Current direction in radians.
 * @param turnLeft Whether the turn-left key is held.
 * @param turnRight Whether the turn-right key is held.
 * @param mouseDx Accumulated pointer movementX since last frame (0 = none).
 * @param sens Sensitivity multiplier from settings.
 * @param dt Frame delta in seconds.
 * @returns New direction in radians.
 *
 * @example
 * ```ts
 * nextDir(0, false, true, 0, 1, 0.1) // 0.26: right turn at base speed
 * nextDir(0, false, true, 0, 2, 0.1) // 0.52: doubled by sensitivity
 * ```
 */
export function nextDir(
  dir: number,
  turnLeft: boolean,
  turnRight: boolean,
  mouseDx: number,
  sens: number,
  dt: number,
): number {
  let d = dir;
  if (turnLeft) d -= TURN_SPEED * sens * dt;
  if (turnRight) d += TURN_SPEED * sens * dt;
  if (mouseDx !== 0) d += mouseDx * MOUSE_SENSITIVITY * sens;
  return d;
}

/**
 * Weapon feedback timers for a shot, honoring the reduce-motion setting.
 *
 * @param reduceMotion Whether the user disabled motion feedback.
 * @param hits Organisms hit by the shot (0 = miss).
 * @returns Timers in ms; 0 disables the effect. Muzzle always fires on shot,
 *   hit marker only when something was hit.
 *
 * @example
 * ```ts
 * shotFeedback(false, 1) // { muzzle: 60, hit: 80 }
 * shotFeedback(true, 1)  // { muzzle: 0, hit: 0 }: motion reduced
 * ```
 */
export function shotFeedback(reduceMotion: boolean, hits: number): { muzzle: number; hit: number } {
  if (reduceMotion) return { muzzle: 0, hit: 0 };
  return { muzzle: MUZZLE_FLASH_MS, hit: hits > 0 ? HIT_MARKER_MS : 0 };
}

/** Player state kept out of the store: high-frequency render data. */
export interface PlayerState {
  pos: { x: number; y: number };
  dir: number;
}

/**
 * Sprite assets loaded as billboard textures. Files live in `public/sprites/`.
 * Only list files that actually exist: Phaser logs load errors for 404s and
 * the spec forbids console errors. Empty until the generated PNGs land.
 */
export const SPRITE_MANIFEST: Array<{ key: string; file: string }> = [
  { key: "sanguis-drifter", file: "sanguis-drifter.png" },
  { key: "sanguis-spiker", file: "sanguis-spiker.png" },
  { key: "red-cat", file: "red-cat.png" },
  { key: "wall-reef", file: "wall-reef.png" },
  { key: "floor-sand", file: "floor-sand.png" },
  { key: "ceiling-water", file: "ceiling-water.png" },
  { key: "marine-snow", file: "marine-snow.png" },
  { key: "kelp", file: "kelp.png" },
  { key: "anemone", file: "anemone.png" },
  { key: "field-log", file: "field-log.png" },
  { key: "cat-log", file: "cat-log.png" },
  { key: "ammo-box", file: "ammo-box.png" },
];

/**
 * The Phaser scene that ties input, engine logic and rendering together.
 */
export class GameScene extends Phaser.Scene {
  private map: WorldMap = buildLabMap();
  private worldRenderer!: RenderScene;
  private manager!: OrganismManager;
  private player: PlayerState = { pos: { x: 2.5, y: 2.5 }, dir: 0 };
  private shootCooldown = 0;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private muzzleFlashTime = 0;
  private hitMarkerTime = 0;
  /** Engine time (ms) of the last damage taken, for the red flash. */
  private playerDamageAt = 0;
  /** Current engine time (ms), kept in sync with Phaser's clock. */
  private now = 0;
  /** Red-cat pickup: inactive = { x: -1, y: -1 }. */
  private cat: { pos: { x: number; y: number }; active: boolean } = {
    pos: { x: -1, y: -1 },
    active: false,
  };
  /** Engine time (ms) of the last cat spawn attempt. */
  private lastCatSpawnAt = 0;
  /** Climate field logs still to collect this run: id + world position. */
  private climateLogs: Array<{ id: string; pos: { x: number; y: number } }> = [];
  /**
   * Hidden cat-video pickup: one per run, only until discovered in this
   * browser (after that it stops spawning, like read field logs).
   */
  private catVideo: { pos: { x: number; y: number }; active: boolean } = {
    pos: { x: -1, y: -1 },
    active: false,
  };
  /** Ammo boxes currently on the map (capped, one spawns every 20 s). */
  private ammoBoxes: Array<{ pos: { x: number; y: number } }> = [];
  /** Engine time (ms) of the last ammo spawn attempt. */
  private lastAmmoSpawnAt = 0;
  /** Store subscription that toggles the Phaser keyboard (see create). */
  private unsubscribeKeyboard: (() => void) | null = null;

  constructor() {
    super("game");
  }

  /**
   * Loads billboard sprite textures when present in the manifest. Missing
   * files fall back to the procedural organism renderer at draw time.
   */
  preload(): void {
    for (const file of SPRITE_MANIFEST) {
      this.load.image(file.key, `sprites/${file.file}`);
    }
  }

  /** Phaser lifecycle: set up input, renderer and the first wave. */
  create(): void {
    this.worldRenderer = new RenderScene(this);
    this.manager = new OrganismManager(this.map, () => {
      const store = useGameStore.getState();
      store.addScore(KILL_SCORE);
      if (this.manager.alive === 0) {
        this.manager.spawnWave();
        store.setWave(this.manager.wave);
      }
    });
    this.keys = this.input.keyboard!.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,SPACE") as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    // Restoring a saved run ("Continuar"): spawn directly on the saved wave
    // so the HUD and enemy count match what the player left behind.
    const target = initialWave(useGameStore.getState());
    if (target > 1) this.manager.seekWave(target);
    this.manager.spawnWave();
    const store = useGameStore.getState();
    if (store.phase !== "playing") store.start();
    store.setWave(this.manager.wave);
    this.spawnClimateLogs();
    this.spawnCatVideo();
    this.ammoBoxes = [];
    // Phaser owns WASD/Space only while really playing (see keyboardEnabled):
    // typing in the game-over input or reading a field log gets the keys back.
    const keyboard = this.input.keyboard;
    if (keyboard) {
      keyboard.enabled = keyboardEnabled(store.phase, store.readingLog);
      this.unsubscribeKeyboard = useGameStore.subscribe((state) => {
        const enabled = keyboardEnabled(state.phase, state.readingLog);
        if (keyboard.enabled === enabled) return;
        keyboard.enabled = enabled;
        if (enabled) keyboard.resetKeys(); // keys released while disabled are stale
      });
      this.events.once(Phaser.Scenes.Events.DESTROY, () => {
        this.unsubscribeKeyboard?.();
        this.unsubscribeKeyboard = null;
      });
    }
  }

  /** Phaser lifecycle: per-frame update. */
  update(time: number, delta: number): void {
    this.now = time;
    const store = useGameStore.getState();
    // Reading a field log freezes gameplay: the world renders but does not
    // advance (enemies, spawns and damage included).
    if (store.phase !== "playing" || store.readingLog) {
      this.draw();
      return;
    }
    const dt = delta / 1000;
    this.handleInput(dt);
    this.manager.update(this.player.pos, dt);
    this.updateContactDamage();
    this.handleShooting(delta);
    this.updateCat();
    this.updateClimateLogs();
    this.updateCatVideo();
    this.updateAmmoBoxes(delta);
    this.pushMutations();
    this.draw();
  }

  /**
   * Places the unread climate field logs on distinct walkable cells (once
   * per run; read logs never respawn). Pure placement logic lives in
   * `pickupSpots`; this only wires engine state to the stores.
   */
  private spawnClimateLogs(): void {
    this.climateLogs = [];
    const unread = unreadLogs(CLIMATE_LOGS, useClimateStore.getState().readIds);
    if (unread.length === 0) return; // everything read (or module empty): play on
    const spots = pickupSpots(unread.length, this.map, Math.random);
    this.climateLogs = unread
      .map((log, i) => ({ id: log.id, pos: spots[i] ?? { x: -1, y: -1 } }))
      .filter((entry) => entry.pos.x >= 0 && entry.pos.y >= 0);
  }

  /**
   * Collects a field log on contact: marks it as read, opens its dialog and
   * freezes the game until the player closes it. No points, no healing.
   */
  private updateClimateLogs(): void {
    for (let i = this.climateLogs.length - 1; i >= 0; i--) {
      const log = this.climateLogs[i];
      if (distance(log.pos, this.player.pos) > LOG_PICKUP_RADIUS) continue;
      this.climateLogs.splice(i, 1);
      useClimateStore.getState().openLog(log.id);
      useGameStore.getState().setReadingLog(true);
    }
  }

  /**
   * Places the hidden cat-video pickup on a walkable cell (once per run,
   * only while it has never been discovered in this browser).
   */
  private spawnCatVideo(): void {
    this.catVideo = { pos: { x: -1, y: -1 }, active: false };
    if (useCatVideoStore.getState().discovered) return;
    const spots = pickupSpots(1, this.map, Math.random);
    const spot = spots[0];
    if (!spot) return; // nothing walkable (defensive): skip this run
    this.catVideo = { pos: spot, active: true };
  }

  /**
   * Collects the cat-video pickup on contact: marks the secret discovered
   * (once per browser, counts as a rescued cat) and opens the "unexpected
   * video" notice, freezing the game. It does not heal: healing belongs to
   * the ginger cat pickup, this data pad only unlocks the recording.
   */
  private updateCatVideo(): void {
    if (!this.catVideo.active) return;
    if (distance(this.catVideo.pos, this.player.pos) > LOG_PICKUP_RADIUS) return;
    this.catVideo = { pos: { x: -1, y: -1 }, active: false };
    useCatVideoStore.getState().discover();
    useGameStore.getState().setReadingLog(true);
  }

  /**
   * Ammo-box pickup: one spawns at a random walkable tile every 20 seconds
   * while there is room under the cap (6 at once); collecting one refills
   * the player's ammo.
   */
  private updateAmmoBoxes(delta: number): void {
    void delta;
    if (
      shouldSpawnAmmo(
        this.now,
        this.lastAmmoSpawnAt,
        AMMO_SPAWN_INTERVAL * 1000,
        this.ammoBoxes.length,
        AMMO_MAX_ACTIVE,
      )
    ) {
      const p = randomWalkablePoint(
        (c, r) => this.map[r]?.[c] === 0,
        this.map.length,
        this.map[0]?.length ?? 0,
      );
      if (p.x >= 0) this.ammoBoxes.push({ pos: p });
      this.lastAmmoSpawnAt = this.now;
    }
    for (let i = this.ammoBoxes.length - 1; i >= 0; i--) {
      const box = this.ammoBoxes[i];
      if (distance(box.pos, this.player.pos) > LOG_PICKUP_RADIUS) continue;
      this.ammoBoxes.splice(i, 1);
      useGameStore.getState().addAmmo(AMMO_REFILL_AMOUNT);
    }
  }

  /**
   * Red-cat health pickup: spawns one at a random walkable tile after the
   * spawn interval (when none is active) and heals the player on contact.
   */
  private updateCat(): void {
    const store = useGameStore.getState();
    if (!this.cat.active) {
      if (this.lastCatSpawnAt === 0) this.lastCatSpawnAt = this.now;
      if (shouldSpawnCat(this.now, this.lastCatSpawnAt, CAT_SPAWN_INTERVAL * 1000)) {
        const p = randomWalkablePoint(
          (c, r) => this.map[r]?.[c] === 0,
          this.map.length,
          this.map[0]?.length ?? 0,
        );
        if (p.x >= 0) {
          this.cat = { pos: p, active: true };
        }
        this.lastCatSpawnAt = this.now;
      }
      return;
    }
    const d = distance(this.cat.pos, this.player.pos);
    if (d <= CAT_PICKUP_RADIUS) {
      store.heal(CAT_HEAL_AMOUNT);
      rememberCatRescued();
      this.cat = { pos: { x: -1, y: -1 }, active: false };
      this.lastCatSpawnAt = this.now;
    }
  }

  /**
   * Reports the highest mutation count among living organisms to the store
   * (only writes when the value changes, so the HUD does not re-render per
   * frame).
   */
  private pushMutations(): void {
    const max = this.manager.all.reduce(
      (acc, o) => (o.state !== "dead" ? Math.max(acc, o.mutations) : acc),
      0,
    );
    useGameStore.getState().setMutations(max);
  }

  /** Keyboard + touch movement/look, scaled by the user's sensitivity. */
  private handleInput(dt: number): void {
    const k = this.keys;
    const sens = useSettingsStore.getState().sensitivity;
    let forward = 0;
    let strafe = 0;
    if (k.W.isDown || k.UP.isDown) forward += 1;
    if (k.S.isDown || k.DOWN.isDown) forward -= 1;
    if (k.A.isDown) strafe -= 1;
    if (k.D.isDown) strafe += 1;
    // Touch joystick: screen y down = backwards.
    forward -= externalInput.move.y;
    strafe += externalInput.move.x;

    // Mouse look: Phaser accumulates pointer deltas while pointer is locked.
    const mx = this.input.activePointer.movementX ?? 0;
    if (mx !== 0) this.input.activePointer.movementX = 0; // consume: no repeats

    // Touch look: drag on the right half, already in mouse-pixel units.
    const lookDx = mx + consumeLookDelta();

    this.player.dir = nextDir(this.player.dir, k.LEFT.isDown, k.RIGHT.isDown, lookDx, sens, dt);
    // Clamp the combined vector to length 1 (no diagonal speed-up).
    const len = Math.hypot(forward, strafe);
    if (len > 0) {
      const norm = len > 1 ? 1 / len : 1;
      const f = forward * norm;
      const s = strafe * norm;
      const vx = (Math.cos(this.player.dir) * f - Math.sin(this.player.dir) * s) * MOVE_SPEED * dt;
      const vy = (Math.sin(this.player.dir) * f + Math.cos(this.player.dir) * s) * MOVE_SPEED * dt;
      this.tryMove(vx, vy);
    }
  }
  /** Moves the player with wall collisions (axis-separated). */
  private tryMove(vx: number, vy: number): void {
    const { x, y } = this.player.pos;
    const nx = x + vx;
    const ny = y + vy;
    if (canWalkTo(this.map, nx, y, PLAYER_RADIUS)) {
      this.player.pos.x = nx;
    }
    if (canWalkTo(this.map, x, ny, PLAYER_RADIUS)) {
      this.player.pos.y = ny;
    }
  }

  /** Applies contact damage from organisms in attack range. */
  private updateContactDamage(): void {
    const store = useGameStore.getState();
    for (const org of this.manager.all) {
      if (canAttackPlayer(org, this.player.pos)) {
        const before = store.life;
        store.takeDamage(org.stats.damage);
        if (useGameStore.getState().life < before) this.playerDamageAt = this.now;
        markAttacked(org);
      }
    }
  }

  /** Shooting: cooldown + ammo (keyboard Space or touch button) via the manager. */
  private handleShooting(dtMs: number): void {
    this.shootCooldown = Math.max(0, this.shootCooldown - dtMs);
    const wantsShoot = this.keys.SPACE.isDown || externalInput.fire;
    if (!shouldFire(this.shootCooldown, wantsShoot, useGameStore.getState().ammo)) {
      return;
    }
    if (!useGameStore.getState().spendAmmo()) return; // safety gate (never negative)
    this.shootCooldown = SHOOT_COOLDOWN;
    const hits = this.manager.applyShot(this.player.pos, this.player.dir, FOV, SHOOT_DAMAGE);
    const fb = shotFeedback(useSettingsStore.getState().reduceMotion, hits);
    if (fb.muzzle > 0) this.muzzleFlashTime = fb.muzzle;
    if (fb.hit > 0) this.hitMarkerTime = fb.hit;
  }

  /** Draws the world: walls + organism sprites + weapon feedback. */
  private draw(): void {
    // Billboard textures when loaded (nano banana sprites); procedural
    // fallback otherwise. Keys alternate so waves mix two organism looks.
    const spriteKeys = ["sanguis-drifter", "sanguis-spiker"].filter((k) => this.textures.exists(k));
    const sprites: SpriteDraw[] = this.manager.all
      .filter((o) => o.state !== "dead")
      .map((o, i) => {
        const dist = distance(o.pos, this.player.pos);
        return {
          angleOffset: angleOffset(this.player.dir, this.player.pos, o.pos),
          dist,
          // Rose translucent organism (sanguis accent from PRODUCT.md).
          color: 0xff7590,
          alpha: Math.min(1, 1.2 - dist / 12),
          size: 0.9,
          lifeFrac: Math.max(0, o.life / o.stats.life),
          ...(spriteKeys.length > 0 ? { tex: spriteKeys[i % spriteKeys.length] } : {}),
        };
      });
    if (this.cat.active) {
      const dist = distance(this.cat.pos, this.player.pos);
      sprites.push({
        angleOffset: angleOffset(this.player.dir, this.player.pos, this.cat.pos),
        dist,
        // Ginger cat fallback color.
        color: 0xe8862f,
        alpha: Math.min(1, 1.2 - dist / 12),
        size: 0.5,
        ...(this.textures.exists("red-cat") ? { tex: "red-cat" } : {}),
      });
    }
    // Climate field logs: bioluminescent data pads floating on the floor.
    for (const log of this.climateLogs) {
      const dist = distance(log.pos, this.player.pos);
      sprites.push({
        angleOffset: angleOffset(this.player.dir, this.player.pos, log.pos),
        dist,
        color: 0x67e8f9,
        alpha: Math.min(1, 1.2 - dist / 12),
        size: 0.42,
        anchor: "floor",
        ...(this.textures.exists("field-log") ? { tex: "field-log" } : {}),
      });
    }
    // Hidden cat-video pickup: a field-log data pad in ginger orange, so it
    // reads like the logs but "belongs to the cat".
    if (this.catVideo.active) {
      const dist = distance(this.catVideo.pos, this.player.pos);
      sprites.push({
        angleOffset: angleOffset(this.player.dir, this.player.pos, this.catVideo.pos),
        dist,
        color: 0xe8862f,
        alpha: Math.min(1, 1.2 - dist / 12),
        size: 0.42,
        anchor: "floor",
        ...(this.textures.exists("cat-log") ? { tex: "cat-log" } : {}),
      });
    }
    // Ammo boxes: cyan crates on the floor, slightly larger than the logs so
    // they read as pickups with content.
    for (const box of this.ammoBoxes) {
      const dist = distance(box.pos, this.player.pos);
      sprites.push({
        angleOffset: angleOffset(this.player.dir, this.player.pos, box.pos),
        dist,
        color: 0x67e8f9,
        alpha: Math.min(1, 1.2 - dist / 12),
        size: 0.46,
        anchor: "floor",
        ...(this.textures.exists("ammo-box") ? { tex: "ammo-box" } : {}),
      });
    }
    this.worldRenderer.drawWorld(this.player, sprites, {
      textured: !useSettingsStore.getState().highContrast,
      time: this.now,
      reduceMotion: useSettingsStore.getState().reduceMotion,
    });
    this.worldRenderer.drawRadar(
      this.player,
      this.manager.all.map((o) => ({ pos: o.pos, state: o.state })),
    );
    const flash = damageFeedback(
      this.now,
      this.playerDamageAt,
      useSettingsStore.getState().reduceMotion,
    );
    this.worldRenderer.drawDamageFlash(flash.alpha);
    this.worldRenderer.drawFeedback(this.muzzleFlashTime > 0, this.hitMarkerTime > 0);
    this.worldRenderer.commit();
    this.muzzleFlashTime = Math.max(0, this.muzzleFlashTime - 16);
    this.hitMarkerTime = Math.max(0, this.hitMarkerTime - 16);
  }
}
