/**
 * Tests for the billboard sprite rendering: source slicing stays inside
 * texture bounds, and the canvas render path composites the real PNG
 * billboards (transparent background, organism pixels on screen).
 */
import { describe, expect, it } from "vitest";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { spriteSlice as spriteSliceFn, RenderScene as RenderSceneFn } from "./render";
import { castRays } from "./raycaster";
import { buildLabMap } from "./map";

/**
 * Phaser reads `window.CanvasRenderingContext2D` at import time (jsdom 31 +
 * @napi-rs/canvas give a working getContext but not the global class), so
 * expose it before the dynamic import below (same pattern as engine.test.ts).
 */
const w = window as unknown as Record<string, unknown>;
if (w.CanvasRenderingContext2D === undefined) {
  w.CanvasRenderingContext2D = createCanvas(1, 1).getContext("2d").constructor;
}
// Imported AFTER the global is in place.
const { spriteSlice, RenderScene, wallTexX, wallSegments, wallShade, PROJECTION } =
  (await import("./render")) as {
    spriteSlice: typeof spriteSliceFn;
    RenderScene: typeof RenderSceneFn;
    wallTexX: (wallX: number, texW: number) => number;
    wallSegments: (lineH: number, texH: number, max?: number) => number;
    wallShade: (dist: number, side: 0 | 1) => number;
    PROJECTION: number;
  };
const { FOV } = (await import("./engine")) as { FOV: number };

/** Real sprite PNG used as a texture (same file Phaser loads in the game). */
const drifterImage = await loadImage("public/sprites/sanguis-drifter.png");
const spikerImage = await loadImage("public/sprites/sanguis-spiker.png");

describe("spriteSlice", () => {
  it("maps the center column to the middle of the texture", () => {
    const { srcX, srcW } = spriteSlice(256, 100, 40, 140, 1);
    // Column center 140.5 sits right of the sprite center (140): slight offset.
    expect(srcW).toBeCloseTo(256 / 80, 4);
    expect(srcX).toBeGreaterThan(0);
    expect(srcX + srcW).toBeLessThanOrEqual(256);
  });

  it("clamps slices that fall off the left texture edge", () => {
    const { srcX, srcW } = spriteSlice(256, 100, 40, 20, 1);
    expect(srcX).toBe(0);
    expect(srcW).toBeGreaterThanOrEqual(0);
    expect(srcX + srcW).toBeLessThanOrEqual(256);
  });

  it("clamps slices that fall off the right texture edge", () => {
    const { srcX, srcW } = spriteSlice(256, 100, 40, 500, 1);
    expect(srcX + srcW).toBeLessThanOrEqual(256);
    expect(srcW).toBeGreaterThanOrEqual(0);
  });

  it("returns zero-width slices fully outside the sprite", () => {
    const { srcW } = spriteSlice(256, 100, 40, 900, 1);
    expect(srcW).toBe(0);
  });
});

/** Minimal Phaser.Scene stub covering what RenderScene touches. */
function makeScene(
  images: Record<string, { width: number; height: number }>,
  transformCtx?: (ctx: CanvasRenderingContext2D) => CanvasRenderingContext2D,
) {
  const view = createCanvas(320, 240);
  const rawCtx = view.getContext("2d") as unknown as CanvasRenderingContext2D;
  const ctx = transformCtx ? transformCtx(rawCtx) : rawCtx;
  const canvasTexture = {
    getContext: () => ctx,
    refresh: () => {},
  };
  return {
    view,
    ctx,
    /** napi offscreen factory for the tint path (jsdom one is not napi-compatible). */
    offscreen: (cw: number, ch: number) =>
      createCanvas(cw, ch).getContext("2d") as unknown as CanvasRenderingContext2D,
    scene: {
      cameras: { main: { width: 320, height: 240 } },
      textures: {
        exists: (key: string) => key === "raycast-view" || key in images,
        remove: () => {},
        createCanvas: () => canvasTexture,
        get: (key: string) => ({ getSourceImage: () => images[key] }),
      },
      add: {
        image: () => ({
          setOrigin: () => ({ setDepth: () => {} }),
          setDepth: () => {},
        }),
      },
    },
  };
}

describe("RenderScene billboard path", () => {
  it("draws a textured organism with its transparent background intact", async () => {
    const { scene, view, ctx } = makeScene({
      "sanguis-drifter": drifterImage,
      "sanguis-spiker": spikerImage,
    });
    const renderer = new RenderScene(scene as never);
    renderer.drawWorld({ pos: { x: 2.5, y: 2.5 }, dir: 0 }, [
      { angleOffset: 0, dist: 2, color: 0xff7590, alpha: 1, size: 0.9, tex: "sanguis-drifter" },
    ]);

    const data = ctx.getImageData(0, 0, view.width, view.height).data;
    let rose = 0;
    let magenta = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 150 && g < 150 && b > 60 && b < 190 && r > g + 50) rose++;
      // Chroma-key color must never leak into the frame.
      if (r > 200 && b > 200 && g < 60) magenta++;
    }
    expect(rose).toBeGreaterThan(200);
    expect(magenta).toBe(0);
  });

  it("keeps the procedural fallback when the sprite has no texture", () => {
    const { scene, view, ctx } = makeScene({});
    const renderer = new RenderScene(scene as never);
    renderer.drawWorld({ pos: { x: 2.5, y: 2.5 }, dir: 0 }, [
      { angleOffset: 0, dist: 2, color: 0xff7590, alpha: 1, size: 0.9 },
    ]);
    const data = ctx.getImageData(0, 0, view.width, view.height).data;
    let rose = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 150 && g < 150 && b > 60 && b < 190 && r > g + 50) rose++;
    }
    expect(rose).toBeGreaterThan(50);
  });

  it("shifts the organism billboard toward red as it takes damage", () => {
    const images = { "sanguis-drifter": drifterImage };
    const healthy = makeScene(images);
    const damaged = makeScene(images);
    new RenderScene(healthy.scene as never, healthy.offscreen).drawWorld(
      { pos: { x: 2.5, y: 2.5 }, dir: 0 },
      [{ angleOffset: 0, dist: 2, color: 0xff7590, alpha: 1, size: 0.9, tex: "sanguis-drifter" }],
    );
    new RenderScene(damaged.scene as never, damaged.offscreen).drawWorld(
      { pos: { x: 2.5, y: 2.5 }, dir: 0 },
      [
        {
          angleOffset: 0,
          dist: 2,
          color: 0xff7590,
          alpha: 1,
          size: 0.9,
          tex: "sanguis-drifter",
          lifeFrac: 0.2,
        },
      ],
    );
    const avgG = (d: Uint8ClampedArray | Uint8Array) => {
      let sum = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0 && d[i] > 100) {
          sum += d[i + 1];
          n++;
        }
      }
      return sum / n;
    };
    const healthyG = avgG(healthy.ctx.getImageData(0, 0, 320, 240).data);
    const damagedG = avgG(damaged.ctx.getImageData(0, 0, 320, 240).data);
    // The damaged organism loses a big chunk of green (rose -> deep red).
    expect(healthyG - damagedG).toBeGreaterThan(15);
  });

  it("draws the radar ring and organism blips", () => {
    const { scene, view, ctx } = makeScene({});
    const renderer = new RenderScene(scene as never);
    renderer.drawRadar({ pos: { x: 0, y: 0 }, dir: 0 }, [{ pos: { x: 2, y: 0 }, state: "hunt" }]);
    const data = ctx.getImageData(0, 0, view.width, view.height).data;
    let sanguisBlips = 0;
    for (let i = 0; i < data.length; i += 4) {
      // Sanguis blip: bright rose pixels (0xff4d6d-ish) in the radar area.
      if (data[i] > 200 && data[i + 1] < 120 && data[i + 2] > 60 && data[i + 2] < 160) {
        sanguisBlips++;
      }
    }
    expect(sanguisBlips).toBeGreaterThan(5);
  });

  it("paints the damage flash as a translucent red overlay", () => {
    const { scene, view, ctx } = makeScene({});
    const renderer = new RenderScene(scene as never);
    renderer.drawDamageFlash(0.4);
    const data = ctx.getImageData(0, 0, view.width, view.height).data;
    // Center pixel must be a translucent red over the black canvas.
    const idx = (120 * view.width + 160) * 4;
    expect(data[idx]).toBeGreaterThan(100);
    expect(data[idx + 1]).toBeLessThan(80);
  });
});

describe("wallTexX / wallSegments", () => {
  it("maps wallX to the matching texel column and clamps", () => {
    expect(wallTexX(0, 256)).toBe(0);
    expect(wallTexX(0.5, 256)).toBe(128);
    expect(wallTexX(0.999, 256)).toBe(255);
    expect(wallTexX(-1, 256)).toBe(0);
    expect(wallTexX(2, 256)).toBe(255);
  });

  it("repeats the tile vertically only when the wall is taller than it", () => {
    expect(wallSegments(100, 256)).toBe(1);
    expect(wallSegments(300, 256)).toBe(2);
    expect(wallSegments(3200, 256)).toBe(3); // capped at MAX_WALL_REPEATS
    expect(wallSegments(3200, 256, 12)).toBe(12);
  });

  it("darkens y-side faces more than x-side faces", () => {
    expect(wallShade(2, 1)).toBeGreaterThan(wallShade(2, 0));
    expect(wallShade(0.01, 0)).toBeLessThanOrEqual(0.85);
    expect(wallShade(2, 0)).toBeLessThan(0.85);
  });
});

/** Synthetic reef-like texture: distinct color per (x, y) texel. */
function makeReefTex(size = 64) {
  const c = createCanvas(size, size);
  const g = c.getContext("2d");
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      g.fillStyle = `rgb(${40 + x * 2}, ${30 + y * 2}, 90)`;
      g.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

/** Player state used by the wall tests: facing a nearby wall (dist 1.5). */
const wallPlayer = { pos: { x: 6.5, y: 4.5 }, dir: 0 };

describe("textured walls", () => {
  it("shows vertical texture variation on a close wall", () => {
    const reef = makeReefTex();
    const textured = makeScene({ "wall-reef": reef });
    const flat = makeScene({});
    new RenderScene(textured.scene as never, textured.offscreen).drawWorld(wallPlayer, []);
    new RenderScene(flat.scene as never, flat.offscreen).drawWorld(wallPlayer, []);

    const bandG = (ctx: CanvasRenderingContext2D) => {
      const hits = castRays(buildLabMap(), wallPlayer.pos, wallPlayer.dir, FOV, 320);
      const dist = hits[160].distance;
      const lineH = Math.min(240 * 4, (240 / dist) * PROJECTION);
      const y0 = Math.round((240 - lineH) / 2) + 4;
      const y1 = Math.round((240 + lineH) / 2) - 4;
      const col = ctx.getImageData(160, 0, 1, 240).data;
      let min = 255;
      let max = 0;
      for (let y = y0; y <= y1; y++) {
        const g = col[y * 4 + 1];
        min = Math.min(min, g);
        max = Math.max(max, g);
      }
      return max - min;
    };

    expect(bandG(textured.ctx)).toBeGreaterThan(40);
    expect(bandG(flat.ctx)).toBe(0);
  });

  it("falls back to the exact flat color under high-contrast", () => {
    const reef = makeReefTex();
    const { scene, ctx } = makeScene({ "wall-reef": reef });
    const renderer = new RenderScene(scene as never);
    renderer.drawWorld(wallPlayer, [], { textured: false });

    const hits = castRays(buildLabMap(), wallPlayer.pos, wallPlayer.dir, FOV, 320);
    const hit = hits[160];
    const shade = Math.max(0.15, 1 - hit.distance / 12);
    const lineH = Math.min(240 * 4, (240 / hit.distance) * PROJECTION);
    const y0 = Math.round((240 - lineH) / 2);
    const d = ctx.getImageData(160, y0 + 10, 1, 1).data;
    expect(d[0]).toBe(Math.round(31 * shade));
    expect(d[1]).toBe(Math.round(53 * shade));
    expect(d[2]).toBe(Math.round(82 * shade));
  });

  it("keeps the flat path with no errors when the tile is missing", () => {
    const { scene, ctx } = makeScene({});
    const renderer = new RenderScene(scene as never);
    expect(() => renderer.drawWorld(wallPlayer, [])).not.toThrow();
    // Flat color at the center column (no vein: 160 % 48 === 16).
    const hits = castRays(buildLabMap(), wallPlayer.pos, wallPlayer.dir, FOV, 320);
    const shade = Math.max(0.15, 1 - hits[160].distance / 12);
    const d = ctx.getImageData(160, 120, 1, 1).data;
    expect(d[0]).toBe(Math.round(31 * shade));
    expect(d[1]).toBe(Math.round(53 * shade));
  });

  it("stays within the per-column draw budget", () => {
    const calls = { drawImage: 0, overlayAlphas: [] as number[] };
    const spy = (ctx: CanvasRenderingContext2D): CanvasRenderingContext2D =>
      new Proxy(ctx, {
        get(target, prop) {
          if (prop === "drawImage") {
            return (...args: unknown[]) => {
              calls.drawImage++;
              return (target.drawImage as (...a: unknown[]) => void)(...args);
            };
          }
          if (prop === "fillRect") {
            return (x: number, y: number, w: number, h: number) => {
              if ((target as CanvasRenderingContext2D).fillStyle === "#000000") {
                calls.overlayAlphas.push((target as CanvasRenderingContext2D).globalAlpha);
              }
              return (target as CanvasRenderingContext2D).fillRect(x, y, w, h);
            };
          }
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
        },
        set(target, prop, value) {
          Reflect.set(target, prop, value, target);
          return true;
        },
      });

    const reef = makeReefTex();
    const { scene, offscreen } = makeScene({ "wall-reef": reef }, spy);
    const renderer = new RenderScene(scene as never, offscreen);
    renderer.drawWorld(wallPlayer, []);

    const cols = 320;
    // Repeats exercised: mid-close walls use more than one segment.
    expect(calls.drawImage).toBeGreaterThan(cols);
    // Repeat segments only: shading is baked into cached tile variants, so
    // no per-column overlay rects are painted in the textured path.
    expect(calls.drawImage).toBeLessThanOrEqual(3 * cols);
    expect(calls.overlayAlphas.length).toBe(0);
  });

  it("renders y-side faces darker than x-side faces at the same distance", () => {
    // Same 1.5-unit distance to the wall: (6.5,4.5) facing +x hits the
    // x-side interior cell, (2.5,2.5) facing -y hits the y-side border row.
    const side0 = makeScene({ "wall-reef": makeReefTex() });
    const side1 = makeScene({ "wall-reef": makeReefTex() });
    new RenderScene(side0.scene as never, side0.offscreen).drawWorld(
      { pos: { x: 6.5, y: 4.5 }, dir: 0 },
      [],
    );
    new RenderScene(side1.scene as never, side1.offscreen).drawWorld(
      { pos: { x: 2.5, y: 2.5 }, dir: -Math.PI / 2 },
      [],
    );
    const bandBrightness = (ctx: CanvasRenderingContext2D) => {
      const d = ctx.getImageData(160, 0, 1, 240).data;
      let sum = 0;
      let n = 0;
      for (let y = 30; y < 210; y++) {
        sum += d[y * 4] + d[y * 4 + 1] + d[y * 4 + 2];
        n++;
      }
      return sum / n;
    };
    expect(bandBrightness(side1.ctx)).toBeLessThan(bandBrightness(side0.ctx) * 0.9);
  });
});

describe("wall-reef tile asset", () => {
  it("is 256x256 with continuous opposite edges", async () => {
    const tile = await loadImage("public/sprites/wall-reef.png");
    expect(tile.width).toBe(256);
    expect(tile.height).toBe(256);
    const c = createCanvas(256, 256);
    const g = c.getContext("2d");
    g.drawImage(tile, 0, 0);
    const d = g.getImageData(0, 0, 256, 256).data;
    const at = (x: number, y: number) => (y * 256 + x) * 4;
    const meanDiff = (pairs: Array<[number, number]>) => {
      let sum = 0;
      for (const [i, j] of pairs) {
        sum +=
          (Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2])) /
          3;
      }
      return sum / pairs.length;
    };
    const vertical: Array<[number, number]> = [];
    const horizontal: Array<[number, number]> = [];
    for (let k = 0; k < 256; k++) {
      vertical.push([at(0, k), at(255, k)]);
      horizontal.push([at(k, 0), at(k, 255)]);
    }
    // Organic texture: edges must be close enough to read as continuous.
    expect(meanDiff(vertical)).toBeLessThan(40);
    expect(meanDiff(horizontal)).toBeLessThan(40);
  });
});
