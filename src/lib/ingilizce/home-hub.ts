import type { AudioQuizStats } from "./audio-quiz";
import {
  computeConnectedSpeechStats,
  createEmptyConnectedSpeechProgress,
  type ConnectedSpeechProgressSnapshot,
} from "./connected-speech";
import { DIALOGUE_SCENARIOS } from "./dialogue-data";
import type { DialogueProgressSnapshot } from "./dialogue-types";
import {
  computeDialogueStats,
  createEmptyDialogueProgress,
} from "./dialogue-voices";
import {
  computeGradedReadingsStats,
  createEmptyGradedReadingsProgress,
  type GradedReadingsProgressSnapshot,
} from "./graded-readings";
import { computeGrammarStats, getNextRecommendedUnit } from "./grammar-curriculum";
import {
  countInteractiveLabsProgress,
  type InteractiveLabsProgressSnapshot,
} from "./grammar-interactive-storage";
import { computeLabOverallStats } from "./grammar-lab-srs";
import { GRAMMAR_TOPIC_LABS } from "./grammar-lab-topics";
import type { GrammarLabSnapshot } from "./grammar-lab-types";
import type { GrammarStoreSnapshot } from "./grammar-types";
import {
  computeListeningStats,
  LISTENING_PASSAGES,
  type ListeningComprehensionProgress,
} from "./listening-comprehension";
import {
  computeMinimalPairsStats,
  createEmptyMinimalPairsProgress,
  MINIMAL_PAIR_GROUPS,
  type MinimalPairsProgressSnapshot,
} from "./minimal-pairs";
import {
  computeQuickResponseStats,
  createEmptyQuickResponseProgress,
  type QuickResponseProgressSnapshot,
} from "./quick-response";
import { REAL_MEDIA_CLIP_IDS } from "./real-media-meta";
import {
  computeRealMediaStats,
  createEmptyRealMediaProgress,
} from "./real-media-engine";
import type { RealMediaProgressSnapshot } from "./real-media-types";
import type { DeckId } from "./types";

export type HomeFeatureId =
  | "real-media"
  | "dialogue-studio"
  | "connected-speech"
  | "minimal-pairs"
  | "quick-response"
  | "graded-readings"
  | "grammar-roadmap"
  | "grammar-studio"
  | "grammar-labs"
  | "listening-comprehension"
  | "audio-quiz"
  | "dictionary";

export type HomeFeatureTone = "neutral" | "teal" | "rose";

export interface HomeFeatureItem {
  id: HomeFeatureId;
  title: string;
  meta: string;
  tone: HomeFeatureTone;
  hasProgress: boolean;
}

export interface HomeHubMetricsInput {
  grammarSnapshot: GrammarStoreSnapshot;
  grammarLabSnapshot: GrammarLabSnapshot;
  interactiveLabsSnapshot: InteractiveLabsProgressSnapshot;
  listeningProgress: ListeningComprehensionProgress;
  dialogueProgress?: DialogueProgressSnapshot;
  connectedSpeechProgress?: ConnectedSpeechProgressSnapshot;
  minimalPairsProgress?: MinimalPairsProgressSnapshot;
  quickResponseProgress?: QuickResponseProgressSnapshot;
  gradedReadingsProgress?: GradedReadingsProgressSnapshot;
  realMediaProgress?: RealMediaProgressSnapshot;
  audioQuizStats: AudioQuizStats;
  totalLexiconCount: number;
}

const numberFmt = new Intl.NumberFormat("tr-TR");
const STUDIO_MODULE_COUNT = 6 + GRAMMAR_TOPIC_LABS.length;
const INTERACTIVE_LAB_COUNT = 5;

/**
 * Anasayfa hızlı erişim modülleri için tüm canlı yerel verilerden
 * kısa, sıfır gürültülü ve dürüst özet satırları üretir.
 */
export function buildHomeFeatureSummaries(
  input: HomeHubMetricsInput
): HomeFeatureItem[] {
  const grammarStats = computeGrammarStats(input.grammarSnapshot);
  const nextGrammar = getNextRecommendedUnit(input.grammarSnapshot);
  const labStats = computeLabOverallStats(input.grammarLabSnapshot);
  const interactiveCounts = countInteractiveLabsProgress(
    input.interactiveLabsSnapshot
  );
  const listeningStats = computeListeningStats(input.listeningProgress);
  const dialogueStats = computeDialogueStats(
    input.dialogueProgress ?? createEmptyDialogueProgress(),
    DIALOGUE_SCENARIOS
  );
  const connectedSpeechStats = computeConnectedSpeechStats(
    input.connectedSpeechProgress ?? createEmptyConnectedSpeechProgress()
  );
  const minimalPairsStats = computeMinimalPairsStats(
    input.minimalPairsProgress ?? createEmptyMinimalPairsProgress()
  );
  const quickResponseStats = computeQuickResponseStats(
    input.quickResponseProgress ?? createEmptyQuickResponseProgress()
  );
  const gradedReadingsStats = computeGradedReadingsStats(
    input.gradedReadingsProgress ?? createEmptyGradedReadingsProgress()
  );
  const realMediaStats = computeRealMediaStats(
    input.realMediaProgress ?? createEmptyRealMediaProgress(),
    REAL_MEDIA_CLIP_IDS
  );

  const audioAccuracy =
    input.audioQuizStats.totalAnswered > 0
      ? Math.round(
          (input.audioQuizStats.totalCorrect /
            input.audioQuizStats.totalAnswered) *
            100
        )
      : null;

  const realMediaHasProgress =
    realMediaStats.completedCount > 0 || realMediaStats.listenedCount > 0;
  const realMediaMeta =
    realMediaStats.completedCount > 0
      ? `${realMediaStats.completedCount}/${realMediaStats.totalClips} dinlendi · YouTube`
      : realMediaStats.listenedCount > 0
        ? `${realMediaStats.listenedCount}/${realMediaStats.totalClips} başlandı · YouTube`
        : `${realMediaStats.totalClips} YouTube kesiti · Sesli kitap`;

  const dialogueHasProgress = dialogueStats.completedCount > 0;
  const dialogueMeta = dialogueHasProgress
    ? `${dialogueStats.completedCount}/${dialogueStats.totalScenarios} tamamlandı · Çift ses`
    : `${dialogueStats.totalScenarios} ABD diyalogu · A1–C2`;

  const connectedHasProgress =
    connectedSpeechStats.decodedCount > 0 || connectedSpeechStats.attempts > 0;
  const connectedMeta =
    connectedSpeechStats.decodedCount > 0
      ? `${connectedSpeechStats.decodedCount}/${connectedSpeechStats.total} çözüldü${
          connectedSpeechStats.accuracyPercent !== null
            ? ` · %${connectedSpeechStats.accuracyPercent}`
            : ""
        }`
      : `${connectedSpeechStats.total} ABD kalıbı · Kulak çözümü`;

  const minimalPairsHasProgress =
    minimalPairsStats.masteredCount > 0 || minimalPairsStats.attempts > 0;
  const minimalPairsMeta =
    minimalPairsStats.masteredCount > 0
      ? `${minimalPairsStats.masteredCount}/${minimalPairsStats.totalPairs} çift${
          minimalPairsStats.accuracyPercent !== null
            ? ` · %${minimalPairsStats.accuracyPercent}`
            : ""
        }`
      : `${minimalPairsStats.totalPairs} çift · ${MINIMAL_PAIR_GROUPS.length} ses`;

  const quickResponseHasProgress =
    quickResponseStats.completedCount > 0 ||
    quickResponseStats.practicedCount > 0;
  const quickResponseMeta =
    quickResponseStats.completedCount > 0
      ? `${quickResponseStats.completedCount}/${quickResponseStats.total} refleks${
          quickResponseStats.avgBestScore !== null
            ? ` · %${quickResponseStats.avgBestScore}`
            : ""
        }`
      : `${quickResponseStats.total} ABD durumu · 3 sn refleks`;

  const readingsHasProgress = gradedReadingsStats.completedCount > 0;
  const readingsMeta = readingsHasProgress
    ? `${gradedReadingsStats.completedCount}/${gradedReadingsStats.total} okundu · A1–C2`
    : `${gradedReadingsStats.total} ABD okuma · A1–C2`;

  const grammarHasProgress =
    grammarStats.completedUnits > 0 || grammarStats.solvedExercises > 0;
  const grammarMeta =
    grammarStats.completedUnits > 0
      ? `${grammarStats.completedUnits}/${grammarStats.totalUnits} ünite · ${nextGrammar.unit.level}`
      : grammarStats.solvedExercises > 0
        ? `${nextGrammar.unit.level} · ${grammarStats.solvedExercises} alıştırma`
        : `A1–C2 · ${grammarStats.totalUnits} ünite`;

  const studioHasDue = labStats.dueSrsCount > 0;
  const studioHasProgress =
    labStats.totalCompleted > 0 || labStats.activeSrsCount > 0;
  const studioMeta = studioHasDue
    ? `${labStats.dueSrsCount} tekrar · ${STUDIO_MODULE_COUNT} modül`
    : labStats.totalCompleted > 0
      ? `${numberFmt.format(labStats.totalCompleted)} alıştırma · SRS`
      : `${STUDIO_MODULE_COUNT} modül · SRS`;

  const labsHasProgress = interactiveCounts.total > 0;
  const labsMeta = labsHasProgress
    ? `${numberFmt.format(interactiveCounts.total)} tamamlandı · ${INTERACTIVE_LAB_COUNT} lab`
    : `${INTERACTIVE_LAB_COUNT} laboratuvar`;

  const listeningHasProgress = listeningStats.masteredCount > 0;
  const listeningMeta = listeningHasProgress
    ? `${listeningStats.masteredCount}/${LISTENING_PASSAGES.length} kavrandı`
    : `${LISTENING_PASSAGES.length} parça · A1–C2`;

  const audioQuizHasProgress = audioAccuracy !== null;
  const audioQuizMeta =
    audioAccuracy !== null
      ? `%${audioAccuracy} doğruluk · Seri ${input.audioQuizStats.bestStreak}`
      : "4 şık · Sesli test";

  return [
    {
      id: "real-media",
      title: "Gerçek Medya · YouTube",
      meta: realMediaMeta,
      tone: realMediaHasProgress ? "teal" : "neutral",
      hasProgress: realMediaHasProgress,
    },
    {
      id: "dialogue-studio",
      title: "Diyalog & Rol Yapma",
      meta: dialogueMeta,
      tone: dialogueHasProgress ? "teal" : "neutral",
      hasProgress: dialogueHasProgress,
    },
    {
      id: "connected-speech",
      title: "Hızlı Konuşma Çözücü",
      meta: connectedMeta,
      tone: connectedHasProgress ? "teal" : "neutral",
      hasProgress: connectedHasProgress,
    },
    {
      id: "minimal-pairs",
      title: "Minimal Çiftler Labı",
      meta: minimalPairsMeta,
      tone: minimalPairsHasProgress ? "teal" : "neutral",
      hasProgress: minimalPairsHasProgress,
    },
    {
      id: "quick-response",
      title: "Ne Dersin? · Refleks",
      meta: quickResponseMeta,
      tone: quickResponseHasProgress ? "teal" : "neutral",
      hasProgress: quickResponseHasProgress,
    },
    {
      id: "graded-readings",
      title: "ABD Okuma Parçaları",
      meta: readingsMeta,
      tone: readingsHasProgress ? "teal" : "neutral",
      hasProgress: readingsHasProgress,
    },
    {
      id: "grammar-roadmap",
      title: "Gramer Yolu",
      meta: grammarMeta,
      tone: grammarHasProgress ? "teal" : "neutral",
      hasProgress: grammarHasProgress,
    },
    {
      id: "grammar-studio",
      title: "Ustalık Atölyesi",
      meta: studioMeta,
      tone: studioHasDue ? "rose" : studioHasProgress ? "teal" : "neutral",
      hasProgress: studioHasProgress,
    },
    {
      id: "grammar-labs",
      title: "İnteraktif Lab",
      meta: labsMeta,
      tone: labsHasProgress ? "teal" : "neutral",
      hasProgress: labsHasProgress,
    },
    {
      id: "listening-comprehension",
      title: "Dinle ve Anla",
      meta: listeningMeta,
      tone: listeningHasProgress ? "teal" : "neutral",
      hasProgress: listeningHasProgress,
    },
    {
      id: "audio-quiz",
      title: "Duy ve Seç",
      meta: audioQuizMeta,
      tone: audioQuizHasProgress ? "teal" : "neutral",
      hasProgress: audioQuizHasProgress,
    },
    {
      id: "dictionary",
      title: "Sözlük",
      meta: `${numberFmt.format(Math.max(0, input.totalLexiconCount))} kayıt`,
      tone: "neutral",
      hasProgress: false,
    },
  ];
}

/**
 * Anasayfa deste ızgarasında tek satırda temiz okunan kısa başlıklar.
 */
export function getCompactDeckTitle(id: DeckId): string {
  switch (id) {
    case "A1":
      return "Temel";
    case "A2":
      return "Günlük";
    case "B1":
      return "Orta";
    case "B2":
      return "Orta-İleri";
    case "C1":
      return "İleri";
    case "C2":
      return "Ustalık";
    case "PV":
      return "Phrasal Verbs";
    case "GK":
      return "Gündelik Kalıplar";
    case "ED":
      return "Eşdizimler";
    case "WEAK":
      return "Bilmediklerim";
  }
}
