import { TRACK_META } from "./lexicon-loader";
import { customWeakWordToLexiconItem } from "./lookup-weak-words";
import {
  LEXICON_TRACKS,
  type CustomWeakWord,
  type DeckId,
  type DeckOrder,
  type LexiconBundle,
  type LexiconItem,
  type LexiconTrack,
  type ProgressRecord,
} from "./types";

export interface DeckMeta {
  id: DeckId;
  label: string;
  shortLabel: string;
}

export interface DeckSummary {
  id: DeckId;
  label: string;
  shortLabel: string;
  knownCount: number;
  unknownCount: number;
  totalCount: number;
}

export interface DeckQueueItem {
  item: LexiconItem;
  /** Destenin kod sıralı tam listesindeki 0-tabanlı sıra numarası. */
  deckIndex: number;
}

export interface DeckSession {
  deckId: DeckId;
  order: DeckOrder;
  totalInDeck: number;
  queue: DeckQueueItem[];
  startIndex: number;
}

/**
 * Deterministik 32-bit PRNG (Mulberry32). Aynı tohum aynı karıştırma sırasını üretir.
 */
function createSeededRandom(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Her yeni karıştırma isteğinde öncekinden farklı pozitif bir tohum üretir.
 */
export function nextShuffleSeed(prevSeed = 0): number {
  const randomPart = Math.floor(Math.random() * 0x7fffffff) + 1;
  const candidate = ((Date.now() ^ randomPart) >>> 0) || 1;
  if (candidate === (prevSeed >>> 0)) {
    return ((candidate + 1) >>> 0) || 1;
  }
  return candidate;
}

/**
 * Fisher-Yates karıştırması; orijinal diziyi bozmaz.
 * 2+ elemanlı listelerde rastgele tohum kazara birebir aynı sırayı üretirse
 * ilk iki elemanı değiştirerek karıştırmanın görsel olarak hissedilmesini sağlar.
 */
export function shuffleQueueItems(
  items: readonly DeckQueueItem[],
  seed: number
): DeckQueueItem[] {
  const out = items.slice();
  if (out.length <= 1) return out;

  const rand = createSeededRandom(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }

  const unchanged = out.every((entry, idx) => entry.item.id === items[idx].item.id);
  if (unchanged) {
    const first = out[0];
    out[0] = out[1];
    out[1] = first;
  }

  return out;
}

export function isDeckId(value: string | null | undefined): value is DeckId {
  if (!value) return false;
  if (value === "WEAK") return true;
  return (LEXICON_TRACKS as readonly string[]).includes(value);
}

type TrackBucketMap = Record<LexiconTrack, LexiconItem[]>;

const trackBucketCache = new WeakMap<LexiconBundle, TrackBucketMap>();

/**
 * 9.528 maddelik sözlüğü deste (track) bazında tek seferde indeksler (WeakMap).
 * Sonraki oturum kurulumları, bölüm aramaları ve sayaçlar O(trackSize) hızında çalışır.
 */
export function getTrackItems(
  bundle: LexiconBundle,
  track: LexiconTrack
): readonly LexiconItem[] {
  let buckets = trackBucketCache.get(bundle);
  if (!buckets) {
    buckets = {
      A1: [],
      A2: [],
      B1: [],
      B2: [],
      C1: [],
      C2: [],
      PV: [],
      GK: [],
      ED: [],
    };
    for (let i = 0; i < bundle.items.length; i += 1) {
      const item = bundle.items[i];
      buckets[item.t].push(item);
    }
    trackBucketCache.set(bundle, buckets);
  }
  return buckets[track];
}

export function getDeckMeta(deckId: DeckId): DeckMeta {
  if (deckId === "WEAK") {
    return {
      id: "WEAK",
      label: "Bilmediklerim",
      shortLabel: "Bilmediklerim",
    };
  }
  const meta = TRACK_META[deckId];
  return {
    id: deckId,
    label: meta.label,
    shortLabel: meta.shortLabel,
  };
}

function getActiveCustomWeakWords(
  progress: Record<string, ProgressRecord>,
  customWeakWords?: Record<string, CustomWeakWord>
): CustomWeakWord[] {
  if (!customWeakWords) return [];
  const active: CustomWeakWord[] = [];
  for (const word of Object.values(customWeakWords)) {
    if (progress[word.id]?.status === "bilmiyorum") {
      active.push(word);
    }
  }
  active.sort((a, b) => b.addedAt - a.addedAt);
  return active;
}

/**
 * Tüm desteler için "biliyorum / toplam" ve "bilmediklerim" sayılarını hesaplar.
 */
export function computeDeckSummaries(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  customWeakWords?: Record<string, CustomWeakWord>
): { decks: DeckSummary[]; weakCount: number } {
  const decks: DeckSummary[] = [];
  let weakCount = 0;

  for (const track of LEXICON_TRACKS) {
    const items = getTrackItems(bundle, track);
    let knownCount = 0;
    let unknownCount = 0;

    for (let i = 0; i < items.length; i += 1) {
      const status = progress[items[i].id]?.status;
      if (status === "biliyorum") {
        knownCount += 1;
      } else if (status === "bilmiyorum") {
        unknownCount += 1;
        weakCount += 1;
      }
    }

    decks.push({
      id: track,
      label: TRACK_META[track].label,
      shortLabel: TRACK_META[track].shortLabel,
      knownCount,
      unknownCount,
      totalCount: items.length,
    });
  }

  weakCount += getActiveCustomWeakWords(progress, customWeakWords).length;

  return { decks, weakCount };
}

/**
 * Belirli bir destenin sıralı veya karışık kuyruğunu ve başlangıç konumunu tek seferde kurar.
 * Oturum boyunca kuyruk yeniden hesaplanmaz; karışık mod sıralı konumu (savedCursor) ezmez.
 */
export function buildDeckSession(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  deckId: DeckId,
  savedCursor: number,
  skipKnown: boolean,
  order: DeckOrder = "sequential",
  shuffleSeed = 1,
  customWeakWords?: Record<string, CustomWeakWord>
): DeckSession {
  const safeCursor =
    Number.isFinite(savedCursor) && savedCursor > 0
      ? Math.floor(savedCursor)
      : 0;

  if (deckId === "WEAK") {
    const rawQueue: DeckQueueItem[] = [];
    for (let i = 0; i < bundle.items.length; i += 1) {
      const item = bundle.items[i];
      if (progress[item.id]?.status === "bilmiyorum") {
        rawQueue.push({ item, deckIndex: rawQueue.length });
      }
    }
    const activeCustom = getActiveCustomWeakWords(progress, customWeakWords);
    for (let i = 0; i < activeCustom.length; i += 1) {
      rawQueue.push({
        item: customWeakWordToLexiconItem(activeCustom[i]),
        deckIndex: rawQueue.length,
      });
    }

    if (order === "shuffle") {
      const shuffled = shuffleQueueItems(rawQueue, shuffleSeed);
      return {
        deckId,
        order,
        totalInDeck: shuffled.length,
        queue: shuffled,
        startIndex: 0,
      };
    }

    const startIndex =
      rawQueue.length === 0 ? 0 : Math.min(safeCursor, rawQueue.length);
    return {
      deckId,
      order,
      totalInDeck: rawQueue.length,
      queue: rawQueue,
      startIndex,
    };
  }

  const allDeckItems = getTrackItems(bundle, deckId);
  const totalInDeck = allDeckItems.length;
  const rawQueue: DeckQueueItem[] = [];

  for (let i = 0; i < totalInDeck; i += 1) {
    const item = allDeckItems[i];
    if (skipKnown && progress[item.id]?.status === "biliyorum") {
      continue;
    }
    rawQueue.push({ item, deckIndex: i });
  }

  if (order === "shuffle") {
    const shuffled = shuffleQueueItems(rawQueue, shuffleSeed);
    return {
      deckId,
      order,
      totalInDeck,
      queue: shuffled,
      startIndex: 0,
    };
  }

  if (rawQueue.length === 0 || safeCursor >= totalInDeck) {
    return {
      deckId,
      order,
      totalInDeck,
      queue: rawQueue,
      startIndex: rawQueue.length,
    };
  }

  let startIndex = rawQueue.findIndex((entry) => entry.deckIndex >= safeCursor);
  if (startIndex === -1) {
    startIndex = rawQueue.length;
  }

  return {
    deckId,
    order,
    totalInDeck,
    queue: rawQueue,
    startIndex,
  };
}

/**
 * A1-C2'de harf (A..Z), PV/GK/ED'de bölüm başlığına karşılık gelen ilk kartın
 * deste içi 0-tabanlı sıra numarasını döndürür.
 */
export function findSectionStartCursor(
  bundle: LexiconBundle,
  deckId: DeckId,
  section: string
): number {
  if (deckId === "WEAK" || !section) return 0;

  const items = getTrackItems(bundle, deckId);
  for (let i = 0; i < items.length; i += 1) {
    if (items[i].s === section) {
      return i;
    }
  }
  return 0;
}

export function getDeckSections(
  bundle: LexiconBundle,
  deckId: DeckId
): string[] {
  if (deckId === "WEAK") return [];
  return bundle.sections[deckId] ?? [];
}

/**
 * Bir destenin güncel biliyorum/bilmiyorum sayılarını verir (deste sonu özeti için).
 */
export function computeSingleDeckCounts(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  deckId: DeckId,
  customWeakWords?: Record<string, CustomWeakWord>
): { known: number; unknown: number; total: number } {
  let known = 0;
  let unknown = 0;

  if (deckId === "WEAK") {
    for (let i = 0; i < bundle.items.length; i += 1) {
      if (progress[bundle.items[i].id]?.status === "bilmiyorum") {
        unknown += 1;
      }
    }
    unknown += getActiveCustomWeakWords(progress, customWeakWords).length;
    return { known: 0, unknown, total: unknown };
  }

  const items = getTrackItems(bundle, deckId);
  for (let i = 0; i < items.length; i += 1) {
    const status = progress[items[i].id]?.status;
    if (status === "biliyorum") known += 1;
    else if (status === "bilmiyorum") unknown += 1;
  }

  return { known, unknown, total: items.length };
}
