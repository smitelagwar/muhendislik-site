// ADR-061 parite kapısı: kaynak depodaki (smitelagwar/english) durum sıfırlama
// desenlerinin portal karşılıklarını BİLEŞEN KAPSAMI düzeyinde karşılaştırır ve
// sessizce silinmiş olanları raporlar.
//
// Kullanım:
//   node scripts/check-ingilizce-parite.mjs
//   ENGLISH_SOURCE_PATH=... node scripts/check-ingilizce-parite.mjs
//
// Kaynak depo bulunamazsa kapı SKIP döner (CI'da kırılmaz).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO = process.cwd();
const SOURCE_CANDIDATES = [
  process.env.ENGLISH_SOURCE_PATH,
  "C:/Users/hsyn/Desktop/mmp-ingilizce-src-e621dae",
  "C:/Users/hsyn/Desktop/mmp-ingilizce-kaynak",
  path.resolve(REPO, "..", "mmp-ingilizce-kaynak"),
].filter(Boolean);

function findSource() {
  for (const dir of SOURCE_CANDIDATES) {
    if (fs.existsSync(path.join(dir, "src", "lib", "ingilizce"))) return dir;
  }
  return null;
}

const SOURCE = findSource();
if (!SOURCE) {
  console.log(
    "[ingilizce-parite] SKIP — kaynak depo bulunamadı (ENGLISH_SOURCE_PATH ayarlayın)."
  );
  process.exit(0);
}

function sourceRef() {
  for (const ref of ["origin/main", "HEAD"]) {
    try {
      const out = execFileSync("git", ["-C", SOURCE, "rev-parse", "--short", ref], {
        encoding: "utf8",
      }).trim();
      if (out) return ref;
    } catch {
      /* sonraki denemeye gec */
    }
  }
  return "HEAD";
}
const REF = sourceRef();

function gitText(repo, args) {
  return execFileSync("git", ["-C", repo, ...args], {
    encoding: "utf8",
    maxBuffer: 128 * 1024 * 1024,
  });
}
const norm = (t) => t.replace(/\r\n/g, "\n");

const MAP = [];
for (const [srcPrefix, portalPrefix] of [
  ["src/components/ingilizce/", "src/components/ingilizce/"],
  ["src/lib/ingilizce/", "src/lib/ingilizce/"],
]) {
  let files = [];
  try {
    files = gitText(SOURCE, ["ls-tree", "-r", REF, "--name-only", srcPrefix])
      .split(/\r?\n/)
      .filter(Boolean);
  } catch {
    files = [];
  }
  for (const f of files) MAP.push({ src: f, portal: portalPrefix + f.slice(srcPrefix.length) });
}

/** Dosyayi ust-duzey bilesen/fonksiyon bloklarina boler. */
function scopeBlocks(text) {
  const lines = text.split("\n");
  const blocks = new Map();
  let current = "<module>";
  let buf = [];
  const flush = () => {
    if (buf.length) blocks.set(current, buf.join("\n"));
    buf = [];
  };
  for (const line of lines) {
    const m = line.match(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z0-9_]+)/);
    const m2 = line.match(/^const\s+([A-Za-z0-9_]+)\s*=\s*(?:memo\()?function/);
    const name = m ? m[1] : m2 ? m2[1] : null;
    if (name) {
      flush();
      current = name;
    }
    buf.push(line);
  }
  flush();
  return blocks;
}

/** Bir blok icindeki sifirlama desenlerini (effect + render-phase) cikarir. */
function extractResets(blockText) {
  const out = [];
  const re = /useEffect\s*\(/g;
  let m;
  while ((m = re.exec(blockText))) {
    let i = m.index + m[0].length - 1;
    let depth = 0;
    let end = i;
    for (; i < blockText.length; i++) {
      if (blockText[i] === "(") depth++;
      else if (blockText[i] === ")") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    const body = blockText.slice(m.index, end + 1);
    const calls = [...new Set([...body.matchAll(/set[A-Z]\w*\(/g)].map((x) => x[0]))];
    if (!calls.length) continue;
    const depMatch = body.match(/,\s*\[([^\]]*)\]\s*\)\s*$/);
    const deps = depMatch ? norm(depMatch[1]).replace(/\s+/g, " ").trim() : "";
    out.push({ kind: "effect", calls, deps });
  }
  const rr = /if\s*\(([^)]*!==[^)]*)\)\s*\{/g;
  while ((m = rr.exec(blockText))) {
    const start = m.index + m[0].length - 1;
    let depth = 0;
    let end = start;
    for (let i = start; i < blockText.length; i++) {
      if (blockText[i] === "{") depth++;
      else if (blockText[i] === "}") {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    const body = blockText.slice(start + 1, end);
    const calls = [...new Set([...body.matchAll(/set[A-Z]\w*\(/g)].map((x) => x[0]))];
    if (!calls.length) continue;
    out.push({ kind: "render-phase", calls, deps: norm(m[1]).replace(/\s+/g, " ").trim() });
  }
  return out;
}

/** Bagimlilik ifadesinden tanimlayici jetonlari (orn. "item.id" -> item, id). */
function depTokens(expr) {
  if (!expr) return [];
  const ids = expr.match(/[A-Za-z_$][\w$]*/g) || [];
  return [...new Set(ids)].filter(
    (id) =>
      ![
        "useState",
        "useEffect",
        "useMemo",
        "useRef",
        "useCallback",
        "true",
        "false",
        "null",
        "undefined",
        "previous",
        "prev",
      ].includes(id) && !/^previous[A-Z]/.test(id)
  );
}

// Portalda kaynaktan KASITLI olarak ayrılan dosyalar. Bu liste dışındaki
// her kaynak dosyası portalda BAYT-BAYT aynı olmalıdır: aksi hâlde kapı,
// sessizce çatallanmış bir dosyayı "aynı" sayıp geçer.
//
// NOT (ADR-062): 2026-12-22 denetiminde eski KNOWN_ADAPTERS beyaz listesi
// bayat kalmıştı — içindeki 6 dosya artık kaynakla birebir aynıydı ve kapı
// "karşılaştırılan sıfırlama deseni: 0" ile BOŞ bir PASS üretiyordu. Bu yüzden
// kapı artık dosya düzeyinde sapma kontrolü yapar ve beyaz liste yalnızca
// gerçekten ayrışan dosyaları tutar.
const KNOWN_DIVERGENCES = new Map([
  [
    "src/lib/ingilizce/speech.ts",
    "Piper VITS sentezi ayrı bir Web Worker'da (piper-worker-client.ts) yürütülür; " +
      "speakText/prefetchSpeech kaynak imzaları korunur, delivery/breathGroups/voiceOverride worker köprüsünden taşınır.",
  ],
  [
    "src/lib/ingilizce/local-neural-tts.ts",
    "Worker ortamında window yoktur (hasSpeechRuntimeScope), Cache Storage -> blob URL ile çevrimdışı WASM/eSpeak ikilileri yüklenir, " +
      "ONNX tensor'ları dispose edilir ve BigInt literalı ES2017 hedefi için BigInt(0) olur.",
  ],
]);

function isKnownDivergence(file) {
  return KNOWN_DIVERGENCES.has(file);
}

const findings = [];
let compared = 0;
let identical = 0;
let diverged = 0;

for (const mp of MAP) {
  let srcText;
  try {
    srcText = norm(gitText(SOURCE, ["cat-file", "blob", `${REF}:${mp.src}`]));
  } catch {
    continue;
  }
  let portalText;
  const portalAbs = path.join(REPO, mp.portal);
  if (fs.existsSync(portalAbs)) {
    // Calisma agaci okunur: commit'lenmemis regresyonlar da yakalansin.
    portalText = norm(fs.readFileSync(portalAbs, "utf8"));
  } else {
    try {
      portalText = norm(gitText(REPO, ["cat-file", "blob", `HEAD:${mp.portal}`]));
    } catch {
      findings.push({ file: mp.portal, kind: "DOSYA-YOK", detail: "portal karşılığı yok" });
      continue;
    }
  }
  if (srcText === portalText) {
    identical++;
    continue;
  }

  // Portal bu dosyada kaynaktan ayrılıyor. İzin listesindeyse kaynaktaki durum
  // sıfırlamalarının portal karşılığı yine de doğrulanır; listede değilse kapı
  // sessiz bir çatallamayı yakalar.
  if (!isKnownDivergence(mp.portal)) {
    findings.push({
      file: mp.portal,
      kind: "PORTAL-SAPMASI",
      detail:
        "portal dosyası kaynaktan ayrışmış ama izin listesinde değil " +
        "(sessiz çatallama riski)",
    });
    continue;
  }
  diverged++;

  const srcScopes = scopeBlocks(srcText);
  const portalScopes = scopeBlocks(portalText);

  for (const [scopeName, srcBlock] of srcScopes) {
    const srcResets = extractResets(srcBlock);
    if (!srcResets.length) continue;
    const portalBlock = portalScopes.get(scopeName) ?? "";
    const portalResets = portalBlock ? extractResets(portalBlock) : [];
    const portalCalls = new Set(portalResets.flatMap((r) => r.calls));

    for (const sr of srcResets) {
      compared++;
      const tokens = depTokens(sr.deps);
      const sameCalls = sr.calls.every((c) => portalCalls.has(c));
      // Portal ayni bilesende bu bagimliliklari kullaniyor mu?
      const sameDep = !tokens.length || tokens.every((t) => portalBlock.includes(t));
      if (sameCalls && sameDep) continue;
      findings.push({
        file: mp.portal,
        scope: scopeName,
        kind: sr.kind,
        deps: sr.deps,
        calls: sr.calls,
      });
    }
  }
}

console.log(`[ingilizce-parite] kaynak: ${SOURCE} @ ${REF}`);
console.log(
  `[ingilizce-parite] bayt-bayt aynı dosya: ${identical} | izinli sapma: ${diverged} | karşılaştırılan sıfırlama deseni: ${compared}`
);
for (const [file, reason] of KNOWN_DIVERGENCES) {
  console.log(`[ingilizce-parite] izinli sapma: ${file} — ${reason}`);
}
if (!findings.length) {
  console.log(
    "[ingilizce-parite] PASS — kaynaktaki tüm dosyalar portalda birebir; izinli sapmalarda durum sıfırlamaları korunmuş."
  );
  process.exit(0);
}
console.log(`[ingilizce-parite] FAIL — ${findings.length} eşleşmeyen bulgu:`);
for (const f of findings) {
  console.log(
    `  - ${f.file} :: ${f.scope ?? "-"} [${f.kind}] ${f.detail ?? `deps=${f.deps ?? "-"} calls=${(f.calls ?? []).join(",")}`}`
  );
}
process.exit(1);
