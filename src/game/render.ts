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
/** Texture key of the raycast view canvas. */
const CANVAS_KEY = "raycast-view";

/**
 * Computes the source slice of a billboard texture for one screen column.
 *
 * @param texW texture width in px
 * @param texH texture height in px
 * @param left screen x (px) of the sprite's left edge
 * @param halfW half of the sprite's on-screen width (px)
 * @param colX screen x (px) of the column's left edge
 * @param colW column width (px)
 * @returns source slice to draw, clamped to the texture bounds
 *
 * @example
 * ```ts
 * spriteSlice(256, 100, 40, 96, 1) // => { srcX, srcW }
 * ```
 */
export function spriteSlice(
  texW: number,
  left: number,
  halfW: number,
  colX: number,
  colW: number,
): { srcX: number; srcW: number } {
  const fracW = colW / (2 * halfW);
  let srcW = fracW * texW;
  let srcX = ((colX + colW / 2 - left) / (2 * halfW)) * texW - srcW / 2;
  // Clamp the slice so edges never sample outside the texture.
  if (srcX < 0) {
    srcW += srcX;
    srcX = 0;
  }
  if (srcX > texW) {
    srcX = texW;
    srcW = 0;
  }
  if (srcX + srcW > texW) srcW = texW - srcX;
  srcW = Math.max(0, srcW);
  return { srcX, srcW };
}

/**
 * Draws walls/sky/floor per column and sprites with z-buffer occlusion.
 *
 * Prefers a canvas texture (real image sprites, Wolfenstein-style column
 * slicing); falls back to a Graphics object with procedural rectangles when
 * the canvas path is unavailable or a sprite has no texture.
 *
 * One redraw per frame: for a 320-col render this holds 60 fps; heavier
 * scenes would switch to ImageData.
 */
export class RenderScene {
  private map: WorldMap;
  private scene: Phaser.Scene;
  private w: number;
  private h: number;
  /** Latest raycast distances, shared with sprite clipping. */
  private zBuffer: number[] = [];
  private canvasTex: Phaser.Textures.CanvasTexture | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private g: Phaser.GameObjects.Graphics | null = null;

  /**
   * @param scene Phaser scene that owns the view texture/Graphics object.
   */
  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.map = buildLabMap();
    this.w = scene.cameras.main.width;
    this.h = scene.cameras.main.height;
    if (scene.textures.exists(CANVAS_KEY)) scene.textures.remove(CANVAS_KEY);
    const tex = scene.textures.createCanvas(CANVAS_KEY, this.w, this.h);
    if (tex) {
      this.canvasTex = tex;
      this.ctx = tex.getContext();
      scene.add.image(0, 0, CANVAS_KEY).setOrigin(0, 0).setDepth(0);
    } else {
      this.g = scene.add.graphics();
      this.g.setDepth(0);
    }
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

    const colWidth = w / cols;
    // Sky (top half) and floor (bottom half): abyssal blues.
    this.paint(0x04080f, 1, 0, 0, w, h / 2);
    this.paint(0x0a1422, 1, 0, h / 2, w, h / 2);

    for (const hit of hits) {
      const lineH = Math.min(h * 4, (h / hit.distance) * PROJECTION);
      const y0 = (h - lineH) / 2;
      const shade = Math.max(0.15, 1 - hit.distance / 12);
      // Abyssal rock faces; every ~48th column carries a bioluminescent vein.
      const vein = hit.column % 48 < 2;
      const base = vein ? 0x1f6f8a : hit.side === 1 ? 0x16273d : 0x1f3552;
      const c = Phaser.Display.Color.IntegerToColor(base);
      this.paint(
        Phaser.Display.Color.GetColor(
          Math.round(c.red * shade),
          Math.round(c.green * shade),
          Math.round(c.blue * shade),
        ),
        1,
        hit.column * colWidth,
        y0,
        colWidth + 0.5,
        lineH,
      );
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
      const tex =
        s.tex && this.scene.textures.exists(s.tex)
          ? (this.scene.textures.get(s.tex).getSourceImage() as CanvasImageSource & {
              width: number;
              height: number;
            })
          : null;
      for (let c = startCol; c <= endCol; c++) {
        const wallDist = this.zBuffer[c] ?? Number.POSITIVE_INFINITY;
        if (wallDist < s.dist) continue;
        if (tex && this.ctx) {
          const { srcX, srcW } = spriteSlice(
            tex.width,
            screenX - halfW,
            halfW,
            c * colWidth,
            colWidth,
          );
          if (srcW > 0) {
            this.ctx.globalAlpha = s.alpha;
            this.ctx.drawImage(
              tex,
              srcX,
              0,
              srcW,
              tex.height,
              c * colWidth,
              y0,
              colWidth + 0.5,
              lineH,
            );
            this.ctx.globalAlpha = 1;
          }
        } else {
          // Procedural fallback: tinted column + shading + bioluminescent eyes.
          this.paint(s.color, s.alpha, c * colWidth, y0, colWidth + 0.5, lineH);
          this.paint(0x000000, 0.3, c * colWidth, y0 + lineH * 0.7, colWidth + 0.5, lineH * 0.3);
          this.paint(
            0x67e8f9,
            s.alpha,
            c * colWidth + colWidth * 0.2,
            y0 + lineH * 0.25,
            colWidth * 0.25,
            lineH * 0.12,
          );
        }
      }
    }
    if (this.canvasTex) this.canvasTex.refresh();
  }

  /**
   * Draws weapon feedback overlays: muzzle flash (bottom band) and hit
   * marker (cross at screen center). No-ops when the flag is false.
   *
   * @param muzzleFlash Whether the muzzle flash is active.
   * @param hitMarker Whether the hit marker is active.
   */
  drawFeedback(muzzleFlash: boolean, hitMarker: boolean): void {
    if (muzzleFlash) {
      this.paint(0xffc9d4, 0.5, 0, this.h * 0.82, this.w, this.h * 0.18);
    }
    if (hitMarker) {
      const cx = this.w / 2;
      const cy = this.h / 2;
      const arm = 6;
      this.paint(0xffffff, 0.9, cx - arm, cy - 1, arm * 2, 2);
      this.paint(0xffffff, 0.9, cx - 1, cy - arm, 2, arm * 2);
    }
  }

  /**
   * Paints a solid rect on the active backend (canvas texture or Graphics).
   *
   * @param color 0xRRGGBB color
   * @param alpha 0..1 opacity
   * @param x left edge (px)
   * @param y top edge (px)
   * @param cw width (px)
   * @param ch height (px)
   */
  private paint(color: number, alpha: number, x: number, y: number, cw: number, ch: number): void {
    if (this.ctx) {
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
      this.ctx.fillRect(x, y, cw, ch);
      this.ctx.globalAlpha = 1;
    } else {
      this.g?.fillStyle(color, alpha);
      this.g?.fillRect(x, y, cw, ch);
    }
  }
}

/** A drawable world sprite (enemy, pickup, projectile). */
export interface SpriteDraw {
  /** Angle between the player's look direction and the sprite (radians). */
  angleOffset: number;
  /** Perpendicular distance from the player. */
  dist: number;
  /** Base color (0xRRGGBB) for the procedural fallback. */
  color: number;
  /** Alpha 0..1. */
  alpha: number;
  /** Relative size: lineH = (h / dist) * size. */
  size: number;
  /** Optional texture key; when present (and loaded) renders as billboard. */
  tex?: string;
}
