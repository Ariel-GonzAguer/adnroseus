/**
 * Phaser scene that renders the 2.5D world (walls, floor, ceiling, sprites)
 * using the pure raycaster. Owns all Phaser objects; gameplay systems live in
 * `engine.ts` and call `drawWorld`.
 *
 * Abyssal ocean look (Phase 10):
 * - floor and ceiling are projected per scanline into a repeating tile,
 *   sampled into a cached ImageData buffer (no `getImageData`/`filter` in
 *   the hot path) and blitted with a single `drawImage` each;
 * - distance fog mixes walls, surfaces and sprites toward the water color
 *   with per-channel absorption (red first);
 * - atmosphere: depth gradient shading, animated caustics, marine snow and
 *   bubbles, all pure functions of `(dir, time)` (frozen under reduce-motion);
 * - walls get a per-cell growth layer (kelp/anemone precomposed into cached
 *   variants) plus a few wall-attached billboards occluded by the z-buffer.
 * The high-contrast / missing-asset path keeps the exact flat look.
 */
import Phaser from "phaser";
import { castRays } from "./raycaster";
import { buildLabMap, type WorldMap } from "./map";
import { FOV, type PlayerState } from "./engine";
import { angleOffset, spriteHeight, spriteScreenX } from "./geometry";
import { CHASE_RANGE } from "./organism";
import { damageColor, lifeBarGeom, radarPoint } from "./combatFeedback";
import {
  CAUSTIC_PERIOD_MS,
  FOG_CUTOFF,
  FOG_WATER,
  bubbles,
  fogStrength,
  growthVariant,
  snowParticles,
  swayPhase,
} from "./atmosphere";

/** Screen resolution of the raycast render (columns of wall slices). */
export const RENDER_WIDTH = 320;

/**
 * Maximum vertical resolution of the floor/ceiling buffers. The surface is
 * upscaled in one blit, so 60 rows keep the pixel-art look and bound the
 * per-frame JS cost even on large view canvases (meanwhile wall columns stay
 * at the full 320-column render width).
 */
const SURFACE_ROWS = 60;

/** True on little-endian hosts (x86/ARM): RGBA bytes pack as 0xAABBGGRR. */
const LITTLE_ENDIAN = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
/** Projection factor: wall height = (screenH / dist) * PROJECTION. */
export const PROJECTION = 1.2;
/** Texture key of the raycast view canvas. */
const CANVAS_KEY = "raycast-view";
/** Texture key of the reef wall tile. */
export const WALL_TEX_KEY = "wall-reef";
/** Texture key of the abyssal floor tile. */
export const FLOOR_TEX_KEY = "floor-sand";
/** Texture key of the water-surface ceiling tile. */
export const CEILING_TEX_KEY = "ceiling-water";
/** Texture key of the kelp growth/prop sprite. */
export const KELP_TEX_KEY = "kelp";
/** Texture key of the anemone growth/prop sprite. */
export const ANEMONE_TEX_KEY = "anemone";
/** Number of per-cell wall growth variants. */
export const GROWTH_VARIANTS = 4;
/** Max vertical repeats of the wall tile on extremely close walls. */
export const MAX_WALL_REPEATS = 3;
/** Radar radius on screen (px). */
const RADAR_RADIUS = 55;
/** Radar range in grid units (the organisms' chase range). */
const RADAR_RANGE = CHASE_RANGE;
/** Quantized damage-tint stages per texture (0 = untouched, 10 = near death). */
const TINT_STAGES = 10;
/** Fog distance buckets used to pre-bake wall lighting variants. */
const FOG_STEPS = 16;

/** An image-like source with known dimensions (canvas or loaded texture). */
type SpriteImage = CanvasImageSource & { width: number; height: number };

/** Floor/ceiling tile pixels split by channel for fast scanline sampling. */
interface TileData {
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  /** Tile edge in texels (square tile). */
  size: number;
  /** Wrap mask when the size is a power of two, 0 otherwise. */
  mask: number;
  powerOfTwo: boolean;
}

/** Offscreen buffer used to compose floor/ceiling scanlines before blitting. */
interface SurfaceBuffer {
  ctx: CanvasRenderingContext2D;
  img: ImageData;
  /** 32-bit view over `img.data` (one packed RGBA write per pixel on LE). */
  u32: Uint32Array;
}

/** Kelp + anemone sprites used to compose wall growth and props. */
interface GrowthSprites {
  kelp: SpriteImage;
  anemone: SpriteImage;
}

/** Options for {@link RenderScene.drawWorld}. */
export interface DrawWorldOptions {
  /** `false` forces the flat high-contrast path (no textures, fog, growth). */
  textured?: boolean;
  /** Scene time in ms (drives caustics, snow, bubbles and sway). */
  time?: number;
  /** Freezes time-driven effects (caustics, bubbles, sway) when true. */
  reduceMotion?: boolean;
}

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
 * spriteSlice(256, 100, 40, 140, 1) // => { srcX, srcW }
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

/** Deterministic PRNG (mulberry32) used to compose growth variants once. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  private tintCache = new Map<string, SpriteImage>();
  /** Pre-lit wall tile variants keyed by size/variant/fog bucket/side (LRU-ish). */
  private wallVariantCache = new Map<string, SpriteImage>();
  /** Precomposed base+growth wall tiles, keyed by growth variant. */
  private growthCache = new Map<number, SpriteImage>();
  /** Floor/ceiling scanline buffers keyed by `cols x rows`. */
  private surfaces = new Map<string, SurfaceBuffer>();
  /** Extracted floor/ceiling tile pixels (null when the asset is missing). */
  private floorTex: TileData | null = null;
  private ceilTex: TileData | null = null;
  /** Growth sprites when both kelp and anemone textures exist. */
  private growth: GrowthSprites | null = null;
  /** Wall-attached billboards derived once from the map. */
  private props: WallProp[];
  /** Max quantized wall lighting variants kept in memory. */
  private static readonly WALL_VARIANT_CACHE_MAX = 48;
  /** Factory for offscreen canvases (injectable for tests). */
  private createOffscreen: (w: number, h: number) => CanvasRenderingContext2D | null;

  /**
   * @param scene Phaser scene that owns the view texture/Graphics object.
   * @param createOffscreen Offscreen 2D-context factory; defaults to a DOM
   *   canvas. Tests inject an napi-canvas context.
   * @param map World grid (defaults to the lab map; tests may pass a small one).
   */
  constructor(
    scene: Phaser.Scene,
    createOffscreen: (w: number, h: number) => CanvasRenderingContext2D | null = (w, h) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      return c.getContext("2d");
    },
    map: WorldMap = buildLabMap(),
  ) {
    this.scene = scene;
    this.createOffscreen = createOffscreen;
    this.map = map;
    this.props = buildWallProps(map);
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
    // Tile pixel extraction happens once, outside the per-frame hot path.
    this.floorTex = this.extractTile(FLOOR_TEX_KEY);
    this.ceilTex = this.extractTile(CEILING_TEX_KEY);
    this.growth = this.readGrowthSprites();
  }

  /**
   * Returns the raw source image of a texture with width/height, or null.
   *
   * @param texKey Texture key to look up.
   * @returns Image source with dimensions, or null when unavailable.
   */
  private sourceImage(texKey: string): SpriteImage | null {
    if (!this.scene.textures.exists(texKey)) return null;
    const img = this.scene.textures.get(texKey).getSourceImage();
    if (typeof (img as { width?: unknown }).width !== "number") return null;
    return img as SpriteImage;
  }

  /** Reads the kelp/anemone sprites when both are loaded. */
  private readGrowthSprites(): GrowthSprites | null {
    const kelp = this.sourceImage(KELP_TEX_KEY);
    const anemone = this.sourceImage(ANEMONE_TEX_KEY);
    if (!kelp || !anemone || !kelp.width || !anemone.width) return null;
    return { kelp, anemone };
  }

  /**
   * Copies a floor/ceiling tile into channel arrays once at setup, so the
   * per-frame scanline loop only does integer array lookups.
   *
   * @param key Texture key of the tile.
   * @returns Tile pixels, or null when the texture is missing.
   */
  private extractTile(key: string): TileData | null {
    const base = this.sourceImage(key);
    if (!base || !base.width || !base.height) return null;
    const ctx = this.createOffscreen(base.width, base.height);
    if (!ctx) return null;
    ctx.drawImage(base, 0, 0, base.width, base.height);
    const { data } = ctx.getImageData(0, 0, base.width, base.height);
    const size = Math.min(base.width, base.height);
    const r = new Uint8Array(size * size);
    const g = new Uint8Array(size * size);
    const b = new Uint8Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const o = (y * base.width + x) * 4;
        const i = y * size + x;
        r[i] = data[o];
        g[i] = data[o + 1];
        b[i] = data[o + 2];
      }
    }
    const powerOfTwo = (size & (size - 1)) === 0;
    return { r, g, b, size, mask: powerOfTwo ? size - 1 : 0, powerOfTwo };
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
  private tintedTex(texKey: string, lifeFrac: number): SpriteImage | null {
    if (!this.scene.textures.exists(texKey)) return null;
    const stage = lifeFrac >= 1 ? 0 : Math.max(1, Math.ceil((1 - lifeFrac) * TINT_STAGES));
    if (stage === 0) {
      return this.sourceImage(texKey);
    }
    const cacheKey = `${texKey}#${stage}`;
    const cached = this.tintCache.get(cacheKey);
    if (cached) return cached;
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
    ctx.globalCompositeOperation = "source-over";
    this.tintCache.set(cacheKey, ctx.canvas as SpriteImage);
    return ctx.canvas as SpriteImage;
  }

  /**
   * Returns the pre-lit wall tile for a distance/side/variant, generating
   * one cached variant per fog bucket. The water tint is baked with
   * `multiply` (channel absorption) + `lighter` (water contribution): no
   * per-column overlay rect in the textured hot path.
   *
   * @param base Base reef tile.
   * @param dist Perpendicular distance to the wall.
   * @param side Hit side (0 = x-side, 1 = y-side).
   * @param variant Per-cell growth variant.
   * @param growth Growth sprites, or null to skip the growth layer.
   * @returns The (possibly cached) lit tile.
   */
  private litWallTex(
    base: SpriteImage,
    dist: number,
    side: 0 | 1,
    variant: number,
    growth: GrowthSprites | null,
  ): SpriteImage {
    const step = Math.min(
      FOG_STEPS - 1,
      Math.floor((Math.min(dist, FOG_CUTOFF) / FOG_CUTOFF) * FOG_STEPS),
    );
    // The last bucket (at/after the cutoff) is exact water color: the
    // silhouette fully dissolves instead of keeping a residual texture tint.
    const qDist = dist >= FOG_CUTOFF ? FOG_CUTOFF : ((step + 0.5) / FOG_STEPS) * FOG_CUTOFF;
    const vTag = growth ? variant : -1;
    const key = `${base.width}x${base.height}:${vTag}:${step}:${side}`;
    const cached = this.wallVariantCache.get(key);
    if (cached) return cached;
    const source = growth ? this.growthTile(base, variant, growth) : base;
    const ctx = this.createOffscreen(base.width, base.height);
    if (!ctx) return source;
    ctx.drawImage(source, 0, 0);
    const [sr, sg, sb] = fogStrength(qDist);
    const shade = 1 - wallShade(qDist, side);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = `rgb(${Math.round(255 * (1 - sr) * shade)}, ${Math.round(255 * (1 - sg) * shade)}, ${Math.round(255 * (1 - sb) * shade)})`;
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgb(${Math.round(FOG_WATER.r * sr)}, ${Math.round(FOG_WATER.g * sg)}, ${Math.round(FOG_WATER.b * sb)})`;
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.globalCompositeOperation = "source-over";
    const canvas = ctx.canvas as SpriteImage;
    this.rememberVariant(key, canvas);
    return canvas;
  }

  /** Stores a wall variant, evicting the oldest one past the cache cap. */
  private rememberVariant(key: string, img: SpriteImage): void {
    if (this.wallVariantCache.size >= RenderScene.WALL_VARIANT_CACHE_MAX) {
      const oldest = this.wallVariantCache.keys().next().value;
      if (oldest !== undefined) this.wallVariantCache.delete(oldest);
    }
    this.wallVariantCache.set(key, img);
  }

  /**
   * Composes the base wall tile with a growth layer (kelp/anemone sprites at
   * deterministic positions per variant). Generated once per variant.
   *
   * @param base Base reef tile.
   * @param variant Growth variant index.
   * @param growth Kelp + anemone images.
   * @returns Composed tile, or the base tile when no offscreen ctx exists.
   */
  private growthTile(base: SpriteImage, variant: number, growth: GrowthSprites): SpriteImage {
    const cached = this.growthCache.get(variant);
    if (cached) return cached;
    const ctx = this.createOffscreen(base.width, base.height);
    if (!ctx) return base;
    const w = base.width;
    const h = base.height;
    ctx.drawImage(base, 0, 0, w, h);
    const rnd = mulberry32(variant * 7919 + 17);
    const pieces = 3;
    for (let i = 0; i < pieces; i++) {
      const useKelp = rnd() < 0.5;
      const img = useKelp ? growth.kelp : growth.anemone;
      const dw = useKelp ? 54 + rnd() * 46 : 44 + rnd() * 44;
      const dh = useKelp ? dw * 2 : dw;
      const dx = rnd() * Math.max(1, w - dw);
      const dy = useKelp ? h - dh + rnd() * 24 : rnd() * Math.max(1, h - dh);
      ctx.globalAlpha = 0.88;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
    ctx.globalAlpha = 1;
    const canvas = ctx.canvas as SpriteImage;
    this.growthCache.set(variant, canvas);
    return canvas;
  }

  /** Returns (creating if needed) the offscreen scanline buffer for a size. */
  private surfaceFor(cols: number, rows: number): SurfaceBuffer | null {
    const key = `${cols}x${rows}`;
    const hit = this.surfaces.get(key);
    if (hit) return hit;
    const ctx = this.createOffscreen(cols, rows);
    if (!ctx) return null;
    const img = ctx.createImageData(cols, rows);
    img.data.fill(255);
    const entry: SurfaceBuffer = { ctx, img, u32: new Uint32Array(img.data.buffer) };
    this.surfaces.set(key, entry);
    return entry;
  }

  /**
   * Projects the floor or ceiling per scanline: each row maps to a constant
   * world distance (`rowDistance = camZ / p`), so every pixel samples the
   * repeating tile along its own ray direction. Pixels are written into an
   * offscreen ImageData buffer (fog, depth gradient and 2D caustics baked in),
   * uploaded once and blitted with a single `drawImage`. No canvas calls per
   * pixel, no `getImageData`/`filter` in the hot path.
   *
   * @param kind Which surface to draw.
   * @param player Current player position/angle.
   * @param t Effective scene time in ms (0 under reduce-motion).
   * @param horizon Integer row of the horizon (`floor(h / 2)`).
   * @returns True when the surface was drawn (false when no tile/buffer).
   */
  private paintSurface(
    kind: "floor" | "ceiling",
    player: PlayerState,
    t: number,
    horizon: number,
  ): boolean {
    const ctx = this.ctx;
    const tile = kind === "floor" ? this.floorTex : this.ceilTex;
    if (!ctx || !tile) return false;
    const w = this.w;
    const h = this.h;
    const cols = Math.min(RENDER_WIDTH, Math.floor(w));
    const screenRows = kind === "floor" ? h - horizon : horizon;
    // The surface buffer is computed at a fixed low resolution (pixel-art
    // look) and upscaled in one blit, so the per-pixel JS cost stays bounded
    // regardless of the canvas size (e.g. 1536x730 in a desktop viewport).
    const rows = Math.min(screenRows, SURFACE_ROWS);
    if (cols <= 0 || rows <= 0) return false;
    const surface = this.surfaceFor(cols, rows);
    if (!surface) return false;
    const buf = surface.img.data;
    const u32 = surface.u32;
    const camZ = (h * PROJECTION) / 2;
    const size = tile.size;
    const mask = tile.mask;
    const tr = tile.r;
    const tg = tile.g;
    const tb = tile.b;
    // Per-column ray directions, pre-scaled by the tile size: same angular
    // model as the wall raycaster, computed once per frame instead of per
    // pixel.
    const colX = new Float32Array(cols);
    const colY = new Float32Array(cols);
    for (let c = 0; c < cols; c++) {
      const a = player.dir - FOV / 2 + (cols === 1 ? 0 : (c / (cols - 1)) * FOV);
      colX[c] = Math.cos(a) * size;
      colY[c] = Math.sin(a) * size;
    }
    const baseShade = kind === "floor" ? 0.95 : 0.78;
    const causticAmp = kind === "floor" ? 0.07 : 0.14;
    const wr = FOG_WATER.r;
    const wg = FOG_WATER.g;
    const wb = FOG_WATER.b;
    const posXSize = player.pos.x * size;
    const posYSize = player.pos.y * size;
    // Caustics are evaluated once per 8-px block. `sin(A + kx)` expands to
    // `sinA * cos(kx) + cosA * sin(kx)`, so four trig calls per scanline
    // reproduce the exact `causticPhase(t, bx, y)` value for every block.
    const BLOCK = 8;
    const blocks = Math.ceil(cols / BLOCK);
    const cosX1 = new Float32Array(blocks);
    const sinX1 = new Float32Array(blocks);
    const cosX2 = new Float32Array(blocks);
    const sinX2 = new Float32Array(blocks);
    for (let b = 0; b < blocks; b++) {
      const bx = b * BLOCK;
      cosX1[b] = Math.cos(bx * 0.37);
      sinX1[b] = Math.sin(bx * 0.37);
      cosX2[b] = Math.cos(bx * 0.71);
      sinX2[b] = Math.sin(bx * 0.71);
    }
    const phase =
      (((t % CAUSTIC_PERIOD_MS) + CAUSTIC_PERIOD_MS) % CAUSTIC_PERIOD_MS) / CAUSTIC_PERIOD_MS;
    const baseAngle = Math.PI * 2 * phase;
    // A large multiple of the tile size lets `| 0` act as floor() for
    // negative world coordinates too (value stays positive, then truncates).
    const WRAP_OFFSET = 0x800000;
    const ox = posXSize + WRAP_OFFSET;
    const oy = posYSize + WRAP_OFFSET;
    const waterPacked = 0xff000000 | (wb << 16) | (wg << 8) | wr;
    for (let row = 0; row < rows; row++) {
      // Distance of this scanline: p = screen pixels away from the horizon.
      const rel = (row + 0.5) / rows;
      const p = kind === "floor" ? rel * screenRows : (1 - rel) * screenRows;
      const rowDist = camZ / p;
      const fog = fogStrength(rowDist);
      const sr = fog[0];
      const sg = fog[1];
      const sb = fog[2];
      const rowStart = row * cols;
      if (sr >= 1) {
        // Fully fogged row: flat water color, skip tile sampling.
        if (LITTLE_ENDIAN) {
          for (let c = 0; c < cols; c++) u32[rowStart + c] = waterPacked;
        } else {
          for (let c = 0; c < cols; c++) {
            const o = (rowStart + c) * 4;
            buf[o] = wr;
            buf[o + 1] = wg;
            buf[o + 2] = wb;
          }
        }
        continue;
      }
      // 2D caustic wave per block along this scanline (frozen when t = 0).
      const angA = baseAngle + row * 1.13;
      const angB = baseAngle * 2 - row * 0.59;
      const sinA = Math.sin(angA);
      const cosA = Math.cos(angA);
      const sinB = Math.sin(angB);
      const cosB = Math.cos(angB);
      // Depth gradient: lighter toward the top of the screen, darker below.
      const grad = baseShade * (1 - 0.3 * (row / rows));
      const addR = Math.round(wr * sr);
      const addG = Math.round(wg * sg);
      const addB = Math.round(wb * sb);
      const fR = (1 - sr) * grad;
      const fG = (1 - sg) * grad;
      const fB = (1 - sb) * grad;
      let c = 0;
      for (let b = 0; b < blocks; b++) {
        const wave =
          (sinA * cosX1[b] + cosA * sinX1[b] + 0.5 * (sinB * cosX2[b] + cosB * sinX2[b])) / 1.5;
        const shade = 1 + causticAmp * wave;
        const mR = Math.min(1024, Math.round(fR * shade * 256));
        const mG = Math.min(1024, Math.round(fG * shade * 256));
        const mB = Math.min(1024, Math.round(fB * shade * 256));
        const end = c + BLOCK < cols ? c + BLOCK : cols;
        if (tile.powerOfTwo) {
          for (; c < end; c++) {
            const tx = ((ox + rowDist * colX[c]) | 0) & mask;
            const ty = ((oy + rowDist * colY[c]) | 0) & mask;
            const ti = ty * size + tx;
            let rr = ((tr[ti] * mR) >> 8) + addR;
            let gg = ((tg[ti] * mG) >> 8) + addG;
            let bb = ((tb[ti] * mB) >> 8) + addB;
            if (rr > 255) rr = 255;
            if (gg > 255) gg = 255;
            if (bb > 255) bb = 255;
            if (LITTLE_ENDIAN) {
              u32[rowStart + c] = 0xff000000 | (bb << 16) | (gg << 8) | rr;
            } else {
              const o = (rowStart + c) * 4;
              buf[o] = rr;
              buf[o + 1] = gg;
              buf[o + 2] = bb;
            }
          }
        } else {
          for (; c < end; c++) {
            const fx = Math.floor(posXSize + rowDist * colX[c]);
            const fy = Math.floor(posYSize + rowDist * colY[c]);
            const tx = ((fx % size) + size) % size;
            const ty = ((fy % size) + size) % size;
            const ti = ty * size + tx;
            let rr = ((tr[ti] * mR) >> 8) + addR;
            let gg = ((tg[ti] * mG) >> 8) + addG;
            let bb = ((tb[ti] * mB) >> 8) + addB;
            if (rr > 255) rr = 255;
            if (gg > 255) gg = 255;
            if (bb > 255) bb = 255;
            const o = (rowStart + c) * 4;
            buf[o] = rr;
            buf[o + 1] = gg;
            buf[o + 2] = bb;
          }
        }
      }
    }
    const sctx = surface.ctx;
    sctx.putImageData(surface.img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      sctx.canvas as CanvasImageSource,
      0,
      0,
      cols,
      rows,
      0,
      kind === "floor" ? horizon : 0,
      w,
      screenRows,
    );
    return true;
  }

  /** Builds this frame's wall-prop billboards (only the visible ones). */
  private propSprites(player: PlayerState): SpriteDraw[] {
    const out: SpriteDraw[] = [];
    for (const p of this.props) {
      const dx = p.x - player.pos.x;
      const dy = p.y - player.pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > FOG_CUTOFF) continue;
      const angle = angleOffset(player.dir, player.pos, p);
      if (Math.abs(angle) > FOV / 2 + 0.15) continue;
      out.push({
        angleOffset: angle,
        dist,
        color: 0x67e8f9,
        alpha: Math.max(0.15, Math.min(1, 1.15 - dist / FOG_CUTOFF)),
        size: p.size,
        tex: p.tex,
        kind: "wallProp",
        anchor: "floor",
        coord: p.coord,
      });
    }
    return out;
  }

  /**
   * Draws the 3D view for the current player state and sprites.
   *
   * @param player Current player position/angle.
   * @param sprites Sprites to project (angle offset, distance, color, size).
   * @param opts `textured: false` forces the flat high-contrast path; `time`
   *   feeds the atmosphere; `reduceMotion` freezes it.
   */
  drawWorld(player: PlayerState, sprites: SpriteDraw[], opts?: DrawWorldOptions): void {
    const w = this.w;
    const h = this.h;
    const cols = Math.min(RENDER_WIDTH, Math.floor(w));
    const hits = castRays(this.map, player.pos, player.dir, FOV, cols);
    this.zBuffer = hits.map((r) => r.distance);
    const textured = opts?.textured !== false;
    const reduceMotion = opts?.reduceMotion === true;
    const t = reduceMotion ? 0 : (opts?.time ?? 0);

    const colWidth = w / cols;
    const horizon = Math.floor(h / 2);

    // Backdrop: textured floor/ceiling per scanline when tiles exist;
    // otherwise the exact flat abyssal blues (high-contrast/fallback).
    let floorDrawn = false;
    let ceilDrawn = false;
    if (textured && this.ctx) {
      ceilDrawn = this.paintSurface("ceiling", player, t, horizon);
      floorDrawn = this.paintSurface("floor", player, t, horizon);
    }
    if (!ceilDrawn) this.paint(0x04080f, 1, 0, 0, w, h / 2);
    if (!floorDrawn) this.paint(0x0a1422, 1, 0, h / 2, w, h / 2);

    // Reef wall texture when available and allowed (flat under high-contrast
    // or when the tile is missing).
    const wallTex = textured ? this.sourceImage(WALL_TEX_KEY) : null;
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
        const variant = this.growth
          ? growthVariant(hit.mapX, hit.mapY, hit.side, GROWTH_VARIANTS)
          : 0;
        const lit = this.litWallTex(wallTex, hit.distance, hit.side, variant, this.growth);
        for (let i = 0; i < segs; i++) {
          this.ctx.drawImage(
            lit,
            srcX,
            0,
            1,
            lit.height,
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

    // Sprites: far to near with z-buffer occlusion. Wall-attached props are
    // merged in the same sorted pass so they clip against walls and organisms.
    const drawProps = textured && this.growth !== null && this.props.length > 0;
    const allSprites: SpriteDraw[] = drawProps
      ? [...sprites, ...this.propSprites(player)]
      : sprites;
    const sorted = [...allSprites].sort((a, b) => b.dist - a.dist);
    const colOf = (screenX: number) => Math.floor(screenX / colWidth);
    for (const s of sorted) {
      let screenX = spriteScreenX(s.angleOffset, FOV, w);
      const lineH = spriteHeight(s.dist, h, s.size);
      const floorY = horizon + ((h / s.dist) * PROJECTION) / 2;
      const y0 = s.anchor === "floor" ? floorY - lineH : (h - lineH) / 2;
      if (s.kind === "wallProp") {
        const amp = Math.max(1, lineH * 0.035);
        screenX += swayPhase(s.coord ?? 0, t) * amp;
      }
      const isProp = s.kind === "wallProp";
      const halfW = Math.max(1, lineH * (isProp ? 0.28 : 0.35));
      const startCol = Math.max(0, colOf(screenX - halfW));
      const endCol = Math.min(cols - 1, colOf(screenX + halfW));
      const lifeFrac = s.lifeFrac ?? 1;
      const tex = s.tex ? this.tintedTex(s.tex, lifeFrac) : null;
      // Distance fog fades sprites out toward the water (textured path only).
      const fogFade = textured
        ? Math.max(0, 1 - Math.pow(Math.min(1, s.dist / FOG_CUTOFF), 0.8))
        : 1;
      const alpha = s.alpha * fogFade;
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
            this.ctx.globalAlpha = alpha;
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
          this.paint(damageColor(lifeFrac), alpha, c * colWidth, y0, colWidth + 0.5, lineH);
          this.paint(0x000000, 0.3, c * colWidth, y0 + lineH * 0.7, colWidth + 0.5, lineH * 0.3);
          this.paint(
            0x67e8f9,
            alpha,
            c * colWidth + colWidth * 0.2,
            y0 + lineH * 0.25,
            colWidth * 0.25,
            lineH * 0.12,
          );
        }
      }
      // Floating life bar (organisms only, not pickups/props): hidden while
      // the organism is fully occluded.
      if (s.lifeFrac !== undefined && !isProp) {
        const centerCol = Math.min(cols - 1, Math.max(0, colOf(screenX)));
        const centerWall = this.zBuffer[centerCol] ?? Number.POSITIVE_INFINITY;
        if (centerWall >= s.dist) {
          const bar = lifeBarGeom(screenX, halfW, y0, lifeFrac);
          this.paint(0x04080f, 0.7, bar.x, bar.y, bar.w, bar.h);
          this.paint(damageColor(lifeFrac), 0.9, bar.x, bar.y, bar.fillW, bar.h);
        }
      }
    }

    // Ambient particles: marine snow (parallax by look direction) and
    // occasional rising bubbles. At most MAX_SNOW + MAX_BUBBLES fillRects.
    const atmosphereOn =
      textured && this.ctx !== null && (this.floorTex !== null || this.ceilTex !== null);
    if (atmosphereOn) {
      for (const p of snowParticles(player.dir, t, w, h, reduceMotion)) {
        this.paint(0xcfeef7, p.alpha, p.x, p.y, p.width, p.height);
      }
      for (const p of bubbles(t, w, h, reduceMotion)) {
        this.paint(0x9fdcf0, p.alpha, p.x, p.y, p.width, p.height);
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

/** A kelp or anemone billboard anchored to an open wall face. */
export interface WallProp {
  /** World x in grid units (slightly in front of the wall face). */
  x: number;
  /** World y in grid units. */
  y: number;
  /** Texture key of the prop sprite. */
  tex: "kelp" | "anemone";
  /** Stable coordinate that drives the sway phase. */
  coord: number;
  /** Relative size: lineH = (h / dist) * size. */
  size: number;
  /** Unit normal pointing from the wall face into the open cell. */
  nx: number;
  /** Unit normal pointing from the wall face into the open cell. */
  ny: number;
}

/**
 * Builds the deterministic list of wall-attached props (kelp/anemone
 * billboards) from the map: every open wall face has a 1-in-3 chance, the
 * kind and sway coordinate derive from the cell hash (no `Math.random`).
 * Each prop sits slightly in front of its face so the wall it hangs on does
 * not occlude it, while any closer wall still hides it via the z-buffer.
 *
 * @param map World grid (non-zero = wall).
 * @returns Props in world grid units.
 *
 * @example
 * ```ts
 * buildWallProps(buildLabMap()).length // > 0, identical on every call
 * ```
 */
export function buildWallProps(map: WorldMap): WallProp[] {
  const props: WallProp[] = [];
  const dirs: Array<[number, number, number]> = [
    [1, 0, 0],
    [-1, 0, 1],
    [0, 1, 2],
    [0, -1, 3],
  ];
  for (let my = 0; my < map.length; my++) {
    const row = map[my];
    for (let mx = 0; mx < row.length; mx++) {
      if (row[mx] === 0) continue;
      for (const [dx, dy, s] of dirs) {
        const nr = map[my + dy];
        if (!nr || nr[mx + dx] === undefined || nr[mx + dx] !== 0) continue;
        let h =
          Math.imul(mx * 31 + 7, 374761393) ^
          Math.imul(my * 17 + 3, 668265263) ^
          Math.imul(s + 1, 2246822519);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h = (h ^ (h >>> 16)) >>> 0;
        if (h % 3 !== 0) continue;
        const kind = (h >>> 5) % 2 === 0 ? "kelp" : "anemone";
        props.push({
          // 0.12 cells in front of the wall face, inside the open neighbour.
          x: mx + 0.5 + dx * 0.62,
          y: my + 0.5 + dy * 0.62,
          tex: kind,
          coord: mx * 1.31 + my * 2.17 + s * 0.73,
          size: kind === "kelp" ? 1.05 : 0.5,
          nx: dx,
          ny: dy,
        });
      }
    }
  }
  return props;
}

/** A drawable world sprite (enemy, pickup, projectile, wall prop). */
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
  /** Wall-attached decorative billboard (kelp/anemone) vs regular sprite. */
  kind?: "wallProp";
  /** `"floor"` stands the billboard on the floor line instead of centering. */
  anchor?: "floor";
  /** Stable coordinate for the sway phase (wall props). */
  coord?: number;
}
