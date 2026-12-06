import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  DAY_MS,
  formatIntervalLabel,
  isDueForReview,
  isLeech,
  isWeakItem,
  previewIntervals,
  reviewSrsCard,
  seedSrsFromStatus,
} from "../../src/lib/ingilizce/srs";
import {
  filterLexicon,
  normalizeSearchText,
  PARTICLE_GUIDES,
  TRACK_META,
  TRAP_GUIDES,
} from "../../src/lib/ingilizce/lexicon-loader";
import {
  computeStreakDays,
  DEFAULT_ENGLISH_SETTINGS,
  getLocalDayKey,
} from "../../src/lib/ingilizce/storage";
import {
  isSpeechSupported,
  normalizeSpeechLang,
  selectBestVoice,
} from "../../src/lib/ingilizce/speech";
import {
  decodeBase64Utf8,
  encodeBase64Utf8,
  exportAgentSummary,
  exportProgressJson,
  importVaultMarkdown,
  mergeProgressMaps,
  parseProgressJson,
  syncWithGitHubRepo,
} from "../../src/lib/ingilizce/sync";
import {
  LEXICON_TRACKS,
  type LexiconBundle,
  type ProgressRecord,
  type StudyFilter,
} from "../../src/lib/ingilizce/types";

const BASE_TIME = Date.UTC(2026, 11, 6, 12, 0, 0);

function makeSampleBundle(): LexiconBundle {
  return {
    v: 1,
    builtAt: "2026-12-06",
    total: 6,
    counts: {
      A1: 2,
      A2: 0,
      B1: 1,
      B2: 0,
      C1: 0,
      C2: 0,
      PV: 1,
      GK: 1,
      ED: 1,
    },
    sections: {
      A1: ["A"],
      A2: [],
      B1: ["A"],
      B2: [],
      C1: [],
      C2: [],
      PV: ["GET Ailesi"],
      GK: ["Günlük Tepki ve Sohbet Kalıpları"],
      ED: ["MAKE Eşdizimleri"],
    },
    items: [
      {
        id: "A1-0001",
        t: "A1",
        c: "0001",
        w: "a",
        tr: "bir (a book: bir kitap)",
        p: "belirleyici",
        s: "A",
      },
      {
        id: "A1-0005",
        t: "A1",
        c: "0005",
        w: "above",
        tr: "yukarıda, üstünde",
        p: "zarf",
        s: "A",
      },
      {
        id: "B1-0001",
        t: "B1",
        c: "0001",
        w: "abandon",
        tr: "terk etmek, bırakmak, vazgeçmek",
        p: "fiil",
        s: "A",
      },
      {
        id: "PV-001",
        t: "PV",
        c: "PV-001",
        w: "get up",
        tr: "yataktan kalkmak, ayağa kalkmak",
        s: "GET Ailesi",
        pt: "up",
        ex: "I hit snooze three times before I finally got up.",
        ext: "Sonunda yataktan kalkmadan önce alarmı üç kez erteledim.",
        tip: "wake up göz açmak, get up yataktan çıkmaktır.",
      },
      {
        id: "GK-001",
        t: "GK",
        c: "GK-001",
        w: "Fair enough",
        tr: "Haklısın, mantıklı, kabul",
        s: "Günlük Tepki ve Sohbet Kalıpları",
        ex: "Fair enough, let's do Friday instead.",
        ext: "Haklısın, cuma yapalım o zaman.",
        tip: "Doğal onay kalıbı.",
      },
      {
        id: "ED-001",
        t: "ED",
        c: "ED-001",
        w: "make a mistake",
        tr: "hata yapmak (eşdizim öğren)",
        s: "MAKE Eşdizimleri",
        tg: "make-do",
        ex: "Don't worry if you make a mistake.",
        ext: "Hata yaparsan endişelenme.",
        tip: "do a mistake ❌ yerine make a mistake ✅.",
      },
    ],
  };
}

function emptyFilter(overrides: Partial<StudyFilter> = {}): StudyFilter {
  return {
    track: "ALL",
    status: "ALL",
    section: "",
    particle: "",
    trapGroup: "",
    query: "",
    ...overrides,
  };
}

test("srs: seedSrsFromStatus sets exact initial states and excludes known/none from due queue", () => {
  const unknown = seedSrsFromStatus("bilmiyorum", undefined, BASE_TIME);
  assert.ok(unknown);
  assert.equal(unknown.due, BASE_TIME);
  assert.equal(unknown.stability, 0.5);
  assert.equal(unknown.difficulty, 6.5);
  assert.equal(unknown.lapses, 0);
  assert.equal(unknown.reps, 0);
  assert.equal(unknown.lastReview, BASE_TIME);

  const relapsed = seedSrsFromStatus("bilmiyorum", unknown, BASE_TIME + 1000);
  assert.ok(relapsed);
  assert.equal(relapsed.lapses, 1);

  const unsure = seedSrsFromStatus("emin-degilim", undefined, BASE_TIME);
  assert.ok(unsure);
  assert.equal(unsure.due, BASE_TIME + DAY_MS);
  assert.equal(unsure.stability, 1.5);
  assert.equal(unsure.difficulty, 5.5);
  assert.equal(unsure.reps, 1);

  assert.equal(seedSrsFromStatus("biliyorum", undefined, BASE_TIME), undefined);
  assert.equal(seedSrsFromStatus("aktif", undefined, BASE_TIME), undefined);
  assert.equal(seedSrsFromStatus("none", undefined, BASE_TIME), undefined);

  // Preserving existing SRS history on "biliyorum" still keeps it out of due queue.
  const kept = seedSrsFromStatus("biliyorum", unknown, BASE_TIME);
  assert.deepEqual(kept, unknown);
  assert.equal(
    isDueForReview(
      { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME, srs: kept },
      BASE_TIME + 10 * DAY_MS
    ),
    false
  );
});

test("srs: formatIntervalLabel covers minutes, hours, days, months, and years", () => {
  assert.equal(formatIntervalLabel(0.007), "10 dk");
  assert.equal(formatIntervalLabel(0.03), "10 dk");
  assert.equal(formatIntervalLabel(0.25), "6 sa");
  assert.equal(formatIntervalLabel(0.5), "12 sa");
  assert.equal(formatIntervalLabel(1), "1 gün");
  assert.equal(formatIntervalLabel(14), "14 gün");
  assert.equal(formatIntervalLabel(30), "1 ay");
  assert.equal(formatIntervalLabel(45), "1.5 ay");
  assert.equal(formatIntervalLabel(365), "1 yıl");
  assert.equal(formatIntervalLabel(547.5), "1.5 yıl");
});

test("srs: reviewSrsCard progression, previewIntervals ordering, due and leech detection", () => {
  const initial = seedSrsFromStatus("bilmiyorum", undefined, BASE_TIME);
  const preview = previewIntervals(initial, BASE_TIME);
  assert.equal(preview[1].label, "10 dk");
  assert.ok(preview[1].days < preview[2].days);
  assert.ok(preview[2].days < preview[3].days);
  assert.ok(preview[3].days < preview[4].days);

  // Rating 1 (Tekrar): lapse increments, stays bilmiyorum
  const r1 = reviewSrsCard(initial, 1, BASE_TIME);
  assert.equal(r1.nextStatus, "bilmiyorum");
  assert.equal(r1.srs.lapses, 1);
  assert.equal(r1.srs.reps, 0);

  // Rating 2 (Zor): emin-degilim, shorter growth
  const r2 = reviewSrsCard(initial, 2, BASE_TIME);
  assert.equal(r2.nextStatus, "emin-degilim");
  assert.ok(r2.srs.stability >= 1);

  // Rating 3 (İyi): first good -> emin-degilim (reps=1), second good -> biliyorum (reps=2)
  const g1 = reviewSrsCard(initial, 3, BASE_TIME);
  assert.equal(g1.nextStatus, "emin-degilim");
  assert.equal(g1.srs.reps, 1);
  assert.equal(g1.srs.stability, 2);

  const g2 = reviewSrsCard(g1.srs, 3, BASE_TIME + 2 * DAY_MS);
  assert.equal(g2.nextStatus, "biliyorum");
  assert.equal(g2.srs.reps, 2);
  assert.ok(g2.srs.stability > g1.srs.stability);

  // Rating 4 (Kolay): immediate promotion to biliyorum with accelerated stability
  const e1 = reviewSrsCard(initial, 4, BASE_TIME);
  assert.equal(e1.nextStatus, "biliyorum");
  assert.equal(e1.srs.stability, 5);

  // Due & weak & leech checks
  const weakNoSrs: ProgressRecord = {
    id: "PV-001",
    status: "bilmiyorum",
    updatedAt: BASE_TIME,
  };
  assert.equal(isWeakItem(weakNoSrs), true);
  assert.equal(isDueForReview(weakNoSrs, BASE_TIME), true);

  const futureUnsure: ProgressRecord = {
    id: "PV-002",
    status: "emin-degilim",
    updatedAt: BASE_TIME,
    srs: seedSrsFromStatus("emin-degilim", undefined, BASE_TIME),
  };
  assert.equal(isDueForReview(futureUnsure, BASE_TIME + DAY_MS - 1), false);
  assert.equal(isDueForReview(futureUnsure, BASE_TIME + DAY_MS), true);

  let card = initial;
  for (let i = 0; i < 3; i += 1) {
    card = reviewSrsCard(card, 1, BASE_TIME + i * 1000).srs;
  }
  assert.equal(
    isLeech({ id: "A1-0005", status: "bilmiyorum", updatedAt: BASE_TIME, srs: card }),
    false
  );
  card = reviewSrsCard(card, 1, BASE_TIME + 5000).srs;
  assert.equal(
    isLeech({ id: "A1-0005", status: "bilmiyorum", updatedAt: BASE_TIME, srs: card }),
    true
  );
});

test("lexicon-loader: metadata, Turkish normalization, and multi-facet filtering", () => {
  assert.equal(Object.keys(TRACK_META).length, LEXICON_TRACKS.length);
  assert.equal(PARTICLE_GUIDES.length, 8);
  assert.equal(TRAP_GUIDES.length, 6);

  assert.equal(normalizeSearchText("Eşdizim"), "esdizim");
  assert.equal(normalizeSearchText("ÖĞRENMEK"), "ogrenmek");
  assert.equal(normalizeSearchText("İSTANBUL IŞIK"), "istanbul isik");
  assert.equal(normalizeSearchText("  pekâlâ  "), "pekala");

  const bundle = makeSampleBundle();
  const progress: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME },
    "A1-0005": { id: "A1-0005", status: "bilmiyorum", updatedAt: BASE_TIME },
    "PV-001": { id: "PV-001", status: "emin-degilim", updatedAt: BASE_TIME },
    "ED-001": { id: "ED-001", status: "aktif", updatedAt: BASE_TIME },
  };

  assert.equal(filterLexicon(bundle, progress, emptyFilter({ track: "CEFR" })).length, 3);
  assert.equal(filterLexicon(bundle, progress, emptyFilter({ track: "PHRASES" })).length, 3);
  assert.equal(filterLexicon(bundle, progress, emptyFilter({ status: "WEAK" })).length, 2);
  assert.equal(filterLexicon(bundle, progress, emptyFilter({ status: "KNOWN" })).length, 2);
  assert.equal(filterLexicon(bundle, progress, emptyFilter({ status: "none" })).length, 2);

  // Particle & trapGroup filters
  const upItems = filterLexicon(bundle, progress, emptyFilter({ particle: "up" }));
  assert.deepEqual(
    upItems.map((i) => i.id),
    ["PV-001"]
  );
  const trapItems = filterLexicon(
    bundle,
    progress,
    emptyFilter({ trapGroup: "make-do" })
  );
  assert.deepEqual(
    trapItems.map((i) => i.id),
    ["ED-001"]
  );

  // Turkish accent-insensitive search ("esdizim ogren" matches "eşdizim öğren")
  const turkishQuery = filterLexicon(
    bundle,
    progress,
    emptyFilter({ query: "esdizim ogren" })
  );
  assert.deepEqual(
    turkishQuery.map((i) => i.id),
    ["ED-001"]
  );
});

test("lexicon-loader: production 9,452-item lexicon filters accurately and fast", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  assert.equal(fullBundle.total, 9452);

  // Warm search index
  const firstHit = filterLexicon(
    fullBundle,
    {},
    emptyFilter({ query: "yataktan kalkmak" })
  );
  assert.ok(firstHit.some((i) => i.id === "PV-001"));

  const t0 = performance.now();
  const secondHit = filterLexicon(
    fullBundle,
    {},
    emptyFilter({ track: "ED", trapGroup: "make-do", query: "hata" })
  );
  const elapsedMs = performance.now() - t0;

  assert.ok(secondHit.some((i) => i.id === "ED-001"));
  assert.ok(
    elapsedMs < 50,
    `Expected fast cached filter over 9,452 items, took ${elapsedMs.toFixed(2)}ms`
  );
});

test("storage & speech: streak computation and voice selection helpers", () => {
  assert.match(getLocalDayKey(BASE_TIME), /^\d{4}-\d{2}-\d{2}$/);

  assert.equal(computeStreakDays({}, "2026-12-06"), 0);
  assert.equal(
    computeStreakDays(
      {
        "2026-12-04": { checked: 10, reviewed: 0 },
        "2026-12-05": { checked: 0, reviewed: 5 },
        "2026-12-06": { checked: 2, reviewed: 1 },
      },
      "2026-12-06"
    ),
    3
  );
  // Streak from yesterday stays alive before today's first study
  assert.equal(
    computeStreakDays(
      {
        "2026-12-04": { checked: 4, reviewed: 0 },
        "2026-12-05": { checked: 3, reviewed: 0 },
      },
      "2026-12-06"
    ),
    2
  );
  // Missing yesterday breaks streak
  assert.equal(
    computeStreakDays(
      {
        "2026-12-04": { checked: 4, reviewed: 0 },
      },
      "2026-12-06"
    ),
    0
  );

  assert.equal(isSpeechSupported(), false);
  assert.equal(normalizeSpeechLang("en_US"), "en-us");
  assert.equal(normalizeSpeechLang("EN_gb "), "en-gb");

  const fakeVoices = [
    { name: "Compact Fred", lang: "en_US", localService: true, default: false },
    { name: "Google US English", lang: "en-US", localService: false, default: false },
    { name: "Daniel Enhanced", lang: "en_GB", localService: true, default: false },
  ] as unknown as SpeechSynthesisVoice[];

  assert.equal(selectBestVoice(fakeVoices, "en-US")?.name, "Google US English");
  assert.equal(selectBestVoice(fakeVoices, "en-GB")?.name, "Daniel Enhanced");
});

test("sync: JSON export/parse roundtrip, validation errors, and LWW merge", () => {
  const local: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 1000 },
    "A1-0005": {
      id: "A1-0005",
      status: "bilmiyorum",
      updatedAt: 3000,
      srs: seedSrsFromStatus("bilmiyorum", undefined, 3000),
      note: "yukarıda ile karıştırma",
    },
  };
  const activity = { "2026-12-06": { checked: 12, reviewed: 4 } };

  const rawJson = exportProgressJson(local, DEFAULT_ENGLISH_SETTINGS, activity);
  const parsed = parseProgressJson(rawJson);
  assert.deepEqual(parsed.progress, local);
  assert.deepEqual(parsed.activity, activity);
  assert.equal(parsed.settings?.accent, "en-US");

  // Strict Turkish error checks
  assert.throws(() => parseProgressJson("{bozuk"), /Geçersiz JSON/);
  assert.throws(
    () => parseProgressJson(JSON.stringify({ schemaVersion: 99, progress: {} })),
    /Desteklenmeyen yedek sürümü/
  );
  assert.throws(
    () =>
      parseProgressJson(
        JSON.stringify({
          schemaVersion: 1,
          progress: {
            "A1-0001": { id: "A1-0001", status: "invalid", updatedAt: 1 },
          },
        })
      ),
    /tanınmayan durum/
  );

  // Item-level LWW merge
  const remote: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "aktif", updatedAt: 2000 }, // newer -> wins
    "A1-0005": { id: "A1-0005", status: "biliyorum", updatedAt: 1500 }, // older -> ignored
    "PV-001": { id: "PV-001", status: "emin-degilim", updatedAt: 2500 }, // new -> added
  };

  const { merged, added, updated } = mergeProgressMaps(local, remote);
  assert.equal(added, 1);
  assert.equal(updated, 1);
  assert.equal(merged["A1-0001"].status, "aktif");
  assert.equal(merged["A1-0005"].status, "bilmiyorum");
  assert.equal(merged["PV-001"].status, "emin-degilim");
});

test("sync: Obsidian Markdown import (CEFR table + PV/GK/ED cards) & agent summary export", () => {
  const cefrMd = `---
project: ingilizce
title: A1 İngilizce kelimeler
---
# A1 İngilizce kelimeler

## A

| No | İngilizce | Tür | Türkçe | Durumum |
| ---: | --- | --- | --- | --- |
| 0001 | a | belirleyici | bir | biliyorum |
| 0002 | about | edat | hakkında | — |
| 0005 | above | zarf | yukarıda | bilmiyorum |
| 0006 | action | isim | eylem | emin değilim |
| 0007 | activity | isim | etkinlik | aktif kullanıyorum |
`;

  const cefrRes = importVaultMarkdown("A1-Kelimeler.md", cefrMd, BASE_TIME);
  assert.equal(cefrRes.detectedTrack, "A1");
  assert.equal(cefrRes.count, 4);
  assert.equal(cefrRes.records["A1-0001"].status, "biliyorum");
  assert.equal(cefrRes.records["A1-0002"], undefined);
  assert.equal(cefrRes.records["A1-0005"].status, "bilmiyorum");
  assert.ok(cefrRes.records["A1-0005"].srs);
  assert.equal(cefrRes.records["A1-0006"].status, "emin-degilim");
  assert.equal(cefrRes.records["A1-0007"].status, "aktif");

  // Also detects CEFR track from heading when filename is generic
  const headingOnlyRes = importVaultMarkdown(
    "upload.md",
    `# B2 İngilizce kelimeler\n| 0010 | abstract | sıfat | soyut | biliyorum |\n`,
    BASE_TIME
  );
  assert.equal(headingOnlyRes.detectedTrack, "B2");
  assert.equal(headingOnlyRes.records["B2-0010"].status, "biliyorum");

  const pvGkMd = `# Phrasal Verbs ve Gündelik Kalıplar

## GET Ailesi

### \`PV-001\` **get up** — yataktan kalkmak \`[Durum: biliyorum]\`
### \`PV-002\` **get over** — atlatmak \`[Durum: —]\`
### \`PV-004\` **get away with** — cezasız kurtulmak \`[Durum: emin değilim]\`

## Günlük Tepki ve Sohbet Kalıpları

### \`GK-001\` **Fair enough** — Haklısın \`[Durum: aktif kullanıyorum]\`
### \`GK-002\` **Makes sense** — Mantıklı \`[Durum: bilmiyorum]\`
`;

  const pvRes = importVaultMarkdown(
    "Phrasal-Verbs-ve-Kaliplar.md",
    pvGkMd,
    BASE_TIME
  );
  assert.equal(pvRes.detectedTrack, "PV+GK");
  assert.equal(pvRes.count, 4);
  assert.equal(pvRes.records["PV-001"].status, "biliyorum");
  assert.equal(pvRes.records["PV-002"], undefined);
  assert.equal(pvRes.records["PV-004"].status, "emin-degilim");
  assert.equal(pvRes.records["GK-001"].status, "aktif");
  assert.equal(pvRes.records["GK-002"].status, "bilmiyorum");

  const edMd = `### \`ED-001\` **make a mistake** — hata yapmak \`[Durum: bilmiyorum]\`\n`;
  const edRes = importVaultMarkdown("Dogal-Esdizimler.md", edMd, BASE_TIME);
  assert.equal(edRes.detectedTrack, "ED");
  assert.equal(edRes.records["ED-001"].status, "bilmiyorum");

  // Agent summary export
  const bundle = makeSampleBundle();
  const summary = exportAgentSummary(bundle, {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME },
    "A1-0005": { id: "A1-0005", status: "bilmiyorum", updatedAt: BASE_TIME },
    "PV-001": { id: "PV-001", status: "emin-degilim", updatedAt: BASE_TIME },
    "ED-001": { id: "ED-001", status: "bilmiyorum", updatedAt: BASE_TIME },
  });
  assert.match(summary, /# İngilizce Çalışma Özeti/);
  assert.match(summary, /`A1-0005` \(above\)/);
  assert.match(summary, /`PV-001` \(get up\)/);
  assert.match(summary, /`ED-001` \(make a mistake\)/);
  assert.match(summary, /\*\*Bilmiyorum \(1\):\*\*/);
  assert.match(summary, /\*\*Emin değilim \(1\):\*\*/);
});

test("sync: UTF-8 Base64 roundtrip and GitHub Contents API sync (update, 404 create, 409 conflict)", async () => {
  const sampleText = "Türkçe karakterler: ğüşiöç İĞÜŞÖÇ — ✅ ❌";
  assert.equal(decodeBase64Utf8(encodeBase64Utf8(sampleText)), sampleText);

  const remoteJson = exportProgressJson(
    {
      "A1-0001": { id: "A1-0001", status: "aktif", updatedAt: 5000 },
      "PV-001": { id: "PV-001", status: "emin-degilim", updatedAt: 4000 },
    },
    DEFAULT_ENGLISH_SETTINGS,
    { "2026-12-05": { checked: 8, reviewed: 2 } }
  );

  // 1) Normal merge + PUT with SHA
  let putPayload: Record<string, unknown> | null = null;
  const mockFetchUpdate = (async (
    input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1]
  ) => {
    void input;
    if (!init || init.method === "GET") {
      return new Response(
        JSON.stringify({
          sha: "remote-sha-123",
          content: encodeBase64Utf8(remoteJson),
          encoding: "base64",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    putPayload = JSON.parse(String(init.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({ commit: { sha: "commit-abc" } }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  const updateRes = await syncWithGitHubRepo({
    token: "ghp_testtoken",
    owner: "smitelagwar",
    repo: "ikinci-beyin",
    branch: "main",
    path: "projects/ingilizce/progress.json",
    localProgress: {
      "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 1000 },
      "A1-0005": { id: "A1-0005", status: "bilmiyorum", updatedAt: 6000 },
    },
    localActivity: { "2026-12-06": { checked: 5, reviewed: 1 } },
    settings: DEFAULT_ENGLISH_SETTINGS,
    fetchImpl: mockFetchUpdate,
  });

  assert.equal(updateRes.created, false);
  assert.equal(updateRes.added, 1);
  assert.equal(updateRes.updated, 1);
  assert.equal(updateRes.commitSha, "commit-abc");
  assert.equal(updateRes.mergedProgress["A1-0001"].status, "aktif");
  assert.equal(updateRes.mergedProgress["A1-0005"].status, "bilmiyorum");
  assert.equal(updateRes.mergedProgress["PV-001"].status, "emin-degilim");
  assert.ok(putPayload);
  assert.equal((putPayload as Record<string, unknown>).sha, "remote-sha-123");

  // 2) 404 creates new file without SHA
  let createBody: Record<string, unknown> | null = null;
  const mockFetchCreate = (async (
    _input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1]
  ) => {
    if (!init || init.method === "GET") {
      return new Response(JSON.stringify({ message: "Not Found" }), {
        status: 404,
      });
    }
    createBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({ commit: { sha: "commit-new" } }), {
      status: 201,
    });
  }) as typeof fetch;

  const createRes = await syncWithGitHubRepo({
    token: "ghp_testtoken",
    owner: "smitelagwar",
    repo: "ikinci-beyin",
    branch: "main",
    path: "projects/ingilizce/progress.json",
    localProgress: {
      "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 1000 },
    },
    localActivity: {},
    settings: DEFAULT_ENGLISH_SETTINGS,
    fetchImpl: mockFetchCreate,
  });
  assert.equal(createRes.created, true);
  assert.equal(createRes.commitSha, "commit-new");
  assert.ok(createBody);
  assert.equal("sha" in (createBody as Record<string, unknown>), false);

  // 3) 409 SHA conflict throws crisp Turkish error
  const mockFetchConflict = (async (
    _input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1]
  ) => {
    if (!init || init.method === "GET") {
      return new Response(
        JSON.stringify({ sha: "stale-sha", content: encodeBase64Utf8(remoteJson) }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ message: "Conflict" }), { status: 409 });
  }) as typeof fetch;

  await assert.rejects(
    () =>
      syncWithGitHubRepo({
        token: "ghp_testtoken",
        owner: "smitelagwar",
        repo: "ikinci-beyin",
        branch: "main",
        path: "projects/ingilizce/progress.json",
        localProgress: {},
        localActivity: {},
        settings: DEFAULT_ENGLISH_SETTINGS,
        fetchImpl: mockFetchConflict,
      }),
    /GitHub çakışması \(409\)/
  );
});
