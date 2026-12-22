import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PRODUCTION_ITEMS,
  SRS_VARIANT_BANK,
  TRANSFORMATION_CHAINS,
} from "../../src/lib/ingilizce/grammar-lab-data-active";
import {
  AUDIO_PATTERN_ITEMS,
  MEANING_FIRST_ITEMS,
  MINIMAL_PAIR_DRILLS,
} from "../../src/lib/ingilizce/grammar-lab-data-core";
import {
  getMeaningFirstExamples,
  getMinimalPairExamples,
} from "../../src/lib/ingilizce/grammar-lab-examples";
import {
  buildQuickDiagnosticQueue,
  computeLabOverallStats,
  computeWeakCategoryBreakdown,
  createEmptyGrammarLabSnapshot,
  DAY_MS,
  deterministicShuffle,
  evaluateSentenceProduction,
  formatSrsNextDueLabel,
  getDueSrsEntries,
  GRAMMAR_LAB_METHODS,
  inferErrorCategoryFromUnitId,
  normalizeGrammarLabSnapshot,
  pickFreshSrsVariant,
  recordLabMethodCompletion,
  recordLabMistake,
  recordLabSrsReview,
  recordTopicDrillCompletion,
  removeLabSrsEntry,
  SRS_INTERVAL_DAYS,
  validateGrammarLabCorpus,
} from "../../src/lib/ingilizce/grammar-lab-srs";
import {
  getTopicLabById,
  getTopicLabSolvedCount,
  GRAMMAR_TOPIC_LABS,
  searchTopicLabs,
} from "../../src/lib/ingilizce/grammar-lab-topics";

describe("6-Method Active Grammar Studio — Corpus & Integrity", () => {
  it("passes full structural validation across all 6 methods with 0 errors", () => {
    const errors = validateGrammarLabCorpus();
    assert.deepEqual(
      errors,
      [],
      `Korpus bütünlük hataları bulundu:\n${errors.join("\n")}`
    );
  });

  it("covers all 6 methods, 24 topic labs, 852+ examples, and A1-C2 levels richly", () => {
    assert.equal(GRAMMAR_LAB_METHODS.length, 6);
    assert.equal(MEANING_FIRST_ITEMS.length, 30);
    assert.equal(MINIMAL_PAIR_DRILLS.length, 42);
    assert.equal(GRAMMAR_TOPIC_LABS.length, 24);
    assert.ok(TRANSFORMATION_CHAINS.length >= 18);
    assert.ok(PRODUCTION_ITEMS.length >= 30);
    assert.ok(AUDIO_PATTERN_ITEMS.length >= 30);
    assert.ok(SRS_VARIANT_BANK.length >= 32);

    const levels = new Set(MEANING_FIRST_ITEMS.map((i) => i.level));
    assert.equal(levels.size, 6, "Meaning-First tüm A1–C2 seviyelerini kapsamalı");

    const topicLevels = new Set(GRAMMAR_TOPIC_LABS.map((t) => t.primaryLevel));
    assert.equal(topicLevels.size, 6, "Odak konu atölyeleri A1–C2 tüm seviyeleri kapsamalı");

    const fewPairEx = getMinimalPairExamples("mp-a1-01");
    assert.ok(fewPairEx);
    assert.equal(fewPairEx.side0.length, 5);
    assert.equal(fewPairEx.side1.length, 5);

    const mfEx = getMeaningFirstExamples("mf-b1-01");
    assert.ok(mfEx);
    assert.equal(mfEx.sideA.length, 4);
    assert.equal(mfEx.sideB.length, 4);

    const totalTopicExamples = GRAMMAR_TOPIC_LABS.reduce(
      (sum, t) => sum + t.examples.length,
      0
    );
    const totalTopicDrills = GRAMMAR_TOPIC_LABS.reduce(
      (sum, t) => sum + t.drills.length,
      0
    );
    assert.equal(totalTopicExamples, 192);
    assert.equal(totalTopicDrills, 144);
  });

  it("deterministicShuffle never returns the identical order for multi-chunk items", () => {
    const src = ["She", "does", "not", "drink", "coffee."];
    const shuffled = deterministicShuffle(src, "test-seed-1");
    assert.equal(shuffled.length, src.length);
    assert.notDeepEqual(shuffled, src);
    assert.deepEqual(
      deterministicShuffle(src, "test-seed-1"),
      shuffled,
      "Aynı tohum aynı sırayı üretmeli"
    );
  });
});

describe("Active Production & Transformation Evaluator", () => {
  it("accepts natural contractions, full forms, and flexible punctuation", () => {
    const r1 = evaluateSentenceProduction(
      "she doesn't work on saturdays",
      ["She doesn't work on Saturdays.", "She does not work on Saturdays."],
      "She doesn't work on Saturdays."
    );
    assert.equal(r1.correct, true);

    const r2 = evaluateSentenceProduction(
      "She does not work on Saturdays!",
      ["She doesn't work on Saturdays."],
      "She doesn't work on Saturdays."
    );
    assert.equal(r2.correct, true);

    const r3 = evaluateSentenceProduction(
      "I've lived here for five years",
      ["I have lived here for five years."],
      "I have lived here for five years."
    );
    assert.equal(r3.correct, true);

    const r4 = evaluateSentenceProduction(
      "She'd already left when I arrived",
      ["She had already left when I arrived."],
      "She had already left when I arrived."
    );
    assert.equal(r4.correct, true);
  });

  it("rejects wrong tense/structure and produces informative wordDiff", () => {
    const res = evaluateSentenceProduction(
      "She don't works on Saturdays",
      ["She doesn't work on Saturdays.", "She does not work on Saturdays."],
      "She doesn't work on Saturdays."
    );
    assert.equal(res.correct, false);
    assert.ok(res.wordDiff.some((w) => !w.ok));
    assert.ok(res.wordDiff.some((w) => w.ok));

    const contractionDiff = evaluateSentenceProduction(
      "She doesn't drink coffee every morning.",
      ["She doesn't drink green tea every morning."],
      "She doesn't drink green tea every morning."
    );
    assert.equal(contractionDiff.correct, false);
    assert.equal(
      contractionDiff.wordDiff.find((w) => w.token === "doesn't")?.ok,
      true
    );
    assert.equal(
      contractionDiff.wordDiff.find((w) => w.token === "coffee")?.ok,
      false
    );
  });
});

describe("Personal Mistake Notebook & Spaced Repetition (SRS)", () => {
  it("progresses through 1d -> 3d -> 7d -> 14d -> 30d boxes and rotates to fresh unseen sentences", () => {
    const t0 = 1_700_000_000_000;
    let snap = createEmptyGrammarLabSnapshot();

    snap = recordLabMistake(
      snap,
      {
        id: "mf:mf-b1-01",
        sourceMethod: "meaning-first",
        category: "tense",
        level: "B1",
        unitId: "b1-01",
        ruleTitleTr: "Present Perfect vs. Past Simple",
        originalSentence: "I have lived in Izmir for five years.",
        explanationTr: "Hâlâ süren durum için Present Perfect kullanılır.",
      },
      t0
    );

    const entry1 = snap.srsEntries["mf:mf-b1-01"];
    assert.equal(entry1.box, 1);
    assert.equal(entry1.nextDueAt, t0 + SRS_INTERVAL_DAYS[0] * DAY_MS);
    assert.equal(formatSrsNextDueLabel(entry1.nextDueAt, t0), "1 gün sonra");
    assert.equal(getDueSrsEntries(snap, t0).length, 0);
    assert.equal(getDueSrsEntries(snap, t0 + DAY_MS).length, 1);

    // 1. Tekrar (Gün 1) -> doğru -> Kutu 2 (3 gün)
    const variant1 = pickFreshSrsVariant(entry1);
    assert.notEqual(
      variant1.fullSentence.toLowerCase(),
      entry1.originalSentence.toLowerCase()
    );
    const t1 = t0 + DAY_MS;
    snap = recordLabSrsReview(snap, entry1.id, true, t1);
    assert.equal(snap.srsEntries[entry1.id].box, 2);
    assert.equal(
      snap.srsEntries[entry1.id].nextDueAt,
      t1 + SRS_INTERVAL_DAYS[1] * DAY_MS
    );

    // 2. Tekrar (Gün 4) -> farklı bir cümle seçilmeli!
    const variant2 = pickFreshSrsVariant(snap.srsEntries[entry1.id]);
    assert.notEqual(
      variant2.id,
      variant1.id,
      "İkinci tekrarda farklı bir cümle sorulmalı"
    );

    const t2 = t1 + 3 * DAY_MS;
    snap = recordLabSrsReview(snap, entry1.id, true, t2);
    assert.equal(snap.srsEntries[entry1.id].box, 3);
    assert.equal(
      snap.srsEntries[entry1.id].nextDueAt,
      t2 + SRS_INTERVAL_DAYS[2] * DAY_MS
    );

    // 3. Tekrar -> yanlış yaparsa Kutu 1'e (1 gün) geri düşmeli
    const t3 = t2 + 7 * DAY_MS;
    snap = recordLabSrsReview(snap, entry1.id, false, t3);
    assert.equal(snap.srsEntries[entry1.id].box, 1);
    assert.equal(snap.srsEntries[entry1.id].wrongCount, 2);
    assert.equal(
      snap.srsEntries[entry1.id].nextDueAt,
      t3 + SRS_INTERVAL_DAYS[0] * DAY_MS
    );
  });

  it("tracks category breakdown, completions, diagnostic queue, and entry removal cleanly", () => {
    const t0 = 1_700_000_000_000;
    let snap = createEmptyGrammarLabSnapshot();
    snap = recordLabMethodCompletion(snap, "meaning-first", MEANING_FIRST_ITEMS[0].id);
    snap = recordLabMistake(
      snap,
      {
        id: "mp:mp-a2-01",
        sourceMethod: "minimal-pairs",
        category: "preposition",
        level: "A2",
        unitId: "a1-05",
        ruleTitleTr: "Minimal Çift: on time vs. in time",
        originalSentence: "The train arrived on time.",
        explanationTr: "Tam saatinde için on time kullanılır.",
      },
      t0
    );

    const stats = computeLabOverallStats(snap, t0 + DAY_MS);
    assert.equal(stats.completedByMethod["meaning-first"], 1);
    assert.equal(stats.activeSrsCount, 1);
    assert.equal(stats.dueSrsCount, 1);
    assert.equal(stats.totalMistakeEvents, 1);

    const breakdown = computeWeakCategoryBreakdown(snap, t0 + DAY_MS);
    assert.equal(breakdown[0].category, "preposition");
    assert.equal(breakdown[0].mistakeCount, 1);

    // Normalization round-trip
    const roundTripped = normalizeGrammarLabSnapshot(JSON.parse(JSON.stringify(snap)));
    assert.deepEqual(roundTripped.completedIds, snap.completedIds);
    assert.equal(roundTripped.srsEntries["mp:mp-a2-01"].category, "preposition");

    // Quick diagnostic returns 6 distinct categories
    const diag = buildQuickDiagnosticQueue();
    assert.equal(diag.length, 6);
    assert.equal(new Set(diag.map((q) => q.category)).size, 6);

    // Roadmap unit -> category inference
    assert.equal(inferErrorCategoryFromUnitId("b1-03"), "voice");
    assert.equal(inferErrorCategoryFromUnitId("a1-05"), "preposition");

    // Remove entry
    snap = removeLabSrsEntry(snap, "mp:mp-a2-01");
    assert.equal(Object.keys(snap.srsEntries).length, 0);
  });

  it("supports 24 topic labs search, drill completion tracking, and topic-lab SRS persistence", () => {
    const t0 = 1_700_000_000_000;
    const topic24 = getTopicLabById("topic-24");
    assert.ok(topic24, "topic-24 bulunmalı");

    // Turkish-aware search
    const trSearch = searchTopicLabs("çeviri", "ALL");
    assert.ok(
      trSearch.some((t) => t.id === "topic-24"),
      "Türkçe arama 'çeviri' ile topic-24 bulunmalı"
    );
    const devrikSearch = searchTopicLabs("devrik", "ALL");
    assert.ok(
      devrikSearch.some((t) => t.id === "topic-20"),
      "Türkçe arama 'devrik' ile topic-20 bulunmalı"
    );
    const c1Only = searchTopicLabs("", "C1");
    assert.ok(c1Only.length >= 3);
    assert.ok(
      c1Only.every(
        (t) =>
          t.primaryLevel === "C1" ||
          t.levelRange.includes("C1") ||
          t.drills.some((d) => d.level === "C1")
      )
    );

    // Topic drill completion & SRS round-trip
    let snap = createEmptyGrammarLabSnapshot();
    const firstDrill = topic24.drills[0];
    snap = recordTopicDrillCompletion(snap, topic24.id, firstDrill.id);
    assert.equal(getTopicLabSolvedCount(topic24, snap), 1);

    snap = recordLabMistake(
      snap,
      {
        id: `topic:${topic24.id}:${firstDrill.id}`,
        sourceMethod: "topic-lab",
        category: topic24.category,
        level: topic24.primaryLevel,
        unitId: topic24.unitId,
        ruleTitleTr: topic24.title,
        originalSentence: firstDrill.fullSentence,
        explanationTr: firstDrill.explanationTr,
      },
      t0
    );

    const stats = computeLabOverallStats(snap, t0 + DAY_MS);
    assert.equal(stats.completedTopicDrills, 1);
    assert.equal(stats.totalTopicDrills, 144);
    assert.equal(stats.totalCompleted, 1);
    assert.equal(stats.dueSrsCount, 1);

    const roundTripped = normalizeGrammarLabSnapshot(
      JSON.parse(JSON.stringify(snap))
    );
    assert.deepEqual(
      roundTripped.completedTopicDrillIds,
      snap.completedTopicDrillIds
    );
    assert.equal(
      roundTripped.srsEntries[`topic:${topic24.id}:${firstDrill.id}`]
        ?.sourceMethod,
      "topic-lab"
    );
  });
});
