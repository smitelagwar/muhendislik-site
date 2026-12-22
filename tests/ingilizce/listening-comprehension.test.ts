import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  LISTENING_LEVEL_META,
  LISTENING_LEVEL_ORDER,
  LISTENING_PASSAGES,
  LISTENING_SKILL_LABELS,
} from "../../src/lib/ingilizce/listening-comprehension-data";
import {
  LISTENING_PLAYBACK_MODES,
  buildVisiblePassageDotIndices,
  computeLevelMasterySummaries,
  computeListeningStats,
  countPassagesByLevel,
  createEmptyListeningProgress,
  evaluateListeningChoice,
  filterListeningPassages,
  findRecommendedListeningLevel,
  findResumePassageIndex,
  getListeningPlaybackMode,
  getNextListeningPlaybackSpeed,
  joinPassageEnglish,
  parseListeningProgress,
  splitSentenceWithEvidence,
} from "../../src/lib/ingilizce/listening-comprehension";
import {
  applyArticulatedPhonemeBreaths,
  applyThoughtGroupPhonemeBreaths,
  formatArticulatedBrowserSentence,
  formatThoughtGroupsForSpeech,
  planVitsScales,
  prepareBrowserSpeech,
} from "../../src/lib/ingilizce/speech-pronunciation";
import { buildClientCacheKey } from "../../src/lib/ingilizce/speech";

function byId(id: string) {
  const found = LISTENING_PASSAGES.find((p) => p.id === id);
  assert.ok(found, `Parça bulunamadı: ${id}`);
  return found;
}

describe("Dinle ve Anla (162 Parça · A1–C2) — İçerik & Pedagojik Bütünlük", () => {
  it("contains 162 unique, well-structured multi-sentence passages evenly split across A1–C2 (27 per level)", () => {
    assert.equal(LISTENING_PASSAGES.length, 162);
    assert.deepEqual(LISTENING_LEVEL_ORDER, ["A1", "A2", "B1", "B2", "C1", "C2"]);

    const counts = countPassagesByLevel();
    assert.equal(counts.ALL, 162);
    for (const lvl of LISTENING_LEVEL_ORDER) {
      assert.equal(counts[lvl], 27, `${lvl} seviyesi tam 27 parça içermeli`);
      assert.ok(
        LISTENING_LEVEL_META[lvl].titleTr.length >= 4,
        `Eksik seviye başlığı: ${lvl}`
      );
      assert.ok(
        LISTENING_LEVEL_META[lvl].subtitleTr.length >= 16,
        `Eksik seviye alt başlığı: ${lvl}`
      );
    }

    // CEFR sıralaması korunmalı: A1 -> A2 -> B1 -> B2 -> C1 -> C2
    let lastLevelIdx = 0;
    const ids = new Set<string>();
    const topics = new Set<string>();
    const correctDistribution = [0, 0, 0];
    const levelCorrectDist: Record<string, [number, number, number]> = {
      A1: [0, 0, 0],
      A2: [0, 0, 0],
      B1: [0, 0, 0],
      B2: [0, 0, 0],
      C1: [0, 0, 0],
      C2: [0, 0, 0],
    };

    const ttsHostilePattern =
      /\b(?:Dr|Mr|Mrs|Ms|St|etc|e\.g|i\.e)\.|\b[ap]\.m\.|[$%]/i;

    for (const p of LISTENING_PASSAGES) {
      assert.ok(!ids.has(p.id), `Tekrarlanan parça ID: ${p.id}`);
      ids.add(p.id);

      const normalizedTopic = p.topicTr.trim().toLowerCase();
      assert.ok(
        !topics.has(normalizedTopic),
        `Tekrarlanan konu başlığı (${p.id}): "${p.topicTr}"`
      );
      topics.add(normalizedTopic);

      const levelIdx = LISTENING_LEVEL_ORDER.indexOf(p.level);
      assert.ok(levelIdx >= 0, `Geçersiz seviye (${p.id}): ${p.level}`);
      assert.ok(
        levelIdx >= lastLevelIdx,
        `CEFR sıralaması bozuldu (${p.id}): ${p.level}`
      );
      lastLevelIdx = levelIdx;

      assert.ok(
        LISTENING_SKILL_LABELS[p.skill],
        `Geçersiz beceri etiketi (${p.id}): ${p.skill}`
      );
      assert.ok(p.topicTr.trim().length >= 5, `Kısa konu başlığı: ${p.id}`);
      assert.ok(
        p.listeningLensTr.trim().length >= 25,
        `Kısa dinleme ipucu: ${p.id}`
      );
      assert.ok(
        p.teacherNoteTr.trim().length >= 30,
        `Kısa öğretmen notu: ${p.id}`
      );

      // Her parça 3 bağlantılı İngilizce cümle ve doğal Türkçe çeviri içermeli
      assert.equal(
        p.sentences.length,
        3,
        `3 cümle bekleniyordu (${p.id}), bulunan: ${p.sentences.length}`
      );
      for (const s of p.sentences) {
        assert.ok(
          s.en.trim().length >= 20,
          `Kısa İngilizce cümle (${p.id}): "${s.en}"`
        );
        assert.ok(
          s.tr.trim().length >= 18,
          `Kısa Türkçe çeviri (${p.id}): "${s.tr}"`
        );
        assert.ok(
          /[.!?]$/.test(s.en.trim()),
          `İngilizce cümle noktalama ile bitmeli (${p.id}): ${s.en}`
        );
        assert.ok(
          !ttsHostilePattern.test(s.en),
          `TTS kısaltma/sembol riski (${p.id}): "${s.en}"`
        );
      }

      // Kritik kanıt parçası gerçekten cümlelerden birinde birebir geçmeli
      const hasEvidenceMatch = p.sentences.some((s) =>
        splitSentenceWithEvidence(s.en, p.keyEvidenceEn).some(
          (seg) => seg.highlighted
        )
      );
      assert.ok(
        hasEvidenceMatch,
        `keyEvidenceEn cümlelerden birinde eşleşmiyor (${p.id}): "${p.keyEvidenceEn}"`
      );
      assert.ok(
        joinPassageEnglish(p)
          .toLowerCase()
          .includes(p.keyEvidenceEn.trim().toLowerCase()),
        `keyEvidenceEn birleşik metinde yok (${p.id})`
      );

      // Tam olarak 3 seçenek, özgün metinler, dengeli uzunluklar (uzunluk ipucu yok!)
      assert.equal(p.options.length, 3);
      const optionTexts = new Set(p.options.map((o) => o.textTr.trim()));
      assert.equal(optionTexts.size, 3, `Tekrarlanan seçenek (${p.id})`);

      const lengths = p.options.map((o) => o.textTr.trim().length);
      const minLen = Math.min(...lengths);
      const maxLen = Math.max(...lengths);
      assert.ok(
        maxLen <= minLen * 1.9,
        `Seçenek uzunlukları dengesiz (${p.id}): ${JSON.stringify(lengths)}`
      );

      for (const opt of p.options) {
        assert.ok(
          opt.whyTr.trim().length >= 25,
          `Seçenek öğretmen açıklaması yetersiz (${p.id})`
        );
      }

      assert.ok(
        p.correctIndex === 0 || p.correctIndex === 1 || p.correctIndex === 2
      );
      correctDistribution[p.correctIndex] += 1;
      levelCorrectDist[p.level][p.correctIndex] += 1;
    }

    // Genel doğru şık dağılımı tam dengeli olmalı (A/B/C her biri 54 kez)
    assert.deepEqual(correctDistribution, [54, 54, 54]);

    // Her CEFR seviyesinin kendi içinde de tam dengeli dağılım olmalı (tam [9, 9, 9])
    for (const lvl of LISTENING_LEVEL_ORDER) {
      const dist = levelCorrectDist[lvl];
      assert.deepEqual(
        dist,
        [9, 9, 9],
        `${lvl} seviyesi doğru şık dağılımı tam [9, 9, 9] olmalı: ${JSON.stringify(dist)}`
      );
    }
  });
});

describe("Dinle ve Anla — Değerlendirme, Filtreleme, Kategori Merkezi ve Depolama", () => {
  it("evaluates choices accurately and highlights evidence cleanly", () => {
    const lc01 = byId("lc-01"); // correctIndex === 1
    const right = evaluateListeningChoice(lc01, 1);
    assert.equal(right.isCorrect, true);
    assert.equal(right.correctIndex, 1);
    assert.ok(right.correctWhyTr.includes("Doğru"));

    const wrong = evaluateListeningChoice(lc01, 0);
    assert.equal(wrong.isCorrect, false);
    assert.notEqual(wrong.selectedWhyTr, wrong.correctWhyTr);

    const highlighted = splitSentenceWithEvidence(
      lc01.sentences[2].en,
      lc01.keyEvidenceEn
    );
    assert.equal(highlighted.filter((s) => s.highlighted).length, 1);
    assert.equal(
      highlighted.map((s) => s.text).join(""),
      lc01.sentences[2].en
    );
  });

  it("filters by level, parses/sanitizes persisted progress, and computes stats", () => {
    assert.equal(filterListeningPassages("ALL").length, 162);
    for (const lvl of LISTENING_LEVEL_ORDER) {
      assert.equal(filterListeningPassages(lvl).length, 27);
    }

    const empty = createEmptyListeningProgress();
    const emptyStats = computeListeningStats(empty);
    assert.equal(emptyStats.totalPassages, 162);
    assert.equal(emptyStats.answeredCount, 0);
    assert.equal(emptyStats.accuracyPct, null);

    const parsed = parseListeningProgress(
      JSON.stringify({
        version: 1,
        records: {
          "lc-01": {
            firstTryCorrect: true,
            lastChoice: 1,
            mastered: true,
            attempts: 1,
            updatedAt: 1700000000000,
          },
          "lc-21": {
            firstTryCorrect: false,
            lastChoice: 0,
            mastered: true,
            attempts: 2,
            updatedAt: 1700000001000,
          },
          "non-existent-id": {
            firstTryCorrect: true,
            lastChoice: 0,
            mastered: true,
            attempts: 1,
            updatedAt: 1700000002000,
          },
          "lc-03": {
            firstTryCorrect: true,
            lastChoice: 99,
            mastered: true,
            attempts: 1,
          },
        },
      })
    );

    assert.deepEqual(Object.keys(parsed.records), ["lc-01", "lc-21"]);
    const stats = computeListeningStats(parsed);
    assert.equal(stats.answeredCount, 2);
    assert.equal(stats.masteredCount, 2);
    assert.equal(stats.firstTryCorrectCount, 1);
    assert.equal(stats.accuracyPct, 50);

    // Bozuk JSON güvenli biçimde boş duruma dönmeli
    assert.equal(
      computeListeningStats(parseListeningProgress("{broken-json")).answeredCount,
      0
    );
  });

  it("computes per-level mastery summaries, smart resume index, recommended level, and dot pagination", () => {
    const progress = createEmptyListeningProgress();
    // Fresh user -> recommended A1, all summaries 0/20
    assert.deepEqual(findRecommendedListeningLevel(progress), {
      level: "A1",
      isResume: false,
    });
    const freshSummaries = computeLevelMasterySummaries(progress);
    assert.equal(freshSummaries.length, 6);
    assert.equal(freshSummaries[0].level, "A1");
    assert.equal(freshSummaries[0].total, 27);
    assert.equal(freshSummaries[0].mastered, 0);
    assert.equal(freshSummaries[0].firstUnmasteredIndex, 0);

    // Master first two A1 passages (lc-21, lc-22) -> A1 resumes at index 2 and remains recommended
    const a1Passages = filterListeningPassages("A1");
    progress.records[a1Passages[0].id] = {
      firstTryCorrect: true,
      lastChoice: a1Passages[0].correctIndex,
      mastered: true,
      attempts: 1,
      updatedAt: 100,
    };
    progress.records[a1Passages[1].id] = {
      firstTryCorrect: true,
      lastChoice: a1Passages[1].correctIndex,
      mastered: true,
      attempts: 1,
      updatedAt: 200,
    };

    assert.equal(findResumePassageIndex(a1Passages, progress), 2);
    assert.deepEqual(findRecommendedListeningLevel(progress), {
      level: "A1",
      isResume: true,
    });

    // Master all 20 A1 passages -> recommended advances to A2, A1 resume wraps cleanly to 0
    for (const p of a1Passages) {
      progress.records[p.id] = {
        firstTryCorrect: true,
        lastChoice: p.correctIndex,
        mastered: true,
        attempts: 1,
        updatedAt: 300,
      };
    }
    assert.equal(findResumePassageIndex(a1Passages, progress), 0);
    assert.deepEqual(findRecommendedListeningLevel(progress), {
      level: "A2",
      isResume: true,
    });

    // Dot pagination: 20 passages show all 20 dots; 120 passages show a compact 12-dot window
    const smallDots = buildVisiblePassageDotIndices(20, 5, 20);
    assert.equal(smallDots.length, 20);
    assert.equal(smallDots[0], 0);
    assert.equal(smallDots[19], 19);

    const largeDotsMid = buildVisiblePassageDotIndices(120, 50, 12);
    assert.equal(largeDotsMid.length, 12);
    assert.ok(largeDotsMid.includes(50));
    assert.ok(largeDotsMid[0] > 0 && largeDotsMid[11] < 119);

    const largeDotsStart = buildVisiblePassageDotIndices(120, 0, 12);
    assert.equal(largeDotsStart[0], 0);
    assert.equal(largeDotsStart[11], 11);

    const largeDotsEnd = buildVisiblePassageDotIndices(120, 119, 12);
    assert.equal(largeDotsEnd[0], 108);
    assert.equal(largeDotsEnd[11], 119);
  });
});

describe("Dinle ve Anla — 3. Okuma Modu (Tane tane / Thought Groups)", () => {
  it("exposes three calibrated playback modes, Tane tane label, and deterministic single-button cycling", () => {
    assert.deepEqual(
      LISTENING_PLAYBACK_MODES.map((m) => m.id),
      ["normal", "slow", "articulated"]
    );

    const normal = getListeningPlaybackMode("normal");
    const slow = getListeningPlaybackMode("slow");
    const articulated = getListeningPlaybackMode("articulated");

    assert.equal(normal.label, "Normal 1.0×");
    assert.equal(slow.label, "Yavaş 0.78×");
    assert.equal(articulated.label, "Tane tane");
    assert.equal(normal.rate, 1);
    assert.equal(normal.delivery, "natural");
    assert.equal(slow.rate, 0.78);
    assert.equal(slow.delivery, "natural");
    assert.equal(articulated.delivery, "articulated");
    // Tane tane mod kelime içi hız olarak yavaş 0.78× kadar sürüklenmez, normalden sakin kalır
    assert.ok(articulated.rate > slow.rate && articulated.rate < normal.rate);
    assert.ok(articulated.betweenSentencePauseMs > slow.betweenSentencePauseMs);

    // Tek tuş döngüsü: Normal 1.0× -> Yavaş 0.78× -> Tane tane -> Normal 1.0×
    assert.equal(getNextListeningPlaybackSpeed("normal"), "slow");
    assert.equal(getNextListeningPlaybackSpeed("slow"), "articulated");
    assert.equal(getNextListeningPlaybackSpeed("articulated"), "normal");
  });

  it("adds subtle Piper VITS micro-breaths and weak-word clarity without robotic periods", () => {
    const phonemeIdMap: Record<string, readonly number[]> = {
      "^": [1],
      _: [0],
      $: [2],
      " ": [3],
      ",": [4],
      ".": [5],
      "ˈ": [120],
      "ˌ": [121],
      w: [30],
      i: [21],
      "ː": [122],
      "ɜ": [60],
      k: [23],
      "ɪ": [74],
      "ŋ": [80],
      a: [14],
      "ʊ": [105],
      t: [32],
    };

    // "We were working out." -> we ve were vurgusuz zayıf kelimeler
    const input = [
      "w",
      "i",
      "ː",
      " ",
      "w",
      "ɜ",
      "ː",
      " ",
      "w",
      "ˈ",
      "ɜ",
      "ː",
      "k",
      "ɪ",
      "ŋ",
      " ",
      "ˈ",
      "a",
      "ʊ",
      "t",
      ".",
    ];

    const out = applyArticulatedPhonemeBreaths(input, phonemeIdMap, "en-US");

    // Kelime aralarına yapay düşen nokta veya liste virgülü ASLA eklenmemeli
    assert.equal(out.filter((p) => p === ".").length, 1);
    assert.equal(out[out.length - 1], ".");
    assert.equal(out.filter((p) => p === ",").length, 0);

    // 3 kelime arası boşluğun her biri 3× boşluk nefesine genişlemeli (toplam 9 boşluk)
    assert.equal(out.filter((p) => p === " ").length, 9);

    // Zayıf "we" ve "were" kelimelerine yumuşak ikincil vurgu (ˌ) kazandırılmalı, ana vurgular (ˈ) korunmalı
    assert.equal(out.filter((p) => p === "ˌ").length, 2);
    assert.equal(out.filter((p) => p === "ˈ").length, 2);

    // Mevcut noktalama sınırında (ör. ", ") boşluk çiftlenmemeli
    const withComma = ["w", "i", "ː", ",", " ", "w", "ˈ", "ɜ", "ː", "k", "."];
    const commaOut = applyArticulatedPhonemeBreaths(
      withComma,
      phonemeIdMap,
      "en-US"
    );
    assert.equal(commaOut.filter((p) => p === " ").length, 1);

    // Türkçe metin değiştirilmeden geçmeli
    assert.deepEqual(
      applyArticulatedPhonemeBreaths(input, phonemeIdMap, "tr-TR"),
      input
    );
  });

  it("calibrates VITS scales for articulated delivery between normal and slow with crisper articulation", () => {
    const base = {
      baseNoiseScale: 0.667,
      baseLengthScale: 1,
      baseNoiseW: 0.8,
      utteranceKind: "sentence" as const,
      phonemeCount: 48,
      lang: "en-US" as const,
    };

    const normalScales = planVitsScales({
      ...base,
      requestedRate: 1,
      delivery: "natural",
    });
    const slowScales = planVitsScales({
      ...base,
      requestedRate: 0.78,
      delivery: "natural",
    });
    const articulatedScales = planVitsScales({
      ...base,
      requestedRate: 0.86,
      delivery: "articulated",
    });

    assert.ok(articulatedScales.lengthScale > normalScales.lengthScale);
    assert.ok(articulatedScales.lengthScale < slowScales.lengthScale);
    assert.ok(articulatedScales.noiseW < normalScales.noiseW);
    assert.ok(articulatedScales.noiseScale < normalScales.noiseScale);
  });

  it("formats browser articulated speech into natural micro-breath chunks across all 360 listening sentences", () => {
    const example = formatArticulatedBrowserSentence(
      "We were working out at the gym before it started raining."
    );
    assert.ok(example.includes(", "));
    const stripPunct = (s: string) =>
      s
        .replace(/[,.;:!?—–]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    assert.equal(
      stripPunct(example),
      stripPunct("We were working out at the gym before it started raining.")
    );
    assert.ok(!/\b(the|a|an|to|of|at|in|on|for|with),/i.test(example));

    const plan = prepareBrowserSpeech(
      "We were planning to hike along the coast early on Saturday morning.",
      "en-US",
      0.86,
      "articulated"
    );
    assert.ok(plan.rate >= 0.8 && plan.rate <= 0.92);
    assert.ok(plan.text.includes(", "));

    // 3 kelimelik edat öbekleri ("of heavy wind") sıfat ile isim arasından bölünmemeli
    const prepCheck = formatArticulatedBrowserSentence(
      "However, the forecast just warned of heavy wind and rain until late afternoon."
    );
    assert.ok(
      prepCheck.includes("of heavy wind"),
      `Edat öbeği bölündü: ${prepCheck}`
    );

    // 120 parçadaki 360 cümlenin tamamında kelime kaybı veya çift virgül olmamalı
    for (const passage of LISTENING_PASSAGES) {
      for (const sent of passage.sentences) {
        const formatted = formatArticulatedBrowserSentence(sent.en);
        assert.equal(
          stripPunct(formatted),
          stripPunct(sent.en),
          `Kelime bütünlüğü bozuldu (${passage.id}): ${formatted}`
        );
        assert.ok(
          !formatted.includes(",,"),
          `Çift virgül oluştu (${passage.id}): ${formatted}`
        );
        assert.ok(
          !/\b(the|a|an|to|of|my|our|their),/i.test(formatted),
          `Asılı artikel/edat virgülü (${passage.id}): ${formatted}`
        );
      }
    }
  });

  it("enforces hand-crafted native English Thought Groups (breathGroups) across all 486 sentences", () => {
    const stripPunct = (s: string) =>
      s
        .replace(/[,.;:!?—–]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    let totalSentences = 0;
    for (const passage of LISTENING_PASSAGES) {
      for (const sent of passage.sentences) {
        totalSentences += 1;
        assert.ok(
          Array.isArray(sent.breathGroups),
          `breathGroups eksik (${passage.id}): ${sent.en}`
        );
        assert.ok(
          sent.breathGroups.length >= 2 && sent.breathGroups.length <= 7,
          `Öbek sayısı 2–7 aralığında olmalı (${passage.id}): ${sent.breathGroups.length}`
        );

        // Öbeklerin boşlukla birleşimi orijinal cümleyle HARFİYEN eşleşmeli
        const rejoined = sent.breathGroups.map((g) => g.trim()).join(" ");
        assert.equal(
          rejoined,
          sent.en.trim(),
          `breathGroups orijinal cümleyle birebir örtüşmüyor (${passage.id}):\n  rejoined: ${rejoined}\n  en:       ${sent.en}`
        );

        for (const group of sent.breathGroups) {
          const cleanGroup = group.trim();
          assert.ok(cleanGroup.length > 0, `Boş nefes öbeği (${passage.id})`);
          // Öbek sonunda asılı artikel veya iyelik zamiri bırakılmamalı
          assert.ok(
            !/\b(the|a|an|my|our|their)$/i.test(cleanGroup),
            `Öbek sonunda asılı artikel/iyelik (${passage.id}): "${cleanGroup}"`
          );
        }

        const spoken = formatThoughtGroupsForSpeech(sent.breathGroups);
        assert.equal(
          stripPunct(spoken),
          stripPunct(sent.en),
          `formatThoughtGroupsForSpeech kelime kaybı (${passage.id}): ${spoken}`
        );
        assert.ok(
          !spoken.includes(",,") &&
            !spoken.includes(":,") &&
            !spoken.includes(";,") &&
            !spoken.includes("—,") &&
            !spoken.includes(", —"),
          `Çift/bozuk noktalama (${passage.id}): ${spoken}`
        );
      }
    }

    assert.equal(totalSentences, 486);

    // Mevcut noktalama ("However," / "Good news:" / em-dash) çiftlenmemeli
    const lc01Sent2 = byId("lc-01").sentences[1];
    assert.equal(
      formatThoughtGroupsForSpeech(lc01Sent2.breathGroups),
      "However, the forecast just warned, of heavy wind and rain, until late afternoon."
    );
    const lc08Sent1 = byId("lc-08").sentences[0];
    assert.ok(
      formatThoughtGroupsForSpeech(lc08Sent1.breathGroups).startsWith(
        "Good news: the X-ray confirmed,"
      )
    );
    assert.equal(
      formatThoughtGroupsForSpeech(["The plan works —", "at least on paper."]),
      "The plan works — at least on paper."
    );
  });

  it("applies Thought-Group phoneme breaths at phrase boundaries and gently clarifies 3+-phoneme unstressed words while keeping short articles natural", () => {
    const phonemeIdMap: Record<string, readonly number[]> = {
      "^": [1],
      _: [0],
      $: [2],
      " ": [3],
      ",": [4],
      ":": [6],
      "—": [7],
      ".": [5],
      "ˈ": [120],
      "ˌ": [121],
      ð: [40],
      ə: [41],
      w: [30],
      i: [21],
      "ː": [122],
      f: [18],
      ɔ: [50],
      ɹ: [51],
      h: [19],
      a: [14],
      ɪ: [74],
      k: [23],
      t: [32],
      u: [35],
    };

    // "the [ðə] for [fɔɹ], to [tu] hike [ˈhaɪk]."
    // - "the" (2 fonem) yapay ikincil vurgu ALMAMALI
    // - "for" (3 fonem, vurgusuz) hafif ikincil vurgu (ˌ) ALMALI
    // - "hike" zaten ana vurgulu (ˈ) olduğu için bozulmamalı
    // - virgül sınırındaki boşluk tam 2 boşluğa genişlemeli, öbek içi boşluklar tek kalmalı
    const input = [
      "ð",
      "ə",
      " ",
      "f",
      "ɔ",
      "ɹ",
      ",",
      " ",
      "t",
      "u",
      " ",
      "ˈ",
      "h",
      "a",
      "ɪ",
      "k",
      ".",
    ];
    const out = applyThoughtGroupPhonemeBreaths(input, phonemeIdMap, "en-US");

    // 2 öbek içi boşluk + 2 virgül sonrası boşluk = 4 boşluk
    assert.equal(out.filter((p) => p === " ").length, 4);
    assert.equal(out.filter((p) => p === ".").length, 1);
    assert.equal(out.filter((p) => p === ",").length, 1);
    // Sadece "for" (3 fonem) ikincil vurgu alır; "the" (2) ve "to" (2) doğal akışta kalır
    assert.equal(out.filter((p) => p === "ˌ").length, 1);
    assert.equal(out.filter((p) => p === "ˈ").length, 1);
    // "the" başında ˌ yok
    assert.equal(out[0], "ð");

    // Türkçe metin değiştirilmeden geçmeli
    assert.deepEqual(
      applyThoughtGroupPhonemeBreaths(input, phonemeIdMap, "tr-TR"),
      input
    );
  });

  it("uses explicit hand-crafted breathGroups in prepareBrowserSpeech for both long and short A1 utterances", () => {
    const lc01First = byId("lc-01").sentences[0];
    const plan = prepareBrowserSpeech(
      lc01First.en,
      "en-US",
      0.85,
      "articulated",
      lc01First.breathGroups
    );
    assert.equal(plan.rate, 0.85);
    assert.equal(
      plan.text,
      "We were planning, to hike along the coast, early on Saturday morning."
    );

    // Kısa A1 cümleleri (4–5 kelime) de explicit breathGroups ile Tane tane öbeklenmeli
    const shortA1Plan = prepareBrowserSpeech(
      "I want a small coffee.",
      "en-US",
      0.85,
      "articulated",
      ["I want", "a small coffee."]
    );
    assert.equal(shortA1Plan.rate, 0.85);
    assert.equal(shortA1Plan.text, "I want, a small coffee.");
  });

  it("isolates audio cache keys between natural, generic articulated, and Thought-Group deliveries (v3)", () => {
    const lc01First = byId("lc-01").sentences[0];
    const naturalKey = buildClientCacheKey(
      "en_US-lessac-medium",
      "en-US",
      0.85,
      lc01First.en,
      undefined,
      "natural"
    );
    const defaultKey = buildClientCacheKey(
      "en_US-lessac-medium",
      "en-US",
      0.85,
      lc01First.en
    );
    const articulatedGenericKey = buildClientCacheKey(
      "en_US-lessac-medium",
      "en-US",
      0.85,
      lc01First.en,
      undefined,
      "articulated"
    );
    const thoughtGroupKey = buildClientCacheKey(
      "en_US-lessac-medium",
      "en-US",
      0.85,
      lc01First.en,
      undefined,
      "articulated",
      lc01First.breathGroups
    );

    assert.equal(naturalKey, defaultKey);
    assert.notEqual(naturalKey, articulatedGenericKey);
    assert.notEqual(articulatedGenericKey, thoughtGroupKey);
    assert.ok(articulatedGenericKey.includes("::darticulated-v3::"));
    assert.ok(thoughtGroupKey.includes("::darticulated-v3::tg3-5-4::"));
  });
});
