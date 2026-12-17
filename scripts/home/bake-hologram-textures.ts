import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  computeBustPlacementRect,
  processBustImageBuffer,
} from "../../src/lib/home/bust-halftone-texture";

const ROOT = process.cwd();
const HOME_PUBLIC_DIR = path.join(ROOT, "public", "home");

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function sampleBilinearChannel(
  data: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  u: number,
  v: number,
  channelFn: (off: number) => number,
): number {
  const cu = clamp01(u);
  const cv = clamp01(v);
  // WebGL CLAMP_TO_EDGE + pixel center mapping
  const fx = cu * width - 0.5;
  const fy = cv * height - 0.5;
  const x0 = Math.max(0, Math.min(width - 1, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(height - 1, Math.floor(fy)));
  const x1 = Math.max(0, Math.min(width - 1, x0 + 1));
  const y1 = Math.max(0, Math.min(height - 1, y0 + 1));
  const tx = Math.max(0, Math.min(1, fx - x0));
  const ty = Math.max(0, Math.min(1, fy - y0));

  const v00 = channelFn((y0 * width + x0) * 4);
  const v10 = channelFn((y0 * width + x1) * 4);
  const v01 = channelFn((y1 * width + x0) * 4);
  const v11 = channelFn((y1 * width + x1) * 4);

  const a = v00 + (v10 - v00) * tx;
  const b = v01 + (v11 - v01) * tx;
  return a + (b - a) * ty;
}

function packRgbaChannels(
  srcRgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  isBust: boolean,
): Buffer {
  const count = width * height;
  const lumArr = new Float32Array(count);
  const alphaArr = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const off = i * 4;
    // Shader'daki getLuma(rgb) katsayıları ile birebir aynı
    lumArr[i] =
      (0.299 * srcRgba[off] + 0.587 * srcRgba[off + 1] + 0.114 * srcRgba[off + 2]) / 255;
    alphaArr[i] = isBust ? srcRgba[off + 3] / 255 : 1.0;
  }

  const out = Buffer.alloc(count * 4);
  const eps = 0.0028;

  const getLum = (off: number) => lumArr[off / 4];
  const getAlpha = (off: number) => alphaArr[off / 4];

  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const idx = y * width + x;
      const off = idx * 4;

      const lL = sampleBilinearChannel(srcRgba, width, height, u - eps, v, getLum);
      const lR = sampleBilinearChannel(srcRgba, width, height, u + eps, v, getLum);
      const lU = sampleBilinearChannel(srcRgba, width, height, u, v - eps, getLum);
      const lD = sampleBilinearChannel(srcRgba, width, height, u, v + eps, getLum);

      const edge = clamp01(Math.hypot(lR - lL, lD - lU) * 2.8);

      let silEdge = 0;
      if (isBust) {
        const aL = sampleBilinearChannel(srcRgba, width, height, u - eps, v, getAlpha);
        const aR = sampleBilinearChannel(srcRgba, width, height, u + eps, v, getAlpha);
        const aU = sampleBilinearChannel(srcRgba, width, height, u, v - eps, getAlpha);
        const aD = sampleBilinearChannel(srcRgba, width, height, u, v + eps, getAlpha);
        silEdge = clamp01(Math.hypot(aR - aL, aD - aU) * 1.75);
      }

      out[off] = Math.round(clamp01(lumArr[idx]) * 255);
      out[off + 1] = Math.round(edge * 255);
      out[off + 2] = Math.round(silEdge * 255);
      out[off + 3] = isBust ? srcRgba[off + 3] : 255;
    }
  }

  return out;
}

async function bakeBust(targetSize = 768) {
  const inputPath = path.join(HOME_PUBLIC_DIR, "philosopher-bust-extended.webp");
  const outPath = path.join(HOME_PUBLIC_DIR, "holo-bust-packed.webp");
  const meta = await sharp(inputPath).metadata();
  const rect = computeBustPlacementRect(meta.width || 1024, meta.height || 1024, targetSize, 0.965);

  const dw = Math.max(1, Math.round(rect.dw));
  const dh = Math.max(1, Math.round(rect.dh));
  const left = Math.max(0, Math.round(rect.dx));
  const top = Math.max(0, Math.round(rect.dy));

  const resizedBuf = await sharp(inputPath)
    .ensureAlpha()
    .resize(dw, dh, { kernel: "lanczos3", fit: "fill" })
    .png()
    .toBuffer();

  const { data: canvasRgba } = await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resizedBuf, left, top }])
    .raw()
    .toBuffer({ resolveWithObject: true });

  const processed = processBustImageBuffer(
    new Uint8ClampedArray(canvasRgba.buffer, canvasRgba.byteOffset, canvasRgba.byteLength),
    targetSize,
    targetSize,
  );

  const packed = packRgbaChannels(processed, targetSize, targetSize, true);

  await sharp(packed, {
    raw: { width: targetSize, height: targetSize, channels: 4 },
  })
    .webp({ lossless: true, effort: 6 })
    .toFile(outPath);

  const bytes = fs.statSync(outPath).size;
  console.log(`[bake] holo-bust-packed.webp (${targetSize}x${targetSize}) -> ${(bytes / 1024).toFixed(1)} KB`);
}

async function bakeArchitectural(srcFile: string, outFile: string, targetSize: number) {
  const inputPath = path.join(HOME_PUBLIC_DIR, srcFile);
  const outPath = path.join(HOME_PUBLIC_DIR, outFile);

  const { data: rgba } = await sharp(inputPath)
    .ensureAlpha()
    .resize(targetSize, targetSize, { kernel: "lanczos3", fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const packed = packRgbaChannels(rgba, targetSize, targetSize, false);

  await sharp(packed, {
    raw: { width: targetSize, height: targetSize, channels: 4 },
  })
    .webp({ lossless: true, effort: 6 })
    .toFile(outPath);

  const bytes = fs.statSync(outPath).size;
  console.log(`[bake] ${outFile} (${targetSize}x${targetSize}) -> ${(bytes / 1024).toFixed(1)} KB`);
}

async function main() {
  await bakeBust(768);
  await bakeArchitectural("holo-concrete-building.webp", "holo-building-packed.webp", 512);
  await bakeArchitectural("holo-sultanahmet-mosque.webp", "holo-mosque-packed.webp", 512);
}

main().catch((err) => {
  console.error("Doku paketleme hatası:", err);
  process.exit(1);
});
