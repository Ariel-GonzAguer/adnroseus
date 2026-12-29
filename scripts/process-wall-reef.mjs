/**
 * One-off: normalize the reef wall tile to 256x256 PNG and soften the edges
 * so the texture tiles with no hard seam (linear cross-fade of a thin border
 * band against the opposite edge).
 *
 * Usage: node scripts/process-wall-reef.mjs <rawImage> <outPng>
 */
import { readFile, writeFile } from "node:fs/promises";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const [raw, out] = process.argv.slice(2);
if (!raw || !out) {
  console.error("usage: node scripts/process-wall-reef.mjs <raw> <out.png>");
  process.exit(1);
}

const img = await loadImage(await readFile(raw));
const size = 256;
const canvas = createCanvas(size, size);
const ctx = canvas.getContext("2d");
// Square textures stretch fine; fill the full tile.
ctx.drawImage(img, 0, 0, size, size);

// Edge cross-fade: the first `band` px of each edge blends linearly into the
// strip taken from the opposite edge, so left~right and top~bottom continue
// into each other when the tile repeats.
const data = ctx.getImageData(0, 0, size, size);
const px = data.data;
const at = (x, y) => (y * size + x) * 4;
const band = 16;
for (let y = 0; y < size; y++) {
  for (let x = 0; x < band; x++) {
    const t = (x + 1) / (band + 1);
    for (const [i, j] of [
      [at(x, y), at(size - band + x, y)],
      [at(y, x), at(y, size - band + x)],
    ]) {
      for (let c = 0; c < 3; c++) {
        px[i + c] = Math.round(px[i + c] * t + px[j + c] * (1 - t));
      }
    }
  }
}
ctx.putImageData(data, 0, 0);
await writeFile(out, canvas.toBuffer("image/png"));
console.log(`written: ${out}`);
