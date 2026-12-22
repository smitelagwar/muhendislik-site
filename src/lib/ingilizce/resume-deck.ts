import { computeSingleDeckCounts, getDeckMeta, isDeckId } from "./deck";
import {
  DECK_IDS,
  type CustomWeakWord,
  type DeckCursorMap,
  type DeckId,
  type LexiconBundle,
  type ProgressRecord,
} from "./types";

export type MobileBottomTabId =
  | "cards"
  | "grammar"
  | "audio-quiz"
  | "list"
  | "settings";

export interface ResumeDeckSuggestion {
  deckId: DeckId;
  shortLabel: string;
  label: string;
  /** true: kullanıcı bu destede daha önce çalıştı; false: ilk başlangıç önerisi (A1) */
  isResume: boolean;
  /** 1-tabanlı sıradaki kart konumu */
  currentPosition: number;
  totalCount: number;
  knownCount: number;
  unknownCount: number;
  progressPct: number;
}

/**
 * Kaldığın yerden devam et kartı için en doğru desteyi ve gerçek konumunu hesaplar.
 * Öncelik sırası:
 * 1) Kayıtlı `lastActiveDeck` (eğer WEAK ise yalnızca bilmediklerim > 0 iken)
 * 2) İlerleme kayıtlarındaki en güncel `updatedAt` kaydının ait olduğu deste
 * 3) Sıfırdan büyük imlece (`deckCursor`) sahip ilk deste
 * 4) Hiç çalışma yoksa A1 Temel başlangıç önerisi (`isResume: false`)
 */
const bundleTrackMapCache = new WeakMap<LexiconBundle, Map<string, DeckId>>();

function getBundleTrackMap(bundle: LexiconBundle): Map<string, DeckId> {
  let map = bundleTrackMapCache.get(bundle);
  if (!map) {
    map = new Map<string, DeckId>();
    for (const item of bundle.items) {
      map.set(item.id, item.t);
    }
    bundleTrackMapCache.set(bundle, map);
  }
  return map;
}

export function resolveResumeDeckSuggestion(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  deckCursor: DeckCursorMap,
  lastActiveDeck: DeckId | null,
  customWeakWords?: Record<string, CustomWeakWord>
): ResumeDeckSuggestion {
  let candidate: DeckId | null = null;
  let hasPriorActivity = false;

  // 1) Kayıtlı son aktif deste
  if (lastActiveDeck && isDeckId(lastActiveDeck)) {
    const counts = computeSingleDeckCounts(
      bundle,
      progress,
      lastActiveDeck,
      customWeakWords
    );
    if (counts.total > 0) {
      candidate = lastActiveDeck;
      hasPriorActivity =
        counts.known > 0 ||
        counts.unknown > 0 ||
        (deckCursor[lastActiveDeck] ?? 0) > 0 ||
        lastActiveDeck !== "A1";
    }
  }

  // 2) En son işaretlenen kaydın destesi (eski kayıt geçişi için)
  if (!candidate) {
    const progressRecords = Object.values(progress);
    if (progressRecords.length > 0) {
      const itemTrackMap = getBundleTrackMap(bundle);
      let latestTime = 0;
      let latestDeck: DeckId | null = null;
      for (const rec of progressRecords) {
        if (rec.status === "none") continue;
        const track = itemTrackMap.get(rec.id);
        if (!track) continue;
        if (rec.updatedAt >= latestTime) {
          latestTime = rec.updatedAt;
          latestDeck = track;
        }
      }
      if (latestDeck) {
        candidate = latestDeck;
        hasPriorActivity = true;
      }
    }
  }

  // 3) İmleci ilerlemiş ilk deste
  if (!candidate) {
    for (const id of DECK_IDS) {
      if (id === "WEAK") continue;
      if ((deckCursor[id] ?? 0) > 0) {
        candidate = id;
        hasPriorActivity = true;
        break;
      }
    }
  }

  // 4) Hiç geçmiş yoksa A1 Temel ile başla
  const deckId: DeckId = candidate ?? "A1";
  const meta = getDeckMeta(deckId);
  const counts = computeSingleDeckCounts(
    bundle,
    progress,
    deckId,
    customWeakWords
  );
  const rawCursor = Math.max(0, Math.floor(deckCursor[deckId] ?? 0));
  const currentPosition =
    counts.total > 0 ? Math.min(counts.total, rawCursor + 1) : 0;
  const progressPct =
    counts.total > 0 ? Math.round((counts.known / counts.total) * 100) : 0;

  return {
    deckId,
    shortLabel: meta.shortLabel,
    label: meta.label,
    isResume: hasPriorActivity,
    currentPosition,
    totalCount: counts.total,
    knownCount: counts.known,
    unknownCount: counts.unknown,
    progressPct,
  };
}

/**
 * Mobil alt gezinme çubuğundaki aktif sekmeyi ekran ve modal durumundan saf biçimde belirler.
 */
export function resolveMobileBottomNavTab(params: {
  screen: "decks" | "study" | "audio-quiz" | "list" | "grammar" | "grammar-lesson";
  homeMode: "cards" | "audio-quiz";
  settingsOpen: boolean;
}): MobileBottomTabId {
  if (params.settingsOpen) return "settings";
  if (params.screen === "grammar" || params.screen === "grammar-lesson") {
    return "grammar";
  }
  if (params.screen === "list") return "list";
  if (params.screen === "audio-quiz") return "audio-quiz";
  if (params.screen === "decks" && params.homeMode === "audio-quiz") {
    return "audio-quiz";
  }
  return "cards";
}

/**
 * Alt gezinme çubuğunun hangi ekranlarda görünür olacağını belirler.
 * Odaklı çalışma (kartlar / duy ve seç / gramer dersi) ekranlarında gizlenerek tam dikey alan bırakır.
 */
export function shouldShowMobileBottomNav(
  screen: "decks" | "study" | "audio-quiz" | "list" | "grammar" | "grammar-lesson"
): boolean {
  return screen === "decks" || screen === "list" || screen === "grammar";
}
