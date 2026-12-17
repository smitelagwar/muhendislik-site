import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import postcss from "postcss";

const ROOT = process.cwd();
const CSS_DIR = path.join(ROOT, ".next", "static", "css");
const OUT_FILE = path.join(ROOT, ".data", "css-breakdown.json");

function classifyNode(node) {
  if (node.type === "atrule") {
    const name = node.name.toLowerCase();
    const params = node.params || "";
    if (name === "font-face") {
      const src = node.toString();
      if (/katex/i.test(src)) return "katex-font-face";
      return "font-face";
    }
    if (name === "keyframes" || name === "-webkit-keyframes") return "keyframes";
    if (name === "property") return "tailwind-property";
    if (name === "layer") {
      return `layer:${params.split(/[\s,]+/)[0] || "anon"}`;
    }
  }

  const text = node.toString();
  if (node.type === "rule") {
    const sel = node.selector || "";
    if (/\.katex/.test(sel)) return "katex";
    if (/\.prose/.test(sel)) return "prose";
    if (/\.belge/.test(sel)) return "belge";
    if (/\.dok-/.test(sel)) return "dok";
    if (/\.hsyncad/.test(sel)) return "hsyncad";
    if (/\.cad-/.test(sel)) return "cad";
    if (/\.hp-/.test(sel)) return "home-hp";
    if (/\.tool-shimmer|\.irregularity|\.sim-/.test(sel)) return "other-feature";
  }

  if (/\.katex/.test(text)) return "katex";
  if (/\.prose/.test(text)) return "prose";
  if (/\.belge/.test(text)) return "belge";
  if (/\.dok-/.test(text)) return "dok";
  if (/\.hsyncad/.test(text)) return "hsyncad";
  if (/\.cad-/.test(text)) return "cad";
  if (/\.hp-/.test(text)) return "home-hp";
  return "tailwind-and-base";
}

function addBucket(buckets, category, bytes, count = 1) {
  if (!buckets[category]) {
    buckets[category] = { rules: 0, bytes: 0 };
  }
  buckets[category].rules += count;
  buckets[category].bytes += bytes;
}

function walkContainer(container, buckets) {
  for (const node of container.nodes ?? []) {
    if (node.type === "atrule" && ["layer", "media", "supports"].includes(node.name.toLowerCase()) && node.nodes?.length) {
      walkContainer(node, buckets);
      continue;
    }
    const bytes = Buffer.byteLength(node.toString(), "utf8");
    const cat = classifyNode(node);
    addBucket(buckets, cat, bytes, 1);
  }
}

function main() {
  if (!fs.existsSync(CSS_DIR)) {
    console.error(".next/static/css bulunamadı.");
    process.exit(1);
  }

  const files = fs
    .readdirSync(CSS_DIR)
    .filter((f) => f.endsWith(".css"))
    .map((f) => {
      const full = path.join(CSS_DIR, f);
      const buf = fs.readFileSync(full);
      return {
        name: f,
        path: full,
        rawBytes: buf.length,
        brotliBytes: zlib.brotliCompressSync(buf).length,
      };
    })
    .sort((a, b) => b.rawBytes - a.rawBytes);

  if (files.length === 0) {
    console.error("CSS dosyası bulunamadı.");
    process.exit(1);
  }

  const largest = files[0];
  const cssText = fs.readFileSync(largest.path, "utf8");
  const root = postcss.parse(cssText);
  const buckets = {};
  walkContainer(root, buckets);

  const sorted = Object.entries(buckets)
    .map(([category, data]) => ({
      category,
      rules: data.rules,
      bytes: data.bytes,
      sharePct: Number(((data.bytes / largest.rawBytes) * 100).toFixed(2)),
    }))
    .sort((a, b) => b.bytes - a.bytes);

  const report = {
    timestamp: new Date().toISOString(),
    allCssFiles: files.map(({ name, rawBytes, brotliBytes }) => ({ name, rawBytes, brotliBytes })),
    largestFile: {
      name: largest.name,
      rawBytes: largest.rawBytes,
      brotliBytes: largest.brotliBytes,
    },
    breakdown: sorted,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(report, null, 2), "utf8");

  console.log(`=== CSS Bileşim Analizi (${largest.name}: ${(largest.rawBytes / 1024).toFixed(1)} KB ham / ${(largest.brotliBytes / 1024).toFixed(1)} KB br) ===`);
  for (const row of sorted) {
    console.log(
      `  ${row.category.padEnd(20)} ${String(row.rules).padStart(5)} kural  ${String((row.bytes / 1024).toFixed(1)).padStart(7)} KB  (${String(row.sharePct).padStart(5)}%)`,
    );
  }
  console.log(`Rapor yazıldı: ${OUT_FILE}`);
}

main();
