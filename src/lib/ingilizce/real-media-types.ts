export type RealMediaLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type RealMediaCategory =
  | "news"
  | "movie"
  | "series"
  | "animation"
  | "talk";

export type RealMediaFilter = "ALL" | RealMediaCategory;

export type RealMediaLevelFilter = "ALL" | "A2" | "B1" | "B2" | "C1";

export type RealMediaStatusFilter =
  | "ALL"
  | "listened"
  | "bookmarked"
  | "unlistened";

export interface RealMediaCatalogFilterState {
  category?: RealMediaFilter;
  level?: RealMediaLevelFilter;
  status?: RealMediaStatusFilter;
  query?: string;
}

export type RealMediaPlaybackRate = 0.75 | 1 | 1.25;

export type RealMediaAudioSource = "youtube" | "tts";

export type RealMediaPlayerStatus =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "buffering"
  | "ended"
  | "error";

export type RealMediaTapMode = "seek" | "lookup";

export interface RealMediaSegment {
  id: string;
  /** Video içindeki başlangıç saniyesi (YouTube zaman çizelgesi) */
  startSec: number;
  /** Video içindeki bitiş saniyesi (YouTube zaman çizelgesi) */
  endSec: number;
  /** Çoklu konuşmacılı sahnelerde konuşan kişi/karakter adı */
  speaker?: string;
  /** Gerçek videoda söylenen İngilizce cümle */
  en: string;
  /** Doğal Türkçe çeviri */
  tr: string;
  /** İsteğe bağlı gerçek hayat telaffuz / kullanım notu */
  noteTr?: string;
  /**
   * Gerçek insan sesi dalga formundan milisaniye hassasiyetinde çıkarılmış
   * kelime zaman pencereleri: [startSec, endSec] (tokenizeSegmentWords ile 1:1 sıralı)
   */
  wordTimings?: readonly (readonly [number, number])[];
}

export interface RealMediaExpression {
  en: string;
  tr: string;
}

export interface RealMediaClip {
  id: string;
  /** Doğrulanmış 11 karakterlik YouTube video kimliği */
  youtubeId: string;
  category: RealMediaCategory;
  level: RealMediaLevel;
  titleTr: string;
  titleEn: string;
  sourceName: string;
  year?: string;
  accentLabel: string;
  summaryTr: string;
  /** Kesitin YouTube videosundaki başlangıç saniyesi */
  clipStartSec: number;
  /** Kesitin YouTube videosundaki bitiş saniyesi */
  clipEndSec: number;
  segments: RealMediaSegment[];
  keyExpressions: RealMediaExpression[];
}

export interface WordTimingWindow {
  wordIndex: number;
  word: string;
  startSec: number;
  endSec: number;
}

export interface ActiveSyncCursor {
  segmentIndex: number;
  /** O milisaniyede seslendirilen kelime dizini; gerçek sessizlik/duraksamada -1 */
  wordIndex: number;
  /** Cümle içinde o ana kadar geçilmiş en son kelime dizini (sessizlikte geriye sönmeyi önler) */
  passedUntilWordIndex: number;
}

export interface MediaSyncClockState {
  anchorMediaSec: number;
  anchorPerfMs: number;
  lastRawYtSec: number | null;
  lastRawChangePerfMs: number;
  rate: number;
  isPlaying: boolean;
  leadCompSec: number;
}

export interface SegmentToken {
  raw: string;
  isWord: boolean;
  /** Yalnızca isWord === true ise 0 tabanlı kelime dizini, aksi hâlde -1 */
  wordIndex: number;
}

export interface RealMediaClipProgress {
  completed: boolean;
  playCount: number;
  lastPositionSec: number;
  bookmarkedSegmentIds: string[];
  updatedAt: number;
}

export interface RealMediaProgressSnapshot {
  version: 1;
  records: Record<string, RealMediaClipProgress>;
  lastClipId: string | null;
  playbackRate: RealMediaPlaybackRate;
}

export interface RealMediaStats {
  totalClips: number;
  listenedCount: number;
  completedCount: number;
  totalBookmarks: number;
}

export const REAL_MEDIA_CATEGORY_LABELS: Record<RealMediaCategory, string> = {
  news: "Haber Bülteni",
  movie: "Film Sahnesi",
  series: "Dizi Sahnesi",
  animation: "Animasyon",
  talk: "Konuşma",
};

export const REAL_MEDIA_CATEGORY_SHORT_LABELS: Record<
  RealMediaCategory,
  string
> = {
  news: "Haber",
  movie: "Film",
  series: "Dizi",
  animation: "Animasyon",
  talk: "Konuşma",
};

export const REAL_MEDIA_PLAYBACK_RATES: readonly RealMediaPlaybackRate[] = [
  0.75, 1, 1.25,
];
