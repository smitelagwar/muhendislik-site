import test from "node:test";
import assert from "node:assert/strict";
import {
  CONNECTED_SPEECH_CATEGORIES,
  CONNECTED_SPEECH_ITEMS,
  computeConnectedSpeechStats,
  evaluateConnectedSpeechTypedDecode,
  filterConnectedSpeechItems,
  sanitizeConnectedSpeechProgress,
} from "../../src/lib/ingilizce/connected-speech";
import {
  MINIMAL_PAIR_GROUPS,
  MINIMAL_PAIR_ITEMS,
  computeMinimalPairGroupSummaries,
  computeMinimalPairsStats,
  filterMinimalPairItems,
  pickMinimalPairTarget,
  requiresMinimalPairSentenceContext,
  sanitizeMinimalPairsProgress,
} from "../../src/lib/ingilizce/minimal-pairs";
import {
  QUICK_RESPONSE_CARDS,
  QUICK_RESPONSE_CATEGORIES,
  computeQuickResponseStats,
  evaluateQuickResponse,
  filterQuickResponseCards,
  sanitizeQuickResponseProgress,
} from "../../src/lib/ingilizce/quick-response";
import {
  GRADED_READINGS,
  GRADED_READING_LEVEL_ORDER,
  computeGradedReadingsLevelSummaries,
  computeGradedReadingsStats,
  computeReadingWordCount,
  estimateReadingMinutes,
  filterGradedReadings,
  sanitizeGradedReadingsProgress,
} from "../../src/lib/ingilizce/graded-readings";
import { scanTurklishText } from "../../src/lib/ingilizce/grammar-turklish-hunter";

const UK_SPELLING_OR_IDIOM_RE =
  /\b(colour|favour|neighbour|centre|theatre|metre|litre|programme|realise|organise|recognise|apologise|travelling|cancelled|flatmate|takeaway|torch|petrol|motorway|pavement|boot of the car|holidaymakers|queueing|queues|rubbish bin|dustbin|chemist's|optician's|fortnight|jumper|trainers|trousers|biscuits|chips and fish|aubergine|courgette|cheque)\b/i;

const TTS_ABBREV_OR_SYMBOL_TRAP_RE =
  /(\$|\b(?:dr|mr|mrs|ms|st|ave|rd|apt|fig|no|min|sec|vol|dept|approx)\.|%)/i;

const RP_OR_NONSTANDARD_IPA_RE = /(əʊ|ɒ|(?<!a)ɪə|(?<!a)ʊə|æː|aɪː)/;

test("Connected Speech catalog has 48 clean US drills across 6 categories and evaluates typed answers fairly", () => {
  assert.equal(CONNECTED_SPEECH_CATEGORIES.length, 6);
  assert.equal(CONNECTED_SPEECH_ITEMS.length, 48);

  const ids = new Set<string>();
  for (const cat of CONNECTED_SPEECH_CATEGORIES) {
    assert.equal(
      filterConnectedSpeechItems(cat.id).length,
      8,
      `Category ${cat.id} should have 8 drills`
    );
  }

  for (const item of CONNECTED_SPEECH_ITEMS) {
    assert.ok(!ids.has(item.id), `Duplicate connected speech id: ${item.id}`);
    ids.add(item.id);
    assert.equal(item.clozeOptions.length, 3);
    assert.ok(item.correctOptionIndex >= 0 && item.correctOptionIndex < 3);

    // targetWritten must be a single clean span (no slash) appearing verbatim in writtenEn
    assert.equal(
      item.targetWritten.includes("/"),
      false,
      `Slash targetWritten in ${item.id}: "${item.targetWritten}"`
    );
    assert.ok(
      item.writtenEn.toLowerCase().includes(item.targetWritten.toLowerCase()),
      `targetWritten "${item.targetWritten}" missing from writtenEn in ${item.id}: "${item.writtenEn}"`
    );

    // Cloze template filled with correct option must reconstruct writtenEn cleanly
    const filled = item.clozeTemplate
      .replace("___", item.clozeOptions[item.correctOptionIndex])
      .replace(/\s+/g, " ")
      .trim();
    assert.equal(
      filled.toLowerCase(),
      item.writtenEn.replace(/\s+/g, " ").trim().toLowerCase(),
      `Cloze reconstruction mismatch in ${item.id}: "${filled}" !== "${item.writtenEn}"`
    );

    // No ungrammatical uncontracted negative questions
    assert.equal(
      /\b(do not you|does not he|did not you|cannot you|could not you)\b/i.test(item.writtenEn),
      false,
      `Ungrammatical negative question in ${item.id}: "${item.writtenEn}"`
    );

    // Clean General American IPA only (both written and spoken IPA)
    assert.equal(
      RP_OR_NONSTANDARD_IPA_RE.test(item.ipaWritten),
      false,
      `Non-US ipaWritten in ${item.id}: ${item.ipaWritten}`
    );
    assert.equal(
      RP_OR_NONSTANDARD_IPA_RE.test(item.ipaSpoken),
      false,
      `Non-US ipaSpoken in ${item.id}: ${item.ipaSpoken}`
    );

    const joinedGroups = item.breathGroups.join(" ").replace(/\s+/g, " ").trim();
    const normalizedEn = item.writtenEn.replace(/\s+/g, " ").trim();
    assert.equal(
      joinedGroups,
      normalizedEn,
      `Breath groups mismatch in ${item.id}: "${joinedGroups}" !== "${normalizedEn}"`
    );

    assert.equal(
      UK_SPELLING_OR_IDIOM_RE.test(item.writtenEn),
      false,
      `UK English detected in ${item.id}: ${item.writtenEn}`
    );
    assert.equal(
      TTS_ABBREV_OR_SYMBOL_TRAP_RE.test(item.writtenEn),
      false,
      `TTS trap detected in ${item.id}: ${item.writtenEn}`
    );
    const scan = scanTurklishText(item.writtenEn);
    assert.equal(
      scan.clean,
      true,
      `Turklish scanner flagged ${item.id} ("${item.writtenEn}")`
    );
  }

  const first = CONNECTED_SPEECH_ITEMS[0];
  const exact = evaluateConnectedSpeechTypedDecode(first.writtenEn, first);
  assert.equal(exact.passed, true);
  assert.ok(exact.score >= 95);

  // Contraction equivalence (I'm going to === I am going to)
  const uncontracted = evaluateConnectedSpeechTypedDecode(
    first.writtenEn.replace(/\bI'm\b/i, "I am"),
    first
  );
  assert.equal(uncontracted.passed, true);

  const casual = evaluateConnectedSpeechTypedDecode(first.spokenEn, first);
  assert.equal(casual.passed, true);

  const unrelated = evaluateConnectedSpeechTypedDecode("The elephant sleeps on Mars.", first);
  assert.equal(unrelated.passed, false);

  const sanitized = sanitizeConnectedSpeechProgress({
    version: 1,
    records: {
      [first.id]: {
        decoded: true,
        attempts: 2,
        correctCount: 1,
        bestSpeakScore: 87.4,
        updatedAt: 500,
      },
    },
  });
  const stats = computeConnectedSpeechStats(sanitized);
  assert.equal(stats.total, 48);
  assert.equal(stats.decodedCount, 1);
  assert.equal(stats.accuracyPercent, 50);
});

test("Minimal Pairs catalog has 12 US sound groups (48 pairs), uncontaminated sentences, and clean GA IPA", () => {
  assert.equal(MINIMAL_PAIR_GROUPS.length, 12);
  assert.equal(MINIMAL_PAIR_ITEMS.length, 48);

  assert.equal(requiresMinimalPairSentenceContext("can-cant"), true);
  assert.equal(requiresMinimalPairSentenceContext("word-stress"), true);
  assert.equal(requiresMinimalPairSentenceContext("short-long-i"), false);

  const ids = new Set<string>();
  for (const group of MINIMAL_PAIR_GROUPS) {
    assert.equal(
      filterMinimalPairItems(group.id).length,
      4,
      `Expected 4 minimal pairs for ${group.id}`
    );
  }

  for (const pair of MINIMAL_PAIR_ITEMS) {
    assert.ok(!ids.has(pair.id), `Duplicate minimal pair id: ${pair.id}`);
    ids.add(pair.id);
    if (pair.group === "word-stress") {
      assert.notEqual(pair.sideA.word, pair.sideB.word);
      assert.notEqual(pair.sideA.ipa, pair.sideB.ipa);
    } else {
      assert.notEqual(
        pair.sideA.word.toLowerCase(),
        pair.sideB.word.toLowerCase()
      );
    }

    // Neither sentence should accidentally contain the opposite target word (except homograph stress pairs!)
    if (pair.group !== "word-stress") {
      const escA = pair.sideA.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const escB = pair.sideB.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      assert.equal(
        new RegExp(`(?<![A-Za-z'])${escB}(?![A-Za-z'])`, "i").test(pair.sideA.sentenceEn),
        false,
        `Contaminated sideA sentence in ${pair.id}: "${pair.sideA.sentenceEn}" contains "${pair.sideB.word}"`
      );
      assert.equal(
        new RegExp(`(?<![A-Za-z'])${escA}(?![A-Za-z'])`, "i").test(pair.sideB.sentenceEn),
        false,
        `Contaminated sideB sentence in ${pair.id}: "${pair.sideB.sentenceEn}" contains "${pair.sideA.word}"`
      );
    }

    for (const variant of [pair.sideA, pair.sideB]) {
      assert.equal(
        RP_OR_NONSTANDARD_IPA_RE.test(variant.ipa),
        false,
        `Non-standard/RP IPA in ${pair.id} (${variant.word}): ${variant.ipa}`
      );
      const joined = variant.breathGroups.join(" ").replace(/\s+/g, " ").trim();
      const normalized = variant.sentenceEn.replace(/\s+/g, " ").trim();
      assert.equal(
        joined,
        normalized,
        `Breath groups mismatch in ${pair.id} (${variant.word}): "${joined}" !== "${normalized}"`
      );
      assert.equal(
        UK_SPELLING_OR_IDIOM_RE.test(variant.sentenceEn),
        false,
        `UK English detected in ${pair.id}: ${variant.sentenceEn}`
      );
      assert.equal(
        TTS_ABBREV_OR_SYMBOL_TRAP_RE.test(variant.sentenceEn),
        false,
        `TTS trap detected in ${pair.id}: ${variant.sentenceEn}`
      );
      const scan = scanTurklishText(variant.sentenceEn);
      assert.equal(
        scan.clean,
        true,
        `Turklish scanner flagged ${pair.id} ("${variant.sentenceEn}")`
      );
    }

    const r0 = pickMinimalPairTarget(pair.id, 0);
    assert.equal(r0, pickMinimalPairTarget(pair.id, 0), "Target picker must be deterministic");
    const seenSides = new Set<string>();
    for (let round = 0; round < 16; round += 1) {
      seenSides.add(pickMinimalPairTarget(pair.id, round));
    }
    assert.equal(seenSides.size, 2, `Both A and B should appear across rounds for ${pair.id}`);
  }

  const sanitized = sanitizeMinimalPairsProgress({
    version: 1,
    records: {
      [MINIMAL_PAIR_ITEMS[0].id]: {
        attempts: 3,
        correctCount: 3,
        mastered: true,
        updatedAt: 1000,
      },
    },
  });
  const stats = computeMinimalPairsStats(sanitized);
  assert.equal(stats.totalPairs, 48);
  assert.equal(stats.masteredCount, 1);
  assert.equal(stats.accuracyPercent, 100);
  const groups = computeMinimalPairGroupSummaries(sanitized);
  assert.equal(groups.length, 12);
  assert.equal(groups[0].correctCount, 3);
  assert.equal(groups[0].accuracyPercent, 100);
});

test("Quick Response catalog has 50 US situations, accepts natural paraphrases, and flags Turklish traps", () => {
  assert.equal(QUICK_RESPONSE_CATEGORIES.length, 5);
  assert.equal(QUICK_RESPONSE_CARDS.length, 50);

  const ids = new Set<string>();
  for (const cat of QUICK_RESPONSE_CATEGORIES) {
    assert.equal(
      filterQuickResponseCards(cat.id).length,
      10,
      `Quick response category ${cat.id} should have 10 cards`
    );
  }

  for (const card of QUICK_RESPONSE_CARDS) {
    assert.ok(!ids.has(card.id), `Duplicate quick response id: ${card.id}`);
    ids.add(card.id);
    assert.ok(card.responses.casual.en.trim().length >= 3);
    assert.ok(card.responses.polite.en.trim().length >= 3);
    assert.ok(card.responses.short.en.trim().length >= 2);

    const joined = card.breathGroups.join(" ").replace(/\s+/g, " ").trim();
    const normalized = card.partnerEn.replace(/\s+/g, " ").trim();
    assert.equal(
      joined,
      normalized,
      `Breath groups mismatch in ${card.id}: "${joined}" !== "${normalized}"`
    );

    const textsToAudit = [
      card.partnerEn,
      card.responses.casual.en,
      card.responses.polite.en,
      card.responses.short.en,
    ];
    for (const sentence of textsToAudit) {
      assert.equal(
        UK_SPELLING_OR_IDIOM_RE.test(sentence),
        false,
        `UK English detected in ${card.id}: ${sentence}`
      );
      assert.equal(
        TTS_ABBREV_OR_SYMBOL_TRAP_RE.test(sentence),
        false,
        `TTS trap detected in ${card.id}: ${sentence}`
      );
      const scan = scanTurklishText(sentence);
      assert.equal(
        scan.clean,
        true,
        `Turklish scanner flagged ${card.id} ("${sentence}")`
      );
    }
  }

  const roomCard = QUICK_RESPONSE_CARDS.find((c) => c.id === "qr-cf-01")!; // Do you want room for cream?
  const strong = evaluateQuickResponse(roomCard.responses.casual.en, roomCard);
  assert.equal(strong.passed, true);
  assert.equal(strong.trapDetected, false);
  assert.equal(strong.bestRegister, "casual");
  assert.ok(strong.score >= 85);
  assert.equal(evaluateQuickResponse("Yes, a little room please", roomCard).passed, true);
  assert.equal(evaluateQuickResponse("Yes, give me empty space in the cup", roomCard).trapDetected, true);

  const card = QUICK_RESPONSE_CARDS.find((c) => c.id === "qr-cf-02")!; // Is that for here or to go?
  // Paraphrase acceptance
  const paraphrase = evaluateQuickResponse("I'll take it to go, please", card);
  assert.equal(paraphrase.passed, true);
  assert.equal(paraphrase.trapDetected, false);

  // Turklish trap detection ("Package, please." on For here or to go)
  const trap = evaluateQuickResponse("Package, please.", card);
  assert.equal(trap.passed, false);
  assert.equal(trap.trapDetected, true);

  // "Mind if I turn up the AC?" → "No, I don't mind at all" passes, "Yes, no problem" flags trap!
  const mindCard = QUICK_RESPONSE_CARDS.find((c) => c.id === "qr-tr-02")!;
  assert.equal(evaluateQuickResponse("No, I don't mind at all", mindCard).passed, true);
  const mindTrap = evaluateQuickResponse("Yes, no problem", mindCard);
  assert.equal(mindTrap.passed, false);
  assert.equal(mindTrap.trapDetected, true);

  const emptyEval = evaluateQuickResponse("   ", card);
  assert.equal(emptyEval.passed, false);
  assert.equal(emptyEval.trapDetected, false);
  assert.equal(emptyEval.score, 0);

  const sanitized = sanitizeQuickResponseProgress({
    version: 1,
    records: {
      [card.id]: {
        practicedCount: 2,
        bestScore: 92,
        completed: true,
        updatedAt: 1000,
      },
    },
  });
  const stats = computeQuickResponseStats(sanitized);
  assert.equal(stats.total, 50);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.avgBestScore, 92);
});

test("Graded US Readings contains 24 A1-C2 articles with balanced 16/16/16 comprehension quiz keys", () => {
  assert.equal(GRADED_READINGS.length, 24);

  for (const level of GRADED_READING_LEVEL_ORDER) {
    assert.equal(
      filterGradedReadings(level).length,
      4,
      `Expected 4 graded readings for ${level}`
    );
  }

  const ids = new Set<string>();
  const answerDistribution = [0, 0, 0];

  for (const reading of GRADED_READINGS) {
    assert.ok(!ids.has(reading.id), `Duplicate reading id: ${reading.id}`);
    ids.add(reading.id);
    assert.equal(reading.paragraphs.length, 3);
    assert.equal(reading.questions.length, 2);
    assert.ok(reading.keyExpressions.length >= 3);
    assert.ok(computeReadingWordCount(reading) >= 55);
    assert.ok(estimateReadingMinutes(reading) >= 1);

    for (const p of reading.paragraphs) {
      const joined = p.breathGroups.join(" ").replace(/\s+/g, " ").trim();
      const normalized = p.en.replace(/\s+/g, " ").trim();
      assert.equal(
        joined,
        normalized,
        `Breath groups mismatch in ${p.id}: "${joined}" !== "${normalized}"`
      );
      assert.equal(
        UK_SPELLING_OR_IDIOM_RE.test(p.en),
        false,
        `UK English detected in ${p.id}: ${p.en}`
      );
      assert.equal(
        TTS_ABBREV_OR_SYMBOL_TRAP_RE.test(p.en),
        false,
        `TTS trap detected in ${p.id}: ${p.en}`
      );
      const scan = scanTurklishText(p.en);
      assert.equal(
        scan.clean,
        true,
        `Turklish scanner flagged ${p.id} ("${p.en}")`
      );
    }

    for (const q of reading.questions) {
      assert.equal(q.options.length, 3);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 3);
      answerDistribution[q.correctIndex] += 1;
    }
  }

  // Exact uniform answer key distribution across 48 questions (16 / 16 / 16)
  assert.deepEqual(answerDistribution, [16, 16, 16]);

  const sanitized = sanitizeGradedReadingsProgress({
    version: 1,
    records: {
      "gr-a1-01": {
        completed: true,
        bestQuizScore: 100,
        readCount: 2,
        updatedAt: 1000,
      },
    },
  });
  const stats = computeGradedReadingsStats(sanitized);
  assert.equal(stats.total, 24);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.avgQuizScore, 100);
  const levelSummaries = computeGradedReadingsLevelSummaries(sanitized);
  assert.equal(levelSummaries.length, 6);
  assert.equal(levelSummaries[0].completed, 1);
  assert.equal(levelSummaries[0].total, 4);
});
