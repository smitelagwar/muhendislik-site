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
  evaluateMutatorPrediction,
  explainMutationDelta,
  mutateSentence,
  MUTATOR_CORE_SENTENCES,
  MUTATOR_CURATED_RECIPES,
  type MutatorCondition,
  type MutatorModal,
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
  CHRONOLOGICAL_STOP_META,
  CHRONOLOGICAL_TENSE_ORDER,
  chronologicalIndexToTenseId,
  coordinateToChronologicalTenseId,
  coordinateToTimeZone,
  getAllTenseIds,
  TENSE_COMPARE_PRESETS,
  TENSE_DEFINITIONS,
  TENSE_GUIDANCE,
  TENSE_SCENARIOS,
  tenseIdToChronologicalCoordinate,
  tenseIdToChronologicalIndex,
  timeZoneToCoordinate,
} from "../../src/lib/ingilizce/grammar-tense-timeline";
import {
  ADVANCED_TENSE_EXAMPLES,
  CORE_SCENARIO_POLARITIES,
  resolveTimelineSentenceView,
} from "../../src/lib/ingilizce/grammar-tense-timeline-advanced";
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
      VOICE_REFLEX_DRILLS.length >= 60,
      `En az 60 sesli refleks görevi bekleniyor (mevcut: ${VOICE_REFLEX_DRILLS.length})`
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
      // Every targetEn and acceptedVariant must pass its own validator cleanly
      for (const variant of [d.targetEn, ...d.acceptedVariants]) {
        const res = evaluateVoiceReflexAttempt(d, variant);
        assert.equal(
          res.verdict,
          "mastered",
          `Voice Reflex kabul edilen varyant doğrulanamadı (${d.id}): ${variant}`
        );
        assert.equal(res.grammarPassed, true, `Grammar geçmedi (${d.id}): ${variant}`);
        assert.equal(res.detectedTrapTr, null, `Kendi tuzağına takıldı (${d.id}): ${variant}`);
      }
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
  it("defines all 12 tenses and complete 12x8 = 96 scenario examples", () => {
    const allIds = getAllTenseIds();
    assert.equal(allIds.length, 12);
    assert.equal(TENSE_SCENARIOS.length, 8);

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
    assert.equal(totalExamples, 96);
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

  it("maps 12 chronological stops monotonically and round-trips all coordinates", () => {
    const allIds = getAllTenseIds();
    assert.equal(CHRONOLOGICAL_TENSE_ORDER.length, 12);
    assert.equal(CHRONOLOGICAL_STOP_META.length, 12);
    assert.equal(new Set(CHRONOLOGICAL_TENSE_ORDER).size, 12);
    for (const tid of allIds) {
      assert.ok(
        CHRONOLOGICAL_TENSE_ORDER.includes(tid),
        `Kronolojik sıradan eksik zaman: ${tid}`
      );
    }

    for (let i = 0; i < CHRONOLOGICAL_STOP_META.length; i++) {
      const stop = CHRONOLOGICAL_STOP_META[i];
      assert.equal(stop.index, i);
      assert.equal(stop.tenseId, CHRONOLOGICAL_TENSE_ORDER[i]);
      assert.equal(chronologicalIndexToTenseId(i), stop.tenseId);
      assert.equal(tenseIdToChronologicalIndex(stop.tenseId), i);
      assert.equal(tenseIdToChronologicalCoordinate(stop.tenseId), stop.axisX);
      assert.equal(coordinateToChronologicalTenseId(stop.axisX), stop.tenseId);
      if (i > 0) {
        assert.ok(
          stop.axisX > CHRONOLOGICAL_STOP_META[i - 1].axisX,
          `axisX kesin artan olmalı: ${stop.tenseId}`
        );
      }
    }
    assert.equal(coordinateToChronologicalTenseId(0), CHRONOLOGICAL_TENSE_ORDER[0]);
    assert.equal(coordinateToChronologicalTenseId(100), CHRONOLOGICAL_TENSE_ORDER[11]);
  });

  it("provides complete 96 B2-C2 complex examples, real polarity transforms, and guidance blueprints", () => {
    const allIds = getAllTenseIds();
    const assertHighlightInSentence = (sentence: string, highlight: string) => {
      const parts = highlight
        .split("...")
        .map((p) => p.trim())
        .filter(Boolean);
      assert.ok(parts.length >= 1, `Boş highlight: ${sentence}`);
      let cursor = 0;
      const lower = sentence.toLowerCase();
      for (const part of parts) {
        const idx = lower.indexOf(part.toLowerCase(), cursor);
        assert.ok(
          idx >= 0,
          `Highlight parçası '${part}' cümlede sırasıyla bulunmalı: ${sentence}`
        );
        cursor = idx + part.length;
      }
    };

    for (const tid of allIds) {
      const guide = TENSE_GUIDANCE[tid];
      assert.ok(guide, `Eksik TENSE_GUIDANCE: ${tid}`);
      for (const pol of ["positive", "negative", "question"] as const) {
        assert.ok(guide[pol].formula.length > 3);
        assert.ok(guide[pol].howToTr.length > 10);
        assert.ok(guide[pol].slots.length >= 3);
      }
      assert.ok(guide.correctVsWrong.wrongEn.length > 6);
      assert.ok(guide.correctVsWrong.rightEn.length > 6);
      assert.notEqual(guide.correctVsWrong.wrongEn, guide.correctVsWrong.rightEn);
      assert.ok(guide.correctVsWrong.whyTr.length > 12);
    }

    let totalResolvedVariants = 0;
    for (const sc of TENSE_SCENARIOS) {
      for (const tid of allIds) {
        const corePol = CORE_SCENARIO_POLARITIES[sc.id]?.[tid];
        assert.ok(corePol, `Eksik temel polarity: ${sc.id} / ${tid}`);
        assertHighlightInSentence(corePol.negative.en, corePol.negative.highlight);
        assertHighlightInSentence(corePol.question.en, corePol.question.highlight);
        assert.ok(
          corePol.question.en.endsWith("?"),
          `Temel soru '?' ile bitmeli: ${corePol.question.en}`
        );

        const adv = ADVANCED_TENSE_EXAMPLES[sc.id]?.[tid];
        assert.ok(adv, `Eksik ileri örnek: ${sc.id} / ${tid}`);
        assertHighlightInSentence(adv.en, adv.highlight);
        assert.ok(
          adv.en.toLowerCase().includes(adv.anchorClauseEn.toLowerCase()),
          `anchorClauseEn '${adv.anchorClauseEn}' ileri cümlede geçmeli: ${adv.en}`
        );
        assert.ok(adv.anchorLabelTr.length >= 3);
        assert.ok(adv.slots.length >= 3);
        assertHighlightInSentence(adv.negative.en, adv.negative.highlight);
        assertHighlightInSentence(adv.question.en, adv.question.highlight);
        assert.ok(
          adv.question.en.endsWith("?"),
          `İleri soru '?' ile bitmeli: ${adv.question.en}`
        );

        const corePos = resolveTimelineSentenceView({
          scenarioId: sc.id,
          tenseId: tid,
          complexity: "core",
          polarity: "positive",
        });
        const coreNeg = resolveTimelineSentenceView({
          scenarioId: sc.id,
          tenseId: tid,
          complexity: "core",
          polarity: "negative",
        });
        const coreQ = resolveTimelineSentenceView({
          scenarioId: sc.id,
          tenseId: tid,
          complexity: "core",
          polarity: "question",
        });
        const advPos = resolveTimelineSentenceView({
          scenarioId: sc.id,
          tenseId: tid,
          complexity: "advanced",
          polarity: "positive",
        });
        const advNeg = resolveTimelineSentenceView({
          scenarioId: sc.id,
          tenseId: tid,
          complexity: "advanced",
          polarity: "negative",
        });
        const advQ = resolveTimelineSentenceView({
          scenarioId: sc.id,
          tenseId: tid,
          complexity: "advanced",
          polarity: "question",
        });

        assert.notEqual(corePos.en, coreNeg.en);
        assert.notEqual(corePos.en, coreQ.en);
        assert.notEqual(corePos.en, advPos.en);
        assert.notEqual(advPos.en, advNeg.en);
        assert.notEqual(advPos.en, advQ.en);
        assert.ok(advPos.slots.length >= 3);
        totalResolvedVariants += 6;
      }
    }
    assert.equal(totalResolvedVariants, 576);
  });
});

describe("Lab 3: Canlı Cümle Mutasyon Makinesi — Exhaustive Morphological Integrity", () => {
  it("generates grammatically clean English, natural Turkish, exact blueprint slots, and unique mistakes across all 1,848 combinations", () => {
    assert.equal(MUTATOR_CORE_SENTENCES.length, 14);

    const tenses: MutatorTense[] = [
      "present",
      "present-continuous",
      "past",
      "past-continuous",
      "present-perfect",
      "future",
    ];
    const modals: MutatorModal[] = ["can", "should", "must"];
    const voices: MutatorVoice[] = ["active", "passive"];
    const polarities: MutatorPolarity[] = ["positive", "negative", "question"];
    const conditions: MutatorCondition[] = ["real", "second", "third"];
    const registers: MutatorRegister[] = ["casual", "formal"];

    let checkedCount = 0;
    const assertCombination = (
      core: (typeof MUTATOR_CORE_SENTENCES)[number],
      state: {
        tense: MutatorTense;
        voice: MutatorVoice;
        polarity: MutatorPolarity;
        modal: MutatorModal;
        condition: MutatorCondition;
        register: MutatorRegister;
      }
    ) => {
      const res = mutateSentence(core, state);
      assert.ok(res.en.length > 10);
      assert.ok(res.tr.length > 8);
      assert.ok(!/\s{2,}/.test(res.en), `Çift boşluk hatası: ${res.en}`);
      assert.ok(
        !/\(olumsuz\)/.test(res.tr),
        `Doğal olmayan Türkçe olumsuzlama: ${res.tr}`
      );
      assert.ok(
        !/\b(\p{L}+)\s+\1\b/iu.test(res.tr),
        `Türkçede tekrarlanan bitişik kelime: ${res.tr}`
      );
      assert.ok(
        !/(?:ecektı|acaktıi|ulılırdı|ililirdi|etmıyor|gelmıyor|ederme|edilirme)/.test(
          res.tr
        ),
        `Türkçe ek uyum hatası: ${res.tr}`
      );
      assert.equal(
        res.en.endsWith("?"),
        state.polarity === "question",
        `Soru işareti uyumsuzluğu: ${res.en}`
      );
      assert.equal(
        res.en.endsWith("."),
        state.polarity !== "question",
        `Nokta uyumsuzluğu: ${res.en}`
      );
      assert.equal(res.tenseLockedByCondition, state.condition !== "real");
      assert.equal(
        res.tenseLockedByModal,
        state.condition === "real" && state.modal !== "none"
      );

      // Cümle mimarisi bloklarının birleşimi res.en ile birebir eşleşmeli
      assert.ok(res.slots.length >= 4, `Eksik blueprint blokları: ${res.en}`);
      const reconstructed = res.slots
        .map((s) => s.tokenEn)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      assert.equal(
        reconstructed,
        res.en,
        `Blueprint birleşimi res.en ile eşleşmeli (${core.id}): ${reconstructed} !== ${res.en}`
      );

      // Doğru vs. Yanlış kontrastı asla aynı cümle olmamalı
      assert.equal(res.commonMistake.rightEn, res.en);
      assert.notEqual(
        res.commonMistake.wrongEn.toLowerCase(),
        res.commonMistake.rightEn.toLowerCase(),
        `Yanlış ve doğru örnek aynı olamaz: ${res.en}`
      );
      assert.ok(res.commonMistake.whyTr.length > 15);
      checkedCount++;
    };

    for (const core of MUTATOR_CORE_SENTENCES) {
      for (const voice of voices) {
        for (const polarity of polarities) {
          for (const register of registers) {
            // 6 real tenses (modal = none)
            for (const tense of tenses) {
              assertCombination(core, {
                tense,
                voice,
                polarity,
                modal: "none",
                condition: "real",
                register,
              });
            }
            // 3 real modals (can / should / must)
            for (const modal of modals) {
              assertCombination(core, {
                tense: "present",
                voice,
                polarity,
                modal,
                condition: "real",
                register,
              });
            }
            // 2 conditionals (second / third)
            for (const condition of conditions) {
              if (condition === "real") continue;
              assertCombination(core, {
                tense: "present",
                voice,
                polarity,
                modal: "none",
                condition,
                register,
              });
            }
          }
        }
      }
    }
    // 14 sentences × (6 tenses + 3 modals + 2 conditionals = 11) × 2 voices × 3 polarities × 2 registers = 1,848!
    assert.equal(checkedCount, 1848);
  });

  it("produces exact passive, continuous passive, modal, delta explanations, recipes, diff tokens, and prediction checks", () => {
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

    // Present Continuous Passive ("is being built")
    const presContPassive = mutateSentence(core, {
      tense: "present-continuous",
      voice: "passive",
      polarity: "positive",
      modal: "none",
      condition: "real",
      register: "casual",
    });
    assert.equal(
      presContPassive.en,
      "The prototype is being built by the designer on schedule."
    );
    assert.equal(
      presContPassive.tr,
      "Prototip tasarımcı tarafından takvime uygun olarak oluşturuluyor."
    );

    // Past Continuous Passive Formal Negative on plural object ("the packages")
    const packageCore = MUTATOR_CORE_SENTENCES[3];
    const pastContPassiveNeg = mutateSentence(packageCore, {
      tense: "past-continuous",
      voice: "passive",
      polarity: "negative",
      modal: "none",
      condition: "real",
      register: "formal",
    });
    assert.equal(
      pastContPassiveNeg.en,
      "The packages were not being delivered by the courier before noon."
    );
    assert.equal(
      pastContPassiveNeg.tr,
      "Paketler kurye tarafından öğleden önce teslim edilmiyordu."
    );

    // Modal Passive Formal & Formal "cannot"
    const modalPassive = mutateSentence(core, {
      tense: "present",
      voice: "passive",
      polarity: "positive",
      modal: "must",
      condition: "real",
      register: "formal",
    });
    assert.equal(
      modalPassive.en,
      "The prototype must be developed by the designer on schedule."
    );
    assert.equal(modalPassive.tenseLockedByModal, true);

    const modalCannot = mutateSentence(core, {
      tense: "present",
      voice: "active",
      polarity: "negative",
      modal: "can",
      condition: "real",
      register: "formal",
    });
    assert.equal(
      modalCannot.en,
      "The designer cannot develop the prototype on schedule."
    );

    // Delta-aware explanation must describe the exact changed axis (e.g. Present → Past)
    const pastState = { ...DEFAULT_MUTATOR_STATE, tense: "past" as const };
    const deltaTense = explainMutationDelta(core, DEFAULT_MUTATOR_STATE, pastState);
    assert.ok(
      deltaTense.includes("Geçmiş Zaman") && deltaTense.includes("built"),
      `Zaman değişimi doğrudan açıklanmalı: ${deltaTense}`
    );

    const passiveState = { ...pastState, voice: "passive" as const };
    const deltaVoice = explainMutationDelta(core, pastState, passiveState);
    assert.ok(
      deltaVoice.includes("Edilgen") && deltaVoice.includes("the prototype"),
      `Çatı değişimi doğrudan açıklanmalı: ${deltaVoice}`
    );

    // Curated recipes produce distinct, valid sentences
    assert.equal(MUTATOR_CURATED_RECIPES.length, 6);
    const recipeOutputs = new Set(
      MUTATOR_CURATED_RECIPES.map((r) => mutateSentence(core, r.state).en)
    );
    assert.equal(recipeOutputs.size, 6);

    // Prediction evaluator: exact, contraction-only mismatch, and partial
    const exactPred = evaluateMutatorPrediction(
      "the prototype is being built by the designer on schedule",
      presContPassive.en
    );
    assert.equal(exactPred.isExact, true);
    assert.equal(exactPred.matchedCount, exactPred.targetCount);

    const regMismatch = evaluateMutatorPrediction(
      "The designer can't develop the prototype on schedule.",
      modalCannot.en
    );
    assert.equal(regMismatch.isExact, false);
    assert.equal(regMismatch.isRegisterOnlyMismatch, true);

    const partialPred = evaluateMutatorPrediction(
      "The prototype is built by the designer on schedule.",
      presContPassive.en
    );
    assert.equal(partialPred.isExact, false);
    assert.ok(
      partialPred.tokens.some((t) => t.word === "being" && t.status === "missing")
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
  it("contains 36 unique B2–C2 sentences (12/12/12) whose segments reconstruct the exact fullEn", () => {
    assert.equal(XRAY_SENTENCES.length, 36);
    assert.equal(filterXraySentences("B2").length, 12);
    assert.equal(filterXraySentences("C1").length, 12);
    assert.equal(filterXraySentences("C2").length, 12);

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
    const c1_01 = XRAY_SENTENCES.find((x) => x.id === "xr-c1-01")!;
    assert.equal(
      reconstructXraySentence(c1_01, 1),
      "The new tram line cut commute times in half."
    );
    const b2_10 = XRAY_SENTENCES.find((x) => x.id === "xr-b2-10")!;
    assert.equal(
      reconstructXraySentence(b2_10, 2),
      "Younger engineers increasingly prioritize flexible remote schedules."
    );
    const c1_07 = XRAY_SENTENCES.find((x) => x.id === "xr-c1-07")!;
    assert.equal(
      reconstructXraySentence(c1_07, 1),
      "Little did Wall Street analysts anticipate that the central bank would announce such an aggressive rate cut."
    );
    const c2_07 = XRAY_SENTENCES.find((x) => x.id === "xr-c2-07")!;
    assert.equal(
      reconstructXraySentence(c2_07, 1),
      "The retailer cut its annual forecast."
    );
    const b2_11 = XRAY_SENTENCES.find((x) => x.id === "xr-b2-11")!;
    assert.equal(
      reconstructXraySentence(b2_11, 1),
      "What ultimately persuaded commuters to switch was the reliability of five-minute departures."
    );
    const c1_10 = XRAY_SENTENCES.find((x) => x.id === "xr-c1-10")!;
    assert.equal(
      reconstructXraySentence(c1_10, 1),
      "Should the municipal bond measure pass, regional hospitals will expand emergency trauma capacity."
    );
    const c2_10 = XRAY_SENTENCES.find((x) => x.id === "xr-c2-10")!;
    assert.equal(
      reconstructXraySentence(c2_10, 1),
      "The appellate panel insisted that the agency narrow its subpoena."
    );
    const c2_11 = XRAY_SENTENCES.find((x) => x.id === "xr-c2-11")!;
    assert.equal(
      reconstructXraySentence(c2_11, 1),
      "The more aggressively platforms optimize feeds, the less patience readers retain for nuanced reporting."
    );
    const c2_12 = XRAY_SENTENCES.find((x) => x.id === "xr-c2-12")!;
    assert.equal(
      reconstructXraySentence(c2_12, 1),
      "The treaty negotiators inserted binding verification timelines."
    );
  });
});

describe("Lab 5: Türkçe Beyin Tuzak Avcısı — Cases & 55-Rule Live Scanner", () => {
  it("validates all curated Turklish cases, token joins, culprit indices, and balanced fix distribution", () => {
    assert.ok(
      TURKLISH_CASES.length >= 60,
      `En az 60 Turklish vakası bekleniyor (mevcut: ${TURKLISH_CASES.length})`
    );
    assert.ok(
      TURKLISH_SCANNER_PRESETS.length >= 6,
      `En az 6 tarayıcı hazır metni bekleniyor (mevcut: ${TURKLISH_SCANNER_PRESETS.length})`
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

    // No spoiler hints inside fixChoices, and every correctEn + bonusExample must scan clean
    for (const c of TURKLISH_CASES) {
      for (const ch of c.fixChoices) {
        assert.ok(
          !ch.includes("kaldırılır") && !ch.includes("doğal değil"),
          `Seçenek cevabı ele vermemeli (${c.id}): ${ch}`
        );
      }
      for (const cleanEx of [c.correctEn, ...c.bonusExamples.map((b) => b.en)]) {
        const res = scanTurklishText(cleanEx);
        assert.equal(
          res.clean,
          true,
          `Temiz örnek yanlış pozitif verdi (${c.id}): ${cleanEx} -> ${res.hits.map((h) => h.ruleId).join(",")}`
        );
      }
    }

    // False-positive precision guards for tricky valid American English
    const trickyValidSentences = [
      "She closed the laptop and walked out.",
      "Open your laptop and check the spreadsheet.",
      "Do not stress about the deadline.",
      "She is explaining her research methodology clearly.",
      "He spent an hour explaining them clearly.",
      "Volunteers arrived to feed the stray dogs.",
      "It depends to a large extent on the budget.",
      "I am not sure when you will return.",
      "Please tell me when he will arrive.",
      "He is happily married with two kids.",
      "We work with very like-minded engineers.",
      "She reached to the top shelf for the jar.",
      "The open window let in fresh air.",
    ];
    for (const valid of trickyValidSentences) {
      const res = scanTurklishText(valid);
      assert.equal(
        res.clean,
        true,
        `Geçerli İngilizce cümlede yanlış pozitif: "${valid}" -> ${res.hits.map((h) => h.ruleId).join(",")}`
      );
    }

    // Capitalized sentence-initial & city arrive-to precision
    assert.equal(
      scanTurklishText("Arrived to Chicago before noon.").suggestedRewriteEn,
      "Arrived in Chicago before noon."
    );
    assert.equal(
      scanTurklishText("Arriving to the hotel at noon.").suggestedRewriteEn,
      "Arriving at the hotel at noon."
    );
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


