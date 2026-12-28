/**
 * Phaser scene that renders the 2.5D world (walls, floor, ceiling, sprites)
 * using the pure raycaster. Owns all Phaser objects; gameplay systems live in
 * `engine.ts` and call `drawWorld`.
 */
import Phaser from "phaser";
import { castRays } from "./raycaster";
import { buildLabMap, type WorldMap } from "./map";
import { FOV, type PlayerState } from "./engine";
import { spriteHeight, spriteScreenX } from "./geometry";

/** Screen resolution of the raycast render (columns of wall slices). */
export const RENDER_WIDTH = 320;
/** Projection factor: wall height = (screenH / dist) * PROJECTION. */
const PROJECTION = 1.2;

/**
 * Draws walls/sky/floor per column and sprites with z-buffer occlusion.
 *
 * One Graphics re-issued per frame: for a 320-col render this holds 60 fps;
 * heavier scenes would switch to ImageData.
 */
export class RenderScene {
  private map: WorldMap;
  private g: Phaser.GameObjects.Graphics;
  private w: number;
  private h: number;
  /** Latest raycast distances, shared with sprite clipping. */
  private zBuffer: number[] = [];

  /**
   * @param scene Phaser scene that owns the Graphics object.
   */
  constructor(scene: Phaser.Scene) {
    this.map = buildLabMap();
    this.w = scene.cameras.main.width;
    this.h = scene.cameras.main.height;
    this.g = scene.add.graphics();
    this.g.setDepth(0);
  }

  /**
   * Draws the 3D view for the current player state and sprites.
   *
   * @param player Current player position/angle.
   * @param sprites Sprites to project (angle offset, distance, color, size).
   */
  drawWorld(player: PlayerState, sprites: SpriteDraw[]): void {
    const w = this.w;
    const h = this.h;
    const cols = Math.min(RENDER_WIDTH, Math.floor(w));
    const hits = castRays(this.map, player.pos, player.dir, FOV, cols);
    this.zBuffer = hits.map((r) => r.distance);

    const g = this.g;
    g.clear();
    // Sky (top half) and floor (bottom half).
    g.fillStyle(0x0b0f14, 1);
    g.fillRect(0, 0, w, h / 2);
    g.fillStyle(0x11161c, 1);
    g.fillRect(0, h / 2, w, h / 2);

    const colWidth = w / cols;
    for (const hit of hits) {
      const lineH = Math.min(h * 4, (h / hit.distance) * PROJECTION);
      const y0 = (h - lineH) / 2;
      const shade = Math.max(0.15, 1 - hit.distance / 12);
      const base = hit.side === 1 ? 0x4a5a6a : 0x5d7186;
      const color = Phaser.Display.Color.IntegerToColor(base);
      g.fillStyle(
        Phaser.Display.Color.GetColor(
          Math.round(color.red * shade),
          Math.round(color.green * shade),
          Math.round(color.blue * shade),
        ),
        1,
      );
      g.fillRect(hit.column * colWidth, y0, colWidth + 0.5, lineH);
    }

    // Sprites: far to near with z-buffer occlusion.
    const sorted = [...sprites].sort((a, b) => b.dist - a.dist);
    const colOf = (screenX: number) => Math.floor(screenX / colWidth);
    for (const s of sorted) {
      const screenX = spriteScreenX(s.angleOffset, FOV, w);
      const lineH = spriteHeight(s.dist, h, s.size);
      const y0 = (h - lineH) / 2;
      const halfW = Math.max(1, lineH * 0.35);
      const startCol = Math.max(0, colOf(screenX - halfW));
      const endCol = Math.min(cols - 1, colOf(screenX + halfW));
      for (let c = startCol; c <= endCol; c++) {
        const wallDist = this.zBuffer[c] ?? Number.POSITIVE_INFINITY;
        if (wallDist < s.dist) continue;
        g.fillStyle(s.color, s.alpha);
        g.fillRect(c * colWidth, y0, colWidth + 0.5, lineH);
        // Body shading + eyes for an organism look.
        g.fillStyle(0x000000, 0.3);
        g.fillRect(c * colWidth, y0 + lineH * 0.7, colWidth + 0.5, lineH * 0.3);
        g.fillStyle(0xffdd55, s.alpha);
        g.fillRect(c * colWidth + colWidth * 0.2, y0 + lineH * 0.25, colWidth * 0.25, lineH * 0.12);
      }
    }
  }

  /**
   * Draws weapon feedback overlays: muzzle flash (bottom band) and hit
   * marker (cross at screen center). No-ops when the flag is false.
   *
   * @param muzzleFlash Whether the muzzle flash is active.
   * @param hitMarker Whether the hit marker is active.
   */
  drawFeedback(muzzleFlash: boolean, hitMarker: boolean): void {
    const g = this.g;
    if (muzzleFlash) {
      g.fillStyle(0xfff3c4, 0.5);
      g.fillRect(0, this.h * 0.82, this.w, this.h * 0.18);
    }
    if (hitMarker) {
      const cx = this.w / 2;
      const cy = this.h / 2;
      const arm = 6;
      g.fillStyle(0xffffff, 0.9);
      g.fillRect(cx - arm, cy - 1, arm * 2, 2);
      g.fillRect(cx - 1, cy - arm, 2, arm * 2);
    }
  }
}

/** A drawable world sprite (enemy, pickup, projectile). */
export interface SpriteDraw {
  /** Angle between the player's look direction and the sprite (radians). */
  angleOffset: number;
  /** Perpendicular distance from the player. */
  dist: number;
  /** Base color (0xRRGGBB). */
  color: number;
  /** Alpha 0..1. */
  alpha: number;
  /** Relative size: lineH = (h / dist) * size. */
  size: number;
}
