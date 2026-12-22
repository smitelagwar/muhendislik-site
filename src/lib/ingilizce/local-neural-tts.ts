import {
  applyArticulatedPhonemeBreaths,
  applyThoughtGroupPhonemeBreaths,
  classifyUtterance,
  encodePhonemesToIds,
  formatThoughtGroupsForSpeech,
  masterPcmToWav,
  planVitsScales,
  prepareTextForPhonemizer,
  refinePhonemesForTeaching,
  type SpeechDeliveryStyle,
} from "./speech-pronunciation";
import {
  ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  LOCAL_NEURAL_TR_VOICES,
  resolveLocalNeuralTurkishVoiceId,
  resolveLocalNeuralVoiceId,
  type TtsSpeechLang,
} from "./tts-catalog";

export interface LocalNeuralDownloadProgress {
  voiceId: string;
  stage: "runtime" | "model" | "ready";
  loaded: number;
  total: number;
  percent: number;
}

export interface LocalNeuralSynthesisResult {
  blob: Blob;
  resolvedVoiceId: string;
  lengthScale: number;
  durationMs: number;
  voicedDurationMs: number;
}

export const PIPER_WASM_PATHS = {
  onnxWasm: "/piper-wasm/",
  piperModule: "/piper-wasm/piper_phonemize.mjs",
  piperWasm: "/piper-wasm/piper_phonemize.wasm",
  piperData: "/piper-wasm/piper_phonemize.data",
} as const;

const PIPER_RUNTIME_CACHE_NAME = "piper-wasm-runtime-v2";
const LEGACY_PIPER_RUNTIME_CACHES = ["piper-wasm-runtime-v1"] as const;
const PIPER_DATA_CDN_FALLBACK =
  "https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data";
const PIPER_RUNTIME_ASSETS = [
  "/piper-wasm/ort-wasm-simd-threaded.mjs",
  "/piper-wasm/ort-wasm-simd-threaded.wasm",
  "/piper-wasm/piper_phonemize.mjs",
  "/piper-wasm/piper_phonemize.wasm",
  "/piper-wasm/piper_phonemize.data",
] as const;

const MAX_CHUNK_LENGTH = 400;

interface PiperModelConfig {
  audio: {
    sample_rate: number;
  };
  espeak: {
    voice: string;
  };
  inference: {
    noise_scale: number;
    length_scale: number;
    noise_w: number;
  };
  phoneme_id_map: Record<string, number[]>;
  speaker_id_map?: Record<string, number>;
}

interface PhonemizeOutput {
  phonemes?: string[];
  phoneme_ids?: number[];
}

type CreatePiperPhonemizeFn = (opts: {
  print: (data: string) => void;
  printErr: (message: string) => void;
  locateFile: (url: string) => string;
  getPreloadedPackage: () => ArrayBuffer;
  noInitialRun: true;
  wasmBinary: Uint8Array;
}) => Promise<{ callMain: (args: string[]) => void }>;

type OrtModule = typeof import("onnxruntime-web/wasm");
type OrtInferenceSession = Awaited<
  ReturnType<OrtModule["InferenceSession"]["create"]>
>;

interface NativePiperSession {
  voiceId: string;
  ort: OrtModule;
  ortSession: OrtInferenceSession;
  modelConfig: PiperModelConfig;
  createPiperPhonemize: CreatePiperPhonemizeFn;
}

type PiperMetaModule = typeof import("@mintplex-labs/piper-tts-web");

let piperMetaPromise: Promise<PiperMetaModule> | null = null;
let phonemizerLoaderPromise: Promise<CreatePiperPhonemizeFn> | null = null;
let phonemizerData: Promise<[ArrayBuffer, Uint8Array]> | null = null;
let ortLoaderPromise: Promise<OrtModule> | null = null;

const MAX_CACHED_SESSIONS = 2;
const sessionCache = new Map<string, Promise<NativePiperSession>>();
let inferenceChain: Promise<unknown> = Promise.resolve();
const activeDownloads = new Map<string, Promise<void>>();
const storageListeners = new Set<() => void>();

function notifyStorageListeners(): void {
  for (const listener of storageListeners) {
    try {
      listener();
    } catch {
      // Dinleyici hatası diğerlerini etkilemesin.
    }
  }
}

export function subscribeLocalNeuralStorage(listener: () => void): () => void {
  storageListeners.add(listener);
  return () => {
    storageListeners.delete(listener);
  };
}

/**
 * Yerel nöral ses çalışma zamanı hem ana iş parçacığında hem de Piper Web
 * Worker'ında kullanılabilmelidir. Ana iş parçacığında `window`, Web Worker'da
 * `self` mevcuttur; sunucu (SSR) tarafında ikisi de yoktur.
 */
function hasSpeechRuntimeScope(): boolean {
  return typeof window !== "undefined" || typeof self !== "undefined";
}

export function isLocalNeuralSupported(): boolean {
  return (
    hasSpeechRuntimeScope() &&
    typeof WebAssembly !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.storage?.getDirectory === "function"
  );
}

async function loadPiperMetaModule(): Promise<PiperMetaModule> {
  if (!piperMetaPromise) {
    piperMetaPromise = import("@mintplex-labs/piper-tts-web");
  }
  return piperMetaPromise;
}

/**
 * Piper çalışma zamanı varlıklarını (eSpeak veri paketi, WASM ikilileri)
 * önce Cache Storage'dan, yoksa ağdan okur. Böylece worker içindeki
 * sentez çevrimdışı da aynı ikilileri kullanır.
 */
async function loadPiperAsset(url: string): Promise<Response> {
  const cache =
    typeof caches === "undefined"
      ? null
      : await caches.open(PIPER_RUNTIME_CACHE_NAME).catch(() => null);
  const cached = await cache?.match(url).catch(() => undefined);
  if (cached) return cached;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Piper asset unavailable: ${url}`);
  return response;
}

/**
 * Varlığı blob URL olarak sunar; worker paketi içinde statik yol çözümü
 * yapılamadığı için modül bu URL üzerinden dinamik olarak içe aktarılır.
 */
async function piperAssetUrl(path: string): Promise<string> {
  return URL.createObjectURL(await (await loadPiperAsset(path)).blob());
}

/**
 * Worker'ın model yüklemeden önce eSpeak/ONNX çalışma zamanını ısıtmasını
 * sağlar: ana iş parçacığı hiçbir ağır yük almaz, ilk ses anında gecikme olmaz.
 */
export async function prepareLocalNeuralSynthesis(voiceId?: string): Promise<void> {
  await Promise.all([loadPhonemizerFactory(), loadOrtModule()]);
  if (voiceId && (await isLocalNeuralVoiceStored(voiceId))) {
    const warm = () => createAndCacheSession(voiceId);
    const warmed = inferenceChain.then(warm, warm);
    inferenceChain = warmed.catch(() => {});
    await warmed;
  }
}

async function loadPhonemizerFactory(): Promise<CreatePiperPhonemizeFn> {
  if (!phonemizerLoaderPromise) {
    phonemizerLoaderPromise = piperAssetUrl(PIPER_WASM_PATHS.piperModule)
      .then(async (url) => {
        try {
          return (await import(
            /* webpackIgnore: true */ /* @vite-ignore */ url
          )) as {
            createPiperPhonemize?: CreatePiperPhonemizeFn;
          };
        } finally {
          URL.revokeObjectURL(url);
        }
      })
      .then((mod) => {
        if (typeof mod.createPiperPhonemize !== "function") {
          throw new Error("Yerel fonemleştirici modülü başlatılamadı.");
        }
        return mod.createPiperPhonemize;
      })
      .catch((err: unknown) => {
        phonemizerLoaderPromise = null;
        throw err;
      });
  }
  return phonemizerLoaderPromise;
}

async function loadOrtModule(): Promise<OrtModule> {
  if (!ortLoaderPromise) {
    ortLoaderPromise = import("onnxruntime-web/wasm")
      .then(async (raw) => {
        const ort = (
          "default" in raw && raw.default ? raw.default : raw
        ) as OrtModule;
        if (ort.env) {
          if ("allowLocalModels" in ort.env) {
            (ort.env as { allowLocalModels?: boolean }).allowLocalModels = false;
          }
          if (ort.env.wasm) {
            const canUseThreads =
              typeof self !== "undefined" && Boolean(self.crossOriginIsolated);
            ort.env.wasm.numThreads = canUseThreads
              ? Math.max(1, Math.min(4, navigator.hardwareConcurrency || 2))
              : 1;
            const [mjs, wasm] = await Promise.all([
              piperAssetUrl(PIPER_RUNTIME_ASSETS[0]),
              piperAssetUrl(PIPER_RUNTIME_ASSETS[1]),
            ]);
            ort.env.wasm.wasmPaths = { mjs, wasm };
          }
        }
        return ort;
      })
      .catch((err: unknown) => {
        ortLoaderPromise = null;
        throw err;
      });
  }
  return ortLoaderPromise;
}

/**
 * Yerel Nöral sentez için metni temizler (kontrol karakterleri ve okunmayan
 * semboller eSpeak fonemleştiricisinde hata üretmesin diye).
 */
export function sanitizeTextForLocalNeural(raw: string): string {
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[—–]/g, ", ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function splitIntoChunks(text: string, maxLength = MAX_CHUNK_LENGTH): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLength) return [trimmed];

  const sentences = trimmed.match(/[^.!?…\n]+[.!?…]*\s*/g) ?? [trimmed];
  const chunks: string[] = [];
  let current = "";
  const pushCurrent = () => {
    const c = current.trim();
    if (c) chunks.push(c);
    current = "";
  };

  for (const sentence of sentences) {
    if ((current + sentence).length > maxLength) pushCurrent();
    if (sentence.length > maxLength) {
      let piece = "";
      for (const word of sentence.split(/\s+/)) {
        if ((piece + " " + word).trim().length > maxLength) {
          const p = piece.trim();
          if (p) chunks.push(p);
          piece = word;
        } else {
          piece = piece ? `${piece} ${word}` : word;
        }
      }
      current = piece;
    } else {
      current += sentence;
    }
  }
  pushCurrent();
  return chunks;
}

async function getOpfsPiperDir(): Promise<FileSystemDirectoryHandle> {
  if (!isLocalNeuralSupported()) {
    throw new Error(
      "Bu tarayıcı yerel çevrimdışı ses depolamayı (OPFS) desteklemiyor."
    );
  }
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle("piper", { create: true });
}

async function writeOpfsFile(filename: string, blob: Blob): Promise<void> {
  const dir = await getOpfsPiperDir();
  const fileHandle = await dir.getFileHandle(filename, { create: true });
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(blob);
  } finally {
    await writable.close();
  }
}

async function readOpfsFile(filename: string): Promise<File> {
  const dir = await getOpfsPiperDir();
  const fileHandle = await dir.getFileHandle(filename);
  return fileHandle.getFile();
}

async function readOpfsFileSize(filename: string): Promise<number | null> {
  try {
    const file = await readOpfsFile(filename);
    return file.size;
  } catch {
    return null;
  }
}

async function fetchStreamedBlob(
  url: string,
  onChunk?: (loaded: number, total: number) => void
): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Ses paketi indirilemedi (HTTP ${res.status}).`);
  }
  const total = Number(res.headers.get("Content-Length") ?? 0);
  const reader = res.body?.getReader();
  if (!reader) {
    const buf = await res.arrayBuffer();
    onChunk?.(buf.byteLength, total || buf.byteLength);
    return new Blob([buf], {
      type: res.headers.get("Content-Type") ?? "application/octet-stream",
    });
  }

  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value as Uint8Array<ArrayBuffer>);
      loaded += value.byteLength;
      onChunk?.(loaded, total);
    }
  }
  return new Blob(chunks, {
    type: res.headers.get("Content-Type") ?? "application/octet-stream",
  });
}

/**
 * Önbelleğe alınacak WASM / eSpeak data / JS çalışma zamanı yanıtının
 * SPA index.html yedeği değil, gerçekten geçerli ikili/modül dosyası olduğunu doğrular.
 */
async function isValidPiperRuntimeResponse(
  assetUrl: string,
  res: Response
): Promise<boolean> {
  if (!res.ok) return false;
  const contentType = (res.headers.get("Content-Type") ?? "").toLowerCase();
  if (contentType.includes("text/html")) return false;

  try {
    const clone = res.clone();
    const buf = await clone.arrayBuffer();
    if (buf.byteLength < 1024) return false;

    const bytes = new Uint8Array(buf, 0, Math.min(32, buf.byteLength));
    // HTML belgesi ("<!DOCTYPE" veya "<html") kesinlikle geçersizdir.
    const headText = String.fromCharCode(...bytes).trimStart().toLowerCase();
    if (headText.startsWith("<!doctype") || headText.startsWith("<html")) {
      return false;
    }

    if (assetUrl.endsWith(".wasm")) {
      // WebAssembly sihirli başlığı: \0asm (0x00 0x61 0x73 0x6d)
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x00 &&
        bytes[1] === 0x61 &&
        bytes[2] === 0x73 &&
        bytes[3] === 0x6d &&
        buf.byteLength > 100 * 1024
      );
    }

    if (assetUrl.endsWith(".data")) {
      // eSpeak-ng veri paketi (~18 MB)
      return buf.byteLength > 1_000_000;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * ONNX + eSpeak WASM çalışma zamanı dosyalarını yerel Cache Storage'a kaydeder;
 * böylece internet tamamen kesildiğinde bile yerel yapay zekâ sesi çalışır.
 * Eski bozuk (HTML önbellekli) v1 önbelleğini temizler ve ikili bütünlüğü doğrular.
 */
export async function warmPiperRuntimeCache(
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  if (typeof caches === "undefined") return;
  try {
    await Promise.allSettled(
      LEGACY_PIPER_RUNTIME_CACHES.map((name) => caches.delete(name))
    );
    const cache = await caches.open(PIPER_RUNTIME_CACHE_NAME);
    const totalAssets = PIPER_RUNTIME_ASSETS.length;
    let doneCount = 0;

    for (const assetUrl of PIPER_RUNTIME_ASSETS) {
      let cachedValid = false;
      const existing = await cache.match(assetUrl);
      if (existing) {
        if (await isValidPiperRuntimeResponse(assetUrl, existing)) {
          cachedValid = true;
        } else {
          await cache.delete(assetUrl);
        }
      }

      if (!cachedValid) {
        const res = await fetch(assetUrl);
        if (await isValidPiperRuntimeResponse(assetUrl, res)) {
          await cache.put(assetUrl, res.clone());
        } else if (assetUrl === PIPER_WASM_PATHS.piperData) {
          // Yerel kopya geçici olarak eksikse resmî CDN'den doğrulanmış paketi önbelleğe al.
          const cdnRes = await fetch(PIPER_DATA_CDN_FALLBACK);
          if (await isValidPiperRuntimeResponse(assetUrl, cdnRes)) {
            await cache.put(assetUrl, cdnRes.clone());
          }
        }
      }
      doneCount += 1;
      onProgress?.(doneCount, totalAssets);
    }
  } catch {
    // Önbellek kısıtlıysa ağ/SW üzerinden yüklenmeye devam eder.
  }
}

export async function listStoredLocalNeuralVoices(): Promise<string[]> {
  if (!isLocalNeuralSupported()) return [];
  try {
    const dir = await getOpfsPiperDir();
    const files = new Map<string, number>();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const iter = (dir as any).entries() as AsyncIterable<[string, FileSystemHandle]>;
    for await (const [name, handle] of iter) {
      if (handle.kind === "file") {
        const file = await (handle as FileSystemFileHandle).getFile();
        files.set(name, file.size);
      }
    }

    const storedIds: string[] = [];
    for (const voice of ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES) {
      const onnxSize = files.get(`${voice.id}.onnx`) ?? 0;
      const jsonSize = files.get(`${voice.id}.onnx.json`) ?? 0;
      if (onnxSize > 5 * 1024 * 1024 && jsonSize > 100) {
        storedIds.push(voice.id);
      }
    }
    return storedIds;
  } catch {
    return [];
  }
}

export async function listStoredLocalNeuralEnglishVoices(): Promise<string[]> {
  const all = await listStoredLocalNeuralVoices();
  return all.filter((id) =>
    DOWNLOADABLE_LOCAL_NEURAL_VOICES.some((v) => v.id === id)
  );
}

export async function listStoredLocalNeuralTurkishVoices(): Promise<string[]> {
  const all = await listStoredLocalNeuralVoices();
  return all.filter((id) => LOCAL_NEURAL_TR_VOICES.some((v) => v.id === id));
}

export async function isLocalNeuralVoiceStored(voiceId: string): Promise<boolean> {
  const onnxSize = (await readOpfsFileSize(`${voiceId}.onnx`)) ?? 0;
  const jsonSize = (await readOpfsFileSize(`${voiceId}.onnx.json`)) ?? 0;
  return onnxSize > 5 * 1024 * 1024 && jsonSize > 100;
}

async function releaseCachedSession(
  sessionPromise: Promise<NativePiperSession> | undefined
): Promise<void> {
  if (!sessionPromise) return;
  await sessionPromise
    .then((session) => {
      const releasable = session.ortSession as unknown as {
        release?: () => Promise<void> | void;
      };
      if (typeof releasable.release === "function") {
        return releasable.release();
      }
      return undefined;
    })
    .catch(() => {
      // Oturum zaten başlatılamadıysa veya serbest bırakıldıysa sessiz geçilir.
    });
}

async function createAndCacheSession(voiceId: string): Promise<NativePiperSession> {
  const existing = sessionCache.get(voiceId);
  if (existing) {
    sessionCache.delete(voiceId);
    sessionCache.set(voiceId, existing);
    return existing;
  }

  while (sessionCache.size >= MAX_CACHED_SESSIONS) {
    const oldestKey = sessionCache.keys().next().value;
    if (oldestKey === undefined) break;
    const evicted = sessionCache.get(oldestKey);
    sessionCache.delete(oldestKey);
    await releaseCachedSession(evicted);
  }

  const sessionPromise = (async (): Promise<NativePiperSession> => {
    const [createPiperPhonemize, ort, configFile, modelFile] = await Promise.all([
      loadPhonemizerFactory(),
      loadOrtModule(),
      readOpfsFile(`${voiceId}.onnx.json`),
      readOpfsFile(`${voiceId}.onnx`),
    ]);

    const modelConfig = JSON.parse(await configFile.text()) as PiperModelConfig;
    const modelBuffer = await modelFile.arrayBuffer();
    const ortSession = await ort.InferenceSession.create(modelBuffer, {
      executionProviders: ["wasm"],
    });

    return {
      voiceId,
      ort,
      ortSession,
      modelConfig,
      createPiperPhonemize,
    };
  })().catch((err: unknown) => {
    if (sessionCache.get(voiceId) === sessionPromise) {
      sessionCache.delete(voiceId);
    }
    throw err;
  });

  sessionCache.set(voiceId, sessionPromise);
  return sessionPromise;
}

/**
 * eSpeak-ng / piper_phonemize çıktısını ayrıştırır.
 * eSpeak-ng zaman zaman Türkçe noktalama veya yerel ayar uyarılarını stderr'e
 * yazarken stdout'a geçerli JSON fonem çıktısı üretir; geçerli JSON varsa
 * zararsız uyarılar yüzünden ses sentezi iptal edilmez.
 */
export function parsePhonemizerRunResult(
  stdoutLines: readonly string[],
  stderrLines: readonly string[]
): PhonemizeOutput {
  for (let i = stdoutLines.length - 1; i >= 0; i -= 1) {
    const line = stdoutLines[i]?.trim();
    if (!line || !line.startsWith("{")) continue;
    try {
      const parsed = JSON.parse(line) as PhonemizeOutput;
      if (
        parsed &&
        typeof parsed === "object" &&
        (Array.isArray(parsed.phonemes) || Array.isArray(parsed.phoneme_ids))
      ) {
        return parsed;
      }
    } catch {
      // Satır geçerli JSON değilse diğer satırları kontrol et.
    }
  }

  const detail = stderrLines
    .map((line) => line.trim())
    .filter(Boolean)
    .join(" | ");
  throw new Error(
    detail
      ? `Yerel fonemleştirici çıktı üretemedi: ${detail}`
      : "Yerel fonemleştirici çıktı üretemedi."
  );
}

/**
 * eSpeak-ng veri paketi (~18 MB) ve WASM ikilisi worker içine önceden
 * yüklenir; böylece modül çalışma anında ağa çıkmaz.
 */
function loadPhonemizerData(): Promise<[ArrayBuffer, Uint8Array]> {
  phonemizerData ??= Promise.all([
    loadPiperAsset(PIPER_WASM_PATHS.piperData).then((response) =>
      response.arrayBuffer()
    ),
    loadPiperAsset(PIPER_WASM_PATHS.piperWasm).then(
      async (response) => new Uint8Array(await response.arrayBuffer())
    ),
  ]).catch((error: unknown) => {
    phonemizerData = null;
    throw error;
  });
  return phonemizerData;
}

async function phonemizeChunk(
  session: NativePiperSession,
  text: string
): Promise<PhonemizeOutput> {
  const [data, wasmBinary] = await loadPhonemizerData();
  const input = JSON.stringify([{ text: text.trim() }]);
  const stdoutLines: string[] = [];
  const stderrLines: string[] = [];

  const mod = await session.createPiperPhonemize({
    noInitialRun: true,
    wasmBinary,
    getPreloadedPackage: () => data,
    print: (data) => {
      if (typeof data === "string" && data.trim()) {
        stdoutLines.push(data);
      }
    },
    printErr: (message) => {
      if (typeof message === "string" && message.trim()) {
        stderrLines.push(message);
      }
    },
    locateFile: (url) => {
      if (url.endsWith(".wasm")) return PIPER_WASM_PATHS.piperWasm;
      if (url.endsWith(".data")) return PIPER_WASM_PATHS.piperData;
      return url;
    },
  });

  mod.callMain([
    "-l",
    session.modelConfig.espeak.voice,
    "--input",
    input,
    "--espeak_data",
    "/espeak-ng-data",
  ]);

  return parsePhonemizerRunResult(stdoutLines, stderrLines);
}

async function inferChunkPcm(
  session: NativePiperSession,
  chunkText: string,
  lang: TtsSpeechLang,
  requestedRate: number,
  partOfSpeech?: string,
  delivery: SpeechDeliveryStyle = "natural",
  hasExplicitThoughtGroups = false
): Promise<{ pcm: Float32Array; lengthScale: number }> {
  const initialKind = classifyUtterance(chunkText);
  const phonemizerInput = prepareTextForPhonemizer(
    chunkText,
    initialKind,
    lang
  );
  const utteranceKind = classifyUtterance(phonemizerInput);
  const rawResult = await phonemizeChunk(session, phonemizerInput);

  const rawPhonemes = Array.isArray(rawResult.phonemes) ? rawResult.phonemes : [];
  const refinedPhonemes = refinePhonemesForTeaching(
    phonemizerInput,
    lang,
    rawPhonemes,
    utteranceKind,
    partOfSpeech
  );

  const finalPhonemes =
    delivery === "articulated" &&
    (utteranceKind === "sentence" || utteranceKind === "short-phrase") &&
    session.modelConfig.phoneme_id_map
      ? hasExplicitThoughtGroups
        ? applyThoughtGroupPhonemeBreaths(
            refinedPhonemes,
            session.modelConfig.phoneme_id_map,
            lang
          )
        : applyArticulatedPhonemeBreaths(
            refinedPhonemes,
            session.modelConfig.phoneme_id_map,
            lang
          )
      : refinedPhonemes;

  let phonemeIds: number[] = [];
  if (
    finalPhonemes.length > 0 &&
    session.modelConfig.phoneme_id_map &&
    Object.keys(session.modelConfig.phoneme_id_map).length > 0
  ) {
    phonemeIds = encodePhonemesToIds(
      finalPhonemes,
      session.modelConfig.phoneme_id_map
    );
  }
  if (phonemeIds.length < 3 && Array.isArray(rawResult.phoneme_ids)) {
    phonemeIds = rawResult.phoneme_ids;
  }
  if (phonemeIds.length === 0) {
    throw new Error("Seslendirilecek metin için fonem üretilemedi.");
  }

  const scales = planVitsScales({
    baseNoiseScale: session.modelConfig.inference?.noise_scale ?? 0.667,
    baseLengthScale: session.modelConfig.inference?.length_scale ?? 1,
    baseNoiseW: session.modelConfig.inference?.noise_w ?? 0.8,
    utteranceKind,
    phonemeCount:
      refinedPhonemes.length || Math.max(1, Math.floor(phonemeIds.length / 2)),
    requestedRate,
    lang,
    delivery,
  });

  const ort = session.ort;
  const inputTensor = new ort.Tensor(
    "int64",
    BigInt64Array.from(phonemeIds, (id) => BigInt(id)),
    [1, phonemeIds.length]
  );
  const lengthsTensor = new ort.Tensor(
    "int64",
    BigInt64Array.from([BigInt(phonemeIds.length)]),
    [1]
  );
  const scalesTensor = new ort.Tensor(
    "float32",
    new Float32Array([scales.noiseScale, scales.lengthScale, scales.noiseW]),
    [3]
  );

  const feeds: Record<string, InstanceType<OrtModule["Tensor"]>> = {
    input: inputTensor,
    input_lengths: lengthsTensor,
    scales: scalesTensor,
  };

  if (
    session.modelConfig.speaker_id_map &&
    Object.keys(session.modelConfig.speaker_id_map).length > 0
  ) {
    feeds.sid = new ort.Tensor("int64", BigInt64Array.from([BigInt(0)]), [1]);
  }

  try {
    const outputs = await session.ortSession.run(feeds);
    try {
      const outputTensor = outputs.output;
      if (!outputTensor?.data) {
        throw new Error("Yerel yapay zekâ ses üretimi boş döndü.");
      }
      // Çıktıyı kopyalayıp tensor'ı hemen serbest bırakırız; WASM belleği
      // worker'da birikiyorsa mobilde kare düşmesine yol açar.
      const pcm = Float32Array.from(outputTensor.data as ArrayLike<number>);
      return { pcm, lengthScale: scales.lengthScale };
    } finally {
      for (const tensor of Object.values(outputs)) tensor.dispose();
    }
  } finally {
    for (const tensor of Object.values(feeds)) tensor.dispose();
  }
}

export async function downloadLocalNeuralVoice(
  voiceId: string,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void
): Promise<void> {
  if (!isLocalNeuralSupported()) {
    throw new Error(
      "Bu tarayıcı yerel çevrimdışı yapay zekâ seslerini desteklemiyor."
    );
  }

  const existingDownload = activeDownloads.get(voiceId);
  if (existingDownload) {
    return existingDownload;
  }

  const task = (async () => {
    const mod = await loadPiperMetaModule();
    const modelPath = mod.PATH_MAP[voiceId as keyof typeof mod.PATH_MAP];
    if (!modelPath) {
      throw new Error(`Desteklenmeyen yerel ses modeli: ${voiceId}`);
    }

    const alreadyStored = await isLocalNeuralVoiceStored(voiceId);

    // 1) Yerel WASM + phonemizer çalışma zamanını çevrimdışı için önbelleğe al (0..15%)
    onProgress?.({
      voiceId,
      stage: "runtime",
      loaded: 0,
      total: 100,
      percent: 2,
    });
    await warmPiperRuntimeCache((done, total) => {
      const pct = Math.round((done / Math.max(1, total)) * 15);
      onProgress?.({
        voiceId,
        stage: "runtime",
        loaded: done,
        total,
        percent: Math.max(2, pct),
      });
    });

    if (!alreadyStored) {
      const jsonUrl = `${mod.HF_BASE}/${modelPath}.json`;
      const onnxUrl = `${mod.HF_BASE}/${modelPath}`;

      const jsonBlob = await fetchStreamedBlob(jsonUrl);
      await writeOpfsFile(`${voiceId}.onnx.json`, jsonBlob);

      const onnxBlob = await fetchStreamedBlob(onnxUrl, (loaded, total) => {
        const modelPct = total > 0 ? Math.min(1, loaded / total) : 0.5;
        const combinedPct = Math.min(95, Math.round(15 + modelPct * 80));
        onProgress?.({
          voiceId,
          stage: "model",
          loaded,
          total,
          percent: combinedPct,
        });
      });

      if (onnxBlob.size < 5 * 1024 * 1024) {
        throw new Error(
          "İndirilen ses modeli eksik görünüyor. Lütfen tekrar dene."
        );
      }

      await writeOpfsFile(`${voiceId}.onnx`, onnxBlob);
    }

    // 2) Oturumu çevrimiçiyken bir kez ısındır ki eSpeak + ONNX parçaları
    // çevrimdışı kullanımda anında hazır olsun.
    onProgress?.({
      voiceId,
      stage: "runtime",
      loaded: 96,
      total: 100,
      percent: 96,
    });
    const warmup = inferenceChain.then(
      () => createAndCacheSession(voiceId),
      () => createAndCacheSession(voiceId)
    );
    inferenceChain = warmup.catch(() => {});
    await warmup;

    onProgress?.({
      voiceId,
      stage: "ready",
      loaded: 100,
      total: 100,
      percent: 100,
    });
    notifyStorageListeners();
  })();

  activeDownloads.set(voiceId, task);
  try {
    await task;
  } finally {
    activeDownloads.delete(voiceId);
  }
}

export async function removeLocalNeuralVoice(voiceId: string): Promise<void> {
  if (!isLocalNeuralSupported()) return;
  try {
    const dir = await getOpfsPiperDir();
    await Promise.allSettled([
      dir.removeEntry(`${voiceId}.onnx`),
      dir.removeEntry(`${voiceId}.onnx.json`),
    ]);
  } catch {
    // Dosya zaten yoksa sessiz geçilir.
  }

  const release = async () => {
    const session = sessionCache.get(voiceId);
    sessionCache.delete(voiceId);
    await releaseCachedSession(session);
  };
  const released = inferenceChain.then(release, release);
  inferenceChain = released.catch(() => {});
  await released;
  notifyStorageListeners();
}

async function getOrCreateSession(
  voiceId: string,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void,
  allowAutoDownload = true
): Promise<NativePiperSession> {
  const ready = await isLocalNeuralVoiceStored(voiceId);
  if (!ready) {
    if (!allowAutoDownload) {
      throw new Error("Seçili çevrimdışı ses paketi cihazda yüklü değil.");
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error(
        "Seçili çevrimdışı ses paketi henüz indirilmemiş. İnternet varken Ayarlar'dan indirebilirsin."
      );
    }
    await downloadLocalNeuralVoice(voiceId, onProgress);
  } else {
    void warmPiperRuntimeCache();
  }

  return createAndCacheSession(voiceId);
}

/**
 * Verilen İngilizce veya Türkçe metni tarayıcı içi Piper VITS ONNX/WASM ile
 * %100 yerel, öğretmen tonlamalı ve stüdyo mastering'li WAV sesine dönüştürür.
 */
export async function synthesizeWithLocalNeural(
  text: string,
  voicePreference: string,
  lang: TtsSpeechLang,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void,
  allowAutoDownload = true,
  requestedRate = 1,
  partOfSpeech?: string,
  delivery: SpeechDeliveryStyle = "natural",
  breathGroups?: readonly string[]
): Promise<LocalNeuralSynthesisResult> {
  const hasExplicitThoughtGroups =
    delivery === "articulated" &&
    lang !== "tr-TR" &&
    Array.isArray(breathGroups) &&
    breathGroups.length > 1;
  const effectiveSourceText = hasExplicitThoughtGroups
    ? formatThoughtGroupsForSpeech(breathGroups)
    : text;
  const clean = sanitizeTextForLocalNeural(effectiveSourceText);
  if (!clean) {
    throw new Error("Seslendirilecek metin boş.");
  }

  const resolvedVoiceId =
    lang === "tr-TR"
      ? resolveLocalNeuralTurkishVoiceId(
          voicePreference,
          await listStoredLocalNeuralTurkishVoices()
        )
      : resolveLocalNeuralVoiceId(
          voicePreference,
          lang,
          await listStoredLocalNeuralEnglishVoices()
        );

  const runTask = async (): Promise<LocalNeuralSynthesisResult> => {
    const session = await getOrCreateSession(
      resolvedVoiceId,
      onProgress,
      allowAutoDownload
    );
    const sampleRate = session.modelConfig.audio?.sample_rate || 22050;
    const chunks = hasExplicitThoughtGroups ? [clean] : splitIntoChunks(clean);
    if (chunks.length === 0) {
      throw new Error("Seslendirilecek metin boş.");
    }

    const pcms: Float32Array[] = [];
    let lastLengthScale = 1;
    for (const chunk of chunks) {
      const { pcm, lengthScale } = await inferChunkPcm(
        session,
        chunk,
        lang,
        requestedRate,
        partOfSpeech,
        delivery,
        hasExplicitThoughtGroups
      );
      pcms.push(pcm);
      lastLengthScale = lengthScale;
    }

    let merged: Float32Array;
    if (pcms.length === 1) {
      merged = pcms[0];
    } else {
      const pauseSec = delivery === "articulated" ? 0.18 : 0.14;
      const pauseSamples = Math.round(pauseSec * sampleRate);
      const totalLen =
        pcms.reduce((acc, p) => acc + p.length, 0) +
        pauseSamples * (pcms.length - 1);
      merged = new Float32Array(totalLen);
      let offset = 0;
      for (let i = 0; i < pcms.length; i += 1) {
        merged.set(pcms[i], offset);
        offset += pcms[i].length;
        if (i < pcms.length - 1) {
          offset += pauseSamples;
        }
      }
    }

    const mastered = masterPcmToWav(merged, sampleRate);
    if (mastered.wavBuffer.byteLength <= 44) {
      throw new Error("Yerel yapay zekâ ses üretimi boş döndü.");
    }

    return {
      blob: new Blob([mastered.wavBuffer], { type: "audio/wav" }),
      resolvedVoiceId,
      lengthScale: lastLengthScale,
      durationMs: mastered.totalDurationMs,
      voicedDurationMs: mastered.voicedDurationMs,
    };
  };

  const queued = inferenceChain.then(runTask, runTask);
  inferenceChain = queued.catch(() => {});
  return queued;
}
