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

export type MasteryStatus =
  | "none"
  | "bilmiyorum"
  | "emin-degilim"
  | "biliyorum"
  | "aktif";

export type SrsRating = 1 | 2 | 3 | 4;

export interface SrsState {
  due: number;
  stability: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastReview: number;
}

export interface ProgressRecord {
  id: string;
  status: MasteryStatus;
  updatedAt: number;
  srs?: SrsState;
  note?: string;
}

export interface GithubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  lastSyncedAt?: number;
}

export interface EnglishSettings {
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  autoSpeak: boolean;
  revealImmediate: boolean;
  batchSize: 20 | 50 | 0;
  githubSync?: GithubSyncConfig;
}

export type StudyMode = "triage" | "review" | "library" | "guides";

export interface ActivityDay {
  checked: number;
  reviewed: number;
}

export type ActivityMap = Record<string, ActivityDay>;

export interface UndoEntry {
  id: string;
  prev?: ProgressRecord;
  next: ProgressRecord;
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

export interface StudyFilter {
  track: LexiconTrack | "ALL" | "CEFR" | "PHRASES";
  status: MasteryStatus | "ALL" | "WEAK" | "KNOWN";
  section: string;
  particle: string;
  trapGroup: string;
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

export const CEFR_TRACKS: readonly LexiconTrack[] = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
];

export const PHRASE_TRACKS: readonly LexiconTrack[] = ["PV", "GK", "ED"];

export const MASTERY_STATUSES: readonly MasteryStatus[] = [
  "none",
  "bilmiyorum",
  "emin-degilim",
  "biliyorum",
  "aktif",
];
