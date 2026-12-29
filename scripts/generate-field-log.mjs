/**
 * Deterministic procedural generator for the Phase 11 field-log sprite:
 *
 * - field-log.png  64x64 transparent glowing research data pad
 *
 * Same pipeline as generate-ocean-sprites.mjs (the image API stayed
 * unavailable, so the sprite is painted procedurally and reproducibly).
 *
 * Usage: node scripts/generate-field-log.mjs [outDir]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";

const outDir = process.argv[2] ?? "public/sprites";
const SIZE = 64;

/**
 * Draws the field log: a small abyssal data pad with a bioluminescent
 * cyan screen and rounded corners; everything outside the pad is fully
 * transparent so the renderer can billboard it over the floor.
 *
 * @returns {{ width: number, height: number }} Image metrics.
 *
 * @example
 * ```js
 * makeFieldLog() // writes public/sprites/field-log.png
 * ```
 */
function makeFieldLog() {
  const canvas = createCanvas(SIZE, SIZE);
  const ctx = canvas.getContext("2d");

  // Pad body: dark abyss plate with a soft glow ring.
  ctx.clearRect(0, 0, SIZE, SIZE);
  const glow = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 4, SIZE / 2, SIZE / 2, SIZE / 2 + 6);
  glow.addColorStop(0, "rgba(6, 182, 212, 0.35)");
  glow.addColorStop(1, "rgba(6, 182, 212, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Rounded pad chassis (roundRect + manual clip via the same path).
  const r = 7;
  const x0 = 8;
  const y0 = 14;
  const w = SIZE - 16;
  const h = SIZE - 24;
  /** Traces the rounded-rect path on the context (fill/stroke/clip). */
  const tracePad = () => {
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, r);
    ctx.closePath();
  };
  tracePad();
  ctx.fillStyle = "#0b1b2b";
  ctx.fill();
  tracePad();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(103, 232, 249, 0.9)";
  ctx.stroke();

  // Screen: cyan glow with scanlines of data.
  ctx.save();
  tracePad();
  ctx.clip();
  ctx.fillStyle = "rgba(14, 116, 144, 0.95)";
  ctx.fillRect(x0 + 4, y0 + 5, w - 8, h - 18);
  ctx.fillStyle = "rgba(165, 243, 252, 0.85)";
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x0 + 7, y0 + 9 + i * 5, 8 + ((i * 11) % 24), 2);
  }
  ctx.restore();

  // Base stand hint so it reads as sitting on the seafloor.
  ctx.fillStyle = "rgba(103, 232, 249, 0.5)";
  ctx.fillRect(SIZE / 2 - 8, y0 + h - 1, 16, 3);

  return canvas;
}

await mkdir(outDir, { recursive: true });
const canvas = makeFieldLog();
await writeFile(`${outDir}/field-log.png`, canvas.toBuffer("image/png"));
console.log(`field-log.png written to ${outDir} (${SIZE}x${SIZE})`);
