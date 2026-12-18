import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import next from "next";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = process.cwd();
const POSTER_DIR = path.join(ROOT, "public", "home", "posters");
const MANIFEST_PATH = path.join(ROOT, "src", "lib", "home", "hologram-posters.generated.ts");

const SUBJECTS = ["bust", "building", "mosque"];
const ATMOSPHERES = ["crimson", "obsidian", "alabaster"];
const VARIANTS = [
  { name: "desktop", width: 1440, height: 900, dpr: 1, isMobile: false, maxKb: 80, avifQ: 40, webpQ: 65 },
  { name: "mobile", width: 390, height: 844, dpr: 1, isMobile: true, maxKb: 35, avifQ: 34, webpQ: 58 },
];

async function isServerReachable(url) {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

async function startLocalServerIfNeeded(port = 3005) {
  const externalUrl = process.env.POSTER_BASE_URL || `http://127.0.0.1:${port}`;
  if (await isServerReachable(externalUrl)) {
    return { baseUrl: externalUrl, close: async () => {} };
  }
  const app = next({
    dev: false,
    dir: ROOT,
    hostname: "127.0.0.1",
    port,
  });
  await app.prepare();
  const handle = app.getRequestHandler();
  const server = http.createServer((req, res) => handle(req, res));
  await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
  const addr = server.address();
  const resolvedUrl = `http://127.0.0.1:${addr.port}`;
  return {
    baseUrl: resolvedUrl,
    close: () => new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

async function main() {
  fs.mkdirSync(POSTER_DIR, { recursive: true });
  let browser = null;
  let serverHandle = null;

  try {
    serverHandle = await startLocalServerIfNeeded(3005);
    const baseUrl = serverHandle.baseUrl;

    const launchArgs =
      process.platform === "win32"
        ? ["--no-sandbox", "--use-gl=angle", "--use-angle=d3d11", "--ignore-gpu-blocklist"]
        : ["--no-sandbox", "--enable-webgl"];
    browser = await chromium.launch({
      headless: true,
      args: launchArgs,
    });

    const manifest = {};

    for (const variant of VARIANTS) {
      const context = await browser.newContext({
        viewport: { width: variant.width, height: variant.height },
        deviceScaleFactor: variant.dpr,
        isMobile: variant.isMobile,
        hasTouch: variant.isMobile,
      });

      const page = await context.newPage();

      for (const subject of SUBJECTS) {
        for (const atmosphere of ATMOSPHERES) {
          const url = `${baseUrl}/?subject=${subject}&atmosphere=${atmosphere}`;
          await page.goto(url, { waitUntil: "load", timeout: 45000 });

          // Tembel yükleme aktifse (sonraki fazlar), etkileşimli düğme varsa tetikle
          const activateBtn = page.locator('[data-testid="hologram-activate-btn"]');
          if (await activateBtn.count()) {
            await activateBtn.first().click().catch(() => {});
          }

          await page.waitForSelector(
            `[data-testid="hologram-canvas"][data-${subject}-ready="true"][data-dispersion="0.0000"]`,
            { timeout: 25000 },
          );
          // Renk geçişi ve morfun tamamen oturması için bekle
          await page.waitForTimeout(750);

          // Arka plan katmanlarını, CSS geçişlerini ve UI öğelerini gizle; yalnızca tuval şeffaf zeminle kalsın
          await page.addStyleTag({
            content: `
              *, *::before, *::after {
                transition: none !important;
                animation: none !important;
              }
              html, body, .hp-root, main#main-content, [data-testid="home-hero"], [data-testid="home-hero-visual"] {
                background: transparent !important;
                background-color: transparent !important;
                background-image: none !important;
                border-color: transparent !important;
                box-shadow: none !important;
              }
              [data-site-header],
              [data-testid="global-bottom-nav"],
              [data-testid="home-hero-poster"],
              [data-testid="home-hero"] > [aria-hidden="true"],
              [data-testid="home-hero"] > div:last-child {
                visibility: hidden !important;
                opacity: 0 !important;
              }
              [data-testid="home-hero"] button[aria-controls="command-palette-dialog"] {
                visibility: hidden !important;
                opacity: 0 !important;
              }
              [data-testid="hologram-canvas"] {
                opacity: 1 !important;
                visibility: visible !important;
              }
            `,
          });
          await page.waitForTimeout(80);

          const visualLocator = page.locator('[data-testid="hologram-canvas"]');
          const pngBuf = await visualLocator.screenshot({
            omitBackground: true,
            animations: "allow",
          });

          const meta = await sharp(pngBuf).metadata();
          const key = `${subject}-${atmosphere}`;
          const baseName = `${key}-${variant.name}`;
          const avifName = `${baseName}.avif`;
          const webpName = `${baseName}.webp`;

          const avifPath = path.join(POSTER_DIR, avifName);
          const webpPath = path.join(POSTER_DIR, webpName);

          await sharp(pngBuf).avif({ quality: variant.avifQ, effort: 6 }).toFile(avifPath);
          await sharp(pngBuf).webp({ quality: variant.webpQ, effort: 6, alphaQuality: 65 }).toFile(webpPath);

          const avifSize = fs.statSync(avifPath).size;
          const webpSize = fs.statSync(webpPath).size;

          if (!manifest[key]) manifest[key] = {};
          manifest[key][variant.name] = {
            avif: `/home/posters/${avifName}`,
            webp: `/home/posters/${webpName}`,
            width: meta.width ?? variant.width,
            height: meta.height ?? variant.height,
            avifBytes: avifSize,
            webpBytes: webpSize,
          };

          console.log(
            `[poster] ${baseName} (${meta.width}x${meta.height}) -> AVIF ${(avifSize / 1024).toFixed(1)} KB | WebP ${(webpSize / 1024).toFixed(1)} KB`,
          );
        }
      }

      await context.close();
    }

    const fileContent = `// Bu dosya scripts/home/generate-hologram-posters.mjs tarafından otomatik üretilmiştir.
import type { HologramAtmosphere, HologramSubject } from "@/lib/home/hologram-engine";

export interface HologramPosterVariant {
  avif: string;
  webp: string;
  width: number;
  height: number;
  avifBytes: number;
  webpBytes: number;
}

export interface HologramPosterEntry {
  desktop: HologramPosterVariant;
  mobile: HologramPosterVariant;
}

export type HologramPosterKey = \`\${HologramSubject}-\${HologramAtmosphere}\`;

export const HOLOGRAM_POSTERS: Record<HologramPosterKey, HologramPosterEntry> = ${JSON.stringify(manifest, null, 2)} as const;
`;

    fs.writeFileSync(MANIFEST_PATH, fileContent, "utf8");
    console.log(`Manifest yazıldı: ${MANIFEST_PATH}`);
  } catch (err) {
    console.error("Poster üretim hatası:", err);
    process.exitCode = 1;
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {}
    }
    if (serverHandle) {
      try {
        await serverHandle.close();
      } catch {}
    }
    process.exit(process.exitCode || 0);
  }
}

main();
