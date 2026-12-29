/**
 * One-off: chroma-key the red-cat sprite (magenta -> transparent, RGB=0
 * under alpha 0) and normalize to 256x256 PNG.
 *
 * Usage: node scripts/process-red-cat.mjs <rawImage> <outPng>
 */
import { readFile, writeFile } from "node:fs/promises";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const [raw, out] = process.argv.slice(2);
if (!raw || !out) {
  console.error("usage: node scripts/process-red-cat.mjs <raw> <out.png>");
  process.exit(1);
}

const img = await loadImage(await readFile(raw));
const size = 256;
const canvas = createCanvas(size, size);
const ctx = canvas.getContext("2d");
// Fit inside 256x256 preserving aspect ratio, centered.
const scale = Math.min(size / img.width, size / img.height);
const w = img.width * scale;
const h = img.height * scale;
ctx.imageSmoothingEnabled = false;
ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);

const data = ctx.getImageData(0, 0, size, size);
const px = data.data;
for (let i = 0; i < px.length; i += 4) {
  const [r, g, b, a] = [px[i], px[i + 1], px[i + 2], px[i + 3]];
  const isMagenta = r > 170 && b > 170 && g < 100 && Math.abs(r - b) < 70;
  if (isMagenta) {
    px[i + 3] = 0;
  }
  if (px[i + 3] === 0) {
    px[i] = 0;
    px[i + 1] = 0;
    px[i + 2] = 0;
  } else if (a < 255 && isMagenta) {
    // (unreachable: covered above, kept for clarity)
  }
}
ctx.putImageData(data, 0, 0);
await writeFile(out, canvas.toBuffer("image/png"));
console.log(`written: ${out}`);
