/**
 * Tests for the billboard sprite rendering: source slicing stays inside
 * texture bounds, and the canvas render path composites the real PNG
 * billboards (transparent background, organism pixels on screen).
 */
import { describe, expect, it } from "vitest";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { spriteSlice as spriteSliceFn, RenderScene as RenderSceneFn } from "./render";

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
const { spriteSlice, RenderScene } = (await import("./render")) as {
  spriteSlice: typeof spriteSliceFn;
  RenderScene: typeof RenderSceneFn;
};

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
function makeScene(images: Record<string, { width: number; height: number }>) {
  const view = createCanvas(320, 240);
  const ctx = view.getContext("2d");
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
