/**
 * Deterministic procedural generator for the Phase 10 ocean sprites:
 *
 * - floor-sand.png      256x256 opaque, seamlessly tileable abyssal sand
 * - ceiling-water.png   256x256 opaque, seamlessly tileable water surface
 * - marine-snow.png      64x64  transparent soft glowing speck
 * - kelp.png            128x256 transparent kelp blades (anchored bottom)
 * - anemone.png         128x128 transparent glowing anemone
 *
 * The original pipeline called for nano banana images + chroma-key scripts;
 * the image API was unavailable, so every sprite is painted procedurally
 * with periodic functions (tiles wrap exactly on both axes).
 *
 * Usage: node scripts/generate-ocean-sprites.mjs [outDir]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";

const outDir = process.argv[2] ?? "public/sprites";
const TAU = Math.PI * 2;

/**
 * Small seeded PRNG (mulberry32) so regenerating produces the same art.
 *
 * @param {number} seed Seed value.
 * @returns {() => number} Generator returning floats in [0, 1).
 *
 * @example
 * ```js
 * const rnd = mulberry32(7);
 * rnd() // same value on every run
 * ```
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Paints one circle wrapped around the tile edges so the texture tiles. */
function wrappedCircle(ctx, size, x, y, r, paint) {
  for (const ox of [-size, 0, size]) {
    for (const oy of [-size, 0, size]) {
      const cx = x + ox;
      const cy = y + oy;
      if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      paint(cx, cy);
    }
  }
}

/** Paints the floor tile: abyssal sand with ripples and glowing pebbles. */
function makeFloorSand() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * TAU;
      const v = (y / size) * TAU;
      // All terms use integer harmonics -> exactly periodic on both axes.
      const ripple =
        Math.sin(u * 5 + Math.sin(v * 3) * 1.4) * 0.5 + Math.sin(v * 7 + Math.sin(u * 4) * 1.2) * 0.5;
      const patch =
        Math.sin(u * 2 + 1.3) * Math.cos(v * 3 + 0.4) * 0.5 + Math.sin((u + v) * 4) * 0.25;
      const o = (y * size + x) * 4;
      img.data[o] = Math.round(44 + ripple * 9 + patch * 10);
      img.data[o + 1] = Math.round(58 + ripple * 11 + patch * 12);
      img.data[o + 2] = Math.round(64 + ripple * 9 + patch * 16);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const rnd = mulberry32(101);
  // Dark rock pebbles.
  for (let i = 0; i < 80; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 1 + rnd() * 2.4;
    const tone = 34 + Math.round(rnd() * 26);
    wrappedCircle(ctx, size, x, y, r, () => {
      ctx.fillStyle = `rgba(${tone}, ${tone + 14}, ${tone + 20}, 0.85)`;
      ctx.fill();
    });
  }
  // Glowing cyan pebbles.
  for (let i = 0; i < 16; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 1.2 + rnd() * 1.8;
    wrappedCircle(ctx, size, x, y, r * 3.2, (cx, cy) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 3.2);
      g.addColorStop(0, "rgba(90, 220, 240, 0.28)");
      g.addColorStop(1, "rgba(90, 220, 240, 0)");
      ctx.fillStyle = g;
      ctx.fill();
    });
    wrappedCircle(ctx, size, x, y, r, () => {
      ctx.fillStyle = "rgba(150, 240, 250, 0.9)";
      ctx.fill();
    });
  }
  return canvas;
}

/** Paints the ceiling tile: water surface seen from below with caustics. */
function makeCeilingWater() {
  const size = 256;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * TAU;
      const v = (y / size) * TAU;
      // Caustic web: product of periodic waves, sharpened into bright ridges.
      const web =
        Math.sin(u * 3 + Math.sin(v * 2) * 1.1) * Math.sin(v * 4 + Math.sin(u * 3) * 0.9);
      const ridge = Math.max(0, web) ** 1.6;
      const swell = Math.sin(u * 2 + 0.6) * Math.cos(v * 2 + 1.1) * 0.5;
      const o = (y * size + x) * 4;
      img.data[o] = Math.round(16 + ridge * 34 + swell * 6);
      img.data[o + 1] = Math.round(40 + ridge * 62 + swell * 12);
      img.data[o + 2] = Math.round(62 + ridge * 66 + swell * 14);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Paints the marine snow speck: soft glowing halo, transparent corners. */
function makeMarineSnow() {
  const size = 64;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, "rgba(215, 245, 252, 0.95)");
  g.addColorStop(0.25, "rgba(170, 228, 242, 0.55)");
  g.addColorStop(1, "rgba(140, 210, 230, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Paints the kelp sprite: wavy blades anchored at the bottom edge. */
function makeKelp() {
  const w = 128;
  const h = 256;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  const rnd = mulberry32(303);
  const blades = [
    { x: 38, amp: 13, phase: 0.4, top: 14, width: 7 },
    { x: 62, amp: 17, phase: 2.1, top: 4, width: 8 },
    { x: 86, amp: 12, phase: 4.0, top: 30, width: 6 },
    { x: 52, amp: 9, phase: 5.3, top: 52, width: 5 },
  ];
  for (const blade of blades) {
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0 = bottom, 1 = tip
      const x = blade.x + Math.sin(t * 5.2 + blade.phase) * blade.amp * (0.2 + t * 0.8);
      const y = h - 2 - t * (h - 4 - blade.top);
      const r = blade.width * (1 - t * 0.72) + rnd() * 0.6;
      const g = Math.round(96 + t * 70);
      const b = Math.round(84 + t * 82);
      const rr = Math.round(40 + t * 34);
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(x + Math.cos(k * 2.1) * r * 0.35, y, r * 0.85, 0, TAU);
        ctx.fillStyle = `rgba(${rr}, ${g}, ${b}, 0.88)`;
        ctx.fill();
      }
      if (t > 0.86) {
        // Glowing cyan tip.
        ctx.beginPath();
        ctx.arc(x, y, r * 1.9, 0, TAU);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 1.9);
        glow.addColorStop(0, "rgba(110, 235, 250, 0.55)");
        glow.addColorStop(1, "rgba(110, 235, 250, 0)");
        ctx.fillStyle = glow;
        ctx.fill();
      }
    }
  }
  // Holdfast base.
  ctx.fillStyle = "rgba(26, 48, 44, 0.92)";
  ctx.beginPath();
  ctx.ellipse(62, h - 5, 34, 8, 0, 0, TAU);
  ctx.fill();
  return canvas;
}

/** Paints the anemone sprite: glowing tentacles over a dark base. */
function makeAnemone() {
  const size = 128;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const cx = size / 2;
  const baseY = size - 16;
  // Dark base mound.
  ctx.fillStyle = "rgba(22, 40, 52, 0.95)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 36, 16, 0, 0, TAU);
  ctx.fill();
  const tentacles = 15;
  for (let i = 0; i < tentacles; i++) {
    const a = -Math.PI / 2 + ((i / (tentacles - 1)) - 0.5) * 2.1;
    const len = 62 + (i % 3) * 11;
    const steps = 28;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const bend = Math.sin(t * 3.4 + i) * 10 * t;
      const x = cx + Math.cos(a) * len * t + bend;
      const y = baseY - 6 + Math.sin(a) * len * t;
      const r = 4.2 * (1 - t * 0.7) + 0.8;
      const rr = Math.round(160 + t * 95);
      const g = Math.round(92 + t * 130);
      const b = Math.round(118 + t * 130);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = `rgba(${rr}, ${g}, ${b}, ${0.9 - t * 0.25})`;
      ctx.fill();
      if (s === steps) {
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, TAU);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 7);
        glow.addColorStop(0, "rgba(190, 250, 255, 0.6)");
        glow.addColorStop(1, "rgba(190, 250, 255, 0)");
        ctx.fillStyle = glow;
        ctx.fill();
      }
    }
  }
  return canvas;
}

const outputs = [
  ["floor-sand.png", makeFloorSand],
  ["ceiling-water.png", makeCeilingWater],
  ["marine-snow.png", makeMarineSnow],
  ["kelp.png", makeKelp],
  ["anemone.png", makeAnemone],
];

await mkdir(outDir, { recursive: true });
for (const [name, make] of outputs) {
  const canvas = make();
  const path = `${outDir}/${name}`;
  await writeFile(path, canvas.toBuffer("image/png"));
  console.log(`written: ${path} (${canvas.width}x${canvas.height})`);
}
