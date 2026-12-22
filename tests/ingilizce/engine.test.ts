import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  areEnglishHomophones,
  buildAudioQuizQuestion,
  buildAudioQuizQueue,
  scoreAudioDistractorSimilarity,
  toEnglishPhoneticKey,
} from "../../src/lib/ingilizce/audio-quiz";
import {
  alignSelectionToTurkish,
  alignTurkishWordToEnglish,
  buildBidirectionalSentenceAlignment,
  buildEnglishSelectionId,
  isValidTurkishSuffixChain,
  normalizeTurkish,
  tokenizeTurkishSentence,
} from "../../src/lib/ingilizce/turkish-alignment";
import {
  cleanTextForRangeSpeech,
  normalizeTokenRange,
  RANGE_LONG_PRESS_CANCEL_PX,
  RANGE_LONG_PRESS_MS,
  translateEnglishRange,
  translateTurkishRange,
} from "../../src/lib/ingilizce/range-translation";
import {
  findNearestWordIndexForStart,
  groupTokenRectsIntoLines,
  LINE_OVERSHOOT_SNAP_PX,
  resolveWordIndexAtPoint,
  shouldCancelLongPress,
  START_WORD_SNAP_PX,
  type TokenBox,
} from "../../src/lib/ingilizce/range-selection-geometry";
import {
  advanceWelcomeDeckIndex,
  computeNextAutoSwipeDirection,
  computeWelcomeCardDimensions,
  computeWelcomeDragPhysics,
  computeWelcomeFanSlot,
  computeWelcomeHeroEntrance,
  computeWelcomePromotionStart,
  computeWelcomeRevealOrigin,
  computeWelcomeSpiralCanvasSize,
  computeWelcomeSpiralPlates,
  computeWelcomeSwipeThrow,
  getVisibleWelcomeCards,
  shouldCommitWelcomeSwipe,
  shouldDismissWelcomeBySwipeUp,
  shouldShowWelcomeIntro,
  splitWelcomeSpiralLayers,
  splitWelcomeSpiralThreeRings,
  WELCOME_SHOWCASE_CARDS,
  WELCOME_SPIRAL_PLATE_COUNT,
  WELCOME_VISIBLE_STACK_COUNT,
} from "../../src/lib/ingilizce/welcome-stack";
import {
  advanceEntryPhase,
  computePortalBufferDimensions,
  computePortalMaxRadius,
  DEFAULT_PORTAL_ORIGIN,
  easePortalExpansion,
  evaluatePortalRevealFrame,
  PORTAL_INTERACTIVE_THRESHOLD,
  PORTAL_REDUCED_DURATION_MS,
  PORTAL_TRANSITION_DURATION_MS,
  resolveInitialEntryPhase,
  resolvePortalOriginFromPoint,
  resolvePortalOriginFromRect,
} from "../../src/lib/ingilizce/portal-transition";
import {
  buildDeckSession,
  computeDeckSummaries,
  computeSingleDeckCounts,
  findSectionStartCursor,
  getTrackItems,
  nextShuffleSeed,
} from "../../src/lib/ingilizce/deck";
import {
  formatTurkishPrompt,
  splitHighlightedExample,
} from "../../src/lib/ingilizce/highlight";
import {
  filterLexicon,
  LEXICON_DATA_REV,
  normalizeSearchText,
  TRACK_META,
} from "../../src/lib/ingilizce/lexicon-loader";
import {
  buildListeningPlan,
  estimateSpeechDurationMs,
  formatTurkishMeaningForSpeech,
  getSpeechSafetyTimeoutMs,
} from "../../src/lib/ingilizce/listening";
import {
  canUndoQueueEntry,
  CAROUSEL_SLIDE_TRANSITION,
  computeCardExitTrajectory,
  computeCardUndoEntry,
  computeFreshLoaderDurations,
  computeScreenTransitionVariants,
  computeSettingsDrillVariants,
  computeStackSlotPose,
  SCREEN_VARIANTS,
  shouldCloseOnViewportResize,
  shouldDismissSheetDrag,
  SPRING_CARD_REVEAL,
  SPRING_CAROUSEL_SLIDE,
  SPRING_MICRO_POP,
  SPRING_OVERLAY,
  SPRING_POPOVER,
  SPRING_SETTINGS_DRILL,
  SPRING_STACK_BREATHE,
} from "../../src/lib/ingilizce/motion-presets";
import {
  buildSettingsCategorySummaries,
  canGoBackSettings,
  computeSettingsProgressStats,
  createInitialSettingsNav,
  getCurrentSettingsRoute,
  getSettingsBackLabel,
  getSettingsRouteTitle,
  normalizeTurkishSearchText,
  popSettingsCategory,
  pushSettingsCategory,
  searchSettingsEntries,
} from "../../src/lib/ingilizce/settings-navigation";
import {
  resolveMobileBottomNavTab,
  resolveResumeDeckSuggestion,
  shouldShowMobileBottomNav,
} from "../../src/lib/ingilizce/resume-deck";
import {
  HAPTIC_PATTERNS,
  isHapticsSupported,
  triggerHaptic,
} from "../../src/lib/ingilizce/haptics";
import {
  buildStudyMediaMetadata,
  isMediaSessionSupported,
  isWakeLockSupported,
  shouldKeepScreenAwake,
} from "../../src/lib/ingilizce/device-media";
import {
  canStartEdgeSwipe,
  EDGE_SWIPE_COMMIT_DX,
  EDGE_SWIPE_START_ZONE_PX,
  evaluateEdgeSwipeMove,
  shouldCommitEdgeSwipe,
  shouldShowStudyGestureHint,
} from "../../src/lib/ingilizce/edge-swipe";
import {
  evaluateRowSwipeMove,
  ROW_SWIPE_ACTIVATION_DX,
  ROW_SWIPE_COMMIT_DX,
  ROW_SWIPE_COMMIT_VELOCITY,
  ROW_SWIPE_MAX_DX,
  shouldCommitRowSwipe,
  WORD_LIST_DECK_CHIPS,
  WORD_LIST_STATUS_CHIPS,
} from "../../src/lib/ingilizce/row-swipe";
import {
  DARK_THEME_COLOR,
  LIGHT_THEME_COLOR,
} from "../../src/lib/ingilizce/theme";
import {
  buildClozeDrills,
  getPhraseDna,
  getShortSectionLabel,
  isPhraseTrack,
  parseDialogueTurns,
} from "../../src/lib/ingilizce/phrase-drill";
import {
  analyzeSentenceBlocks,
  canAnalyzeSentenceBlocks,
} from "../../src/lib/ingilizce/sentence-blocks";
import {
  computeBlockPauseMs,
  configureSpeechPreferences,
  detectValidatedAudioMime,
  getNextAlternatingSpeakMode,
  getRateForSpeakMode,
  getSpeechPreferences,
  isSpeechSupported,
  NORMAL_SPEAK_RATE,
  normalizeSpeechLang,
  selectBestVoice,
  SLOW_SPEAK_RATE,
  speakText,
  stopSpeech,
} from "../../src/lib/ingilizce/speech";
import { doesSnapshotMatchSentence } from "../../src/components/ingilizce/use-speech-progress";
import {
  parsePhonemizerRunResult,
  sanitizeTextForLocalNeural,
} from "../../src/lib/ingilizce/local-neural-tts";
import {
  classifyUtterance,
  encodePhonemesToIds,
  masterPcmToWav,
  planVitsScales,
  prepareBrowserSpeech,
  prepareLexiconTextForSpeech,
  prepareTextForPhonemizer,
  refinePhonemesForTeaching,
} from "../../src/lib/ingilizce/speech-pronunciation";
import {
  ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  DEFAULT_LOCAL_NEURAL_TR_VOICE,
  DEFAULT_TTS_ENGINE,
  DEFAULT_TTS_VOICE,
  DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  getDefaultVoiceForEngine,
  getPresetVoicesForEngine,
  getVoiceSampleUrl,
  isTtsEngineId,
  LOCAL_NEURAL_TR_VOICES,
  resolveLocalNeuralTurkishVoiceId,
  resolveLocalNeuralVoiceId,
  resolveVoiceForAccentSwitch,
  resolveVoiceForEngine,
  summarizeDownloadedVoices,
  TTS_ENGINES,
} from "../../src/lib/ingilizce/tts-catalog";
import {
  buildSentenceSlides,
  clampSlideIndex,
} from "../../src/lib/ingilizce/sentence-slides";
import {
  assignImportantWordTones,
  buildSentenceWordTimeline,
  computeDialogueTurnWordOffsets,
  estimateEnglishSyllables,
  estimateEnglishWordWeight,
  estimateSentenceDurationMs,
  findActiveWordAtTime,
  findWordIndexByCharOffset,
  isImportantContentWord,
  resolveWordReadingState,
} from "../../src/lib/ingilizce/sentence-tracker";
import {
  analyzeSentenceChunks,
  lookupPhraseChunk,
} from "../../src/lib/ingilizce/phrase-chunks";
import {
  lookupEnglishWord,
  tokenizeTextChunk,
} from "../../src/lib/ingilizce/word-lookup";
import {
  createNetworkTrail,
  formatShortGloss,
  getActiveTrailItem,
  getWordNetwork,
  getWordNetworkPreviewCount,
  jumpToNetworkTrailIndex,
  MAX_NETWORK_TRAIL_DEPTH,
  popNetworkTrail,
  pushNetworkTrail,
  resolveLexiconCardForLookup,
} from "../../src/lib/ingilizce/word-network";
import {
  applyStatusMutation,
  applyUndoMutation,
  createDefaultDeckCursors,
  DEFAULT_ENGLISH_SETTINGS,
  MAX_UNDO_ENTRIES,
  migrateProgressMap,
  normalizeSettings,
} from "../../src/lib/ingilizce/storage";
import {
  exportProgressJson,
  formatUnknownForClipboard,
  mergeProgressMaps,
  parseProgressJson,
} from "../../src/lib/ingilizce/sync";
import {
  isThemeMode,
  resolveEffectiveTheme,
} from "../../src/lib/ingilizce/theme";
import {
  LEXICON_TRACKS,
  normalizeMasteryStatus,
  type LexiconBundle,
  type ProgressRecord,
} from "../../src/lib/ingilizce/types";

const BASE_TIME = Date.UTC(2026, 11, 6, 12, 0, 0);

function makeSampleBundle(): LexiconBundle {
  return {
    v: 1,
    builtAt: "2026-12-06",
    total: 8,
    counts: {
      A1: 4,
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
      A1: ["A", "B"],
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
        id: "A1-0002",
        t: "A1",
        c: "0002",
        w: "above",
        tr: "yukarıda, üstünde",
        p: "zarf",
        s: "A",
      },
      {
        id: "A1-0003",
        t: "A1",
        c: "0003",
        w: "back",
        tr: "geri, arka",
        p: "isim",
        s: "B",
      },
      {
        id: "A1-0004",
        t: "A1",
        c: "0004",
        w: "book",
        tr: "kitap",
        p: "isim",
        s: "B",
      },
      {
        id: "B1-0001",
        t: "B1",
        c: "0001",
        w: "abandon",
        tr: "terk etmek, bırakmak",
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
        tip: "do a mistake yerine make a mistake.",
      },
    ],
  };
}

test("deck: kuyruk kod sırasını, konumu, bildiklerimi atla ayarını ve harfe atlamayı doğru yönetir", () => {
  const bundle = makeSampleBundle();
  const progress: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME },
    "A1-0002": { id: "A1-0002", status: "bilmiyorum", updatedAt: BASE_TIME },
    "PV-001": { id: "PV-001", status: "bilmiyorum", updatedAt: BASE_TIME },
  };

  // skipKnown açıkken A1-0001 atlanır, kalanlar kod sırasıyla gelir
  const skipped = buildDeckSession(bundle, progress, "A1", 0, true);
  assert.equal(skipped.totalInDeck, 4);
  assert.deepEqual(
    skipped.queue.map((q) => q.item.id),
    ["A1-0002", "A1-0003", "A1-0004"]
  );
  assert.equal(skipped.startIndex, 0);
  assert.equal(skipped.queue[skipped.startIndex].item.id, "A1-0002");

  // Kaydedilmiş konum (cursor=2 -> A1-0003) yenilemeden sonra doğru karta oturur
  const resumed = buildDeckSession(bundle, progress, "A1", 2, true);
  assert.equal(resumed.queue[resumed.startIndex].item.id, "A1-0003");
  assert.equal(resumed.queue[resumed.startIndex].deckIndex, 2);

  // skipKnown kapalıyken tüm A1 kartları kuyruğa girer
  const full = buildDeckSession(bundle, progress, "A1", 0, false);
  assert.deepEqual(
    full.queue.map((q) => q.item.id),
    ["A1-0001", "A1-0002", "A1-0003", "A1-0004"]
  );

  // B harfine atlama doğrudan A1-0003 (deckIndex=2) konumuna gider
  assert.equal(findSectionStartCursor(bundle, "A1", "B"), 2);

  // Bilmediklerim (WEAK) destesi tüm destelerdeki bilmiyorum kartlarını sırayla toplar
  const weak = buildDeckSession(bundle, progress, "WEAK", 0, true);
  assert.deepEqual(
    weak.queue.map((q) => q.item.id),
    ["A1-0002", "PV-001"]
  );

  // Özet sayıları
  const { decks, weakCount } = computeDeckSummaries(bundle, progress);
  const a1Summary = decks.find((d) => d.id === "A1");
  assert.equal(a1Summary?.knownCount, 1);
  assert.equal(a1Summary?.unknownCount, 1);
  assert.equal(a1Summary?.totalCount, 4);
  assert.equal(weakCount, 2);
});

test("legacy migration: emin-degilim ve aktif kayıtları IndexedDB ve JSON okumada kayıpsız eşlenir", () => {
  assert.equal(normalizeMasteryStatus("emin-degilim"), "bilmiyorum");
  assert.equal(normalizeMasteryStatus("aktif"), "biliyorum");
  assert.equal(normalizeMasteryStatus("bilmiyorum"), "bilmiyorum");
  assert.equal(normalizeMasteryStatus("biliyorum"), "biliyorum");
  assert.equal(normalizeMasteryStatus("none"), "none");
  assert.equal(normalizeMasteryStatus("gecersiz"), null);

  const migrated = migrateProgressMap({
    "A1-0001": {
      id: "A1-0001",
      status: "aktif",
      updatedAt: 1000,
      srs: { due: 1, stability: 2, difficulty: 3, reps: 4, lapses: 0, lastReview: 1 },
    },
    "A1-0002": {
      id: "A1-0002",
      status: "emin-degilim",
      updatedAt: 2000,
      note: "tekrar bak",
    },
    "A1-0003": { id: "A1-0003", status: "bilmiyorum", updatedAt: 3000 },
    "A1-0004": { id: "A1-0004", status: "biliyorum", updatedAt: 4000 },
  });

  assert.equal(migrated["A1-0001"].status, "biliyorum");
  assert.equal("srs" in migrated["A1-0001"], false);
  assert.equal(migrated["A1-0002"].status, "bilmiyorum");
  assert.equal(migrated["A1-0002"].note, "tekrar bak");
  assert.equal(migrated["A1-0003"].status, "bilmiyorum");
  assert.equal(migrated["A1-0004"].status, "biliyorum");

  // Eski ayarlarda skipKnown yoksa varsayılan true olmalı
  const normalizedSettings = normalizeSettings({ accent: "en-GB", rate: 0.75 });
  assert.equal(normalizedSettings.skipKnown, true);
  assert.equal(normalizedSettings.accent, "en-GB");
  assert.equal(normalizedSettings.rate, 0.75);
});

test("undo: son 20 işlem saklanır, geri al önceki durum ve deste konumunu eksiksiz döndürür", () => {
  let state = {
    progress: {} as Record<string, ProgressRecord>,
    deckCursor: createDefaultDeckCursors(),
    undoStack: [] as ReturnType<typeof applyStatusMutation>["undoStack"],
  };

  // 25 işlem uygula; stack en fazla 20 kayıt tutmalı
  for (let i = 0; i < 25; i += 1) {
    const id = `A1-${String(i + 1).padStart(4, "0")}`;
    state = applyStatusMutation(
      state,
      id,
      i % 2 === 0 ? "biliyorum" : "bilmiyorum",
      { deckId: "A1", prevCursor: i, nextCursor: i + 1 },
      BASE_TIME + i * 1000
    );
  }

  assert.equal(state.undoStack.length, MAX_UNDO_ENTRIES);
  assert.equal(state.deckCursor.A1, 25);
  assert.equal(state.progress["A1-0025"]?.status, "biliyorum");

  // Bir kez geri al: A1-0025 silinir, konum 24'e döner
  const firstUndo = applyUndoMutation(state);
  assert.equal(firstUndo.undone?.id, "A1-0025");
  assert.equal(firstUndo.nextState.progress["A1-0025"], undefined);
  assert.equal(firstUndo.nextState.deckCursor.A1, 24);

  // Önceden durumu olan kartın üzerine yazıp geri alınca eski durum korunur
  const updatedExisting = applyStatusMutation(
    firstUndo.nextState,
    "A1-0024",
    "biliyorum",
    { deckId: "A1", prevCursor: 23, nextCursor: 24 },
    BASE_TIME + 99999
  );
  assert.equal(updatedExisting.progress["A1-0024"].status, "biliyorum");

  const secondUndo = applyUndoMutation(updatedExisting);
  assert.equal(secondUndo.nextState.progress["A1-0024"].status, "bilmiyorum");
  assert.equal(secondUndo.nextState.deckCursor.A1, 23);
});

test("sync: JSON dışa/içe aktarma, eski v1 yedek uyumu, LWW birleştirme ve bilmediklerimi kopyala", () => {
  const local: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 1000 },
    "A1-0002": { id: "A1-0002", status: "bilmiyorum", updatedAt: 3000 },
  };
  const cursors = { ...createDefaultDeckCursors(), A1: 2 };

  const rawJson = exportProgressJson(local, DEFAULT_ENGLISH_SETTINGS, cursors);
  const parsed = parseProgressJson(rawJson);
  assert.deepEqual(parsed.progress, local);
  assert.equal(parsed.settings?.skipKnown, true);
  assert.equal(parsed.deckCursor?.A1, 2);

  // Eski v1 JSON yedeği (emin-degilim, aktif, srs ve activity alanlarıyla) hatasız okunur
  const legacyJson = JSON.stringify({
    schemaVersion: 1,
    activity: { "2026-12-06": { checked: 5, reviewed: 2 } },
    progress: {
      "A1-0001": { id: "A1-0001", status: "aktif", updatedAt: 2000 },
      "PV-001": {
        id: "PV-001",
        status: "emin-degilim",
        updatedAt: 2500,
        srs: { due: 1, stability: 1, difficulty: 5, reps: 1, lapses: 0, lastReview: 1 },
      },
    },
  });
  const parsedLegacy = parseProgressJson(legacyJson);
  assert.equal(parsedLegacy.progress["A1-0001"].status, "biliyorum");
  assert.equal(parsedLegacy.progress["PV-001"].status, "bilmiyorum");

  // LWW birleştirme
  const { merged, added, updated } = mergeProgressMaps(local, parsedLegacy.progress);
  assert.equal(added, 1);
  assert.equal(updated, 1);
  assert.equal(merged["A1-0001"].status, "biliyorum");
  assert.equal(merged["A1-0001"].updatedAt, 2000);
  assert.equal(merged["A1-0002"].status, "bilmiyorum");
  assert.equal(merged["PV-001"].status, "bilmiyorum");

  // Hatalı JSON ve geçersiz durum Türkçe hata fırlatır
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

  // Bilmediklerimi kopyala biçimi
  const bundle = makeSampleBundle();
  const clip = formatUnknownForClipboard(bundle, merged);
  assert.match(clip, /Bilmediklerim \(2\):/);
  assert.match(clip, /A1-0002 \(above\)/);
  assert.match(clip, /PV-001 \(get up\)/);
  assert.equal(formatUnknownForClipboard(bundle, {}), "");
});

test("highlight: düzensiz fiil ve ayrılabilir phrasal verb vurgulaması korunur", () => {
  const irregular = splitHighlightedExample(
    "I hit snooze three times before I finally got up.",
    "get up"
  );
  assert.equal(irregular?.match, "got up");

  const separable = splitHighlightedExample(
    "He took the whole engine apart yesterday.",
    "take apart"
  );
  assert.equal(separable?.match, "took the whole engine apart");

  const slash = splitHighlightedExample(
    "I usually have a bath before bed.",
    "have a shower/bath"
  );
  assert.equal(slash?.match, "have a bath");
});

test("lexicon-loader & speech: Türkçe arama, 9.528 kayıt performansı ve ses seçimi", () => {
  assert.equal(Object.keys(TRACK_META).length, LEXICON_TRACKS.length);
  assert.equal(normalizeSearchText("Eşdizim"), "esdizim");
  assert.equal(normalizeSearchText("İSTANBUL IŞIK"), "istanbul isik");

  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  assert.equal(fullBundle.total, 9700);

  // Arama dizinini ısıt ve hızı ölç
  const firstHit = filterLexicon(fullBundle, {}, {
    deck: "ALL",
    status: "ALL",
    query: "yataktan kalkmak",
  });
  assert.ok(firstHit.some((i) => i.id === "PV-001"));

  const t0 = performance.now();
  const secondHit = filterLexicon(fullBundle, {}, {
    deck: "ED",
    status: "ALL",
    query: "hata",
  });
  const elapsedMs = performance.now() - t0;
  assert.ok(secondHit.some((i) => i.id === "ED-001"));
  assert.ok(
    elapsedMs < 50,
    `9.528 kayıtta hızlı arama bekleniyordu, ${elapsedMs.toFixed(2)}ms sürdü`
  );

  // Ses yardımcıları
  assert.equal(isSpeechSupported(), false);
  assert.equal(normalizeSpeechLang("en_US"), "en-us");
  const fakeVoices = [
    { name: "Compact Fred", lang: "en_US", localService: true, default: false },
    { name: "Google US English", lang: "en-US", localService: false, default: false },
    { name: "Daniel Enhanced", lang: "en_GB", localService: true, default: false },
  ] as unknown as SpeechSynthesisVoice[];
  assert.equal(selectBestVoice(fakeVoices, "en-US")?.name, "Google US English");
  assert.equal(selectBestVoice(fakeVoices, "en-GB")?.name, "Daniel Enhanced");
});

test("TR → EN: parantez içi İngilizce ipuçları temizlenir, Türkçe açıklamalar korunur", () => {
  assert.equal(formatTurkishPrompt("bir (a book: bir kitap)", "a"), "bir");
  assert.equal(
    formatTurkishPrompt("ile (by bus: otobüsle), yanında", "by"),
    "ile, yanında"
  );
  assert.equal(
    formatTurkishPrompt(
      "üstünde (on the table: masanın üstünde), günlerde (on Monday: pazartesi günü)",
      "on"
    ),
    "üstünde, günlerde"
  );
  assert.equal(
    formatTurkishPrompt("çok miktar, birçoğu (a lot of)", "lot"),
    "çok miktar, birçoğu"
  );
  assert.equal(
    formatTurkishPrompt(
      "de/da (olumsuz cümlede: I don’t either → ben de yapmıyorum)",
      "either"
    ),
    "de/da"
  );
  // Saf Türkçe açıklamalar kesinlikle silinmez
  assert.equal(
    formatTurkishPrompt(
      "yataktan kalkmak, ayağa kalkmak, (birini) uyandırmak",
      "get up"
    ),
    "yataktan kalkmak, ayağa kalkmak, (birini) uyandırmak"
  );
  assert.equal(
    formatTurkishPrompt("atlatmak, üstesinden gelmek (ayrılıktan sonra)", "get over"),
    "atlatmak, üstesinden gelmek (ayrılıktan sonra)"
  );
  assert.equal(formatTurkishPrompt("hamburger", "hamburger"), "hamburger");

  // 9.528 gerçek kayıtta hiç boş metin dönmez
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  for (const item of fullBundle.items) {
    const prompt = formatTurkishPrompt(item.tr, item.w);
    assert.ok(prompt.length > 0, `Boş TR istemi oluştu: ${item.id}`);
  }
});

test("shuffle: deterministik karıştırma, skipKnown, WEAK, konum koruma ve geri al", () => {
  const bundle = makeSampleBundle();
  const progress: Record<string, ProgressRecord> = {
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: BASE_TIME },
    "A1-0002": { id: "A1-0002", status: "bilmiyorum", updatedAt: BASE_TIME },
    "A1-0003": { id: "A1-0003", status: "bilmiyorum", updatedAt: BASE_TIME },
    "PV-001": { id: "PV-001", status: "bilmiyorum", updatedAt: BASE_TIME },
  };

  // Aynı tohum aynı sırayı üretir, bilinenleri atlar, savedCursor'dan bağımsız 0'dan başlar
  const s1 = buildDeckSession(bundle, progress, "A1", 3, true, "shuffle", 42);
  const s2 = buildDeckSession(bundle, progress, "A1", 0, true, "shuffle", 42);
  assert.equal(s1.order, "shuffle");
  assert.equal(s1.startIndex, 0);
  assert.deepEqual(
    s1.queue.map((q) => q.item.id),
    s2.queue.map((q) => q.item.id)
  );
  assert.ok(!s1.queue.some((q) => q.item.id === "A1-0001"));
  assert.equal(s1.queue.length, 3);

  // Karışık sıra (en az 2 elemanlı listede) sıralı diziden farklı olur
  const seqA1 = buildDeckSession(bundle, {}, "A1", 0, false, "sequential");
  const shufA1 = buildDeckSession(bundle, {}, "A1", 0, false, "shuffle", 77);
  assert.equal(shufA1.queue.length, seqA1.queue.length);
  assert.notDeepEqual(
    shufA1.queue.map((q) => q.item.id),
    seqA1.queue.map((q) => q.item.id)
  );

  // WEAK destesi de karıştırılabilir
  const weakShuf = buildDeckSession(bundle, progress, "WEAK", 2, true, "shuffle", 99);
  assert.equal(weakShuf.order, "shuffle");
  assert.equal(weakShuf.startIndex, 0);
  assert.equal(weakShuf.queue.length, 3);
  assert.deepEqual(
    [...weakShuf.queue.map((q) => q.item.id)].sort(),
    ["A1-0002", "A1-0003", "PV-001"]
  );

  // Tek elemanlı veya boş destede sorunsuz çalışır
  const emptyShuf = buildDeckSession(bundle, {}, "A2", 0, true, "shuffle", 5);
  assert.equal(emptyShuf.queue.length, 0);
  assert.equal(emptyShuf.startIndex, 0);
  const singleShuf = buildDeckSession(bundle, {}, "B1", 0, true, "shuffle", 5);
  assert.equal(singleShuf.queue.length, 1);

  // nextShuffleSeed her çağrıda öncekinden farklı pozitif sayı döndürür
  const seedA = nextShuffleSeed(12345);
  assert.ok(seedA > 0);
  assert.notEqual(seedA, 12345);

  // Karışık modda işaretleme sıralı deckCursor'ı bozmaz ve Undo çalışır
  const initialState = {
    progress: {},
    deckCursor: { ...createDefaultDeckCursors(), A1: 2 },
    undoStack: [],
  };
  const afterShuffleMark = applyStatusMutation(
    initialState,
    "A1-0004",
    "biliyorum",
    { deckId: "A1" },
    BASE_TIME
  );
  assert.equal(afterShuffleMark.deckCursor.A1, 2);
  assert.equal(afterShuffleMark.progress["A1-0004"]?.status, "biliyorum");
  assert.equal(afterShuffleMark.undoStack[0]?.deckId, "A1");
  assert.equal(afterShuffleMark.undoStack[0]?.prevCursor, undefined);

  const { nextState: afterUndo, undone } = applyUndoMutation(afterShuffleMark);
  assert.equal(undone?.id, "A1-0004");
  assert.equal(afterUndo.progress["A1-0004"], undefined);
  assert.equal(afterUndo.deckCursor.A1, 2);
});

test("settings & sync: direction ve order ayarları korunur, eski v1 yedeklerle uyumludur", () => {
  assert.equal(DEFAULT_ENGLISH_SETTINGS.direction, "en-tr");
  assert.equal(DEFAULT_ENGLISH_SETTINGS.order, "sequential");

  const normalizedOld = normalizeSettings({ accent: "en-GB" });
  assert.equal(normalizedOld.direction, "en-tr");
  assert.equal(normalizedOld.order, "sequential");

  const normalizedCustom = normalizeSettings({
    direction: "tr-en",
    order: "shuffle",
  });
  assert.equal(normalizedCustom.direction, "tr-en");
  assert.equal(normalizedCustom.order, "shuffle");

  const exported = exportProgressJson(
    {},
    normalizedCustom,
    createDefaultDeckCursors()
  );
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.direction, "tr-en");
  assert.equal(parsed.settings?.order, "shuffle");
});

test("listening: EN→TR (İngilizce kelime → Türkçe anlam → İngilizce cümle), TR→EN, revealImmediate ve Türkçe temizleme", () => {
  const pvItem = {
    w: "get up",
    tr: "kalkmak; uyanmak (yataktan) / ayağa kalkmak, doğrulmak",
    ex: "I hit snooze three times before I finally got up.",
  };
  const plainItem = { w: "above", tr: "yukarıda, üstünde" };

  assert.equal(
    formatTurkishMeaningForSpeech(pvItem.tr),
    "kalkmak, uyanmak, ayağa kalkmak"
  );
  assert.equal(formatTurkishMeaningForSpeech("geçit (bilişim); giriş kapısı"), "geçit, giriş kapısı");
  assert.equal(formatTurkishMeaningForSpeech(""), "");

  // EN → TR (İngilizce kelime → bekle → aç → Türkçe anlam → İngilizce örnek cümle)
  const enTrWithEx = buildListeningPlan(pvItem, {
    direction: "en-tr",
    revealImmediate: false,
    pauseSec: 2,
    speakTurkish: true,
    speakExample: true,
  });
  assert.deepEqual(enTrWithEx, [
    { type: "speak", text: "get up", phase: "word", lang: "en" },
    { type: "wait", ms: 2000, phase: "think" },
    { type: "reveal" },
    { type: "wait", ms: 260, phase: "gap" },
    {
      type: "speak",
      text: "kalkmak, uyanmak, ayağa kalkmak",
      phase: "meaning",
      lang: "tr",
    },
    { type: "wait", ms: 450, phase: "gap" },
    {
      type: "speak",
      text: "I hit snooze three times before I finally got up.",
      phase: "example",
      lang: "en",
    },
    { type: "wait", ms: 1500, phase: "reveal" },
  ]);

  // EN → TR (örnek cümlesiz, Türkçe anlam okunur)
  const enTrPlain = buildListeningPlan(plainItem, {
    direction: "en-tr",
    revealImmediate: false,
    pauseSec: 3,
    speakTurkish: true,
    speakExample: true,
  });
  assert.deepEqual(enTrPlain, [
    { type: "speak", text: "above", phase: "word", lang: "en" },
    { type: "wait", ms: 3000, phase: "think" },
    { type: "reveal" },
    { type: "wait", ms: 260, phase: "gap" },
    { type: "speak", text: "yukarıda, üstünde", phase: "meaning", lang: "tr" },
    { type: "wait", ms: 1800, phase: "reveal" },
  ]);

  const enTrNoExSpeak = buildListeningPlan(pvItem, {
    direction: "en-tr",
    revealImmediate: false,
    pauseSec: 4,
    speakTurkish: false,
    speakExample: false,
  });
  assert.ok(!enTrNoExSpeak.some((s) => s.type === "speak" && s.phase === "example"));
  assert.ok(!enTrNoExSpeak.some((s) => s.type === "speak" && s.phase === "meaning"));
  assert.deepEqual(enTrNoExSpeak[1], { type: "wait", ms: 4000, phase: "think" });

  // TR → EN: önce Türkçe anlam okunur, sonra bekleme (İngilizce spoiler yok), sonra reveal ve İngilizce
  const trEnPlan = buildListeningPlan(pvItem, {
    direction: "tr-en",
    revealImmediate: false,
    pauseSec: 2,
    speakTurkish: true,
    speakExample: true,
  });
  assert.deepEqual(trEnPlan[0], {
    type: "speak",
    text: "kalkmak, uyanmak, ayağa kalkmak",
    phase: "meaning",
    lang: "tr",
  });
  assert.deepEqual(trEnPlan[1], { type: "wait", ms: 2000, phase: "think" });
  assert.deepEqual(trEnPlan[2], { type: "reveal" });
  assert.deepEqual(trEnPlan[3], {
    type: "speak",
    text: "get up",
    phase: "word",
    lang: "en",
  });
  assert.deepEqual(trEnPlan[5], {
    type: "speak",
    text: "I hit snooze three times before I finally got up.",
    phase: "example",
    lang: "en",
  });

  // revealImmediate: reveal adımı yok; kelime → Türkçe anlam → örnek okunur, sonra beklenir
  const immediatePlan = buildListeningPlan(pvItem, {
    direction: "en-tr",
    revealImmediate: true,
    pauseSec: 3,
    speakTurkish: true,
    speakExample: true,
  });
  assert.ok(!immediatePlan.some((s) => s.type === "reveal"));
  assert.deepEqual(immediatePlan[0], {
    type: "speak",
    text: "get up",
    phase: "word",
    lang: "en",
  });
  assert.deepEqual(immediatePlan[2], {
    type: "speak",
    text: "kalkmak, uyanmak, ayağa kalkmak",
    phase: "meaning",
    lang: "tr",
  });
  assert.deepEqual(immediatePlan[immediatePlan.length - 1], {
    type: "wait",
    ms: 3000,
    phase: "reveal",
  });

  // Tahmini okuma süresi ve güvenlik zaman aşımı sınırları
  const shortEst = estimateSpeechDurationMs("get up", 1);
  const longSlowEst = estimateSpeechDurationMs(
    "I hit snooze three times before I finally got up in the morning.",
    0.75
  );
  assert.ok(shortEst >= 900 && shortEst <= 3600);
  assert.ok(longSlowEst > shortEst && longSlowEst <= 3600);

  const safety = getSpeechSafetyTimeoutMs("get up", 1);
  assert.ok(safety >= 4500 && safety <= 14000);

  // Varsayılan ayarlar: dinleme modu kapalı, Türkçe anlam okuma açık
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningMode, false);
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningPauseSec, 2);
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningSpeakTurkish, true);
  assert.equal(DEFAULT_ENGLISH_SETTINGS.listeningSpeakExample, true);
  assert.equal(
    DEFAULT_ENGLISH_SETTINGS.ttsTurkishVoice,
    DEFAULT_LOCAL_NEURAL_TR_VOICE
  );

  // Eski ayarlardan normalize
  const fromLegacy = normalizeSettings({ accent: "en-US" });
  assert.equal(fromLegacy.listeningMode, false);
  assert.equal(fromLegacy.listeningPauseSec, 2);
  assert.equal(fromLegacy.listeningSpeakTurkish, true);
  assert.equal(fromLegacy.listeningSpeakExample, true);
  assert.equal(fromLegacy.ttsTurkishVoice, DEFAULT_LOCAL_NEURAL_TR_VOICE);

  const customListening = normalizeSettings({
    listeningMode: true,
    listeningPauseSec: 4,
    listeningSpeakExample: false,
  });
  assert.equal(customListening.listeningMode, true);
  assert.equal(customListening.listeningPauseSec, 4);
  assert.equal(customListening.listeningSpeakExample, false);

  const exported = exportProgressJson({}, customListening, createDefaultDeckCursors());
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.listeningMode, true);
  assert.equal(parsed.settings?.listeningPauseSec, 4);
  assert.equal(parsed.settings?.listeningSpeakExample, false);
});

test("highlight (extended): düzensiz çoğul, sıfat derecesi, kısaltma ve çok kelimeli çoğullar", () => {
  assert.equal(splitHighlightedExample("Two women and three men joined the tour.", "woman")?.match, "women");
  assert.equal(splitHighlightedExample("Brush your teeth twice every day.", "tooth")?.match, "teeth");
  assert.equal(splitHighlightedExample("The children are playing outside.", "child")?.match, "children");
  assert.equal(splitHighlightedExample("Today is much better than yesterday.", "good")?.match, "better");
  assert.equal(splitHighlightedExample("This box is bigger than that one.", "big")?.match, "bigger");
  assert.equal(splitHighlightedExample("She's my best friend from school.", "'s")?.match, "'s");
  assert.equal(splitHighlightedExample("I'm ready to leave now.", "'m")?.match, "'m");
  assert.equal(splitHighlightedExample("We're heading to the ferry pier.", "'re")?.match, "'re");
  assert.equal(splitHighlightedExample("Don't worry, I won't be late!", "will")?.match, "won't");
  assert.equal(splitHighlightedExample("I don't drink coffee at night.", "do")?.match, "don't");
  assert.equal(splitHighlightedExample("She doesn't live near the station.", "do")?.match, "doesn't");
  assert.equal(splitHighlightedExample("We didn't see him yesterday.", "do")?.match, "didn't");
  assert.equal(splitHighlightedExample("He isn't at home right now.", "be")?.match, "isn't");
  assert.equal(splitHighlightedExample("They weren't ready for the trip.", "be")?.match, "weren't");
  assert.equal(splitHighlightedExample("I haven't finished my homework yet.", "have")?.match, "haven't");
  assert.equal(splitHighlightedExample("Everyone sang 'Happy Birthday' together.", "sing")?.match, "sang");
  assert.equal(splitHighlightedExample("Does this cafe take credit cards?", "credit card")?.match, "credit cards");
  assert.equal(splitHighlightedExample("We built three sturdy bookshelves.", "bookshelf")?.match, "bookshelves");
  assert.equal(splitHighlightedExample("Protect yourself from thieves.", "thief")?.match, "thieves");
  assert.equal(splitHighlightedExample("The travelers sought shelter under a tree.", "seek")?.match, "sought");
  assert.equal(
    splitHighlightedExample("At what age did you get your driving licence?", "driver's license/driving licence")?.match,
    "driving licence"
  );
  assert.equal(
    splitHighlightedExample("I go swimming at our neighborhood sports center.", "sports center/sports centre")?.match,
    "sports center"
  );
  assert.equal(
    splitHighlightedExample("I have a penfriend in Japan.", "penfriend/pen friend")?.match,
    "penfriend"
  );
  assert.equal(
    splitHighlightedExample("Did your sister join a hip-hop dance class?", "hip hop/hip-hop/hiphop")?.match,
    "hip-hop"
  );
});

test("A1 multi-examples: 1.162 A1 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const a1Items = fullBundle.items.filter((it) => it.t === "A1");
  assert.equal(a1Items.length, 1195);

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of a1Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm A1 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(warnCount >= 450, `Yeterli dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 300, `Yeterli farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);
  assert.ok(LEXICON_DATA_REV.trim().length > 0, "LEXICON_DATA_REV cache-bust sürümü tanımlı olmalı");

  // Temel çok anlamlı ve gramer kelimeleri zengin cümle kapsamına sahip olmalı
  for (const richId of ["A1-0001", "A1-0010", "A1-0408", "A1-0512", "A1-0980"]) {
    const rich = a1Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      (rich.exs?.length ?? 0) >= 4,
      `${richId} (${rich.w}) en az 5 toplam cümle (1 ana + 4 ek) içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // Ek cümleler (exs) arama dizinine dahil olmalı
  const senseSearch = filterLexicon(fullBundle, {}, {
    deck: "A1",
    status: "ALL",
    query: "tabelada",
  });
  assert.ok(senseSearch.some((i) => i.w === "say"), "exs içindeki Türkçe cümle aramada bulunmalı");
});

test("A2 multi-examples: 1.229 A2 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const a2Items = fullBundle.items.filter((it) => it.t === "A2");
  assert.equal(a2Items.length, 1374);

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of a2Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan A2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm A2 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(warnCount >= 360, `Yeterli A2 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 480, `Yeterli A2 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // 'lie' düzenli geçmiş zamanı ('lied') da doğru vurgulanmalı
  assert.equal(splitHighlightedExample("He lied about his age.", "lie")?.match, "lied");

  // Çok anlamlı ve temel A2 gramer kelimeleri zengin cümle kapsamına sahip olmalı
  for (const richId of [
    "A2-0008",
    "A2-0377",
    "A2-0609",
    "A2-0624",
    "A2-0628",
    "A2-0745",
    "A2-0750",
    "A2-0755",
    "A2-0757",
    "A2-0861",
    "A2-0991",
    "A2-1214",
    "A2-1227",
  ]) {
    const rich = a2Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      (rich.exs?.length ?? 0) >= 4,
      `${richId} (${rich.w}) en az 5 toplam cümle (1 ana + 4 ek) içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // A2 ek cümleleri (exs) arama dizinine dahil olmalı
  const a2SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "A2",
    status: "ALL",
    query: "iskambil destesi",
  });
  assert.ok(a2SenseSearch.some((i) => i.w === "pack"), "A2 exs içindeki Türkçe anlam aramada bulunmalı");
});

test("B1 multi-examples: 2.158 B1 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const b1Items = fullBundle.items.filter((it) => it.t === "B1");
  assert.equal(b1Items.length, 2186);

  // B1 ile eklenen highlight yetenekleri (düzensizler, Latince/Yunanca çoğullar, tireli çoğullar, slash kısaltmaları, used to)
  assert.equal(splitHighlightedExample("A golden opportunity arose yesterday.", "arise")?.match, "arose");
  assert.equal(splitHighlightedExample("Meteorologists study extreme weather phenomena.", "phenomenon")?.match, "phenomena");
  assert.equal(splitHighlightedExample("The university updates its engineering curricula regularly.", "curriculum")?.match, "curricula");
  assert.equal(splitHighlightedExample("Social media transformed newsrooms overnight.", "medium")?.match, "media");
  assert.equal(splitHighlightedExample("Two independent lab analyses confirmed the reading.", "analysis")?.match, "analyses");
  assert.equal(splitHighlightedExample("She underwent minor shoulder surgery.", "undergo")?.match, "underwent");
  assert.equal(splitHighlightedExample("Did you use to live near the station?", "used to")?.match, "use to");
  assert.equal(splitHighlightedExample("She preferred a face-to-face interview.", "face to face")?.match, "face-to-face");
  assert.equal(splitHighlightedExample("Local film-makers gathered at the workshop.", "film-maker")?.match, "film-makers");
  assert.equal(
    splitHighlightedExample("A single modal can soften a command.", "modal verb/modal")?.match,
    "modal"
  );
  assert.equal(
    splitHighlightedExample("Drop off your bag at the check-in desk.", "check-in counter/check-in desk/check-in")?.match,
    "check-in desk"
  );

  // A1 + A2 ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "B1" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of b1Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan B1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan B1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm B1 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 6800, `Derinleştirilmiş B1 toplam cümle sayısı >= 6800 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 630, `Yeterli B1 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 1180, `Yeterli B1 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Çok anlamlı ve temel B1 gramer kelimeleri zengin (6–8 cümlelik) kapsama sahip olmalı
  const chargeItem = b1Items.find((i) => i.id === "B1-0313");
  assert.ok(chargeItem && 1 + (chargeItem.exs?.length ?? 0) >= 8, "B1-0313 (charge) en az 8 toplam cümle içermeli");

  for (const richId of ["B1-0184", "B1-0529", "B1-0623", "B1-1569", "B1-1638", "B1-2039", "B1-2088", "B1-2103", "B1-2124"]) {
    const rich = b1Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // B1 ek cümleleri (exs) arama dizinine dahil olmalı
  const b1SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "B1",
    status: "ALL",
    query: "podyumu",
  });
  assert.ok(b1SenseSearch.some((i) => i.w === "runway"), "B1 exs içindeki Türkçe anlam aramada bulunmalı");
});

test("B2 multi-examples: 2.362 B2 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const b2Items = fullBundle.items.filter((it) => it.t === "B2");
  assert.equal(b2Items.length, 2394);

  // B2 ile eklenen highlight yetenekleri (düzensiz çekimler, -in-law çoğulları, aksanlı isimler, -eing koruyan fiiller)
  assert.equal(splitHighlightedExample("Members are tiptoeing around the shortage.", "tiptoe")?.match, "tiptoeing");
  assert.equal(splitHighlightedExample("The publisher quietly withdrew the edition.", "withdraw")?.match, "withdrew");
  assert.equal(splitHighlightedExample("Reintroducing gray wolves restored riverbanks.", "wolf")?.match, "wolves");
  assert.equal(splitHighlightedExample("My brothers-in-law helped us move.", "brother-in-law")?.match, "brothers-in-law");
  assert.equal(splitHighlightedExample("Neighborhood cybercafés stayed open late.", "cybercafé")?.match, "cybercafés");
  assert.equal(splitHighlightedExample("Village weavers wove crimson wool.", "weave")?.match, "wove");

  // Diğer destelerin ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "B2" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();

  for (const item of b2Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan B2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan B2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.ok(!/\?/.test(item.ex), `${item.id} ana örnek cümle soru olmamalı: ${item.ex}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    let itemHasSense = false;
    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      if (extra.k !== "q" && extra.k !== "dial") {
        assert.ok(!/\?/.test(extra.en), `${item.id} (${extra.k}) soru işareti içermemeli: ${extra.en}`);
      }
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        itemHasSense = true;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    if (item.p && item.p.includes("/")) {
      assert.ok(itemHasSense, `Çok türlü B2 kaydı (${item.id} ${item.w} — ${item.p}) en az 1 sense cümlesi içermeli`);
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm B2 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 7600, `Derinleştirilmiş B2 toplam cümle sayısı >= 7600 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 635, `Yeterli B2 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 1090, `Yeterli B2 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Çok anlamlı ve temel B2 kelimeleri zengin (6–8 cümlelik) kapsama sahip olmalı
  for (const ultraRichId of ["B2-0284", "B2-1570"]) {
    const rich = b2Items.find((i) => i.id === ultraRichId);
    assert.ok(rich && 1 + (rich.exs?.length ?? 0) >= 8, `${ultraRichId} en az 8 toplam cümle içermeli`);
  }
  for (const richId of [
    "B2-0318",
    "B2-0463",
    "B2-0500",
    "B2-0923",
    "B2-1369",
    "B2-1948",
    "B2-1978",
    "B2-2034",
    "B2-2050",
    "B2-2093",
    "B2-2208",
  ]) {
    const rich = b2Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // B2 ek cümleleri (exs) arama dizinine dahil olmalı
  const b2SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "B2",
    status: "ALL",
    query: "asansör sunumlarını",
  });
  assert.ok(b2SenseSearch.some((i) => i.w === "pitch"), "B2 exs içindeki Türkçe anlam aramada bulunmalı");
});

test("C1 multi-examples: 903 C1 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const c1Items = fullBundle.items.filter((it) => it.t === "C1");
  assert.equal(c1Items.length, 927);

  // C1 ile eklenen highlight yetenekleri (oversee düzensiz çekimleri, -eeing koruma, qu- CVC çiftleme)
  assert.equal(
    splitHighlightedExample("She is currently overseeing the digitization of glass slides.", "oversee")?.match,
    "overseeing"
  );
  assert.equal(
    splitHighlightedExample("The director oversaw three regional clinics.", "oversee")?.match,
    "oversaw"
  );
  assert.equal(
    splitHighlightedExample("The pianist quipped that stubbornness helps.", "quip")?.match,
    "quipped"
  );
  assert.equal(
    splitHighlightedExample("Both committees are agreeing on the new timeline.", "agree")?.match,
    "agreeing"
  );
  assert.equal(
    splitHighlightedExample("A noisy flock of wild geese glided down onto the misty reed beds.", "goose")?.match,
    "geese"
  );
  assert.equal(
    splitHighlightedExample("Licensed midwives have played a growing role in maternity care.", "midwife")?.match,
    "midwives"
  );

  // Diğer destelerin ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "C1" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();
  const seenAllC1 = new Set<string>();
  const terminalPunct = /[.!?""”']$/;

  for (const item of c1Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan C1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan C1 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!seenAllC1.has(exKey), `C1 içinde genel tekrar eden cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);
    seenAllC1.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.ok(!/\?/.test(item.ex), `${item.id} ana örnek cümle soru olmamalı: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ex.trim()), `${item.id} ex bitiş noktalaması eksik: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ext.trim()), `${item.id} ext bitiş noktalaması eksik: ${item.ext}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    let itemHasSense = false;
    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      const extraKey = extra.en.trim().toLowerCase();
      assert.ok(!seenAllC1.has(extraKey), `C1 içinde tekrar eden ek cümle: ${item.id} -> ${extra.en}`);
      seenAllC1.add(extraKey);

      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.en.trim()), `${item.id} ek en bitiş noktalaması eksik: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.tr.trim()), `${item.id} ek tr bitiş noktalaması eksik: ${extra.tr}`);
      if (extra.k !== "q" && extra.k !== "dial") {
        assert.ok(!/\?/.test(extra.en), `${item.id} (${extra.k}) soru işareti içermemeli: ${extra.en}`);
      }
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} warn etiketi eksik`);
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        itemHasSense = true;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    if (item.p && item.p.includes("/")) {
      assert.ok(itemHasSense, `Çok türlü C1 kaydı (${item.id} ${item.w} — ${item.p}) en az 1 sense cümlesi içermeli`);
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm C1 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 2990, `C1 toplam cümle sayısı >= 2990 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 290, `Yeterli C1 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 405, `Yeterli C1 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Kritik C1 gramer/tuzak kelimeleri dikkat (warn) kartı içermeli
  for (const warnId of ["C1-0003", "C1-0142", "C1-0183", "C1-0527", "C1-0634", "C1-0725", "C1-0813"]) {
    const it = c1Items.find((i) => i.id === warnId);
    assert.ok(it, `${warnId} bulunamadı`);
    assert.ok(
      it.exs?.some((e) => e.k === "warn" && e.n && e.n.trim().length > 0),
      `${warnId} (${it.w}) gramer/kullanım dikkat kartı içermeli`
    );
  }

  // C1-0634 quirky kartında yapay "quirkies" kullanımı olmamalı
  const quirkyItem = c1Items.find((i) => i.id === "C1-0634");
  assert.ok(quirkyItem, "C1-0634 bulunamadı");
  const quirkyAllEn = [quirkyItem.ex ?? "", ...(quirkyItem.exs?.map((e) => e.en) ?? [])].join(" ").toLowerCase();
  assert.ok(!quirkyAllEn.includes("quirkies"), "C1-0634 doğal olmayan 'quirkies' biçimini içermemeli");

  // En zengin çok anlamlı C1 kelimeleri 8 toplam cümle içermeli
  for (const ultraRichId of ["C1-0126", "C1-0373", "C1-0739"]) {
    const rich = c1Items.find((i) => i.id === ultraRichId);
    assert.ok(rich, `${ultraRichId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 8,
      `${ultraRichId} (${rich.w}) en az 8 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // Çok anlamlı zengin C1 kelimeleri en az 6 toplam cümle içermeli
  for (const richId of [
    "C1-0058",
    "C1-0080",
    "C1-0104",
    "C1-0145",
    "C1-0316",
    "C1-0332",
    "C1-0362",
    "C1-0464",
    "C1-0485",
    "C1-0579",
    "C1-0587",
    "C1-0616",
    "C1-0669",
    "C1-0775",
  ]) {
    const rich = c1Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // C1 ek cümleleri (exs) arama dizinine dahil olmalı
  const c1SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "C1",
    status: "ALL",
    query: "soğukkanlılığı",
  });
  assert.ok(c1SenseSearch.some((i) => i.w === "accustomed"), "C1 exs içindeki Türkçe anlam aramada bulunmalı");

  const c1IdiomSearch = filterLexicon(fullBundle, {}, {
    deck: "C1",
    status: "ALL",
    query: "saman çöpüne",
  });
  assert.ok(c1IdiomSearch.some((i) => i.w === "clutch"), "C1 zenginleştirilmiş deyim aramada bulunmalı");
});

test("C2 multi-examples: 871 C2 kaydının tamamı kaliteli cümleler, sorular, vurgular ve arama içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const c2Items = fullBundle.items.filter((it) => it.t === "C2");
  assert.equal(c2Items.length, 889);

  // C2 ile eklenen highlight yetenekleri (frolicked, interwoven, overlaid, portent, sheaves, singeing, syntheses, vortices)
  assert.equal(
    splitHighlightedExample("Young river otters frolicked joyfully along the mossy waterfall pool.", "frolic")?.match,
    "frolicked"
  );
  assert.equal(
    splitHighlightedExample("Culinary traditions across the eastern Mediterranean have been deeply interwoven.", "interweave")?.match,
    "interwoven"
  );
  assert.equal(
    splitHighlightedExample("The meteorologist overlaid live radar precipitation onto the satellite map.", "overlay")?.match,
    "overlaid"
  );
  assert.equal(
    splitHighlightedExample("Ancient chroniclers viewed a sudden solar eclipse as a grim portent of war.", "porten")?.match,
    "portent"
  );
  assert.equal(
    splitHighlightedExample("Before combine harvesters, farmhands tied cut wheat into golden sheaves.", "sheaf")?.match,
    "sheaves"
  );
  assert.equal(
    splitHighlightedExample("Keep the parchment well clear of the candle flame to avoid singeing the edges.", "singe")?.match,
    "singeing"
  );
  assert.equal(
    splitHighlightedExample("Can two rival historical syntheses both be valid?", "synthesis")?.match,
    "syntheses"
  );
  assert.equal(
    splitHighlightedExample("Aircraft wingtips generate swirling air vortices.", "vortex")?.match,
    "vortices"
  );
  assert.equal(
    splitHighlightedExample("The actor ad-libbed his most memorable line after forgetting the original script.", "ad lib")?.match,
    "ad-libbed"
  );
  assert.equal(
    splitHighlightedExample("Small temperature shifts can upset delicate chemical equilibria inside living cells.", "equilibrium")?.match,
    "equilibria"
  );
  assert.equal(
    splitHighlightedExample("An indiscreet remark at the reception leaked the merger before markets closed.", "indiscrete")?.match,
    "indiscreet"
  );
  assert.equal(
    splitHighlightedExample("Volunteer nurses ministered to the stranded hikers throughout the stormy night.", "minster")?.match,
    "ministered"
  );

  // Diğer destelerin ana örnek cümleleriyle çapraz kopya olmamalı
  const otherEx = new Set<string>();
  for (const it of fullBundle.items) {
    if (it.t !== "C2" && it.ex) {
      otherEx.add(it.ex.trim().toLowerCase());
    }
  }

  let totalSentences = 0;
  let highlighted = 0;
  let warnCount = 0;
  let senseCount = 0;
  const seenEx = new Set<string>();
  const seenAllC2 = new Set<string>();
  const terminalPunct = /[.!?""”']$/;

  for (const item of c2Items) {
    assert.ok(item.ex && item.ex.trim().length > 0, `${item.id} ex eksik`);
    assert.ok(item.ext && item.ext.trim().length > 0, `${item.id} ext eksik`);
    const exKey = item.ex.trim().toLowerCase();
    assert.ok(!seenEx.has(exKey), `Tekrarlayan C2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!otherEx.has(exKey), `Diğer desteyle çakışan C2 ana örnek cümle: ${item.id} -> ${item.ex}`);
    assert.ok(!seenAllC2.has(exKey), `C2 içinde genel tekrar eden cümle: ${item.id} -> ${item.ex}`);
    seenEx.add(exKey);
    seenAllC2.add(exKey);

    assert.ok(!/[()]/.test(item.ex), `${item.id} ex parantez meta-metni içermemeli: ${item.ex}`);
    assert.ok(!/\?/.test(item.ex), `${item.id} ana örnek cümle soru olmamalı: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ex.trim()), `${item.id} ex bitiş noktalaması eksik: ${item.ex}`);
    assert.ok(terminalPunct.test(item.ext.trim()), `${item.id} ext bitiş noktalaması eksik: ${item.ext}`);
    assert.equal(
      item.ex.trim().endsWith("?"),
      item.ext.trim().endsWith("?"),
      `${item.id} ana cümle EN/TR soru işareti uyuşmazlığı`
    );
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(Array.isArray(item.exs) && item.exs.length >= 2, `${item.id} en az 2 ek cümle içermeli`);
    assert.ok(
      item.exs.some((e) => e.k === "q" && e.en.includes("?") && e.tr.includes("?")),
      `${item.id} geçerli soru cümlesi içermeli`
    );

    let itemHasSense = false;
    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      const extraKey = extra.en.trim().toLowerCase();
      assert.ok(!seenAllC2.has(extraKey), `C2 içinde tekrar eden ek cümle: ${item.id} -> ${extra.en}`);
      seenAllC2.add(extraKey);

      assert.ok(!/[()]/.test(extra.en), `${item.id} ek cümle parantez meta-metni içermemeli: ${extra.en}`);
      assert.ok(!/\?\s*—/.test(extra.en), `${item.id} iki konuşmacılı Q&A diyaloğu içermemeli: ${extra.en}`);
      assert.ok(!/\?.*\?/.test(extra.en), `${item.id} çift soru içermemeli: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.en.trim()), `${item.id} ek en bitiş noktalaması eksik: ${extra.en}`);
      assert.ok(terminalPunct.test(extra.tr.trim()), `${item.id} ek tr bitiş noktalaması eksik: ${extra.tr}`);
      if (extra.k !== "q" && extra.k !== "dial") {
        assert.ok(!/\?/.test(extra.en), `${item.id} (${extra.k}) soru işareti içermemeli: ${extra.en}`);
      }
      assert.equal(
        extra.en.trim().endsWith("?"),
        extra.tr.trim().endsWith("?"),
        `${item.id} EN/TR soru işareti uyuşmazlığı: ${extra.en} | ${extra.tr}`
      );
      if (extra.k === "warn") {
        warnCount += 1;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} warn etiketi eksik`);
        assert.ok(extra.n && extra.n.trim().length > 0, `${item.id} warn notu eksik`);
      }
      if (extra.k === "sense") {
        senseCount += 1;
        itemHasSense = true;
        assert.ok(extra.l && extra.l.trim().length > 0, `${item.id} sense etiketi eksik`);
      }
      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    if (item.p && item.p.includes("/")) {
      assert.ok(itemHasSense, `Çok türlü C2 kaydı (${item.id} ${item.w} — ${item.p}) en az 1 sense cümlesi içermeli`);
    }
  }

  assert.equal(highlighted, totalSentences, `Tüm C2 cümlelerinde hedef kelime vurgulanmalı (${highlighted}/${totalSentences})`);
  assert.ok(totalSentences >= 2845, `C2 toplam cümle sayısı >= 2845 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(warnCount >= 300, `Yeterli C2 dikkat cümlesi bekleniyordu, gelen: ${warnCount}`);
  assert.ok(senseCount >= 390, `Yeterli C2 farklı anlam cümlesi bekleniyordu, gelen: ${senseCount}`);

  // Kritik C2 gramer, telaffuz, eşdizim ve yazım tuzakları dikkat (warn) kartı içermeli
  for (const warnId of [
    "C2-0101",
    "C2-0170",
    "C2-0209",
    "C2-0225",
    "C2-0407",
    "C2-0524",
    "C2-0548",
    "C2-0566",
    "C2-0599",
    "C2-0634",
    "C2-0701",
    "C2-0725",
    "C2-0751",
    "C2-0764",
    "C2-0841",
    "C2-0851",
    "C2-0856",
  ]) {
    const it = c2Items.find((i) => i.id === warnId);
    assert.ok(it, `${warnId} bulunamadı`);
    assert.ok(
      it.exs?.some((e) => e.k === "warn" && e.n && e.n.trim().length > 0),
      `${warnId} (${it.w}) gramer/kullanım dikkat kartı içermeli`
    );
  }

  // En zengin çok anlamlı C2 vitrin kelimeleri 8+ cümle içermeli
  for (const showcaseId of ["C2-0245", "C2-0251", "C2-0367", "C2-0509", "C2-0581", "C2-0656", "C2-0749", "C2-0809"]) {
    const rich = c2Items.find((i) => i.id === showcaseId);
    assert.ok(rich, `${showcaseId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 8,
      `${showcaseId} (${rich.w}) en az 8 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // Zenginleştirilmiş çok anlamlı C2 kelimeleri 6+ cümle içermeli
  for (const richId of [
    "C2-0013",
    "C2-0038",
    "C2-0095",
    "C2-0096",
    "C2-0102",
    "C2-0109",
    "C2-0136",
    "C2-0171",
    "C2-0195",
    "C2-0199",
    "C2-0225",
    "C2-0249",
    "C2-0359",
    "C2-0372",
    "C2-0413",
    "C2-0500",
    "C2-0577",
    "C2-0620",
    "C2-0628",
    "C2-0636",
    "C2-0651",
    "C2-0661",
    "C2-0668",
    "C2-0673",
    "C2-0834",
    "C2-0861",
  ]) {
    const rich = c2Items.find((i) => i.id === richId);
    assert.ok(rich, `${richId} bulunamadı`);
    assert.ok(
      1 + (rich.exs?.length ?? 0) >= 6,
      `${richId} (${rich.w}) en az 6 toplam cümle içermeli, mevcut: ${1 + (rich.exs?.length ?? 0)}`
    );
  }

  // C2 ek cümleleri (exs) arama dizinine dahil olmalı
  const c2SenseSearch = filterLexicon(fullBundle, {}, {
    deck: "C2",
    status: "ALL",
    query: "tatlı su levreği",
  });
  assert.ok(c2SenseSearch.some((i) => i.w === "perch"), "C2 exs içindeki Türkçe anlam aramada bulunmalı");

  const c2IdiomSearch = filterLexicon(fullBundle, {}, {
    deck: "C2",
    status: "ALL",
    query: "tekinsiz vadi",
  });
  assert.ok(c2IdiomSearch.some((i) => i.w === "uncanny"), "C2 zenginleştirilmiş not/cümle aramada bulunmalı");

  const c2UpgradeSearch = filterLexicon(fullBundle, {}, {
    deck: "C2",
    status: "ALL",
    query: "yankı odası",
  });
  assert.ok(c2UpgradeSearch.some((i) => i.w === "echo"), "C2 ikinci tur zenginleştirilmiş deyim aramada bulunmalı");
});

test("phrase-drill & upgraded highlight: diyalog ayrıştırma, DNA etiketi, boşluk doldurma alıştırması ve kalıp vurguları", () => {
  assert.equal(isPhraseTrack("PV"), true);
  assert.equal(isPhraseTrack("GK"), true);
  assert.equal(isPhraseTrack("ED"), true);
  assert.equal(isPhraseTrack("B2"), false);

  assert.equal(getShortSectionLabel("1. GET Ailesi (En Kritik 15)"), "GET Ailesi");
  assert.equal(
    getShortSectionLabel("Sabit Edat Tuzakları (Fiil / Sıfat + Edat)"),
    "Sabit Edat Tuzakları"
  );

  // Mini diyalog ayrıştırma
  const turns = parseDialogueTurns(
    "A: Are you coming tonight? / B: Count me in!",
    "A: Bu akşam geliyor musun? / B: Beni de yaz!"
  );
  assert.ok(turns);
  assert.equal(turns.length, 2);
  assert.equal(turns[0].speaker, "A");
  assert.equal(turns[0].en, "Are you coming tonight?");
  assert.equal(turns[1].speaker, "B");
  assert.equal(turns[1].tr, "Beni de yaz!");
  assert.equal(parseDialogueTurns("Plain sentence without turns", "Düz cümle"), null);

  // Genişletilmiş phrase vurgulama (ayrılabilir 6 sözcük, 'it' yuvası, kısaltmalı be used to, virgüllü sıfat, vs çiftleri)
  assert.equal(
    splitHighlightedExample("Don't take your bad mood out on the waiter.", "take it out on")?.match,
    "take your bad mood out on"
  );
  assert.equal(
    splitHighlightedExample("You'd better leave before the storm hits.", "had better")?.match,
    "'d better"
  );
  assert.equal(
    splitHighlightedExample("I'm not used to eating dinner at ten o'clock.", "be used to + -ing")?.match,
    "'m not used to"
  );
  assert.equal(
    splitHighlightedExample("The bride's sister made a brief, hilarious speech.", "make a speech")?.match,
    "made a brief, hilarious speech"
  );
  assert.equal(
    splitHighlightedExample("Although it rained, we hiked anyway.", "although vs despite")?.match,
    "Although"
  );
  assert.equal(
    splitHighlightedExample("Did that explain it clearly enough?", "That explains it")?.match,
    "that explain it"
  );

  // Gerçek sözlük üzerinde DNA + Cloze Quiz deterministik doğrulaması
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const pvItems = fullBundle.items.filter((i) => i.t === "PV");
  const gkItems = fullBundle.items.filter((i) => i.t === "GK");
  const edItems = fullBundle.items.filter((i) => i.t === "ED");

  const pvSample = pvItems.find((i) => i.id === "PV-001");
  const gkSample = gkItems.find((i) => i.id === "GK-001");
  const edSample = edItems.find((i) => i.id === "ED-001");
  assert.ok(pvSample && gkSample && edSample);

  const pvDna = getPhraseDna(pvSample, pvItems);
  assert.ok(pvDna);
  assert.equal(pvDna.track, "PV");
  assert.ok(pvDna.metaParts.length >= 2);
  assert.ok(pvDna.siblings.length >= 1);

  const gkDna = getPhraseDna(gkSample, gkItems);
  assert.ok(gkDna && gkDna.metaParts.length >= 2);

  const edDna = getPhraseDna(edSample, edItems);
  assert.ok(edDna && edDna.metaParts.length >= 1 && edDna.siblings.length >= 1);

  const deckPairs: Array<[typeof pvSample, typeof pvItems]> = [
    [pvSample, pvItems],
    [gkSample, gkItems],
    [edSample, edItems],
  ];

  for (const [sample, deck] of deckPairs) {
    const drills1 = buildClozeDrills(sample, deck);
    const drills2 = buildClozeDrills(sample, deck);
    assert.ok(drills1.length >= 2, `${sample.id} en az 2 alıştırma cümlesi üretmeli`);
    assert.deepEqual(drills1, drills2, `${sample.id} alıştırma üretimi deterministik olmalı`);
    for (const d of drills1) {
      assert.equal(d.options.length, 4, `${sample.id} 4 seçenek üretmeli`);
      const correctCount = d.options.filter((o) => o === d.answer).length;
      assert.equal(correctCount, 1, `${sample.id} tam 1 doğru seçenek içermeli`);
      assert.ok(d.answer.trim().length > 0, `${sample.id} boş cevap üretmemeli`);
    }
  }
});

test("PV, GK ve ED multi-examples: 705 deyim/kalıp/eşdizim kaydının tamamı zengin cümle, diyalog, uyarı ve %100 vurgu içerir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  assert.equal(fullBundle.total, 9700);
  const pvItems = fullBundle.items.filter((i) => i.t === "PV");
  const gkItems = fullBundle.items.filter((i) => i.t === "GK");
  const edItems = fullBundle.items.filter((i) => i.t === "ED");
  assert.equal(pvItems.length, 250);
  assert.equal(gkItems.length, 125);
  assert.equal(edItems.length, 360);

  const otherSentences = new Set<string>();
  for (const it of fullBundle.items) {
    if (!isPhraseTrack(it.t)) {
      if (it.ex) otherSentences.add(it.ex.trim().toLowerCase());
      if (it.exs) {
        for (const e of it.exs) otherSentences.add(e.en.trim().toLowerCase());
      }
    }
  }

  const phraseItems = [...pvItems, ...gkItems, ...edItems];
  const seenPhrase = new Set<string>();
  let totalSentences = 0;
  let highlighted = 0;
  let dialCount = 0;
  let warnBadGoodCount = 0;

  for (const item of phraseItems) {
    assert.ok(item.ex && item.ext, `${item.id} ana örnek eksik`);
    const pKey = item.ex.trim().toLowerCase();
    assert.ok(!seenPhrase.has(pKey), `${item.id} tekrarlayan ana cümle: ${item.ex}`);
    assert.ok(!otherSentences.has(pKey), `${item.id} CEFR ile çakışan ana cümle: ${item.ex}`);
    seenPhrase.add(pKey);
    totalSentences += 1;
    if (splitHighlightedExample(item.ex, item.w)) highlighted += 1;

    assert.ok(
      Array.isArray(item.exs) && item.exs.length >= 4,
      `${item.id} (${item.w}) en az 4 ek cümle (>=5 toplam) içermeli, mevcut: ${item.exs?.length ?? 0}`
    );

    let hasDial = false;
    let hasQ = false;
    let hasWarn = false;

    for (const extra of item.exs) {
      assert.ok(extra.en.trim().length > 0 && extra.tr.trim().length > 0, `${item.id} boş ek cümle`);
      assert.ok(!/[()]/.test(extra.en), `${item.id} en parantez içermemeli: ${extra.en}`);
      const key = extra.en.trim().toLowerCase();
      assert.ok(!seenPhrase.has(key), `${item.id} tekrarlayan ek cümle: ${extra.en}`);
      assert.ok(!otherSentences.has(key), `${item.id} CEFR ile çakışan ek cümle: ${extra.en}`);
      seenPhrase.add(key);

      if (extra.k === "dial") {
        hasDial = true;
        dialCount += 1;
        assert.ok(parseDialogueTurns(extra.en, extra.tr), `${item.id} diyalog A/B ayrışamadı`);
      }
      if (extra.k === "q") {
        hasQ = true;
        assert.ok(extra.en.trim().endsWith("?") && extra.tr.trim().endsWith("?"), `${item.id} soru ? ile bitmeli`);
      }
      if (extra.k === "warn") {
        hasWarn = true;
        assert.ok(extra.l && extra.n, `${item.id} warn başlık/not eksik`);
        if (extra.bad && extra.good) warnBadGoodCount += 1;
      }

      totalSentences += 1;
      if (splitHighlightedExample(extra.en, item.w)) highlighted += 1;
    }

    assert.ok(hasDial, `${item.id} mini diyalog içermeli`);
    assert.ok(hasQ, `${item.id} soru cümlesi içermeli`);
    assert.ok(hasWarn, `${item.id} dikkat/tuzak kartı içermeli`);
  }

  assert.equal(
    highlighted,
    totalSentences,
    `Tüm PV/GK/ED cümlelerinde hedef ifade vurgulanmalı (${highlighted}/${totalSentences})`
  );
  assert.ok(totalSentences >= 4300, `Toplam PV/GK/ED cümle >= 4300 bekleniyordu, gelen: ${totalSentences}`);
  assert.ok(dialCount >= 735, `Her kayıtta en az 1 diyalog bekleniyordu, gelen: ${dialCount}`);
  assert.ok(warnBadGoodCount >= 735, `Her kayıtta Yanlış/Doğru kıyaslı uyarı bekleniyordu, gelen: ${warnBadGoodCount}`);

  // Diyalog, uyarı ve bad/good alanları aramada bulunabilmeli
  const trapSearch = filterLexicon(fullBundle, {}, {
    deck: "ED",
    status: "ALL",
    query: "married with",
  });
  assert.ok(trapSearch.some((i) => i.id === "ED-268"), "ED-268 bad/good tuzağı aramada bulunmalı");
});

test("word-lookup: cümle içi kelime tıklama sözlüğü, kök bulucu, kısaltma ve token ayrıştırıcı", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // Doğrudan sözlük eşleşmesi
  const winter = lookupEnglishWord("winter", fullBundle);
  assert.equal(winter.found, true);
  assert.equal(winter.isInflected, false);
  assert.ok(winter.tr.toLowerCase().includes("kış"));

  // Çekimli fiil / düzensiz çoğul / iyelik / zarf kök bulucu
  const went = lookupEnglishWord("went", fullBundle);
  assert.equal(went.found, true);
  assert.equal(went.lemma.toLowerCase(), "go");
  assert.equal(went.isInflected, true);

  const children = lookupEnglishWord("children", fullBundle);
  assert.equal(children.found, true);
  assert.equal(children.lemma.toLowerCase(), "child");
  assert.equal(children.isInflected, true);

  const finished = lookupEnglishWord("finished", fullBundle);
  assert.equal(finished.found, true);
  assert.equal(finished.lemma.toLowerCase(), "finish");
  assert.ok(finished.pos?.includes("fiil"), "Çekimli -ed fiili isim yerine fiil anlamını seçmeli");
  assert.ok(finished.tr.toLowerCase().includes("bitir"), `'finished' için fiil anlamı bekleniyordu, gelen: ${finished.tr}`);

  const possessive = lookupEnglishWord("sister's", fullBundle);
  assert.equal(possessive.found, true);
  assert.equal(possessive.lemma.toLowerCase(), "sister");

  // Kısaltma ve işlev sözcükleri
  const dont = lookupEnglishWord("don't", fullBundle);
  assert.equal(dont.found, true);
  assert.ok(dont.tr.length > 0);

  const snooze = lookupEnglishWord("snooze", fullBundle);
  assert.equal(snooze.found, true);
  assert.ok(snooze.tr.includes("alarm"));

  // Tireli bileşik kelime
  const compound = lookupEnglishWord("full-time", fullBundle);
  assert.equal(compound.found, true);

  // Bilinmeyen anlamsız kelime zarifçe found: false döner
  const unknown = lookupEnglishWord("zxqvbnm", fullBundle);
  assert.equal(unknown.found, false);

  // Token ayrıştırıcı noktalama, apostrof, aksanlı Latin harfleri ve a.m./p.m. korur
  const sample = "I don't think my sister's well-known café opens at 7:15 a.m.!";
  const tokens = tokenizeTextChunk(sample, false);
  assert.equal(tokens.map((t) => t.text).join(""), sample);
  const words = tokens.filter((t) => t.isWord).map((t) => t.text);
  assert.deepEqual(words, [
    "I",
    "don't",
    "think",
    "my",
    "sister's",
    "well-known",
    "café",
    "opens",
    "at",
    "a.m.",
  ]);

  // --- BAĞLAMSAL ANLAM AYRIMI (trying, working, shift, saw, left, standing, moving, leaves, building) ---
  const pvGetUsedTo = fullBundle.items.find((i) => i.w.toLowerCase() === "get used to");
  assert.ok(pvGetUsedTo, "PV destesinde 'get used to' bulunmalı");
  const nightShiftSentence =
    "I'm still trying to get used to working the night shift.";

  const tryingVerb = lookupEnglishWord("trying", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 2,
    isHighlighted: false,
    contextItem: pvGetUsedTo,
  });
  assert.equal(tryingVerb.found, true);
  assert.equal(tryingVerb.lemma.toLowerCase(), "try");
  assert.ok(
    tryingVerb.tr.toLowerCase().includes("denemek"),
    `trying fiil bağlamında 'denemek' dönmeli, gelen: ${tryingVerb.tr}`
  );
  assert.ok(
    tryingVerb.alternatives.some((a) => a.tr.toLowerCase().includes("zorlayıcı")),
    "trying alternatiflerinde C1 sıfat anlamı (zorlayıcı) yer almalı"
  );

  const tryingAdj = lookupEnglishWord("trying", fullBundle, {
    sentence: "It was a very trying week for the team.",
    wordIndex: 4,
  });
  assert.equal(tryingAdj.found, true);
  assert.ok(
    tryingAdj.tr.toLowerCase().includes("zorlayıcı"),
    `trying sıfat bağlamında 'zorlayıcı' dönmeli, gelen: ${tryingAdj.tr}`
  );
  assert.ok(
    tryingAdj.alternatives.some((a) => a.tr.toLowerCase().includes("denemek")),
    "trying sıfat bağlamında alternatiflerde 'denemek' yer almalı"
  );

  const workingVerb = lookupEnglishWord("working", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 7,
  });
  assert.equal(workingVerb.lemma.toLowerCase(), "work");
  assert.ok(workingVerb.tr.toLowerCase().includes("çalışmak"));

  const shiftNoun = lookupEnglishWord("shift", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 10,
  });
  assert.ok(
    shiftNoun.tr.toLowerCase().includes("vardiya"),
    `night shift bağlamında 'vardiya' dönmeli, gelen: ${shiftNoun.tr}`
  );
  assert.ok(shiftNoun.alternatives.some((a) => (a.pos ?? "").includes("fiil")));

  const usedInPhrase = lookupEnglishWord("used", fullBundle, {
    sentence: nightShiftSentence,
    wordIndex: 5,
    isHighlighted: true,
    contextItem: pvGetUsedTo,
  });
  assert.equal(usedInPhrase.phraseContext?.phrase, pvGetUsedTo.w);

  const sawVerb = lookupEnglishWord("saw", fullBundle, {
    sentence: "I saw him at the station yesterday.",
    wordIndex: 1,
  });
  assert.equal(sawVerb.lemma.toLowerCase(), "see");
  assert.ok(sawVerb.tr.toLowerCase().includes("görmek"));

  const sawNoun = lookupEnglishWord("saw", fullBundle, {
    sentence: "He used a sharp saw to cut the timber.",
    wordIndex: 4,
  });
  assert.equal(sawNoun.lemma.toLowerCase(), "saw");
  assert.ok(sawNoun.tr.toLowerCase().includes("testere"));

  const leftVerb = lookupEnglishWord("left", fullBundle, {
    sentence: "They left early before the rain started.",
    wordIndex: 1,
  });
  assert.equal(leftVerb.lemma.toLowerCase(), "leave");

  const leftDir = lookupEnglishWord("left", fullBundle, {
    sentence: "Turn left at the next traffic light.",
    wordIndex: 1,
  });
  assert.ok(leftDir.tr.toLowerCase().includes("sol"));

  const standingVerb = lookupEnglishWord("standing", fullBundle, {
    sentence: "She is standing by the front door.",
    wordIndex: 2,
  });
  assert.equal(standingVerb.lemma.toLowerCase(), "stand");
  assert.ok(standingVerb.tr.toLowerCase().includes("ayakta durmak"));

  const movingVerb = lookupEnglishWord("moving", fullBundle, {
    sentence: "We are moving to Izmir next month.",
    wordIndex: 2,
  });
  assert.equal(movingVerb.lemma.toLowerCase(), "move");

  const leavesVerb = lookupEnglishWord("leaves", fullBundle, {
    sentence: "The train leaves at 7:15 a.m.",
    wordIndex: 2,
  });
  assert.equal(leavesVerb.lemma.toLowerCase(), "leave");

  const leavesNoun = lookupEnglishWord("leaves", fullBundle, {
    sentence: "Dry leaves covered the footpath.",
    wordIndex: 1,
  });
  assert.equal(leavesNoun.lemma.toLowerCase(), "leaf");

  // --- CVC + SESSİZ -E YAZIM KORUMASI (using != us, cared != car, coping != cop vb.) ---
  const cvcExpected: Array<[string, string]> = [
    ["using", "use"],
    ["cared", "care"],
    ["staring", "stare"],
    ["stared", "stare"],
    ["hoping", "hope"],
    ["hoped", "hope"],
    ["coping", "cope"],
    ["scaring", "scare"],
    ["hating", "hate"],
    ["hated", "hate"],
    ["noting", "note"],
    ["noted", "note"],
    ["taping", "tape"],
    ["taped", "tape"],
    ["dining", "dine"],
    ["biting", "bite"],
    ["rated", "rate"],
    ["baring", "bare"],
    ["bared", "bare"],
    ["scraping", "scrape"],
  ];
  for (const [surface, expectedLemma] of cvcExpected) {
    const res = lookupEnglishWord(surface, fullBundle);
    assert.equal(
      res.lemma.toLowerCase(),
      expectedLemma,
      `${surface} için kök '${expectedLemma}' bekleniyordu, gelen: '${res.lemma}' (${res.tr})`
    );
  }

  // Aksanlı kelimeler ve tamamlayıcı sözlük
  for (const w of ["café", "résumé", "naïve", "cliché", "façade", "a.m.", "p.m.", "commuters", "courtyard", "rooftop", "english", "turkish"]) {
    const res = lookupEnglishWord(w, fullBundle);
    assert.equal(res.found, true, `'${w}' sözlükte çözümlenmeli`);
  }

  // Tüm 32.000+ cümlede kapsam oranı %97.5 üzerinde olmalı
  let totalTokens = 0;
  let foundTokens = 0;
  for (const it of fullBundle.items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(Boolean) as string[];
    for (const sentence of texts) {
      const sentenceWords = tokenizeTextChunk(sentence, false).filter((t) => t.isWord);
      for (let i = 0; i < sentenceWords.length; i += 1) {
        const w = sentenceWords[i].text;
        if (w.length === 1 && w !== "I" && w !== "a" && w !== "A") continue;
        totalTokens += 1;
        if (lookupEnglishWord(w, fullBundle, { sentence, wordIndex: i }).found) {
          foundTokens += 1;
        }
      }
    }
  }
  const coverageRatio = foundTokens / totalTokens;
  assert.ok(
    coverageRatio >= 0.975,
    `Tüm cümlelerde kelime kapsamı >= %97.5 olmalı, ölçülen: ${(coverageRatio * 100).toFixed(2)}%`
  );
});

test("sentence-slides & exampleLayout: yatay cümle slaytları, kenar dokunma ve ayar varsayılanları", () => {
  assert.equal(DEFAULT_ENGLISH_SETTINGS.exampleLayout, "carousel");
  assert.equal(normalizeSettings({}).exampleLayout, "carousel");
  assert.equal(normalizeSettings({ exampleLayout: "list" }).exampleLayout, "list");
  assert.equal(
    normalizeSettings({ exampleLayout: "invalid" as unknown as "list" }).exampleLayout,
    "carousel"
  );

  const exported = exportProgressJson(
    {},
    { ...DEFAULT_ENGLISH_SETTINGS, exampleLayout: "list" },
    createDefaultDeckCursors()
  );
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.exampleLayout, "list");

  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const pvGetOn = fullBundle.items.find((i) => i.w === "get on" && i.t === "PV");
  assert.ok(pvGetOn, "PV 'get on' bulunamadı");
  const slides = buildSentenceSlides(pvGetOn);
  assert.equal(slides.length, 1 + (pvGetOn.exs?.length ?? 0));
  assert.equal(slides[0].isPrimary, true);
  assert.equal(slides[0].en, pvGetOn.ex);
  assert.equal(slides[0].speakText, pvGetOn.ex);

  const dialSlide = slides.find((s) => s.kind === "dial");
  assert.ok(dialSlide && dialSlide.dialogueTurns && dialSlide.dialogueTurns.length === 2);
  assert.ok(!dialSlide.speakText.includes("A:"), "Diyalog seslendirme metni A:/B: konuşmacı etiketlerini temizlemeli");

  const warnSlide = slides.find((s) => s.kind === "warn");
  assert.ok(warnSlide && warnSlide.bad && warnSlide.good && warnSlide.note);

  // Sınır kırpma matematiği
  assert.equal(clampSlideIndex(-3, 7), 0);
  assert.equal(clampSlideIndex(99, 7), 6);
  assert.equal(clampSlideIndex(2, 7), 2);
  assert.equal(clampSlideIndex(0, 0), 0);
});

test("phrase-chunks (Stage 1): çok kelimeli ifade ortak seçimi, parça kırılımı, ayrılabilir PV ve koruma kuralları", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // 1. Kullanıcının bildirdiği kesin örnek: PV-021 ("I'm burned out, I really need to get away for a few days.")
  const pvGetAway = fullBundle.items.find((it) => it.id === "PV-021");
  assert.ok(pvGetAway && pvGetAway.ex, "PV-021 bulunamadı");
  const analyzed021 = analyzeSentenceChunks(pvGetAway.ex, fullBundle, {
    targetWord: pvGetAway.w,
    contextItem: pvGetAway,
  });

  const words021 = analyzed021.tokens.filter((t) => t.isWord);
  const findWord = (w: string) =>
    words021.find((t) => t.text.toLowerCase() === w.toLowerCase());

  const burnedTok = findWord("burned");
  const outTok = findWord("out");
  const getTok = findWord("get");
  const awayTok = findWord("away");
  const aTok = findWord("a");
  const fewTok = findWord("few");
  const reallyTok = findWord("really");
  const daysTok = findWord("days");

  assert.ok(burnedTok?.chunkId && burnedTok.chunkId === outTok?.chunkId, "burned ve out aynı kalıpta birleşmeli");
  assert.ok(getTok?.chunkId && getTok.chunkId === awayTok?.chunkId, "get ve away aynı kalıpta birleşmeli");
  assert.ok(aTok?.chunkId && aTok.chunkId === fewTok?.chunkId, "a ve few aynı kalıpta birleşmeli");
  assert.equal(reallyTok?.chunkId, undefined, "really tekil kelime olarak kalmalı");
  assert.equal(daysTok?.chunkId, undefined, "days tekil kelime olarak kalmalı");

  const burnedOutChunk = analyzed021.chunks.get(burnedTok!.chunkId!)!;
  const burnedOutLookup = lookupPhraseChunk(burnedOutChunk, fullBundle, pvGetAway.ex);
  assert.equal(burnedOutLookup.isPhrase, true);
  assert.equal(burnedOutLookup.surface, "burned out");
  assert.equal(burnedOutLookup.lemma, "burn out");
  assert.equal(burnedOutLookup.track, "PV");
  assert.ok(
    burnedOutLookup.tr.toLowerCase().includes("tükenmiş"),
    `burned out anlamı 'tükenmiş' içermeli, gelen: ${burnedOutLookup.tr}`
  );
  assert.equal(burnedOutLookup.components?.length, 2);
  assert.equal(burnedOutLookup.components![0].surface, "burned");
  assert.equal(burnedOutLookup.components![0].lemma, "burn");
  assert.ok(burnedOutLookup.components![0].tr.toLowerCase().includes("yanmak"));
  assert.equal(burnedOutLookup.components![1].surface, "out");
  assert.ok(burnedOutLookup.components![1].roleNote?.includes("edat sezgisi"));

  const aFewChunk = analyzed021.chunks.get(aTok!.chunkId!)!;
  const aFewLookup = lookupPhraseChunk(aFewChunk, fullBundle, pvGetAway.ex);
  assert.equal(aFewLookup.lemma, "a few");
  assert.ok(aFewLookup.tr.toLowerCase().includes("birkaç"));
  assert.equal(aFewLookup.components?.length, 2);

  // 2. Ayrılabilir phrasal verb: "He took the whole engine apart yesterday."
  const sepSentence = "He took the whole engine apart yesterday.";
  const sepAnalyzed = analyzeSentenceChunks(sepSentence, fullBundle);
  const sepWords = sepAnalyzed.tokens.filter((t) => t.isWord);
  const tookTok = sepWords.find((w) => w.text === "took");
  const engineTok = sepWords.find((w) => w.text === "engine");
  const apartTok = sepWords.find((w) => w.text === "apart");
  assert.ok(tookTok?.chunkId && tookTok.chunkId === apartTok?.chunkId, "took ve apart birlikte seçilmeli");
  assert.equal(engineTok?.chunkId, undefined, "aradaki 'engine' kelimesi tekil kalmalı");
  const takeApartChunk = sepAnalyzed.chunks.get(tookTok!.chunkId!)!;
  assert.equal(takeApartChunk.canonical, "take apart");
  assert.equal(takeApartChunk.isSeparable, true);
  assert.equal(takeApartChunk.speakText, "take apart");

  // 3. Ayrılabilir PV yanlış pozitif korumaları ("turned warm in May" / "their broken flat tire in the rain")
  const fp1 = analyzeSentenceChunks(
    "Sales really picked up once the weather turned warm in May.",
    fullBundle
  );
  const fp1Words = fp1.tokens.filter((t) => t.isWord);
  assert.equal(fp1Words.find((w) => w.text === "turned")?.chunkId, undefined);
  assert.ok(
    fp1Words.find((w) => w.text === "picked")?.chunkId ===
      fp1Words.find((w) => w.text === "up")?.chunkId
  );

  const fp2 = analyzeSentenceChunks(
    "He calmly fixed their broken flat tire in the rain.",
    fullBundle
  );
  const fp2Words = fp2.tokens.filter((t) => t.isWord);
  assert.equal(fp2Words.find((w) => w.text === "broken")?.chunkId, undefined);

  // 4. "going to" koruması: yer yönelmesi vs gelecek zaman
  const goSchool = analyzeSentenceChunks("I'm going to school tomorrow.", fullBundle);
  const goSchoolCanonicals = [...goSchool.chunks.values()].map((c) => c.canonical);
  assert.ok(
    !goSchoolCanonicals.includes("going to"),
    "'going to school' gelecek zaman kalıbı olarak yanlış eşleşmemeli"
  );
  assert.ok(
    goSchoolCanonicals.includes("go to school"),
    "'going to school' doğal eşdizim ('go to school') olarak eşleşmeli"
  );

  const goPlace = analyzeSentenceChunks("I'm going to London tomorrow.", fullBundle);
  assert.equal(
    goPlace.tokens.find((t) => t.text === "going")?.chunkId,
    undefined,
    "'going to London' gelecek zaman kalıbı olarak yanlış eşleşmemeli"
  );

  const goFuture = analyzeSentenceChunks("I'm going to burn out soon.", fullBundle);
  const goFutureChunks = [...goFuture.chunks.values()].map((c) => c.canonical);
  assert.ok(goFutureChunks.includes("going to"));
  assert.ok(goFutureChunks.includes("burn out"));

  // 5. En uzun eşleşme önceliği: "ran out of" (3 kelime) > "ran out" (2 kelime)
  const longest = analyzeSentenceChunks(
    "She ran out of patience and gave up.",
    fullBundle
  );
  const longestCanonicals = [...longest.chunks.values()].map((c) => c.canonical);
  assert.ok(longestCanonicals.includes("run out of"));
  assert.ok(longestCanonicals.includes("give up"));

  // 6. Aşama 1 (PV + GK + ED — 4.370 cümle) tam derlem doğrulaması
  const stage1Items = fullBundle.items.filter(
    (it) => it.t === "PV" || it.t === "GK" || it.t === "ED"
  );
  let stage1Sentences = 0;
  let extraMweCount = 0;
  for (const it of stage1Items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    for (const s of texts) {
      stage1Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      for (const ch of a.chunks.values()) {
        if (!ch.isCardTarget) extraMweCount += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true);
        assert.equal(res.components?.length, ch.wordIndices.length);
      }
    }
  }
  assert.ok(stage1Sentences >= 4300, `Aşama 1 cümle sayısı >= 4300 olmalı, ölçülen: ${stage1Sentences}`);
  assert.ok(extraMweCount >= 1400, `Aşama 1 hedef-dışı kalıp tespiti >= 1400 olmalı, ölçülen: ${extraMweCount}`);
});

test("phrase-chunks (Stage 2): A1-A2 kalıpları, bağlamsal yanlış-pozitif korumaları ve 7.790 cümle tam taraması", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const getCanonicals = (sentence: string) =>
    [...analyzeSentenceChunks(sentence, fullBundle).chunks.values()].map(
      (c) => c.canonical
    );

  // 1. Temel A1-A2 soru, günlük kalıp, eşdizim ve bileşik isimler
  assert.ok(getCanonicals("How many phone numbers did you write down?").includes("how many"));
  assert.ok(getCanonicals("How many phone numbers did you write down?").includes("phone number"));
  assert.ok(getCanonicals("How many phone numbers did you write down?").includes("write down"));
  assert.ok(getCanonicals("Excuse me, where is the train station?").includes("excuse me"));
  assert.ok(getCanonicals("Excuse me, where is the train station?").includes("train station"));
  assert.ok(getCanonicals("I drank orange juice before going for a walk.").includes("orange juice"));
  assert.ok(getCanonicals("I drank orange juice before going for a walk.").includes("go for a walk"));
  assert.ok(getCanonicals("She fell asleep quickly in the living room.").includes("fall asleep"));
  assert.ok(getCanonicals("She fell asleep quickly in the living room.").includes("living room"));
  assert.ok(getCanonicals("Please stay in touch after you go on vacation.").includes("stay in touch"));
  assert.ok(getCanonicals("Please stay in touch after you go on vacation.").includes("go on vacation"));
  assert.ok(getCanonicals("The joke made everyone laugh out loud.").includes("laugh out loud"));
  assert.ok(!getCanonicals("The joke made everyone laugh out loud.").includes("make out"));

  // 2. Geçişsiz edat koruması ("stay in", "walk in", "drop in")
  assert.ok(
    getCanonicals("A rainy Sunday is the best excuse to stay in and read.").includes("stay in")
  );
  assert.ok(!getCanonicals("We stayed in a small hotel near the coast.").includes("stay in"));
  assert.ok(!getCanonicals("How long will you stay in Izmir?").includes("stay in"));
  assert.ok(!getCanonicals("Enjoy your stay in Cappadocia!").includes("stay in"));
  assert.ok(
    !getCanonicals("How can cities grow while staying in harmony with nature?").includes("stay in")
  );
  assert.ok(!getCanonicals("I love walking in nature every weekend.").includes("walk in"));
  assert.ok(getCanonicals("She walked in quietly and smiled.").includes("walk in"));
  assert.ok(!getCanonicals("The prices of fresh fruit dropped in summer.").includes("drop in"));
  assert.ok(
    !getCanonicals("What caused the sudden drop in temperature this evening?").includes("drop in")
  );
  assert.ok(getCanonicals("Feel free to drop in anytime.").includes("drop in"));

  // 3. Ayrılabilir PV ve literal hareket / soru korumaları
  const makeUpAnalyzed = analyzeSentenceChunks(
    "Is that story really true, or did you make it up?",
    fullBundle
  );
  const makeUpCanonicals = [...makeUpAnalyzed.chunks.values()].map((c) => c.canonical);
  assert.ok(makeUpCanonicals.includes("make up"), "did you make it up? -> make ... up eşleşmeli");
  assert.ok(!makeUpCanonicals.includes("do up"), "did ... up yanlış pozitif oluşmamalı");

  assert.ok(
    !getCanonicals("I put my alarm clock across the room so I have to get up.").includes(
      "put across"
    )
  );
  assert.ok(
    !getCanonicals("She ran quickly up the stairs to answer the phone.").includes("run up")
  );
  assert.ok(
    !getCanonicals("He was breathing heavily after running up five flights of stairs.").includes(
      "run up"
    )
  );
  assert.ok(!getCanonicals("Where did you go for your summer holiday?").includes("go for"));
  assert.ok(!getCanonicals("How much sugar do you take in your tea?").includes("take in"));
  assert.ok(!getCanonicals("We went on a short school trip yesterday.").includes("go on"));
  assert.ok(getCanonicals("Let's go on a picnic while the weather is mild.").includes("go on a picnic"));

  // 4. Aşama 2 (A1 + A2 — 7.790 cümle) tam derlem doğrulaması
  const stage2Items = fullBundle.items.filter(
    (it) => it.t === "A1" || it.t === "A2"
  );
  let stage2Sentences = 0;
  let stage2ChunkCount = 0;
  let sentencesWithChunks = 0;
  for (const it of stage2Items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    for (const s of texts) {
      stage2Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      if (a.chunks.size > 0) sentencesWithChunks += 1;
      for (const ch of a.chunks.values()) {
        stage2ChunkCount += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true, `Çözümlenemeyen Aşama 2 kalıbı: ${ch.canonical} (${s})`);
        assert.equal(
          res.components?.length,
          ch.wordIndices.length,
          `Parça kırılımı eksik: ${ch.canonical} (${s})`
        );
      }
    }
  }
  assert.ok(
    stage2Sentences >= 7700,
    `Aşama 2 cümle sayısı >= 7700 olmalı, ölçülen: ${stage2Sentences}`
  );
  assert.ok(
    stage2ChunkCount >= 3000,
    `Aşama 2 toplam kalıp tespiti >= 3000 olmalı, ölçülen: ${stage2ChunkCount}`
  );
  assert.ok(
    sentencesWithChunks / stage2Sentences >= 0.33,
    `Aşama 2 cümle kapsamı >= %33 olmalı, ölçülen: ${((sentencesWithChunks / stage2Sentences) * 100).toFixed(1)}%`
  );
});

test("phrase-chunks (Stage 3): B1-B2 kalıpları, ileri bağlam korumaları ve 14.500+ cümle tam taraması", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const getCanonicals = (sentence: string) =>
    [...analyzeSentenceChunks(sentence, fullBundle).chunks.values()].map(
      (c) => c.canonical
    );

  // 1. B1-B2 geçiş bağlaçları, fiil/sıfat+edat kalıpları, deyimler ve bileşik kavramlar
  assert.ok(getCanonicals("Have you ever visited coastal towns along the Black Sea?").includes("have you ever"));
  assert.ok(getCanonicals("Have you ever visited coastal towns along the Black Sea?").includes("coastal town"));
  assert.ok(getCanonicals("Have you ever visited coastal towns along the Black Sea?").includes("black sea"));
  assert.ok(getCanonicals("Solar panels play a vital role in renewable energy.").includes("solar panel"));
  assert.ok(getCanonicals("Solar panels play a vital role in renewable energy.").includes("play a vital role"));
  assert.ok(getCanonicals("Solar panels play a vital role in renewable energy.").includes("renewable energy"));
  assert.ok(getCanonicals("Thousands of residents rely on clean drinking water.").includes("thousands of"));
  assert.ok(getCanonicals("Thousands of residents rely on clean drinking water.").includes("drinking water"));
  assert.ok(getCanonicals("Missing that stressful job turned out to be a blessing in disguise.").includes("turn out"));
  assert.ok(getCanonicals("Missing that stressful job turned out to be a blessing in disguise.").includes("a blessing in disguise"));
  assert.ok(getCanonicals("From start to finish, she managed to stay ahead of schedule.").includes("from start to finish"));
  assert.ok(getCanonicals("From start to finish, she managed to stay ahead of schedule.").includes("manage to"));
  assert.ok(getCanonicals("From start to finish, she managed to stay ahead of schedule.").includes("ahead of"));
  assert.ok(getCanonicals("In comparison with last year, the bridge serves as a vital link.").includes("in comparison with"));
  assert.ok(getCanonicals("In comparison with last year, the bridge serves as a vital link.").includes("serve as"));

  // 2. B1-B2 taramasında yakalanan tüm yanlış-pozitif korumaları
  assert.ok(
    !getCanonicals(
      "The historian's newly translated letters brought a startling revelation about medieval trade networks."
    ).includes("bring about")
  );
  const sumUpCanon = getCanonicals(
    "How did the speaker sum up such a tangled legal debate so elegantly in two sentences?"
  );
  assert.ok(sumUpCanon.includes("sum up"));
  assert.ok(!sumUpCanon.includes("do up"));

  const straightenCanon = getCanonicals(
    "One brief phone call quickly straightened out the duplicate ferry booking."
  );
  assert.ok(straightenCanon.includes("phone call"));
  assert.ok(straightenCanon.includes("straighten out"));
  assert.ok(!straightenCanon.includes("call out"));

  const letOutCanon = getCanonicals(
    "What made you let out a quiet chuckle while reading your phone?"
  );
  assert.ok(letOutCanon.includes("let out"));
  assert.ok(!letOutCanon.includes("make out"));

  assert.ok(
    !getCanonicals(
      "The excited spaniel ran straight over to lick my fingers after spotting the dog biscuit."
    ).includes("run over")
  );
  assert.ok(
    !getCanonicals("After two winters in Erzurum, she is used to walking in freezing snow.").includes(
      "walk in"
    )
  );
  assert.ok(
    !getCanonicals("Through a break in the clouds, hikers caught a stunning glimpse of the glacier.").includes(
      "break in"
    )
  );
  assert.ok(
    !getCanonicals("Auditors cited severe neglect of routine bridge drainage checks in the inspection report.").includes(
      "check in"
    )
  );
  assert.ok(
    getCanonicals("Keep your booking confirmation number handy when checking in at the hotel.").includes(
      "check in"
    )
  );
  assert.ok(
    !getCanonicals("Which beloved childhood novel do you still keep on your bookshelf?").includes(
      "keep on"
    )
  );
  assert.ok(
    !getCanonicals("How many litres of water should a summer cyclist carry on an eighty-kilometre climb?").includes(
      "carry on"
    )
  );
  const sameDayCanon = getCanonicals("How do these two medications interact if taken on the same day?");
  assert.ok(!sameDayCanon.includes("take on"));
  assert.ok(sameDayCanon.includes("on the same day"));

  const onFootCanon = getCanonicals("How long does the shaded forest trail to the hidden waterfall take on foot?");
  assert.ok(!onFootCanon.includes("take on"));
  assert.ok(onFootCanon.includes("on foot"));

  assert.ok(
    !getCanonicals("Iron along the neat folds of the curtain before hanging it back up.").includes(
      "back up"
    )
  );
  assert.ok(
    !getCanonicals("Where did your brother and sister-in-law decide to go for their honeymoon?").includes(
      "go for"
    )
  );
  const dateBackCanon = getCanonicals(
    "The vast library archive holds maps dating back more than four hundred years."
  );
  assert.ok(dateBackCanon.includes("date back"));
  assert.ok(!dateBackCanon.includes("hold back"));

  assert.ok(
    !getCanonicals("Half a dozen wooden schooners lay quietly at anchor off the island.").includes(
      "lay off"
    )
  );
  assert.ok(
    !getCanonicals("Never pour cooled cooking grease down the sink, or it will clog the pipes.").includes(
      "cool down"
    )
  );
  const wayOutCanon = getCanonicals(
    "He refused to take the cowardly way out and stood by his design decision."
  );
  assert.ok(wayOutCanon.includes("way out"));
  assert.ok(!wayOutCanon.includes("take out"));

  // 3. Aşama 3 (B1 + B2 — 14.704 cümle) tam derlem doğrulaması
  const stage3Items = fullBundle.items.filter(
    (it) => it.t === "B1" || it.t === "B2"
  );
  let stage3Sentences = 0;
  let stage3ChunkCount = 0;
  let sentencesWithChunks = 0;
  for (const it of stage3Items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    for (const s of texts) {
      stage3Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      if (a.chunks.size > 0) sentencesWithChunks += 1;
      for (const ch of a.chunks.values()) {
        stage3ChunkCount += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true, `Çözümlenemeyen Aşama 3 kalıbı: ${ch.canonical} (${s})`);
        assert.equal(
          res.components?.length,
          ch.wordIndices.length,
          `Parça kırılımı eksik: ${ch.canonical} (${s})`
        );
      }
    }
  }
  assert.ok(
    stage3Sentences >= 14500,
    `Aşama 3 cümle sayısı >= 14500 olmalı, ölçülen: ${stage3Sentences}`
  );
  assert.ok(
    stage3ChunkCount >= 5000,
    `Aşama 3 toplam kalıp tespiti >= 5000 olmalı, ölçülen: ${stage3ChunkCount}`
  );
  assert.ok(
    sentencesWithChunks / stage3Sentences >= 0.295,
    `Aşama 3 cümle kapsamı >= %29.5 olmalı, ölçülen: ${((sentencesWithChunks / stage3Sentences) * 100).toFixed(1)}%`
  );
});

test("phrase-chunks (Stage 4 & Global QA): C1-C2 kalıpları ve tüm 32.956 cümlede eksiksiz kalite doğrulaması", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const getCanonicals = (sentence: string) =>
    [...analyzeSentenceChunks(sentence, fullBundle).chunks.values()].map(
      (c) => c.canonical
    );

  // 1. C1-C2 ileri akademik bağlaçlar, deyimsel fiiller, sıfat+edat kalıpları ve bileşik kavramlar
  assert.ok(
    getCanonicals("The central bank acted swiftly to stave off a crisis on the brink of collapse.").includes("central bank")
  );
  assert.ok(
    getCanonicals("The central bank acted swiftly to stave off a crisis on the brink of collapse.").includes("stave off")
  );
  assert.ok(
    getCanonicals("The central bank acted swiftly to stave off a crisis on the brink of collapse.").includes("on the brink of")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("marine biologist")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("wary of")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("detrimental to")
  );
  assert.ok(
    getCanonicals("Marine biologists remain wary of policies detrimental to river deltas.").includes("river delta")
  );
  assert.ok(
    getCanonicals("Despite the tight timetable, the complex bridge lift went off without a hitch.").includes("go off")
  );
  assert.ok(
    getCanonicals("Despite the tight timetable, the complex bridge lift went off without a hitch.").includes("without a hitch")
  );
  assert.ok(
    getCanonicals("An anonymous informant tipped investigators off about the mislabeled shipment.").includes("tip off")
  );
  assert.ok(
    getCanonicals("He propped himself up on two extra pillows after the standing ovation.").includes("prop up")
  );
  assert.ok(
    getCanonicals("He propped himself up on two extra pillows after the standing ovation.").includes("standing ovation")
  );

  // 2. C1-C2 yanlış-pozitif düzeltmeleri ("tune out" vs "make out", "tangled up" vs "got up")
  const tuneOutCanon = getCanonicals(
    "Constant breaking-news alerts can trigger news fatigue and make readers tune out altogether."
  );
  assert.ok(tuneOutCanon.includes("news fatigue"));
  assert.ok(tuneOutCanon.includes("tune out"));
  assert.ok(!tuneOutCanon.includes("make out"));

  const tangledSentence =
    "The small aid group got tangled up in months of customs red tape at the port.";
  const tangledAnalyzed = analyzeSentenceChunks(tangledSentence, fullBundle);
  const tangledCanon = [...tangledAnalyzed.chunks.values()].map((c) => c.canonical);
  assert.ok(tangledCanon.includes("tangle up"));
  assert.ok(tangledCanon.includes("red tape"));
  assert.ok(!tangledCanon.includes("get up"));
  const tangledChunk = [...tangledAnalyzed.chunks.values()].find(
    (c) => c.canonical === "tangle up"
  )!;
  const tangledLookup = lookupPhraseChunk(tangledChunk, fullBundle, tangledSentence);
  assert.ok(tangledLookup.tr.includes("dolanmış"));

  // 3. C1+C2 ve tüm 9 deste (32.956 cümle) tam derlem kalite kontrolü
  let totalSentences = 0;
  let totalChunks = 0;
  let c1c2Sentences = 0;
  let c1c2Chunks = 0;

  for (const it of fullBundle.items) {
    const texts = [it.ex, ...(it.exs?.map((e) => e.en) ?? [])].filter(
      Boolean
    ) as string[];
    const isC1C2 = it.t === "C1" || it.t === "C2";
    for (const s of texts) {
      totalSentences += 1;
      if (isC1C2) c1c2Sentences += 1;
      const a = analyzeSentenceChunks(s, fullBundle, {
        targetWord: it.w,
        contextItem: it,
      });
      for (const ch of a.chunks.values()) {
        totalChunks += 1;
        if (isC1C2) c1c2Chunks += 1;
        const res = lookupPhraseChunk(ch, fullBundle, s);
        assert.equal(res.found, true, `Çözümlenemeyen kalıp (${it.t}): ${ch.canonical} (${s})`);
        assert.ok(res.tr.trim().length >= 2, `Boş Türkçe anlam (${it.t}): ${ch.canonical}`);
        assert.equal(
          res.components?.length,
          ch.wordIndices.length,
          `Parça kırılımı eksik (${it.t}): ${ch.canonical} (${s})`
        );
        for (const comp of res.components ?? []) {
          assert.ok(
            comp.surface.trim().length > 0,
            `Boş parça yüzeyi (${it.t}): ${ch.canonical} (${s})`
          );
          assert.ok(
            comp.tr.trim().length >= 2 && !comp.tr.includes("tek başına yer almıyor"),
            `Eksik parça anlamı (${it.t}): '${comp.surface}' in ${ch.canonical} (${s})`
          );
        }
      }
    }
  }

  assert.ok(
    c1c2Sentences >= 5850,
    `C1+C2 cümle sayısı >= 5850 olmalı, ölçülen: ${c1c2Sentences}`
  );
  assert.ok(
    c1c2Chunks >= 1700,
    `C1+C2 toplam kalıp tespiti >= 1700 olmalı, ölçülen: ${c1c2Chunks}`
  );
  assert.ok(
    totalSentences >= 32600,
    `Toplam derlem cümle sayısı >= 32600 olmalı, ölçülen: ${totalSentences}`
  );
  assert.ok(
    totalChunks >= 17000,
    `Toplam çok kelimeli kalıp tespiti >= 17000 olmalı, ölçülen: ${totalChunks}`
  );
});

test("tts: yalnızca çevrimdışı motorlar, anında önizleme örnekleri, ses yönetimi ve eski ayar geçişi", () => {
  assert.equal(TTS_ENGINES.length, 2);
  assert.deepEqual(
    TTS_ENGINES.map((e) => e.id),
    ["local-neural", "browser"]
  );
  assert.equal(DEFAULT_TTS_ENGINE, "local-neural");
  assert.equal(DEFAULT_TTS_VOICE, "auto");
  assert.equal(DEFAULT_LOCAL_NEURAL_TR_VOICE, "tr_TR-dfki-medium");
  assert.equal(DEFAULT_ENGLISH_SETTINGS.ttsEngine, "local-neural");
  assert.equal(DEFAULT_ENGLISH_SETTINGS.ttsVoice, "auto");

  // İnternet/API anahtarı gerektiren eski motorlar artık reddedilip local-neural'a geçmeli
  assert.equal(isTtsEngineId("local-neural"), true);
  assert.equal(isTtsEngineId("browser"), true);
  assert.equal(isTtsEngineId("google-neural"), false);
  assert.equal(isTtsEngineId("gemini-hd"), false);
  assert.equal(isTtsEngineId("gemini-studio"), false);

  for (const legacyEngine of ["google-neural", "gemini-hd", "gemini-studio"]) {
    const migrated = normalizeSettings({
      ttsEngine: legacyEngine as unknown as "local-neural",
      ttsVoice: "Kore",
    });
    assert.equal(migrated.ttsEngine, "local-neural");
    assert.equal(migrated.ttsVoice, "auto");
  }

  const fromLegacy = normalizeSettings({ accent: "en-GB", rate: 0.75 });
  assert.equal(fromLegacy.ttsEngine, "local-neural");
  assert.equal(fromLegacy.ttsVoice, "auto");

  assert.equal(getPresetVoicesForEngine("local-neural").length, 7);
  assert.equal(DOWNLOADABLE_LOCAL_NEURAL_VOICES.length, 6);
  assert.equal(LOCAL_NEURAL_TR_VOICES.length, 3);
  assert.equal(ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES.length, 9);
  assert.equal(getDefaultVoiceForEngine("local-neural"), "auto");
  assert.equal(getDefaultVoiceForEngine("browser"), "auto");
  assert.equal(
    resolveVoiceForEngine("local-neural", "en_GB-alba-medium"),
    "en_GB-alba-medium"
  );
  assert.equal(resolveVoiceForEngine("local-neural", "unknown"), "auto");
  assert.equal(resolveVoiceForEngine("browser", "Samantha"), "Samantha");

  // Tüm 9 Piper sesi için indirmeden dinlenebilir gerçek MP3 örneği diskte mevcut ve geçerli olmalı
  for (const voice of ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES) {
    const url = getVoiceSampleUrl(voice.id);
    assert.equal(url, `/voice-samples/${voice.id}.mp3`);
    const diskPath = path.resolve(
      process.cwd(),
      "public",
      "voice-samples",
      `${voice.id}.mp3`
    );
    assert.equal(fs.existsSync(diskPath), true, `Örnek dosya eksik: ${diskPath}`);
    const bytes = fs.readFileSync(diskPath);
    assert.ok(bytes.length > 20_000, `Örnek dosya çok küçük: ${voice.id}`);
    assert.equal(
      detectValidatedAudioMime(bytes),
      "audio/mpeg",
      `Geçersiz MP3 imzası: ${voice.id}`
    );
  }
  assert.equal(getVoiceSampleUrl("non-existent-voice"), null);

  // Depolama özeti
  const summary = summarizeDownloadedVoices([
    "en_US-lessac-medium",
    "en_GB-alba-medium",
    "tr_TR-dfki-medium",
  ]);
  assert.deepEqual(summary, {
    count: 3,
    englishCount: 2,
    turkishCount: 1,
    estimatedMb: 189,
  });

  // Yerel nöral (Piper) otomatik aksan ve indirilmiş ses önceliği
  assert.equal(resolveLocalNeuralVoiceId("auto", "en-US", []), "en_US-lessac-medium");
  assert.equal(resolveLocalNeuralVoiceId("auto", "en-GB", []), "en_GB-alba-medium");
  assert.equal(
    resolveLocalNeuralVoiceId("auto", "en-US", ["en_US-ryan-medium"]),
    "en_US-ryan-medium"
  );
  assert.equal(
    resolveLocalNeuralVoiceId("auto", "en-GB", ["en_US-lessac-medium"]),
    "en_US-lessac-medium"
  );
  assert.equal(
    resolveLocalNeuralVoiceId("en_GB-alan-medium", "en-US", [
      "en_US-lessac-medium",
      "en_GB-alan-medium",
    ]),
    "en_GB-alan-medium"
  );
  assert.equal(
    resolveLocalNeuralVoiceId("en_GB-alan-medium", "en-US", ["en_US-lessac-medium"]),
    "en_US-lessac-medium"
  );
  assert.equal(resolveLocalNeuralTurkishVoiceId(undefined, []), "tr_TR-dfki-medium");
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("tr_TR-fahrettin-medium", []),
    "tr_TR-fahrettin-medium"
  );
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("invalid", ["tr_TR-fettah-medium"]),
    "tr_TR-fettah-medium"
  );

  // Yerel nöral metin temizleme
  assert.equal(
    sanitizeTextForLocalNeural("  I’m “ready” — let’s\u0007 go!  "),
    'I\'m "ready" ,  let\'s go!'.replace(/\s+/g, " ")
  );

  // İstemci ses bayt doğrulaması (bozuk HTML/JSON yanıtları reddetmeli)
  const fakeWav = Buffer.alloc(128);
  fakeWav.write("RIFF", 0, "ascii");
  fakeWav.write("WAVE", 8, "ascii");
  assert.equal(detectValidatedAudioMime(fakeWav), "audio/wav");

  const fakeMp3Id3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(128)]);
  assert.equal(detectValidatedAudioMime(fakeMp3Id3), "audio/mpeg");

  const fakeMp3Sync = Buffer.alloc(128);
  fakeMp3Sync[0] = 0xff;
  fakeMp3Sync[1] = 0xf3;
  assert.equal(detectValidatedAudioMime(fakeMp3Sync), "audio/mpeg");

  const fakeOgg = Buffer.concat([Buffer.from("OggS"), Buffer.alloc(128)]);
  assert.equal(detectValidatedAudioMime(fakeOgg), "audio/ogg");

  const fakeWebm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(128)]);
  assert.equal(detectValidatedAudioMime(fakeWebm), "audio/webm");

  const fakeHtml = Buffer.from("<!doctype html><html><body>Too Many Requests - 429</body></html>".repeat(2));
  assert.equal(detectValidatedAudioMime(fakeHtml), null);
  assert.equal(detectValidatedAudioMime(Buffer.alloc(20)), null);

  const trVoicePick = selectBestVoice(
    [
      { name: "Samantha", lang: "en-US", localService: true, default: false } as SpeechSynthesisVoice,
      { name: "Yelda", lang: "tr-TR", localService: true, default: false } as SpeechSynthesisVoice,
    ],
    "tr-TR"
  );
  assert.equal(trVoicePick?.name, "Yelda");

  const exported = exportProgressJson(
    {},
    {
      ...DEFAULT_ENGLISH_SETTINGS,
      ttsEngine: "local-neural",
      ttsVoice: "en_GB-alba-medium",
    },
    createDefaultDeckCursors()
  );
  const parsed = parseProgressJson(exported);
  assert.equal(parsed.settings?.ttsEngine, "local-neural");
  assert.equal(parsed.settings?.ttsVoice, "en_GB-alba-medium");
});

test("speech: hoparlör her basışta normal (1×) ve yavaş (0.68×) arasında sırayla geçiş yapar", () => {
  assert.equal(NORMAL_SPEAK_RATE, 1);
  assert.ok(SLOW_SPEAK_RATE < 0.75 && SLOW_SPEAK_RATE >= 0.6);

  const click1 = getNextAlternatingSpeakMode(null);
  assert.equal(click1, "normal");
  assert.equal(getRateForSpeakMode(click1), NORMAL_SPEAK_RATE);

  const click2 = getNextAlternatingSpeakMode(click1);
  assert.equal(click2, "slow");
  assert.equal(getRateForSpeakMode(click2), SLOW_SPEAK_RATE);

  const click3 = getNextAlternatingSpeakMode(click2);
  assert.equal(click3, "normal");
  assert.equal(getRateForSpeakMode(click3), NORMAL_SPEAK_RATE);

  const click4 = getNextAlternatingSpeakMode(click3);
  assert.equal(click4, "slow");
  assert.equal(getRateForSpeakMode(click4), SLOW_SPEAK_RATE);
});

test("theme: mod doğrulama, sistem çözümleme, ayar normalizasyonu ve yedekleme gidiş-dönüşü", () => {
  assert.equal(isThemeMode("system"), true);
  assert.equal(isThemeMode("light"), true);
  assert.equal(isThemeMode("dark"), true);
  assert.equal(isThemeMode("oled"), false);
  assert.equal(isThemeMode(null), false);

  assert.equal(resolveEffectiveTheme("light", true), "light");
  assert.equal(resolveEffectiveTheme("light", false), "light");
  assert.equal(resolveEffectiveTheme("dark", true), "dark");
  assert.equal(resolveEffectiveTheme("dark", false), "dark");
  assert.equal(resolveEffectiveTheme("system", true), "dark");
  assert.equal(resolveEffectiveTheme("system", false), "light");

  assert.equal(DEFAULT_ENGLISH_SETTINGS.theme, "dark");
  assert.equal(normalizeSettings({}).theme, "dark");
  assert.equal(normalizeSettings({ theme: "light" }).theme, "light");
  assert.equal(normalizeSettings({ theme: "system" }).theme, "system");
  assert.equal(
    normalizeSettings({ theme: "sepia" as unknown as "dark" }).theme,
    "dark"
  );

  const exportedLight = exportProgressJson(
    {},
    { ...DEFAULT_ENGLISH_SETTINGS, theme: "light" },
    createDefaultDeckCursors()
  );
  const parsedLight = parseProgressJson(exportedLight);
  assert.equal(parsedLight.settings?.theme, "light");

  const exportedSystem = exportProgressJson(
    {},
    { ...DEFAULT_ENGLISH_SETTINGS, theme: "system" },
    createDefaultDeckCursors()
  );
  const parsedSystem = parseProgressJson(exportedSystem);
  assert.equal(parsedSystem.settings?.theme, "system");
});

test("speech-pronunciation: 'ow' ve kısa kelimeler öğretmen tonlaması, doğal VITS süresi ve stüdyo mastering ile üretilir", () => {
  // 1) Utterance sınıflandırması
  assert.equal(classifyUtterance("ow"), "ultra-short-word");
  assert.equal(classifyUtterance("at"), "ultra-short-word");
  assert.equal(classifyUtterance("a"), "ultra-short-word");
  assert.equal(classifyUtterance("abound"), "word");
  assert.equal(classifyUtterance("let out"), "short-phrase");
  assert.equal(
    classifyUtterance("He let out a sharp 'ow' when the rose thorn pricked his thumb."),
    "sentence"
  );

  // 2) Fonemleştirici metin hazırlığı (kısaltma tuzağı olmaması için yapay nokta EKLENMEZ)
  assert.equal(prepareTextForPhonemizer("ow", "ultra-short-word"), "ow");
  assert.equal(prepareTextForPhonemizer("abound", "word"), "abound");
  assert.equal(prepareTextForPhonemizer("apt", "ultra-short-word"), "apt");
  assert.equal(prepareTextForPhonemizer("Hello!", "sentence"), "Hello!");

  // 3) 'ow' eSpeak /oʊ/ hatası düzeltilir -> baskılı /ˈaːʊ./
  assert.deepEqual(
    refinePhonemesForTeaching("ow", "en-US", ["ˈ", "o", "ʊ"], "ultra-short-word"),
    ["ˈ", "a", "ː", "ʊ", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("ow", "en-GB", ["ˈ", "ə", "ʊ"], "ultra-short-word"),
    ["ˈ", "a", "ː", "ʊ", "."]
  );

  // 4) 'the' ve vurgusuz kısa kelimeler ('at', 'he', 'of', 'us') birincil vurgu kazanır
  assert.deepEqual(
    refinePhonemesForTeaching("the", "en-US", ["ð", "ə"], "ultra-short-word"),
    ["ð", "ˈ", "i", "ː", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("at", "en-US", ["æ", "t"], "ultra-short-word"),
    ["ˈ", "æ", "t", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("he", "en-US", ["h", "i", "ː"], "ultra-short-word"),
    ["h", "ˈ", "i", "ː", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("us", "en-US", ["ˌ", "ʌ", "s"], "ultra-short-word"),
    ["ˈ", "ʌ", "s", "."]
  );

  // Cümle içinde 'ow' geçse bile cümleye zorla override uygulanmaz
  const sentPhonemes = ["h", "i", "ː", " ", "s", "ˈ", "ɛ", "d", " ", "ˈ", "a", "ʊ", "."];
  assert.deepEqual(
    refinePhonemesForTeaching("He said ow.", "en-US", sentPhonemes, "sentence"),
    sentPhonemes
  );

  // 5) Fonem ID kodlaması (BOS/PAD/EOS çerçevesi + bilinmeyen sembol güvenli atlama)
  const sampleMap: Record<string, number[]> = {
    "^": [1],
    _: [0],
    $: [2],
    "ˈ": [120],
    a: [14],
    "ː": [122],
    "ʊ": [100],
    ".": [10],
  };
  assert.deepEqual(encodePhonemesToIds(["ˈ", "a", "ː", "ʊ", "."], sampleMap), [
    1, 0, 120, 0, 14, 0, 122, 0, 100, 0, 10, 0, 2,
  ]);
  assert.deepEqual(encodePhonemesToIds(["ˈ", "a", "UNKNOWN", "."], sampleMap), [
    1, 0, 120, 0, 14, 0, 10, 0, 2,
  ]);

  // 6) VITS süre ölçekleme (normal ve yavaş tıklamada doğal artış)
  const owNormal = planVitsScales({
    baseNoiseScale: 0.667,
    baseLengthScale: 1,
    baseNoiseW: 0.8,
    utteranceKind: "ultra-short-word",
    phonemeCount: 5,
    requestedRate: 1,
    lang: "en-US",
  });
  const owSlow = planVitsScales({
    baseNoiseScale: 0.667,
    baseLengthScale: 1,
    baseNoiseW: 0.8,
    utteranceKind: "ultra-short-word",
    phonemeCount: 5,
    requestedRate: SLOW_SPEAK_RATE,
    lang: "en-US",
  });
  const wordNormal = planVitsScales({
    baseNoiseScale: 0.667,
    baseLengthScale: 1,
    baseNoiseW: 0.8,
    utteranceKind: "word",
    phonemeCount: 8,
    requestedRate: 1,
    lang: "en-US",
  });
  const sentNormal = planVitsScales({
    baseNoiseScale: 0.667,
    baseLengthScale: 1,
    baseNoiseW: 0.8,
    utteranceKind: "sentence",
    phonemeCount: 40,
    requestedRate: 1,
    lang: "en-US",
  });
  assert.ok(owNormal.lengthScale >= 1.4, `ow normal lengthScale >= 1.4 olmalı: ${owNormal.lengthScale}`);
  assert.ok(owSlow.lengthScale > owNormal.lengthScale, "ow slow > ow normal olmalı");
  assert.ok(wordNormal.lengthScale > sentNormal.lengthScale, "tek kelime cümleden daha tane tane olmalı");
  assert.equal(sentNormal.lengthScale, 1);

  // 7) Cihaz Sesi (Web Speech API) kısa kelime planlaması
  const browserOwNormal = prepareBrowserSpeech("ow", "en-US", 1);
  assert.equal(browserOwNormal.text, "Ow!");
  assert.ok(browserOwNormal.rate <= 0.85);
  const browserOwSlow = prepareBrowserSpeech("ow", "en-US", SLOW_SPEAK_RATE);
  assert.equal(browserOwSlow.text, "Ow!");
  assert.ok(browserOwSlow.rate < browserOwNormal.rate);

  // 8) Stüdyo PCM mastering: baş/son sessizlik yastığı + RMS güçlendirme + kırpmasız WAV
  const sr = 22050;
  const voicedSamples = Math.round(0.25 * sr); // 250 ms hafif sesli sinüs dalgası
  const raw = new Float32Array(voicedSamples);
  for (let i = 0; i < voicedSamples; i += 1) {
    raw[i] = 0.08 * Math.sin((2 * Math.PI * 240 * i) / sr);
  }
  const mastered = masterPcmToWav(raw, sr);
  assert.equal(detectValidatedAudioMime(new Uint8Array(mastered.wavBuffer)), "audio/wav");
  assert.ok(mastered.appliedGain > 1.5, `Düşük sesli kısa kelime güçlendirilmeli: ${mastered.appliedGain}`);
  assert.ok(mastered.peakAfter <= 0.96, `Dijital kırpma olmamalı: ${mastered.peakAfter}`);
  assert.ok(
    mastered.totalDurationMs >= mastered.voicedDurationMs + 250,
    `Baş+son sessizlik yastığı (~270ms) eklenmeli: total=${mastered.totalDurationMs}, voiced=${mastered.voicedDurationMs}`
  );
});

test("audio-quiz: benzer sesli çeldiriciler, eşsesli elemesi, çok kelimeli kalıp eşleşmesi ve kuyruk kurulumu", () => {
  // 1) Fonetik anahtar & eşsesli (homophone) tespiti
  assert.equal(areEnglishHomophones("sea", "see"), true);
  assert.equal(areEnglishHomophones("write", "right"), true);
  assert.equal(areEnglishHomophones("owe", "oh"), true);
  assert.equal(areEnglishHomophones("wear", "where"), true);
  assert.equal(areEnglishHomophones("table", "cable"), false);
  assert.equal(toEnglishPhoneticKey("table").endsWith("bl"), true);
  assert.equal(toEnglishPhoneticKey("cable").endsWith("bl"), true);

  // 2) Gerçek 9.528 kelimelik sözlük üzerinde "table" testi
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const tableItem = fullBundle.items.find((i) => i.w.toLowerCase() === "table");
  assert.ok(tableItem, "'table' sözlükte bulunmalı");

  const tableQ = buildAudioQuizQuestion(tableItem, fullBundle.items, {
    difficulty: "similar",
    seed: 42,
  });
  assert.equal(tableQ.options.length, 4);
  assert.equal(tableQ.options[tableQ.correctIndex]?.item.id, tableItem.id);
  assert.equal(
    tableQ.options.filter((o) => o.isCorrect).length,
    1,
    "Tam olarak 1 doğru şık olmalı"
  );

  const uniqueOptionWords = new Set(tableQ.options.map((o) => o.item.w.toLowerCase()));
  assert.equal(uniqueOptionWords.size, 4, "4 seçenek benzersiz olmalı");

  const distractors = tableQ.options.filter((o) => !o.isCorrect);
  for (const d of distractors) {
    assert.ok(!d.item.w.includes(" "), `Tek kelime için tek kelime çeldirici beklenir: ${d.item.w}`);
    assert.ok(
      d.similarityScore >= 55,
      `'table' çeldiricisi güçlü ses/yazım benzerliğine sahip olmalı: ${d.item.w} (${d.similarityScore})`
    );
    assert.equal(areEnglishHomophones(tableItem.w, d.item.w), false);
  }

  // "table" vs "cable" veya "stable" benzerliği, ilgisiz "umbrella" benzerliğinden katbekat yüksek olmalı
  const cableItem = fullBundle.items.find((i) => i.w.toLowerCase() === "cable");
  const umbrellaItem = fullBundle.items.find((i) => i.w.toLowerCase() === "umbrella");
  if (cableItem && umbrellaItem) {
    assert.ok(
      scoreAudioDistractorSimilarity(tableItem, cableItem) >
        scoreAudioDistractorSimilarity(tableItem, umbrellaItem) + 35,
      "table-cable benzerliği table-umbrella benzerliğinden belirgin yüksek olmalı"
    );
  }

  // 3) Eşsesli (homophone) elemesi: "sea", "write", "hear" sorularında eşsesliler asla şık olmamalı
  for (const [targetWord, forbidden] of [
    ["sea", "see"],
    ["write", "right"],
    ["hear", "here"],
    ["wear", "where"],
  ] as const) {
    const item = fullBundle.items.find((i) => i.w.toLowerCase() === targetWord);
    if (!item) continue;
    for (const seed of [1, 17, 99, 2026]) {
      const q = buildAudioQuizQuestion(item, fullBundle.items, {
        difficulty: "similar",
        seed,
      });
      assert.equal(q.options.length, 4);
      assert.ok(
        !q.options.some((o) => o.item.w.toLowerCase() === forbidden),
        `${targetWord} sorusunda eşsesli '${forbidden}' şık olarak çıkmamalı`
      );
    }
  }

  // 4) Çok kelimeli phrasal verb sorusunda tüm çeldiriciler çok kelimeli olmalı
  const pvItem = fullBundle.items.find((i) => i.t === "PV" && i.w.includes(" "));
  assert.ok(pvItem, "PV çok kelimeli kayıt bulunmalı");
  const pvQ = buildAudioQuizQuestion(pvItem, fullBundle.items, {
    difficulty: "similar",
    seed: 101,
  });
  assert.equal(pvQ.options.length, 4);
  for (const opt of pvQ.options) {
    assert.ok(opt.item.w.includes(" "), `Çok kelimeli soru için çok kelimeli şık: ${opt.item.w}`);
  }

  // 5) Karışık (mixed) mod ve kuyruk kurulumu (QUICK / B2 / WEAK / 10 / 20 / 0)
  const quick10 = buildAudioQuizQueue(fullBundle, {}, "QUICK", 10, 7);
  assert.equal(quick10.length, 10);
  assert.ok(
    quick10.every((i) => ["A1", "A2", "B1", "B2"].includes(i.t)),
    "QUICK kuyruğu A1-B2 aralığından gelmeli"
  );

  const b2Unlimited = buildAudioQuizQueue(fullBundle, {}, "B2", 0, 7);
  assert.equal(b2Unlimited.length, fullBundle.counts.B2);

  const weakQueue = buildAudioQuizQueue(
    fullBundle,
    {
      [tableItem.id]: { id: tableItem.id, status: "bilmiyorum", updatedAt: BASE_TIME },
    },
    "WEAK",
    20,
    7
  );
  assert.equal(weakQueue.length, 1);
  assert.equal(weakQueue[0]?.id, tableItem.id);
});

test("speech-pronunciation (9.528 tam sözlük denetimi): apt/kısaltma tuzağı, slash/dilbilgisi temizliği, POS homograph ve Türkçe okuma", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  assert.equal(fullBundle.items.length, 9700);

  // 1) "apt" ve tüm kısaltma riskli kısa kelimelerde sonuna ASLA yapay nokta eklenmemeli
  for (const risky of [
    "apt",
    "fig",
    "art",
    "no",
    "sun",
    "sat",
    "wed",
    "min",
    "sec",
    "in",
    "pop",
    "pro",
    "pub",
    "vet",
    "vol",
    "cap",
    "col",
  ]) {
    const kind = classifyUtterance(risky);
    assert.equal(
      prepareTextForPhonemizer(risky, kind, "en-US"),
      risky,
      `Piper girişi '${risky}' sonuna nokta almamalı`
    );
    assert.equal(
      prepareBrowserSpeech(risky, "en-US", 1).text,
      risky,
      `Cihaz Sesi girişi '${risky}' sonuna nokta almamalı`
    );
  }

  // "apt" fonem override'ı kesinlikle /ˈæpt./ (US) ve /ˈapt./ (GB) olmalı ("apartment" değil)
  assert.deepEqual(
    refinePhonemesForTeaching("apt", "en-US", ["ˈ", "æ", "p", "t"], "ultra-short-word", "sıfat"),
    ["ˈ", "æ", "p", "t", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("apt", "en-GB", ["ˈ", "a", "p", "t"], "ultra-short-word", "sıfat"),
    ["ˈ", "a", "p", "t", "."]
  );

  // 2) Özel slash / unvan / aksan seçimi ve dilbilgisi kalıpları
  assert.equal(prepareLexiconTextForSpeech("a.m./A.M./am/AM", "en-US"), "A.M.");
  assert.equal(prepareLexiconTextForSpeech("p.m./P.M./pm/PM", "en-US"), "P.M.");
  assert.equal(classifyUtterance("A.M."), "ultra-short-word");
  assert.equal(prepareLexiconTextForSpeech("Mr./Mr", "en-US"), "Mister");
  assert.equal(prepareLexiconTextForSpeech("Mrs./Mrs", "en-US"), "Missus");
  assert.equal(prepareLexiconTextForSpeech("Ms./Ms", "en-US"), "Miz");
  assert.equal(prepareLexiconTextForSpeech("doctor/Dr./Dr", "en-US"), "doctor");
  assert.equal(prepareLexiconTextForSpeech("OK/okay", "en-US"), "okay");
  assert.equal(prepareLexiconTextForSpeech("color/colour", "en-US"), "color");
  assert.equal(prepareLexiconTextForSpeech("color/colour", "en-GB"), "colour");
  assert.equal(prepareLexiconTextForSpeech("aluminum/aluminium", "en-US"), "aluminum");
  assert.equal(prepareLexiconTextForSpeech("aluminum/aluminium", "en-GB"), "aluminium");
  assert.equal(prepareLexiconTextForSpeech("math/maths", "en-US"), "math");
  assert.equal(prepareLexiconTextForSpeech("math/maths", "en-GB"), "maths");
  assert.equal(
    prepareLexiconTextForSpeech("driver's license/driving licence", "en-GB"),
    "driving licence"
  );
  assert.equal(prepareLexiconTextForSpeech("cafe/café", "en-US"), "café");
  assert.equal(prepareLexiconTextForSpeech("wornout/worn out/worn-out", "en-US"), "worn out");
  assert.equal(prepareLexiconTextForSpeech("can't help + -ing", "en-US"), "can't help doing");
  assert.equal(prepareLexiconTextForSpeech("decide to + fiil", "en-US"), "decide to do something");
  assert.equal(prepareLexiconTextForSpeech("explain (something) to (someone)", "en-US"), "explain something to someone");
  assert.equal(prepareLexiconTextForSpeech("whether ... or", "en-US"), "whether, or");
  assert.equal(prepareLexiconTextForSpeech("used to vs be used to", "en-US"), "used to, versus, be used to");
  assert.equal(prepareLexiconTextForSpeech("want + isim vs want to + fiil", "en-US"), "want something, or want to do something");
  assert.equal(prepareBrowserSpeech("'m", "en-US", 1).text, "am");
  assert.equal(prepareBrowserSpeech("'re", "en-US", 1).text, "are");
  assert.equal(prepareBrowserSpeech("'s", "en-US", 1).text, "is");

  // Örnek cümledeki "Ms." eSpeak için "Miz" olmalı
  assert.equal(
    prepareTextForPhonemizer("Ms. Rivera explained the schedule.", "sentence", "en-US"),
    "Miz Rivera explained the schedule."
  );

  // 3) Sözcük türüne göre telaffuzu değişen (POS-aware) eşyazımlı kelimeler
  assert.deepEqual(
    refinePhonemesForTeaching("live", "en-US", ["l", "ˈ", "a", "ɪ", "v"], "word", "fiil"),
    ["l", "ˈ", "ɪ", "v", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("use", "en-US", ["j", "ˈ", "u", "ː", "s"], "ultra-short-word", "fiil"),
    ["j", "ˈ", "u", "ː", "z", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("close", "en-US", ["k", "l", "ˈ", "o", "ʊ", "s"], "word", "fiil"),
    ["k", "l", "ˈ", "o", "ʊ", "z", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("close", "en-US", ["k", "l", "ˈ", "o", "ʊ", "s"], "word", "sıfat"),
    ["k", "l", "ˈ", "o", "ʊ", "s", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("record", "en-US", ["ɹ", "ˈ", "ɛ", "k", "ɚ", "d"], "word", "fiil"),
    ["ɹ", "ɪ", "k", "ˈ", "ɔ", "ː", "ɹ", "d", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("convict", "en-US", ["k", "ˈ", "ɑ", "ː", "n", "v", "ɪ", "k", "t"], "word", "fiil / isim"),
    ["k", "ə", "n", "v", "ˈ", "ɪ", "k", "t", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("refund", "en-US", ["ɹ", "ᵻ", "f", "ˈ", "ʌ", "n", "d"], "word", "isim"),
    ["ɹ", "ˈ", "i", "ː", "f", "ʌ", "n", "d", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("duplicate", "en-US", ["d", "ˈ", "u", "ː", "p", "l", "ᵻ", "k", "ˌ", "e", "ɪ", "t"], "word", "isim"),
    ["d", "ˈ", "u", "ː", "p", "l", "ɪ", "k", "ə", "t", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("digest", "en-US", ["d", "a", "ɪ", "d", "ʒ", "ˈ", "ɛ", "s", "t"], "word", "isim"),
    ["d", "ˈ", "a", "ɪ", "d", "ʒ", "ɛ", "s", "t", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("than", "en-US", ["ð", "ɐ", "n"], "word", "bağlaç"),
    ["ð", "ˈ", "æ", "n", "."]
  );
  assert.deepEqual(
    refinePhonemesForTeaching("gonna", "en-US", ["ɡ", "ˌ", "ə", "n", "ə"], "word", "kısaltma"),
    ["ɡ", "ˈ", "ɑ", "ː", "n", "ə", "."]
  );

  // 4) 9.528 kelimenin TAMAMINI her iki aksan ve her iki motor için doğrula
  const turkishMetaWordRe = /\b(?:fiil|isim|cümle|şey|yalın|olumlu)\b/i;
  for (const item of fullBundle.items) {
    for (const lang of ["en-US", "en-GB"] as const) {
      const phonText = prepareTextForPhonemizer(
        item.w,
        classifyUtterance(item.w),
        lang
      );
      const browserPlan = prepareBrowserSpeech(item.w, lang, 1);

      for (const [label, out] of [
        ["Piper", phonText],
        ["Cihaz", browserPlan.text],
      ] as const) {
        assert.ok(out.length > 0, `${item.id} (${item.w}) ${label} boş metin üretti`);
        assert.ok(!out.includes("/"), `${item.id} (${item.w}) ${label} slash içeriyor: ${out}`);
        assert.ok(!out.includes("+"), `${item.id} (${item.w}) ${label} '+' içeriyor: ${out}`);
        assert.ok(!/[()]/.test(out), `${item.id} (${item.w}) ${label} parantez içeriyor: ${out}`);
        assert.ok(!/\.{3}|…/.test(out), `${item.id} (${item.w}) ${label} üç nokta içeriyor: ${out}`);
        assert.ok(
          !turkishMetaWordRe.test(out),
          `${item.id} (${item.w}) ${label} Türkçe dilbilgisi etiketi içeriyor: ${out}`
        );
        // Standart US noktalı kısaltmalar (A.M., P.M., Mr., Mrs., Ms.) dışında tek kelimelik başlık yapay nokta almamalı
        if (
          !out.includes(" ") &&
          !["A.M.", "P.M.", "Mr.", "Mrs.", "Ms."].includes(out)
        ) {
          assert.ok(
            !out.endsWith("."),
            `${item.id} (${item.w}) ${label} yapay nokta içeriyor: ${out}`
          );
        }
      }
    }

    // 5) 9.528 Türkçe anlamın TAMAMI dinleme modu için temiz ve okunabilir olmalı
    const trSpoken = formatTurkishMeaningForSpeech(item.tr);
    assert.ok(trSpoken.length > 0, `${item.id} (${item.w}) Türkçe anlam okuma metni boş: ${item.tr}`);
    assert.ok(!/[()→←…]|\.\.\./.test(trSpoken), `${item.id} Türkçe okuma kirli karakter içeriyor: ${trSpoken}`);
    assert.ok(!/\b(?:vb|vs)\./i.test(trSpoken), `${item.id} Türkçe kısaltma açılmamış: ${trSpoken}`);
  }
});

test("motion physics: kart çıkış yörüngesi, geri alma dönüşü, deste derinliği ve yönlü ekran geçişleri", () => {
  // 1) Düğme ile geçiş (X / ✓) ışınlanma hissini önleyen ağırlıklı parabolik yörünge üretir
  const rightBtn = computeCardExitTrajectory({
    direction: 1,
    startX: 0,
    cardWidth: 360,
    mode: "button",
  });
  const leftBtn = computeCardExitTrajectory({
    direction: -1,
    startX: 0,
    cardWidth: 360,
    mode: "button",
  });
  assert.ok(rightBtn.targetX >= 460);
  assert.equal(leftBtn.targetX, -rightBtn.targetX);
  assert.equal(leftBtn.targetRotate, -rightBtn.targetRotate);
  assert.ok(rightBtn.peakY < 0, "Buton atışında hafif yukarı kalkış olmalı");
  assert.ok(rightBtn.endY > 0, "Buton atışında doğal aşağı düşüş yayı olmalı");
  assert.ok(
    rightBtn.duration >= 0.34 && rightBtn.duration <= 0.44,
    `Okunabilir geçiş süresi bekleniyordu: ${rightBtn.duration}`
  );
  assert.deepEqual(rightBtn.opacityKeyframes, [1, 0.95, 0]);
  assert.ok(rightBtn.opacityTimes[1] >= 0.5, "Kart yolun yarısından önce görünmez olmamalı");

  // 2) Sürükleme bırakıldığında yüksek hız daha seri çıkış verir ama asla anlık sıçrama yapmaz
  const slowDrag = computeCardExitTrajectory({
    direction: 1,
    startX: 110,
    releaseVelocityX: 120,
    cardWidth: 360,
    mode: "drag",
  });
  const fastFlick = computeCardExitTrajectory({
    direction: 1,
    startX: 180,
    releaseVelocityX: 1400,
    cardWidth: 360,
    mode: "drag",
  });
  assert.ok(fastFlick.duration < slowDrag.duration);
  assert.ok(fastFlick.duration >= 0.22);
  assert.ok(fastFlick.targetRotate > slowDrag.targetRotate);

  // 3) Dinleme modu yumuşak ve sakin kayma üretir
  const listenExit = computeCardExitTrajectory({
    direction: -1,
    startX: 0,
    cardWidth: 360,
    mode: "listening",
  });
  assert.ok(listenExit.targetX < 0 && Math.abs(listenExit.targetX) < 200);
  assert.ok(Math.abs(listenExit.targetRotate) <= 5);

  // 4) Azaltılmış hareket (prefers-reduced-motion) minimal kayma ve sıfır dönme verir
  const reduced = computeCardExitTrajectory({
    direction: 1,
    startX: 0,
    cardWidth: 360,
    mode: "button",
    reducedMotion: true,
  });
  assert.equal(reduced.targetRotate, 0);
  assert.equal(reduced.peakY, 0);
  assert.equal(reduced.endY, 0);
  assert.ok(reduced.duration <= 0.16);

  // 5) Undo girişi kartın çıktığı yönden simetrik biçimde geri döner
  const undoRight = computeCardUndoEntry(1, 380, false);
  const undoLeft = computeCardUndoEntry(-1, 380, false);
  assert.ok(undoRight.x > 0 && undoRight.rotate > 0);
  assert.equal(undoLeft.x, -undoRight.x);
  assert.equal(undoLeft.rotate, -undoRight.rotate);
  const undoReduced = computeCardUndoEntry(1, 380, true);
  assert.equal(undoReduced.rotate, 0);
  assert.equal(undoReduced.y, 0);

  // 6) Deste derinlik interpolasyonu sürükleme ilerledikçe (0 → 1) üst slota monoton yaklaşır
  const slot1Idle = computeStackSlotPose(1, 0);
  const slot1Half = computeStackSlotPose(1, 0.5);
  const slot1Full = computeStackSlotPose(1, 1);
  assert.ok(slot1Idle.scale < slot1Half.scale && slot1Half.scale < slot1Full.scale);
  assert.equal(slot1Full.scale, 1);
  assert.equal(slot1Full.y, 0);
  assert.equal(slot1Full.opacity, 1);

  const slot2Full = computeStackSlotPose(2, 1);
  assert.deepEqual(slot2Full, slot1Idle);

  // 7) Ekran geçişleri ileri (+1) ve geri (-1) navigasyonda ters yatay yön verir
  const forward = computeScreenTransitionVariants(1);
  const backward = computeScreenTransitionVariants(-1);
  assert.ok(forward.initial.x > 0 && forward.exit.x < 0);
  assert.ok(backward.initial.x < 0 && backward.exit.x > 0);
  assert.equal(forward.animate.x, 0);
  assert.equal(backward.animate.x, 0);
});

test("sentence-tracker: önemli kelime renklendirme, hece ağırlıklı zaman çizelgesi, diyalog ofseti ve ayar normalizasyonu", () => {
  // 1) Hece ve ağırlık tahmini uzun içerik kelimelerine işlev kelimelerinden belirgin biçimde fazla süre verir
  assert.equal(estimateEnglishSyllables("the"), 1);
  assert.ok(estimateEnglishSyllables("acrobatics") >= 4);
  assert.ok(estimateEnglishSyllables("contemporary") >= 4);
  assert.ok(
    estimateEnglishWordWeight("contemporary") > estimateEnglishWordWeight("the") * 2
  );
  assert.ok(
    estimateEnglishWordWeight("acrobatics") > estimateEnglishWordWeight("of") * 2
  );

  // 2) Zaman çizelgesi tokenizeTextChunk ile birebir aynı kelime indekslerini ve monoton zaman aralıklarını üretir
  const sample =
    "Aerial acrobatics have become the centerpiece of many contemporary stage productions.";
  const wordCount = tokenizeTextChunk(sample, false).filter((t) => t.isWord).length;
  const timeline = buildSentenceWordTimeline(sample, {
    totalDurationMs: 4200,
    leadSilenceMs: 95,
    tailSilenceMs: 175,
  });

  assert.equal(timeline.words.length, wordCount);
  assert.equal(timeline.words[0].text, "Aerial");
  assert.equal(timeline.words[1].text, "acrobatics");
  assert.equal(timeline.words[timeline.words.length - 1].text, "productions");

  for (let i = 0; i < timeline.words.length; i += 1) {
    const w = timeline.words[i];
    assert.equal(w.wordIndex, i);
    assert.equal(sample.slice(w.charStart, w.charEnd), w.text);
    assert.ok(w.endMs > w.startMs);
    if (i > 0) {
      assert.ok(w.startMs >= timeline.words[i - 1].endMs - 1);
    }
  }

  // Uzun kelime ('contemporary') kısa işlev kelimesinden ('the') daha uzun aralık almalı
  const theSpan = timeline.words.find((w) => w.text === "the");
  const contempSpan = timeline.words.find((w) => w.text === "contemporary");
  assert.ok(theSpan && contempSpan);
  assert.ok(
    contempSpan.endMs - contempSpan.startMs >
      (theSpan.endMs - theSpan.startMs) * 2
  );

  // 3) Zaman ve karakter konumundan aktif kelime eşleme
  const atStart = findActiveWordAtTime(timeline, 20);
  assert.equal(atStart.activeWordIndex, 0);
  assert.ok(atStart.progress > 0 && atStart.progress <= 0.1);

  const midContemp = Math.round((contempSpan.startMs + contempSpan.endMs) / 2);
  const atContemp = findActiveWordAtTime(timeline, midContemp);
  assert.equal(atContemp.activeWordIndex, contempSpan.wordIndex);

  const atEnd = findActiveWordAtTime(timeline, 9999);
  assert.equal(atEnd.activeWordIndex, timeline.words.length - 1);
  assert.equal(atEnd.progress, 1);

  const byChar = findWordIndexByCharOffset(timeline, contempSpan.charStart + 2);
  assert.equal(byChar.activeWordIndex, contempSpan.wordIndex);
  assert.ok(byChar.progress > 0.5 && byChar.progress <= 1);

  // 4) Hız yavaşladıkça tahmini okuma süresi uzar
  const normalDur = estimateSentenceDurationMs(sample, 1);
  const slowDur = estimateSentenceDurationMs(sample, 0.68);
  assert.ok(slowDur > normalDur * 1.35);

  // 5) Önemli kelime renk ataması: hedef kelime 'target', işlev kelimeleri 'function', ardışık önemli kelimeler farklı tonlarda
  assert.equal(isImportantContentWord("the"), false);
  assert.equal(isImportantContentWord("have"), false);
  assert.equal(isImportantContentWord("don't"), true);
  assert.equal(isImportantContentWord("acrobatics"), true);

  const analyzed = analyzeSentenceChunks(sample, null, {
    targetWord: "acrobatics",
  });
  const tones = assignImportantWordTones(analyzed.tokens, analyzed.chunks);

  const wordTokens = analyzed.tokens.filter((t) => t.isWord);
  const targetTok = wordTokens.find((t) => t.text === "acrobatics");
  const theTok = wordTokens.find((t) => t.text === "the");
  const stageTok = wordTokens.find((t) => t.text === "stage");
  const prodTok = wordTokens.find((t) => t.text === "productions");
  assert.ok(targetTok && theTok && stageTok && prodTok);

  assert.equal(tones.get(targetTok.wordIndex)?.role, "target");
  assert.equal(tones.get(theTok.wordIndex)?.role, "function");
  assert.equal(tones.get(stageTok.wordIndex)?.role, "important");
  assert.equal(tones.get(prodTok.wordIndex)?.role, "important");
  assert.notEqual(
    tones.get(stageTok.wordIndex)?.tone,
    tones.get(prodTok.wordIndex)?.tone,
    "Ardışık önemli kelimeler aynı rengi almamalı"
  );

  // 6) Mini diyalog ofsetleri ve kelime okuma durumu (idle/spoken/active/upcoming)
  const turnRanges = computeDialogueTurnWordOffsets([
    { en: "Did you catch the show?" },
    { en: "Yes, the aerial acrobatics were stunning." },
  ]);
  assert.equal(turnRanges.length, 2);
  assert.equal(turnRanges[0].startWordIndex, 0);
  assert.equal(turnRanges[0].wordCount, 5);
  assert.equal(turnRanges[0].endWordIndex, 4);
  assert.equal(turnRanges[1].startWordIndex, 5);
  assert.equal(turnRanges[1].wordCount, 6);
  assert.equal(turnRanges[1].endWordIndex, 10);

  assert.equal(resolveWordReadingState(2, null), "idle");
  assert.equal(resolveWordReadingState(1, 3), "spoken");
  assert.equal(resolveWordReadingState(3, 3), "active");
  assert.equal(resolveWordReadingState(5, 3), "upcoming");

  // 7) sentenceReadingMode ayar normalizasyonu
  assert.equal(DEFAULT_ENGLISH_SETTINGS.sentenceReadingMode, "color-sync");
  assert.equal(normalizeSettings({}).sentenceReadingMode, "color-sync");
  assert.equal(
    normalizeSettings({ sentenceReadingMode: "sync-only" }).sentenceReadingMode,
    "sync-only"
  );
  assert.equal(
    normalizeSettings({ sentenceReadingMode: "off" }).sentenceReadingMode,
    "off"
  );
  assert.equal(
    normalizeSettings({
      sentenceReadingMode: "invalid" as unknown as "off",
    }).sentenceReadingMode,
    "color-sync"
  );
});

test("turkish-alignment: seçilen İngilizce kelime ve kalıpların Türkçe karşılıklarını kusursuz eşleştirir", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // 1) Türkçe küçük harf (İ->i, I->ı) ve tokenizasyon
  assert.equal(normalizeTurkish("İSTANBUL IŞIK"), "istanbul ışık");
  const trToks = tokenizeTurkishSentence(
    "Yenilenen tiyatro ön sıradan üst balkona kadar akustik açıdan dengelidir."
  ).filter((t) => t.isWord);
  assert.equal(trToks.length, 10);
  assert.equal(trToks[0].text, "Yenilenen");
  assert.equal(trToks[1].text, "tiyatro");

  // 2) Ek zinciri doğrulayıcı: gerçek çekimleri kabul, sahte önek çakışmalarını reddet
  assert.equal(
    isValidTurkishSuffixChain("sıra", "dan", {
      isVerb: false,
      allowDerivational: true,
    }),
    true
  );
  assert.equal(
    isValidTurkishSuffixChain("yenile", "nen", {
      isVerb: true,
      allowDerivational: true,
    }),
    true
  );
  assert.equal(
    isValidTurkishSuffixChain("el", "ektrik", {
      isVerb: false,
      allowDerivational: false,
    }),
    false
  );
  assert.equal(
    isValidTurkishSuffixChain("ara", "ba", {
      isVerb: false,
      allowDerivational: true,
    }),
    false
  );
  assert.equal(
    isValidTurkishSuffixChain("al", "tın", {
      isVerb: true,
      allowDerivational: false,
    }),
    false
  );
  assert.equal(
    isValidTurkishSuffixChain("ön", "ce", {
      isVerb: false,
      allowDerivational: false,
    }),
    false
  );

  // 3) C1 #6 "acoustically" kartındaki TÜM 8 içerik kelimesi birebir eşleşmeli
  const acousticallyItem = fullBundle.items.find(
    (it) => it.t === "C1" && it.w === "acoustically"
  );
  assert.ok(acousticallyItem && acousticallyItem.ex && acousticallyItem.ext);

  const c1Expected: Record<string, string> = {
    renovated: "Yenilenen",
    theater: "tiyatro",
    acoustically: "akustik açıdan",
    balanced: "dengelidir",
    front: "ön",
    row: "sıradan",
    upper: "üst",
    balcony: "balkona",
  };

  const c1Analyzed = analyzeSentenceChunks(acousticallyItem.ex, fullBundle, {
    targetWord: acousticallyItem.w,
    contextItem: acousticallyItem,
  });

  for (const [enWord, expectedTr] of Object.entries(c1Expected)) {
    const tok = c1Analyzed.tokens.find(
      (t) => t.isWord && t.text.toLowerCase() === enWord
    );
    assert.ok(tok, `Token bulunamadı: ${enWord}`);
    const lookupRes = lookupEnglishWord(tok.text, fullBundle, {
      sentence: acousticallyItem.ex,
      wordIndex: tok.wordIndex,
      isHighlighted: tok.isHighlighted,
      contextItem: acousticallyItem,
    });
    const aligned = alignSelectionToTurkish({
      turkish: acousticallyItem.ext,
      result: lookupRes,
      bundle: fullBundle,
      englishSentence: acousticallyItem.ex,
      wordIndex: tok.wordIndex,
      isHighlighted: tok.isHighlighted,
      contextItem: acousticallyItem,
    });
    assert.equal(
      aligned.matchedPhrase,
      expectedTr,
      `C1 acoustically: "${enWord}" için "${expectedTr}" bekleniyordu, gelen: "${aligned.matchedPhrase ?? ""}"`
    );
  }

  // "the" saf dilbilgisi tanımlığı yanlışlıkla hiçbir Türkçe kelimeyi boyamamalı
  const theLookup = lookupEnglishWord("The", fullBundle, {
    sentence: acousticallyItem.ex,
    wordIndex: 0,
  });
  const theAligned = alignSelectionToTurkish({
    turkish: acousticallyItem.ext,
    result: theLookup,
    bundle: fullBundle,
    englishSentence: acousticallyItem.ex,
    wordIndex: 0,
  });
  assert.deepEqual(theAligned.matchedWordIndices, []);

  // 4) C2 "acrobatics" cümlesinde çok kelimeli Türkçe karşılıklar + yapım eki + cognate
  const c2En =
    "Aerial acrobatics have become the centerpiece of many contemporary stage productions.";
  const c2Tr =
    "Hava akrobasisi, pek çok çağdaş sahne yapımının odak noktası haline geldi.";
  const c2Item = fullBundle.items.find(
    (it) => it.t === "C2" && it.w === "acrobatics"
  );
  assert.ok(c2Item);

  const c2Expected: Record<string, string> = {
    aerial: "Hava",
    acrobatics: "akrobasisi",
    become: "haline geldi",
    centerpiece: "odak noktası",
    many: "pek çok",
    contemporary: "çağdaş",
    stage: "sahne",
    productions: "yapımının",
  };
  const c2Analyzed = analyzeSentenceChunks(c2En, fullBundle, {
    targetWord: "acrobatics",
    contextItem: c2Item,
  });
  for (const [enWord, expectedTr] of Object.entries(c2Expected)) {
    const tok = c2Analyzed.tokens.find(
      (t) => t.isWord && t.text.toLowerCase() === enWord
    );
    assert.ok(tok, `C2 token bulunamadı: ${enWord}`);
    const lookupRes = lookupEnglishWord(tok.text, fullBundle, {
      sentence: c2En,
      wordIndex: tok.wordIndex,
      isHighlighted: tok.isHighlighted,
      contextItem: c2Item,
    });
    const aligned = alignSelectionToTurkish({
      turkish: c2Tr,
      result: lookupRes,
      bundle: fullBundle,
      englishSentence: c2En,
      wordIndex: tok.wordIndex,
      isHighlighted: tok.isHighlighted,
      contextItem: c2Item,
    });
    assert.equal(
      aligned.matchedPhrase,
      expectedTr,
      `C2 acrobatics: "${enWord}" için "${expectedTr}" bekleniyordu, gelen: "${aligned.matchedPhrase ?? ""}"`
    );
  }

  // 5) Ünsüz yumuşaması (kitap->kitabı, ağaç->ağacı, sokak->sokağa), ünlü düşmesi (şehir->şehri, fikir->fikrini), ünlü daralması (beklemek->bekliyor)
  const morphCases: Array<{
    en: string;
    enSentence: string;
    trSentence: string;
    expected: string;
  }> = [
    {
      en: "book",
      enSentence: "She closed the book quietly.",
      trSentence: "Kitabı sessizce kapattı.",
      expected: "Kitabı",
    },
    {
      en: "tree",
      enSentence: "Lightning struck the old tree.",
      trSentence: "Yıldırım yaşlı ağacı vurdu.",
      expected: "ağacı",
    },
    {
      en: "street",
      enSentence: "He ran out into the street.",
      trSentence: "Koşarak sokağa çıktı.",
      expected: "sokağa",
    },
    {
      en: "city",
      enSentence: "They explored the city at dawn.",
      trSentence: "Şafakta şehri keşfettiler.",
      expected: "şehri",
    },
    {
      en: "idea",
      enSentence: "She changed her idea quickly.",
      trSentence: "Fikrini hızla değiştirdi.",
      expected: "Fikrini",
    },
    {
      en: "waiting",
      enSentence: "Everyone is waiting outside.",
      trSentence: "Herkes dışarıda bekliyor.",
      expected: "bekliyor",
    },
  ];

  for (const mc of morphCases) {
    const res = lookupEnglishWord(mc.en, fullBundle, {
      sentence: mc.enSentence,
    });
    const aligned = alignSelectionToTurkish({
      turkish: mc.trSentence,
      result: res,
      bundle: fullBundle,
      englishSentence: mc.enSentence,
    });
    assert.equal(
      aligned.matchedPhrase,
      mc.expected,
      `Morfoloji testi (${mc.en}): "${mc.expected}" bekleniyordu, gelen: "${aligned.matchedPhrase ?? ""}"`
    );
  }

  // 6) Çok kelimeli deyimsel fiil (phrasal verb) eşleşmesi
  const pvEn = "She never gave up on her dream.";
  const pvTr = "Hayalinden asla vazgeçmedi.";
  const pvAnalyzed = analyzeSentenceChunks(pvEn, fullBundle, {
    targetWord: "give up",
  });
  const pvChunk = Array.from(pvAnalyzed.chunks.values()).find((c) =>
    c.canonical.startsWith("give up")
  );
  assert.ok(pvChunk, "give up kalıbı yakalanmalı");
  const pvLookup = lookupPhraseChunk(pvChunk, fullBundle, pvEn);
  const pvAligned = alignSelectionToTurkish({
    turkish: pvTr,
    result: pvLookup,
    bundle: fullBundle,
    englishSentence: pvEn,
    chunk: pvChunk,
  });
  assert.equal(pvAligned.matchedPhrase, "vazgeçmedi");

  // 7) Sahte pozitif koruması: cümlede ilgisiz kelime ("el" vs "elektrik", "hand" yokken)
  const handRes = lookupEnglishWord("hand", fullBundle, {
    sentence: "Raise your hand.",
  });
  const falseGuard = alignSelectionToTurkish({
    turkish: "Elektrik kesintisi yarın sürecek.",
    result: handRes,
    bundle: fullBundle,
  });
  assert.deepEqual(
    falseGuard.matchedWordIndices,
    [],
    "'el' kökü 'Elektrik' kelimesiyle asla eşleşmemeli"
  );

  // 8) B2 "retirement" (kullanıcı bildirimi): woodworking -> "ahşap işleri" ve cümledeki TÜM içerik kelimeleri
  const retirementItem = fullBundle.items.find(
    (it) => it.t === "B2" && it.w === "retirement"
  );
  assert.ok(retirementItem && retirementItem.ex && retirementItem.ext);
  const retAnalyzed = analyzeSentenceChunks(retirementItem.ex, fullBundle, {
    targetWord: retirementItem.w,
    contextItem: retirementItem,
  });
  const retExpected: Record<string, string> = {
    shortly: "kısa süre",
    after: "sonra",
    retirement: "emekli",
    civil: "İnşaat",
    engineering: "mühendisliğinden",
    opened: "açtı",
    a: "bir",
    community: "mahalle",
    woodworking: "ahşap işleri",
    studio: "atölyesi",
  };
  for (const [enWord, expectedTr] of Object.entries(retExpected)) {
    const tok = retAnalyzed.tokens.find(
      (t) => t.isWord && t.text.toLowerCase() === enWord
    );
    assert.ok(tok, `B2 retirement token bulunamadı: ${enWord}`);
    const lookupRes = lookupEnglishWord(tok.text, fullBundle, {
      sentence: retirementItem.ex,
      wordIndex: tok.wordIndex,
      isHighlighted: tok.isHighlighted,
      contextItem: retirementItem,
    });
    const aligned = alignSelectionToTurkish({
      turkish: retirementItem.ext,
      result: lookupRes,
      bundle: fullBundle,
      englishSentence: retirementItem.ex,
      wordIndex: tok.wordIndex,
      isHighlighted: tok.isHighlighted,
      contextItem: retirementItem,
    });
    assert.equal(
      aligned.matchedPhrase,
      expectedTr,
      `B2 retirement: "${enWord}" için "${expectedTr}" bekleniyordu, gelen: "${aligned.matchedPhrase ?? ""}"`
    );
  }

  // 9) 3 Turlu Denetim: çakışma engelleme, iyelik-yapım sırası, kısaltma/zamir koruması ve çoklu senaryolar
  const precisionCases: Array<{
    en: string;
    enSentence: string;
    trSentence: string;
    wordIndex: number;
    expected: string;
  }> = [
    {
      en: "runway",
      enSentence: "The plane taxied slowly onto the wet runway and waited for takeoff clearance.",
      trSentence: "Uçak ıslak piste doğru yavaşça ilerledi ve kalkış iznini bekledi.",
      wordIndex: 7,
      expected: "piste",
    },
    {
      en: "questioning",
      enSentence: "He is questioning who is responsible.",
      trSentence: "Kimin sorumlu olduğunu sorguluyor.",
      wordIndex: 2,
      expected: "",
    },
    {
      en: "erasing",
      enSentence: "Translating idiomatically without erasing the original tone.",
      trSentence: "Özgün tonu silmeden dilin deyimsel yapısına uygun çevirmek.",
      wordIndex: 3,
      expected: "silmeden",
    },
    {
      en: "throw",
      enSentence: "Where should we throw empty plastic bottles for recycling?",
      trSentence: "Boş plastik şişeleri geri dönüşüm için nereye atmalıyız?",
      wordIndex: 3,
      expected: "atmalıyız",
    },
    {
      en: "this",
      enSentence: "Excuse me, is this your umbrella?",
      trSentence: "Affedersiniz, bu sizin şemsiyeniz mi?",
      wordIndex: 3,
      expected: "bu",
    },
    {
      en: "B",
      enSentence: "A security guard showed us the way to Gate B.",
      trSentence: "Bir güvenlik görevlisi bize B Kapısı'nın yolunu gösterdi.",
      wordIndex: 9,
      expected: "B",
    },
    {
      en: "favorite",
      enSentence: "My favorite show starts at nine tonight.",
      trSentence: "En sevdiğim dizi bu akşam dokuzda başlıyor.",
      wordIndex: 1,
      expected: "En sevdiğim",
    },
    {
      en: "airport",
      enSentence: "There was a short line at passport control in the airport.",
      trSentence: "Havaalanında pasaport kontrolünde kısa bir sıra vardı.",
      wordIndex: 10,
      expected: "Havaalanında",
    },
    {
      en: "Don't",
      enSentence: "Don't worry if you make a mistake; just keep talking.",
      trSentence: "Hata yaparsan endişelenme; sadece konuşmaya devam et.",
      wordIndex: 0,
      expected: "",
    },
    {
      en: "check",
      enSentence: "Where did Sarah put the spare key? Check the kitchen drawer.",
      trSentence: "Sarah yedek anahtarı nereye koydu? Mutfak çekmecesine bak.",
      wordIndex: 7,
      expected: "",
    },
  ];

  for (const pc of precisionCases) {
    const res = lookupEnglishWord(pc.en, fullBundle, {
      sentence: pc.enSentence,
      wordIndex: pc.wordIndex,
    });
    const aligned = alignSelectionToTurkish({
      turkish: pc.trSentence,
      result: res,
      bundle: fullBundle,
      englishSentence: pc.enSentence,
      wordIndex: pc.wordIndex,
    });
    assert.equal(
      aligned.matchedPhrase ?? "",
      pc.expected,
      `Hassasiyet/çakışma testi (${pc.en}): "${pc.expected}" bekleniyordu, gelen: "${aligned.matchedPhrase ?? ""}"`
    );
  }

  // word-lookup düzeltmeleri: "ones" != "on", "tied" -> "tie", "erasing" != "era + sing"
  assert.notEqual(lookupEnglishWord("ones", fullBundle).lemma.toLowerCase(), "on");
  assert.equal(lookupEnglishWord("tied", fullBundle).lemma.toLowerCase(), "tie");
  assert.ok(!lookupEnglishWord("erasing", fullBundle).lemma.includes("+"));

  // Ayrılabilir phrasal verb içindeki zamir ("it" in "put it on") fiilin Türkçe karşılığını çalmamalı
  const pvPutOn = fullBundle.items.find((it) => it.t === "PV" && it.w === "put on");
  assert.ok(pvPutOn);
  const putItRes = lookupEnglishWord("it", fullBundle, {
    sentence: "Grab a jacket and put it on, it's freezing out there.",
    wordIndex: 5,
    isHighlighted: true,
    contextItem: pvPutOn,
  });
  const putItAligned = alignSelectionToTurkish({
    turkish: "Bir ceket kap ve giy, dışarısı buz gibi.",
    result: putItRes,
    bundle: fullBundle,
    englishSentence: "Grab a jacket and put it on, it's freezing out there.",
    wordIndex: 5,
    isHighlighted: true,
    contextItem: pvPutOn,
  });
  assert.deepEqual(
    putItAligned.matchedWordIndices,
    [],
    "'put it on' içindeki 'it' zamiri 'giy' fiilini çalmamalı"
  );

  // 10) Gerçek korpus kalite testi: tüm 9 destede yüksek hedef + içerik kelime eşleşme oranı ve düşük çakışma
  const sampleItems = fullBundle.items.filter(
    (it, idx) => it.ex && it.ext && idx % 40 === 0
  );
  let matchedTargets = 0;
  for (const item of sampleItems) {
    const res = lookupEnglishWord(item.w.split("/")[0], fullBundle, {
      sentence: item.ex,
      isHighlighted: true,
      contextItem: item,
    });
    const aligned = alignSelectionToTurkish({
      turkish: item.ext!,
      result: res,
      bundle: fullBundle,
      englishSentence: item.ex,
      isHighlighted: true,
      contextItem: item,
    });
    if (aligned.matchedWordIndices.length > 0) {
      matchedTargets += 1;
    }
  }
  const recall = matchedTargets / sampleItems.length;
  assert.ok(
    recall >= 0.8,
    `Korpus hedef eşleşme oranı >= %80 bekleniyordu, gelen: %${Math.round(recall * 100)} (${matchedTargets}/${sampleItems.length})`
  );
});

test("phase-1 performance & motion engine: kritik sönümlü yaylar, dinamik ekran varyantları, LRU cümle önbelleği ve tembel arama dizini", () => {
  // 1) Kritik sönümleme kontrolü: ζ = damping / (2 * sqrt(stiffness * mass)) >= 0.85 (sıfır titreşim)
  const revealSpring = SPRING_CARD_REVEAL as {
    type: string;
    stiffness: number;
    damping: number;
    mass: number;
  };
  assert.equal(revealSpring.type, "spring");
  const revealZeta =
    revealSpring.damping /
    (2 * Math.sqrt(revealSpring.stiffness * revealSpring.mass));
  assert.ok(
    revealZeta >= 0.85 && revealZeta <= 1.25,
    `SPRING_CARD_REVEAL kritik sönüm aralığında olmalı, ζ=${revealZeta.toFixed(3)}`
  );

  const slideZeta =
    SPRING_CAROUSEL_SLIDE.damping /
    (2 * Math.sqrt(SPRING_CAROUSEL_SLIDE.stiffness * SPRING_CAROUSEL_SLIDE.mass));
  assert.ok(
    slideZeta >= 0.85 && slideZeta <= 1.25,
    `SPRING_CAROUSEL_SLIDE kritik sönüm aralığında olmalı, ζ=${slideZeta.toFixed(3)}`
  );
  assert.ok(CAROUSEL_SLIDE_TRANSITION && "x" in CAROUSEL_SLIDE_TRANSITION);

  const stackZeta =
    SPRING_STACK_BREATHE.damping /
    (2 * Math.sqrt(SPRING_STACK_BREATHE.stiffness * SPRING_STACK_BREATHE.mass));
  assert.ok(
    stackZeta >= 0.85 && stackZeta <= 1.25,
    `SPRING_STACK_BREATHE kritik sönüm aralığında olmalı, ζ=${stackZeta.toFixed(3)}`
  );

  // 2) SCREEN_VARIANTS dinamik yön fonksiyonları ileri (+1) ve geri (-1) tutarlı çalışmalı
  const fwdInit = SCREEN_VARIANTS.initial(1);
  const fwdExit = SCREEN_VARIANTS.exit(1);
  const bwdInit = SCREEN_VARIANTS.initial(-1);
  const bwdExit = SCREEN_VARIANTS.exit(-1);
  assert.ok(fwdInit.x > 0 && fwdExit.x < 0);
  assert.ok(bwdInit.x < 0 && bwdExit.x > 0);
  assert.equal(SCREEN_VARIANTS.animate.x, 0);
  assert.equal(SCREEN_VARIANTS.animate.opacity, 1);

  // 3) analyzeSentenceChunks LRU önbelleği aynı girdi için O(1) nesne kimliği döndürmeli
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  const sampleItem = fullBundle.items.find(
    (it) => it.t === "C1" && it.w === "acoustically"
  );
  assert.ok(sampleItem && sampleItem.ex);

  const firstAnalysis = analyzeSentenceChunks(sampleItem.ex, fullBundle, {
    targetWord: sampleItem.w,
    contextItem: sampleItem,
  });
  const secondAnalysis = analyzeSentenceChunks(sampleItem.ex, fullBundle, {
    targetWord: sampleItem.w,
    contextItem: sampleItem,
  });
  assert.equal(
    firstAnalysis,
    secondAnalysis,
    "Aynı cümle + hedef + bağlam tekrarı LRU önbelleğinden aynı nesneyi döndürmeli"
  );

  const diffTargetAnalysis = analyzeSentenceChunks(sampleItem.ex, fullBundle, {
    targetWord: "theater",
    contextItem: sampleItem,
  });
  assert.notEqual(
    firstAnalysis,
    diffTargetAnalysis,
    "Farklı hedef kelime önbellek anahtarını ayrıştırmalı"
  );

  // 4) Tembel (lazy) arama dizini: ilk filterLexicon çağrısında sorunsuz kurulup doğru sonuç vermeli
  const results = filterLexicon(fullBundle, {}, {
    deck: "ALL",
    status: "ALL",
    query: "woodworking",
  });
  assert.ok(
    results.some((it) => it.w === "retirement" || it.w === "woodworking"),
    "Tembel arama dizini ilk sorguda doğru kayıtları döndürmeli"
  );
});

test("motion-presets (phase 2): SPRING_POPOVER kritik sönümü ve shouldDismissSheetDrag eşikleri", () => {
  // 1) SPRING_POPOVER kritik sönüm aralığında (sıfır sıçrama)
  const popSpring = SPRING_POPOVER as {
    type: string;
    stiffness: number;
    damping: number;
    mass: number;
  };
  assert.equal(popSpring.type, "spring");
  const popZeta =
    popSpring.damping / (2 * Math.sqrt(popSpring.stiffness * popSpring.mass));
  assert.ok(
    popZeta >= 0.85 && popZeta <= 1.25,
    `SPRING_POPOVER kritik sönüm aralığında olmalı, ζ=${popZeta.toFixed(3)}`
  );

  // 2) Varsayılan eşikler (distance > 84 veya velocity > 400 && offset >= 16)
  assert.equal(shouldDismissSheetDrag(90, 0), true);
  assert.equal(shouldDismissSheetDrag(84, 0), false);
  assert.equal(shouldDismissSheetDrag(30, 460), true);
  assert.equal(shouldDismissSheetDrag(10, 620), false, "Çok kısa kaydırmada yanlışlıkla kapanmamalı");
  assert.equal(shouldDismissSheetDrag(-120, -500), false, "Yukarı çekmede asla kapanmamalı");
  assert.equal(shouldDismissSheetDrag(-5, 500), false, "Negatif offsette kapanmamalı");

  // 3) Özel eşikler (WordLookupPopover kompakt mobil çekmece: 68px / 360px/s)
  assert.equal(
    shouldDismissSheetDrag(72, 0, { distanceThreshold: 68, velocityThreshold: 360 }),
    true
  );
  assert.equal(
    shouldDismissSheetDrag(20, 380, { distanceThreshold: 68, velocityThreshold: 360 }),
    true
  );
  assert.equal(
    shouldDismissSheetDrag(50, 120, { distanceThreshold: 68, velocityThreshold: 360 }),
    false
  );
});

test("bidirectional-alignment (Stage 1): Türkçe kelimeden İngilizce karşılığa tam ters hizalama, öbek grupları, ayrılabilir PV ve koruma kuralları", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // 1) B2 retirement: her Türkçe kelime birebir doğru İngilizce karşılığına ve doğru gruba bağlanmalı
  const retirementEn =
    "Shortly after her retirement from civil engineering, she opened a community woodworking studio.";
  const retirementTr =
    "İnşaat mühendisliğinden emekli olduktan kısa süre sonra bir mahalle ahşap işleri atölyesi açtı.";
  const retirementItem = fullBundle.items.find(
    (it) => it.t === "B2" && it.w === "retirement"
  );
  const retMap = buildBidirectionalSentenceAlignment({
    englishSentence: retirementEn,
    turkishSentence: retirementTr,
    bundle: fullBundle,
    targetWord: "retirement",
    contextItem: retirementItem,
  });

  // LRU önbelleği aynı girdi için O(1) nesne kimliği döndürmeli
  const retMapCached = buildBidirectionalSentenceAlignment({
    englishSentence: retirementEn,
    turkishSentence: retirementTr,
    bundle: fullBundle,
    targetWord: "retirement",
    contextItem: retirementItem,
  });
  assert.equal(retMap, retMapCached, "Çift yönlü hizalama LRU önbelleği aynı nesneyi döndürmeli");

  const retToks = tokenizeTurkishSentence(retirementTr).filter((t) => t.isWord);
  const findTrIdx = (toks: ReturnType<typeof tokenizeTurkishSentence>, surface: string) => {
    const found = toks.find(
      (t) => t.isWord && t.text.toLocaleLowerCase("tr-TR") === surface.toLocaleLowerCase("tr-TR")
    );
    assert.ok(found, `Türkçe kelime bulunamadı: ${surface}`);
    return found!.wordIndex;
  };

  const expectRet = [
    ["İnşaat", "civil", "İnşaat"],
    ["mühendisliğinden", "engineering", "mühendisliğinden"],
    ["emekli", "retirement", "emekli olduktan"],
    ["olduktan", "retirement", "emekli olduktan"],
    ["kısa", "Shortly", "kısa süre"],
    ["süre", "Shortly", "kısa süre"],
    ["sonra", "after", "sonra"],
    ["bir", "a", "bir"],
    ["mahalle", "community", "mahalle"],
    ["ahşap", "woodworking", "ahşap işleri"],
    ["işleri", "woodworking", "ahşap işleri"],
    ["atölyesi", "studio", "atölyesi"],
    ["açtı", "opened", "açtı"],
  ] as const;

  for (const [trWord, expectedEn, expectedGroup] of expectRet) {
    const wi = findTrIdx(retToks, trWord);
    const hit = retMap.turkishToEnglish.get(wi);
    assert.ok(hit, `B2 retirement: "${trWord}" eşleşmedi`);
    assert.equal(
      hit!.surface.toLowerCase(),
      expectedEn.toLowerCase(),
      `B2 retirement: "${trWord}" -> "${expectedEn}" bekleniyordu, gelen: "${hit!.surface}"`
    );
    assert.equal(
      hit!.matchedTurkishPhrase.toLocaleLowerCase("tr-TR"),
      expectedGroup.toLocaleLowerCase("tr-TR"),
      `B2 retirement: "${trWord}" grubu "${expectedGroup}" olmalı, gelen: "${hit!.matchedTurkishPhrase}"`
    );
  }

  // "ahşap" ve "işleri" aynı İngilizce renk tonunu ve aynı selectionId'yi paylaşmalı
  const ahsapHit = retMap.turkishToEnglish.get(findTrIdx(retToks, "ahşap"))!;
  const isleriHit = retMap.turkishToEnglish.get(findTrIdx(retToks, "işleri"))!;
  assert.equal(ahsapHit.tone, isleriHit.tone);
  assert.equal(
    buildEnglishSelectionId("s1", ahsapHit.tokenIndex, ahsapHit.surface, ahsapHit.chunk?.id),
    buildEnglishSelectionId("s1", isleriHit.tokenIndex, isleriHit.surface, isleriHit.chunk?.id)
  );

  // 2) C1 acoustically: tüm önemli kelimeler + "akustik açıdan" çift kelimeli hedef grubu
  const acoustEn =
    "The renovated theater is acoustically balanced from the front row to the upper balcony.";
  const acoustTr =
    "Yenilenen tiyatro ön sıradan üst balkona kadar akustik açıdan dengelidir.";
  const acoustMap = buildBidirectionalSentenceAlignment({
    englishSentence: acoustEn,
    turkishSentence: acoustTr,
    bundle: fullBundle,
    targetWord: "acoustically",
  });
  const acoustToks = tokenizeTurkishSentence(acoustTr).filter((t) => t.isWord);
  const tiyatroHit = acoustMap.turkishToEnglish.get(findTrIdx(acoustToks, "tiyatro"));
  assert.equal(tiyatroHit?.surface, "theater");
  const akustikHit = acoustMap.turkishToEnglish.get(findTrIdx(acoustToks, "akustik"));
  const acidanHit = acoustMap.turkishToEnglish.get(findTrIdx(acoustToks, "açıdan"));
  assert.equal(akustikHit?.surface, "acoustically");
  assert.equal(akustikHit?.tone, "target");
  assert.equal(acidanHit?.surface, "acoustically");
  assert.equal(akustikHit?.matchedTurkishPhrase, "akustik açıdan");

  // 3) Çok kelimeli PV chunk ("get up") ve ayrılabilir PV ("Put ... on") ters eşleşmesi
  const pvEn =
    "I usually read the news on my phone for ten minutes before I actually get up.";
  const pvTr =
    "Yataktan gerçekten kalkmadan önce telefonumda genellikle on dakika haber okurum.";
  const pvHit = alignTurkishWordToEnglish({
    englishSentence: pvEn,
    turkishSentence: pvTr,
    turkishWordIndex: 0, // "Yataktan"
    bundle: fullBundle,
    targetWord: "get up",
  });
  assert.ok(pvHit, '"Yataktan" ters eşleşmeli');
  assert.equal(pvHit!.chunk?.canonical, "get up");
  assert.equal(pvHit!.lookupResult.isPhrase, true);
  assert.ok(
    pvHit!.lookupResult.components && pvHit!.lookupResult.components.length === 2,
    "PV ters seçiminde parça kırılımı eksiksiz gelmeli"
  );
  assert.deepEqual(pvHit!.matchedTurkishWordIndices, [0, 2]);
  assert.equal(
    buildEnglishSelectionId("pv-1", pvHit!.tokenIndex, pvHit!.surface, pvHit!.chunk?.id),
    `pv-1-${pvHit!.chunk!.id}`
  );

  const sepEn = "Put your warm coat on before going outside.";
  const sepTr = "Dışarı çıkmadan önce kalın montunu giy.";
  const sepToks = tokenizeTurkishSentence(sepTr).filter((t) => t.isWord);
  const giyHit = alignTurkishWordToEnglish({
    englishSentence: sepEn,
    turkishSentence: sepTr,
    turkishWordIndex: findTrIdx(sepToks, "giy"),
    bundle: fullBundle,
    targetWord: "put on",
  });
  assert.ok(giyHit?.chunk, '"giy" ayrılabilir PV "put on" kalıbına bağlanmalı');
  assert.equal(giyHit!.chunk!.canonical, "put on");
  assert.equal(giyHit!.chunk!.isSeparable, true);

  // 4) Karşılaştırma ve üstünlük zarfı bağlaması ("daha büyük" <-> bigger, "en sıcak" <-> hottest)
  const compEn = "This room is much bigger and warmer than our old apartment.";
  const compTr = "Bu oda eski dairemizden çok daha büyük ve daha sıcak.";
  const compMap = buildBidirectionalSentenceAlignment({
    englishSentence: compEn,
    turkishSentence: compTr,
    bundle: fullBundle,
  });
  const compToks = tokenizeTurkishSentence(compTr).filter((t) => t.isWord);
  assert.equal(
    compMap.turkishToEnglish.get(5)?.surface,
    "bigger",
    '"daha" ("daha büyük") "than" yerine "bigger" ile eşleşmeli'
  );
  assert.deepEqual(compMap.turkishGroupByIndex.get(5), [5, 6]);
  assert.equal(compMap.turkishToEnglish.get(8)?.surface, "warmer");
  assert.deepEqual(compMap.turkishGroupByIndex.get(8), [8, 9]);

  const supEn = "August is usually the hottest month of the year here.";
  const supTr = "Ağustos genellikle burada yılın en sıcak ayıdır.";
  const supToks = tokenizeTurkishSentence(supTr).filter((t) => t.isWord);
  const enHit = alignTurkishWordToEnglish({
    englishSentence: supEn,
    turkishSentence: supTr,
    turkishWordIndex: findTrIdx(supToks, "en"),
    bundle: fullBundle,
  });
  assert.equal(enHit?.surface, "hottest");
  assert.equal(enHit?.matchedTurkishPhrase, "en sıcak");

  // 5) Yanlış-pozitif korumaları: "etütlerini", "vizyon olarak", "for/sürdü", "your/seni", "animal/hayvan", "archaeological/arkeolojik"
  const animalHit = alignTurkishWordToEnglish({
    englishSentence: "The children sat quietly to color the animal drawings.",
    turkishSentence: "Çocuklar hayvan çizimlerini boyamak için sessizce oturdular.",
    turkishWordIndex: 1, // "hayvan"
    bundle: fullBundle,
  });
  assert.equal(animalHit?.surface, "animal", '"hayvan" meta-word filtresine takılmadan "animal" ile eşleşmeli');

  const archHit = alignTurkishWordToEnglish({
    englishSentence: "Students joined an archaeological dig near Ephesus.",
    turkishSentence: "Öğrenciler Efes yakınlarında bir arkeolojik kazıya katıldı.",
    turkishWordIndex: 4, // "arkeolojik"
    bundle: fullBundle,
  });
  assert.equal(archHit?.surface, "archaeological");

  const etutMap = buildBidirectionalSentenceAlignment({
    englishSentence:
      "At this early stage, the cross-border hydrogen corridor remains an inchoate vision awaiting firm engineering studies.",
    turkishSentence:
      "Bu erken aşamada sınır ötesi hidrojen koridoru, sağlam mühendislik etütlerini bekleyen henüz şekillenmemiş bir vizyon olarak kalmaktadır.",
    bundle: fullBundle,
  });
  const etutToks = tokenizeTurkishSentence(
    "Bu erken aşamada sınır ötesi hidrojen koridoru, sağlam mühendislik etütlerini bekleyen henüz şekillenmemiş bir vizyon olarak kalmaktadır."
  ).filter((t) => t.isWord);
  assert.notEqual(
    etutMap.turkishToEnglish.get(findTrIdx(etutToks, "etütlerini"))?.surface,
    "engineering",
    '"etütlerini" asla "et-" yardımcı fiili sanılıp engineering ile birleşmemeli'
  );
  assert.equal(
    etutMap.turkishToEnglish.get(findTrIdx(etutToks, "olarak")),
    undefined,
    'İsim sonrasındaki saf akış kelimesi "olarak" (vizyon olarak) sahte eşleşme üretmemeli'
  );

  // "for" asla "sürdü" fiilini çalmamalı; "took" eşleşmeli
  const surduHit = alignTurkishWordToEnglish({
    englishSentence: "It took months for them to work through their trust issues.",
    turkishSentence: "Güven sorunlarını aşmaları aylar sürdü.",
    turkishWordIndex: 4, // "sürdü"
    bundle: fullBundle,
  });
  assert.equal(surduHit?.surface, "took");

  // "onun" asla "ten" (on) sayısıyla eşleşmemeli
  const tenMap = buildBidirectionalSentenceAlignment({
    englishSentence: "Ten birds sat on his roof.",
    turkishSentence: "Onun çatısında on kuş oturdu.",
    bundle: fullBundle,
  });
  assert.notEqual(tenMap.turkishToEnglish.get(0)?.surface?.toLowerCase(), "ten");
  assert.equal(tenMap.turkishToEnglish.get(2)?.surface?.toLowerCase(), "ten");

  // 6) 9 kulvardan 450 gerçek cümlede kapsama ve performans kalite kapısı
  const tracks = ["A1", "A2", "B1", "B2", "C1", "C2", "PV", "GK", "ED"] as const;
  let totalContentTr = 0;
  let alignedContentTr = 0;
  const TR_GLUE = new Set([
    "ve", "ile", "ki", "de", "da", "mi", "mı", "mu", "mü", "olarak",
    "bir", "bu", "şu", "o", "için", "gibi", "kadar", "göre",
  ]);
  for (const tr of tracks) {
    const items = fullBundle.items.filter((it) => it.t === tr && it.ex && it.ext);
    const step = Math.max(1, Math.floor(items.length / 50));
    let seen = 0;
    for (let i = 0; i < items.length && seen < 50; i += step) {
      const it = items[i];
      const map = buildBidirectionalSentenceAlignment({
        englishSentence: it.ex!,
        turkishSentence: it.ext!,
        bundle: fullBundle,
        targetWord: it.w,
        contextItem: it,
      });
      const toks = tokenizeTurkishSentence(it.ext!).filter((t) => t.isWord);
      for (const tok of toks) {
        const lower = tok.text.toLocaleLowerCase("tr-TR");
        if (lower.length < 4 || TR_GLUE.has(lower)) continue;
        totalContentTr += 1;
        if (map.turkishToEnglish.has(tok.wordIndex)) {
          alignedContentTr += 1;
        }
      }
      seen += 1;
    }
  }
  const contentCoverage = alignedContentTr / Math.max(1, totalContentTr);
  assert.ok(
    contentCoverage >= 0.74,
    `450 gerçek cümlede Türkçe içerik kelimesi ters eşleşme kapsamı >= %74 olmalı, ölçülen: %${(contentCoverage * 100).toFixed(1)} (${alignedContentTr}/${totalContentTr})`
  );
});

test("Stage 2 word-network: kelime ailesi, eşyazımlı türler, ilgili kalıplar, bağlam köprüsü ve yanlış pozitif korumaları", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const findCard = (word: string, track?: string) =>
    fullBundle.items.find(
      (it) =>
        it.w.toLowerCase() === word.toLowerCase() &&
        (!track || it.t === track)
    );

  // 1) retirement ↔ retire ↔ retired (asla 'tire' içermemeli)
  const retirement = findCard("retirement");
  assert.ok(retirement, "retirement kartı bulunamadı");
  const retNet = getWordNetwork(retirement, fullBundle);
  const retFamilyWords = retNet.family.map((f) => f.item.w.toLowerCase());
  assert.ok(retFamilyWords.includes("retire"), "retirement → retire içermeli");
  assert.ok(retFamilyWords.includes("retired"), "retirement → retired içermeli");
  assert.ok(!retFamilyWords.includes("tire"), "retirement asla 'tire' ile bağlanmamalı");
  assert.ok(retNet.contextExamples.length >= 5, "retirement başka kartlarda en az 5 cümlede geçmeli");
  assert.ok(
    retNet.contextExamples.every((ctx) => ctx.sourceItem.id !== retirement.id),
    "Bağlam cümleleri kartın kendi cümlelerini içermemeli"
  );
  // Tekil kaynak kart tekilleştirmesi
  const sourceIds = new Set(retNet.contextExamples.map((c) => c.sourceItem.id));
  assert.equal(sourceIds.size, retNet.contextExamples.length);

  // 2) decide → decision, decisive + make a decision
  const decide = findCard("decide");
  assert.ok(decide);
  const decideNet = getWordNetwork(decide, fullBundle);
  const decideFamily = decideNet.family.map((f) => f.item.w.toLowerCase());
  assert.ok(decideFamily.includes("decision"));
  assert.ok(decideFamily.includes("decisive"));
  assert.ok(
    decideNet.relatedPhrases.some((p) => p.w.toLowerCase() === "make a decision"),
    "decide → 'make a decision' kalıbına bağlanmalı"
  );
  assert.ok(decideNet.totalContextCount >= 40);

  // 3) employ → employee, employer, employment, unemployed, unemployment
  const employ = findCard("employ");
  assert.ok(employ);
  const employFamily = new Set(
    getWordNetwork(employ, fullBundle).family.map((f) => f.item.w.toLowerCase())
  );
  for (const expected of ["employee", "employer", "employment", "unemployed", "unemployment"]) {
    assert.ok(employFamily.has(expected), `employ ailesinde '${expected}' bulunmalı`);
  }

  // 4) Eşyazımlı farklı tür: close (fiil/sıfat) + closed, closely, closeness
  const closeCard = findCard("close");
  assert.ok(closeCard);
  const closeNet = getWordNetwork(closeCard, fullBundle);
  assert.ok(
    closeNet.family.some((f) => f.relation === "same-headword" && f.item.w.toLowerCase() === "close"),
    "close aynı yazımlı farklı tür kartına bağlanmalı"
  );
  assert.ok(closeNet.family.some((f) => f.item.w.toLowerCase() === "closed"));
  assert.ok(closeNet.family.some((f) => f.item.w.toLowerCase() === "closely"));

  // 5) discover → discovery, rediscover
  const discover = findCard("discover");
  assert.ok(discover);
  const discoverFamily = new Set(
    getWordNetwork(discover, fullBundle).family.map((f) => f.item.w.toLowerCase())
  );
  assert.ok(discoverFamily.has("discovery"));
  assert.ok(discoverFamily.has("rediscover"));

  // 6) PV kartı (give up) → çekirdek kelime (give), kardeş kalıplar ve bağlam cümleleri
  const giveUp = findCard("give up", "PV");
  assert.ok(giveUp);
  const giveUpNet = getWordNetwork(giveUp, fullBundle);
  assert.ok(
    giveUpNet.relatedPhrases.some((c) => c.w.toLowerCase() === "give"),
    "give up çekirdek kelime olarak 'give' kartına bağlanmalı"
  );
  assert.ok(giveUpNet.phraseSiblings.length >= 3, "give up kardeş PV kalıpları içermeli");
  assert.ok(giveUpNet.contextExamples.length >= 5, "give up başka kartların cümlelerinde bulunmalı");

  // 7) ED kartı (make a decision) → çekirdek kelimeler (make, decision)
  const makeDecision = findCard("make a decision", "ED");
  assert.ok(makeDecision);
  const mdNet = getWordNetwork(makeDecision, fullBundle);
  const mdCore = new Set(mdNet.relatedPhrases.map((c) => c.w.toLowerCase()));
  assert.ok(mdCore.has("make") && mdCore.has("decision"));

  // 8) Yanlış pozitif korumaları (asla sahte akraba oluşmamalı)
  const forbiddenPairs: Array<[string, string]> = [
    ["retire", "tire"],
    ["disease", "ease"],
    ["dismiss", "miss"],
    ["party", "part"],
    ["party", "partial"],
    ["war", "wary"],
    ["letter", "let"],
    ["flower", "flow"],
    ["winter", "win"],
    ["unit", "united"],
    ["unit", "it"],
    ["matter", "mat"],
    ["number", "numb"],
  ];
  for (const [wA, wB] of forbiddenPairs) {
    const cardA = findCard(wA);
    if (!cardA) continue;
    const famA = new Set(
      getWordNetwork(cardA, fullBundle).family.map((f) => f.item.w.toLowerCase())
    );
    assert.ok(
      !famA.has(wB),
      `Yanlış pozitif tespit edildi: '${wA}' ailesinde '${wB}' olmamalı`
    );
  }

  // 9) Hızlı önizleme sayısı (2-adımlı kardeşler dahil tam eşitlik) ve kısa Türkçe özet
  const retPreview = getWordNetworkPreviewCount(retirement, fullBundle);
  assert.equal(retPreview.hasFamilyOrPhrases, true);
  assert.equal(
    retPreview.quickCount,
    retNet.family.length + retNet.relatedPhrases.length + retNet.phraseSiblings.length,
    "retirement önizleme sayısı açılan ağ paneliyle birebir eşit olmalı"
  );
  assert.equal(retPreview.quickCount, 2);

  const preview = getWordNetworkPreviewCount(decide, fullBundle);
  assert.equal(preview.hasFamilyOrPhrases, true);
  assert.equal(
    preview.quickCount,
    decideNet.family.length + decideNet.relatedPhrases.length + decideNet.phraseSiblings.length,
    "decide önizleme sayısı açılan ağ paneliyle birebir eşit olmalı"
  );
  assert.equal(formatShortGloss("emekli olmak; işten ayrılmak; çekilmek", 26).length <= 26, true);

  // 10) WordLookup → gerçek kart eşleştiricisi (resolveLexiconCardForLookup)
  const engLookup = lookupEnglishWord("engineering", fullBundle);
  const engCard = resolveLexiconCardForLookup(engLookup, fullBundle);
  assert.ok(engCard && engCard.w.toLowerCase() === "engineering");
  assert.equal(
    resolveLexiconCardForLookup(engLookup, fullBundle, engCard.id),
    null,
    "Aktif kartın kendisi excludeItemId ile elenmeli"
  );

  const decidedLookup = lookupEnglishWord("decided", fullBundle);
  const decidedCard = resolveLexiconCardForLookup(decidedLookup, fullBundle);
  assert.ok(decidedCard && decidedCard.w.toLowerCase() === "decide");

  // Tamamlayıcı sözlükte olup 9.528 kartlık destede bulunmayan kelimeler için sahte kart bağı üretmemeli
  const renovLookup = lookupEnglishWord("renovated", fullBundle);
  assert.equal(renovLookup.found, true);
  assert.equal(resolveLexiconCardForLookup(renovLookup, fullBundle), null);
});

test("Stage 2 network trail & undo preservation: çok adımlı gezinme, döngü önleme, kalınan yere dönüş ve undoStack koruması", () => {
  const sample = makeSampleBundle();
  const [a, b, c, d] = sample.items;

  // Başlangıç (anchor = a)
  let trail = createNetworkTrail(a);
  assert.equal(getActiveTrailItem(trail).id, a.id);
  assert.equal(trail.stack.length, 0);

  // 3 adım ileri: a -> b -> c -> d
  trail = pushNetworkTrail(trail, b, "family");
  trail = pushNetworkTrail(trail, c, "context");
  trail = pushNetworkTrail(trail, d, "lookup");
  assert.equal(getActiveTrailItem(trail).id, d.id);
  assert.equal(trail.stack.length, 3);

  // Aynı karta tekrar tıklamak yığını büyütmemeli
  const sameTrail = pushNetworkTrail(trail, d, "family");
  assert.equal(sameTrail.stack.length, 3);

  // Ara adıma (b) tekrar tıklamak döngü oluşturmadan b'ye geri sarmalı
  const unwound = pushNetworkTrail(trail, b, "family");
  assert.equal(unwound.stack.length, 1);
  assert.equal(getActiveTrailItem(unwound).id, b.id);

  // Anchor'a (a) tıklamak doğrudan kalınan yere dönmeli
  const backToAnchor = pushNetworkTrail(trail, a, "family");
  assert.equal(backToAnchor.stack.length, 0);
  assert.equal(getActiveTrailItem(backToAnchor).id, a.id);

  // Tek adım geri (pop) ve breadcrumb indeksine zıplama
  const popped = popNetworkTrail(trail);
  assert.equal(popped.stack.length, 2);
  assert.equal(getActiveTrailItem(popped).id, c.id);

  const jumped = jumpToNetworkTrailIndex(trail, 0);
  assert.equal(jumped.stack.length, 1);
  assert.equal(getActiveTrailItem(jumped).id, b.id);

  const jumpedAnchor = jumpToNetworkTrailIndex(trail, -1);
  assert.equal(jumpedAnchor.stack.length, 0);
  assert.equal(getActiveTrailItem(jumpedAnchor).id, a.id);

  // Derinlik sınırı (MAX_NETWORK_TRAIL_DEPTH) aşıldığında anchor asla kaybolmamalı
  let deepTrail = createNetworkTrail(a);
  for (let i = 0; i < MAX_NETWORK_TRAIL_DEPTH + 5; i += 1) {
    const fakeItem = { ...b, id: `HOP-${i}`, w: `hop-${i}` };
    deepTrail = pushNetworkTrail(deepTrail, fakeItem, "lookup");
  }
  assert.equal(deepTrail.anchor.id, a.id);
  assert.equal(deepTrail.stack.length, MAX_NETWORK_TRAIL_DEPTH);

  // Keşif modunda kart işaretleme (recordUndo = false) aktif destenin undoStack ve deckCursor'ını bozmamalı
  const initialState = {
    progress: {} as Record<string, ProgressRecord>,
    deckCursor: createDefaultDeckCursors(),
    undoStack: [],
  };
  const afterDeckSwipe = applyStatusMutation(
    initialState,
    a.id,
    "biliyorum",
    { deckId: "A1", prevCursor: 0, nextCursor: 1 },
    BASE_TIME,
    true
  );
  assert.equal(afterDeckSwipe.undoStack.length, 1);
  assert.equal(afterDeckSwipe.undoStack[0].deckId, "A1");
  assert.equal(afterDeckSwipe.deckCursor.A1, 1);

  const afterNetworkMark = applyStatusMutation(
    afterDeckSwipe,
    b.id,
    "bilmiyorum",
    undefined,
    BASE_TIME + 1000,
    false
  );
  assert.equal(afterNetworkMark.progress[b.id]?.status, "bilmiyorum");
  assert.equal(afterNetworkMark.deckCursor.A1, 1, "Keşif işaretlemesi deste konumunu değiştirmemeli");
  assert.equal(afterNetworkMark.undoStack.length, 1, "Keşif işaretlemesi undoStack'i bozmamalı");
  assert.equal(afterNetworkMark.undoStack[0].deckId, "A1");

  // Kalınan yere dönünce Geri Al (Undo) hâlâ A1'deki son kartı geri alabilmeli
  const { nextState: afterUndo, undone } = applyUndoMutation(afterNetworkMark);
  assert.equal(undone?.id, a.id);
  assert.equal(afterUndo.deckCursor.A1, 0);
  assert.equal(afterUndo.progress[b.id]?.status, "bilmiyorum", "Keşifte işaretlenen kartın durumu korunmalı");
});

test("Stage 3 sentence-blocks (Blok Röntgeni): B2–C2 anlam blokları, EN→TR ters sıra haritası, rol doğruluğu ve 400 cümle korpus kapısı", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  const findCard = (word: string, track?: string) =>
    fullBundle.items.find(
      (it) =>
        it.w.toLowerCase() === word.toLowerCase() &&
        (!track || it.t === track)
    );

  // 1) Kısa cümle koruması ve blok duraklama süresi
  assert.equal(canAnalyzeSentenceBlocks("Good morning.", "Günaydın."), false);
  assert.equal(canAnalyzeSentenceBlocks("She opened the door.", "Kapıyı açtı."), false);
  assert.equal(computeBlockPauseMs(NORMAL_SPEAK_RATE), 380);
  assert.equal(computeBlockPauseMs(SLOW_SPEAK_RATE), 520);

  // 2) B2 retirement — kullanıcının birebir örnek cümlesi:
  // "Shortly after her retirement" · "from civil engineering," · "she opened" · "a community woodworking studio."
  const retirement = findCard("retirement");
  assert.ok(retirement);
  assert.equal(canAnalyzeSentenceBlocks(retirement.ex, retirement.ext), true);
  const retXray = analyzeSentenceBlocks({
    englishSentence: retirement.ex ?? "",
    turkishSentence: retirement.ext ?? "",
    targetWord: retirement.w,
    bundle: fullBundle,
    contextItem: retirement,
  });
  assert.equal(retXray.blocks.length, 4);
  assert.equal(retXray.blocks[0].enText, "Shortly after her retirement");
  assert.equal(retXray.blocks[1].enText, "from civil engineering,");
  assert.equal(retXray.blocks[2].enText, "she opened");
  assert.equal(retXray.blocks[3].enText, "a community woodworking studio.");
  assert.ok(retXray.blocks[0].trText.toLowerCase().includes("emekli"));
  assert.ok(retXray.blocks[1].trText.toLowerCase().includes("mühendis"));
  assert.ok(retXray.blocks[2].trText.toLowerCase().includes("açtı"));
  assert.ok(retXray.blocks[3].trText.toLowerCase().includes("ahşap"));
  assert.equal(retXray.hasInvertedOrder, true);
  assert.deepEqual(retXray.turkishReadingOrder, [2, 1, 4, 3]);

  // 3) C1 acoustically — 4 blok ve 1·3·4·2 ters okuma sırası
  const acoustically = findCard("acoustically");
  assert.ok(acoustically);
  const acXray = analyzeSentenceBlocks({
    englishSentence: acoustically.ex ?? "",
    turkishSentence: acoustically.ext ?? "",
    targetWord: acoustically.w,
    bundle: fullBundle,
    contextItem: acoustically,
  });
  assert.equal(acXray.blocks.length, 4);
  assert.equal(acXray.blocks[0].enText, "The renovated theater");
  assert.equal(acXray.blocks[1].enText, "is acoustically balanced");
  assert.equal(acXray.blocks[2].enText, "from the front row");
  assert.equal(acXray.blocks[3].enText, "to the upper balcony.");
  assert.equal(acXray.hasInvertedOrder, true);
  assert.deepEqual(acXray.turkishReadingOrder, [1, 3, 4, 2]);

  // 4) B2 accumulate — tam 3·2·1 ters okuma sırası
  const accumulate = findCard("accumulate");
  assert.ok(accumulate);
  const accXray = analyzeSentenceBlocks({
    englishSentence: accumulate.ex ?? "",
    turkishSentence: accumulate.ext ?? "",
    targetWord: accumulate.w,
    bundle: fullBundle,
    contextItem: accumulate,
  });
  assert.equal(accXray.blocks.length, 3);
  assert.equal(accXray.blocks[2].role, "condition");
  assert.deepEqual(accXray.turkishReadingOrder, [3, 2, 1]);

  // 5) Rol doğruluğu: participial adjective ("the abandoned stone lighthouse") asla fiil sanılmamalı,
  // determiner + sonlu fiil ("The airline sent") ise Özne + Eylem olmalı
  const abandoned = findCard("abandoned");
  assert.ok(abandoned);
  const abXray = analyzeSentenceBlocks({
    englishSentence: abandoned.ex ?? "",
    turkishSentence: abandoned.ext ?? "",
    targetWord: abandoned.w,
    bundle: fullBundle,
    contextItem: abandoned,
  });
  const lighthouseBlock = abXray.blocks.find((b) =>
    b.enText.toLowerCase().includes("lighthouse")
  );
  assert.ok(lighthouseBlock);
  assert.equal(lighthouseBlock.role, "complement");

  const acknowledge = findCard("acknowledge");
  assert.ok(acknowledge);
  const ackXray = analyzeSentenceBlocks({
    englishSentence: acknowledge.ex ?? "",
    turkishSentence: acknowledge.ext ?? "",
    targetWord: acknowledge.w,
    bundle: fullBundle,
    contextItem: acknowledge,
  });
  assert.equal(ackXray.blocks[0].role, "subject-action");
  assert.equal(ackXray.blocks[1].role, "complement");
  assert.equal(ackXray.blocks[2].role, "purpose");

  // 6) Atomik kalıp bütünlüğü: PV "give up" ve ED "make a decision" iki farklı bloğa bölünmemeli
  const giveUp = findCard("give up", "PV");
  assert.ok(giveUp);
  const guXray = analyzeSentenceBlocks({
    englishSentence: giveUp.ex ?? "",
    turkishSentence: giveUp.ext ?? "",
    targetWord: giveUp.w,
    bundle: fullBundle,
    contextItem: giveUp,
  });
  assert.ok(
    guXray.blocks.some((b) => b.enText.toLowerCase().includes("gave up")),
    "give up deyimsel fiili tek blok içinde bütün kalmalı"
  );

  // 6b) Tırnak ve uzun çizgi (em-dash) koruma: blok sınırlarında tek tırnak/uzun çizgi kaybolmamalı
  const quotedRes = analyzeSentenceBlocks({
    englishSentence:
      "We say 'Good afternoon' between noon and about five p.m.",
    turkishSentence:
      "Öğle ile akşamüstü beş civarı arasında 'İyi öğleden sonralar' deriz.",
    bundle: fullBundle,
  });
  assert.equal(
    quotedRes.blocks.map((b) => b.enText).join("").replace(/\s+/g, ""),
    "We say 'Good afternoon' between noon and about five p.m.".replace(/\s+/g, ""),
    "Tek tırnaklar blok sınırında kaybolmamalı"
  );

  const dashRes = analyzeSentenceBlocks({
    englishSentence: "Be careful — don't break that glass!",
    turkishSentence: "Dikkatli ol — o bardağı kırma!",
    bundle: fullBundle,
  });
  assert.equal(
    dashRes.blocks.map((b) => b.enText).join("").replace(/\s+/g, ""),
    "Be careful — don't break that glass!".replace(/\s+/g, ""),
    "Boşluklu uzun çizgi (—) blok sınırında kaybolmamalı"
  );

  // 6c) Yeni başlayan anlaşılırlığı: "inexplicably" örneklerinde Özne | Eylem | Yer-Zaman ayrımı,
  // tamlama başının ("kuşları") sonraki bloğa çalınmaması, "ten minutes before" süre bütünlüğü ve sade Türkçe etiketler
  const inexplicably = findCard("inexplicably");
  assert.ok(inexplicably);
  const warblerXray = analyzeSentenceBlocks({
    englishSentence:
      "Migrating warblers arrived inexplicably early in northern wetlands this March.",
    turkishSentence:
      "Göçmen ötleğen kuşları bu Mart ayında kuzey sulak alanlarına açıklanamaz derecede erken ulaştı.",
    targetWord: inexplicably.w,
    bundle: fullBundle,
    contextItem: inexplicably,
  });
  assert.equal(warblerXray.blocks.length, 3);
  assert.equal(warblerXray.blocks[0].enText, "Migrating warblers");
  assert.equal(warblerXray.blocks[1].enText, "arrived inexplicably early");
  assert.equal(warblerXray.blocks[2].enText, "in northern wetlands this March.");
  assert.equal(warblerXray.blocks[0].roleLabel, "Kim / Ne?");
  assert.equal(warblerXray.blocks[1].roleLabel, "Ne oldu?");
  assert.equal(warblerXray.blocks[2].roleLabel, "Nerede / Nereye?");
  assert.ok(
    warblerXray.blocks[0].trText.toLowerCase().includes("kuşları"),
    `Tamlama başı 'kuşları' 1. blokta kalmalı, gelen: "${warblerXray.blocks[0].trText}"`
  );
  assert.ok(
    !warblerXray.blocks[2].trText.toLowerCase().startsWith("kuşları"),
    `3. blok 'kuşları' kelimesini çalmamalı, gelen: "${warblerXray.blocks[2].trText}"`
  );
  for (const b of warblerXray.blocks) {
    assert.ok(
      !b.trText.includes("…"),
      `Blok bölünmeden kesintisiz Türkçe anlam üretmeli: "${b.trText}"`
    );
  }

  const portalXray = analyzeSentenceBlocks({
    englishSentence: inexplicably.ex ?? "",
    turkishSentence: inexplicably.ext ?? "",
    targetWord: inexplicably.w,
    bundle: fullBundle,
    contextItem: inexplicably,
  });
  assert.equal(portalXray.blocks.length, 3);
  assert.equal(portalXray.blocks[0].enText, "The regional booking portal");
  assert.equal(portalXray.blocks[1].enText, "went inexplicably offline");
  assert.equal(
    portalXray.blocks[2].enText,
    "ten minutes before ticket sales opened."
  );
  assert.equal(portalXray.blocks[2].roleLabel, "Ne zaman?");
  for (const b of portalXray.blocks) {
    assert.ok(
      !b.trText.includes("…"),
      `"ten minutes before" bütünlüğü sayesinde '…' kopması olmamalı: "${b.trText}"`
    );
  }

  // 7) 400 gerçek B1–C2 cümlede kalite kapısı
  const corpusSlice = fullBundle.items
    .filter(
      (it) =>
        (it.t === "B1" || it.t === "B2" || it.t === "C1" || it.t === "C2") &&
        canAnalyzeSentenceBlocks(it.ex, it.ext)
    )
    .slice(0, 400);

  let multiBlock = 0;
  let totalBlocks = 0;
  let alignedBlocks = 0;
  let oneWordOrphans = 0;
  let enCharLoss = 0;

  for (const it of corpusSlice) {
    const r = analyzeSentenceBlocks({
      englishSentence: it.ex ?? "",
      turkishSentence: it.ext ?? "",
      targetWord: it.w,
      bundle: fullBundle,
      contextItem: it,
    });
    if (r.blocks.length >= 2) multiBlock += 1;
    if (
      r.blocks.map((b) => b.enText).join("").replace(/\s+/g, "") !==
      (it.ex ?? "").replace(/\s+/g, "")
    ) {
      enCharLoss += 1;
    }
    for (const b of r.blocks) {
      totalBlocks += 1;
      if (b.trText.length > 0) alignedBlocks += 1;
      if (b.enWordIndices.length === 1) oneWordOrphans += 1;
    }
  }

  assert.equal(enCharLoss, 0, "Hiçbir cümlede blok ayrımı karakter/noktalama kaybetmemeli");
  assert.equal(oneWordOrphans, 0, "Hiçbir cümlede 1 kelimelik kopuk blok oluşmamalı");
  assert.ok(
    multiBlock / corpusSlice.length >= 0.95,
    `Çoklu blok oranı %95 üstünde olmalı (${((multiBlock / corpusSlice.length) * 100).toFixed(1)}%)`
  );
  assert.ok(
    alignedBlocks / totalBlocks >= 0.95,
    `Türkçe blok eşleşme oranı %95 üstünde olmalı (${((alignedBlocks / totalBlocks) * 100).toFixed(1)}%)`
  );
});

test("stabilizasyon & performans: WeakMap track önbelleği, hızlı fonetik audio-quiz indeksi, resize/undo/loader ve speech onCancel", () => {
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;

  // 1) WeakMap track önbelleği referans kararlılığı ve veri doğruluğu
  const a1First = getTrackItems(fullBundle, "A1");
  const a1Second = getTrackItems(fullBundle, "A1");
  assert.strictEqual(a1First, a1Second, "getTrackItems aynı bundle için aynı önbellek dizisini dönmeli");
  assert.equal(
    a1First.length,
    fullBundle.items.filter((i) => i.t === "A1").length,
    "A1 önbellek uzunluğu tam eşleşmeli"
  );
  const singleCounts = computeSingleDeckCounts(fullBundle, {}, "PV");
  assert.ok(singleCounts && singleCounts.total === getTrackItems(fullBundle, "PV").length);

  // 2) Audio Quiz WeakMap fonetik indeksi: 25 'similar' sorusu hatasız ve hızlı üretilmeli
  const t0 = performance.now();
  const sampleTargets = getTrackItems(fullBundle, "B1").slice(0, 25);
  for (let i = 0; i < sampleTargets.length; i++) {
    const q = buildAudioQuizQuestion(sampleTargets[i], fullBundle.items, {
      difficulty: "similar",
      seed: 1000 + i * 37,
      preferredDeckItems: sampleTargets,
    });
    assert.equal(q.options.length, 4);
    assert.equal(q.options.filter((o) => o.isCorrect).length, 1);
    for (const opt of q.options) {
      if (!opt.isCorrect) {
        assert.equal(
          areEnglishHomophones(q.target.w, opt.item.w),
          false,
          `Çeldirici '${opt.item.w}' hedef '${q.target.w}' ile eşsesli olmamalı`
        );
      }
    }
  }
  const elapsedMs = performance.now() - t0;
  assert.ok(
    elapsedMs < 2500,
    `25 fonetik quiz sorusu hızlı üretilmeli (ölçülen: ${elapsedMs.toFixed(1)}ms)`
  );

  // 3) Mobil URL çubuğu resize filtresi: küçük dikey değişimler popover'ı kapatmamalı
  assert.equal(
    shouldCloseOnViewportResize(
      { width: 390, height: 844 },
      { width: 390, height: 780 }
    ),
    false,
    "64px mobil adres çubuğu değişimi popover'ı kapatmamalı"
  );
  assert.equal(
    shouldCloseOnViewportResize(
      { width: 390, height: 844 },
      { width: 398, height: 844 }
    ),
    false,
    "8px mikro genişlik oynaması popover'ı kapatmamalı"
  );
  assert.equal(
    shouldCloseOnViewportResize(
      { width: 390, height: 844 },
      { width: 844, height: 390 }
    ),
    true,
    "Ekran döndürme (yatay/dikey) popover'ı kapatmalı"
  );
  assert.equal(
    shouldCloseOnViewportResize(
      { width: 390, height: 844 },
      { width: 390, height: 520 }
    ),
    true,
    "Büyük yükseklik değişimi (sanal klavye/bölünmüş ekran) popover'ı kapatmalı"
  );

  // 4) Uyarlanabilir açılış koreografisi: sıcak önbellekte hızlı, soğuk yüklemede dengeli, reduced-motion'da minimum
  const warm = computeFreshLoaderDurations(45, false);
  const cold = computeFreshLoaderDurations(620, false);
  const reduced = computeFreshLoaderDurations(620, true);
  assert.ok(
    warm.readyDelayMs + warm.exitDelayMs < cold.readyDelayMs + cold.exitDelayMs,
    "Sıcak önbellek açılışı soğuk yüklemeden belirgin şekilde daha kısa olmalı"
  );
  assert.ok(
    warm.readyDelayMs + warm.exitDelayMs <= 260,
    "Sıcak önbellek açılışı <= 260ms olmalı"
  );
  assert.ok(
    reduced.readyDelayMs + reduced.exitDelayMs <= 140,
    "Reduced-motion açılışı <= 140ms olmalı"
  );

  // 5) Bölüm filtresi değişiminde güvenli geri al (canUndoQueueEntry)
  const sampleLastUndo = {
    id: "PV-005",
    deckId: "PV" as const,
  };
  assert.equal(
    canUndoQueueEntry({
      lastUndo: sampleLastUndo,
      deckId: "PV",
      queueIndex: 1,
      previousQueueItemId: "PV-005",
    }),
    true
  );
  assert.equal(
    canUndoQueueEntry({
      lastUndo: sampleLastUndo,
      deckId: "PV",
      queueIndex: 1,
      previousQueueItemId: "PV-001",
    }),
    false,
    "Önceki sıradaki kart ID'si son undo kaydıyla uyuşmuyorsa geri alma engellenmeli"
  );
  assert.equal(
    canUndoQueueEntry({
      lastUndo: sampleLastUndo,
      deckId: "PV",
      queueIndex: 0,
      previousQueueItemId: "PV-005",
    }),
    false
  );
  assert.equal(
    canUndoQueueEntry({
      lastUndo: sampleLastUndo,
      deckId: "A1",
      queueIndex: 1,
      previousQueueItemId: "PV-005",
    }),
    false
  );

  // 6) Yeni spring presetleri fiziksel tutarlılık kontrolü
  const overlaySpring = SPRING_OVERLAY as { stiffness: number; damping: number };
  const microPopSpring = SPRING_MICRO_POP as { stiffness: number; damping: number };
  assert.ok(overlaySpring.stiffness > 300 && overlaySpring.damping >= 28);
  assert.ok(microPopSpring.stiffness > 350 && microPopSpring.damping >= 24);

  // 7) Cümle kapsamlı konuşma takip eşleştiricisi (gereksiz re-render engeli)
  const activeSnap = {
    sessionId: 1,
    status: "playing" as const,
    trackingId: "card-1:slide-0",
    text: "Keep up the good work.",
    activeWordIndex: 2,
    totalWords: 5,
    progress: 0.4,
    speedMode: "normal" as const,
    timingSource: "audio" as const,
  };
  assert.equal(
    doesSnapshotMatchSentence(activeSnap, "card-1:slide-0", "keep up the good work."),
    true
  );
  assert.equal(
    doesSnapshotMatchSentence(activeSnap, "card-2:slide-0", "keep up the good work."),
    false,
    "Farklı trackingId'li bileşen aynı metne sahip olsa bile tetiklenmemeli"
  );
  assert.equal(
    doesSnapshotMatchSentence(
      { ...activeSnap, trackingId: undefined },
      undefined,
      "keep up the good work."
    ),
    true
  );
  assert.equal(
    doesSnapshotMatchSentence(null, "card-1:slide-0", "keep up the good work."),
    false
  );

  // 8) speech.ts onCancel sözleşmesi: stopSpeech() aktif oturumu iptal edince onCancel çalışmalı, onEnd çalışmamalı
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevUtterance = (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
  let cancelCalled = 0;
  let endCalled = 0;
  try {
    class MockUtterance {
      text: string;
      lang = "";
      rate = 1;
      pitch = 1;
      volume = 1;
      voice: unknown = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((ev: { error?: string }) => void) | null = null;
      onboundary: ((ev: { charIndex?: number; name?: string }) => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    const mockSynth = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [],
      cancel: () => {
        mockSynth.speaking = false;
      },
      speak: () => {
        mockSynth.speaking = true;
      },
      resume: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = MockUtterance;
    (globalThis as Record<string, unknown>).window = {
      speechSynthesis: mockSynth,
    };

    const started = speakText("testing", {
      accent: "en-US",
      rate: 1,
      onEnd: () => {
        endCalled += 1;
      },
      onCancel: () => {
        cancelCalled += 1;
      },
    });
    assert.equal(started, true);
    stopSpeech();
    assert.equal(cancelCalled, 1, "stopSpeech() aktif oturumun onCancel geri çağrısını tetiklemeli");
    assert.equal(endCalled, 0, "İptal edilen oturumda onEnd çağrılmamalı");
  } finally {
    stopSpeech();
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
    if (prevUtterance === undefined) {
      delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance;
    } else {
      (globalThis as Record<string, unknown>).SpeechSynthesisUtterance = prevUtterance;
    }
  }
});

test("Offline Piper TTS & Türkçe ses tutarlılığı: WASM bütünlüğü, ses eşleme, aksan geçişi, stderr toleransı ve yedekleme", () => {
  // 1) Piper WASM çalışma zamanı ikili dosyalarının eksiksiz ve geçerli olduğunu doğrula
  const piperDir = path.resolve(process.cwd(), "public", "piper-wasm");
  const expectedFiles = [
    "ort-wasm-simd-threaded.mjs",
    "ort-wasm-simd-threaded.wasm",
    "piper_phonemize.mjs",
    "piper_phonemize.wasm",
    "piper_phonemize.data",
  ];
  for (const filename of expectedFiles) {
    const fullPath = path.join(piperDir, filename);
    assert.ok(fs.existsSync(fullPath), `Eksik Piper çalışma zamanı dosyası: ${filename}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 10_000, `${filename} boş veya bozuk (${stat.size} bayt)`);
    if (filename.endsWith(".wasm")) {
      const head = fs.readFileSync(fullPath).subarray(0, 4);
      assert.equal(
        head.toString("hex"),
        "0061736d",
        `${filename} geçerli WebAssembly (\\0asm) başlığına sahip olmalı`
      );
    }
  }
  const piperDataSize = fs.statSync(path.join(piperDir, "piper_phonemize.data")).size;
  assert.equal(
    piperDataSize,
    18077249,
    "piper_phonemize.data boyutu piper_phonemize.mjs remote_package_size ile birebir eşleşmeli"
  );

  // 2) Türkçe ses çözümleme: UI (VoiceManager/Settings) ve çalışma zamanı %100 aynı sesi seçmeli
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("tr_TR-fahrettin-medium", []),
    "tr_TR-fahrettin-medium",
    "OPFS listesi henüz yokken kayıtlı tercih korunmalı"
  );
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("tr_TR-dfki-medium", ["tr_TR-fahrettin-medium"]),
    "tr_TR-fahrettin-medium",
    "Varsayılan DFKI yüklü değilse yalnızca indirilmiş Fahrettin sesi seçilmeli"
  );
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("tr_TR-fettah-medium", [
      "tr_TR-dfki-medium",
      "tr_TR-fettah-medium",
    ]),
    "tr_TR-fettah-medium",
    "Birden fazla Türkçe ses yüklüyse kullanıcının seçtiği Fettah korunmalı"
  );
  assert.equal(
    resolveLocalNeuralTurkishVoiceId("tr_TR-fettah-medium", ["tr_TR-fahrettin-medium"]),
    "tr_TR-fahrettin-medium",
    "Seçili Türkçe ses silindiyse kalan indirilmiş Türkçe sese geçilmeli"
  );

  // 3) İngilizce ses çözümleme + Aksan (US ↔ UK) geçişi tutarlılığı
  assert.equal(
    resolveLocalNeuralVoiceId("en_US-lessac-medium", "en-GB", ["en_GB-alba-medium"]),
    "en_GB-alba-medium",
    "Yüklü olmayan US sesi yerine cihazda yüklü UK sesi çözülmeli"
  );
  assert.equal(
    resolveVoiceForAccentSwitch("en_US-lessac-medium", "en-GB", ["en_US-lessac-medium"]),
    "auto",
    "UK aksanına geçince yalnızca US yüklüyse ses 'auto'ya geçip US sesinde takılı kalmamalı"
  );
  assert.equal(
    resolveVoiceForAccentSwitch("en_US-lessac-medium", "en-GB", [
      "en_US-lessac-medium",
      "en_GB-alan-medium",
    ]),
    "en_GB-alan-medium",
    "UK aksanına geçince cihazda yüklü UK sesi otomatik seçilmeli"
  );
  assert.equal(
    resolveVoiceForAccentSwitch("en_GB-alba-medium", "en-GB", ["en_GB-alba-medium"]),
    "en_GB-alba-medium",
    "Aynı aksandaki ses seçimi korunmalı"
  );

  // 4) eSpeak-ng stderr uyarıları geçerli JSON çıktı varken fonemleştirmeyi bozmamalı
  const parsedWithWarn = parsePhonemizerRunResult(
    ['{"phonemes":["m","ˈ","e","ɾ","h","a","b","a"]}'],
    ["Warning: unknown symbol or locale hint"]
  );
  assert.deepEqual(parsedWithWarn.phonemes, ["m", "ˈ", "e", "ɾ", "h", "a", "b", "a"]);

  assert.throws(
    () => parsePhonemizerRunResult([], ["fatal: espeak data missing"]),
    /fatal: espeak data missing/,
    "Geçerli JSON yoksa stderr detayıyla hata fırlatmalı"
  );

  // 5) Senkron tercih güncellemesi ve yedekleme roundtrip'i Türkçe sesi korumalı
  configureSpeechPreferences({
    engine: "local-neural",
    voice: "en_GB-alba-medium",
    turkishVoice: "tr_TR-fettah-medium",
  });
  const prefs = getSpeechPreferences();
  assert.equal(prefs.engine, "local-neural");
  assert.equal(prefs.voice, "en_GB-alba-medium");
  assert.equal(prefs.turkishVoice, "tr_TR-fettah-medium");

  const exported = exportProgressJson(
    {},
    normalizeSettings({
      ttsEngine: "local-neural",
      ttsVoice: "en_GB-alba-medium",
      ttsTurkishVoice: "tr_TR-fahrettin-medium",
      listeningSpeakTurkish: false,
    }),
    createDefaultDeckCursors()
  );
  const imported = parseProgressJson(exported);
  assert.equal(imported.settings?.ttsTurkishVoice, "tr_TR-fahrettin-medium");
  assert.equal(imported.settings?.listeningSpeakTurkish, false);
});

test("settings-navigation: kategorili gezinme yığını, canlı özetler, Türkçe arama ve drill-down animasyonu", () => {
  // 1) Navigation stack push / pop / cycle guard / back labels
  let nav = createInitialSettingsNav();
  assert.equal(getCurrentSettingsRoute(nav), "root");
  assert.equal(canGoBackSettings(nav), false);
  assert.equal(getSettingsRouteTitle("root"), "Ayarlar");

  // Pop at root is a safe no-op
  assert.deepEqual(popSettingsCategory(nav), nav);

  // Drill into listening
  nav = pushSettingsCategory(nav, "listening");
  assert.equal(getCurrentSettingsRoute(nav), "listening");
  assert.equal(nav.direction, 1);
  assert.equal(canGoBackSettings(nav), true);
  assert.equal(getSettingsBackLabel(nav), "Ayarlar");
  assert.equal(getSettingsRouteTitle("listening"), "Dinleme Modu");

  // Duplicate push is a no-op
  assert.equal(pushSettingsCategory(nav, "listening"), nav);

  // Deep-link from listening -> audio (e.g. Turkish AI voice button)
  nav = pushSettingsCategory(nav, "audio");
  assert.deepEqual(nav.stack, ["root", "listening", "audio"]);
  assert.equal(nav.direction, 1);
  assert.equal(getSettingsBackLabel(nav), "Dinleme");

  // Ancestor jump prevents stack cycles
  const backToListening = pushSettingsCategory(nav, "listening");
  assert.deepEqual(backToListening.stack, ["root", "listening"]);
  assert.equal(backToListening.direction, -1);

  // Standard pop walks back audio -> listening -> root
  nav = popSettingsCategory(nav);
  assert.equal(getCurrentSettingsRoute(nav), "listening");
  assert.equal(nav.direction, -1);
  nav = popSettingsCategory(nav);
  assert.equal(getCurrentSettingsRoute(nav), "root");
  assert.equal(canGoBackSettings(nav), false);

  // 2) Turkish-normalized instant settings search
  assert.equal(normalizeTurkishSearchText("TÜRKÇE Hız Işık"), "turkce hiz isik");

  const trHits = searchSettingsEntries("turkce", false);
  assert.ok(trHits.some((h) => h.id === "turkish-voices" && h.category === "audio" && h.voiceTab === "tr"));

  const themeHits = searchSettingsEntries("koyu tema", false);
  assert.ok(themeHits.some((h) => h.id === "theme" && h.category === "general"));

  const resetHits = searchSettingsEntries("sıfırla", false);
  assert.ok(resetHits.some((h) => h.id === "reset-progress" && h.category === "data"));
  assert.ok(resetHits.some((h) => h.id === "reset-grammar" && h.category === "data"));
  assert.ok(resetHits.some((h) => h.id === "reset-cards" && h.category === "data"));
  assert.ok(resetHits.some((h) => h.id === "reset-audio-quiz" && h.category === "data"));

  const grammarResetHits = searchSettingsEntries("gramer sifirla", false);
  assert.ok(grammarResetHits.some((h) => h.id === "reset-grammar" && h.category === "data"));
  const cardsResetHits = searchSettingsEntries("kart sıfırla", false);
  assert.ok(cardsResetHits.some((h) => h.id === "reset-cards" && h.category === "data"));
  const quizResetHits = searchSettingsEntries("duy ve sec sifirla", false);
  assert.ok(quizResetHits.some((h) => h.id === "reset-audio-quiz" && h.category === "data"));

  // Active-deck entries appear only when studying a deck
  assert.equal(searchSettingsEntries("harf", false).length, 0);
  assert.ok(searchSettingsEntries("harf", true).some((h) => h.id === "section-jump" && h.category === "deck"));
  assert.equal(searchSettingsEntries("   ", true).length, 0);

  // 3) Real progress stats & live category summaries
  const stats = computeSettingsProgressStats({
    "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 1 },
    "A1-0002": { id: "A1-0002", status: "biliyorum", updatedAt: 2 },
    "A1-0003": { id: "A1-0003", status: "bilmiyorum", updatedAt: 3 },
  });
  assert.deepEqual(stats, { knownCount: 2, unknownCount: 1, reviewedCount: 3 });

  const summaries = buildSettingsCategorySummaries({
    settings: normalizeSettings({
      theme: "dark",
      direction: "tr-en",
      order: "shuffle",
      exampleLayout: "list",
      sentenceReadingMode: "sync-only",
      ttsEngine: "local-neural",
      ttsVoice: "en_GB-alba-medium",
      accent: "en-GB",
      rate: 0.75,
      autoSpeak: true,
      listeningMode: true,
      listeningPauseSec: 3,
      listeningSpeakTurkish: true,
      listeningSpeakExample: false,
      revealImmediate: true,
      skipKnown: true,
    }),
    activeDeck: "A1",
    storedLocalVoices: ["en_GB-alba-medium", "tr_TR-fettah-medium"],
    lexiconOfflineReady: true,
    audioCacheCount: 4,
    audioCacheBytes: 512_000,
    knownCount: 2,
    unknownCount: 1,
    grammarCompletedUnits: 3,
    grammarSolvedExercises: 21,
  });

  assert.ok(summaries.deck.includes("A1") && summaries.deck.includes("Karışık"));
  assert.ok(summaries.general.includes("Koyu tema") && summaries.general.includes("Dikey liste"));
  assert.ok(summaries.study.includes("TR → EN") && summaries.study.includes("Hemen göster"));
  assert.ok(summaries.audio.includes("Alba") && summaries.audio.includes("UK") && summaries.audio.includes("0.75×"));
  assert.ok(summaries.listening.includes("Açık") && summaries.listening.includes("3 sn") && summaries.listening.includes("TR anlam"));
  assert.ok(
    summaries.data.includes("2 bilinen") &&
      summaries.data.includes("3 gramer ünitesi") &&
      summaries.data.includes("2 ses paketi") &&
      summaries.data.includes("Çevrimdışı hazır")
  );

  // 4) Drill-down animation variants respect direction & reduced motion
  const fwd = computeSettingsDrillVariants(1, false);
  const back = computeSettingsDrillVariants(-1, false);
  const reduced = computeSettingsDrillVariants(1, true);
  assert.ok(fwd.initial.x > 0 && fwd.exit.x < 0);
  assert.ok(back.initial.x < 0 && back.exit.x > 0);
  assert.equal(reduced.initial.x, 0);
  assert.equal(reduced.exit.x, 0);
  assert.equal(SPRING_SETTINGS_DRILL.type, "spring");
});

test("mobile-phase-1: kaldığın yerden devam et önerisi, mobil alt sekme durumu ve tema rengi uyumu", () => {
  const miniBundle: LexiconBundle = {
    v: 1,
    builtAt: "2026-12-11T00:00:00Z",
    total: 4,
    counts: { A1: 2, A2: 1, B1: 1, B2: 0, C1: 0, C2: 0, PV: 0, GK: 0, ED: 0 },
    sections: { A1: ["A"], A2: ["B"], B1: ["C"], B2: [], C1: [], C2: [], PV: [], GK: [], ED: [] },
    items: [
      { id: "A1-0001", t: "A1", c: "A", w: "apple", tr: "elma", s: "A" },
      { id: "A1-0002", t: "A1", c: "A", w: "ask", tr: "sormak", s: "A" },
      { id: "A2-0001", t: "A2", c: "B", w: "bridge", tr: "köprü", s: "B" },
      { id: "B1-0001", t: "B1", c: "C", w: "create", tr: "oluşturmak", s: "C" },
    ],
  };

  // 1) Yeni kullanıcı: A1 başlangıç önerisi (isResume = false)
  const fresh = resolveResumeDeckSuggestion(
    miniBundle,
    {},
    createDefaultDeckCursors(),
    null
  );
  assert.equal(fresh.deckId, "A1");
  assert.equal(fresh.isResume, false);
  assert.equal(fresh.currentPosition, 1);
  assert.equal(fresh.totalCount, 2);

  // 2) Kayıtlı lastActiveDeck önceliklidir ve 1-tabanlı konumu doğru verir
  const cursorsB1 = { ...createDefaultDeckCursors(), B1: 0, A1: 1 };
  const fromLast = resolveResumeDeckSuggestion(
    miniBundle,
    {
      "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 100 },
    },
    cursorsB1,
    "A1"
  );
  assert.equal(fromLast.deckId, "A1");
  assert.equal(fromLast.isResume, true);
  assert.equal(fromLast.currentPosition, 2);
  assert.equal(fromLast.knownCount, 1);
  assert.equal(fromLast.progressPct, 50);

  // 3) Eski kullanıcı (lastActiveDeck null): en güncel updatedAt kaydının destesini bulur
  const inferred = resolveResumeDeckSuggestion(
    miniBundle,
    {
      "A1-0001": { id: "A1-0001", status: "biliyorum", updatedAt: 100 },
      "B1-0001": { id: "B1-0001", status: "biliyorum", updatedAt: 500 },
    },
    createDefaultDeckCursors(),
    null
  );
  assert.equal(inferred.deckId, "B1");
  assert.equal(inferred.isResume, true);

  // 4) lastActiveDeck "WEAK" ama bilmediklerim boşsa güvenli geri dönüş yapar
  const emptyWeakFallback = resolveResumeDeckSuggestion(
    miniBundle,
    {
      "A2-0001": { id: "A2-0001", status: "biliyorum", updatedAt: 300 },
    },
    createDefaultDeckCursors(),
    "WEAK"
  );
  assert.equal(emptyWeakFallback.deckId, "A2");
  assert.equal(emptyWeakFallback.isResume, true);

  // 5) Mobil alt sekme aktiflik ve görünürlük kuralları
  assert.equal(
    resolveMobileBottomNavTab({ screen: "decks", homeMode: "cards", settingsOpen: false }),
    "cards"
  );
  assert.equal(
    resolveMobileBottomNavTab({ screen: "decks", homeMode: "audio-quiz", settingsOpen: false }),
    "audio-quiz"
  );
  assert.equal(
    resolveMobileBottomNavTab({ screen: "list", homeMode: "cards", settingsOpen: false }),
    "list"
  );
  assert.equal(
    resolveMobileBottomNavTab({ screen: "decks", homeMode: "cards", settingsOpen: true }),
    "settings"
  );
  assert.equal(shouldShowMobileBottomNav("decks"), true);
  assert.equal(shouldShowMobileBottomNav("list"), true);
  assert.equal(shouldShowMobileBottomNav("study"), false);
  assert.equal(shouldShowMobileBottomNav("audio-quiz"), false);

  // 6) Tema durum çubuğu renkleri CSS yüzey renkleriyle birebir uyumlu
  assert.equal(DARK_THEME_COLOR, "#09090b");
  assert.equal(LIGHT_THEME_COLOR, "#f7f7f5");
});

test("mobile-phase-2: dokunsal titreşim, Wake Lock / Media Session, kenar kaydırma geri ve ilk açılış ipucu", () => {
  // 1) Haptics ayar normalizasyonu ve arama kaydı
  assert.equal(DEFAULT_ENGLISH_SETTINGS.haptics, true);
  assert.equal(normalizeSettings({}).haptics, true);
  assert.equal(normalizeSettings({ haptics: false }).haptics, false);
  const hapticSearch = searchSettingsEntries("titreşim", false);
  assert.ok(
    hapticSearch.some((e) => e.id === "haptics" && e.category === "general"),
    "Ayarlar aramasında 'titreşim' dokunsal titreşimi bulmalı"
  );

  // 2) Haptic tetikleme: kapalı/desteksiz sessiz no-op, açıkken doğru ms kalıbı
  const calls: Array<number | number[]> = [];
  const fakeNav = {
    vibrate: (pattern: number | number[]) => {
      calls.push(pattern);
      return true;
    },
  };
  assert.equal(isHapticsSupported(fakeNav), true);
  assert.equal(isHapticsSupported({}), false);
  assert.equal(
    triggerHaptic("known", false, { nav: fakeNav, ignoreReducedMotion: true }),
    false
  );
  assert.equal(calls.length, 0);
  assert.equal(
    triggerHaptic("known", true, { nav: fakeNav, ignoreReducedMotion: true }),
    true
  );
  assert.equal(
    triggerHaptic("unknown", true, { nav: fakeNav, ignoreReducedMotion: true }),
    true
  );
  assert.equal(
    triggerHaptic("success", true, { nav: fakeNav, ignoreReducedMotion: true }),
    true
  );
  assert.deepEqual(calls, [
    HAPTIC_PATTERNS.known,
    [...(HAPTIC_PATTERNS.unknown as readonly number[])],
    [...(HAPTIC_PATTERNS.success as readonly number[])],
  ]);

  // 3) Wake Lock & Media Session yardımcıları
  assert.equal(shouldKeepScreenAwake({ listeningActive: true }), true);
  assert.equal(shouldKeepScreenAwake({ audioQuizActive: true }), true);
  assert.equal(
    shouldKeepScreenAwake({ listeningActive: false, audioQuizActive: false }),
    false
  );
  assert.equal(isWakeLockSupported({}), false);
  assert.equal(isMediaSessionSupported({}), false);

  const enTrMeta = buildStudyMediaMetadata({
    item: { w: "resilient", tr: "dayanıklı, çabuk toparlanan", t: "B2" },
    deckLabel: "B2 Orta-İleri",
    direction: "en-tr",
  });
  assert.equal(enTrMeta.title, "resilient");
  assert.equal(enTrMeta.artist, "dayanıklı, çabuk toparlanan");
  assert.equal(enTrMeta.album, "İngilizce · B2 Orta-İleri");
  assert.equal(enTrMeta.artwork.length, 2);

  const trEnMeta = buildStudyMediaMetadata({
    item: { w: "resilient", tr: "dayanıklı", t: "B2" },
    deckLabel: "B2 Orta-İleri",
    direction: "tr-en",
  });
  assert.equal(trEnMeta.title, "dayanıklı");
  assert.equal(trEnMeta.artist, "resilient");

  // 4) Sol kenar geri kaydırma matematiği
  assert.equal(canStartEdgeSwipe(0, true), true);
  assert.equal(canStartEdgeSwipe(EDGE_SWIPE_START_ZONE_PX, true), true);
  assert.equal(canStartEdgeSwipe(EDGE_SWIPE_START_ZONE_PX + 1, true), false);
  assert.equal(canStartEdgeSwipe(8, false), false);

  // Dikey kaydırma anında iptal eder
  const verticalCancel = evaluateEdgeSwipeMove({
    startX: 10,
    startY: 200,
    currentX: 20,
    currentY: 245,
  });
  assert.equal(verticalCancel.cancelled, true);
  assert.equal(verticalCancel.active, false);

  // Sağ yönde yeterli çekme aktif olur ve ilerleme 0..1 arasında kalır
  const midPull = evaluateEdgeSwipeMove({
    startX: 10,
    startY: 200,
    currentX: 10 + EDGE_SWIPE_COMMIT_DX / 2,
    currentY: 204,
  });
  assert.equal(midPull.active, true);
  assert.equal(midPull.cancelled, false);
  assert.equal(midPull.progress, 0.5);

  assert.equal(shouldCommitEdgeSwipe({ dx: EDGE_SWIPE_COMMIT_DX, velocityX: 0.1 }), true);
  assert.equal(shouldCommitEdgeSwipe({ dx: 52, velocityX: 0.6 }), true);
  assert.equal(shouldCommitEdgeSwipe({ dx: 52, velocityX: 0.2 }), false);

  // 5) İlk açılış tek seferlik kaydırma ipucu görünürlük kuralları
  assert.equal(
    shouldShowStudyGestureHint({
      hasSeen: false,
      isFinished: false,
      isExploring: false,
      listeningActive: false,
      revealed: false,
    }),
    true
  );
  assert.equal(
    shouldShowStudyGestureHint({
      hasSeen: true,
      isFinished: false,
      isExploring: false,
      listeningActive: false,
      revealed: false,
    }),
    false
  );
  assert.equal(
    shouldShowStudyGestureHint({
      hasSeen: false,
      isFinished: false,
      isExploring: false,
      listeningActive: false,
      revealed: true,
    }),
    false
  );
  assert.equal(
    shouldShowStudyGestureHint({
      hasSeen: false,
      isFinished: false,
      isExploring: false,
      listeningActive: true,
      revealed: false,
    }),
    false
  );
});

test("46) Mobil Aşama 3: sözlük satır kaydırma matematiği ve yatay filtre çip eksiksizliği", () => {
  // 1) Deadzone altındaki küçük hareketler tetiklenmez
  const micro = evaluateRowSwipeMove({
    startX: 150,
    startY: 300,
    currentX: 150 + ROW_SWIPE_ACTIVATION_DX - 2,
    currentY: 302,
  });
  assert.equal(micro.active, false);
  assert.equal(micro.cancelled, false);
  assert.equal(micro.offsetX, 0);

  // 2) Dikey kaydırma anında yatay satır kaydırmayı iptal eder (liste akışını korur)
  const vertical = evaluateRowSwipeMove({
    startX: 150,
    startY: 300,
    currentX: 162,
    currentY: 332,
  });
  assert.equal(vertical.cancelled, true);
  assert.equal(vertical.active, false);

  // 3) Sağa çekme (Biliyorum) sönümlenir ve ROW_SWIPE_MAX_DX sınırını aşmaz
  const rightMid = evaluateRowSwipeMove({
    startX: 100,
    startY: 300,
    currentX: 100 + ROW_SWIPE_COMMIT_DX / 2,
    currentY: 303,
  });
  assert.equal(rightMid.active, true);
  assert.equal(rightMid.cancelled, false);
  assert.equal(rightMid.direction, 1);
  assert.equal(rightMid.ready, false);
  assert.equal(rightMid.progress, 0.5);

  const rightExtreme = evaluateRowSwipeMove({
    startX: 100,
    startY: 300,
    currentX: 380,
    currentY: 305,
    locked: true,
  });
  assert.equal(rightExtreme.active, true);
  assert.equal(rightExtreme.direction, 1);
  assert.equal(rightExtreme.ready, true);
  assert.equal(rightExtreme.offsetX, ROW_SWIPE_MAX_DX);

  // 4) Sola çekme (Bilmiyorum) negatif yönde sönümlenir
  const leftExtreme = evaluateRowSwipeMove({
    startX: 300,
    startY: 300,
    currentX: 20,
    currentY: 302,
    locked: true,
  });
  assert.equal(leftExtreme.active, true);
  assert.equal(leftExtreme.direction, -1);
  assert.equal(leftExtreme.ready, true);
  assert.equal(leftExtreme.offsetX, -ROW_SWIPE_MAX_DX);

  // 5) Bırakma eşikleri (mesafe + hızlı savurma)
  assert.equal(
    shouldCommitRowSwipe({ dx: ROW_SWIPE_COMMIT_DX, velocityX: 0.05 }),
    "biliyorum"
  );
  assert.equal(
    shouldCommitRowSwipe({ dx: -ROW_SWIPE_COMMIT_DX, velocityX: -0.05 }),
    "bilmiyorum"
  );
  assert.equal(
    shouldCommitRowSwipe({ dx: 44, velocityX: ROW_SWIPE_COMMIT_VELOCITY + 0.1 }),
    "biliyorum"
  );
  assert.equal(
    shouldCommitRowSwipe({ dx: -44, velocityX: -(ROW_SWIPE_COMMIT_VELOCITY + 0.1) }),
    "bilmiyorum"
  );
  // Ters yönlü hız yanlışlıkla işaretleme yapmamalı
  assert.equal(
    shouldCommitRowSwipe({ dx: 44, velocityX: -0.8 }),
    null
  );
  // Yetersiz mesafe ve düşük hız iptal edilmeli
  assert.equal(
    shouldCommitRowSwipe({ dx: 40, velocityX: 0.1 }),
    null
  );

  // 6) Yatay filtre çipleri tüm durumları ve tüm lexicon track'lerini kapsamalı
  assert.deepEqual(
    WORD_LIST_STATUS_CHIPS.map((c) => c.value),
    ["ALL", "bilmiyorum", "biliyorum", "none"]
  );
  assert.deepEqual(
    WORD_LIST_DECK_CHIPS.map((c) => c.value),
    ["ALL", ...LEXICON_TRACKS]
  );
  for (const chip of WORD_LIST_DECK_CHIPS) {
    assert.ok(chip.shortLabel.length > 0 && chip.ariaLabel.length > 0);
  }
});

test("range-translation: çift yönlü (EN↔TR) sürükle-seç aralık çevirisi, tam cümle ve telaffuz temizliği", () => {
  assert.equal(RANGE_LONG_PRESS_MS, 220);
  assert.equal(RANGE_LONG_PRESS_CANCEL_PX, 14);

  // 1) Ters yönlü sürükleme (sağdan sola) normalize edilmeli
  const reversed = normalizeTokenRange(10, 5);
  assert.equal(reversed.start, 5);
  assert.equal(reversed.end, 10);
  assert.equal(reversed.count, 6);
  assert.deepEqual(reversed.indices, [5, 6, 7, 8, 9, 10]);

  // 2) Telaffuz metni baştaki/sondaki tırnak ve noktalama fazlalıklarını temizlemeli
  assert.equal(
    cleanTextForRangeSpeech('  “from my childhood by the sea.”  '),
    "from my childhood by the sea"
  );

  // Gerçek lexicon paketiyle "childhood" kartı ve ek örnekleri test et
  const lexiconPath = path.resolve(
    process.cwd(),
    "public",
    "data",
    "ingilizce-lexicon.v1.json"
  );
  const fullBundle = JSON.parse(
    fs.readFileSync(lexiconPath, "utf8")
  ) as LexiconBundle;
  const childhoodItem = fullBundle.items.find((it) => it.w === "childhood");
  assert.ok(childhoodItem, "childhood kartı sözlükte bulunmalı");

  const enMain = "I have so many happy memories from my childhood by the sea.";
  const trMain = "Deniz kenarındaki çocukluğumdan çok fazla mutlu anım var.";

  // 3) Kullanıcının birebir örneği (EN → TR): "from my childhood by the sea"
  // İndeksler: 0:I 1:have 2:so 3:many 4:happy 5:memories 6:from 7:my 8:childhood 9:by 10:the 11:sea
  const enRangeMain = translateEnglishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startWordIndex: 6,
    endWordIndex: 11,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(enRangeMain.direction, "en-to-tr");
  assert.equal(enRangeMain.enText, "from my childhood by the sea");
  assert.equal(enRangeMain.speakText, "from my childhood by the sea");
  assert.deepEqual(enRangeMain.enWordIndices, [6, 7, 8, 9, 10, 11]);
  assert.equal(enRangeMain.trText, "Deniz kenarındaki çocukluğumdan");
  assert.deepEqual(enRangeMain.trWordIndices, [0, 1, 2]);
  assert.equal(enRangeMain.found, true);

  // 4) Aynı cümlede ters sürükleme (11 → 6) birebir aynı sonucu üretmeli
  const enRangeMainReversed = translateEnglishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startWordIndex: 11,
    endWordIndex: 6,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(enRangeMainReversed.enText, enRangeMain.enText);
  assert.equal(enRangeMainReversed.trText, enRangeMain.trText);

  // 5) Aynı cümlede başka bir dilim (EN → TR): "so many happy memories" (2..5)
  const enRangeMemories = translateEnglishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startWordIndex: 2,
    endWordIndex: 5,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(enRangeMemories.enText, "so many happy memories");
  assert.equal(enRangeMemories.trText, "çok fazla mutlu anım");
  assert.equal(enRangeMemories.found, true);

  // 6) Sahiplenilmemiş "bir" ara kelimesinin köprülenmesi (EN → TR): "in a quiet village"
  // 0:She 1:spent 2:her 3:whole 4:childhood 5:in 6:a 7:quiet 8:village
  const enVillage = "She spent her whole childhood in a quiet village.";
  const trVillage = "Bütün çocukluğunu sakin bir köyde geçirdi.";
  const enRangeVillage = translateEnglishRange({
    englishSentence: enVillage,
    turkishSentence: trVillage,
    startWordIndex: 5,
    endWordIndex: 8,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(enRangeVillage.enText, "in a quiet village");
  assert.equal(enRangeVillage.trText, "sakin bir köyde");
  assert.equal(enRangeVillage.found, true);

  // 7) Ters yönlü seçim (TR → EN): "Deniz kenarındaki çocukluğumdan" (0..2)
  // Türkçe -um-dan ekinden gelen baştaki "from my" İngilizce köprüleri otomatik dahil edilmeli
  const trRangeMain = translateTurkishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startTrWordIndex: 0,
    endTrWordIndex: 2,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(trRangeMain.direction, "tr-to-en");
  assert.equal(trRangeMain.trText, "Deniz kenarındaki çocukluğumdan");
  assert.equal(trRangeMain.enText, "from my childhood by the sea");
  assert.equal(trRangeMain.speakText, "from my childhood by the sea");
  assert.deepEqual(trRangeMain.trWordIndices, [0, 1, 2]);
  assert.equal(trRangeMain.found, true);

  // 8) TR → EN ikinci cümle: "sakin bir köyde" (2..4) -> "in a quiet village"
  const trRangeVillage = translateTurkishRange({
    englishSentence: enVillage,
    turkishSentence: trVillage,
    startTrWordIndex: 2,
    endTrWordIndex: 4,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(trRangeVillage.trText, "sakin bir köyde");
  assert.equal(trRangeVillage.enText, "in a quiet village");
  assert.equal(trRangeVillage.found, true);

  // 9) Yalnızca işlev kelimelerinden oluşan parçalar ("from my") hata vermeden kısa sözlük yedeği dönmeli
  const functionOnly = translateEnglishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startWordIndex: 6,
    endWordIndex: 7,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(functionOnly.enText, "from my");
  assert.equal(functionOnly.speakText, "from my");
  assert.ok(
    functionOnly.trText.trim().length >= 2,
    `İşlev kelimesi aralığı boş olmamalı: "${functionOnly.trText}"`
  );

  // 10) Komple cümle seçimi (EN → TR: 0..11) tek kelime bile kırpmadan tam Türkçe cümleyi dönmeli
  const fullEnToTr = translateEnglishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startWordIndex: 0,
    endWordIndex: 11,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(
    fullEnToTr.enText,
    "I have so many happy memories from my childhood by the sea"
  );
  assert.equal(
    fullEnToTr.trText,
    "Deniz kenarındaki çocukluğumdan çok fazla mutlu anım var."
  );
  assert.deepEqual(fullEnToTr.enWordIndices, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(fullEnToTr.trWordIndices, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(fullEnToTr.found, true);

  // 11) Komple cümle seçimi (TR → EN: 0..7) tam İngilizce cümleyi ve tüm indeksleri dönmeli
  const fullTrToEn = translateTurkishRange({
    englishSentence: enMain,
    turkishSentence: trMain,
    startTrWordIndex: 0,
    endTrWordIndex: 7,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(
    fullTrToEn.enText,
    "I have so many happy memories from my childhood by the sea"
  );
  assert.equal(
    fullTrToEn.speakText,
    "I have so many happy memories from my childhood by the sea"
  );
  assert.equal(
    fullTrToEn.trText,
    "Deniz kenarındaki çocukluğumdan çok fazla mutlu anım var."
  );
  assert.deepEqual(fullTrToEn.enWordIndices, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(fullTrToEn.trWordIndices, [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(fullTrToEn.found, true);

  // 12) Uçlarda hizalanmayan akış kelimeleri olan cümlede bile komple seçim eksiksiz dönmeli
  const unalignedBoundaryEn = "Honestly, she spent her whole childhood there.";
  const unalignedBoundaryTr = "Açıkçası bütün çocukluğunu orada geçirdi zaten.";
  const fullBoundaryEn = translateEnglishRange({
    englishSentence: unalignedBoundaryEn,
    turkishSentence: unalignedBoundaryTr,
    startWordIndex: 0,
    endWordIndex: 6,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(fullBoundaryEn.trText, unalignedBoundaryTr);
  assert.deepEqual(fullBoundaryEn.trWordIndices, [0, 1, 2, 3, 4, 5]);
  assert.equal(fullBoundaryEn.found, true);

  const fullBoundaryTr = translateTurkishRange({
    englishSentence: unalignedBoundaryEn,
    turkishSentence: unalignedBoundaryTr,
    startTrWordIndex: 0,
    endTrWordIndex: 5,
    bundle: fullBundle,
    targetWord: childhoodItem.w,
    contextItem: childhoodItem,
  });
  assert.equal(
    fullBoundaryTr.enText,
    "Honestly, she spent her whole childhood there"
  );
  assert.deepEqual(fullBoundaryTr.enWordIndices, [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(fullBoundaryTr.found, true);
});

test("range-selection-geometry: 2B çok satırlı sürükleme, aşağı/yukarı tam cümle yakalama, boşluk yapışması ve başparmak toleransı", () => {
  assert.equal(LINE_OVERSHOOT_SNAP_PX, 14);
  assert.equal(START_WORD_SNAP_PX, 18);

  // 1) İki satırlı ortalanmış cümle düzeni (childhood ana cümlesinin birebir yerleşimi):
  // Satır 1 (y: 200..226): 0:I 1:have 2:so 3:many 4:happy 5:memories 6:from 7:my 8:childhood 9:by 10:the
  // Satır 2 ortalanmış (y: 234..260): 11:sea
  const twoLineBoxes: TokenBox[] = [
    { wordIndex: 0, left: 60, right: 68, top: 200, bottom: 226 },
    { wordIndex: 1, left: 74, right: 110, top: 200, bottom: 226 },
    { wordIndex: 2, left: 116, right: 134, top: 200, bottom: 226 },
    { wordIndex: 3, left: 140, right: 180, top: 200, bottom: 226 },
    { wordIndex: 4, left: 186, right: 230, top: 200, bottom: 226 },
    { wordIndex: 5, left: 236, right: 306, top: 200, bottom: 226 },
    { wordIndex: 6, left: 312, right: 348, top: 200, bottom: 226 },
    { wordIndex: 7, left: 354, right: 378, top: 200, bottom: 226 },
    { wordIndex: 8, left: 384, right: 454, top: 200, bottom: 226 },
    { wordIndex: 9, left: 460, right: 478, top: 200, bottom: 226 },
    { wordIndex: 10, left: 484, right: 510, top: 200, bottom: 226 },
    // Ortalanmış kısa alt satır:
    { wordIndex: 11, left: 268, right: 302, top: 234, bottom: 260 },
  ];

  const twoLines = groupTokenRectsIntoLines(twoLineBoxes);
  assert.equal(twoLines.length, 2);
  assert.equal(twoLines[0].tokens.length, 11);
  assert.equal(twoLines[1].tokens.length, 1);
  assert.equal(twoLines[1].tokens[0].wordIndex, 11);

  // Yatay kelime içi ve kelime arası boşluk orta noktası
  assert.equal(resolveWordIndexAtPoint(twoLines, 330, 212), 6); // "from"
  assert.equal(resolveWordIndexAtPoint(twoLines, 350, 212), 6); // 348..354 arası sol yarı -> 6
  assert.equal(resolveWordIndexAtPoint(twoLines, 352, 212), 7); // 348..354 arası sağ yarı -> 7

  // Satır 1 sol ve sağ kenar boşlukları
  assert.equal(resolveWordIndexAtPoint(twoLines, 12, 212), 0);
  assert.equal(resolveWordIndexAtPoint(twoLines, 590, 212), 10);

  // Satırlar arası dikey boşluk (y: 226..234, orta = 230) -> ölü bölge yok
  assert.equal(resolveWordIndexAtPoint(twoLines, 330, 229), 6);
  assert.equal(resolveWordIndexAtPoint(twoLines, 330, 231), 11);

  // Ortalanmış 2. satırda hem sol boşlukta hem sağ boşlukta tek kelimeye ("sea") kilitlenmeli
  assert.equal(resolveWordIndexAtPoint(twoLines, 80, 248), 11);
  assert.equal(resolveWordIndexAtPoint(twoLines, 500, 248), 11);

  // 2) Aşağı doğru bastırarak sürükleme (> 14 px son satır altı): X nerede olursa olsun son kelimeye (11) kilitlenir
  assert.equal(resolveWordIndexAtPoint(twoLines, 64, 260 + 15), 11);
  assert.equal(resolveWordIndexAtPoint(twoLines, 10, 340), 11);

  // 3) Yukarı doğru bastırarak sürükleme (< ilk satır üstü - 14 px): X nerede olursa olsun ilk kelimeye (0) kilitlenir
  assert.equal(resolveWordIndexAtPoint(twoLines, 490, 200 - 15), 0);
  assert.equal(resolveWordIndexAtPoint(twoLines, 520, 120), 0);

  // 4) Üç satırlı uzun cümle + son satır altında başparmak ofset toleransı (<= 14 px yatay seçimi korur)
  const threeLineBoxes: TokenBox[] = [
    // Satır 0 (y: 100..124): 0..2
    { wordIndex: 0, left: 40, right: 110, top: 100, bottom: 124 },
    { wordIndex: 1, left: 118, right: 190, top: 100, bottom: 124 },
    { wordIndex: 2, left: 198, right: 270, top: 100, bottom: 124 },
    // Satır 1 (y: 132..156): 3..5
    { wordIndex: 3, left: 40, right: 110, top: 132, bottom: 156 },
    { wordIndex: 4, left: 118, right: 190, top: 132, bottom: 156 },
    { wordIndex: 5, left: 198, right: 270, top: 132, bottom: 156 },
    // Satır 2 (y: 164..188): 6..8
    { wordIndex: 6, left: 40, right: 110, top: 164, bottom: 188 },
    { wordIndex: 7, left: 118, right: 190, top: 164, bottom: 188 },
    { wordIndex: 8, left: 198, right: 270, top: 164, bottom: 188 },
  ];
  const threeLines = groupTokenRectsIntoLines(threeLineBoxes);
  assert.equal(threeLines.length, 3);
  assert.equal(resolveWordIndexAtPoint(threeLines, 150, 144), 4); // Orta satır orta kelime
  assert.equal(resolveWordIndexAtPoint(threeLines, 150, 160), 4); // Satır 1-2 boşluk üst yarısı
  assert.equal(resolveWordIndexAtPoint(threeLines, 150, 161), 7); // Satır 1-2 boşluk alt yarısı

  // Son satırın 10 px altında (<= 14 px): hâlâ yatay kelime (6 ve 7) seçilebilir
  assert.equal(resolveWordIndexAtPoint(threeLines, 70, 198), 6);
  assert.equal(resolveWordIndexAtPoint(threeLines, 150, 198), 7);
  // Son satırın 15 px altında (> 14 px): sol kenarda bile olsa son kelimeye (8) atlar (komple cümle!)
  assert.equal(resolveWordIndexAtPoint(threeLines, 50, 203), 8);
  // İlk satırın 10 px üstünde (<= 14 px): hâlâ yatay kelime (2) seçilebilir
  assert.equal(resolveWordIndexAtPoint(threeLines, 230, 90), 2);
  // İlk satırın 15 px üstünde (> 14 px): sağ kenarda bile olsa ilk kelimeye (0) atlar
  assert.equal(resolveWordIndexAtPoint(threeLines, 260, 85), 0);

  // 5) Boşluk / tırnak / dar kelime kenarı başlangıç yapışması (18 px)
  assert.equal(findNearestWordIndexForStart(twoLineBoxes, 50, 212), 0); // "I" solundaki tırnak (10 px)
  assert.equal(findNearestWordIndexForStart(twoLineBoxes, 71, 212), 0); // "I" ile "have" arasındaki boşluk
  assert.equal(findNearestWordIndexForStart(twoLineBoxes, 20, 212), null); // 40 px uzak -> yakalamamalı

  // 6) Uzun basma iptal yarıçapı (14 px başparmak titremesi toleransı)
  assert.equal(shouldCancelLongPress(100, 100, 108, 108, 14), false); // ~11.3 px <= 14
  assert.equal(shouldCancelLongPress(100, 100, 114, 100, 14), false); // tam 14 px
  assert.equal(shouldCancelLongPress(100, 100, 115, 100, 14), true); // 15 px -> kaydırma niyeti
});

test("welcome-stack: 3D dikey metalik kart yelpazesi, sağa/sola kaydırma yörüngesi ve açılış kuralları", () => {
  assert.equal(WELCOME_SHOWCASE_CARDS.length, 5);
  assert.equal(WELCOME_VISIBLE_STACK_COUNT, 5);
  for (const card of WELCOME_SHOWCASE_CARDS) {
    assert.ok(
      card.ipa.startsWith("/") && card.ipa.endsWith("/"),
      `US IPA fonetik transkripsiyon eksik: ${card.word}`
    );
  }

  // 0) Dikey (portre) kart oranları tüm ekran sınıflarında height > width ve dengeli olmalı
  const desktopDim = computeWelcomeCardDimensions(false, 900);
  const desktopShortDim = computeWelcomeCardDimensions(false, 720);
  const mobileDim = computeWelcomeCardDimensions(true, 844);
  const mobileShortDim = computeWelcomeCardDimensions(true, 700);
  for (const dim of [desktopDim, desktopShortDim, mobileDim, mobileShortDim]) {
    assert.ok(dim.height > dim.width * 1.35, "Kartlar dikey (portre) formatta olmalı");
    assert.ok(dim.stageHeight > dim.height, "Sahne yüksekliği kartı kırpmadan sığdırmalı");
  }
  assert.ok(desktopDim.height > mobileDim.height);
  assert.ok(mobileDim.height > mobileShortDim.height);
  assert.equal(mobileShortDim.isShortViewport, true);
  assert.equal(mobileDim.isShortViewport, false);

  // 0.5) Revolut tarzı makro giriş pozu ve 13 katmanlı obsidiyen mimari spiral geometrisi
  assert.equal(WELCOME_SHOWCASE_CARDS[0].finish, "revolut");
  const desktopEntrance = computeWelcomeHeroEntrance(false);
  const mobileEntrance = computeWelcomeHeroEntrance(true);
  for (const ent of [desktopEntrance, mobileEntrance]) {
    assert.ok(ent.macro.scale > 2.0, "Makro açılış pozu yakın plan büyütülmüş olmalı");
    assert.ok(ent.macro.y < -120, "Makro açılış üst kenardan aşağı süzülmeli");
    assert.equal(ent.settled.scale, 1);
    assert.ok(ent.cradleNext.scale < 1 && ent.cradleNext.scale > 0.88);
    assert.ok(ent.cradleNext.opacity > 0.5 && ent.cradleNext.opacity < 1);
  }
  const spiralPlates = computeWelcomeSpiralPlates(WELCOME_SPIRAL_PLATE_COUNT);
  assert.equal(spiralPlates.length, 13);
  for (let i = 0; i < spiralPlates.length; i += 1) {
    const p = spiralPlates[i];
    assert.ok(p.opacity >= 0.2 && p.opacity <= 1, "Spiral opaklığı geçerli aralıkta olmalı");
    assert.ok(p.rimOpacity > 0 && p.rimOpacity <= 0.3, "Spiral kenar parlaması dengeli olmalı");
    if (i > 0) {
      assert.ok(p.scale > spiralPlates[i - 1].scale, "Spiral plakaları dışa doğru monotonik büyümeli");
      assert.ok(p.rotateDeg > spiralPlates[i - 1].rotateDeg, "Spiral plakaları saat yönünde kademeli dönmeli");
    }
  }

  // 0.75) 3 halkalı önceden pişirilmiş canvas boyut sınırı, katman bölümü, 1:1 sürükleme fiziği ve merkezden yükselme sürekliliği
  const mobileCanvas = computeWelcomeSpiralCanvasSize(390, 844, 3);
  const desktopCanvas = computeWelcomeSpiralCanvasSize(1440, 900, 2);
  assert.ok(mobileCanvas.pixelSize <= 420, "Mobil dış spiral canvas çözünürlüğü <=420px olmalı");
  assert.ok(mobileCanvas.midPixelSize <= 340, "Mobil orta spiral canvas çözünürlüğü <=340px olmalı");
  assert.ok(mobileCanvas.innerPixelSize <= 260, "Mobil iç spiral canvas çözünürlüğü <=260px olmalı");
  assert.ok(desktopCanvas.pixelSize <= 680, "Masaüstü dış spiral canvas çözünürlüğü <=680px olmalı");
  assert.ok(desktopCanvas.midDisplaySize < desktopCanvas.displaySize && desktopCanvas.innerDisplaySize < desktopCanvas.midDisplaySize);
  assert.ok(desktopCanvas.displaySize >= mobileCanvas.displaySize);

  const { outerPlates, innerPlates } = splitWelcomeSpiralLayers(spiralPlates, 5);
  assert.equal(outerPlates.length, 8);
  assert.equal(innerPlates.length, 5);
  assert.ok(outerPlates[0].index > outerPlates[outerPlates.length - 1].index, "Dış katman ressam sırasıyla arkadan öne çizilmeli");
  assert.ok(innerPlates[0].index > innerPlates[innerPlates.length - 1].index, "İç katman ressam sırasıyla arkadan öne çizilmeli");

  const threeRings = splitWelcomeSpiralThreeRings(spiralPlates);
  assert.equal(threeRings.outerPlates.length, 5);
  assert.equal(threeRings.midPlates.length, 4);
  assert.equal(threeRings.innerPlates.length, 4);
  assert.equal(
    threeRings.outerPlates.length + threeRings.midPlates.length + threeRings.innerPlates.length,
    spiralPlates.length
  );
  for (const ring of [threeRings.outerPlates, threeRings.midPlates, threeRings.innerPlates]) {
    assert.ok(ring[0].index > ring[ring.length - 1].index, "Her halka ressam sırasıyla arkadan öne çizilmeli");
  }
  const allRingIndices = new Set([
    ...threeRings.outerPlates.map((p) => p.index),
    ...threeRings.midPlates.map((p) => p.index),
    ...threeRings.innerPlates.map((p) => p.index),
  ]);
  assert.equal(allRingIndices.size, spiralPlates.length, "3 halka 13 plakanın tamamını çakışmasız kapsamalı");

  const dragRest = computeWelcomeDragPhysics(0, desktopEntrance.settled);
  assert.equal(dragRest.knownIntensity, 0);
  assert.equal(dragRest.repeatIntensity, 0);
  assert.equal(dragRest.nextOpacity, 1);
  assert.equal(dragRest.nextDimOpacity, 0.36);
  assert.equal(dragRest.spiralCouplingDeg, 0);
  assert.equal(dragRest.midSpiralCouplingDeg, 0);

  const dragRight = computeWelcomeDragPhysics(110, desktopEntrance.settled);
  assert.ok(dragRight.knownIntensity > 0.9 && dragRight.repeatIntensity === 0);
  assert.ok(dragRight.rotateZ > desktopEntrance.settled.rotateZ);
  assert.equal(dragRight.nextOpacity, 1);
  assert.ok(dragRight.nextScale > dragRest.nextScale);
  assert.ok(dragRight.nextDimOpacity < dragRest.nextDimOpacity, "Sürükleme sırasında arka kart kademeli aydınlanmalı");
  assert.ok(dragRight.spiralCouplingDeg > 0);
  assert.ok(dragRight.midSpiralCouplingDeg < 0, "Orta halka iç halkaya zıt tork üretmeli");

  const dragLeft = computeWelcomeDragPhysics(-110, desktopEntrance.settled);
  assert.ok(dragLeft.repeatIntensity > 0.9 && dragLeft.knownIntensity === 0);
  assert.ok(dragLeft.rotateZ < desktopEntrance.settled.rotateZ);
  assert.ok(dragLeft.spiralCouplingDeg < 0);
  assert.ok(dragLeft.midSpiralCouplingDeg > 0);

  // Merkezden yükselme sürekliliği: sağa veya sola atış fark etmeksizin yeni kart DAİMA x === 0 merkezden ve birebir ölçek/parlaklıktan başlamalı
  const promoRight = computeWelcomePromotionStart(110, desktopEntrance.settled.y);
  const promoLeft = computeWelcomePromotionStart(-110, desktopEntrance.settled.y);
  const promoZero = computeWelcomePromotionStart(0, desktopEntrance.settled.y);
  assert.equal(promoRight.x, 0);
  assert.equal(promoLeft.x, 0);
  assert.equal(promoZero.x, 0);
  assert.equal(promoRight.scale, dragRight.nextScale);
  assert.equal(promoRight.dimOpacity, dragRight.nextDimOpacity);
  assert.equal(promoRight.y, Number((desktopEntrance.settled.y + dragRight.nextYOffset).toFixed(2)));
  assert.deepEqual(promoRight, promoLeft, "Sağ/sol simetrik sürüklemede promosyon başlangıcı tam simetrik olmalı");

  // 1) 3D yelpaze geometrisi: arkadaki kartlar sola-aşağı, küçülerek ve derinleşerek sıralanmalı
  const mobileSlots = Array.from({ length: 5 }, (_, i) =>
    computeWelcomeFanSlot(i, true)
  );
  for (let i = 1; i < mobileSlots.length; i += 1) {
    assert.ok(mobileSlots[i].x < mobileSlots[i - 1].x, "Arka kart daha solda olmalı");
    assert.ok(mobileSlots[i].y > mobileSlots[i - 1].y, "Arka kart daha aşağıda olmalı");
    assert.ok(mobileSlots[i].scale < mobileSlots[i - 1].scale, "Arka kart daha küçük olmalı");
    assert.ok(mobileSlots[i].zIndex < mobileSlots[i - 1].zIndex, "Ön kart en yüksek z-index'te olmalı");
    assert.ok(mobileSlots[i].rotateZ < mobileSlots[i - 1].rotateZ, "Yelpaze açısı kademeli azalmalı");
  }

  // Masaüstü yelpazesi mobilden daha geniş açılmalı
  const desktopFront = computeWelcomeFanSlot(0, false);
  const desktopBack = computeWelcomeFanSlot(4, false);
  assert.ok(desktopFront.x - desktopBack.x > mobileSlots[0].x - mobileSlots[4].x);

  // 2) Başlangıç sıkışık pozisyonu opaklık 0 ile alttan gelmeli
  const origin0 = computeWelcomeRevealOrigin(0, true);
  assert.equal(origin0.opacity, 0);
  assert.ok(origin0.y > mobileSlots[0].y);

  // 3) Sağa (Biliyorum) ve Sola (Tekrarla) atış yörüngeleri simetrik zıt işaretli olmalı
  const throwRight = computeWelcomeSwipeThrow(1, 280, false);
  const throwLeft = computeWelcomeSwipeThrow(-1, 280, false);
  assert.ok(throwRight.targetX >= 300);
  assert.ok(throwLeft.targetX <= -300);
  assert.ok(throwRight.targetRotateZ > 20);
  assert.ok(throwLeft.targetRotateZ < 0);
  assert.ok(throwRight.peakY < 0);

  // Reduced motion güvenli kısa geçiş üretmeli
  const reducedThrow = computeWelcomeSwipeThrow(1, 280, true);
  assert.ok(reducedThrow.duration <= 0.2);

  // 4) Otomatik koreografi sırayla Sağa (+1) ve Sola (-1) dönmeli
  assert.equal(computeNextAutoSwipeDirection(0), 1);
  assert.equal(computeNextAutoSwipeDirection(1), -1);
  assert.equal(computeNextAutoSwipeDirection(2), 1);
  assert.equal(computeNextAutoSwipeDirection(3), -1);

  // 5) Döngüsel deste ilerlemesi ve görünür kart dilimi
  assert.equal(advanceWelcomeDeckIndex(0, 5), 1);
  assert.equal(advanceWelcomeDeckIndex(4, 5), 0);
  const shifted = getVisibleWelcomeCards(2);
  assert.equal(shifted.length, 5);
  assert.equal(shifted[0].id, WELCOME_SHOWCASE_CARDS[2].id);
  assert.equal(shifted[4].id, WELCOME_SHOWCASE_CARDS[1].id);

  // 6) Etkileşimli sürükleme ve yukarı kaydırarak giriş eşikleri
  assert.equal(shouldCommitWelcomeSwipe(72, 10), 1);
  assert.equal(shouldCommitWelcomeSwipe(-72, -10), -1);
  assert.equal(shouldCommitWelcomeSwipe(24, 420), 1);
  assert.equal(shouldCommitWelcomeSwipe(-24, -420), -1);
  assert.equal(shouldCommitWelcomeSwipe(28, 80), 0);

  assert.equal(shouldDismissWelcomeBySwipeUp(-70, -50), true);
  assert.equal(shouldDismissWelcomeBySwipeUp(-22, -450), true);
  assert.equal(shouldDismissWelcomeBySwipeUp(-20, -100), false);
  assert.equal(shouldDismissWelcomeBySwipeUp(40, 300), false);

  // 7) Açılış görünürlük kuralları: kök URL'de açılır, derin bağlantıda ve autostart'ta doğrudan geçer
  assert.equal(shouldShowWelcomeIntro(""), true);
  assert.equal(shouldShowWelcomeIntro("?ref=home"), true);
  assert.equal(shouldShowWelcomeIntro("?autostart=1"), false);
  assert.equal(shouldShowWelcomeIntro("?deck=C1"), false);
  assert.equal(shouldShowWelcomeIntro("?mode=audio-quiz"), false);
});

test("portal-transition: Shopify Editions tarzı organik genişleyen açılış fazları, eğri ve cihaz geometrisi", () => {
  // 1) Aşama durum makinesi: welcome -> transitioning -> ready
  assert.equal(resolveInitialEntryPhase(true), "welcome");
  assert.equal(resolveInitialEntryPhase(false), "ready");
  assert.equal(advanceEntryPhase("welcome", "ENTER_REQUESTED"), "transitioning");
  assert.equal(advanceEntryPhase("transitioning", "PORTAL_COMPLETE"), "ready");
  assert.equal(advanceEntryPhase("ready", "ENTER_REQUESTED"), "ready");
  assert.equal(advanceEntryPhase("welcome", "SKIP_IMMEDIATE"), "ready");

  // 2) Genişleme eğrisi monotonik artan, 0->1 sınırlı olmalı
  assert.equal(easePortalExpansion(0), 0);
  assert.equal(easePortalExpansion(1), 1);
  let prev = 0;
  for (let i = 1; i <= 20; i += 1) {
    const val = easePortalExpansion(i / 20);
    assert.ok(val >= prev, `Genişleme eğrisi monotonik olmalı: ${val} >= ${prev}`);
    prev = val;
  }

  // 3) Zaman çizelgesi kanalları (anında yırtılma ateşlemesi, parlak kenar, derinlik ölçeği, erken tıklama kilidi açılması)
  const fStart = evaluatePortalRevealFrame(0, PORTAL_TRANSITION_DURATION_MS, false);
  assert.equal(fStart.expansion, 0);
  assert.equal(fStart.interactivePassThrough, false);
  assert.ok(fStart.appScale > 1.02);

  // Bastırıldığı anda beklemeden hemen yırtılmaya başlamalı (gecikme yok)
  const fEarly = evaluatePortalRevealFrame(
    PORTAL_TRANSITION_DURATION_MS * 0.05,
    PORTAL_TRANSITION_DURATION_MS,
    false
  );
  assert.ok(fEarly.expansion > 0.03, `İlk %5'te yırtılma anında başlamalı: ${fEarly.expansion}`);
  assert.ok(fEarly.rimIntensity >= 0.35);

  const fMid = evaluatePortalRevealFrame(
    PORTAL_TRANSITION_DURATION_MS * 0.42,
    PORTAL_TRANSITION_DURATION_MS,
    false
  );
  assert.ok(fMid.expansion > 0.35 && fMid.expansion < 0.72);
  assert.equal(fMid.rimIntensity, 1);
  assert.equal(fMid.interactivePassThrough, false);

  const fSweep = evaluatePortalRevealFrame(
    PORTAL_TRANSITION_DURATION_MS * 0.64,
    PORTAL_TRANSITION_DURATION_MS,
    false
  );
  assert.ok(fSweep.expansion > 0.68 && fSweep.expansion < 0.96);
  assert.equal(fSweep.rimIntensity, 1);

  const fPass = evaluatePortalRevealFrame(
    PORTAL_TRANSITION_DURATION_MS * (PORTAL_INTERACTIVE_THRESHOLD + 0.05),
    PORTAL_TRANSITION_DURATION_MS,
    false
  );
  assert.equal(fPass.interactivePassThrough, true);

  const fEnd = evaluatePortalRevealFrame(
    PORTAL_TRANSITION_DURATION_MS,
    PORTAL_TRANSITION_DURATION_MS,
    false
  );
  assert.equal(fEnd.expansion, 1);
  assert.equal(fEnd.draftingOpacity, 0);
  assert.equal(fEnd.rimIntensity, 0);
  assert.equal(fEnd.appScale, 1);
  assert.equal(fEnd.appOpacity, 1);

  // Reduced motion güvenli kısa geçiş
  const fReduced = evaluatePortalRevealFrame(
    PORTAL_REDUCED_DURATION_MS * 0.5,
    PORTAL_REDUCED_DURATION_MS,
    true
  );
  assert.equal(fReduced.rimIntensity, 0);
  assert.equal(fReduced.draftingOpacity, 0);
  assert.equal(fReduced.appScale, 1);
  assert.equal(fReduced.interactivePassThrough, true);

  // 4) Basılan nokta ve Başla düğmesi merkezinden köken (origin) normalizasyonu
  const tapOrigin = resolvePortalOriginFromPoint(195, 742, 390, 844);
  assert.equal(tapOrigin.x, 0.5);
  assert.ok(tapOrigin.y > 0.87 && tapOrigin.y < 0.89);

  const clampedOrigin = resolvePortalOriginFromPoint(-40, 1200, 390, 844);
  assert.deepEqual(clampedOrigin, { x: 0, y: 1 });

  const invalidOrigin = resolvePortalOriginFromPoint(100, 100, 0, 844);
  assert.deepEqual(invalidOrigin, DEFAULT_PORTAL_ORIGIN);

  const btnOrigin = resolvePortalOriginFromRect(
    { left: 167, top: 714, width: 56, height: 56 },
    390,
    844
  );
  assert.equal(btnOrigin.x, 0.5);
  assert.ok(btnOrigin.y > 0.87 && btnOrigin.y < 0.89);

  // 5) Telefon, tablet ve yüksek DPI masaüstü için akıcı tampon boyutu ve merkez dışı köşe kapsama yarıçapı
  const phoneBuf = computePortalBufferDimensions(390, 844, 3);
  assert.ok(Math.max(phoneBuf.width, phoneBuf.height) <= 960);
  const tabletBuf = computePortalBufferDimensions(768, 1024, 2);
  assert.ok(Math.max(tabletBuf.width, tabletBuf.height) <= 960);
  const desktopBuf = computePortalBufferDimensions(1440, 900, 2);
  assert.ok(Math.max(desktopBuf.width, desktopBuf.height) <= 960);

  // Alt Başla düğmesinden yırtıldığında en uzak üst köşeyi gürültü payıyla aşmalı ve merkez yarıçapından büyük olmalı
  const phoneCenterR = computePortalMaxRadius(390, 844, 0.28, { x: 0.5, y: 0.5 });
  const phoneBottomR = computePortalMaxRadius(390, 844, 0.28, tapOrigin);
  const phoneTopCornerFromBottom = Math.hypot(0.5, tapOrigin.y / (390 / 844));
  assert.ok(phoneBottomR > phoneTopCornerFromBottom + 0.35);
  assert.ok(phoneBottomR > phoneCenterR + 0.5);

  const desktopCenterR = computePortalMaxRadius(1440, 900, 0.28, { x: 0.5, y: 0.5 });
  const desktopCornerR = computePortalMaxRadius(1440, 900, 0.28, { x: 0.92, y: 0.9 });
  const desktopFarCorner = Math.hypot(0.92 * (1440 / 900), 0.9);
  assert.ok(desktopCornerR > desktopFarCorner + 0.35);
  assert.ok(desktopCornerR > desktopCenterR + 0.5);
});



