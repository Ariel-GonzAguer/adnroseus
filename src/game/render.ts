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
import { CHASE_RANGE } from "./organism";
import { damageColor, lifeBarGeom, radarPoint } from "./combatFeedback";

/** Screen resolution of the raycast render (columns of wall slices). */
export const RENDER_WIDTH = 320;
/** Projection factor: wall height = (screenH / dist) * PROJECTION. */
export const PROJECTION = 1.2;
/** Texture key of the raycast view canvas. */
const CANVAS_KEY = "raycast-view";
/** Texture key of the reef wall tile. */
export const WALL_TEX_KEY = "wall-reef";
/** Max vertical repeats of the wall tile on extremely close walls. */
export const MAX_WALL_REPEATS = 3;
/** Radar radius on screen (px). */
const RADAR_RADIUS = 55;
/** Radar range in grid units (the organisms' chase range). */
const RADAR_RANGE = CHASE_RANGE;
/** Quantized damage-tint stages per texture (0 = untouched, 10 = near death). */
const TINT_STAGES = 10;

/**
 * Maps a wall hit coordinate (0..1) to a texture source x (texel column).
 *
 * @param wallX Horizontal hit coordinate inside the wall face, 0..1.
 * @param texW Texture width in px.
 * @returns Clamped integer texel column to sample.
 *
 * @example
 * ```ts
 * wallTexX(0.5, 256) // => 128
 * wallTexX(1.7, 256) // => 255 (clamped)
 * ```
 */
export function wallTexX(wallX: number, texW: number): number {
  const f = Math.min(Math.max(wallX, 0), 1 - 1e-6);
  return Math.min(texW - 1, Math.floor(f * texW));
}

/**
 * Number of vertical tile repeats for a wall of projected height `lineH`
 * (capped so very close walls stretch instead of exploding draw calls).
 *
 * @param lineH Projected wall height in px.
 * @param texH Texture height in px.
 * @param max Maximum allowed repeats.
 * @returns Number of vertical segments to draw (>= 1).
 *
 * @example
 * ```ts
 * wallSegments(300, 256) // => 2
 * wallSegments(100, 256) // => 1
 * ```
 */
export function wallSegments(lineH: number, texH: number, max = MAX_WALL_REPEATS): number {
  if (lineH <= texH) return 1;
  return Math.min(max, Math.ceil(lineH / texH));
}

/**
 * Translucent black overlay alpha for a wall column: distance shading plus
 * extra darkening for y-side faces (same visual weight as the flat mode).
 *
 * @param dist Perpendicular distance to the wall.
 * @param side Hit side (0 = x-side, 1 = y-side).
 * @returns Overlay alpha 0..0.85.
 *
 * @example
 * ```ts
 * wallShade(2, 0) // ~0.83
 * wallShade(2, 1) // ~1 capped to 0.85
 * ```
 */
export function wallShade(dist: number, side: 0 | 1): number {
  const shade = Math.max(0.15, 1 - dist / 12);
  return Math.min(0.85, 1 - shade + (side === 1 ? 0.18 : 0));
}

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
  /** Damage-tinted texture variants: cache key `${texKey}#${stage}`. */
  private tintCache = new Map<string, CanvasImageSource & { width: number; height: number }>();
  /** Pre-darkened wall tile variants keyed by quantized shade alpha. */
  private shadeCache = new Map<number, CanvasImageSource & { width: number; height: number }>();
  /** Quantized shade steps for the pre-darkened wall tile cache. */
  private static readonly WALL_SHADE_STEPS = 16;
  /** Factory for offscreen canvases (injectable for tests). */
  private createOffscreen: (w: number, h: number) => CanvasRenderingContext2D | null;

  /**
   * @param scene Phaser scene that owns the view texture/Graphics object.
   * @param createOffscreen Offscreen 2D-context factory; defaults to a DOM
   *   canvas. Tests inject an napi-canvas context.
   */
  constructor(
    scene: Phaser.Scene,
    createOffscreen: (w: number, h: number) => CanvasRenderingContext2D | null = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c.getContext("2d");
    },
  ) {
    this.scene = scene;
    this.createOffscreen = createOffscreen;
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
   * Returns the raw source image of a texture with width/height, or null.
   *
   * @param texKey Texture key to look up.
   * @returns Image source with dimensions, or null when unavailable.
   */
  private sourceImage(
    texKey: string,
  ): (CanvasImageSource & { width: number; height: number }) | null {
    if (!this.scene.textures.exists(texKey)) return null;
    const img = this.scene.textures.get(texKey).getSourceImage();
    if (typeof (img as { width?: unknown }).width !== "number") return null;
    return img as CanvasImageSource & { width: number; height: number };
  }

  /**
   * Returns the damage-tinted variant of a texture, generating it once per
   * (texture, stage) pair. The tint uses `source-atop`, so transparent
   * pixels stay transparent and the organism appears to "bleed" as it
   * takes hits.
   *
   * @param texKey Base texture key.
   * @param lifeFrac Remaining life 0..1.
   * @returns The (possibly tinted) image source, or null when unavailable.
   */
  private tintedTex(
    texKey: string,
    lifeFrac: number,
  ): (CanvasImageSource & { width: number; height: number }) | null {
    if (!this.scene.textures.exists(texKey)) return null;
    const stage = lifeFrac >= 1 ? 0 : Math.max(1, Math.ceil((1 - lifeFrac) * TINT_STAGES));
    if (stage === 0) {
      return this.sourceImage(texKey);
    }
    const cacheKey = `${texKey}#${stage}`;
    const cached = this.tintCache.get(cacheKey);
    if (cached) return cached as CanvasImageSource & { width: number; height: number };
    const base = this.sourceImage(texKey);
    if (!base || !base.width || !base.height) return base;
    const ctx = this.createOffscreen(base.width, base.height);
    if (!ctx) return base;
    ctx.drawImage(base, 0, 0);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = `#${damageColor(lifeFrac).toString(16).padStart(6, "0")}`;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.globalAlpha = 1;
    this.tintCache.set(
      cacheKey,
      ctx.canvas as CanvasImageSource & { width: number; height: number },
    );
    return ctx.canvas as CanvasImageSource & { width: number; height: number };
  }

  /**
   * Returns the pre-darkened wall tile for a distance/side pair, generating
   * one cached variant per quantized shade step. Baking the shade into the
   * texture removes the per-column overlay fillRect from the hot path.
   *
   * @param tex Base reef tile.
   * @param dist Perpendicular distance to the wall.
   * @param side Hit side (0 = x-side, 1 = y-side).
   * @returns The (possibly cached) darkened tile, or the base tile.
   */
  private shadedWallTex(
    tex: CanvasImageSource & { width: number; height: number },
    dist: number,
    side: 0 | 1,
  ): CanvasImageSource & { width: number; height: number } {
    const steps = RenderScene.WALL_SHADE_STEPS;
    const dark = Math.round(wallShade(dist, side) * steps) / steps;
    if (dark <= 0.01) return tex;
    const cached = this.shadeCache.get(dark);
    if (cached) return cached;
    const ctx = this.createOffscreen(tex.width, tex.height);
    if (!ctx) return tex;
    ctx.drawImage(tex, 0, 0);
    ctx.fillStyle = "#000000";
    ctx.globalAlpha = dark;
    ctx.fillRect(0, 0, tex.width, tex.height);
    ctx.globalAlpha = 1;
    const canvas = ctx.canvas as CanvasImageSource & { width: number; height: number };
    this.shadeCache.set(dark, canvas);
    return canvas;
  }

  /**
   * Draws the 3D view for the current player state and sprites.
   *
   * @param player Current player position/angle.
   * @param sprites Sprites to project (angle offset, distance, color, size).
   * @param opts `textured: false` forces flat walls (high-contrast mode);
   *   defaults to textured when the reef tile is available.
   */
  drawWorld(player: PlayerState, sprites: SpriteDraw[], opts?: { textured?: boolean }): void {
    const w = this.w;
    const h = this.h;
    const cols = Math.min(RENDER_WIDTH, Math.floor(w));
    const hits = castRays(this.map, player.pos, player.dir, FOV, cols);
    this.zBuffer = hits.map((r) => r.distance);

    const colWidth = w / cols;
    // Sky (top half) and floor (bottom half): abyssal blues.
    this.paint(0x04080f, 1, 0, 0, w, h / 2);
    this.paint(0x0a1422, 1, 0, h / 2, w, h / 2);

    // Reef wall texture when available and allowed (flat under high-contrast
    // or when the tile is missing).
    const wallTex = opts?.textured === false ? null : this.sourceImage(WALL_TEX_KEY);
    for (const hit of hits) {
      const lineH = Math.min(h * 4, (h / hit.distance) * PROJECTION);
      const y0 = (h - lineH) / 2;
      const shade = Math.max(0.15, 1 - hit.distance / 12);
      if (wallTex && this.ctx) {
        // Wolfenstein-style column sampling: one texel column stretched to
        // the projected wall height, repeated (capped) on very close walls.
        // Nearest-neighbor keeps the pixel-art look and is cheaper to scale.
        this.ctx.imageSmoothingEnabled = false;
        const srcX = wallTexX(hit.wallX, wallTex.width);
        const segs = wallSegments(lineH, wallTex.height);
        const segH = lineH / segs;
        const shaded = this.shadedWallTex(wallTex, hit.distance, hit.side);
        for (let i = 0; i < segs; i++) {
          this.ctx.drawImage(
            shaded,
            srcX,
            0,
            1,
            shaded.height,
            hit.column * colWidth,
            y0 + i * segH,
            colWidth + 0.5,
            segH,
          );
        }
        this.ctx.imageSmoothingEnabled = true;
      } else {
        // Flat abyssal rock faces; every ~48th column carries a
        // bioluminescent vein (high-contrast/fallback keeps this mode).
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
      const lifeFrac = s.lifeFrac ?? 1;
      const tex = s.tex ? this.tintedTex(s.tex, lifeFrac) : null;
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
          // Procedural fallback: damage-tinted column + shading + bio eyes.
          this.paint(damageColor(lifeFrac), s.alpha, c * colWidth, y0, colWidth + 0.5, lineH);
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
      // Floating life bar (organisms only, not pickups): hidden while the
      // organism is fully occluded.
      if (s.lifeFrac !== undefined) {
        const centerCol = Math.min(cols - 1, Math.max(0, colOf(screenX)));
        const centerWall = this.zBuffer[centerCol] ?? Number.POSITIVE_INFINITY;
        if (centerWall >= s.dist) {
          const bar = lifeBarGeom(screenX, halfW, y0, lifeFrac);
          this.paint(0x04080f, 0.7, bar.x, bar.y, bar.w, bar.h);
          this.paint(damageColor(lifeFrac), 0.9, bar.x, bar.y, bar.fillW, bar.h);
        }
      }
    }
    // Overlays (radar, flash, feedback) paint after this; the engine calls
    // commit() once everything is on the canvas so Phaser uploads one frame.
  }

  /**
   * Uploads the composed canvas to the GPU (single refresh per frame). All
   * paint methods (drawWorld, drawRadar, drawDamageFlash, drawFeedback)
   * must run BEFORE this call.
   */
  commit(): void {
    if (this.canvasTex) this.canvasTex.refresh();
  }

  /**
   * Draws the proximity radar: the player at the center, "up" = look
   * direction, living organisms within range as sanguis blips (pinned to
   * the ring edge when out of range). Canvas path only; the Graphics
   * fallback skips it.
   *
   * @param player Current player position/angle.
   * @param organisms Living organism positions (dead ones are skipped).
   */
  drawRadar(
    player: PlayerState,
    organisms: Array<{ pos: { x: number; y: number }; state: string }>,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const cx = this.w / 2;
    const cy = RADAR_RADIUS + 10;
    // Background disc and bio ring.
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = "#04080f";
    ctx.beginPath();
    ctx.arc(cx, cy, RADAR_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, RADAR_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    // Player marker at the center (bio).
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Organism blips (sanguis), clamped to the edge when out of range.
    ctx.fillStyle = "#ff4d6d";
    for (const o of organisms) {
      if (o.state === "dead") continue;
      const p = radarPoint(player.pos.x, player.pos.y, player.dir, o.pos.x, o.pos.y, RADAR_RANGE);
      ctx.beginPath();
      ctx.arc(cx + p.x * RADAR_RADIUS, cy + p.y * RADAR_RADIUS, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Paints the player damage flash: a transparent red overlay that fades
   * out over ~500 ms (static low alpha under reduce-motion).
   *
   * @param alpha Overlay alpha 0..1 (0 = no flash).
   */
  drawDamageFlash(alpha: number): void {
    if (alpha <= 0) return;
    this.paint(0xff4d6d, alpha, 0, 0, this.w, this.h);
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
  /** Remaining life 0..1: drives the damage tint and the life bar. */
  lifeFrac?: number;
  /** Optional texture key; when present (and loaded) renders as billboard. */
  tex?: string;
}
