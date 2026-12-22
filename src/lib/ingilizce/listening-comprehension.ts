import {
  LISTENING_LEVEL_META,
  LISTENING_LEVEL_ORDER,
  LISTENING_PASSAGES,
  type ListeningLevel,
  type ListeningLevelMeta,
  type ListeningPassage,
} from "./listening-comprehension-data";
import type { SpeechDeliveryStyle } from "./speech-pronunciation";

export const LISTENING_COMPREHENSION_STORAGE_KEY =
  "ingilizce:listening-comprehension:v1";

export type ListeningLevelFilter = "ALL" | ListeningLevel;

export type ListeningPlaybackSpeed = "normal" | "slow" | "articulated";

export interface ListeningPlaybackModeConfig {
  id: ListeningPlaybackSpeed;
  label: string;
  ariaLabel: string;
  rate: number;
  delivery: SpeechDeliveryStyle;
  betweenSentencePauseMs: number;
}

export const LISTENING_PLAYBACK_MODES: readonly ListeningPlaybackModeConfig[] = [
  {
    id: "normal",
    label: "Normal 1.0×",
    ariaLabel: "Normal hızda doğal akışlı okuma (1.0×)",
    rate: 1,
    delivery: "natural",
    betweenSentencePauseMs: 320,
  },
  {
    id: "slow",
    label: "Yavaş 0.78×",
    ariaLabel: "Yavaşlatılmış sürekli okuma (0.78×)",
    rate: 0.78,
    delivery: "natural",
    betweenSentencePauseMs: 380,
  },
  {
    id: "articulated",
    label: "Tane tane",
    ariaLabel: "Doğal anlam öbeklerine ayrılmış, tane tane okuma",
    rate: 0.85,
    delivery: "articulated",
    betweenSentencePauseMs: 460,
  },
] as const;

export function getListeningPlaybackMode(
  speed: ListeningPlaybackSpeed
): ListeningPlaybackModeConfig {
  return (
    LISTENING_PLAYBACK_MODES.find((m) => m.id === speed) ??
    LISTENING_PLAYBACK_MODES[0]
  );
}

export function getNextListeningPlaybackSpeed(
  current: ListeningPlaybackSpeed
): ListeningPlaybackSpeed {
  const idx = LISTENING_PLAYBACK_MODES.findIndex((m) => m.id === current);
  const nextIdx = idx < 0 ? 0 : (idx + 1) % LISTENING_PLAYBACK_MODES.length;
  return LISTENING_PLAYBACK_MODES[nextIdx].id;
}

export interface ListeningPassageAttempt {
  /** İlk denemede doğru bilindi mi */
  firstTryCorrect: boolean;
  /** Son seçilen şık indeksi (0, 1 veya 2) */
  lastChoice: 0 | 1 | 2;
  /** En az bir kez doğru çözüldü mü */
  mastered: boolean;
  /** Toplam deneme sayısı */
  attempts: number;
  updatedAt: number;
}

export interface ListeningComprehensionProgress {
  version: 1;
  records: Record<string, ListeningPassageAttempt>;
}

export interface ListeningComprehensionStats {
  totalPassages: number;
  answeredCount: number;
  masteredCount: number;
  firstTryCorrectCount: number;
  accuracyPct: number | null;
}

export interface ListeningEvaluationResult {
  isCorrect: boolean;
  selectedIndex: 0 | 1 | 2;
  correctIndex: 0 | 1 | 2;
  selectedWhyTr: string;
  correctWhyTr: string;
}

export interface EvidenceHighlightSegment {
  text: string;
  highlighted: boolean;
}

const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Abone hatası diğerlerini etkilemesin
    }
  }
}

export function subscribeListeningComprehensionProgress(
  listener: () => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function createEmptyListeningProgress(): ListeningComprehensionProgress {
  return { version: 1, records: {} };
}

export function parseListeningProgress(
  raw: string | null | undefined
): ListeningComprehensionProgress {
  if (!raw) return createEmptyListeningProgress();
  try {
    const parsed = JSON.parse(raw) as Partial<ListeningComprehensionProgress>;
    if (!parsed || typeof parsed !== "object" || !parsed.records) {
      return createEmptyListeningProgress();
    }
    const validIds = new Set(LISTENING_PASSAGES.map((p) => p.id));
    const cleanRecords: Record<string, ListeningPassageAttempt> = {};
    for (const [id, entry] of Object.entries(parsed.records)) {
      if (!validIds.has(id) || !entry || typeof entry !== "object") continue;
      const choice = entry.lastChoice;
      if (choice !== 0 && choice !== 1 && choice !== 2) continue;
      cleanRecords[id] = {
        firstTryCorrect: Boolean(entry.firstTryCorrect),
        lastChoice: choice,
        mastered: Boolean(entry.mastered),
        attempts:
          typeof entry.attempts === "number" && entry.attempts > 0
            ? Math.floor(entry.attempts)
            : 1,
        updatedAt:
          typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt)
            ? entry.updatedAt
            : Date.now(),
      };
    }
    return { version: 1, records: cleanRecords };
  } catch {
    return createEmptyListeningProgress();
  }
}

export function loadListeningProgress(): ListeningComprehensionProgress {
  if (typeof window === "undefined") return createEmptyListeningProgress();
  try {
    return parseListeningProgress(
      window.localStorage.getItem(LISTENING_COMPREHENSION_STORAGE_KEY)
    );
  } catch {
    return createEmptyListeningProgress();
  }
}

export function saveListeningProgress(
  progress: ListeningComprehensionProgress
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LISTENING_COMPREHENSION_STORAGE_KEY,
      JSON.stringify(progress)
    );
    notifyListeners();
  } catch {
    // Depolama dolu veya kısıtlı olabilir
  }
}

export function recordListeningAttempt(
  passageId: string,
  selectedIndex: 0 | 1 | 2,
  isCorrect: boolean
): ListeningComprehensionProgress {
  const current = loadListeningProgress();
  const prev = current.records[passageId];
  const nextRecord: ListeningPassageAttempt = prev
    ? {
        firstTryCorrect: prev.firstTryCorrect,
        lastChoice: selectedIndex,
        mastered: prev.mastered || isCorrect,
        attempts: prev.attempts + 1,
        updatedAt: Date.now(),
      }
    : {
        firstTryCorrect: isCorrect,
        lastChoice: selectedIndex,
        mastered: isCorrect,
        attempts: 1,
        updatedAt: Date.now(),
      };

  const next: ListeningComprehensionProgress = {
    version: 1,
    records: {
      ...current.records,
      [passageId]: nextRecord,
    },
  };
  saveListeningProgress(next);
  return next;
}

export function resetListeningProgress(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LISTENING_COMPREHENSION_STORAGE_KEY);
    notifyListeners();
  } catch {
    // Sessizce geç
  }
}

export function filterListeningPassages(
  level: ListeningLevelFilter,
  passages: readonly ListeningPassage[] = LISTENING_PASSAGES
): readonly ListeningPassage[] {
  if (level === "ALL") return passages;
  return passages.filter((p) => p.level === level);
}

export function countPassagesByLevel(
  passages: readonly ListeningPassage[] = LISTENING_PASSAGES
): Record<ListeningLevelFilter, number> {
  const counts: Record<ListeningLevelFilter, number> = {
    ALL: passages.length,
    A1: 0,
    A2: 0,
    B1: 0,
    B2: 0,
    C1: 0,
    C2: 0,
  };
  for (const p of passages) {
    counts[p.level] += 1;
  }
  return counts;
}

export interface ListeningLevelSummary extends ListeningLevelMeta {
  total: number;
  mastered: number;
  attempted: number;
  firstUnmasteredIndex: number;
}

/**
 * A1–C2 seviye seçim ekranı için her seviyenin toplam parça sayısını,
 * kavranan parça sayısını ve ilk çözülmemiş parça indeksini saf olarak hesaplar.
 */
export function computeLevelMasterySummaries(
  progress: ListeningComprehensionProgress,
  passages: readonly ListeningPassage[] = LISTENING_PASSAGES
): ListeningLevelSummary[] {
  return LISTENING_LEVEL_ORDER.map((level) => {
    const meta = LISTENING_LEVEL_META[level];
    const items = passages.filter((p) => p.level === level);
    let mastered = 0;
    let attempted = 0;
    let firstUnmasteredIndex = -1;

    items.forEach((p, idx) => {
      const rec = progress.records[p.id];
      if (rec) {
        attempted += 1;
        if (rec.mastered) {
          mastered += 1;
        } else if (firstUnmasteredIndex === -1) {
          firstUnmasteredIndex = idx;
        }
      } else if (firstUnmasteredIndex === -1) {
        firstUnmasteredIndex = idx;
      }
    });

    return {
      ...meta,
      total: items.length,
      mastered,
      attempted,
      firstUnmasteredIndex: firstUnmasteredIndex === -1 ? 0 : firstUnmasteredIndex,
    };
  });
}

/**
 * Seçilen seviyedeki parçalar içinde kullanıcının henüz kavramadığı ilk parçayı bulur.
 * Tümü kavrandıysa baştan (0) başlatır.
 */
export function findResumePassageIndex(
  passages: readonly ListeningPassage[],
  progress: ListeningComprehensionProgress
): number {
  const idx = passages.findIndex((p) => !progress.records[p.id]?.mastered);
  return idx >= 0 ? idx : 0;
}

/**
 * Kullanıcının en son çalıştığı (ve henüz bitirmediği) seviyeyi bulur;
 * hiç başlanmamışsa A1 önerir.
 */
export function findRecommendedListeningLevel(
  progress: ListeningComprehensionProgress,
  passages: readonly ListeningPassage[] = LISTENING_PASSAGES
): { level: ListeningLevel; isResume: boolean } {
  const summaries = computeLevelMasterySummaries(progress, passages);
  let latestLevel: ListeningLevel | null = null;
  let latestTime = -1;

  for (const p of passages) {
    const rec = progress.records[p.id];
    if (!rec) continue;
    if (rec.updatedAt > latestTime) {
      latestTime = rec.updatedAt;
      latestLevel = p.level;
    }
  }

  if (latestLevel) {
    const latestSummary = summaries.find((s) => s.level === latestLevel);
    if (latestSummary && latestSummary.mastered < latestSummary.total) {
      return { level: latestLevel, isResume: true };
    }
    const nextIncomplete = summaries.find((s) => s.mastered < s.total);
    if (nextIncomplete) {
      return { level: nextIncomplete.level, isResume: true };
    }
    return { level: latestLevel, isResume: true };
  }

  return { level: LISTENING_LEVEL_ORDER[0], isResume: false };
}

/**
 * Alt hızlı geçiş çubuğunda çok sayıda parça varken (ör. "Tümü" = 120)
 * yalnızca aktif parça çevresinde kompakt bir pencere döndürür.
 */
export function buildVisiblePassageDotIndices(
  total: number,
  activeIndex: number,
  maxVisible = 20
): number[] {
  if (total <= 0) return [];
  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const safeActive = Math.max(0, Math.min(total - 1, activeIndex));
  const half = Math.floor(maxVisible / 2);
  let start = Math.max(0, safeActive - half);
  const end = Math.min(total, start + maxVisible);
  start = Math.max(0, end - maxVisible);
  return Array.from({ length: end - start }, (_, i) => start + i);
}

export function computeListeningStats(
  progress: ListeningComprehensionProgress,
  passages: readonly ListeningPassage[] = LISTENING_PASSAGES
): ListeningComprehensionStats {
  let answeredCount = 0;
  let masteredCount = 0;
  let firstTryCorrectCount = 0;

  for (const p of passages) {
    const rec = progress.records[p.id];
    if (!rec) continue;
    answeredCount += 1;
    if (rec.mastered) masteredCount += 1;
    if (rec.firstTryCorrect) firstTryCorrectCount += 1;
  }

  return {
    totalPassages: passages.length,
    answeredCount,
    masteredCount,
    firstTryCorrectCount,
    accuracyPct:
      answeredCount > 0
        ? Math.round((firstTryCorrectCount / answeredCount) * 100)
        : null,
  };
}

export function evaluateListeningChoice(
  passage: ListeningPassage,
  selectedIndex: 0 | 1 | 2
): ListeningEvaluationResult {
  const isCorrect = selectedIndex === passage.correctIndex;
  return {
    isCorrect,
    selectedIndex,
    correctIndex: passage.correctIndex,
    selectedWhyTr: passage.options[selectedIndex].whyTr,
    correctWhyTr: passage.options[passage.correctIndex].whyTr,
  };
}

export function joinPassageEnglish(passage: ListeningPassage): string {
  return passage.sentences.map((s) => s.en.trim()).join(" ");
}

/**
 * Bir cümlenin içinde kritik kanıt ifadesi (`keyEvidenceEn`) geçiyorsa
 * vurgulu ve normal segmentlere ayırır. Kanıt cümle sınırını aşarsa
 * cümlede geçen anlamlı parçasını vurgular.
 */
export function splitSentenceWithEvidence(
  sentenceEn: string,
  keyEvidenceEn: string
): EvidenceHighlightSegment[] {
  const cleanEvidence = keyEvidenceEn.trim();
  if (!cleanEvidence) {
    return [{ text: sentenceEn, highlighted: false }];
  }

  const lowerSentence = sentenceEn.toLowerCase();
  const lowerEvidence = cleanEvidence.toLowerCase();
  const directIdx = lowerSentence.indexOf(lowerEvidence);
  if (directIdx !== -1) {
    const segments: EvidenceHighlightSegment[] = [];
    if (directIdx > 0) {
      segments.push({
        text: sentenceEn.slice(0, directIdx),
        highlighted: false,
      });
    }
    segments.push({
      text: sentenceEn.slice(directIdx, directIdx + cleanEvidence.length),
      highlighted: true,
    });
    const end = directIdx + cleanEvidence.length;
    if (end < sentenceEn.length) {
      segments.push({ text: sentenceEn.slice(end), highlighted: false });
    }
    return segments;
  }

  return [{ text: sentenceEn, highlighted: false }];
}

export { LISTENING_LEVEL_META, LISTENING_LEVEL_ORDER, LISTENING_PASSAGES };
export type {
  ListeningLevel,
  ListeningLevelMeta,
  ListeningOption,
  ListeningPassage,
  ListeningSentence,
  ListeningSkillId,
} from "./listening-comprehension-data";
