import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHomeFeatureSummaries,
  getCompactDeckTitle,
} from "../../src/lib/ingilizce/home-hub";
import { GRAMMAR_UNITS } from "../../src/lib/ingilizce/grammar-curriculum";
import { createEmptyGrammarSnapshot } from "../../src/lib/ingilizce/grammar-storage";
import {
  createEmptyGrammarLabSnapshot,
  recordLabMistake,
} from "../../src/lib/ingilizce/grammar-lab-srs";
import { createEmptyInteractiveLabsProgress } from "../../src/lib/ingilizce/grammar-interactive-storage";
import {
  CONNECTED_SPEECH_ITEMS,
  createEmptyConnectedSpeechProgress,
} from "../../src/lib/ingilizce/connected-speech";
import { createEmptyDialogueProgress } from "../../src/lib/ingilizce/dialogue-voices";
import {
  GRADED_READINGS,
  createEmptyGradedReadingsProgress,
} from "../../src/lib/ingilizce/graded-readings";
import { createEmptyListeningProgress } from "../../src/lib/ingilizce/listening-comprehension";
import {
  MINIMAL_PAIR_ITEMS,
  createEmptyMinimalPairsProgress,
} from "../../src/lib/ingilizce/minimal-pairs";
import {
  QUICK_RESPONSE_CARDS,
  createEmptyQuickResponseProgress,
} from "../../src/lib/ingilizce/quick-response";
import { REAL_MEDIA_CLIPS } from "../../src/lib/ingilizce/real-media-clips";
import { createEmptyRealMediaProgress } from "../../src/lib/ingilizce/real-media-engine";
import { DECK_IDS } from "../../src/lib/ingilizce/types";

test("buildHomeFeatureSummaries returns 12 clean, honest summaries for a fresh user (12 grid cells, zero orphans)", () => {
  const items = buildHomeFeatureSummaries({
    grammarSnapshot: createEmptyGrammarSnapshot(),
    grammarLabSnapshot: createEmptyGrammarLabSnapshot(),
    interactiveLabsSnapshot: createEmptyInteractiveLabsProgress(),
    listeningProgress: createEmptyListeningProgress(),
    dialogueProgress: createEmptyDialogueProgress(),
    connectedSpeechProgress: createEmptyConnectedSpeechProgress(),
    minimalPairsProgress: createEmptyMinimalPairsProgress(),
    quickResponseProgress: createEmptyQuickResponseProgress(),
    gradedReadingsProgress: createEmptyGradedReadingsProgress(),
    realMediaProgress: createEmptyRealMediaProgress(),
    audioQuizStats: {
      totalAnswered: 0,
      totalCorrect: 0,
      bestStreak: 0,
      lastDeckId: "A1",
    },
    totalLexiconCount: 9700,
  });

  assert.equal(items.length, 12);
  assert.deepEqual(
    items.map((x) => x.id),
    [
      "real-media",
      "dialogue-studio",
      "connected-speech",
      "minimal-pairs",
      "quick-response",
      "graded-readings",
      "grammar-roadmap",
      "grammar-studio",
      "grammar-labs",
      "listening-comprehension",
      "audio-quiz",
      "dictionary",
    ]
  );

  for (const item of items) {
    assert.ok(item.title.length > 0 && item.title.length <= 24, `title too long: ${item.title}`);
    assert.ok(item.meta.length > 0 && item.meta.length <= 34, `meta too long: ${item.meta}`);
    assert.equal(item.tone, "neutral");
    assert.equal(item.hasProgress, false);
  }

  assert.equal(items[0].meta, "108 YouTube kesiti · Sesli kitap");
  assert.equal(items[1].meta, "30 ABD diyalogu · A1–C2");
  assert.equal(items[2].meta, "48 ABD kalıbı · Kulak çözümü");
  assert.equal(items[3].meta, "48 çift · 12 ses");
  assert.equal(items[4].meta, "50 ABD durumu · 3 sn refleks");
  assert.equal(items[5].meta, "24 ABD okuma · A1–C2");
  assert.equal(items[6].meta, "A1–C2 · 30 ünite");
  assert.equal(items[7].meta, "30 modül · SRS");
  assert.equal(items[8].meta, "5 laboratuvar");
  assert.equal(items[9].meta, "162 parça · A1–C2");
  assert.equal(items[10].meta, "4 şık · Sesli test");
  assert.equal(items[11].meta, "9.700 kayıt");
});

test("buildHomeFeatureSummaries reflects live progress and due SRS mistakes accurately", () => {
  const firstUnit = GRAMMAR_UNITS[0];
  const grammarSnapshot = createEmptyGrammarSnapshot();
  grammarSnapshot.units[firstUnit.id] = {
    unitId: firstUnit.id,
    lessonRead: true,
    solvedExerciseIds: firstUnit.exercises.map((ex) => ex.id),
    attempts: firstUnit.exercises.length,
    correctAttempts: firstUnit.exercises.length,
    lastStudiedAt: 1000,
  };

  let grammarLabSnapshot = createEmptyGrammarLabSnapshot();
  grammarLabSnapshot = recordLabMistake(
    grammarLabSnapshot,
    {
      id: "mistake-1",
      sourceMethod: "minimal-pairs",
      category: "article",
      level: "B1",
      unitId: "b1-01",
      ruleTitleTr: "few vs a few",
      originalSentence: "Few people arrived.",
      explanationTr: "Olumsuz azlık bildirir.",
    },
    1 // ancient timestamp so it is due now
  );

  const interactiveLabsSnapshot = createEmptyInteractiveLabsProgress();
  interactiveLabsSnapshot.voiceReflex["vr-1"] = true;
  interactiveLabsSnapshot.xray["xr-1"] = true;

  const listeningProgress = createEmptyListeningProgress();
  listeningProgress.records["lc-01"] = {
    firstTryCorrect: true,
    lastChoice: 1,
    mastered: true,
    attempts: 1,
    updatedAt: 1000,
  };

  const dialogueProgress = createEmptyDialogueProgress();
  dialogueProgress.records["dlg-a1-01"] = {
    completedListen: true,
    completedRoleplay: true,
    completedShadowing: false,
    bestPronunciationScore: 90,
    practiceCount: 1,
    updatedAt: 1000,
  };

  const connectedSpeechProgress = createEmptyConnectedSpeechProgress();
  connectedSpeechProgress.records[CONNECTED_SPEECH_ITEMS[0].id] = {
    decoded: true,
    attempts: 1,
    correctCount: 1,
    bestSpeakScore: 88,
    updatedAt: 1000,
  };

  const minimalPairsProgress = createEmptyMinimalPairsProgress();
  minimalPairsProgress.records[MINIMAL_PAIR_ITEMS[0].id] = {
    attempts: 2,
    correctCount: 2,
    mastered: true,
    updatedAt: 1000,
  };

  const quickResponseProgress = createEmptyQuickResponseProgress();
  quickResponseProgress.records[QUICK_RESPONSE_CARDS[0].id] = {
    practicedCount: 1,
    bestScore: 95,
    completed: true,
    updatedAt: 1000,
  };

  const gradedReadingsProgress = createEmptyGradedReadingsProgress();
  gradedReadingsProgress.records[GRADED_READINGS[0].id] = {
    completed: true,
    bestQuizScore: 100,
    readCount: 1,
    updatedAt: 1000,
  };

  const realMediaProgress = createEmptyRealMediaProgress();
  realMediaProgress.records[REAL_MEDIA_CLIPS[0].id] = {
    completed: true,
    playCount: 1,
    lastPositionSec: 46,
    bookmarkedSegmentIds: [],
    updatedAt: 1000,
  };

  const items = buildHomeFeatureSummaries({
    grammarSnapshot,
    grammarLabSnapshot,
    interactiveLabsSnapshot,
    listeningProgress,
    dialogueProgress,
    connectedSpeechProgress,
    minimalPairsProgress,
    quickResponseProgress,
    gradedReadingsProgress,
    realMediaProgress,
    audioQuizStats: {
      totalAnswered: 12,
      totalCorrect: 9,
      bestStreak: 5,
      lastDeckId: "B1",
    },
    totalLexiconCount: 9700,
  });

  const byId = Object.fromEntries(items.map((x) => [x.id, x]));

  assert.equal(byId["real-media"].tone, "teal");
  assert.equal(byId["real-media"].hasProgress, true);
  assert.equal(byId["real-media"].meta, "1/108 dinlendi · YouTube");

  assert.equal(byId["dialogue-studio"].tone, "teal");
  assert.equal(byId["dialogue-studio"].hasProgress, true);
  assert.equal(byId["dialogue-studio"].meta, "1/30 tamamlandı · Çift ses");

  assert.equal(byId["connected-speech"].tone, "teal");
  assert.equal(byId["connected-speech"].meta, "1/48 çözüldü · %100");

  assert.equal(byId["minimal-pairs"].tone, "teal");
  assert.equal(byId["minimal-pairs"].meta, "1/48 çift · %100");

  assert.equal(byId["quick-response"].tone, "teal");
  assert.equal(byId["quick-response"].meta, "1/50 refleks · %95");

  assert.equal(byId["graded-readings"].tone, "teal");
  assert.equal(byId["graded-readings"].meta, "1/24 okundu · A1–C2");

  assert.equal(byId["grammar-roadmap"].tone, "teal");
  assert.equal(byId["grammar-roadmap"].hasProgress, true);
  assert.match(byId["grammar-roadmap"].meta, /1\/30 ünite|alıştırma/);

  assert.equal(byId["grammar-studio"].tone, "rose");
  assert.equal(byId["grammar-studio"].meta, "1 tekrar · 30 modül");

  assert.equal(byId["grammar-labs"].tone, "teal");
  assert.equal(byId["grammar-labs"].meta, "2 tamamlandı · 5 lab");

  assert.equal(byId["listening-comprehension"].tone, "teal");
  assert.equal(byId["listening-comprehension"].meta, "1/162 kavrandı");

  assert.equal(byId["audio-quiz"].tone, "teal");
  assert.equal(byId["audio-quiz"].meta, "%75 doğruluk · Seri 5");
});

test("getCompactDeckTitle returns crisp non-empty titles for all decks", () => {
  for (const id of DECK_IDS) {
    const title = getCompactDeckTitle(id);
    assert.ok(title.length >= 3 && title.length <= 20, `unexpected title for ${id}: ${title}`);
  }
});
