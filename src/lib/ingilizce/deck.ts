import { TRACK_META } from "./lexicon-loader";
import {
  LEXICON_TRACKS,
  type DeckId,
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
  totalInDeck: number;
  queue: DeckQueueItem[];
  startIndex: number;
}

export function isDeckId(value: string | null | undefined): value is DeckId {
  if (!value) return false;
  if (value === "WEAK") return true;
  return (LEXICON_TRACKS as readonly string[]).includes(value);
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

/**
 * Tüm desteler için "biliyorum / toplam" ve "bilmediklerim" sayılarını hesaplar.
 */
export function computeDeckSummaries(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>
): { decks: DeckSummary[]; weakCount: number } {
  const knownByTrack = {} as Record<LexiconTrack, number>;
  const unknownByTrack = {} as Record<LexiconTrack, number>;
  const totalByTrack = {} as Record<LexiconTrack, number>;

  for (const track of LEXICON_TRACKS) {
    knownByTrack[track] = 0;
    unknownByTrack[track] = 0;
    totalByTrack[track] = 0;
  }

  let weakCount = 0;

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    totalByTrack[item.t] += 1;
    const status = progress[item.id]?.status;
    if (status === "biliyorum") {
      knownByTrack[item.t] += 1;
    } else if (status === "bilmiyorum") {
      unknownByTrack[item.t] += 1;
      weakCount += 1;
    }
  }

  const decks: DeckSummary[] = LEXICON_TRACKS.map((track) => ({
    id: track,
    label: TRACK_META[track].label,
    shortLabel: TRACK_META[track].shortLabel,
    knownCount: knownByTrack[track],
    unknownCount: unknownByTrack[track],
    totalCount: totalByTrack[track],
  }));

  return { decks, weakCount };
}

/**
 * Belirli bir destenin kod sıralı kuyruğunu ve kaldığı konumu tek seferde kurar.
 * Kartlar karıştırılmaz; oturum boyunca kuyruk yeniden hesaplanmaz.
 */
export function buildDeckSession(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  deckId: DeckId,
  savedCursor: number,
  skipKnown: boolean
): DeckSession {
  const safeCursor =
    Number.isFinite(savedCursor) && savedCursor > 0
      ? Math.floor(savedCursor)
      : 0;

  if (deckId === "WEAK") {
    const queue: DeckQueueItem[] = [];
    for (let i = 0; i < bundle.items.length; i += 1) {
      const item = bundle.items[i];
      if (progress[item.id]?.status === "bilmiyorum") {
        queue.push({ item, deckIndex: queue.length });
      }
    }
    const startIndex =
      queue.length === 0 ? 0 : Math.min(safeCursor, queue.length);
    return {
      deckId,
      totalInDeck: queue.length,
      queue,
      startIndex,
    };
  }

  const allDeckItems: LexiconItem[] = [];
  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    if (item.t === deckId) {
      allDeckItems.push(item);
    }
  }

  const totalInDeck = allDeckItems.length;
  const queue: DeckQueueItem[] = [];

  for (let i = 0; i < totalInDeck; i += 1) {
    const item = allDeckItems[i];
    if (skipKnown && progress[item.id]?.status === "biliyorum") {
      continue;
    }
    queue.push({ item, deckIndex: i });
  }

  if (queue.length === 0 || safeCursor >= totalInDeck) {
    return {
      deckId,
      totalInDeck,
      queue,
      startIndex: queue.length,
    };
  }

  let startIndex = queue.findIndex((entry) => entry.deckIndex >= safeCursor);
  if (startIndex === -1) {
    startIndex = queue.length;
  }

  return {
    deckId,
    totalInDeck,
    queue,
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

  let deckIndex = 0;
  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    if (item.t !== deckId) continue;
    if (item.s === section) {
      return deckIndex;
    }
    deckIndex += 1;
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
  deckId: DeckId
): { known: number; unknown: number; total: number } {
  let known = 0;
  let unknown = 0;
  let total = 0;

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    if (deckId !== "WEAK" && item.t !== deckId) continue;
    const status = progress[item.id]?.status;
    if (deckId === "WEAK") {
      if (status === "bilmiyorum") {
        unknown += 1;
        total += 1;
      }
      continue;
    }
    total += 1;
    if (status === "biliyorum") known += 1;
    else if (status === "bilmiyorum") unknown += 1;
  }

  return { known, unknown, total };
}
