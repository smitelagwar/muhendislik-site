import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import zlib from "node:zlib";

const ROOT = process.cwd();
const NEXT_DIR = path.join(ROOT, ".next");
const OUT_FILE = path.join(ROOT, ".data", "home-bundle.json");
const ASSERT_MODE = process.argv.includes("--assert");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function loadPageManifest() {
  const manifestPath = path.join(NEXT_DIR, "server", "app", "page_client-reference-manifest.js");
  const code = fs.readFileSync(manifestPath, "utf8");
  const sandbox = { globalThis: {} };
  vm.runInNewContext(code, sandbox);
  return sandbox.globalThis.__RSC_MANIFEST?.["/page"] ?? null;
}

function measureAsset(relNextPath) {
  const normalized = relNextPath.replace(/^\/?_next\//, "").replace(/^\/+/, "");
  const fullPath = path.join(NEXT_DIR, normalized);
  if (!fs.existsSync(fullPath)) {
    return { path: normalized, exists: false, rawBytes: 0, brotliBytes: 0 };
  }
  const buf = fs.readFileSync(fullPath);
  const brotli = zlib.brotliCompressSync(buf, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 },
  });
  return {
    path: normalized,
    exists: true,
    rawBytes: buf.length,
    brotliBytes: brotli.length,
  };
}

function parseHomeHtml(htmlPath) {
  const html = fs.readFileSync(htmlPath, "utf8");
  const scripts = [];
  const noModuleScripts = [];
  const stylesheets = [];
  const fontPreloads = [];
  const preloads = [];

  for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
    const attrs = match[1];
    const src = attrs.match(/src="([^"]+)"/i)?.[1];
    if (!src) continue;
    if (/\bnoModule\b/i.test(attrs)) {
      noModuleScripts.push(src);
    } else {
      scripts.push(src);
    }
  }
  for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
    const attrs = match[1];
    const rel = attrs.match(/rel="([^"]+)"/i)?.[1] ?? "";
    const href = attrs.match(/href="([^"]+)"/i)?.[1] ?? "";
    const asAttr = attrs.match(/as="([^"]+)"/i)?.[1] ?? "";
    if (!href) continue;
    if (rel === "stylesheet") {
      stylesheets.push(href);
    } else if (rel === "preload") {
      preloads.push({ href, as: asAttr });
      if (asAttr === "font" || /\.(woff2?|ttf|otf)(\?|$)/i.test(href)) {
        fontPreloads.push(href);
      }
    }
  }

  // Flight payload içindeki chunk referansları
  const flightText = html;
  const threeChunkMarkers = [];
  for (const s of scripts) {
    const m = measureAsset(s);
    if (m.exists) {
      const content = fs.readFileSync(path.join(NEXT_DIR, m.path), "utf8");
      if (content.includes("WebGLRenderer") || content.includes("THREE.ShaderMaterial") || content.includes("BufferGeometry")) {
        threeChunkMarkers.push({ path: m.path, rawBytes: m.rawBytes, brotliBytes: m.brotliBytes, marker: "three.js" });
      }
      if (content.includes("sampleSubject") || content.includes("createHalftoneSpringField")) {
        threeChunkMarkers.push({ path: m.path, rawBytes: m.rawBytes, brotliBytes: m.brotliBytes, marker: "hologram" });
      }
    }
  }

  return {
    htmlBytes: Buffer.byteLength(html, "utf8"),
    scripts: [...new Set(scripts)],
    noModuleScripts: [...new Set(noModuleScripts)],
    stylesheets: [...new Set(stylesheets)],
    fontPreloads: [...new Set(fontPreloads)],
    preloads,
    threeChunkMarkers,
    hasFlightPayloads: flightText.includes("__next_f"),
  };
}

function collectManifestAssets(buildManifest, rscManifest) {
  const jsSet = new Set();
  const cssSet = new Set();

  for (const f of buildManifest.rootMainFiles ?? []) jsSet.add(f);

  const clientModules = rscManifest?.clientModules ?? {};
  for (const [modId, modInfo] of Object.entries(clientModules)) {
    const isHomeOrLayoutModule =
      modId.includes("\\src\\app\\layout.tsx") ||
      modId.includes("/src/app/layout.tsx") ||
      modId.includes("\\src\\app\\page.tsx") ||
      modId.includes("/src/app/page.tsx") ||
      modId.includes("\\src\\components\\home\\") ||
      modId.includes("/src/components/home/") ||
      modId.includes("\\src\\components\\site-") ||
      modId.includes("/src/components/site-") ||
      modId.includes("\\src\\components\\theme-provider") ||
      modId.includes("/src/components/theme-provider") ||
      modId.includes("\\src\\components\\toast-provider") ||
      modId.includes("/src/components/toast-provider") ||
      modId.includes("font\\google\\target.css") ||
      modId.includes("font/google/target.css") ||
      modId.includes("font\\local\\target.css") ||
      modId.includes("font/local/target.css");

    if (isHomeOrLayoutModule && Array.isArray(modInfo?.chunks)) {
      for (const c of modInfo.chunks) {
        if (typeof c === "string" && c.endsWith(".js")) {
          jsSet.add(c);
        }
      }
    }
  }

  const entryCSSFiles = rscManifest?.entryCSSFiles ?? {};
  for (const [entryKey, list] of Object.entries(entryCSSFiles)) {
    if (
      (entryKey.endsWith("\\app\\layout") ||
        entryKey.endsWith("/app/layout") ||
        entryKey.endsWith("\\app\\page") ||
        entryKey.endsWith("/app/page")) &&
      Array.isArray(list)
    ) {
      for (const item of list) {
        if (item?.path) cssSet.add(item.path);
      }
    }
  }

  return { jsFiles: [...jsSet], cssFiles: [...cssSet] };
}

function main() {
  if (!fs.existsSync(NEXT_DIR)) {
    console.error(".next dizini bulunamadı. Önce npm run build çalıştırın.");
    process.exit(1);
  }

  const buildManifest = readJson(path.join(NEXT_DIR, "build-manifest.json"));
  const rscManifest = loadPageManifest();
  const htmlPath = path.join(NEXT_DIR, "server", "app", "index.html");
  const htmlInfo = fs.existsSync(htmlPath) ? parseHomeHtml(htmlPath) : null;
  const manifestAssets = collectManifestAssets(buildManifest, rscManifest);

  const htmlJsList = (htmlInfo?.scripts ?? []).map(measureAsset);
  const noModuleJsList = (htmlInfo?.noModuleScripts ?? []).map(measureAsset);
  const manifestJsList = manifestAssets.jsFiles.map(measureAsset);

  // İlk yüklemede modern tarayıcıların indirdiği gerçek JS (noModule polyfills hariç)
  const initialJsMap = new Map();
  for (const item of [...htmlJsList, ...manifestJsList]) {
    if (!initialJsMap.has(item.path)) initialJsMap.set(item.path, item);
  }
  const initialJs = [...initialJsMap.values()].sort((a, b) => b.rawBytes - a.rawBytes);

  const cssPaths = [...new Set([...(htmlInfo?.stylesheets ?? []).map((s) => s.replace(/^\/?_next\//, "")), ...manifestAssets.cssFiles])];
  const cssAssets = cssPaths.map(measureAsset).sort((a, b) => b.rawBytes - a.rawBytes);

  const totalJsRaw = initialJs.reduce((acc, x) => acc + x.rawBytes, 0);
  const totalJsBrotli = initialJs.reduce((acc, x) => acc + x.brotliBytes, 0);
  const htmlJsRaw = htmlJsList.reduce((acc, x) => acc + x.rawBytes, 0);
  const htmlJsBrotli = htmlJsList.reduce((acc, x) => acc + x.brotliBytes, 0);
  const noModuleRaw = noModuleJsList.reduce((acc, x) => acc + x.rawBytes, 0);
  const noModuleBrotli = noModuleJsList.reduce((acc, x) => acc + x.brotliBytes, 0);
  const totalCssRaw = cssAssets.reduce((acc, x) => acc + x.rawBytes, 0);
  const totalCssBrotli = cssAssets.reduce((acc, x) => acc + x.brotliBytes, 0);

  const report = {
    timestamp: new Date().toISOString(),
    htmlBytes: htmlInfo?.htmlBytes ?? 0,
    scriptTagCount: htmlInfo?.scripts.length ?? 0,
    noModuleScriptCount: htmlInfo?.noModuleScripts.length ?? 0,
    fontPreloadCount: htmlInfo?.fontPreloads.length ?? 0,
    fontPreloads: htmlInfo?.fontPreloads ?? [],
    cssFileCount: cssAssets.length,
    totals: {
      htmlScriptsRawBytes: htmlJsRaw,
      htmlScriptsBrotliBytes: htmlJsBrotli,
      initialManifestPlusHtmlRawBytes: totalJsRaw,
      initialManifestPlusHtmlBrotliBytes: totalJsBrotli,
      legacyNoModulePolyfillsRawBytes: noModuleRaw,
      legacyNoModulePolyfillsBrotliBytes: noModuleBrotli,
      cssRawBytes: totalCssRaw,
      cssBrotliBytes: totalCssBrotli,
    },
    initialJs,
    legacyNoModulePolyfills: noModuleJsList,
    htmlScripts: htmlJsList.sort((a, b) => b.rawBytes - a.rawBytes),
    cssAssets,
    threeOrHologramInInitialHtml: htmlInfo?.threeChunkMarkers ?? [],
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(report, null, 2), "utf8");

  console.log("=== Anasayfa Paket Ölçümü ===");
  console.log(`HTML: ${report.htmlBytes} B | <script> (modern): ${report.scriptTagCount} (+${report.noModuleScriptCount} noModule) | Font preload: ${report.fontPreloadCount} | CSS dosya: ${report.cssFileCount}`);
  console.log(`HTML Script Toplamı      : ${(htmlJsRaw / 1024).toFixed(1)} KB ham | ${(htmlJsBrotli / 1024).toFixed(1)} KB br`);
  console.log(`İlk Yükleme JS (Birleşik): ${(totalJsRaw / 1024).toFixed(1)} KB ham | ${(totalJsBrotli / 1024).toFixed(1)} KB br`);
  if (noModuleRaw > 0) {
    console.log(`Eski Tarayıcı (noModule) : ${(noModuleRaw / 1024).toFixed(1)} KB ham | ${(noModuleBrotli / 1024).toFixed(1)} KB br (modern tarayıcı indirmez)`);
  }
  console.log(`Render-Bloklayan CSS     : ${(totalCssRaw / 1024).toFixed(1)} KB ham | ${(totalCssBrotli / 1024).toFixed(1)} KB br`);
  console.log(`İlk HTML'de Three/Hologram: ${report.threeOrHologramInInitialHtml.length} parça`);
  for (const c of report.cssAssets) {
    console.log(`  CSS: ${c.path} -> ${c.rawBytes} B (${(c.brotliBytes / 1024).toFixed(1)} KB br)`);
  }
  for (const j of report.initialJs.slice(0, 10)) {
    console.log(`  JS : ${j.path} -> ${(j.rawBytes / 1024).toFixed(1)} KB (${(j.brotliBytes / 1024).toFixed(1)} KB br)`);
  }
  console.log(`Rapor yazıldı: ${OUT_FILE}`);

  if (ASSERT_MODE) {
    const failures = [];
    if (totalJsBrotli > 170 * 1024) {
      failures.push(`İlk yükleme JS brotli (${(totalJsBrotli / 1024).toFixed(1)} KB) > 170 KB bütçesi`);
    }
    if (totalCssRaw > 300 * 1024) {
      failures.push(`Render-bloklayan CSS ham (${(totalCssRaw / 1024).toFixed(1)} KB) > 300 KB bütçesi`);
    }
    if (report.fontPreloadCount > 4) {
      failures.push(`Font preload sayısı (${report.fontPreloadCount}) > 4 bütçesi`);
    }
    if (report.threeOrHologramInInitialHtml.length > 0) {
      failures.push(`İlk HTML scriptlerinde three/hologram bulundu: ${JSON.stringify(report.threeOrHologramInInitialHtml)}`);
    }
    if (failures.length > 0) {
      console.error("BÜTÇE HATASI:\n - " + failures.join("\n - "));
      process.exit(1);
    }
    console.log("✅ Bütçe kontrolleri geçti.");
  }
}

main();
