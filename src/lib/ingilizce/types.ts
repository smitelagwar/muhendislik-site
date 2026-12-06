export type LexiconTrack =
  | "A1"
  | "A2"
  | "B1"
  | "B2"
  | "C1"
  | "C2"
  | "PV"
  | "GK"
  | "ED";

export type DeckId = LexiconTrack | "WEAK";

export type MasteryStatus = "none" | "bilmiyorum" | "biliyorum";

export interface ProgressRecord {
  id: string;
  status: MasteryStatus;
  updatedAt: number;
  note?: string;
}

export interface EnglishSettings {
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  autoSpeak: boolean;
  revealImmediate: boolean;
  skipKnown: boolean;
}

export type DeckCursorMap = Record<DeckId, number>;

export interface UndoEntry {
  id: string;
  prev?: ProgressRecord;
  next: ProgressRecord;
  deckId?: DeckId;
  prevCursor?: number;
  timestamp: number;
}

export interface LexiconItem {
  id: string;
  t: LexiconTrack;
  c: string;
  w: string;
  tr: string;
  p?: string;
  s: string;
  ex?: string;
  ext?: string;
  tip?: string;
  pt?: string;
  tg?: string;
}

export interface LexiconBundle {
  v: 1;
  builtAt: string;
  total: number;
  counts: Record<LexiconTrack, number>;
  sections: Record<LexiconTrack, string[]>;
  items: LexiconItem[];
}

export interface ListFilter {
  deck: LexiconTrack | "ALL";
  status: MasteryStatus | "ALL";
  query: string;
}

export const LEXICON_TRACKS: readonly LexiconTrack[] = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
  "PV",
  "GK",
  "ED",
];

export const DECK_IDS: readonly DeckId[] = [...LEXICON_TRACKS, "WEAK"];

export const MASTERY_STATUSES: readonly MasteryStatus[] = [
  "none",
  "bilmiyorum",
  "biliyorum",
];

/**
 * Önceki sürümden kalan durumları yeni 2 durumlu modele kayıpsız eşler:
 * - "emin-degilim" -> "bilmiyorum"
 * - "aktif" -> "biliyorum"
 */
export function normalizeMasteryStatus(raw: unknown): MasteryStatus | null {
  if (raw === "none") return "none";
  if (raw === "bilmiyorum" || raw === "emin-degilim") return "bilmiyorum";
  if (raw === "biliyorum" || raw === "aktif") return "biliyorum";
  return null;
}
