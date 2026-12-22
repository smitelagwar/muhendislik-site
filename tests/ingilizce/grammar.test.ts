import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { findCorpusExamplesForUnit } from "../../src/lib/ingilizce/grammar-corpus";
import {
  buildMistakeReviewQueue,
  computeGrammarStats,
  deterministicShuffleChunks,
  evaluateGrammarExercise,
  getAdjacentGrammarUnits,
  getExerciseById,
  getGrammarUnitById,
  getGrammarUnitsByLevel,
  getNextRecommendedUnit,
  getUnitSolvedCount,
  GRAMMAR_LEVELS,
  GRAMMAR_UNITS,
  isUnitCompleted,
  searchGrammarCurriculum,
  validateGrammarCurriculum,
} from "../../src/lib/ingilizce/grammar-curriculum";
import {
  buildCefrLevelCards,
  buildGrammarPillarSummaries,
  groupTopicLabsByCategory,
} from "../../src/lib/ingilizce/grammar-hub-architecture";
import { createEmptyInteractiveLabsProgress } from "../../src/lib/ingilizce/grammar-interactive-storage";
import { createEmptyGrammarLabSnapshot } from "../../src/lib/ingilizce/grammar-lab-srs";
import { GRAMMAR_TOPIC_LABS } from "../../src/lib/ingilizce/grammar-lab-topics";
import {
  buildGuidedLessonPlan,
  clampGuidedStepIndex,
} from "../../src/lib/ingilizce/grammar-lesson-steps";
import {
  createEmptyGrammarSnapshot,
  markGrammarLessonRead,
  normalizeGrammarSnapshot,
  recordGrammarExerciseAttempt,
  resetGrammarUnitProgress,
} from "../../src/lib/ingilizce/grammar-storage";
import { GRAMMAR_LEVEL_IDS } from "../../src/lib/ingilizce/grammar-types";
import {
  resolveMobileBottomNavTab,
  shouldShowMobileBottomNav,
} from "../../src/lib/ingilizce/resume-deck";
import type { LexiconBundle } from "../../src/lib/ingilizce/types";

test("grammar curriculum passes full structural integrity validation (A1–C2)", () => {
  const errors = validateGrammarCurriculum();
  assert.deepEqual(errors, []);

  assert.equal(GRAMMAR_UNITS.length, 30);
  for (const level of GRAMMAR_LEVEL_IDS) {
    assert.ok(GRAMMAR_LEVELS[level]);
    const units = getGrammarUnitsByLevel(level);
    assert.equal(units.length, 5, `${level} should contain 5 units`);
  }

  // Sequential ordering 1..30
  GRAMMAR_UNITS.forEach((unit, idx) => {
    assert.equal(unit.order, idx + 1, `${unit.id} order should be ${idx + 1}`);
  });

  // Rich content counts
  const totalExamples = GRAMMAR_UNITS.reduce((s, u) => s + u.examples.length, 0);
  const totalPairs = GRAMMAR_UNITS.reduce((s, u) => s + u.minimalPairs.length, 0);
  const totalTraps = GRAMMAR_UNITS.reduce((s, u) => s + u.traps.length, 0);
  const totalExercises = GRAMMAR_UNITS.reduce((s, u) => s + u.exercises.length, 0);

  assert.ok(totalExamples >= 300, `expected >=300 examples, got ${totalExamples}`);
  assert.ok(totalPairs >= 90, `expected >=90 minimal pairs, got ${totalPairs}`);
  assert.ok(totalTraps >= 60, `expected >=60 traps, got ${totalTraps}`);
  assert.ok(totalExercises >= 210, `expected >=210 exercises, got ${totalExercises}`);

  // Every example highlight (except discontinuous "...") must appear in its English sentence
  for (const unit of GRAMMAR_UNITS) {
    for (const ex of unit.examples) {
      if (ex.highlight && !ex.highlight.includes("...")) {
        assert.ok(
          ex.en.toLowerCase().includes(ex.highlight.toLowerCase()),
          `Highlight "${ex.highlight}" not found in ${unit.id}: "${ex.en}"`
        );
      }
    }
  }

  // All 4 exercise modalities are represented across the curriculum
  const types = new Set(
    GRAMMAR_UNITS.flatMap((u) => u.exercises.map((e) => e.type))
  );
  assert.deepEqual(
    Array.from(types).sort(),
    ["cloze", "contrast", "error-fix", "order"]
  );
});

test("grammar evaluation covers cloze, contrast, order, and error-fix accurately", () => {
  const cloze = getExerciseById("a1-01-ex1")?.exercise;
  assert.ok(cloze && cloze.type === "cloze");
  assert.equal(
    evaluateGrammarExercise(cloze, { type: "cloze", selectedIndex: cloze.answerIndex }).correct,
    true
  );
  assert.equal(
    evaluateGrammarExercise(cloze, { type: "cloze", selectedIndex: 0 }).correct,
    false
  );

  const contrast = getExerciseById("a1-01-ex3")?.exercise;
  assert.ok(contrast && contrast.type === "contrast");
  assert.equal(
    evaluateGrammarExercise(contrast, {
      type: "contrast",
      selectedIndex: contrast.answerIndex,
    }).correct,
    true
  );
  assert.equal(
    evaluateGrammarExercise(contrast, {
      type: "contrast",
      selectedIndex: contrast.answerIndex === 0 ? 1 : 0,
    }).correct,
    false
  );

  const order = getExerciseById("a1-01-ex4")?.exercise;
  assert.ok(order && order.type === "order");
  const shuffled = deterministicShuffleChunks(order.chunks, order.id);
  assert.equal(shuffled.length, order.chunks.length);
  const stillIdentical = shuffled.every((item, idx) => item.index === idx);
  assert.equal(stillIdentical, false, "multi-chunk order should always shuffle");

  assert.equal(
    evaluateGrammarExercise(order, { type: "order", selectedChunks: order.chunks }).correct,
    true
  );
  assert.equal(
    evaluateGrammarExercise(order, {
      type: "order",
      selectedChunks: [...order.chunks].reverse(),
    }).correct,
    false
  );

  const errFix = getExerciseById("a1-01-ex5")?.exercise;
  assert.ok(errFix && errFix.type === "error-fix");
  assert.equal(
    evaluateGrammarExercise(errFix, {
      type: "error-fix",
      selectedTokenIndex: errFix.errorIndex,
      selectedFixIndex: errFix.correctFixIndex,
    }).correct,
    true
  );
  assert.equal(
    evaluateGrammarExercise(errFix, {
      type: "error-fix",
      selectedTokenIndex: 0,
      selectedFixIndex: errFix.correctFixIndex,
    }).correct,
    false
  );
  assert.equal(
    evaluateGrammarExercise(errFix, {
      type: "error-fix",
      selectedTokenIndex: errFix.errorIndex,
      selectedFixIndex: errFix.correctFixIndex === 0 ? 1 : 0,
    }).correct,
    false
  );
});

test("grammar storage reducers, stats, recommendation, and mistake queue work end-to-end", () => {
  let snap = createEmptyGrammarSnapshot();
  assert.equal(getNextRecommendedUnit(snap).unit.id, "a1-01");
  assert.equal(getNextRecommendedUnit(snap).isResume, false);

  // Reading unit a1-01 marks resume
  snap = markGrammarLessonRead(snap, "a1-01", 1000);
  assert.equal(snap.units["a1-01"]?.lessonRead, true);
  assert.equal(getNextRecommendedUnit(snap).unit.id, "a1-01");
  assert.equal(getNextRecommendedUnit(snap).isResume, true);

  // Wrong attempt enters mistakes queue
  snap = recordGrammarExerciseAttempt(snap, "a1-01", "a1-01-ex1", false, 2000);
  assert.equal(snap.mistakes["a1-01-ex1"]?.wrongCount, 1);
  assert.equal(buildMistakeReviewQueue(snap).length, 1);
  assert.equal(computeGrammarStats(snap).accuracyPct, 0);

  // Correct attempt solves it and clears it from mistakes queue
  snap = recordGrammarExerciseAttempt(snap, "a1-01", "a1-01-ex1", true, 3000);
  assert.equal(snap.mistakes["a1-01-ex1"], undefined);
  assert.equal(buildMistakeReviewQueue(snap).length, 0);
  assert.equal(computeGrammarStats(snap).accuracyPct, 50);

  // Complete all remaining exercises of a1-01 -> advances recommended unit to a1-02
  const unit1 = getGrammarUnitById("a1-01")!;
  for (const ex of unit1.exercises) {
    snap = recordGrammarExerciseAttempt(snap, "a1-01", ex.id, true, 4000);
  }
  assert.equal(isUnitCompleted(unit1, snap.units["a1-01"]), true);
  assert.equal(getUnitSolvedCount(unit1, snap.units["a1-01"]), unit1.exercises.length);
  assert.equal(getNextRecommendedUnit(snap).unit.id, "a1-02");
  assert.equal(computeGrammarStats(snap).completedUnits, 1);
  assert.equal(computeGrammarStats(snap).byLevel.A1.completedUnits, 1);

  // Adjacent units
  assert.equal(getAdjacentGrammarUnits("a1-01").prev, null);
  assert.equal(getAdjacentGrammarUnits("a1-01").next?.id, "a1-02");
  assert.equal(getAdjacentGrammarUnits("c2-05").next, null);
  assert.equal(getAdjacentGrammarUnits("c2-05").prev?.id, "c2-04");

  // Reset single unit
  snap = resetGrammarUnitProgress(snap, "a1-01");
  assert.equal(snap.units["a1-01"], undefined);

  // Corrupt storage recovery
  const recovered = normalizeGrammarSnapshot({
    units: { "a1-01": { lessonRead: 1, solvedExerciseIds: ["a1-01-ex1", 42, "a1-01-ex1"], attempts: -5 } },
    mistakes: { bad: { unitId: "" }, good: { unitId: "a1-01", wrongCount: 2 } },
    lastUnitId: "a1-01",
  });
  assert.deepEqual(recovered.units["a1-01"]?.solvedExerciseIds, ["a1-01-ex1"]);
  assert.equal(recovered.units["a1-01"]?.attempts, 0);
  assert.equal(recovered.mistakes["bad"], undefined);
  assert.equal(recovered.mistakes["good"]?.wrongCount, 2);
});

test("grammar curriculum search supports Turkish folding and level filtering", () => {
  const cond = searchGrammarCurriculum("kosul", "ALL");
  assert.ok(cond.some((u) => u.id === "b1-03"));
  assert.ok(cond.some((u) => u.id === "c1-04"));

  const passiveB1 = searchGrammarCurriculum("passive", "B1");
  assert.equal(passiveB1.length, 1);
  assert.equal(passiveB1[0].id, "b1-04");

  const inversion = searchGrammarCurriculum("devrik", "ALL");
  assert.ok(inversion.some((u) => u.id === "c1-01"));
  assert.ok(inversion.some((u) => u.id === "c2-05"));
});

test("live lexicon corpus bridge finds real non-duplicate sentences across A1–C2 units", () => {
  const dataPath = path.resolve(
    process.cwd(),
    "public/data/ingilizce-lexicon.v1.json"
  );
  const bundle = JSON.parse(fs.readFileSync(dataPath, "utf8")) as LexiconBundle;

  let unitsWithMatches = 0;
  for (const unit of GRAMMAR_UNITS) {
    const hits = findCorpusExamplesForUnit(bundle, unit.id, unit.level, 6);
    if (hits.length > 0) unitsWithMatches += 1;

    const uniqueEn = new Set(hits.map((h) => h.en.toLowerCase()));
    assert.equal(uniqueEn.size, hits.length, `${unit.id} returned duplicate corpus examples`);
    for (const h of hits) {
      assert.ok(h.en.length > 0 && h.tr.length > 0 && h.matchedSpan.length > 0);
    }
  }

  assert.ok(
    unitsWithMatches >= 24,
    `expected at least 24/30 units to have live corpus matches, got ${unitsWithMatches}`
  );
});

test("mobile bottom navigation resolves grammar screens correctly", () => {
  assert.equal(
    resolveMobileBottomNavTab({ screen: "grammar", homeMode: "cards", settingsOpen: false }),
    "grammar"
  );
  assert.equal(
    resolveMobileBottomNavTab({ screen: "grammar-lesson", homeMode: "cards", settingsOpen: false }),
    "grammar"
  );
  assert.equal(
    resolveMobileBottomNavTab({ screen: "grammar", homeMode: "cards", settingsOpen: true }),
    "settings"
  );
  assert.equal(shouldShowMobileBottomNav("grammar"), true);
  assert.equal(shouldShowMobileBottomNav("grammar-lesson"), false);
});

test("guided grammar lesson plan partitions all 30 units cleanly without overwhelming or losing examples", () => {
  assert.equal(clampGuidedStepIndex(-3, 6), 0);
  assert.equal(clampGuidedStepIndex(0, 6), 0);
  assert.equal(clampGuidedStepIndex(3, 6), 3);
  assert.equal(clampGuidedStepIndex(99, 6), 5);
  assert.equal(clampGuidedStepIndex(2, 0), 0);

  for (const unit of GRAMMAR_UNITS) {
    const plan = buildGuidedLessonPlan(unit);
    assert.deepEqual(
      plan.steps.map((s) => s.id),
      ["logic", "formula", "examples", "pairs", "traps", "check"],
      `${unit.id} should have all 6 guided steps in pedagogical order`
    );

    // Every step index & total matches
    plan.steps.forEach((step, idx) => {
      assert.equal(step.index, idx);
      assert.equal(step.total, 6);
      assert.ok(step.title.length > 0 && step.teacherPrompt.length > 0);
    });

    // Examples are paced (1 + 2 + 3 + 2 = 8) with zero duplicates and zero loss
    assert.ok(plan.logicExample !== null, `${unit.id} needs logic example`);
    assert.equal(plan.formulaExamples.length, 2, `${unit.id} needs 2 formula examples`);
    assert.equal(plan.coreExamples.length, 3, `${unit.id} should show 3 core examples by default`);
    const allPartitioned = [
      ...(plan.logicExample ? [plan.logicExample] : []),
      ...plan.formulaExamples,
      ...plan.coreExamples,
      ...plan.extraExamples,
    ];
    assert.equal(
      allPartitioned.length,
      unit.examples.length,
      `${unit.id} must preserve every authored example`
    );
    assert.equal(
      new Set(allPartitioned.map((e) => e.en)).size,
      unit.examples.length,
      `${unit.id} must not duplicate examples across steps`
    );

    // Warmup check exists
    assert.ok(plan.warmupExercise !== null, `${unit.id} needs a warmup check`);
    assert.equal(plan.warmupExercise.type, "cloze");
  }
});

test("grammar hub architecture builds 3 pillars, 6 CEFR level cards, and complete topic category groups", () => {
  const emptyGrammar = createEmptyGrammarSnapshot();
  const emptyLab = createEmptyGrammarLabSnapshot();
  const emptyInteractive = createEmptyInteractiveLabsProgress();

  const pillars = buildGrammarPillarSummaries({
    grammarSnapshot: emptyGrammar,
    labSnapshot: emptyLab,
    interactiveLabsSnapshot: emptyInteractive,
  });
  assert.deepEqual(
    pillars.map((p) => p.id),
    ["roadmap", "studio", "labs"]
  );
  assert.equal(pillars[0].statusText, "0/30 ünite");
  assert.equal(pillars[2].statusText, "5 canlı görsel araç");

  const levelCards = buildCefrLevelCards(emptyGrammar);
  assert.equal(levelCards.length, 6);
  assert.deepEqual(
    levelCards.map((c) => c.level),
    ["A1", "A2", "B1", "B2", "C1", "C2"]
  );
  assert.equal(
    levelCards.reduce((sum, c) => sum + c.totalUnits, 0),
    30
  );
  assert.equal(levelCards.filter((c) => c.isRecommended).length, 1);
  assert.equal(levelCards[0].isRecommended, true);
  assert.equal(levelCards[0].previewTitles.length, 3);

  const groups = groupTopicLabsByCategory(GRAMMAR_TOPIC_LABS);
  assert.ok(groups.length >= 6);
  const groupedIds = groups.flatMap((g) => g.topics.map((t) => t.id));
  assert.equal(groupedIds.length, GRAMMAR_TOPIC_LABS.length);
  assert.equal(new Set(groupedIds).size, GRAMMAR_TOPIC_LABS.length);
});


