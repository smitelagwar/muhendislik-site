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

// Portalda bilinçli olarak farklı davranan (belgelenmiş) durum sıfırlamaları.
const KNOWN_ADAPTERS = [
  {
    file: "src/components/ingilizce/english-app.tsx",
    calls: ["setResolvedTheme("],
    reason:
      "Tema yönetimi portalın next-themes çift yönlü senkronizasyonuyla değiştirildi (portal adaptörü).",
  },
  {
    file: "src/components/ingilizce/english-app.tsx",
    calls: ["setWelcomeSettled("],
    reason:
      "Giriş fazı artık sunucudan gelen initialSearch ile tek seferlik snapshot (kaynak davranışı); kaynaktaki effect aynı sonucu üretir.",
  },
  {
    file: "src/components/ingilizce/audio-quiz-screen.tsx",
    calls: ["setLastSpeedMode(", "setSpeakingOptionId("],
    reason:
      "Otomatik seslendirme efektine isPresent koruması ve iptal edilebilir prefetch eklendi (portal performans adaptörü).",
  },
  {
    file: "src/components/ingilizce/study-screen.tsx",
    calls: ["setTimeout("],
    reason:
      "Sessiz kartta gereksiz Piper işi yapılmaz; prefetch yalnız gerçekten okunacak adım için ve iptal edilebilir şekilde çalışır (portal performans adaptörü).",
  },
  {
    file: "src/components/ingilizce/grammar-speak-modal.tsx",
    calls: ["setPhase(", "setReport(", "setSelectedWordIdx("],
    reason:
      "Modal durum sıfırlaması ana bileşendeki key ile yeniden bağlanmaya çevrildi (portal adaptörü).",
  },
  {
    file: "src/components/ingilizce/grammar-examples-modal.tsx",
    calls: ["setActiveTabId("],
    reason:
      "Sekme seçimi render-phase düzeltme desenine çevrildi (React lint uyumu, aynı davranış).",
  },
  {
    file: "src/components/ingilizce/word-network-panel.tsx",
    calls: ["setShowAllContext("],
    reason:
      "Portal genişletme durumu state yerine türetilmiş bir değerden okunuyor (expandedContextFor === item.id) — aynı davranış, state+effect yok.",
  },
];

function isKnownAdapter(file, calls) {
  return KNOWN_ADAPTERS.some(
    (a) => a.file === file && a.calls.every((c) => calls.includes(c))
  );
}

const findings = [];
let compared = 0;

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
  if (srcText === portalText) continue;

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
      if (isKnownAdapter(mp.portal, sr.calls)) continue;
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
console.log(`[ingilizce-parite] karşılaştırılan sıfırlama deseni: ${compared}`);
if (!findings.length) {
  console.log(
    "[ingilizce-parite] PASS — kaynaktaki tüm durum sıfırlamalarının portal karşılığı var."
  );
  process.exit(0);
}
console.log(`[ingilizce-parite] FAIL — ${findings.length} eşleşmeyen sıfırlama:`);
for (const f of findings) {
  console.log(
    `  - ${f.file} :: ${f.scope ?? "-"} [${f.kind}] deps=${f.deps ?? "-"} calls=${(f.calls ?? []).join(",")}`
  );
}
process.exit(1);
