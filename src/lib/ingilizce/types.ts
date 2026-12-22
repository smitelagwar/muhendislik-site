import type { ThemeMode } from "./theme";
import type { TtsEngineId } from "./tts-catalog";

export type { ThemeMode, TtsEngineId };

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

/**
 * Örnek cümlelerde geçen ancak ana CEFR/kalıp destelerinde tekil kartı bulunmayan
 * gerçek İngilizce kelimelerin "Bilmediklerim" destesinde kart olarak çalışılması
 * için tutulan hafif özel kayıt.
 */
export interface CustomWeakWord {
  id: string;
  w: string;
  tr: string;
  p?: string;
  ex?: string;
  ext?: string;
  sourceWord?: string;
  addedAt: number;
}

export type CardDirection = "en-tr" | "tr-en";

export type DeckOrder = "sequential" | "shuffle";

export type ListeningPauseSec = 2 | 3 | 4;

export type ExampleLayoutMode = "carousel" | "list";

export type SentenceReadingMode = "color-sync" | "sync-only" | "off";

export interface EnglishSettings {
  theme: ThemeMode;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  ttsEngine: TtsEngineId;
  ttsVoice: string;
  ttsTurkishVoice: string;
  autoSpeak: boolean;
  revealImmediate: boolean;
  skipKnown: boolean;
  direction: CardDirection;
  order: DeckOrder;
  listeningMode: boolean;
  listeningPauseSec: ListeningPauseSec;
  listeningSpeakTurkish: boolean;
  listeningSpeakExample: boolean;
  exampleLayout: ExampleLayoutMode;
  sentenceReadingMode: SentenceReadingMode;
  haptics: boolean;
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

export type ExampleKind = "ex" | "q" | "warn" | "sense" | "dial";

export interface LexiconExample {
  k: ExampleKind;
  en: string;
  tr: string;
  /** Kısa etiket (ör. farklı anlam: "toplamak", bağlam: "olumsuz", sahne: "Ofiste") */
  l?: string;
  /** Kısa dikkat notu (özellikle k === "warn" için) */
  n?: string;
  /** Hatalı kullanım örneği (özellikle PV/GK/ED dikkat kartları için) */
  bad?: string;
  /** Doğru kullanım karşılığı (bad ile birlikte) */
  good?: string;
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
  exs?: LexiconExample[];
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
