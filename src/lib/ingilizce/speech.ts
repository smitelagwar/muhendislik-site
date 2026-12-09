import {
  isLocalNeuralSupported,
  listStoredLocalNeuralEnglishVoices,
  listStoredLocalNeuralTurkishVoices,
  synthesizeWithLocalNeural,
  type LocalNeuralDownloadProgress,
} from "./local-neural-tts";
import {
  DEFAULT_LOCAL_NEURAL_TR_VOICE,
  DEFAULT_TTS_ENGINE,
  DEFAULT_TTS_VOICE,
  getVoiceSampleUrl,
  resolveLocalNeuralTurkishVoiceId,
  resolveLocalNeuralVoiceId,
  resolveVoiceForEngine,
  type TtsAccent,
  type TtsDialogueTurn,
  type TtsEngineId,
  type TtsSpeechLang,
} from "./tts-catalog";

export type SpeakSpeedMode = "normal" | "slow";

export const NORMAL_SPEAK_RATE = 1;
export const SLOW_SPEAK_RATE = 0.68;

/**
 * Hoparlör düğmesine ardışık basışlarda hızı sırayla değiştirir:
 * 1. basış -> Normal (1×), 2. basış -> Yavaş ve anlaşılır (0.68×),
 * 3. basış -> Normal (1×)...
 */
export function getNextAlternatingSpeakMode(
  previousMode: SpeakSpeedMode | null
): SpeakSpeedMode {
  return previousMode === "normal" ? "slow" : "normal";
}

export function getRateForSpeakMode(mode: SpeakSpeedMode): number {
  return mode === "slow" ? SLOW_SPEAK_RATE : NORMAL_SPEAK_RATE;
}

export interface SpeakOptions {
  accent: TtsSpeechLang;
  rate: number;
  engine?: TtsEngineId;
  voice?: string;
  dialogue?: readonly TtsDialogueTurn[];
  /**
   * true iken seçili motor başarısız olursa yedek motora geçmek yerine
   * hatayı doğrudan bildirir.
   */
  strict?: boolean;
  onLoading?: () => void;
  onDownloadProgress?: (progress: LocalNeuralDownloadProgress) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onFallback?: (info: {
    from: TtsEngineId;
    to: TtsEngineId;
    reason: string;
  }) => void;
  onError?: (message: string) => void;
}

export interface VoiceSampleOptions {
  rate?: number;
  onLoading?: () => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface BrowserVoiceInfo {
  name: string;
  lang: string;
  localService: boolean;
  isNatural: boolean;
}

export interface CachedAudioStats {
  count: number;
  bytes: number;
}

interface SpeechPreferences {
  engine: TtsEngineId;
  voice: string;
  turkishVoice: string;
}

const CLIENT_CACHE_NAME = "ingilizce-tts-audio-v2";
const LEGACY_CACHE_NAME = "ingilizce-hd-tts-v1";
const MAX_OBJECT_URL_CACHE = 160;
const MAX_PERSISTENT_CACHE_ENTRIES = 600;

let activePrefs: SpeechPreferences = {
  engine: DEFAULT_TTS_ENGINE,
  voice: DEFAULT_TTS_VOICE,
  turkishVoice: DEFAULT_LOCAL_NEURAL_TR_VOICE,
};

let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let activeUtterance: SpeechSynthesisUtterance | null = null;
const voiceSubscribers = new Set<() => void>();

let activeAudioEl: HTMLAudioElement | null = null;
let sharedAudioContext: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeAbortController: AbortController | null = null;
let activeSessionId = 0;
let legacyCacheCleaned = false;

const memoryAudioCache = new Map<string, Blob>();
const sampleMemoryCache = new Map<string, Blob>();
const prefetchInFlight = new Set<string>();

/**
 * Bayt imzasından geçerli ses biçimini tespit eder; HTML hata sayfalarını veya
 * bozuk/başlıksız verileri reddederek "Failed to load because no supported source
 * was found" oynatma hatasını kökten önler.
 */
export function detectValidatedAudioMime(
  bytes: Uint8Array
): "audio/wav" | "audio/mpeg" | "audio/ogg" | "audio/webm" | null {
  if (!bytes || bytes.length < 64) return null;

  // RIFF....WAVE
  if (
    bytes.length > 44 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x41 &&
    bytes[10] === 0x56 &&
    bytes[11] === 0x45
  ) {
    return "audio/wav";
  }

  // OggS
  if (
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return "audio/ogg";
  }

  // WebM / EBML
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return "audio/webm";
  }

  // MP3: ID3 etiketi
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return "audio/mpeg";
  }

  // MP3: Ham MPEG çerçeve sync word (0xFF 0xE0..0xFF)
  const scanLimit = Math.min(bytes.length - 1, 32);
  for (let i = 0; i < scanLimit; i += 1) {
    if (bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0) {
      return "audio/mpeg";
    }
  }

  return null;
}

async function normalizeValidatedAudioBlob(blob: Blob): Promise<Blob | null> {
  if (!blob || blob.size < 64) return null;
  try {
    const headerSlice = await blob.slice(0, 64).arrayBuffer();
    const detectedMime = detectValidatedAudioMime(new Uint8Array(headerSlice));
    if (!detectedMime) return null;
    if (blob.type === detectedMime) {
      return blob;
    }
    return new Blob([blob], { type: detectedMime });
  } catch {
    return null;
  }
}

export function configureSpeechPreferences(
  prefs: Partial<SpeechPreferences>
): void {
  const nextEngine = prefs.engine ?? activePrefs.engine;
  const nextVoice = resolveVoiceForEngine(
    nextEngine,
    prefs.voice ?? activePrefs.voice
  );
  const nextTurkishVoice = resolveLocalNeuralTurkishVoiceId(
    prefs.turkishVoice ?? activePrefs.turkishVoice
  );
  activePrefs = {
    engine: nextEngine,
    voice: nextVoice,
    turkishVoice: nextTurkishVoice,
  };
}

export function getSpeechPreferences(): SpeechPreferences {
  return { ...activePrefs };
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function isAudioPlaybackSupported(): boolean {
  return typeof window !== "undefined" && typeof Audio !== "undefined";
}

export function normalizeSpeechLang(lang: string): string {
  return lang.replace(/_/g, "-").toLowerCase();
}

function readVoicesSafe(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
    return cachedVoices;
  } catch {
    return [];
  }
}

function ensureVoicesListener(): void {
  if (voicesListenerAttached || !isSpeechSupported()) return;
  voicesListenerAttached = true;
  readVoicesSafe();
  try {
    const synth = window.speechSynthesis;
    const handleVoicesChanged = () => {
      readVoicesSafe();
      for (const listener of voiceSubscribers) {
        try {
          listener();
        } catch {
          // Abone hatası diğerlerini etkilemesin.
        }
      }
    };
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", handleVoicesChanged);
    } else {
      synth.onvoiceschanged = handleVoicesChanged;
    }
  } catch {
    // Bazı gömülü WebView ortamlarında voiceschanged desteklenmeyebilir.
  }
}

export function subscribeSpeechVoices(listener: () => void): () => void {
  ensureVoicesListener();
  voiceSubscribers.add(listener);
  return () => {
    voiceSubscribers.delete(listener);
  };
}

function scoreVoice(
  voice: SpeechSynthesisVoice,
  targetAccent: TtsSpeechLang
): number {
  const targetLang = normalizeSpeechLang(targetAccent);
  const voiceLang = normalizeSpeechLang(voice.lang || "");
  const nameLower = (voice.name || "").toLowerCase();

  let score = 0;

  if (targetLang.startsWith("tr")) {
    if (voiceLang === "tr-tr") {
      score += 120;
    } else if (voiceLang.startsWith("tr-") || voiceLang === "tr") {
      score += 105;
    } else {
      return -1000;
    }

    if (
      nameLower.includes("natural") ||
      nameLower.includes("neural") ||
      nameLower.includes("online") ||
      nameLower.includes("premium") ||
      nameLower.includes("enhanced")
    ) {
      score += 38;
    }
    if (
      nameLower.includes("google") ||
      nameLower.includes("yelda") ||
      nameLower.includes("cem") ||
      nameLower.includes("emel") ||
      nameLower.includes("ahmet") ||
      nameLower.includes("siri")
    ) {
      score += 24;
    }
    if (nameLower.includes("compact") || nameLower.includes("espeak")) {
      score -= 40;
    }
    if (voice.localService) {
      score += 6;
    }
    if (voice.default) {
      score += 4;
    }
    return score;
  }

  if (voiceLang === targetLang) {
    score += 120;
  } else if (voiceLang.startsWith(targetLang)) {
    score += 105;
  } else if (voiceLang.startsWith("en-")) {
    score += 45;
  } else if (voiceLang === "en") {
    score += 35;
  } else {
    return -1000;
  }

  if (
    nameLower.includes("natural") ||
    nameLower.includes("neural") ||
    nameLower.includes("online") ||
    nameLower.includes("premium") ||
    nameLower.includes("enhanced")
  ) {
    score += 38;
  }
  if (
    nameLower.includes("google") ||
    nameLower.includes("siri") ||
    nameLower.includes("samantha") ||
    nameLower.includes("daniel") ||
    nameLower.includes("aria") ||
    nameLower.includes("jenny") ||
    nameLower.includes("guy") ||
    nameLower.includes("serena") ||
    nameLower.includes("karen") ||
    nameLower.includes("moira") ||
    nameLower.includes("ava") ||
    nameLower.includes("allison")
  ) {
    score += 24;
  }
  if (
    nameLower.includes("compact") ||
    nameLower.includes("espeak") ||
    nameLower.includes("novelty") ||
    nameLower.includes("bad news") ||
    nameLower.includes("bells") ||
    nameLower.includes("zarvox")
  ) {
    score -= 40;
  }
  if (voice.localService) {
    score += 6;
  }
  if (voice.default) {
    score += 4;
  }

  return score;
}

export function selectBestVoice(
  voices: readonly SpeechSynthesisVoice[],
  accent: TtsSpeechLang,
  preferredName?: string
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  if (preferredName && preferredName !== "auto") {
    const exact = voices.find((v) => v.name === preferredName);
    if (exact && scoreVoice(exact, accent) > 0) return exact;
  }

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const score = scoreVoice(voice, accent);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return bestScore > 0 ? best : null;
}

export function listBrowserEnglishVoices(
  accent: TtsAccent = "en-US"
): BrowserVoiceInfo[] {
  ensureVoicesListener();
  const voices = readVoicesSafe();
  const seen = new Set<string>();

  return voices
    .filter((v) => {
      const lang = normalizeSpeechLang(v.lang || "");
      return lang === "en" || lang.startsWith("en-");
    })
    .sort((a, b) => scoreVoice(b, accent) - scoreVoice(a, accent))
    .filter((v) => {
      if (seen.has(v.name)) return false;
      seen.add(v.name);
      return true;
    })
    .map((v) => {
      const lower = v.name.toLowerCase();
      return {
        name: v.name,
        lang: v.lang,
        localService: v.localService,
        isNatural:
          lower.includes("natural") ||
          lower.includes("neural") ||
          lower.includes("google") ||
          lower.includes("enhanced") ||
          lower.includes("premium") ||
          lower.includes("siri"),
      };
    });
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    try {
      sharedAudioContext = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioContext;
}

export function unlockAudioPlayback(): void {
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // Sessiz geçilir.
    }
  }
  const ctx = getOrCreateAudioContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
}

function cleanupLegacyCacheOnce(): void {
  if (legacyCacheCleaned || typeof caches === "undefined") return;
  legacyCacheCleaned = true;
  void caches.delete(LEGACY_CACHE_NAME).catch(() => {});
}

function stopHtmlAudioElement(): void {
  if (!activeAudioEl) return;
  const el = activeAudioEl;
  activeAudioEl = null;
  el.onplaying = null;
  el.onended = null;
  el.onerror = null;
  const prevSrc = el.src;
  try {
    el.pause();
    el.removeAttribute("src");
    el.load();
  } catch {
    // Sessiz geçilir.
  }
  if (prevSrc && prevSrc.startsWith("blob:")) {
    try {
      URL.revokeObjectURL(prevSrc);
    } catch {
      // Sessiz geçilir.
    }
  }
}

function stopBufferAudioSource(): void {
  if (!activeBufferSource) return;
  const src = activeBufferSource;
  activeBufferSource = null;
  src.onended = null;
  try {
    src.stop();
    src.disconnect();
  } catch {
    // Zaten durmuş olabilir.
  }
}

export function stopSpeech(): void {
  activeSessionId += 1;
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }

  stopHtmlAudioElement();
  stopBufferAudioSource();

  activeUtterance = null;
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Sessiz geçilir.
  }
}

function buildClientCacheKey(
  voice: string,
  accent: TtsSpeechLang,
  text: string
): string {
  return `local-neural::${voice}::${accent}::${text}`;
}

function rememberMemoryBlob(key: string, blob: Blob): void {
  if (memoryAudioCache.has(key)) {
    memoryAudioCache.delete(key);
  }
  memoryAudioCache.set(key, blob);

  while (memoryAudioCache.size > MAX_OBJECT_URL_CACHE) {
    const oldestKey = memoryAudioCache.keys().next().value;
    if (oldestKey === undefined) break;
    memoryAudioCache.delete(oldestKey);
  }
}

async function toCacheRequestUrl(cacheKey: string): Promise<string> {
  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://local.tts";
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(cacheKey);
    const hashBuf = await crypto.subtle.digest("SHA-256", encoded);
    const hex = Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return `${origin}/__tts-cache-v2/${hex}`;
  }
  return `${origin}/__tts-cache-v2/${encodeURIComponent(cacheKey.slice(0, 180))}`;
}

async function readPersistentAudioBlob(cacheKey: string): Promise<Blob | null> {
  cleanupLegacyCacheOnce();
  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(CLIENT_CACHE_NAME);
    const reqUrl = await toCacheRequestUrl(cacheKey);
    const match = await cache.match(reqUrl);
    if (!match) return null;
    const rawBlob = await match.blob();
    const valid = await normalizeValidatedAudioBlob(rawBlob);
    if (!valid) {
      void cache.delete(reqUrl).catch(() => {});
      return null;
    }
    return valid;
  } catch {
    return null;
  }
}

async function deletePersistentAudioBlob(cacheKey: string): Promise<void> {
  memoryAudioCache.delete(cacheKey);
  if (typeof caches === "undefined") return;
  try {
    const cache = await caches.open(CLIENT_CACHE_NAME);
    const reqUrl = await toCacheRequestUrl(cacheKey);
    await cache.delete(reqUrl);
  } catch {
    // Sessiz geçilir.
  }
}

async function writePersistentAudioBlob(
  cacheKey: string,
  blob: Blob
): Promise<void> {
  cleanupLegacyCacheOnce();
  if (typeof caches === "undefined" || blob.size < 64) return;
  try {
    const cache = await caches.open(CLIENT_CACHE_NAME);
    const reqUrl = await toCacheRequestUrl(cacheKey);
    await cache.put(
      reqUrl,
      new Response(blob, {
        headers: {
          "Content-Type": blob.type || "audio/wav",
          "X-Audio-Size": String(blob.size),
        },
      })
    );

    const keys = await cache.keys();
    if (keys.length > MAX_PERSISTENT_CACHE_ENTRIES) {
      const overflow = keys.length - MAX_PERSISTENT_CACHE_ENTRIES;
      await Promise.allSettled(
        keys.slice(0, overflow).map((req) => cache.delete(req))
      );
    }
  } catch {
    // Depolama kotası veya gizli sekme kısıtında bellek önbelleği yeterlidir.
  }
}

export async function getCachedAudioStats(): Promise<CachedAudioStats> {
  if (typeof caches === "undefined") {
    return { count: 0, bytes: 0 };
  }
  try {
    const cache = await caches.open(CLIENT_CACHE_NAME);
    const keys = await cache.keys();
    let bytes = 0;
    for (const req of keys) {
      const res = await cache.match(req);
      if (!res) continue;
      const headerSize = Number(res.headers.get("X-Audio-Size") ?? 0);
      if (Number.isFinite(headerSize) && headerSize > 0) {
        bytes += headerSize;
      } else {
        const blob = await res.blob();
        bytes += blob.size;
      }
    }
    return { count: keys.length, bytes };
  } catch {
    return { count: 0, bytes: 0 };
  }
}

export async function clearCachedAudio(): Promise<void> {
  memoryAudioCache.clear();
  if (typeof caches === "undefined") return;
  try {
    await Promise.allSettled([
      caches.delete(CLIENT_CACHE_NAME),
      caches.delete(LEGACY_CACHE_NAME),
    ]);
  } catch {
    // Sessiz geçilir.
  }
}

async function produceLocalNeuralBlob(
  params: {
    voice: string;
    accent: TtsSpeechLang;
    text: string;
    allowAutoDownload?: boolean;
  },
  onProgress?: (progress: LocalNeuralDownloadProgress) => void
): Promise<{ blob: Blob; cacheKey: string; fromCache: boolean }> {
  const storedForLang =
    params.accent === "tr-TR"
      ? await listStoredLocalNeuralTurkishVoices()
      : await listStoredLocalNeuralEnglishVoices();

  const resolvedVoice =
    params.accent === "tr-TR"
      ? resolveLocalNeuralTurkishVoiceId(params.voice, storedForLang)
      : resolveLocalNeuralVoiceId(params.voice, params.accent, storedForLang);

  // Kullanıcı belirli bir ses seçmişse ama henüz indirmediyse ve başka bir ses indirilmişse,
  // akışı bozmamak için aynı dilde indirilmiş bir sesi kullan.
  const effectiveVoice =
    !params.allowAutoDownload &&
    storedForLang.length > 0 &&
    !storedForLang.includes(resolvedVoice)
      ? storedForLang[0]
      : resolvedVoice;

  const cacheKey = buildClientCacheKey(
    effectiveVoice,
    params.accent,
    params.text
  );

  const memHit = memoryAudioCache.get(cacheKey);
  if (memHit) {
    rememberMemoryBlob(cacheKey, memHit);
    return { blob: memHit, cacheKey, fromCache: true };
  }

  const persistentBlob = await readPersistentAudioBlob(cacheKey);
  if (persistentBlob) {
    rememberMemoryBlob(cacheKey, persistentBlob);
    return { blob: persistentBlob, cacheKey, fromCache: true };
  }

  const { blob: rawBlob } = await synthesizeWithLocalNeural(
    params.text,
    effectiveVoice,
    params.accent,
    onProgress,
    params.allowAutoDownload ?? false
  );

  const validated = await normalizeValidatedAudioBlob(rawBlob);
  if (!validated) {
    throw new Error("Yerel yapay zekâ ses verisi doğrulanamadı.");
  }

  rememberMemoryBlob(cacheKey, validated);
  void writePersistentAudioBlob(cacheKey, validated);
  return { blob: validated, cacheKey, fromCache: false };
}

/**
 * Web Audio API üzerinden ArrayBuffer oynatma (HTMLAudioElement'in blob: URL
 * veya kodek kısıtına takıldığı tarayıcı/WebView/iOS ortamlarında kusursuz yedek).
 */
async function playWithWebAudio(
  blob: Blob,
  rate: number,
  sessionId: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    throw new Error("Web Audio API kullanılamıyor.");
  }
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  const arrayBuffer = await blob.arrayBuffer();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));

  if (sessionId !== activeSessionId) {
    return;
  }

  stopBufferAudioSource();
  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.playbackRate.value = Math.max(0.5, Math.min(1.5, rate));
  source.connect(ctx.destination);
  activeBufferSource = source;

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    if (activeBufferSource === source) {
      activeBufferSource = null;
    }
    if (sessionId === activeSessionId) {
      onEnd?.();
    }
  };

  source.onended = finish;
  onStart?.();
  source.start(0);
}

/**
 * Doğrulanmış ses Blob'unu önce preservesPitch destekli HTMLAudioElement ile
 * oynatır; NotSupportedError veya medya yükleme hatasında otomatik olarak
 * Web Audio API (AudioContext.decodeAudioData) yoluna geçer.
 */
async function playValidatedBlob(
  blob: Blob,
  rate: number,
  sessionId: number,
  callbacks: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): Promise<void> {
  if (sessionId !== activeSessionId) return;

  const safeRate = Math.max(0.5, Math.min(1.5, rate));

  if (isAudioPlaybackSupported()) {
    try {
      await new Promise<void>((resolve, reject) => {
        stopHtmlAudioElement();
        const objectUrl = URL.createObjectURL(blob);
        const audio = new Audio();
        audio.preload = "auto";
        audio.setAttribute("playsinline", "true");
        activeAudioEl = audio;

        let started = false;
        let finished = false;

        const revokeAndClean = () => {
          audio.onplaying = null;
          audio.onended = null;
          audio.onerror = null;
          if (activeAudioEl === audio) {
            activeAudioEl = null;
          }
          try {
            URL.revokeObjectURL(objectUrl);
          } catch {
            // Sessiz geçilir.
          }
        };

        const finish = () => {
          if (finished) return;
          finished = true;
          revokeAndClean();
          if (sessionId === activeSessionId) {
            callbacks.onEnd?.();
          }
        };

        audio.onplaying = () => {
          if (sessionId !== activeSessionId) {
            finish();
            return;
          }
          if (!started) {
            started = true;
            callbacks.onStart?.();
            resolve();
          }
        };

        audio.onended = finish;
        audio.onerror = () => {
          if (!started) {
            revokeAndClean();
            reject(new Error("HTMLAudioElement medya kaynağını yükleyemedi."));
          } else {
            finish();
          }
        };

        audio.src = objectUrl;
        audio.defaultPlaybackRate = safeRate;
        audio.playbackRate = safeRate;

        const pitchedAudio = audio as HTMLAudioElement & {
          preservesPitch?: boolean;
          mozPreservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
        };
        if ("preservesPitch" in pitchedAudio) {
          pitchedAudio.preservesPitch = true;
        }
        if ("mozPreservesPitch" in pitchedAudio) {
          pitchedAudio.mozPreservesPitch = true;
        }
        if ("webkitPreservesPitch" in pitchedAudio) {
          pitchedAudio.webkitPreservesPitch = true;
        }

        audio.load();
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise
            .then(() => {
              if (!started && sessionId === activeSessionId) {
                started = true;
                callbacks.onStart?.();
                resolve();
              }
            })
            .catch((playErr: unknown) => {
              if (!started) {
                revokeAndClean();
                reject(playErr);
              }
            });
        }
      });
      return;
    } catch (htmlErr: unknown) {
      if (sessionId !== activeSessionId) return;
      if (htmlErr instanceof DOMException && htmlErr.name === "AbortError") {
        return;
      }
      await playWithWebAudio(
        blob,
        safeRate,
        sessionId,
        callbacks.onStart,
        callbacks.onEnd
      );
      return;
    }
  }

  await playWithWebAudio(
    blob,
    safeRate,
    sessionId,
    callbacks.onStart,
    callbacks.onEnd
  );
}

/**
 * Herhangi bir Piper sesinin gerçek önizleme kaydını (MP3, ~85 KB) 63 MB
 * modeli indirmeye gerek kalmadan anında oynatır.
 */
export function playVoiceSample(
  voiceId: string,
  opts: VoiceSampleOptions = {}
): boolean {
  const sampleUrl = getVoiceSampleUrl(voiceId);
  if (!sampleUrl || typeof window === "undefined") {
    opts.onError?.("Bu ses için önizleme kaydı bulunamadı.");
    opts.onEnd?.();
    return false;
  }

  stopSpeech();
  const sessionId = activeSessionId;
  const controller = new AbortController();
  activeAbortController = controller;

  if (!sampleMemoryCache.has(voiceId)) {
    opts.onLoading?.();
  }

  void (async () => {
    try {
      let blob = sampleMemoryCache.get(voiceId) ?? null;
      if (!blob) {
        const res = await fetch(sampleUrl, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Ses önizlemesi yüklenemedi (${res.status}).`);
        }
        const raw = await res.blob();
        const validated = await normalizeValidatedAudioBlob(raw);
        if (!validated) {
          throw new Error("Önizleme ses dosyası doğrulanamadı.");
        }
        blob = validated;
        sampleMemoryCache.set(voiceId, blob);
      }

      if (sessionId !== activeSessionId || controller.signal.aborted) {
        return;
      }

      await playValidatedBlob(blob, opts.rate ?? 1, sessionId, {
        onStart: opts.onStart,
        onEnd: opts.onEnd,
      });
    } catch (err: unknown) {
      if (sessionId !== activeSessionId || controller.signal.aborted) {
        return;
      }
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      opts.onError?.(
        err instanceof Error && err.message
          ? err.message
          : "Ses önizlemesi oynatılamadı."
      );
      opts.onEnd?.();
    }
  })();

  return true;
}

function speakWithBrowser(
  cleanText: string,
  opts: SpeakOptions,
  voiceName: string,
  sessionId: number
): boolean {
  if (!isSpeechSupported()) {
    opts.onError?.("Bu tarayıcı cihaz seslendirmesini desteklemiyor.");
    opts.onEnd?.();
    return false;
  }

  ensureVoicesListener();

  try {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const voices = readVoicesSafe();
    const bestVoice = selectBestVoice(voices, opts.accent, voiceName);

    utterance.lang = bestVoice?.lang || opts.accent;
    if (bestVoice) {
      utterance.voice = bestVoice;
    }
    utterance.rate = Math.max(0.5, Math.min(1.5, opts.rate));
    utterance.pitch = 1;
    utterance.volume = 1;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (sessionId === activeSessionId) {
        opts.onEnd?.();
      }
    };

    utterance.onstart = () => {
      if (sessionId === activeSessionId) {
        opts.onStart?.();
      }
    };
    utterance.onend = finish;
    utterance.onerror = () => finish();

    activeUtterance = utterance;
    synth.speak(utterance);
    if (synth.paused) {
      synth.resume();
    }
    return true;
  } catch {
    activeUtterance = null;
    opts.onError?.("Cihaz sesi başlatılamadı.");
    opts.onEnd?.();
    return false;
  }
}

async function tryAutomaticFallback(
  cleanText: string,
  failedEngine: TtsEngineId,
  reason: string,
  opts: SpeakOptions,
  sessionId: number,
  signal: AbortSignal
): Promise<boolean> {
  if (sessionId !== activeSessionId || signal.aborted) {
    return false;
  }

  // Yerel Nöral paket henüz indirilmemişse sessizce Cihaz Sesi'ne geç (%100 çevrimdışı).
  if (failedEngine !== "browser" && isSpeechSupported()) {
    opts.onFallback?.({ from: failedEngine, to: "browser", reason });
    return speakWithBrowser(cleanText, opts, "auto", sessionId);
  }

  return false;
}

/**
 * Bir sonraki kartın kelimesini veya Türkçe anlamını yalnızca ilgili yerel AI
 * ses paketi cihazda indiriliyse arka planda önbelleğe alır; 0 ms geçiş sağlar.
 */
export function prefetchSpeech(text: string, accent: TtsSpeechLang): void {
  const cleanText = text.replace(/\s+/g, " ").trim();
  if (!cleanText || typeof window === "undefined") return;

  const { engine, voice, turkishVoice } = activePrefs;
  if (engine !== "local-neural" || !isLocalNeuralSupported()) return;

  void (async () => {
    const stored =
      accent === "tr-TR"
        ? await listStoredLocalNeuralTurkishVoices()
        : await listStoredLocalNeuralEnglishVoices();
    if (stored.length === 0) return;

    const resolvedVoice =
      accent === "tr-TR"
        ? resolveLocalNeuralTurkishVoiceId(turkishVoice, stored)
        : resolveLocalNeuralVoiceId(voice, accent, stored);
    const effectiveVoice = stored.includes(resolvedVoice)
      ? resolvedVoice
      : stored[0];

    const key = buildClientCacheKey(effectiveVoice, accent, cleanText);
    if (memoryAudioCache.has(key) || prefetchInFlight.has(key)) return;
    prefetchInFlight.add(key);
    try {
      await produceLocalNeuralBlob({
        voice: effectiveVoice,
        accent,
        text: cleanText,
        allowAutoDownload: false,
      });
    } catch {
      // Arka plan ön-yükleme hatası sessiz geçilir.
    } finally {
      prefetchInFlight.delete(key);
    }
  })();
}

export function speakText(text: string, opts: SpeakOptions): boolean {
  const cleanText = text.replace(/\s+/g, " ").trim();
  if (!cleanText) {
    return false;
  }

  const engine = opts.engine ?? activePrefs.engine;
  const isTurkish = opts.accent === "tr-TR";
  const voice =
    engine === "local-neural" && isTurkish
      ? resolveLocalNeuralTurkishVoiceId(opts.voice ?? activePrefs.turkishVoice)
      : resolveVoiceForEngine(
          engine,
          opts.voice ?? (opts.engine ? undefined : activePrefs.voice)
        );

  stopSpeech();
  const sessionId = activeSessionId;

  if (engine === "browser") {
    return speakWithBrowser(
      cleanText,
      opts,
      isTurkish ? "auto" : voice,
      sessionId
    );
  }

  const controller = new AbortController();
  activeAbortController = controller;
  opts.onLoading?.();

  void (async () => {
    try {
      const result = await produceLocalNeuralBlob(
        {
          voice,
          accent: opts.accent,
          text: cleanText,
          allowAutoDownload: false,
        },
        opts.onDownloadProgress
      );

      if (sessionId !== activeSessionId || controller.signal.aborted) {
        return;
      }

      try {
        await playValidatedBlob(result.blob, opts.rate, sessionId, {
          onStart: opts.onStart,
          onEnd: opts.onEnd,
        });
      } catch (playErr: unknown) {
        if (sessionId !== activeSessionId || controller.signal.aborted) {
          return;
        }
        if (result.fromCache) {
          await deletePersistentAudioBlob(result.cacheKey);
          const fresh = await produceLocalNeuralBlob(
            {
              voice,
              accent: opts.accent,
              text: cleanText,
              allowAutoDownload: false,
            },
            opts.onDownloadProgress
          );
          if (sessionId !== activeSessionId || controller.signal.aborted) {
            return;
          }
          await playValidatedBlob(fresh.blob, opts.rate, sessionId, {
            onStart: opts.onStart,
            onEnd: opts.onEnd,
          });
          return;
        }
        throw playErr;
      }
    } catch (err: unknown) {
      if (sessionId !== activeSessionId || controller.signal.aborted) {
        return;
      }
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }

      const message =
        err instanceof Error && err.message
          ? err.message
          : "Ses oynatılamadı.";

      if (!opts.strict) {
        const recovered = await tryAutomaticFallback(
          cleanText,
          engine,
          message,
          opts,
          sessionId,
          controller.signal
        );
        if (recovered) {
          return;
        }
      }

      opts.onError?.(message);
      opts.onEnd?.();
    }
  })();

  return true;
}
