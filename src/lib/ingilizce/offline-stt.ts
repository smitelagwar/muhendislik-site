import type { WhisperModelKey } from "./whisper-stt.worker";

export type { WhisperModelKey };

export type SttEngineMode = "whisper" | "browser";

export interface OfflineSttModelInfo {
  id: WhisperModelKey;
  hfRepo: string;
  label: string;
  shortLabel: string;
  approxMb: number;
  descriptionTr: string;
}

export const WHISPER_CACHE_NAME = "ingilizce-whisper-stt-v1";
const STT_PREFS_STORAGE_KEY = "ingilizce_stt_prefs_v1";

export const OFFLINE_STT_MODELS: readonly OfflineSttModelInfo[] = [
  {
    id: "whisper-tiny-en",
    hfRepo: "onnx-community/whisper-tiny.en",
    label: "Whisper Tiny EN",
    shortLabel: "Hızlı YZ",
    approxMb: 41,
    descriptionTr:
      "Hafif ve hızlı · Tek seferlik indirmeden sonra %100 çevrimdışı İngilizce algılama",
  },
  {
    id: "whisper-base-en",
    hfRepo: "onnx-community/whisper-base.en",
    label: "Whisper Base EN",
    shortLabel: "Ultra Kalite YZ",
    approxMb: 77,
    descriptionTr:
      "Daha derin akustik doğruluk · İnce zaman, edat ve -ed/-s takısı ayrımları için ideal",
  },
] as const;

export interface SttPreferences {
  engine: SttEngineMode;
  modelKey: WhisperModelKey;
}

export interface SttDownloadProgress {
  modelKey: WhisperModelKey;
  status: string;
  file: string;
  loaded: number;
  total: number;
  percent: number;
}

export interface OfflineSttCacheStatus {
  modelKey: WhisperModelKey;
  downloaded: boolean;
  cachedBytes: number;
}

export interface WhisperTranscribeResult {
  text: string;
  device: "webgpu" | "wasm";
  modelKey: WhisperModelKey;
}

const DEFAULT_STT_PREFS: SttPreferences = {
  engine: "whisper",
  modelKey: "whisper-tiny-en",
};

export function loadSttPreferences(): SttPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_STT_PREFS };
  try {
    const raw = window.localStorage.getItem(STT_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STT_PREFS };
    const parsed = JSON.parse(raw) as Partial<SttPreferences>;
    const engine: SttEngineMode =
      parsed.engine === "browser" ? "browser" : "whisper";
    const modelKey: WhisperModelKey =
      parsed.modelKey === "whisper-base-en"
        ? "whisper-base-en"
        : "whisper-tiny-en";
    return { engine, modelKey };
  } catch {
    return { ...DEFAULT_STT_PREFS };
  }
}

export function saveSttPreferences(prefs: SttPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STT_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Depolama kotası doluysa sessizce devam et.
  }
}

export function getOfflineSttModelInfo(
  modelKey: WhisperModelKey
): OfflineSttModelInfo {
  return (
    OFFLINE_STT_MODELS.find((m) => m.id === modelKey) ?? OFFLINE_STT_MODELS[0]
  );
}

/**
 * Tarayıcı Cache API içinde hangi Whisper modellerinin indirilmiş ve çevrimdışına hazır
 * olduğunu kontrol eder.
 */
export async function inspectOfflineSttCache(): Promise<
  Record<WhisperModelKey, OfflineSttCacheStatus>
> {
  const result: Record<WhisperModelKey, OfflineSttCacheStatus> = {
    "whisper-tiny-en": {
      modelKey: "whisper-tiny-en",
      downloaded: false,
      cachedBytes: 0,
    },
    "whisper-base-en": {
      modelKey: "whisper-base-en",
      downloaded: false,
      cachedBytes: 0,
    },
  };

  if (typeof caches === "undefined") return result;

  try {
    const cache = await caches.open(WHISPER_CACHE_NAME);
    const keys = await cache.keys();

    for (const model of OFFLINE_STT_MODELS) {
      const matching = keys.filter((req) => req.url.includes(model.hfRepo));
      const hasEncoder = matching.some((req) =>
        req.url.includes("encoder_model")
      );
      const hasDecoder = matching.some((req) =>
        req.url.includes("decoder_model")
      );
      let bytes = 0;
      for (const req of matching) {
        try {
          const res = await cache.match(req);
          const lenHeader = res?.headers.get("content-length");
          if (lenHeader && !Number.isNaN(Number(lenHeader))) {
            bytes += Number(lenHeader);
          } else if (res) {
            const buf = await res.clone().arrayBuffer();
            bytes += buf.byteLength;
          }
        } catch {
          // ignore individual response inspection error
        }
      }
      result[model.id] = {
        modelKey: model.id,
        downloaded: hasEncoder && hasDecoder,
        cachedBytes: bytes,
      };
    }
  } catch {
    // Cache API erişilemiyorsa varsayılan boş sonuç dön.
  }

  return result;
}

export async function deleteOfflineSttModel(
  modelKey: WhisperModelKey
): Promise<void> {
  const info = getOfflineSttModelInfo(modelKey);
  if (workerInstance && activeLoadedModelKey === modelKey) {
    await sendWorkerRequest({ type: "dispose" }).catch(() => {});
    activeLoadedModelKey = null;
  }
  if (typeof caches === "undefined") return;
  try {
    const cache = await caches.open(WHISPER_CACHE_NAME);
    const keys = await cache.keys();
    await Promise.all(
      keys
        .filter((req) => req.url.includes(info.hfRepo))
        .map((req) => cache.delete(req))
    );
  } catch {
    // ignore
  }
}

// ================= Saf Ses DSP Yardımcıları (Birim Testli) =================

/**
 * Verilen PCM sinyalinin kök ortalama kare (RMS) ses şiddetini 0..1 arası hesaplar.
 */
export function computeRmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  return Math.sqrt(sumSq / samples.length);
}

/**
 * Kaydın başında ve sonundaki sessizliği kırpar, ardından Whisper için en temiz
 * dinamik aralığa (tepe ~0.92) normalize eder.
 */
export function trimAndNormalizePcm(
  samples: Float32Array,
  sampleRate = 16000
): { pcm: Float32Array; peak: number; rms: number; voicedSeconds: number } {
  if (samples.length === 0) {
    return { pcm: samples, peak: 0, rms: 0, voicedSeconds: 0 };
  }

  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }

  if (peak < 0.004) {
    return {
      pcm: samples,
      peak,
      rms: computeRmsLevel(samples),
      voicedSeconds: 0,
    };
  }

  // Konuşma sınırlarını belirle (tepenin %4'ü veya en az 0.008)
  const threshold = Math.max(0.008, peak * 0.045);
  const padSamples = Math.floor(sampleRate * 0.18); // 180 ms nefes yastığı

  let start = 0;
  while (start < samples.length && Math.abs(samples[start]) < threshold) {
    start++;
  }
  let end = samples.length - 1;
  while (end > start && Math.abs(samples[end]) < threshold) {
    end--;
  }

  const trimmedStart = Math.max(0, start - padSamples);
  const trimmedEnd = Math.min(samples.length, end + padSamples + 1);
  const length = Math.max(1, trimmedEnd - trimmedStart);
  const out = new Float32Array(length);

  // Yumuşak kazanç normalizasyonu (sessiz mikrofonda bile Whisper'a net sinyal gider)
  const targetPeak = 0.9;
  const gain = peak > 0 ? Math.min(8, targetPeak / peak) : 1;

  for (let i = 0; i < length; i++) {
    const v = samples[trimmedStart + i] * gain;
    out[i] = v > 1 ? 1 : v < -1 ? -1 : v;
  }

  const voicedSeconds = Math.max(0, (end - start) / sampleRate);
  return {
    pcm: out,
    peak,
    rms: computeRmsLevel(out),
    voicedSeconds,
  };
}

/**
 * Herhangi bir örnekleme hızındaki mono PCM dizisini doğrusal interpolasyonla 16 kHz'e çevirir.
 * Tarayıcıda OfflineAudioContext yoksa veya birim testlerinde doğrudan çalışır.
 */
export function resampleLinearMono(
  input: Float32Array,
  fromRate: number,
  toRate = 16000
): Float32Array {
  if (fromRate === toRate || input.length === 0) {
    return new Float32Array(input);
  }
  const ratio = fromRate / toRate;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(input.length - 1, low + 1);
    const frac = srcIdx - low;
    out[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return out;
}

/**
 * Kaydedilen ses Blob'unu Whisper'ın beklediği 16 kHz mono Float32Array'e çözer.
 */
export async function decodeBlobTo16kMono(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Tarayıcınız ses çözümlemeyi desteklemiyor.");
  }

  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channels = decoded.numberOfChannels;
    const length = decoded.length;
    const mono = new Float32Array(length);

    for (let ch = 0; ch < channels; ch++) {
      const data = decoded.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        mono[i] += data[i] / channels;
      }
    }

    if (
      typeof OfflineAudioContext !== "undefined" &&
      decoded.sampleRate !== 16000
    ) {
      try {
        const targetLength = Math.max(
          1,
          Math.ceil((decoded.duration || length / decoded.sampleRate) * 16000)
        );
        const offline = new OfflineAudioContext(1, targetLength, 16000);
        const monoBuffer = offline.createBuffer(1, length, decoded.sampleRate);
        monoBuffer.copyToChannel(mono, 0);
        const source = offline.createBufferSource();
        source.buffer = monoBuffer;
        source.connect(offline.destination);
        source.start(0);
        const rendered = await offline.startRendering();
        return new Float32Array(rendered.getChannelData(0));
      } catch {
        return resampleLinearMono(mono, decoded.sampleRate, 16000);
      }
    }

    return resampleLinearMono(mono, decoded.sampleRate, 16000);
  } finally {
    await ctx.close().catch(() => {});
  }
}

// ================= Dedicated Whisper Worker Yöneticisi =================

interface PendingRequest {
  resolve: (data: Record<string, unknown>) => void;
  reject: (err: Error) => void;
  onProgress?: (progress: SttDownloadProgress) => void;
  onTranscribing?: () => void;
}

let workerInstance: Worker | null = null;
let activeLoadedModelKey: WhisperModelKey | null = null;
let nextRequestId = 1;
const pendingRequests = new Map<number, PendingRequest>();

function getOrCreateWorker(): Worker {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    throw new Error("Bu ortamda arka plan ses tanıma işçisi desteklenmiyor.");
  }
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL("./whisper-stt.worker.ts", import.meta.url),
      { type: "module" }
    );
    workerInstance.addEventListener("message", (event: MessageEvent) => {
      const data = event.data as Record<string, unknown>;
      const reqId = Number(data.requestId);
      const pending = pendingRequests.get(reqId);
      if (!pending) return;

      if (data.type === "progress") {
        pending.onProgress?.({
          modelKey: data.modelKey as WhisperModelKey,
          status: String(data.status ?? "progress"),
          file: String(data.file ?? ""),
          loaded: Number(data.loaded ?? 0),
          total: Number(data.total ?? 0),
          percent: Number(data.percent ?? 0),
        });
        return;
      }

      if (data.type === "transcribing") {
        pending.onTranscribing?.();
        return;
      }

      if (data.type === "error") {
        pendingRequests.delete(reqId);
        pending.reject(
          new Error(String(data.error ?? "Ses tanıma motoru hatası."))
        );
        return;
      }

      pendingRequests.delete(reqId);
      pending.resolve(data);
    });

    workerInstance.addEventListener("error", (err) => {
      const error = new Error(
        err.message || "Çevrimdışı yapay zeka işçisi başlatılamadı."
      );
      for (const pending of pendingRequests.values()) {
        pending.reject(error);
      }
      pendingRequests.clear();
      workerInstance?.terminate();
      workerInstance = null;
      activeLoadedModelKey = null;
    });
  }
  return workerInstance;
}

function sendWorkerRequest(
  payload: Record<string, unknown>,
  opts?: {
    transfer?: Transferable[];
    onProgress?: (progress: SttDownloadProgress) => void;
    onTranscribing?: () => void;
  }
): Promise<Record<string, unknown>> {
  const worker = getOrCreateWorker();
  const requestId = nextRequestId++;
  return new Promise((resolve, reject) => {
    pendingRequests.set(requestId, {
      resolve,
      reject,
      onProgress: opts?.onProgress,
      onTranscribing: opts?.onTranscribing,
    });
    worker.postMessage({ ...payload, requestId }, opts?.transfer ?? []);
  });
}

export function isOfflineWhisperLoaded(modelKey: WhisperModelKey): boolean {
  return activeLoadedModelKey === modelKey && workerInstance !== null;
}

export async function preloadOfflineWhisperModel(
  modelKey: WhisperModelKey,
  onProgress?: (progress: SttDownloadProgress) => void
): Promise<{ device: "webgpu" | "wasm" }> {
  const res = await sendWorkerRequest(
    { type: "load", modelKey },
    { onProgress }
  );
  activeLoadedModelKey = modelKey;
  return { device: (res.device as "webgpu" | "wasm") ?? "wasm" };
}

export async function transcribeWithOfflineWhisper(
  pcm16k: Float32Array,
  modelKey: WhisperModelKey,
  callbacks?: {
    onProgress?: (progress: SttDownloadProgress) => void;
    onTranscribing?: () => void;
  }
): Promise<WhisperTranscribeResult> {
  // Transfer edilebilir kopya oluştur ki ana iş parçacığında kopyalama yükü olmasın.
  const copy = new Float32Array(pcm16k);
  const res = await sendWorkerRequest(
    { type: "transcribe", modelKey, audio: copy },
    {
      transfer: [copy.buffer],
      onProgress: callbacks?.onProgress,
      onTranscribing: callbacks?.onTranscribing,
    }
  );
  activeLoadedModelKey = modelKey;
  return {
    text: String(res.text ?? ""),
    device: (res.device as "webgpu" | "wasm") ?? "wasm",
    modelKey,
  };
}

// ================= İsteğe Bağlı Tarayıcı Yerleşik Konuşma Motoru =================

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0?: { transcript?: string; confidence?: number };
  }>;
}

interface BrowserSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognitionInstance;

function getBrowserSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isBrowserSpeechRecognitionSupported(): boolean {
  return getBrowserSpeechRecognitionCtor() !== null;
}

export interface BrowserSpeechSession {
  stop: () => void;
  abort: () => void;
}

export function startBrowserSpeechRecognition(
  accent: "en-US" | "en-GB",
  callbacks: {
    onInterim: (text: string) => void;
    onFinal: (text: string) => void;
    onError: (messageTr: string) => void;
    onEnd: () => void;
  }
): BrowserSpeechSession | null {
  const Ctor = getBrowserSpeechRecognitionCtor();
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = accent;
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  let finalTranscript = "";
  let finished = false;

  rec.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const seg = event.results[i];
      const text = seg?.[0]?.transcript ?? "";
      if (seg.isFinal) {
        finalTranscript += `${text} `;
      } else {
        interim += text;
      }
    }
    callbacks.onInterim(`${finalTranscript}${interim}`.trim());
  };

  rec.onerror = (event) => {
    if (finished) return;
    finished = true;
    const code = event.error ?? "";
    if (code === "not-allowed" || code === "service-not-allowed") {
      callbacks.onError(
        "Mikrofon izni reddedildi. Tarayıcı adres çubuğundan mikrofona izin verip tekrar deneyebilirsin."
      );
    } else if (code === "no-speech") {
      callbacks.onError("Ses algılanmadı. Mikrofona yakın ve net şekilde konuş.");
    } else if (code === "network") {
      callbacks.onError(
        "Tarayıcı konuşma servisi çevrimdışıyken çalışmadı. %100 çevrimdışı analiz için Yerel YZ (Whisper) modelini kullanabilirsin."
      );
    } else if (code !== "aborted") {
      callbacks.onError("Tarayıcı ses tanıma başlatılamadı.");
    }
  };

  rec.onend = () => {
    if (!finished) {
      finished = true;
      callbacks.onFinal(finalTranscript.trim());
    }
    callbacks.onEnd();
  };

  rec.start();

  return {
    stop: () => {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    },
    abort: () => {
      finished = true;
      try {
        rec.abort();
      } catch {
        // ignore
      }
    },
  };
}
