import test from "node:test";
import assert from "node:assert/strict";
import {
  DIALOGUE_SCENARIOS,
  DIALOGUE_TWIST_COUNT,
  filterDialogueScenarios,
  getDialogueScenarioById,
  resolveScenarioCulturalNote,
  resolveScenarioTurns,
} from "../../src/lib/ingilizce/dialogue-data";
import { DIALOGUE_LEVEL_ORDER } from "../../src/lib/ingilizce/dialogue-types";
import {
  computeBreathGroupWordOffsets,
  computeDialogueLevelSummaries,
  computeDialogueStats,
  computeShadowingPauseMs,
  createEmptyDialogueProgress,
  getNextDialoguePlaybackSpeed,
  resolveDialogueVoicePair,
  sanitizeDialogueProgress,
} from "../../src/lib/ingilizce/dialogue-voices";
import { scanTurklishText } from "../../src/lib/ingilizce/grammar-turklish-hunter";
import type { BrowserVoiceInfo } from "../../src/lib/ingilizce/speech";

const UK_SPELLING_OR_IDIOM_RE =
  /\b(colour|favour|neighbour|centre|theatre|metre|litre|programme|realise|organise|recognise|apologise|travelling|cancelled|flatmate|takeaway|torch|petrol|motorway|pavement|boot of the car|holidaymakers|queueing|queues|rubbish bin|dustbin|chemist's|optician's|fortnight|jumper|trainers|trousers|biscuits|chips and fish|aubergine|courgette|cheque)\b/i;

const TTS_ABBREV_OR_SYMBOL_TRAP_RE =
  /(\$|\b(?:dr|mr|mrs|ms|st|ave|rd|apt|fig|no|min|sec|vol|dept|approx)\.|%)/i;

const SPOKEN_CONTRACTION_RE =
  /\b(I'm|I'll|I'd|I've|you're|you'll|you'd|you've|we're|we'll|we've|they're|they'll|it's|it'll|that's|that'll|what's|how's|here's|there's|let's|don't|doesn't|didn't|can't|won't|wouldn't|shouldn't|isn't|aren't|wasn't|weren't|haven't|hasn't|gonna|wanna|gotcha)\b/i;

test("DIALOGUE_SCENARIOS contains 30 balanced authentic A1–C2 US English two-speaker scenarios with 30 branching twists (100% coverage)", () => {
  assert.equal(DIALOGUE_SCENARIOS.length, 30);
  assert.equal(DIALOGUE_TWIST_COUNT, 30);
  assert.equal(filterDialogueScenarios("TWIST").length, 30);

  const ids = new Set<string>();
  const turnIds = new Set<string>();

  for (const level of DIALOGUE_LEVEL_ORDER) {
    const forLevel = filterDialogueScenarios(level);
    assert.equal(
      forLevel.length,
      5,
      `Expected 5 dialogues for level ${level}, got ${forLevel.length}`
    );
  }

  // Gerçek ABD günlük mekanlarının kapsandığını doğrula (orijinal + 6 yeni ABD mekanı)
  const allTitles = DIALOGUE_SCENARIOS.map((s) => s.titleTr).join(" | ");
  for (const venue of [
    "Starbucks",
    "McDonald's",
    "Pizza",
    "Dunkin'",
    "Chipotle",
    "Subway",
    "Uber",
    "Target",
    "Berber",
    "Diner",
    "CVS",
    "Walmart",
    "Otel",
    "TSA",
    "Urgent Care",
    "DMV",
  ]) {
    assert.ok(
      allTitles.toLowerCase().includes(venue.toLowerCase()),
      `Expected real-life US venue "${venue}" in dialogue catalog`
    );
  }

  // Orijinal 24 ID geriye dönük korunmuş olmalı
  for (const level of ["a1", "a2", "b1", "b2", "c1", "c2"]) {
    for (const num of ["01", "02", "03", "04", "05"]) {
      assert.ok(
        getDialogueScenarioById(`dlg-${level}-${num}`),
        `Missing expected scenario ID dlg-${level}-${num}`
      );
    }
  }

  for (const scenario of DIALOGUE_SCENARIOS) {
    assert.ok(!ids.has(scenario.id), `Duplicate scenario id: ${scenario.id}`);
    ids.add(scenario.id);
    assert.equal(getDialogueScenarioById(scenario.id)?.id, scenario.id);

    assert.ok(
      scenario.defaultUserRole === "A" || scenario.defaultUserRole === "B",
      `${scenario.id} must define a valid defaultUserRole`
    );
    assert.ok(scenario.titleTr.trim().length >= 5);
    assert.ok(scenario.settingTr.trim().length >= 8);
    assert.ok(scenario.culturalNoteTr.trim().length >= 15);
    assert.ok(scenario.turns.length >= 6 && scenario.turns.length <= 8);

    // İki konuşmacının da farklı tercih edilen Piper sesi olmalı
    assert.notEqual(
      scenario.speakers.A.preferredVoiceId,
      scenario.speakers.B.preferredVoiceId,
      `${scenario.id} must assign two distinct preferred Piper voices`
    );

    const checkTurnList = (turns: typeof scenario.turns, contextLabel: string) => {
      const usedSpeakers = new Set<string>();
      let contractionCount = 0;

      for (const turn of turns) {
        assert.ok(!turnIds.has(turn.id), `Duplicate turn id: ${turn.id} (${contextLabel})`);
        turnIds.add(turn.id);
        usedSpeakers.add(turn.speaker);

        assert.ok(turn.en.trim().length >= 5);
        assert.ok(turn.tr.trim().length >= 5);

        if (SPOKEN_CONTRACTION_RE.test(turn.en)) {
          contractionCount += 1;
        }

        // Thought Groups birleştirildiğinde ana İngilizce metinle birebir örtüşmeli
        const joinedGroups = turn.breathGroups.join(" ").replace(/\s+/g, " ").trim();
        const normalizedEn = turn.en.replace(/\s+/g, " ").trim();
        assert.equal(
          joinedGroups,
          normalizedEn,
          `Breath groups mismatch in ${turn.id}: "${joinedGroups}" !== "${normalizedEn}"`
        );

        // %100 Amerikan İngilizcesi ve TTS sembol/kısaltma tuzağı koruması
        assert.equal(
          UK_SPELLING_OR_IDIOM_RE.test(turn.en),
          false,
          `UK spelling/idiom detected in ${turn.id}: ${turn.en}`
        );
        assert.equal(
          TTS_ABBREV_OR_SYMBOL_TRAP_RE.test(turn.en),
          false,
          `TTS abbreviation/symbol trap detected in ${turn.id}: ${turn.en}`
        );

        // Connected speech tip varsa written ifadesi tur metninde birebir yer almalı
        if (turn.connectedSpeechTip) {
          assert.ok(
            turn.en.toLowerCase().includes(turn.connectedSpeechTip.written.toLowerCase()),
            `connectedSpeechTip.written "${turn.connectedSpeechTip.written}" missing from ${turn.id}: "${turn.en}"`
          );
        }

        // Turklish tarayıcısından temiz geçmeli
        const scan = scanTurklishText(turn.en);
        assert.equal(
          scan.clean,
          true,
          `Turklish scanner flagged ${turn.id} ("${turn.en}"): ${scan.hits
            .map((h) => h.ruleId)
            .join(", ")}`
        );
      }

      return { usedSpeakers, contractionCount };
    };

    const stdCheck = checkTurnList(scenario.turns, `${scenario.id}:standard`);
    assert.ok(
      stdCheck.contractionCount >= 2,
      `Scenario ${scenario.id} sounds too textbook/robotic (only ${stdCheck.contractionCount} turns with natural spoken contractions)`
    );
    assert.equal(
      stdCheck.usedSpeakers.size,
      2,
      `Scenario ${scenario.id} must include both speakers A and B`
    );

    if (scenario.twist) {
      assert.ok(scenario.twist.labelTr.trim().length >= 5);
      assert.ok(scenario.twist.summaryTr.trim().length >= 12);
      assert.ok(
        scenario.twist.triggerTurnIndex >= 1 &&
          scenario.twist.triggerTurnIndex < scenario.turns.length,
        `Invalid triggerTurnIndex on ${scenario.id}`
      );
      assert.ok(
        scenario.twist.branchTurns.length >= 3,
        `Expected at least 3 branchTurns on ${scenario.id}`
      );
      checkTurnList(scenario.twist.branchTurns, `${scenario.id}:twist`);

      const merged = resolveScenarioTurns(scenario, true);
      assert.equal(
        merged.length,
        scenario.twist.triggerTurnIndex + scenario.twist.branchTurns.length
      );
      assert.equal(merged[0].id, scenario.turns[0].id);
      assert.equal(
        merged[scenario.twist.triggerTurnIndex].id,
        scenario.twist.branchTurns[0].id
      );
      // Dallanma noktasında ve tüm B Planı boyunca konuşmacılar A ↔ B sırasıyla değişmeli
      for (let i = 1; i < merged.length; i += 1) {
        assert.notEqual(
          merged[i].speaker,
          merged[i - 1].speaker,
          `Speaker alternation broken in ${scenario.id} twist at index ${i} (${merged[i - 1].id} -> ${merged[i].id})`
        );
      }
      assert.equal(
        resolveScenarioCulturalNote(scenario, true),
        scenario.twist.culturalNoteTr ?? scenario.culturalNoteTr
      );
    } else {
      assert.deepEqual(resolveScenarioTurns(scenario, true), scenario.turns);
      assert.equal(resolveScenarioCulturalNote(scenario, true), scenario.culturalNoteTr);
    }
  }
});

test("computeBreathGroupWordOffsets computes accurate live word indices for Tane tane mode", () => {
  assert.deepEqual(
    computeBreathGroupWordOffsets([
      "Hey there, welcome in!",
      "What can I get started for you today?",
    ]),
    [0, 4]
  );

  assert.deepEqual(
    computeBreathGroupWordOffsets([
      "I'll do a burrito bowl to go, please.",
      "White rice and black beans.",
    ]),
    [0, 8]
  );

  assert.deepEqual(computeBreathGroupWordOffsets(["Single group."]), [0]);
});

test("resolveDialogueVoicePair guarantees distinct natural voices and honors explicit overrides across engines", () => {
  const speakers = DIALOGUE_SCENARIOS[0].speakers; // A: Female (lessac), B: Male (ryan)

  const sampleBrowserVoices: BrowserVoiceInfo[] = [
    { name: "Samantha", lang: "en-US", localService: true, isNatural: true },
    { name: "Alex", lang: "en-US", localService: true, isNatural: true },
    { name: "Microsoft Aria Online (Natural)", lang: "en-US", localService: false, isNatural: true },
    { name: "Microsoft Guy Online (Natural)", lang: "en-US", localService: false, isNatural: true },
  ];

  // Durum 1: 2+ Piper US sesi indirili -> İkisi de ayrı Piper nöral sesi
  const dualPiper = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "local-neural",
    storedPiperVoices: ["en_US-lessac-medium", "en_US-ryan-medium"],
    browserVoices: sampleBrowserVoices,
  });
  assert.equal(dualPiper.areDistinct, true);
  assert.equal(dualPiper.A.engine, "local-neural");
  assert.equal(dualPiper.B.engine, "local-neural");
  assert.equal(dualPiper.A.voiceId, "en_US-lessac-medium");
  assert.equal(dualPiper.B.voiceId, "en_US-ryan-medium");
  assert.equal(dualPiper.A.pitch, 1);
  assert.equal(dualPiper.B.pitch, 1);
  assert.equal(dualPiper.suggestedSecondPiperVoiceId, null);

  // Durum 2: Yalnızca 1 Piper sesi indirili -> A Piper, B DOĞAL perdede (pitch 1) ayrı tarayıcı sesi
  const singlePiper = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "local-neural",
    storedPiperVoices: ["en_US-lessac-medium"],
    browserVoices: sampleBrowserVoices,
  });
  assert.equal(singlePiper.areDistinct, true);
  assert.equal(singlePiper.A.engine, "local-neural");
  assert.equal(singlePiper.A.voiceId, "en_US-lessac-medium");
  assert.equal(singlePiper.B.engine, "browser");
  assert.equal(singlePiper.B.pitch, 1);
  assert.equal(singlePiper.B.isBrowserFallback, true);
  assert.notEqual(singlePiper.A.voiceId, singlePiper.B.voiceId);
  assert.equal(singlePiper.suggestedSecondPiperVoiceId, "en_US-ryan-medium");

  // Durum 2b: Yalnızca 1 Piper sesi indirili AMA kullanıcı B için özel tarayıcı sesi seçti -> Saygı duyulmalı!
  const singlePiperWithOverride = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "local-neural",
    storedPiperVoices: ["en_US-lessac-medium"],
    browserVoices: sampleBrowserVoices,
    overrides: {
      voiceA: "auto",
      voiceB: "Alex",
    },
  });
  assert.equal(singlePiperWithOverride.A.voiceId, "en_US-lessac-medium");
  assert.equal(singlePiperWithOverride.B.voiceId, "Alex");
  assert.equal(singlePiperWithOverride.B.pitch, 1);
  assert.equal(singlePiperWithOverride.areDistinct, true);

  // Durum 3: Global motor "browser" iken kullanıcı A için indirilmiş Piper sesi seçti -> Saygı duyulmalı!
  const crossEngineOverride = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "browser",
    storedPiperVoices: ["en_US-lessac-medium"],
    browserVoices: sampleBrowserVoices,
    overrides: {
      voiceA: "en_US-lessac-medium",
      voiceB: "auto",
    },
  });
  assert.equal(crossEngineOverride.A.engine, "local-neural");
  assert.equal(crossEngineOverride.A.voiceId, "en_US-lessac-medium");
  assert.equal(crossEngineOverride.B.engine, "browser");
  assert.equal(crossEngineOverride.B.pitch, 1);
  assert.equal(crossEngineOverride.areDistinct, true);

  // Durum 4: Cihaz Sesi motoru (çoklu ses) -> A kadın, B erkek iki ayrı tarayıcı sesi, pitch = 1
  const dualBrowser = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "browser",
    storedPiperVoices: [],
    browserVoices: sampleBrowserVoices,
  });
  assert.equal(dualBrowser.areDistinct, true);
  assert.equal(dualBrowser.A.engine, "browser");
  assert.equal(dualBrowser.B.engine, "browser");
  assert.notEqual(dualBrowser.A.voiceId, dualBrowser.B.voiceId);
  assert.equal(dualBrowser.A.pitch, 1);
  assert.equal(dualBrowser.B.pitch, 1);

  // Durum 5: Cihazda tek bir İngilizce ses varsa -> Doğal perde farkıyla (1.06 vs 0.88) ayrılır
  const singleBrowser = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "browser",
    storedPiperVoices: [],
    browserVoices: [
      { name: "System Default US", lang: "en-US", localService: true, isNatural: false },
    ],
  });
  assert.equal(singleBrowser.areDistinct, true);
  assert.notEqual(singleBrowser.A.pitch, singleBrowser.B.pitch);

  // Durum 6: Kullanıcı iki tarafa yanlışlıkla aynı sesi seçse bile çakışma otomatik önlenir
  const collidingOverrides = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "local-neural",
    storedPiperVoices: ["en_US-lessac-medium", "en_US-ryan-medium"],
    browserVoices: sampleBrowserVoices,
    overrides: {
      voiceA: "en_US-lessac-medium",
      voiceB: "en_US-lessac-medium",
    },
  });
  assert.equal(collidingOverrides.A.voiceId, "en_US-lessac-medium");
  assert.equal(collidingOverrides.B.voiceId, "en_US-ryan-medium");
  assert.equal(collidingOverrides.areDistinct, true);

  // Durum 7: Farklı manuel Piper seçimleri
  const customPair = resolveDialogueVoicePair({
    speakers,
    preferredEngine: "local-neural",
    storedPiperVoices: [
      "en_US-lessac-medium",
      "en_US-hfc_female-medium",
      "en_US-ryan-medium",
      "en_US-joe-medium",
    ],
    browserVoices: sampleBrowserVoices,
    overrides: {
      voiceA: "en_US-hfc_female-medium",
      voiceB: "en_US-joe-medium",
    },
  });
  assert.equal(customPair.A.voiceId, "en_US-hfc_female-medium");
  assert.equal(customPair.B.voiceId, "en_US-joe-medium");
  assert.equal(customPair.areDistinct, true);
});

test("shadowing pause timing, speed cycling, and progress stats compute accurately", () => {
  const shortPause = computeShadowingPauseMs("All set. Thanks!", 1);
  const longPause = computeShadowingPauseMs(
    "We drafted a plain-spoken incident note owning the impact and detailing the root cause.",
    0.78
  );
  assert.ok(shortPause >= 2400 && shortPause <= 4000);
  assert.ok(longPause > shortPause && longPause <= 8200);

  assert.equal(getNextDialoguePlaybackSpeed("normal"), "slow");
  assert.equal(getNextDialoguePlaybackSpeed("slow"), "articulated");
  assert.equal(getNextDialoguePlaybackSpeed("articulated"), "normal");

  const empty = createEmptyDialogueProgress();
  const emptyStats = computeDialogueStats(empty, DIALOGUE_SCENARIOS);
  assert.equal(emptyStats.totalScenarios, 30);
  assert.equal(emptyStats.completedCount, 0);
  assert.equal(emptyStats.avgPronunciationScore, null);

  const sanitized = sanitizeDialogueProgress({
    version: 1,
    lastDialogueId: "dlg-a1-01",
    records: {
      "dlg-a1-01": {
        completedListen: true,
        completedRoleplay: true,
        completedShadowing: false,
        bestPronunciationScore: 91.6,
        practiceCount: 2,
        updatedAt: 1000,
      },
    },
  });
  assert.equal(sanitized.records["dlg-a1-01"].bestPronunciationScore, 92);

  const stats = computeDialogueStats(sanitized, DIALOGUE_SCENARIOS);
  assert.equal(stats.completedCount, 1);
  assert.equal(stats.roleplayCount, 1);
  assert.equal(stats.avgPronunciationScore, 92);

  const levelSummaries = computeDialogueLevelSummaries(
    sanitized,
    DIALOGUE_SCENARIOS
  );
  assert.equal(levelSummaries.length, 6);
  assert.equal(levelSummaries[0].level, "A1");
  assert.equal(levelSummaries[0].completed, 1);
  assert.equal(levelSummaries[0].total, 5);
});
