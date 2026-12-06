#!/usr/bin/env node
/**
 * Deterministic lexicon compiler for /ingilizce Studio.
 * Parses A1-C2 Markdown tables + Phrasal-Verbs-ve-Kaliplar.md + Dogal-Esdizimler.md
 * from the Obsidian English folder into public/data/ingilizce-lexicon.v1.json.
 *
 * Zero private user data is included in the public output bundle.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const WORKTREE_ROOT = path.resolve(import.meta.dirname, "..", "..");
const SOURCE_DIR =
  process.env.INGILIZCE_SOURCE_DIR ||
  "C:\\Users\\hsyn\\Documents\\Notlar\\projects\\ingilizce";
const OUT_FILE = path.join(
  WORKTREE_ROOT,
  "public",
  "data",
  "ingilizce-lexicon.v1.json"
);

const PARTICLES = [
  "through",
  "back",
  "down",
  "over",
  "off",
  "out",
  "up",
  "on",
];

function extractParticle(expr) {
  const lower = expr.toLowerCase();
  const tokens = lower
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  // Skip first token (the base verb)
  const tail = tokens.slice(1);
  for (const p of PARTICLES) {
    if (tail.includes(p)) return p;
  }
  return undefined;
}

function classifyEdTrap(section) {
  if (/MAKE|DO Eşdizimleri/i.test(section)) return "make-do";
  if (/TAKE|HAVE|GET|GIVE/i.test(section)) return "take-have-get-give";
  if (/Sıfat \+ İsim|Zarf \+ Sıfat/i.test(section)) return "adj-adv";
  if (/Sabit Edat/i.test(section)) return "prepositions";
  if (/Fiil Desenleri|Düşünme/i.test(section)) return "patterns";
  return "core-verbs";
}

function parseCefrTable(level, filePath) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/);
  const items = [];
  let section = "A";

  for (const line of lines) {
    if (line.startsWith("## ")) {
      section = line.slice(3).trim();
      continue;
    }
    const m = line.match(
      /^\|\s*(\d{4})\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|$/
    );
    if (!m) continue;
    const [, code, word, pos, tr] = m;
    items.push({
      id: `${level}-${code}`,
      t: level,
      c: code,
      w: word.trim(),
      tr: tr.trim(),
      p: pos.trim(),
      s: section,
    });
  }
  return items;
}

function parseCardGuide(filePath, expectedPrefixes) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  const lines = raw.split(/\r?\n/);
  const items = [];
  let section = "";
  let current = null;

  const flush = () => {
    if (!current) return;
    if (!current.ex || !current.ext || !current.tip) {
      throw new Error(
        `Incomplete card in ${path.basename(filePath)}: ${JSON.stringify(current)}`
      );
    }
    items.push(current);
    current = null;
  };

  for (const line of lines) {
    if (line.startsWith("## ")) {
      const heading = line.slice(3).trim();
      if (
        !heading.startsWith("Çalışma Sistemi") &&
        !heading.startsWith("Kısım ")
      ) {
        flush();
        section = heading;
      }
      continue;
    }

    const headerMatch = line.match(
      /^### `([A-Z]{2}-\d{3})` \*\*(.+?)\*\* — (.+?) `\[Durum: [^\]]+\]`$/
    );
    if (headerMatch) {
      flush();
      const [, code, expr, tr] = headerMatch;
      const prefix = code.slice(0, 2);
      if (!expectedPrefixes.includes(prefix)) {
        throw new Error(`Unexpected prefix ${prefix} in ${filePath}`);
      }
      const item = {
        id: code,
        t: prefix,
        c: code,
        w: expr.trim(),
        tr: tr.trim(),
        s: section,
      };
      if (prefix === "PV") {
        const pt = extractParticle(item.w);
        if (pt) item.pt = pt;
      }
      if (prefix === "ED") {
        item.tg = classifyEdTrap(section);
      }
      current = item;
      continue;
    }

    if (current && line.startsWith("- **Örnek:** ")) {
      const rest = line.slice("- **Örnek:** ".length).trim();
      const exMatch = rest.match(/^\*(.+?)\*\s+—\s+(.+)$/);
      if (!exMatch) {
        throw new Error(`Malformed example line for ${current.id}: ${line}`);
      }
      current.ex = exMatch[1].trim();
      current.ext = exMatch[2].trim();
      continue;
    }

    if (current && line.startsWith("- **Taktik:** ")) {
      current.tip = line.slice("- **Taktik:** ".length).trim();
      continue;
    }
  }
  flush();
  return items;
}

function main() {
  const cefrLevels = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const allItems = [];

  for (const lv of cefrLevels) {
    const file = path.join(SOURCE_DIR, `${lv}-Kelimeler.md`);
    const parsed = parseCefrTable(lv, file);
    if (parsed.length === 0) throw new Error(`No items parsed for ${lv}`);
    allItems.push(...parsed);
  }

  const pvItems = parseCardGuide(
    path.join(SOURCE_DIR, "Phrasal-Verbs-ve-Kaliplar.md"),
    ["PV", "GK"]
  );
  const edItems = parseCardGuide(
    path.join(SOURCE_DIR, "Dogal-Esdizimler.md"),
    ["ED"]
  );

  allItems.push(...pvItems, ...edItems);

  // Verify unique IDs and build counts/sections maps
  const seenIds = new Set();
  const counts = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0, PV: 0, GK: 0, ED: 0 };
  const sectionSets = {
    A1: new Set(),
    A2: new Set(),
    B1: new Set(),
    B2: new Set(),
    C1: new Set(),
    C2: new Set(),
    PV: new Set(),
    GK: new Set(),
    ED: new Set(),
  };

  for (const item of allItems) {
    if (seenIds.has(item.id)) {
      throw new Error(`Duplicate ID detected: ${item.id}`);
    }
    seenIds.add(item.id);
    counts[item.t] += 1;
    sectionSets[item.t].add(item.s);
  }

  const sections = Object.fromEntries(
    Object.entries(sectionSets).map(([k, set]) => [k, Array.from(set)])
  );

  const bundle = {
    v: 1,
    builtAt: new Date().toISOString().slice(0, 10),
    total: allItems.length,
    counts,
    sections,
    items: allItems,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const json = JSON.stringify(bundle);
  fs.writeFileSync(OUT_FILE, json, "utf8");

  const gz = zlib.gzipSync(Buffer.from(json, "utf8"));
  console.log(
    JSON.stringify(
      {
        status: "ok",
        out: OUT_FILE,
        total: bundle.total,
        counts: bundle.counts,
        rawKB: Number((Buffer.byteLength(json, "utf8") / 1024).toFixed(1)),
        gzipKB: Number((gz.length / 1024).toFixed(1)),
        particleCounts: PARTICLES.reduce((acc, p) => {
          acc[p] = allItems.filter((i) => i.pt === p).length;
          return acc;
        }, {}),
        trapCounts: ["make-do", "take-have-get-give", "core-verbs", "adj-adv", "prepositions", "patterns"].reduce(
          (acc, g) => {
            acc[g] = allItems.filter((i) => i.tg === g).length;
            return acc;
          },
          {}
        ),
      },
      null,
      2
    )
  );
}

main();
