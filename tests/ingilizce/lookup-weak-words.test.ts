import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildAudioQuizQueue } from "../../src/lib/ingilizce/audio-quiz";
import {
  buildDeckSession,
  computeDeckSummaries,
  computeSingleDeckCounts,
} from "../../src/lib/ingilizce/deck";
import {
  buildCustomWeakWordId,
  customWeakWordToLexiconItem,
  evaluateLookupWeakEligibility,
  isCustomWeakWordId,
} from "../../src/lib/ingilizce/lookup-weak-words";
import { resolveResumeDeckSuggestion } from "../../src/lib/ingilizce/resume-deck";
import {
  createDefaultDeckCursors,
  normalizeCustomWeakWords,
} from "../../src/lib/ingilizce/storage";
import { formatUnknownForClipboard } from "../../src/lib/ingilizce/sync";
import type {
  CustomWeakWord,
  LexiconBundle,
  ProgressRecord,
} from "../../src/lib/ingilizce/types";
import { lookupEnglishWord } from "../../src/lib/ingilizce/word-lookup";
import { resolveLexiconCardForLookup } from "../../src/lib/ingilizce/word-network";

const BUNDLE: LexiconBundle = JSON.parse(
  readFileSync(
    join(process.cwd(), "public/data/ingilizce-lexicon.v1.json"),
    "utf8"
  )
);

const PLAYWRIGHT_ITEM = BUNDLE.items.find((item) => item.id === "B2-1574");
assert.ok(PLAYWRIGHT_ITEM, "B2-1574 (playwright) must exist in lexicon");

test("real playwright sentence classifies every word accurately and honestly", () => {
  const sentence = PLAYWRIGHT_ITEM.ex!;
  const turkishSentence = PLAYWRIGHT_ITEM.ext!;
  assert.equal(
    sentence,
    "The contemporary Turkish playwright won acclaim in Chicago for her sharp family tragicomedy."
  );

  const tokens = [
    "The",
    "contemporary",
    "Turkish",
    "playwright",
    "won",
    "acclaim",
    "in",
    "Chicago",
    "for",
    "her",
    "sharp",
    "family",
    "tragicomedy",
  ];

  const byWord = new Map(
    tokens.map((surface, wordIndex) => {
      const result = lookupEnglishWord(surface, BUNDLE, {
        sentence,
        wordIndex,
      });
      const eligibility = evaluateLookupWeakEligibility({
        result,
        bundle: BUNDLE,
        contextItem: PLAYWRIGHT_ITEM,
        sentence,
        turkishSentence,
        wordIndex,
        now: 1700000000000,
      });
      return [surface, { result, eligibility }] as const;
    })
  );

  // Lexicon content words -> eligible as lexicon cards
  for (const [word, expectedHeadword] of [
    ["contemporary", "contemporary"],
    ["won", "win"],
    ["sharp", "sharp"],
    ["family", "family"],
  ] as const) {
    const entry = byWord.get(word)!;
    assert.equal(entry.eligibility.eligible, true, `${word} must be eligible`);
    if (entry.eligibility.eligible) {
      assert.equal(entry.eligibility.kind, "lexicon");
      assert.equal(entry.eligibility.headword, expectedHeadword);
    }
  }

  // Genuine out-of-lexicon vocabulary words -> eligible as custom weak cards with sentence context
  for (const word of ["acclaim", "tragicomedy"] as const) {
    const entry = byWord.get(word)!;
    assert.equal(entry.result.found, true, `${word} must resolve meaning`);
    assert.equal(entry.eligibility.eligible, true, `${word} must be eligible`);
    if (entry.eligibility.eligible) {
      assert.equal(entry.eligibility.kind, "custom");
      assert.equal(entry.eligibility.targetId, buildCustomWeakWordId(word));
      assert.equal(isCustomWeakWordId(entry.eligibility.targetId), true);
      assert.equal(entry.eligibility.customWord.ex, sentence);
      assert.equal(entry.eligibility.customWord.ext, turkishSentence);
      assert.equal(entry.eligibility.customWord.sourceWord, "playwright");
    }
  }

  // Excluded clutter: proper nouns, function words, and active card's own headword
  const expectedRejections: Array<[string, string]> = [
    ["The", "function-word"],
    ["Turkish", "proper-noun"],
    ["playwright", "active-card"],
    ["in", "function-word"],
    ["Chicago", "proper-noun"],
    ["for", "function-word"],
    ["her", "function-word"],
  ];

  for (const [word, reason] of expectedRejections) {
    const entry = byWord.get(word)!;
    assert.equal(
      entry.eligibility.eligible,
      false,
      `${word} must NOT show 'Bilmediklerime ekle'`
    );
    if (!entry.eligibility.eligible) {
      assert.equal(entry.eligibility.reason, reason, `${word} rejection reason`);
    }
  }
});

test("resolveLexiconCardForLookup resolves US headwords and inflected variants cleanly", () => {
  const cases: Array<[string, string]> = [
    ["neighbors", "neighbor"],
    ["colors", "color"],
    ["practiced", "practice"],
    ["stories", "story"],
    ["cafes", "cafe"],
  ];

  for (const [surface, expectedHeadword] of cases) {
    const lookup = lookupEnglishWord(surface, BUNDLE);
    const card = resolveLexiconCardForLookup(lookup, BUNDLE);
    assert.ok(card, `${surface} should resolve to lexicon card`);
    assert.equal(card.w, expectedHeadword);
  }
});

test("evaluateLookupWeakEligibility filters range selections, acronyms, contractions, numbers, and synthetic compounds", () => {
  // Range selection
  const rangeEligibility = evaluateLookupWeakEligibility({
    result: {
      surface: "The contemporary Turkish",
      lemma: "the contemporary turkish",
      found: true,
      tr: "Çağdaş Türk",
      isInflected: false,
      isPhrase: true,
      alternatives: [],
    },
    bundle: BUNDLE,
    isRangeSelection: true,
  });
  assert.deepEqual(rangeEligibility, {
    eligible: false,
    reason: "range-selection",
  });

  // Acronym
  const acronymEligibility = evaluateLookupWeakEligibility({
    result: {
      surface: "GPS",
      lemma: "gps",
      found: true,
      tr: "küresel konumlama sistemi",
      isInflected: false,
      isPhrase: false,
      alternatives: [],
    },
    bundle: BUNDLE,
    wordIndex: 3,
  });
  assert.deepEqual(acronymEligibility, {
    eligible: false,
    reason: "proper-noun",
  });

  // Mid-sentence capitalized proper name (not in lexicon)
  const midSentenceName = evaluateLookupWeakEligibility({
    result: {
      surface: "Marmara",
      lemma: "marmara",
      found: true,
      tr: "Marmara",
      isInflected: false,
      isPhrase: false,
      alternatives: [],
    },
    bundle: BUNDLE,
    wordIndex: 4,
  });
  assert.deepEqual(midSentenceName, {
    eligible: false,
    reason: "proper-noun",
  });

  // Contraction
  const contractionEligibility = evaluateLookupWeakEligibility({
    result: lookupEnglishWord("don't", BUNDLE),
    bundle: BUNDLE,
  });
  assert.deepEqual(contractionEligibility, {
    eligible: false,
    reason: "function-word",
  });

  // Synthetic compound fallback
  const syntheticEligibility = evaluateLookupWeakEligibility({
    result: {
      surface: "waterfront",
      lemma: "water + front",
      found: true,
      tr: "su + ön",
      isInflected: false,
      isPhrase: false,
      alternatives: [],
    },
    bundle: BUNDLE,
  });
  assert.deepEqual(syntheticEligibility, {
    eligible: false,
    reason: "synthetic-compound",
  });

  // Calendar day
  const mondayEligibility = evaluateLookupWeakEligibility({
    result: lookupEnglishWord("Monday", BUNDLE),
    bundle: BUNDLE,
  });
  assert.deepEqual(mondayEligibility, {
    eligible: false,
    reason: "proper-noun",
  });
});

test("custom weak words integrate cleanly into WEAK deck without altering CEFR counts", () => {
  const baseline = computeDeckSummaries(BUNDLE, {});
  const baselineC2 = baseline.decks.find((d) => d.id === "C2")!;
  assert.equal(baseline.weakCount, 0);

  const sharpCard = BUNDLE.items.find((i) => i.w === "sharp")!;
  const tragicomedyLookup = lookupEnglishWord("tragicomedy", BUNDLE, {
    sentence: PLAYWRIGHT_ITEM.ex,
    wordIndex: 12,
  });
  const tragicomedyElig = evaluateLookupWeakEligibility({
    result: tragicomedyLookup,
    bundle: BUNDLE,
    contextItem: PLAYWRIGHT_ITEM,
    sentence: PLAYWRIGHT_ITEM.ex,
    turkishSentence: PLAYWRIGHT_ITEM.ext,
    wordIndex: 12,
    now: 1700000001000,
  });
  assert.equal(tragicomedyElig.eligible, true);
  assert.equal(tragicomedyElig.kind, "custom");

  const customWeakWords: Record<string, CustomWeakWord> = {
    [tragicomedyElig.customWord.id]: tragicomedyElig.customWord,
  };
  const progress: Record<string, ProgressRecord> = {
    [sharpCard.id]: {
      id: sharpCard.id,
      status: "bilmiyorum",
      updatedAt: 1700000000500,
    },
    [tragicomedyElig.customWord.id]: {
      id: tragicomedyElig.customWord.id,
      status: "bilmiyorum",
      updatedAt: 1700000001000,
    },
  };

  // Summaries: weakCount = 2, C2 total untouched
  const summaries = computeDeckSummaries(BUNDLE, progress, customWeakWords);
  const c2Summary = summaries.decks.find((d) => d.id === "C2")!;
  assert.equal(summaries.weakCount, 2);
  assert.equal(c2Summary.totalCount, baselineC2.totalCount);

  // Single deck counts
  const singleWeak = computeSingleDeckCounts(
    BUNDLE,
    progress,
    "WEAK",
    customWeakWords
  );
  assert.deepEqual(singleWeak, { total: 2, known: 0, unknown: 2 });

  // Session items include both custom card and lexicon card
  const weakSession = buildDeckSession(
    BUNDLE,
    progress,
    "WEAK",
    0,
    false,
    "sequential",
    42,
    customWeakWords
  );
  assert.equal(weakSession.queue.length, 2);
  assert.ok(weakSession.queue.some((q) => q.item.id === sharpCard.id));
  const customSessionItem = weakSession.queue.find(
    (q) => q.item.id === tragicomedyElig.customWord.id
  )?.item;
  assert.ok(customSessionItem);
  assert.equal(customSessionItem.w, "tragicomedy");
  assert.equal(customSessionItem.ex, PLAYWRIGHT_ITEM.ex);
  assert.equal(customSessionItem.ext, PLAYWRIGHT_ITEM.ext);

  // Audio quiz WEAK queue includes custom weak words
  const audioQueue = buildAudioQuizQueue(
    BUNDLE,
    progress,
    "WEAK",
    10,
    7,
    customWeakWords
  );
  assert.equal(audioQueue.length, 2);
  assert.ok(audioQueue.some((i) => i.id === tragicomedyElig.customWord.id));

  // Resume deck supports WEAK when custom weak words exist
  const resume = resolveResumeDeckSuggestion(
    BUNDLE,
    progress,
    createDefaultDeckCursors(),
    "WEAK",
    customWeakWords
  );
  assert.equal(resume.deckId, "WEAK");
  assert.equal(resume.totalCount, 2);

  // Clipboard export lists both lexicon and sentence-added words
  const clipboard = formatUnknownForClipboard(
    BUNDLE,
    progress,
    customWeakWords
  );
  assert.ok(clipboard.includes("Bilmediklerim (2):"));
  assert.ok(clipboard.includes("sharp"));
  assert.ok(clipboard.includes("tragicomedy"));

  // Marking custom word as known removes it from WEAK counts cleanly
  const learnedProgress: Record<string, ProgressRecord> = {
    ...progress,
    [tragicomedyElig.customWord.id]: {
      id: tragicomedyElig.customWord.id,
      status: "biliyorum",
      updatedAt: 1700000002000,
    },
  };
  const afterLearned = computeSingleDeckCounts(
    BUNDLE,
    learnedProgress,
    "WEAK",
    customWeakWords
  );
  assert.deepEqual(afterLearned, { total: 1, known: 0, unknown: 1 });

  // normalizeCustomWeakWords sanitizes corrupted/valid records safely
  const normalized = normalizeCustomWeakWords({
    [tragicomedyElig.customWord.id]: tragicomedyElig.customWord,
    bad: { id: "bad", w: "", tr: "" },
  });
  assert.deepEqual(Object.keys(normalized), [tragicomedyElig.customWord.id]);
  assert.equal(
    customWeakWordToLexiconItem(normalized[tragicomedyElig.customWord.id]).w,
    "tragicomedy"
  );
});
