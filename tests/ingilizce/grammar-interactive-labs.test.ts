import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  countInteractiveLabsProgress,
  createEmptyInteractiveLabsProgress,
  parseInteractiveLabsProgress,
} from "../../src/lib/ingilizce/grammar-interactive-storage";
import {
  DEFAULT_MUTATOR_STATE,
  diffMutatedSentence,
  mutateSentence,
  MUTATOR_CORE_SENTENCES,
  type MutatorCondition,
  type MutatorPolarity,
  type MutatorRegister,
  type MutatorTense,
  type MutatorVoice,
} from "../../src/lib/ingilizce/grammar-sentence-mutator";
import {
  evaluateXraySelection,
  filterXraySentences,
  reconstructXraySentence,
  XRAY_ROLE_META,
  XRAY_SENTENCES,
} from "../../src/lib/ingilizce/grammar-sentence-xray";
import {
  coordinateToTimeZone,
  getAllTenseIds,
  TENSE_COMPARE_PRESETS,
  TENSE_DEFINITIONS,
  TENSE_SCENARIOS,
  timeZoneToCoordinate,
} from "../../src/lib/ingilizce/grammar-tense-timeline";
import {
  filterTurklishCases,
  getOrderedFixChoices,
  scanTurklishText,
  TURKLISH_CASES,
  TURKLISH_CATEGORIES,
  TURKLISH_SCANNER_PRESETS,
  TURKLISH_SCANNER_RULE_COUNT,
} from "../../src/lib/ingilizce/grammar-turklish-hunter";
import {
  evaluateVoiceReflexAttempt,
  filterVoiceReflexDrills,
  VOICE_REFLEX_CATEGORIES,
  VOICE_REFLEX_DRILLS,
} from "../../src/lib/ingilizce/grammar-voice-reflex";

describe("Lab 1: Sesli Gramer Refleksi — Drills & Dual Evaluation", () => {
  it("contains rich, unique drills covering all 8 categories and A1–C2 levels", () => {
    assert.ok(
      VOICE_REFLEX_DRILLS.length >= 30,
      `En az 30 sesli refleks görevi bekleniyor (mevcut: ${VOICE_REFLEX_DRILLS.length})`
    );
    const ids = new Set<string>();
    const levels = new Set<string>();
    const cats = new Set<string>();
    for (const d of VOICE_REFLEX_DRILLS) {
      assert.ok(!ids.has(d.id), `Tekrarlanan drill id: ${d.id}`);
      ids.add(d.id);
      levels.add(d.level);
      cats.add(d.category);
      assert.ok(d.sourceEn.length > 5);
      assert.ok(d.targetEn.length > 5);
      assert.ok(d.acceptedVariants.length >= 1);
      assert.ok(d.requiredAnyPatterns.length >= 1);
      assert.ok(d.hintChunks.length >= 2);
    }
    for (const c of VOICE_REFLEX_CATEGORIES) {
      assert.ok(cats.has(c.id), `Eksik refleks kategorisi: ${c.id}`);
    }
    for (const lvl of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
      assert.ok(levels.has(lvl), `Eksik CEFR seviyesi: ${lvl}`);
    }
    assert.ok(filterVoiceReflexDrills("B1", "ALL").length > 0);
  });

  it("grades exact transformations, contractions, traps, and weak pronunciation accurately", () => {
    const negDrill = VOICE_REFLEX_DRILLS.find((d) => d.id === "vr-neg-01")!;

    // Exact contraction
    const exact = evaluateVoiceReflexAttempt(
      negDrill,
      "She didn't work in Berlin."
    );
    assert.equal(exact.verdict, "mastered");
    assert.equal(exact.grammarPassed, true);
    assert.equal(exact.pronunciation.score, 100);

    // Full formal variant ("did not")
    const fullForm = evaluateVoiceReflexAttempt(
      negDrill,
      "She did not work in Berlin."
    );
    assert.equal(fullForm.verdict, "mastered");
    assert.equal(fullForm.grammarPassed, true);

    // Classic Turkish reflex trap: "didn't worked"
    const trap = evaluateVoiceReflexAttempt(
      negDrill,
      "She didn't worked in Berlin."
    );
    assert.equal(trap.grammarPassed, false);
    assert.equal(trap.verdict, "grammar-missed");
    assert.ok(
      trap.detectedTrapTr && trap.detectedTrapTr.includes("didn't"),
      "didn't worked tuzağı yakalanmalı"
    );

    // Passive 3rd cond trap: "If I would have known"
    const cond3 = VOICE_REFLEX_DRILLS.find((d) => d.id === "vr-cond-03")!;
    const condTrap = evaluateVoiceReflexAttempt(
      cond3,
      "If I would have known your number I would have called you"
    );
    assert.equal(condTrap.grammarPassed, false);
    assert.ok(condTrap.detectedTrapTr !== null);

    // Empty silence
    const empty = evaluateVoiceReflexAttempt(negDrill, "   ");
    assert.equal(empty.verdict, "no-speech");

    // Multi-clause regression checks: missing "yet" must fail vr-neg-04
    const yetDrill = VOICE_REFLEX_DRILLS.find((d) => d.id === "vr-neg-04")!;
    const missingYet = evaluateVoiceReflexAttempt(
      yetDrill,
      "She hasn't sent the invoice."
    );
    assert.equal(missingYet.grammarPassed, false);
    const withYet = evaluateVoiceReflexAttempt(
      yetDrill,
      "She hasn't sent the invoice yet."
    );
    assert.equal(withYet.verdict, "mastered");

    // 2nd Conditional must fail if user keeps present tense ("If I have...")
    const cond1 = VOICE_REFLEX_DRILLS.find((d) => d.id === "vr-cond-01")!;
    const badCond1 = evaluateVoiceReflexAttempt(
      cond1,
      "If I have enough time, I would join you."
    );
    assert.equal(badCond1.grammarPassed, false);
    assert.ok(badCond1.detectedTrapTr !== null);

    // Whisper digit output ("5 years") should pass vr-ts-01
    const ts1 = VOICE_REFLEX_DRILLS.find((d) => d.id === "vr-ts-01")!;
    const digitPass = evaluateVoiceReflexAttempt(
      ts1,
      "I have lived in Istanbul for 5 years."
    );
    assert.equal(digitPass.verdict, "mastered");
  });
});

describe("Lab 2: 12 Zaman Çizelgesi Simülatörü — Integrity & Coordinates", () => {
  it("defines all 12 tenses and complete 12x6 = 72 scenario examples", () => {
    const allIds = getAllTenseIds();
    assert.equal(allIds.length, 12);
    assert.equal(TENSE_SCENARIOS.length, 6);

    let totalExamples = 0;
    for (const tid of allIds) {
      const def = TENSE_DEFINITIONS[tid];
      assert.ok(def.formulaPositive.length > 3);
      assert.ok(def.formulaNegative.length > 3);
      assert.ok(def.formulaQuestion.length > 3);
      assert.ok(def.geometry.startX >= 0 && def.geometry.startX <= 100);
      assert.ok(def.geometry.endX >= 0 && def.geometry.endX <= 100);

      for (const sc of TENSE_SCENARIOS) {
        const ex = sc.examples[tid];
        assert.ok(ex, `Eksik senaryo örneği: ${sc.id} / ${tid}`);
        assert.ok(ex.en.length > 8);
        assert.ok(ex.tr.length > 6);
        assert.ok(
          ex.en.toLowerCase().includes(ex.highlight.toLowerCase()),
          `Highlight '${ex.highlight}' cümlede geçmeli: ${ex.en}`
        );
        totalExamples++;
      }
    }
    assert.equal(totalExamples, 72);
  });

  it("maps timeline scrub coordinates cleanly and validates all compare presets", () => {
    assert.equal(coordinateToTimeZone(15), "past");
    assert.equal(coordinateToTimeZone(50), "present");
    assert.equal(coordinateToTimeZone(85), "future");
    assert.equal(coordinateToTimeZone(timeZoneToCoordinate("past")), "past");
    assert.equal(coordinateToTimeZone(timeZoneToCoordinate("present")), "present");
    assert.equal(coordinateToTimeZone(timeZoneToCoordinate("future")), "future");

    assert.equal(TENSE_COMPARE_PRESETS.length, 6);
    for (const preset of TENSE_COMPARE_PRESETS) {
      assert.ok(TENSE_DEFINITIONS[preset.tenseA]);
      assert.ok(TENSE_DEFINITIONS[preset.tenseB]);
      assert.notEqual(preset.tenseA, preset.tenseB);
    }
  });
});

describe("Lab 3: Canlı Cümle Mutasyon Makinesi — Exhaustive Morphological Integrity", () => {
  it("generates grammatically clean English & natural Turkish across all combinations of all 10 core sentences", () => {
    assert.equal(MUTATOR_CORE_SENTENCES.length, 10);

    const tenses: MutatorTense[] = [
      "present",
      "past",
      "present-perfect",
      "future",
    ];
    const voices: MutatorVoice[] = ["active", "passive"];
    const polarities: MutatorPolarity[] = ["positive", "negative", "question"];
    const conditions: MutatorCondition[] = ["real", "second", "third"];
    const registers: MutatorRegister[] = ["casual", "formal"];

    let checkedCount = 0;
    for (const core of MUTATOR_CORE_SENTENCES) {
      for (const condition of conditions) {
        const activeTenses = condition === "real" ? tenses : (["present"] as MutatorTense[]);
        for (const tense of activeTenses) {
          for (const voice of voices) {
            for (const polarity of polarities) {
              for (const register of registers) {
                const res = mutateSentence(core, {
                  tense,
                  voice,
                  polarity,
                  condition,
                  register,
                });
                assert.ok(res.en.length > 10);
                assert.ok(res.tr.length > 8);
                assert.ok(
                  !/\s{2,}/.test(res.en),
                  `Çift boşluk hatası: ${res.en}`
                );
                assert.ok(
                  !/\(olumsuz\)/.test(res.tr),
                  `Doğal olmayan Türkçe olumsuzlama: ${res.tr}`
                );
                assert.ok(
                  !/\b(\p{L}+)\s+\1\b/iu.test(res.tr),
                  `Türkçede tekrarlanan bitişik kelime: ${res.tr}`
                );
                assert.ok(
                  !/(?:ecektı|acaktıi|ulılırdı|ililirdi)/.test(res.tr),
                  `Türkçe ek uyum hatası: ${res.tr}`
                );
                assert.equal(
                  res.en.endsWith("?"),
                  polarity === "question",
                  `Soru işareti uyumsuzluğu: ${res.en}`
                );
                assert.equal(
                  res.en.endsWith("."),
                  polarity !== "question",
                  `Nokta uyumsuzluğu: ${res.en}`
                );
                assert.equal(res.tenseLockedByCondition, condition !== "real");
                checkedCount++;
              }
            }
          }
        }
      }
    }
    // 10 sentences × (4 real tenses + 2 cond) × 2 voices × 3 polarities × 2 registers = 720 combinations!
    assert.equal(checkedCount, 720);
  });

  it("produces exact passive, question, formal, and diff token highlights", () => {
    const core = MUTATOR_CORE_SENTENCES[0]; // designer / prototype / build / develop
    const base = mutateSentence(core, DEFAULT_MUTATOR_STATE);
    assert.equal(base.en, "The designer builds the prototype on schedule.");

    const pastPassiveQ = mutateSentence(core, {
      tense: "past",
      voice: "passive",
      polarity: "question",
      condition: "real",
      register: "formal",
    });
    assert.equal(
      pastPassiveQ.en,
      "Was the prototype developed by the designer on schedule?"
    );

    const diff = diffMutatedSentence(base.en, pastPassiveQ.en);
    const changedWords = diff
      .filter((t) => t.kind === "changed")
      .map((t) => t.word);
    assert.ok(changedWords.includes("Was"));
    assert.ok(changedWords.includes("developed"));
    assert.ok(changedWords.includes("by"));

    // LCS word-order diff regression: Future Positive → Future Question must highlight fronted "Will"
    const futurePos = mutateSentence(core, {
      tense: "future",
      voice: "active",
      polarity: "positive",
      condition: "real",
      register: "casual",
    });
    const futureQ = mutateSentence(core, {
      tense: "future",
      voice: "active",
      polarity: "question",
      condition: "real",
      register: "casual",
    });
    const qDiff = diffMutatedSentence(futurePos.en, futureQ.en);
    const qChanged = qDiff
      .filter((t) => t.kind === "changed")
      .map((t) => t.word);
    assert.ok(
      qChanged.includes("Will"),
      `Olumlu → Soru geçişinde başa taşınan 'Will' vurgulanmalı: ${JSON.stringify(qChanged)}`
    );
  });
});

describe("Lab 4: Cümle Röntgeni (B2–C2) — Syntactic Integrity & Core-Finder", () => {
  it("contains 18 unique B2–C2 sentences whose segments reconstruct the exact fullEn", () => {
    assert.equal(XRAY_SENTENCES.length, 18);
    assert.equal(filterXraySentences("B2").length, 6);
    assert.equal(filterXraySentences("C1").length, 6);
    assert.equal(filterXraySentences("C2").length, 6);

    const ids = new Set<string>();
    for (const item of XRAY_SENTENCES) {
      assert.ok(!ids.has(item.id), `Tekrarlanan X-Ray id: ${item.id}`);
      ids.add(item.id);
      assert.ok(item.segments.length >= 4, `Yetersiz segment: ${item.id}`);

      // Segmentlerin birleşimi fullEn ile birebir aynı olmalı
      const joined = item.segments
        .map((s) => s.text.trim())
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      assert.equal(
        joined,
        item.fullEn,
        `Segment birleşimi fullEn ile uyuşmuyor (${item.id})`
      );

      // Tüm roller geçerli olmalı ve Katman 1 çekirdek boş olmamalı
      const layer1 = item.segments.filter((s) => s.layer === 1);
      assert.ok(layer1.length >= 2, `Katman 1 yetersiz: ${item.id}`);
      for (const seg of item.segments) {
        assert.ok(XRAY_ROLE_META[seg.role], `Geçersiz rol: ${seg.role}`);
      }

      // Katman 1, 2, 3 yeniden kurulumları temiz noktalama ile bitmeli
      for (const l of [1, 2, 3] as const) {
        const rec = reconstructXraySentence(item, l);
        assert.ok(rec.length > 8, `Boş katman ${l} çıktısı: ${item.id}`);
        assert.ok(/[.!?]$/.test(rec), `Noktalama eksik (${item.id} L${l}): ${rec}`);
        assert.ok(!/\s{2,}/.test(rec), `Çift boşluk (${item.id} L${l}): ${rec}`);
      }

      // Quiz hedef segmenti geçerli ve değerlendirici doğru/yanlış ayırmalı
      const okEval = evaluateXraySelection(item, item.quizTargetSegmentId);
      assert.equal(okEval.correct, true);
      const wrongSeg = item.segments.find(
        (s) => s.id !== item.quizTargetSegmentId
      )!;
      const badEval = evaluateXraySelection(item, wrongSeg.id);
      assert.equal(badEval.correct, false);
      assert.ok(badEval.feedbackTr.length > 20);
    }

    // Layer 1 & Layer 2 grammatical integrity regression checks
    const b2_03 = XRAY_SENTENCES.find((x) => x.id === "xr-b2-03")!;
    assert.equal(
      reconstructXraySentence(b2_03, 2),
      "The startup postponed its global launch until the payment bug was resolved."
    );
    const b2_05 = XRAY_SENTENCES.find((x) => x.id === "xr-b2-05")!;
    assert.equal(
      reconstructXraySentence(b2_05, 1),
      "It was the lack of clear examples that confused most first-time users."
    );
    const c1_02 = XRAY_SENTENCES.find((x) => x.id === "xr-c1-02")!;
    assert.equal(
      reconstructXraySentence(c1_02, 1),
      "Had the auditors flagged the discrepancy, the board would have avoided a costly regulatory penalty."
    );
    const c2_01 = XRAY_SENTENCES.find((x) => x.id === "xr-c2-01")!;
    assert.equal(
      reconstructXraySentence(c2_01, 1),
      "Were it not for the emergency liquidity reserve, several regional banks would face insolvency today."
    );
  });
});

describe("Lab 5: Türkçe Beyin Tuzak Avcısı — Cases & 42-Rule Live Scanner", () => {
  it("validates all curated Turklish cases, token joins, culprit indices, and balanced fix distribution", () => {
    assert.ok(
      TURKLISH_CASES.length >= 36,
      `En az 36 Turklish vakası bekleniyor (mevcut: ${TURKLISH_CASES.length})`
    );
    const ids = new Set<string>();
    const cats = new Set<string>();
    const correctSlots = new Set<number>();

    for (const c of TURKLISH_CASES) {
      assert.ok(!ids.has(c.id), `Tekrarlanan vaka id: ${c.id}`);
      ids.add(c.id);
      cats.add(c.category);

      const joinedBroken = c.brokenTokens.join(" ");
      assert.equal(
        joinedBroken,
        c.brokenEn,
        `Token birleşimi brokenEn ile uyuşmuyor (${c.id})`
      );
      assert.ok(c.culpritIndices.length >= 1);
      for (const idx of c.culpritIndices) {
        assert.ok(
          idx >= 0 && idx < c.brokenTokens.length,
          `Geçersiz culprit index (${c.id}): ${idx}`
        );
      }
      assert.equal(c.fixChoices.length, 3);
      assert.equal(c.bonusExamples.length, 2);

      const ordered = getOrderedFixChoices(c);
      assert.equal(ordered.choices.length, 3);
      assert.equal(
        ordered.choices[ordered.correctIndex],
        c.fixChoices[c.correctFixIndex]
      );
      correctSlots.add(ordered.correctIndex);
    }

    for (const cat of TURKLISH_CATEGORIES) {
      assert.ok(cats.has(cat.id), `Eksik Turklish kategorisi: ${cat.id}`);
      assert.ok(filterTurklishCases(cat.id).length >= 3);
    }
    // Deterministik karıştırma 0, 1 ve 2 düğmelerinin hepsini kullanmalı
    assert.equal(correctSlots.size, 3);
  });

  it("detects multi-trap presets and custom Turklish input offline with clean rewrites", () => {
    for (const preset of TURKLISH_SCANNER_PRESETS) {
      const report = scanTurklishText(preset.text);
      assert.equal(report.clean, false, `Preset yakalanmadı: ${preset.id}`);
      assert.ok(
        report.hits.length >= 3,
        `Preset en az 3 tuzak yakalamalı (${preset.id}): ${report.hits.length}`
      );
      // Düzeltilmiş cümle tekrar tarandığında temiz çıkmalı!
      const rescan = scanTurklishText(report.suggestedRewriteEn);
      assert.equal(
        rescan.clean,
        true,
        `Düzeltme sonrası hâlâ tuzak kaldı (${preset.id}): ${report.suggestedRewriteEn}`
      );
    }

    const custom = scanTurklishText(
      "I live here since 3 years and my friend gave me an advice."
    );
    assert.equal(custom.hits.length, 2);
    assert.ok(custom.suggestedRewriteEn.includes("for 3 years"));
    assert.ok(!custom.suggestedRewriteEn.includes("an advice"));

    const cleanSentence = scanTurklishText(
      "We discussed the quarterly plan and agreed on the next steps."
    );
    assert.equal(cleanSentence.clean, true);
    assert.equal(cleanSentence.hits.length, 0);

    // Tense-preserving & edge-case scanner regression checks
    assert.ok(TURKLISH_SCANNER_RULE_COUNT >= 45);
    assert.equal(
      scanTurklishText("She opened the light and closed the TV.").suggestedRewriteEn,
      "She turned on the light and turned off the TV."
    );
    assert.equal(
      scanTurklishText("He entered an important exam and won enough money.").suggestedRewriteEn,
      "He took an important exam and earned enough money."
    );
    assert.equal(
      scanTurklishText(
        "He is knowing that when he will arrive, everyone in the office are ready."
      ).suggestedRewriteEn,
      "He knows that when he arrives, everyone in the office is ready."
    );
    assert.equal(
      scanTurklishText(
        "I'm married with him and my mentor gave me an excellent advice."
      ).suggestedRewriteEn,
      "I'm married to him and my mentor gave me excellent advice."
    );
    assert.equal(
      scanTurklishText(
        "She opened the light and gave me an excellent advice while everyone in the office are married with their jobs."
      ).suggestedRewriteEn,
      "She turned on the light and gave me excellent advice while everyone in the office is married to their jobs."
    );
    assert.equal(
      scanTurklishText("One of my closest friend speaks English very good.").suggestedRewriteEn,
      "One of my closest friends speaks English very well."
    );
    assert.equal(
      scanTurklishText("He was not can attend, and I am looking forward to come.").suggestedRewriteEn,
      "He couldn't attend, and I am looking forward to coming."
    );

    // No spoiler hints inside fixChoices
    for (const c of TURKLISH_CASES) {
      for (const ch of c.fixChoices) {
        assert.ok(
          !ch.includes("kaldırılır") && !ch.includes("doğal değil"),
          `Seçenek cevabı ele vermemeli (${c.id}): ${ch}`
        );
      }
    }
  });
});

describe("Interactive Labs Persistence Storage — Parse & Count", () => {
  it("parses valid snapshots, sanitizes malformed input, and computes accurate counts", () => {
    const empty = createEmptyInteractiveLabsProgress();
    assert.equal(countInteractiveLabsProgress(empty).total, 0);

    const parsed = parseInteractiveLabsProgress(
      JSON.stringify({
        version: 1,
        voiceReflex: { "vr-neg-01": true, invalid: false },
        xray: { "xr-b2-01": true, "xr-c1-02": true },
        turklish: { "tk-prep-01": true },
      })
    );
    const counts = countInteractiveLabsProgress(parsed);
    assert.equal(counts.voiceReflex, 1);
    assert.equal(counts.xray, 2);
    assert.equal(counts.turklish, 1);
    assert.equal(counts.total, 4);

    assert.equal(
      countInteractiveLabsProgress(parseInteractiveLabsProgress("{broken-json"))
        .total,
      0
    );
  });
});


