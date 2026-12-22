import { analyzeSentenceChunks } from "./phrase-chunks";
import type {
  ActiveSyncCursor,
  MediaSyncClockState,
  RealMediaCatalogFilterState,
  RealMediaCategory,
  RealMediaClip,
  RealMediaFilter,
  RealMediaLevel,
  RealMediaPlaybackRate,
  RealMediaPlayerStatus,
  RealMediaProgressSnapshot,
  RealMediaSegment,
  RealMediaStats,
  SegmentToken,
  WordTimingWindow,
} from "./real-media-types";

const STORAGE_KEY = "ingilizce:real-media:v1";
const listeners = new Set<() => void>();

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const WORD_TOKEN_SPLIT_RE = /([\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*)/u;
const IS_WORD_RE = /^[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*$/u;

/** YouTube IFrame postMessage + boyama hattı gecikmesini dengeleyen varsayılan ön-avans (45 ms) */
export const DEFAULT_YT_LEAD_COMP_SEC = 0.045;
/** İki kelime arasındaki gerçek sessizlik eşiği (140 ms üzeri duraklamada kelime yapay parlamaz) */
const REAL_PAUSE_GAP_SEC = 0.14;
/** YouTube örneği ilerlemeden tahmin saatine izin verilen azami öteleme tavanı (sessiz donma koruması) */
const MAX_STALL_EXTRAPOLATION_SEC = 0.42;

const wordTimingsCache = new WeakMap<object, WordTimingWindow[]>();
const lookupIndexMapCache = new Map<string, (number | null)[]>();

function emitChange(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Abone hatalarını yut
    }
  }
}

export function subscribeRealMediaProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isValidYoutubeVideoId(id: string): boolean {
  return YOUTUBE_ID_RE.test(id.trim());
}

export function extractYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (YOUTUBE_ID_RE.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const seg = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return YOUTUBE_ID_RE.test(seg) ? seg : null;
    }
    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const v = parsed.searchParams.get("v") ?? "";
      if (YOUTUBE_ID_RE.test(v)) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live")
      ) {
        return YOUTUBE_ID_RE.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * YouTube IFrame API'nin referrer ve origin doğrulamasıyla uyumlu gömülü oynatıcı URL'sini üretir.
 * iframe oluşturma anında doğrudan src olarak atanarak ilk istekten itibaren geçerli başlıklar gönderilir.
 */
export function buildYoutubeEmbedUrl(
  videoId: string,
  startSeconds: number,
  origin?: string
): string {
  const safeId = encodeURIComponent(videoId.trim());
  const params = new URLSearchParams({
    enablejsapi: "1",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    iv_load_policy: "3",
    cc_load_policy: "0",
    controls: "0",
    fs: "0",
    disablekb: "1",
    start: String(Math.max(0, Math.floor(startSeconds))),
  });
  if (origin && origin.startsWith("http")) {
    params.set("origin", origin);
  }
  return `https://www.youtube.com/embed/${safeId}?${params.toString()}`;
}

export function formatMediaTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function computeClipDuration(
  clip: Pick<RealMediaClip, "clipStartSec" | "clipEndSec">
): number {
  return Math.max(0, clip.clipEndSec - clip.clipStartSec);
}

export function clampClipTime(
  clip: Pick<RealMediaClip, "clipStartSec" | "clipEndSec">,
  sec: number
): number {
  if (!Number.isFinite(sec)) return clip.clipStartSec;
  return Math.min(clip.clipEndSec, Math.max(clip.clipStartSec, sec));
}

export function computeClipProgressRatio(
  clip: Pick<RealMediaClip, "clipStartSec" | "clipEndSec">,
  currentSec: number
): number {
  const dur = computeClipDuration(clip);
  if (dur <= 0) return 0;
  const clamped = clampClipTime(clip, currentSec);
  return Math.min(1, Math.max(0, (clamped - clip.clipStartSec) / dur));
}

/**
 * YouTube zaman okuyucusunun (poller) atlama sonrası bayat (snap-back) veya
 * açılışta 0.0 sn dönen geçiş değerlerini elemek için saf koruma kuralı.
 */
export function shouldAcceptPolledTime(params: {
  rawSec: number;
  clipStartSec: number;
  clipEndSec: number;
  nowMs: number;
  seekGuardUntilMs: number;
  seekTargetSec: number | null;
  isTransitioning: boolean;
}): boolean {
  const {
    rawSec,
    clipStartSec,
    nowMs,
    seekGuardUntilMs,
    seekTargetSec,
    isTransitioning,
  } = params;

  if (isTransitioning || !Number.isFinite(rawSec) || rawSec < 0) {
    return false;
  }

  // Kesit 0. saniyeden başlamıyorsa YouTube ilk hazırlanırken geçici olarak 0 dönebilir; reddet.
  if (clipStartSec >= 4 && rawSec < clipStartSec - 2.0) {
    return false;
  }

  // Kullanıcı yakın zamanda atlama yaptıysa hedefe yaklaşana dek eski zamanı yoksay.
  if (nowMs < seekGuardUntilMs) {
    if (seekTargetSec === null) return false;
    return Math.abs(rawSec - seekTargetSec) <= 1.25;
  }

  return true;
}

/**
 * Kilitli cümle tekrarı (Tekrar modu) için zaman aşımını değerlendirir.
 * Aktif cümlenin bitişine yaklaşıldığında bir sonraki cümleye taşmadan aynı cümlenin başına döndürür.
 */
export function evaluateLockedSegmentLoop(params: {
  segments: readonly Pick<RealMediaSegment, "startSec" | "endSec">[];
  lockedSegmentIdx: number;
  adjustedSec: number;
  syncOffsetSec: number;
}): number | null {
  const { segments, lockedSegmentIdx, adjustedSec, syncOffsetSec } = params;
  if (
    lockedSegmentIdx < 0 ||
    lockedSegmentIdx >= segments.length ||
    !Number.isFinite(adjustedSec)
  ) {
    return null;
  }
  const seg = segments[lockedSegmentIdx];
  if (!seg) return null;
  if (adjustedSec >= seg.endSec - 0.12) {
    return Math.max(0, Number((seg.startSec - syncOffsetSec).toFixed(2)));
  }
  return null;
}

/**
 * Kesitin sonuna ulaşılıp ulaşılmadığını çapraz kesit yarışlarına karşı güvenli biçimde denetler.
 */
export function hasReachedClipEnd(params: {
  rawSec: number;
  clipStartSec: number;
  clipEndSec: number;
  lastAcceptedSec: number;
}): boolean {
  const { rawSec, clipStartSec, clipEndSec, lastAcceptedSec } = params;
  if (!Number.isFinite(rawSec) || !Number.isFinite(lastAcceptedSec)) {
    return false;
  }
  if (lastAcceptedSec < clipStartSec - 0.5) return false;
  return rawSec >= clipEndSec - 0.05;
}

/**
 * YouTube oynatıcısı zaten PLAYING (1) durumundayken yapılan aramalarda (seek)
 * önbellekli bölümde yeni onStateChange olayı tetiklenmeyebilir. Bu yüzden
 * mevcut canlı durum PLAYING ise "buffering" durumuna düşmeden "playing" korunur.
 */
export function resolveNextPlayerStatusAfterSeek(
  liveYtState: number | null
): RealMediaPlayerStatus {
  return liveYtState === 1 ? "playing" : "buffering";
}

/**
 * Çevrimdışı TTS modunda +5s / -5s atlamalarının uzun cümlelerde aynı cümleye
 * saplanıp kalmasını önler: hedef zaman aynı cümlede kalsa bile en az 1 cümle ilerler/geriler.
 */
export function resolveTtsJumpSegmentIndex(params: {
  segments: readonly Pick<RealMediaSegment, "startSec" | "endSec">[];
  activeSegmentIdx: number;
  currentSec: number;
  deltaSec: number;
  clipStartSec: number;
  clipEndSec: number;
}): number {
  const {
    segments,
    activeSegmentIdx,
    currentSec,
    deltaSec,
    clipStartSec,
    clipEndSec,
  } = params;
  if (segments.length === 0) return 0;

  const safeActive = Math.min(
    segments.length - 1,
    Math.max(0, activeSegmentIdx)
  );
  const clampedTarget = Math.min(
    clipEndSec,
    Math.max(clipStartSec, currentSec + deltaSec)
  );
  const byTime = Math.max(0, findActiveSegmentIndex(segments, clampedTarget));

  if (deltaSec > 0 && byTime <= safeActive) {
    return Math.min(segments.length - 1, safeActive + 1);
  }
  if (deltaSec < 0 && byTime >= safeActive) {
    return Math.max(0, safeActive - 1);
  }
  return byTime;
}

/**
 * Kullanıcı Çevrimdışı TTS modunda ilerleyip tekrar YouTube moduna döndüğünde
 * oynatıcının eski saniyede kalmasını önlemek için seek gerekip gerekmediğini döner.
 */
export function shouldSeekYoutubeOnResume(
  ytCurrentSec: number | null,
  desiredSec: number
): boolean {
  if (ytCurrentSec === null || !Number.isFinite(ytCurrentSec)) return true;
  if (!Number.isFinite(desiredSec)) return false;
  return Math.abs(ytCurrentSec - desiredSec) > 1.5;
}

/**
 * Verilen YouTube zaman damgasına karşılık gelen aktif cümle dizinini döner.
 * İki cümle arasındaki kısa sessizliklerde bir önceki cümle yerine yaklaşan ya da
 * son okunan cümleyi pürüzsüz biçimde tutar.
 */
export function findActiveSegmentIndex(
  segments: readonly Pick<RealMediaSegment, "startSec" | "endSec">[],
  currentSec: number
): number {
  if (segments.length === 0 || !Number.isFinite(currentSec)) return -1;
  if (currentSec < segments[0].startSec - 0.35) return -1;

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (currentSec >= seg.startSec && currentSec < seg.endSec) {
      return i;
    }
    const next = segments[i + 1];
    if (next && currentSec >= seg.endSec && currentSec < next.startSec) {
      return i;
    }
  }

  const last = segments[segments.length - 1];
  if (currentSec >= last.startSec) {
    return segments.length - 1;
  }
  return 0;
}

export function tokenizeSegmentWords(en: string): SegmentToken[] {
  const parts = en.split(WORD_TOKEN_SPLIT_RE).filter((part) => part.length > 0);
  const tokens: SegmentToken[] = [];
  let wordIndex = 0;

  for (const raw of parts) {
    if (IS_WORD_RE.test(raw)) {
      tokens.push({ raw, isWord: true, wordIndex });
      wordIndex += 1;
    } else {
      tokens.push({ raw, isWord: false, wordIndex: -1 });
    }
  }
  return tokens;
}

function estimateWordWeight(word: string, trailingPunct: string): number {
  const cleaned = word.replace(/['’-]/g, "");
  const base = Math.max(2.2, cleaned.length * 0.92);
  let pause = 0;
  if (/[.!?]/.test(trailingPunct)) {
    pause = 2.6;
  } else if (/[,;:—–]/.test(trailingPunct)) {
    pause = 1.4;
  }
  return base + pause;
}

/**
 * 60 FPS faz-kilitli medya senkronizasyon saati (MediaSyncClock).
 * YouTube IFrame API'nin ~200-250 ms aralıklı getCurrentTime() güncellemeleri arasında
 * performance.now() tabanlı yüksek çözünürlüklü kestirim üretir; sessiz ara belleğe alma
 * (stall) anlarında tavanla durur ve küçük negatif dalgalanmalarda kelimeyi geri sıçratmaz.
 */
export function createMediaSyncClock(
  initialSec: number,
  nowMs: number,
  options?: { rate?: number; isPlaying?: boolean; leadCompSec?: number }
): MediaSyncClockState {
  const safeSec = Number.isFinite(initialSec) && initialSec >= 0 ? initialSec : 0;
  return {
    anchorMediaSec: safeSec,
    anchorPerfMs: nowMs,
    lastRawYtSec: null,
    lastRawChangePerfMs: nowMs,
    rate: options?.rate ?? 1,
    isPlaying: options?.isPlaying ?? false,
    leadCompSec: options?.leadCompSec ?? DEFAULT_YT_LEAD_COMP_SEC,
  };
}

function sampleRawMediaSec(state: MediaSyncClockState, nowMs: number): number {
  if (!state.isPlaying) {
    return state.anchorMediaSec;
  }
  const elapsedSec = Math.max(0, (nowMs - state.anchorPerfMs) / 1000);
  const extrapolated = state.anchorMediaSec + elapsedSec * state.rate;

  if (state.lastRawYtSec !== null) {
    const ceiling = state.lastRawYtSec + MAX_STALL_EXTRAPOLATION_SEC * state.rate;
    return Math.min(extrapolated, ceiling);
  }
  return extrapolated;
}

export function sampleMediaSyncClock(
  state: MediaSyncClockState,
  nowMs: number
): number {
  const raw = sampleRawMediaSec(state, nowMs);
  if (!state.isPlaying) return raw;
  return Math.max(0, raw + state.leadCompSec);
}

export function ingestYoutubeClockSample(
  state: MediaSyncClockState,
  rawSec: number,
  nowMs: number,
  playbackRate: number
): MediaSyncClockState {
  if (!Number.isFinite(rawSec) || rawSec < 0) return state;

  const prevRaw = state.lastRawYtSec;
  const rawChanged = prevRaw === null || Math.abs(rawSec - prevRaw) > 0.0005;

  if (!rawChanged) {
    // YouTube örneği henüz yenilenmediyse ve hız değiştiyse sürekli kırılımsız geçiş yap
    if (playbackRate !== state.rate || !state.isPlaying) {
      const current = sampleRawMediaSec(state, nowMs);
      return {
        ...state,
        anchorMediaSec: current,
        anchorPerfMs: nowMs,
        rate: playbackRate,
        isPlaying: true,
      };
    }
    return state;
  }

  const predicted = sampleRawMediaSec(state, nowMs);
  const drift = rawSec - predicted;
  let nextAnchor: number;

  if (!state.isPlaying || prevRaw === null || Math.abs(drift) > 0.22) {
    // İlk örnek, atlama (seek) veya belirgin kayma: anında kilitlen
    nextAnchor = rawSec;
  } else if (drift < 0 && Math.abs(drift) <= 0.09) {
    // 90 ms altı negatif ağ titreşiminde kelimeyi geriye zıplatma; mevcut konumda bekle
    nextAnchor = predicted;
  } else {
    // Yumuşak faz kilidi (micro-jitter sönümleme)
    nextAnchor = predicted + drift * 0.55;
  }

  return {
    ...state,
    anchorMediaSec: Math.max(0, nextAnchor),
    anchorPerfMs: nowMs,
    lastRawYtSec: rawSec,
    lastRawChangePerfMs: nowMs,
    rate: playbackRate,
    isPlaying: true,
  };
}

export function seekMediaSyncClock(
  state: MediaSyncClockState,
  targetSec: number,
  nowMs: number,
  isPlaying: boolean,
  playbackRate: number
): MediaSyncClockState {
  const safe = Number.isFinite(targetSec) && targetSec >= 0 ? targetSec : 0;
  return {
    ...state,
    anchorMediaSec: safe,
    anchorPerfMs: nowMs,
    lastRawYtSec: null,
    lastRawChangePerfMs: nowMs,
    rate: playbackRate,
    isPlaying,
  };
}

export function pauseMediaSyncClock(
  state: MediaSyncClockState,
  nowMs: number,
  explicitSec?: number
): MediaSyncClockState {
  const frozen =
    explicitSec !== undefined && Number.isFinite(explicitSec) && explicitSec >= 0
      ? explicitSec
      : sampleRawMediaSec(state, nowMs);
  return {
    ...state,
    anchorMediaSec: frozen,
    anchorPerfMs: nowMs,
    isPlaying: false,
  };
}

/**
 * Cümle içindeki her kelimeye milisaniye hassasiyetinde zaman penceresi üretir.
 * Gerçek ses dalga formundan çıkarılmış `segment.wordTimings` mevcutsa doğrudan o
 * akustik zamanları kullanır (WeakMap önbellekli, 60 FPS'de sıfır bellek tahsisi).
 */
export function computeWordTimings(
  segment: Pick<RealMediaSegment, "en" | "startSec" | "endSec" | "wordTimings">
): WordTimingWindow[] {
  const cached = wordTimingsCache.get(segment);
  if (cached) return cached;

  const tokens = tokenizeSegmentWords(segment.en);
  const wordTokens = tokens.filter((t) => t.isWord);
  if (wordTokens.length === 0) return [];

  if (
    segment.wordTimings &&
    segment.wordTimings.length === wordTokens.length
  ) {
    const exact: WordTimingWindow[] = wordTokens.map((tok, i) => {
      const pair = segment.wordTimings![i];
      return {
        wordIndex: tok.wordIndex,
        word: tok.raw,
        startSec: pair[0],
        endSec: pair[1],
      };
    });
    wordTimingsCache.set(segment, exact);
    return exact;
  }

  const duration = Math.max(0.25, segment.endSec - segment.startSec);
  const wordEntries: Array<{ wordIndex: number; word: string; weight: number }> =
    [];

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok.isWord) continue;
    const nextTok = tokens[i + 1];
    const trailing = nextTok && !nextTok.isWord ? nextTok.raw : "";
    wordEntries.push({
      wordIndex: tok.wordIndex,
      word: tok.raw,
      weight: estimateWordWeight(tok.raw, trailing),
    });
  }

  const totalWeight = wordEntries.reduce((sum, item) => sum + item.weight, 0);

  let cursor = segment.startSec;
  const fallback = wordEntries.map((item, idx) => {
    const span = (item.weight / totalWeight) * duration;
    const startSec = cursor;
    const endSec =
      idx === wordEntries.length - 1 ? segment.endSec : cursor + span;
    cursor = endSec;
    return {
      wordIndex: item.wordIndex,
      word: item.word,
      startSec: Number(startSec.toFixed(3)),
      endSec: Number(endSec.toFixed(3)),
    };
  });
  wordTimingsCache.set(segment, fallback);
  return fallback;
}

/**
 * O(log N) ikili arama ile o milisaniyede okunan kelimeyi ve geride kalan kelime
 * sınırını döner. Gerçek sessizlik aralıklarında (>140 ms) hiçbir kelime yapay olarak
 * parlatılmaz; yalnızca konuşma tekrar başladığı milisaniyede yeni kelime yanar.
 */
export function findActiveWordState(
  segment: Pick<RealMediaSegment, "en" | "startSec" | "endSec" | "wordTimings">,
  currentSec: number
): { wordIndex: number; passedUntilWordIndex: number } {
  const windows = computeWordTimings(segment);
  if (windows.length === 0 || !Number.isFinite(currentSec)) {
    return { wordIndex: -1, passedUntilWordIndex: -1 };
  }

  const first = windows[0];
  const last = windows[windows.length - 1];

  if (currentSec < first.startSec) {
    // İlk kelimenin başlamasından hemen önceki <60 ms ön-eşikte ilk kelimeye hazırlan
    if (currentSec >= first.startSec - 0.06) {
      return { wordIndex: first.wordIndex, passedUntilWordIndex: -1 };
    }
    return { wordIndex: -1, passedUntilWordIndex: -1 };
  }

  if (currentSec >= last.endSec) {
    // Son kelime bittikten 80 ms sonra tüm kelimeler "okundu" durumuna geçer
    if (currentSec <= last.endSec + 0.08) {
      return {
        wordIndex: last.wordIndex,
        passedUntilWordIndex: last.wordIndex - 1,
      };
    }
    return { wordIndex: -1, passedUntilWordIndex: last.wordIndex };
  }

  // Binary search: startSec <= currentSec olan en büyük pencereyi bul
  let lo = 0;
  let hi = windows.length - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (windows[mid].startSec <= currentSec) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  const w = windows[best];
  if (currentSec < w.endSec) {
    return { wordIndex: w.wordIndex, passedUntilWordIndex: w.wordIndex - 1 };
  }

  // w.endSec <= currentSec < next.startSec: iki kelime arasındaki boşluk
  const next = windows[best + 1];
  if (next) {
    const gap = next.startSec - w.endSec;
    if (gap <= REAL_PAUSE_GAP_SEC) {
      // Kısa ünsüz/eklem kapanışında göz kırpmasını önle: önceki kelimeyi pürüzsüz tut
      return { wordIndex: w.wordIndex, passedUntilWordIndex: w.wordIndex - 1 };
    }
    // Gerçek nefes / virgül / dramatik sessizlik: aktif vurguyu söndür, geçilenleri koru
    return { wordIndex: -1, passedUntilWordIndex: w.wordIndex };
  }

  return { wordIndex: -1, passedUntilWordIndex: w.wordIndex };
}

export function findActiveWordIndex(
  segment: Pick<RealMediaSegment, "en" | "startSec" | "endSec" | "wordTimings">,
  currentSec: number
): number {
  if (
    !Number.isFinite(currentSec) ||
    currentSec < segment.startSec - 0.1 ||
    currentSec > segment.endSec + 0.15
  ) {
    return -1;
  }
  return findActiveWordState(segment, currentSec).wordIndex;
}

/**
 * Verilen zamana karşılık gelen aktif cümleyi, aktif kelimeyi ve geçilen kelime sınırını
 * tek adımda O(log N) hassasiyetle çözer.
 */
export function findActiveSegmentAndWord(
  segments: readonly RealMediaSegment[],
  currentSec: number,
  isTrackingActive: boolean
): ActiveSyncCursor {
  if (segments.length === 0 || !Number.isFinite(currentSec)) {
    return { segmentIndex: 0, wordIndex: -1, passedUntilWordIndex: -1 };
  }
  const foundIdx = findActiveSegmentIndex(segments, currentSec);
  const segmentIndex = foundIdx >= 0 ? foundIdx : 0;
  if (!isTrackingActive) {
    return { segmentIndex, wordIndex: -1, passedUntilWordIndex: -1 };
  }
  const seg = segments[segmentIndex];
  if (!seg) {
    return { segmentIndex: 0, wordIndex: -1, passedUntilWordIndex: -1 };
  }
  const { wordIndex, passedUntilWordIndex } = findActiveWordState(
    seg,
    currentSec
  );
  return { segmentIndex, wordIndex, passedUntilWordIndex };
}

/**
 * `tokenizeSegmentWords` (Kelimeye Atla) ile `analyzeSentenceChunks` (Sözlük Bak / InteractiveSentence)
 * arasındaki sayısal ve tireli kelime farklarını (örn. "1965", "17-year-old") karakter aralığı
 * örtüşmesiyle birebir eşler; Sözlük Bak modunda asla 1-2 kelimelik kayma yaşanmaz.
 */
export function mapSegmentWordIndexToLookupIndex(
  en: string,
  segmentWordIndex: number
): number | null {
  if (segmentWordIndex < 0) return null;
  let mapping = lookupIndexMapCache.get(en);
  if (!mapping) {
    const rmTokens = tokenizeSegmentWords(en);
    const icTokens = analyzeSentenceChunks(en, null).tokens;

    const rmSpans: Array<{ wordIndex: number; start: number; end: number }> = [];
    let rmPos = 0;
    for (const t of rmTokens) {
      const start = rmPos;
      const end = start + t.raw.length;
      rmPos = end;
      if (t.isWord) {
        rmSpans.push({ wordIndex: t.wordIndex, start, end });
      }
    }

    const icSpans: Array<{ wordIndex: number; start: number; end: number }> = [];
    let icPos = 0;
    for (const t of icTokens) {
      const start = icPos;
      const end = start + t.text.length;
      icPos = end;
      if (t.isWord) {
        icSpans.push({ wordIndex: t.wordIndex, start, end });
      }
    }

    mapping = rmSpans.map((rm) => {
      let bestIdx: number | null = null;
      let bestOverlap = 0;
      for (const ic of icSpans) {
        const overlap =
          Math.min(rm.end, ic.end) - Math.max(rm.start, ic.start);
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          bestIdx = ic.wordIndex;
        }
      }
      return bestIdx;
    });

    if (lookupIndexMapCache.size > 400) {
      lookupIndexMapCache.clear();
    }
    lookupIndexMapCache.set(en, mapping);
  }

  return mapping[segmentWordIndex] ?? null;
}

/**
 * Bir kelimeye tıklandığında YouTube oynatıcısının ilk ünsüzü kesmemesi için
 * akustik zamanlamalı kelimelerde 30 ms, tahminî kelimelerde 120 ms erken konumlanır.
 */
export function getWordSeekTime(
  segment: Pick<RealMediaSegment, "en" | "startSec" | "endSec" | "wordTimings">,
  wordIndex: number
): number {
  const windows = computeWordTimings(segment);
  const hit = windows.find((w) => w.wordIndex === wordIndex);
  if (!hit) return segment.startSec;
  const preRoll = segment.wordTimings ? 0.03 : 0.12;
  return Number(Math.max(segment.startSec, hit.startSec - preRoll).toFixed(3));
}

const clipSearchBlobCache = new WeakMap<RealMediaClip, string>();

export function normalizeRealMediaSearchText(input: string): string {
  return input
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .replace(/ı/g, "i")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s'-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getClipSearchBlob(clip: RealMediaClip): string {
  const cached = clipSearchBlobCache.get(clip);
  if (cached !== undefined) return cached;
  const parts = [
    clip.titleTr,
    clip.titleEn,
    clip.sourceName,
    clip.year ?? "",
    clip.accentLabel,
    clip.summaryTr,
    clip.level,
    ...clip.keyExpressions.flatMap((e) => [e.en, e.tr]),
    ...clip.segments.flatMap((s) => [s.speaker ?? "", s.en]),
  ];
  const blob = normalizeRealMediaSearchText(parts.join(" "));
  clipSearchBlobCache.set(clip, blob);
  return blob;
}

export function filterRealMediaClips(
  clips: readonly RealMediaClip[],
  filter: RealMediaFilter
): RealMediaClip[] {
  if (filter === "ALL") return [...clips];
  return clips.filter((clip) => clip.category === filter);
}

export function filterRealMediaCatalog(
  clips: readonly RealMediaClip[],
  state: RealMediaCatalogFilterState,
  progress?: RealMediaProgressSnapshot
): RealMediaClip[] {
  const category = state.category ?? "ALL";
  const level = state.level ?? "ALL";
  const status = state.status ?? "ALL";
  const normalizedQuery = normalizeRealMediaSearchText(state.query ?? "");
  const queryTerms = normalizedQuery ? normalizedQuery.split(" ") : [];

  return clips.filter((clip) => {
    if (category !== "ALL" && clip.category !== category) return false;
    if (level !== "ALL" && clip.level !== level) return false;

    if (status !== "ALL" && progress) {
      const rec = progress.records[clip.id];
      const listened = Boolean(rec && (rec.playCount > 0 || rec.completed));
      const bookmarked = Boolean(rec && rec.bookmarkedSegmentIds.length > 0);
      if (status === "listened" && !listened) return false;
      if (status === "bookmarked" && !bookmarked) return false;
      if (status === "unlistened" && listened) return false;
    }

    if (queryTerms.length > 0) {
      const blob = getClipSearchBlob(clip);
      for (const term of queryTerms) {
        if (!blob.includes(term)) return false;
      }
    }

    return true;
  });
}

export function countRealMediaByCategory(
  clips: readonly RealMediaClip[]
): Record<RealMediaCategory, number> {
  const counts: Record<RealMediaCategory, number> = {
    news: 0,
    movie: 0,
    series: 0,
    animation: 0,
    talk: 0,
  };
  for (const clip of clips) {
    counts[clip.category] += 1;
  }
  return counts;
}

export function countRealMediaByLevel(
  clips: readonly RealMediaClip[]
): Record<RealMediaLevel, number> {
  const counts: Record<RealMediaLevel, number> = {
    A1: 0,
    A2: 0,
    B1: 0,
    B2: 0,
    C1: 0,
    C2: 0,
  };
  for (const clip of clips) {
    counts[clip.level] += 1;
  }
  return counts;
}

export function createEmptyRealMediaProgress(): RealMediaProgressSnapshot {
  return {
    version: 1,
    records: {},
    lastClipId: null,
    playbackRate: 1,
  };
}

function sanitizeRate(value: unknown): RealMediaPlaybackRate {
  if (value === 0.75 || value === 1 || value === 1.25) return value;
  return 1;
}

export function loadRealMediaProgress(): RealMediaProgressSnapshot {
  if (typeof window === "undefined") return createEmptyRealMediaProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyRealMediaProgress();
    const parsed = JSON.parse(raw) as Partial<RealMediaProgressSnapshot>;
    if (!parsed || typeof parsed !== "object") {
      return createEmptyRealMediaProgress();
    }
    const records: RealMediaProgressSnapshot["records"] = {};
    if (parsed.records && typeof parsed.records === "object") {
      for (const [id, rec] of Object.entries(parsed.records)) {
        if (!rec || typeof rec !== "object") continue;
        records[id] = {
          completed: Boolean(rec.completed),
          playCount:
            typeof rec.playCount === "number" && rec.playCount >= 0
              ? Math.floor(rec.playCount)
              : 0,
          lastPositionSec:
            typeof rec.lastPositionSec === "number" &&
            Number.isFinite(rec.lastPositionSec) &&
            rec.lastPositionSec >= 0
              ? rec.lastPositionSec
              : 0,
          bookmarkedSegmentIds: Array.isArray(rec.bookmarkedSegmentIds)
            ? rec.bookmarkedSegmentIds.filter(
                (segId): segId is string => typeof segId === "string"
              )
            : [],
          updatedAt:
            typeof rec.updatedAt === "number" && Number.isFinite(rec.updatedAt)
              ? rec.updatedAt
              : 0,
        };
      }
    }
    return {
      version: 1,
      records,
      lastClipId:
        typeof parsed.lastClipId === "string" ? parsed.lastClipId : null,
      playbackRate: sanitizeRate(parsed.playbackRate),
    };
  } catch {
    return createEmptyRealMediaProgress();
  }
}

export function saveRealMediaProgress(
  snapshot: RealMediaProgressSnapshot
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Depolama kotası veya gizli mod kısıtını sessizce geç
  }
  emitChange();
}

export function recordRealMediaPlayback(
  clipId: string,
  positionSec: number,
  options?: { completed?: boolean; incrementPlay?: boolean }
): RealMediaProgressSnapshot {
  const prev = loadRealMediaProgress();
  const existing = prev.records[clipId];
  const next: RealMediaProgressSnapshot = {
    ...prev,
    lastClipId: clipId,
    records: {
      ...prev.records,
      [clipId]: {
        completed: Boolean(existing?.completed || options?.completed),
        playCount:
          (existing?.playCount ?? 0) + (options?.incrementPlay ? 1 : 0),
        lastPositionSec: Number(Math.max(0, positionSec).toFixed(2)),
        bookmarkedSegmentIds: existing?.bookmarkedSegmentIds ?? [],
        updatedAt: Date.now(),
      },
    },
  };
  saveRealMediaProgress(next);
  return next;
}

export function toggleRealMediaBookmark(
  clipId: string,
  segmentId: string
): RealMediaProgressSnapshot {
  const prev = loadRealMediaProgress();
  const existing = prev.records[clipId];
  const currentSet = new Set(existing?.bookmarkedSegmentIds ?? []);
  if (currentSet.has(segmentId)) {
    currentSet.delete(segmentId);
  } else {
    currentSet.add(segmentId);
  }
  const next: RealMediaProgressSnapshot = {
    ...prev,
    lastClipId: clipId,
    records: {
      ...prev.records,
      [clipId]: {
        completed: existing?.completed ?? false,
        playCount: existing?.playCount ?? 0,
        lastPositionSec: existing?.lastPositionSec ?? 0,
        bookmarkedSegmentIds: Array.from(currentSet),
        updatedAt: Date.now(),
      },
    },
  };
  saveRealMediaProgress(next);
  return next;
}

export function setRealMediaPlaybackRate(
  rate: RealMediaPlaybackRate
): RealMediaProgressSnapshot {
  const prev = loadRealMediaProgress();
  const next: RealMediaProgressSnapshot = {
    ...prev,
    playbackRate: sanitizeRate(rate),
  };
  saveRealMediaProgress(next);
  return next;
}

export function resetRealMediaProgress(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // yoksay
    }
  }
  emitChange();
}

export function computeRealMediaStats(
  progress: RealMediaProgressSnapshot,
  clipsOrIds: readonly (Pick<RealMediaClip, "id"> | string)[]
): RealMediaStats {
  let listenedCount = 0;
  let completedCount = 0;
  let totalBookmarks = 0;

  for (const entry of clipsOrIds) {
    const clipId = typeof entry === "string" ? entry : entry.id;
    const rec = progress.records[clipId];
    if (!rec) continue;
    if (rec.playCount > 0 || rec.completed) listenedCount += 1;
    if (rec.completed) completedCount += 1;
    totalBookmarks += rec.bookmarkedSegmentIds.length;
  }

  return {
    totalClips: clipsOrIds.length,
    listenedCount,
    completedCount,
    totalBookmarks,
  };
}

/**
 * Sahneleri katalog keşfi için dengeli ve çeşitli bir sırada dizer:
 * - Her kategori içinde ikonik film/dizi/animasyon sahneleri (rm-mov-*, rm-ser-*, rm-ani-*)
 *   en başta görünür, ardından klasik/eğitsel sahneler gelir.
 * - "Tümü" görünümünde Film, Dizi ve Animasyon sahneleri dönüşümlü olarak sergilenir;
 *   aralarına Haber ve Konuşma sahneleri serpiştirilir. Hiçbir sahne elenmez.
 */
export function buildDiscoveryCatalogOrder(
  clips: readonly RealMediaClip[]
): RealMediaClip[] {
  const isFeaturedPrefix = (id: string): boolean =>
    id.startsWith("rm-mov-") ||
    id.startsWith("rm-ser-") ||
    id.startsWith("rm-ani-") ||
    id.startsWith("rm-nws-") ||
    id.startsWith("rm-tlk-");

  const prioritizeCategory = (cat: RealMediaCategory): RealMediaClip[] => {
    const inCat = clips.filter((c) => c.category === cat);
    const featured = inCat.filter((c) => isFeaturedPrefix(c.id));
    const core = inCat.filter((c) => !isFeaturedPrefix(c.id));
    return [...featured, ...core];
  };

  const queues: Record<RealMediaCategory, RealMediaClip[]> = {
    movie: prioritizeCategory("movie"),
    series: prioritizeCategory("series"),
    animation: prioritizeCategory("animation"),
    news: prioritizeCategory("news"),
    talk: prioritizeCategory("talk"),
  };

  const pattern: readonly RealMediaCategory[] = [
    "movie",
    "series",
    "animation",
    "movie",
    "series",
    "animation",
    "news",
    "movie",
    "series",
    "animation",
    "talk",
  ];

  const ordered: RealMediaClip[] = [];
  const seen = new Set<string>();
  let progressMade = true;

  while (progressMade) {
    progressMade = false;
    for (const cat of pattern) {
      const next = queues[cat].shift();
      if (next && !seen.has(next.id)) {
        seen.add(next.id);
        ordered.push(next);
        progressMade = true;
      }
    }
  }

  for (const clip of clips) {
    if (!seen.has(clip.id)) {
      seen.add(clip.id);
      ordered.push(clip);
    }
  }

  return ordered;
}

/**
 * YouTube videosu için 16:9 siyah şeritsiz (320×180) kapak görseli URL'si döndürür.
 */
export function getYoutubeThumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`;
}

/**
 * Büyük video sahnesi için daha yüksek çözünürlüklü kapak görseli URL'si döndürür
 * (16:9 çerçevede object-cover ile üst/alt siyah şeritler otomatik temizlenir).
 */
export function getYoutubePosterUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`;
}

export type RealMediaVideoOverlayMode =
  | "poster-play"
  | "buffering"
  | "playing"
  | "paused"
  | "ended";

/**
 * YouTube yerleşik arayüzünü tamamen gizleyen sinema katmanının hangi durumda
 * görüneceğini saf ve deterministik olarak hesaplar:
 * - İlk oynatma öncesi: temiz kapak görseli + tek Oynat tuşu
 * - Oynarken: tamamen şeffaf, engelsiz video (tek tıkla duraklatır)
 * - Duraklatıldığında: YouTube "Benzer Videolar" duvarını örten temiz karartma + Oynat
 * - Bittiğinde: temiz "Tekrar İzle" (Replay) katmanı
 */
export function resolveVideoOverlayMode(params: {
  audioSource: "youtube" | "tts";
  status: RealMediaPlayerStatus;
  hasStartedPlayback: boolean;
  ttsSpeaking: boolean;
  ttsEnded: boolean;
}): RealMediaVideoOverlayMode {
  if (params.audioSource === "tts") {
    if (params.ttsSpeaking) return "playing";
    if (params.ttsEnded) return "ended";
    return params.hasStartedPlayback ? "paused" : "poster-play";
  }

  if (params.status === "ended") return "ended";
  if (params.status === "playing") return "playing";
  if (params.status === "paused") return "paused";
  if (params.status === "buffering") return "buffering";
  if (params.status === "loading" && params.hasStartedPlayback) {
    return "buffering";
  }
  return "poster-play";
}

/**
 * Kart başlığındaki tekrarlanan kaynak adını (ör. "Ayna Boyutu Yüzleşmesi · Spider-Man: No Way Home")
 * alt satırda zaten `sourceName` gösterildiği için sadeleştirir.
 */
export function formatRealMediaCardTitle(
  clip: Pick<RealMediaClip, "titleTr" | "sourceName">
): string {
  const parts = clip.titleTr.split(" · ");
  if (parts.length < 2) return clip.titleTr;

  const head = parts.slice(0, -1).join(" · ").trim();
  const tail = parts[parts.length - 1].trim();
  if (!head || !tail) return clip.titleTr;

  const normTail = normalizeRealMediaSearchText(tail);
  const normSource = normalizeRealMediaSearchText(clip.sourceName);
  if (
    normTail &&
    normSource &&
    (normSource.includes(normTail) ||
      normTail.includes(normSource) ||
      (normTail.includes("ted-ed") && normSource.includes("ted-ed")) ||
      (normTail.includes("pbs") && normSource.includes("pbs")))
  ) {
    return head;
  }

  return clip.titleTr;
}

/**
 * Tam ekran ve farklı video yüksekliklerinde YouTube üst/alt yerleşik
 * çubuklarını kırpma olmadan maskelemek için dikey overscan pikselini hesaplar.
 */
export function computeFullscreenOverscanPx(videoHeightPx: number): number {
  if (!Number.isFinite(videoHeightPx) || videoHeightPx <= 0) return 64;
  return Math.round(Math.max(64, Math.min(130, videoHeightPx * 0.14)));
}

/**
 * Yatay tutulan telefon gibi dar-yüksek ekranları (ör. 667×375, 844×390)
 * deterministik biçimde algılar; böylece 3 satırlı dikey yığın yerine
 * 2 sütunlu yan yana yerleşim uygulanır.
 */
export function isShortLandscapeViewport(
  widthPx: number,
  heightPx: number
): boolean {
  if (!Number.isFinite(widthPx) || !Number.isFinite(heightPx)) return false;
  return widthPx > heightPx && heightPx <= 520 && widthPx < 1024;
}

/**
 * Ekranın dikey (portre) yönde olup olmadığını deterministik olarak belirler
 * (ör. 390×844 telefon veya 768×1024 dikey tablet).
 */
export function isPortraitViewport(widthPx: number, heightPx: number): boolean {
  if (!Number.isFinite(widthPx) || !Number.isFinite(heightPx)) return false;
  return heightPx > widthPx;
}

/**
 * Dikey modda videonun sağ alt köşesindeki sade tam ekran düğmesinin
 * görünüp görünmeyeceğini belirler (yatay normal görünümde kontrol konsolu
 * düğmesi yeterlidir; video bitiş ekranında veya tam ekranda gizlenir).
 */
export function shouldShowPortraitVideoFullscreenButton(params: {
  isFullscreen: boolean;
  isPortrait: boolean;
  overlayMode: RealMediaVideoOverlayMode;
}): boolean {
  if (params.isFullscreen || !params.isPortrait) return false;
  return params.overlayMode !== "ended";
}

/**
 * Tam ekran sinema modunda üst/alt minimal HUD kontrollerinin görünürlüğünü
 * saf ve deterministik olarak belirler:
 * - Tam ekran içi bir çekmece/kart (⋯, Tüm Cümleler, Sözlük) açıkken arka HUD
 *   kalabalık yapmamak için gizlenir.
 * - Oynatma sürerken yalnızca kullanıcı etkileşimi sonrası kısa süre görünür.
 * - Duraklatıldığında, beklemede veya video bittiğinde her zaman erişilebilirdir.
 */
export function resolveFullscreenHudVisible(params: {
  isFullscreen: boolean;
  overlayMode: RealMediaVideoOverlayMode;
  hudRevealed: boolean;
  anyOverlayPanelOpen?: boolean;
}): boolean {
  if (!params.isFullscreen) return false;
  if (params.anyOverlayPanelOpen) return false;
  if (params.overlayMode !== "playing") return true;
  return params.hudRevealed;
}

/**
 * Tam ekran YouTube tarzı yalnızca İngilizce altyazı katmanının görünür olup
 * olmayacağını belirler (CC kapalıysa veya bitiş ekranındaysa gizlenir).
 */
export function shouldShowFullscreenCaption(params: {
  isFullscreen: boolean;
  overlayMode: RealMediaVideoOverlayMode;
  hasText: boolean;
  captionsEnabled?: boolean;
}): boolean {
  if (!params.isFullscreen || !params.hasText) return false;
  if (params.captionsEnabled === false) return false;
  return params.overlayMode !== "ended";
}

export type FullscreenEscapeAction =
  | "close-word-lookup"
  | "close-transcript"
  | "close-options"
  | "exit-fullscreen"
  | "none";

/**
 * Tam ekranda `Esc` tuşuna basıldığında katman önceliğini çözer:
 * önce en üstteki yerel panel (Sözlük Kartı → Tüm Cümleler → ⋯ Seçenekler)
 * kapanır, hiçbiri açık değilse tam ekrandan çıkılır.
 */
export function resolveFullscreenEscapeAction(params: {
  isFullscreen: boolean;
  fsWordLookupOpen: boolean;
  fsTranscriptOpen: boolean;
  fsOptionsOpen: boolean;
}): FullscreenEscapeAction {
  if (!params.isFullscreen) return "none";
  if (params.fsWordLookupOpen) return "close-word-lookup";
  if (params.fsTranscriptOpen) return "close-transcript";
  if (params.fsOptionsOpen) return "close-options";
  return "exit-fullscreen";
}

export type FullscreenVideoFitMode = "contain" | "fill";

/**
 * YouTube tarzı "Sığdır (contain)" / "Doldur (fill)" görüntü oranı ölçeğini hesaplar.
 * Geniş ekranlı telefonlarda (ör. 19.5:9) "Doldur" seçildiğinde yan siyah şeritleri
 * kaldırmak için güvenli [1, 1.38] aralığında ölçek döndürür.
 */
export function computeFullscreenVideoScale(
  viewportW: number,
  viewportH: number,
  fitMode: FullscreenVideoFitMode
): number {
  if (
    fitMode !== "fill" ||
    !Number.isFinite(viewportW) ||
    !Number.isFinite(viewportH) ||
    viewportW <= 0 ||
    viewportH <= 0
  ) {
    return 1;
  }
  const screenRatio = viewportW / viewportH;
  const videoRatio = 16 / 9;
  // Yalnızca yatay (veya geniş) tam ekranlarda anlamlı büyütme uygula
  if (screenRatio <= 1) return 1;
  const rawScale =
    screenRatio > videoRatio
      ? screenRatio / videoRatio
      : videoRatio / screenRatio;
  return Number(Math.min(1.38, Math.max(1, rawScale)).toFixed(3));
}

export type SubtitleWordVisualState = "active" | "passed" | "upcoming";

/**
 * Altyazı içindeki her bir kelimenin milisaniyelik vurgu durumunu döndürür.
 */
export function resolveSubtitleWordVisualState(
  wordIndex: number,
  activeWordIndex: number,
  passedUntilWordIndex: number
): SubtitleWordVisualState {
  if (activeWordIndex === wordIndex) return "active";
  if (passedUntilWordIndex >= wordIndex) return "passed";
  return "upcoming";
}


