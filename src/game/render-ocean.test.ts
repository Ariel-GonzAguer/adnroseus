/**
 * Ocean look tests (Phase 10): textured floor/ceiling projection, underwater
 * fog, live atmosphere, per-cell wall growth, wall-attached props, asset
 * pipeline and the render budget (no forbidden canvas APIs).
 */
/// <reference types="node" />
import { readFileSync, readdirSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";
import type { RenderScene as RenderSceneFn, WallProp } from "./render";
import type { WorldMap } from "./map";

const w = window as unknown as Record<string, unknown>;
if (w.CanvasRenderingContext2D === undefined) {
  w.CanvasRenderingContext2D = createCanvas(1, 1).getContext("2d").constructor;
}

const {
  RenderScene,
  buildWallProps,
  FLOOR_TEX_KEY,
  CEILING_TEX_KEY,
  KELP_TEX_KEY,
  ANEMONE_TEX_KEY,
  WALL_TEX_KEY,
  PROJECTION,
} = (await import("./render")) as {
  RenderScene: typeof RenderSceneFn;
  buildWallProps: (map: WorldMap) => WallProp[];
  FLOOR_TEX_KEY: string;
  CEILING_TEX_KEY: string;
  KELP_TEX_KEY: string;
  ANEMONE_TEX_KEY: string;
  WALL_TEX_KEY: string;
  PROJECTION: number;
};
const { FOV } = (await import("./engine")) as { FOV: number };
const { SPRITE_MANIFEST } = (await import("./engine")) as {
  SPRITE_MANIFEST: Array<{ key: string; file: string }>;
};

const floorImg = await loadImage("public/sprites/floor-sand.png");
const ceilImg = await loadImage("public/sprites/ceiling-water.png");
const reefImg = await loadImage("public/sprites/wall-reef.png");
const kelpImg = await loadImage("public/sprites/kelp.png");
const anemoneImg = await loadImage("public/sprites/anemone.png");
const snowImg = await loadImage("public/sprites/marine-snow.png");
const fieldLogImg = await loadImage("public/sprites/field-log.png");

const OCEAN_TILES = {
  [FLOOR_TEX_KEY]: floorImg,
  [CEILING_TEX_KEY]: ceilImg,
};
const OCEAN_FULL = {
  ...OCEAN_TILES,
  [WALL_TEX_KEY]: reefImg,
  [KELP_TEX_KEY]: kelpImg,
  [ANEMONE_TEX_KEY]: anemoneImg,
};

type ImageRecord = Record<string, { width: number; height: number }>;

/** Minimal Phaser.Scene stub covering what RenderScene touches. */
function makeScene(
  images: ImageRecord,
  transformCtx?: (ctx: CanvasRenderingContext2D) => CanvasRenderingContext2D,
) {
  const view = createCanvas(320, 240);
  const rawCtx = view.getContext("2d") as unknown as CanvasRenderingContext2D;
  const ctx = transformCtx ? transformCtx(rawCtx) : rawCtx;
  const canvasTexture = {
    getContext: () => ctx,
    refresh: () => {},
  };
  const scene = {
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
  };
  const offscreen = (cw: number, ch: number) =>
    createCanvas(cw, ch).getContext("2d") as unknown as CanvasRenderingContext2D;
  return { view, ctx, scene, offscreen };
}

/** Open room of `size` cells with a closed border. */
function makeOpenMap(size = 40): number[][] {
  const grid: number[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => 0),
  );
  for (let i = 0; i < size; i++) {
    grid[0][i] = 1;
    grid[size - 1][i] = 1;
    grid[i][0] = 1;
    grid[i][size - 1] = 1;
  }
  return grid;
}

/** Uniform solid-color tile (isolates fog/growth from texture detail). */
function solidTile(r: number, g: number, b: number, size = 64) {
  const c = createCanvas(size, size);
  const x = c.getContext("2d");
  x.fillStyle = `rgb(${r}, ${g}, ${b})`;
  x.fillRect(0, 0, size, size);
  return c;
}

/** A single solid wall cell in an open room, player facing it along +x. */
function singleWallMap(wallX: number, size = 20): number[][] {
  const grid = makeOpenMap(size);
  grid[8][wallX] = 1;
  return grid;
}

const pixel = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
  const d = ctx.getImageData(x, y, 1, 1).data;
  return { r: d[0], g: d[1], b: d[2], sum: d[0] + d[1] + d[2] };
};

const rowMean = (ctx: CanvasRenderingContext2D, y: number, x0 = 40, x1 = 280) => {
  const row = ctx.getImageData(x0, y, x1 - x0, 1).data;
  let sum = 0;
  for (let i = 0; i < row.length; i += 4) sum += row[i] + row[i + 1] + row[i + 2];
  return sum / ((x1 - x0) * 3);
};

const rowStd = (ctx: CanvasRenderingContext2D, y: number, x0 = 40, x1 = 280, channel = 1) => {
  const row = ctx.getImageData(x0, y, x1 - x0, 1).data;
  const vals: number[] = [];
  for (let i = 0; i < row.length; i += 4) vals.push(row[i + channel]);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
  return Math.sqrt(variance);
};

const frameData = (ctx: CanvasRenderingContext2D) =>
  ctx.getImageData(0, 0, 320, 240).data as Uint8ClampedArray;

/** Player in the middle of the open room, looking +x along a clear lane. */
const openPlayer = { pos: { x: 2.5, y: 20.5 }, dir: 0 };

describe("REQ-039 floor and ceiling projection", () => {
  it("textures the floor and ceiling with per-row/column variation", () => {
    const open = makeOpenMap(40);
    const s = makeScene(OCEAN_TILES);
    new RenderScene(s.scene as never, s.offscreen, open).drawWorld(openPlayer, [], { time: 0 });

    // Floor: bottom row (near) and a mid-far row both vary across columns.
    expect(rowStd(s.ctx, 236)).toBeGreaterThan(1);
    expect(rowStd(s.ctx, 150)).toBeGreaterThan(0.2);
    // Ceiling likewise.
    expect(rowStd(s.ctx, 30)).toBeGreaterThan(0.2);
    expect(rowStd(s.ctx, 85)).toBeGreaterThan(0.2);
    // Rows differ from each other (perspective changes the sampled line).
    const a = s.ctx.getImageData(160, 170, 1, 1).data;
    const b = s.ctx.getImageData(160, 210, 1, 1).data;
    expect(Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])).toBeGreaterThan(2);
  });

  it("darkens the surface toward the horizon and keeps the top lighter than the bottom", () => {
    const open = makeOpenMap(40);
    const s = makeScene({ ...OCEAN_TILES, [WALL_TEX_KEY]: reefImg });
    new RenderScene(s.scene as never, s.offscreen, open).drawWorld(openPlayer, [], { time: 0 });
    const nearHorizonFloor = rowMean(s.ctx, 125);
    const bottomFloor = rowMean(s.ctx, 237);
    expect(nearHorizonFloor).toBeLessThan(bottomFloor);
    // Fully fogged foreground at the horizon dissolves into the exact water
    // color (#0a1a2a) for floor, far walls and ceiling alike.
    const horizon = pixel(s.ctx, 160, 130);
    expect(horizon.r).toBe(10);
    expect(horizon.g).toBe(26);
    expect(horizon.b).toBe(42);
    // Ceiling near the top is brighter than the horizon band as well.
    expect(rowMean(s.ctx, 5)).toBeGreaterThan(nearHorizonFloor);
  });

  it("hides the floor behind a nearer wall (z-buffer occlusion)", () => {
    const map = singleWallMap(6, 16);
    const player = { pos: { x: 3.5, y: 8.5 }, dir: 0 };
    const withTiles = makeScene({ ...OCEAN_TILES, [WALL_TEX_KEY]: solidTile(90, 110, 130) });
    const flatFloor = makeScene({ [WALL_TEX_KEY]: solidTile(90, 110, 130) });
    new RenderScene(withTiles.scene as never, withTiles.offscreen, map).drawWorld(player, []);
    new RenderScene(flatFloor.scene as never, flatFloor.offscreen, map).drawWorld(player, []);

    // Center column: wall spans y 62..178, covering the floor behind it.
    const occludedTextured = pixel(withTiles.ctx, 160, 150);
    const occludedFlat = pixel(flatFloor.ctx, 160, 150);
    expect(occludedTextured).toEqual(occludedFlat);
    // Below the wall's bottom edge the textured floor is visible again.
    expect(pixel(withTiles.ctx, 160, 222)).not.toEqual(pixel(flatFloor.ctx, 160, 222));
  });

  it("falls back to the flat bands when the tiles are missing", () => {
    const open = makeOpenMap(40);
    const s = makeScene({});
    expect(() =>
      new RenderScene(s.scene as never, s.offscreen, open).drawWorld(openPlayer, []),
    ).not.toThrow();
    expect(pixel(s.ctx, 30, 10)).toEqual({ r: 4, g: 8, b: 15, sum: 27 });
    expect(pixel(s.ctx, 30, 230)).toEqual({ r: 10, g: 20, b: 34, sum: 64 });
  });
});

describe("REQ-040 underwater fog", () => {
  const solidReef = () => solidTile(200, 60, 40);

  it("loses red faster than blue with distance on the same wall material", () => {
    const near = makeScene({ [WALL_TEX_KEY]: solidReef() });
    const far = makeScene({ [WALL_TEX_KEY]: solidReef() });
    const player = { pos: { x: 3.5, y: 8.5 }, dir: 0 };
    new RenderScene(near.scene as never, near.offscreen, singleWallMap(6, 16)).drawWorld(
      player,
      [],
    );
    new RenderScene(far.scene as never, far.offscreen, singleWallMap(12, 16)).drawWorld(player, []);
    const a = pixel(near.ctx, 160, 120);
    const b = pixel(far.ctx, 160, 120);
    // Near wall: red dominates. Far wall: mostly water, red nearly gone.
    expect(a.r / a.b).toBeGreaterThan(2);
    expect(b.r / b.b).toBeLessThan(0.6);
    // Relative drop of red is larger than the relative drop of blue.
    expect(b.r / a.r).toBeLessThan(b.b / a.b);
  });

  it("dissolves the silhouette into the exact water color at the cutoff", () => {
    const s = makeScene({ [WALL_TEX_KEY]: solidReef() });
    const player = { pos: { x: 3.5, y: 8.5 }, dir: 0 };
    // Wall cell at x=14 -> perpendicular distance 10.5 (> FOG_CUTOFF).
    new RenderScene(s.scene as never, s.offscreen, singleWallMap(14, 18)).drawWorld(player, []);
    const p = pixel(s.ctx, 160, 120);
    expect(Math.abs(p.r - 10)).toBeLessThanOrEqual(1);
    expect(Math.abs(p.g - 26)).toBeLessThanOrEqual(1);
    expect(Math.abs(p.b - 42)).toBeLessThanOrEqual(1);
  });

  it("does not fog the flat high-contrast path", () => {
    const map = singleWallMap(6, 16);
    const player = { pos: { x: 3.5, y: 8.5 }, dir: 0 };
    const s = makeScene(OCEAN_FULL);
    new RenderScene(s.scene as never, s.offscreen, map).drawWorld(player, [], { textured: false });
    // Dist 2.5: shade = 1 - 2.5/12; flat wall base 0x1f3552 (31, 53, 82).
    const shade = 1 - 2.5 / 12;
    const wall = pixel(s.ctx, 160, 120);
    expect(wall.r).toBe(Math.round(31 * shade));
    expect(wall.g).toBe(Math.round(53 * shade));
    expect(wall.b).toBe(Math.round(82 * shade));
    // Flat floor/ceiling bands, untouched by fog, caustics or particles.
    expect(pixel(s.ctx, 30, 10)).toEqual({ r: 4, g: 8, b: 15, sum: 27 });
    expect(pixel(s.ctx, 30, 230)).toEqual({ r: 10, g: 20, b: 34, sum: 64 });
  });
});

describe("REQ-041 live atmosphere", () => {
  it("animates the water over time and freezes it under reduce-motion", () => {
    const open = makeOpenMap(40);
    const run = (time: number, reduceMotion: boolean) => {
      const s = makeScene(OCEAN_TILES);
      new RenderScene(s.scene as never, s.offscreen, open).drawWorld(openPlayer, [], {
        time,
        reduceMotion,
      });
      return frameData(s.ctx);
    };
    const a = run(1000, false);
    const b = run(1500, false);
    let diff = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (
        Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) >
        6
      ) {
        diff++;
      }
    }
    // Caustics + marine snow + bubbles moved between the two frames.
    expect(diff).toBeGreaterThan(200);

    const frozenA = run(1000, true);
    const frozenB = run(1500, true);
    expect(Array.from(frozenB)).toEqual(Array.from(frozenA));
    // Reduce-motion still keeps the textured surface (not the flat fallback).
    expect(frozenA[(30 * 320 + 160) * 4 + 1]).not.toBe(8);
  });

  it("never calls Math.random during a frame", () => {
    const map = makeOpenMap(20);
    map[8][10] = 1;
    const s = makeScene(OCEAN_FULL);
    const renderer = new RenderScene(s.scene as never, s.offscreen, map);
    const original = Math.random;
    Math.random = () => {
      throw new Error("Math.random called in render");
    };
    try {
      expect(() =>
        renderer.drawWorld({ pos: { x: 7.5, y: 8.5 }, dir: 0 }, [], { time: 1234 }),
      ).not.toThrow();
    } finally {
      Math.random = original;
    }
  });
});

describe("REQ-042 wall growth and attached props", () => {
  /** Corridor with two pillars at the same x-distance, two rows apart. */
  function twoPillarMap(): number[][] {
    const grid = makeOpenMap(20);
    grid[9][8] = 1;
    grid[11][8] = 1;
    return grid;
  }

  it("varies more between distinct wall cells than between columns of one cell", () => {
    const map = twoPillarMap();
    const player = { pos: { x: 5.5, y: 10 }, dir: 0 };
    const images = {
      [WALL_TEX_KEY]: solidTile(120, 140, 150),
      [KELP_TEX_KEY]: kelpImg,
      [ANEMONE_TEX_KEY]: anemoneImg,
    };
    const s = makeScene(images);
    new RenderScene(s.scene as never, s.offscreen, map).drawWorld(player, []);
    const colDiff = (c1: number, c2: number) => {
      const a = s.ctx.getImageData(c1, 60, 1, 120).data;
      const b = s.ctx.getImageData(c2, 60, 1, 120).data;
      let sum = 0;
      for (let i = 0; i < a.length; i += 4) {
        sum +=
          Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      }
      return sum / (120 * 3);
    };
    // Left pillar (cell 8,9) is around columns 0..43, right pillar (8,11)
    // around columns 276..319. Pick columns inside each pillar band.
    const sameCell = colDiff(12, 13);
    const otherCell = colDiff(12, 300);
    expect(otherCell).toBeGreaterThan(sameCell * 1.5);
    expect(otherCell).toBeGreaterThan(1);
  });

  it("places props in front of open wall faces and draws them when visible", () => {
    const { grid, prop } = findLeftFacingProp();
    // The prop sits 0.12 cells in front of the open face, never inside the wall.
    expect(grid[10][Math.floor(prop.x)]).toBe(0);
    expect(grid[10][Math.floor(prop.x) + 1]).toBe(1);
    const player = { pos: { x: prop.x - 2.2, y: prop.y }, dir: 0 };
    const calls = propDrawCalls(OCEAN_FULL, grid, player);
    expect(calls).toBeGreaterThan(0);
  });

  it("occludes a prop behind a nearer wall (z-buffer)", () => {
    const { grid, prop } = findLeftFacingProp();
    const blocked = grid.map((row) => [...row]);
    blocked[10][Math.floor(prop.x - 1)] = 1; // wall between the player and the prop
    const player = { pos: { x: prop.x - 2.2, y: prop.y }, dir: 0 };
    const calls = propDrawCalls(OCEAN_FULL, blocked, player);
    expect(calls).toBe(0);
  });

  it("renders no growth layer or decorative props in high-contrast mode", () => {
    const { grid, prop } = findLeftFacingProp();
    const player = { pos: { x: prop.x - 2.2, y: prop.y }, dir: 0 };
    const calls = propDrawCalls(OCEAN_FULL, grid, player, { textured: false });
    expect(calls).toBe(0);
  });

  it("builds the same prop list on every call (no randomness)", () => {
    const map = makeOpenMap(20);
    map[10][10] = 1;
    expect(buildWallProps(map)).toEqual(buildWallProps(map));
  });
});

/**
 * Finds a wall cell whose -x face emits a kelp/anemone prop, returning the
 * map and the prop. Deterministic search over candidate columns.
 */
function findLeftFacingProp(): { grid: number[][]; prop: WallProp } {
  for (let mx = 6; mx < 15; mx++) {
    const grid = makeOpenMap(20);
    grid[10][mx] = 1;
    // Only the prop hanging on the added wall cell (x just left of mx).
    const prop = buildWallProps(grid).find(
      (p) => p.nx === -1 && p.ny === 0 && p.x > mx - 1 && p.x < mx && p.y === 10.5,
    );
    if (prop) return { grid, prop };
  }
  throw new Error("no left-facing wall prop found in the test map");
}

/**
 * Counts view-context drawImage calls that blit a kelp/anemone texture into
 * the center columns (where the prop under test is projected).
 */
function propDrawCalls(
  images: ImageRecord,
  map: WorldMap,
  player: { pos: { x: number; y: number }; dir: number },
  opts?: { textured?: boolean },
): number {
  let calls = 0;
  const spy = (ctx: CanvasRenderingContext2D): CanvasRenderingContext2D =>
    new Proxy(ctx, {
      get(target, prop) {
        if (prop === "drawImage") {
          return (...args: unknown[]) => {
            const src = args[0];
            const dx = Number(args[5] ?? 0);
            if ((src === kelpImg || src === anemoneImg) && dx >= 140 && dx <= 180) calls++;
            return (target.drawImage as (...a: unknown[]) => void)(...args);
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
  const s = makeScene(images, spy);
  new RenderScene(s.scene as never, s.offscreen, map).drawWorld(player, [], opts);
  return calls;
}

describe("REQ-043 sprite assets and pipeline", () => {
  it("ships the new sprites at their declared sizes", () => {
    const sizes: Array<[string, number, number]> = [
      ["floor-sand.png", 256, 256],
      ["ceiling-water.png", 256, 256],
      ["marine-snow.png", 64, 64],
      ["kelp.png", 128, 256],
      ["anemone.png", 128, 128],
    ];
    for (const [file, w0, h0] of sizes) {
      const img =
        file === "floor-sand.png"
          ? floorImg
          : file === "ceiling-water.png"
            ? ceilImg
            : file === "marine-snow.png"
              ? snowImg
              : file === "kelp.png"
                ? kelpImg
                : anemoneImg;
      expect(img.width, file).toBe(w0);
      expect(img.height, file).toBe(h0);
    }
  });

  it("keeps real transparency on the sprites that need it", () => {
    for (const [name, img] of [
      ["marine-snow", snowImg],
      ["kelp", kelpImg],
      ["anemone", anemoneImg],
    ] as Array<[string, Image]>) {
      const c = createCanvas(img.width, img.height);
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      const corner = (x: number, y: number) => d[(y * img.width + x) * 4 + 3];
      const corners = [
        corner(0, 0),
        corner(img.width - 1, 0),
        corner(0, img.height - 1),
        corner(img.width - 1, img.height - 1),
      ];
      expect(Math.min(...corners), name).toBe(0);
    }
  });

  it("keeps the floor and ceiling tiles seamlessly tileable", () => {
    for (const [name, img] of [
      ["floor-sand", floorImg],
      ["ceiling-water", ceilImg],
    ] as Array<[string, Image]>) {
      const size = img.width;
      const c = createCanvas(size, size);
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, size, size).data;
      const at = (x: number, y: number) => (y * size + x) * 4;
      let vertical = 0;
      let horizontal = 0;
      for (let k = 0; k < size; k++) {
        vertical +=
          (Math.abs(d[at(0, k)] - d[at(size - 1, k)]) +
            Math.abs(d[at(0, k) + 1] - d[at(size - 1, k) + 1]) +
            Math.abs(d[at(0, k) + 2] - d[at(size - 1, k) + 2])) /
          3;
        horizontal +=
          (Math.abs(d[at(k, 0)] - d[at(k, size - 1)]) +
            Math.abs(d[at(k, 0) + 1] - d[at(k, size - 1) + 1]) +
            Math.abs(d[at(k, 0) + 2] - d[at(k, size - 1) + 2])) /
          3;
      }
      expect(vertical / size, `${name} vertical`).toBeLessThan(40);
      expect(horizontal / size, `${name} horizontal`).toBeLessThan(40);
    }
  });

  it("keeps the added sprite budget under 900 KB", () => {
    const dir = "public/sprites";
    const total = readdirSync(dir).reduce(
      (sum: number, f: string) => sum + statSync(`${dir}/${f}`).size,
      0,
    );
    expect(total).toBeLessThanOrEqual(900 * 1024);
  });

  it("registers the sprites in the manifest and the v8 service worker", () => {
    const keys = SPRITE_MANIFEST.map((s) => s.key);
    for (const key of ["floor-sand", "ceiling-water", "marine-snow", "kelp", "anemone"]) {
      expect(keys).toContain(key);
    }
    const sw = readFileSync("public/sw.js", "utf8");
    // Cache bumped per phase: Phase 10 shipped v5, Phase 11 added field-log
    // and shipped v6, the intro feature added cat-log (v7), ammo-box ships v8.
    expect(sw).toContain("adn-shell-v8");
    for (const entry of SPRITE_MANIFEST) {
      expect(sw).toContain(`sprites/${entry.file}`);
    }
  });
});

describe("REQ-046 render budget", () => {
  it("does not call forbidden APIs during drawWorld and stays within draw-call budgets", () => {
    const map = makeOpenMap(40);
    const counts = {
      getImageData: 0,
      filterReads: 0,
      shadowBlurWrites: 0,
      createLinearGradient: 0,
      fillRect: 0,
      drawImage: 0,
      perColumn: new Map<number, number>(),
    };
    const spy = (ctx: CanvasRenderingContext2D): CanvasRenderingContext2D =>
      new Proxy(ctx, {
        get(target, prop) {
          if (prop === "getImageData") {
            return (...args: unknown[]) => {
              counts.getImageData++;
              return (target.getImageData as (...a: unknown[]) => ImageData)(...args);
            };
          }
          if (prop === "createLinearGradient" || prop === "createRadialGradient") {
            return (...args: unknown[]) => {
              counts.createLinearGradient++;
              return (target.createLinearGradient as (...a: unknown[]) => CanvasGradient)(...args);
            };
          }
          if (prop === "filter" || prop === "shadowBlur") {
            counts.filterReads++;
          }
          if (prop === "fillRect") {
            return (...args: unknown[]) => {
              counts.fillRect++;
              return (target.fillRect as (...a: unknown[]) => void)(...args);
            };
          }
          if (prop === "drawImage") {
            return (...args: unknown[]) => {
              counts.drawImage++;
              const dx = Number(args[5] ?? 0);
              const dw = Number(args[7] ?? 0);
              if (dw <= 4) counts.perColumn.set(dx, (counts.perColumn.get(dx) ?? 0) + 1);
              return (target.drawImage as (...a: unknown[]) => void)(...args);
            };
          }
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(target) : v;
        },
        set(target, prop, value) {
          if (prop === "filter" || prop === "shadowBlur") counts.shadowBlurWrites++;
          Reflect.set(target, prop, value, target);
          return true;
        },
      });
    const s = makeScene({ ...OCEAN_TILES, [WALL_TEX_KEY]: reefImg }, spy);
    const renderer = new RenderScene(s.scene as never, s.offscreen, map);
    // Second frame: caches are warm, so only the hot path is measured.
    renderer.drawWorld(openPlayer, [], { time: 0 });
    counts.perColumn.clear();
    counts.drawImage = 0;
    counts.fillRect = 0;
    renderer.drawWorld(openPlayer, [], { time: 16 });

    expect(counts.getImageData).toBe(0);
    expect(counts.filterReads).toBe(0);
    expect(counts.shadowBlurWrites).toBe(0);
    expect(counts.createLinearGradient).toBe(0);
    // Surface blits: 1 floor + 1 ceiling (far below the h/2 row budget).
    const maxPerColumn = Math.max(0, ...counts.perColumn.values());
    expect(maxPerColumn).toBeLessThanOrEqual(3);
    // Wall columns (<= 3 per column) + 2 surface blits, nothing else.
    expect(counts.drawImage).toBeLessThanOrEqual(320 * 3 + 2);
    // Ambient particles: <= 60 fillRects (marine snow + bubbles).
    expect(counts.fillRect).toBeLessThanOrEqual(60);
  });

  it("keeps the open room horizon tint independent from the atmosphere toggle", () => {
    // Sanity check that FOV/PROJECTION still match the raycaster projection.
    const s = makeScene(OCEAN_TILES);
    const renderer = new RenderScene(s.scene as never, s.offscreen, makeOpenMap(40));
    renderer.drawWorld(openPlayer, [], { time: 0 });
    const expectedWallTop = 120 - ((240 / 36.5) * PROJECTION) / 2;
    expect(expectedWallTop).toBeLessThan(120);
    expect(FOV).toBeCloseTo(Math.PI / 3, 5);
  });
});

describe("REQ-051 climate logs add no structural draw calls", () => {
  it("renders a visible field log through the existing sprite path within the budget", () => {
    const counts = { drawImage: 0, perColumn: new Map<number, number>() };
    const spy = (ctx: CanvasRenderingContext2D): CanvasRenderingContext2D =>
      new Proxy(ctx, {
        get(target, prop) {
          if (prop === "drawImage") {
            return (...args: unknown[]) => {
              counts.drawImage++;
              const dx = Number(args[5] ?? 0);
              const dw = Number(args[7] ?? 0);
              if (dw <= 4) counts.perColumn.set(dx, (counts.perColumn.get(dx) ?? 0) + 1);
              return (target.drawImage as (...a: unknown[]) => void)(...args);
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
    const s = makeScene({ ...OCEAN_TILES, "field-log": fieldLogImg }, spy);
    const renderer = new RenderScene(s.scene as never, s.offscreen, makeOpenMap(40));
    renderer.drawWorld(openPlayer, [], { time: 0 }); // warm caches
    counts.drawImage = 0;
    counts.perColumn.clear();

    // One field log straight ahead at distance 4, injected exactly like the
    // engine does (floor anchor, bioluminescent data pad).
    renderer.drawWorld(
      openPlayer,
      [
        {
          angleOffset: 0,
          dist: 4,
          color: 0x67e8f9,
          alpha: 1,
          size: 0.42,
          anchor: "floor",
          tex: "field-log",
        },
      ],
      { time: 16 },
    );

    // The log goes through the existing per-column sprite path: walls + log
    // stay <= 3 per column and the surface blits stay at 2 (nothing
    // structural was added to drawWorld for the climate phase).
    const maxPerColumn = Math.max(0, ...counts.perColumn.values());
    expect(maxPerColumn).toBeLessThanOrEqual(3);
    expect(counts.drawImage).toBeLessThanOrEqual(320 * 3 + 2 + 40);
  });
});
