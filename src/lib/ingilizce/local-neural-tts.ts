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

export const PIPER_WASM_PATHS = {
  onnxWasm: "/piper-wasm/",
  piperWasm: "/piper-wasm/piper_phonemize.wasm",
  piperData: "/piper-wasm/piper_phonemize.data",
} as const;

const PIPER_RUNTIME_CACHE_NAME = "piper-wasm-runtime-v1";
const PIPER_RUNTIME_ASSETS = [
  "/piper-wasm/ort-wasm-simd-threaded.mjs",
  "/piper-wasm/ort-wasm-simd-threaded.wasm",
  "/piper-wasm/piper_phonemize.wasm",
  "/piper-wasm/piper_phonemize.data",
] as const;

type PiperModule = typeof import("@mintplex-labs/piper-tts-web");

let piperModulePromise: Promise<PiperModule> | null = null;
const MAX_CACHED_SESSIONS = 2;
const sessionCache = new Map<
  string,
  Promise<InstanceType<PiperModule["TtsSession"]>>
>();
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

export function isLocalNeuralSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof WebAssembly !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.storage?.getDirectory === "function"
  );
}

async function loadPiperModule(): Promise<PiperModule> {
  if (!piperModulePromise) {
    piperModulePromise = import("@mintplex-labs/piper-tts-web");
  }
  return piperModulePromise;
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

async function getOpfsPiperDir(): Promise<FileSystemDirectoryHandle> {
  if (!isLocalNeuralSupported()) {
    throw new Error("Bu tarayıcı yerel çevrimdışı ses depolamayı (OPFS) desteklemiyor.");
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

async function readOpfsFileSize(filename: string): Promise<number | null> {
  try {
    const dir = await getOpfsPiperDir();
    const fileHandle = await dir.getFileHandle(filename);
    const file = await fileHandle.getFile();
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
 * ONNX + eSpeak WASM çalışma zamanı dosyalarını yerel Cache Storage'a kaydeder;
 * böylece internet tamamen kesildiğinde bile yerel yapay zekâ sesi çalışır.
 */
export async function warmPiperRuntimeCache(
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  if (typeof caches === "undefined") return;
  try {
    const cache = await caches.open(PIPER_RUNTIME_CACHE_NAME);
    const totalAssets = PIPER_RUNTIME_ASSETS.length;
    let doneCount = 0;

    for (const assetUrl of PIPER_RUNTIME_ASSETS) {
      const existing = await cache.match(assetUrl);
      if (!existing) {
        const res = await fetch(assetUrl);
        if (res.ok) {
          await cache.put(assetUrl, res.clone());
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
    const dirWithEntries = dir as FileSystemDirectoryHandle & {
      entries: () => AsyncIterable<[string, FileSystemHandle]>;
    };
    const iter = dirWithEntries.entries();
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
      // Yarım kalmış indirmeleri hazır sayma (geçerli model > 5 MB + json > 100 B)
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

async function createAndCacheSession(
  voiceId: string
): Promise<InstanceType<PiperModule["TtsSession"]>> {
  const existing = sessionCache.get(voiceId);
  if (existing) {
    sessionCache.delete(voiceId);
    sessionCache.set(voiceId, existing);
    return existing;
  }

  while (sessionCache.size >= MAX_CACHED_SESSIONS) {
    const oldestKey = sessionCache.keys().next().value;
    if (oldestKey === undefined) break;
    sessionCache.delete(oldestKey);
  }

  const mod = await loadPiperModule();
  // Upstream singleton alanını sıfırlayarak aynı anda hem EN hem TR oturumu
  // (en fazla 2 oturum) bellekten yeniden yüklemesiz çalıştır.
  mod.TtsSession._instance = null;

  const sessionPromise = mod.TtsSession.create({
    voiceId: voiceId as Parameters<typeof mod.TtsSession.create>[0]["voiceId"],
    wasmPaths: { ...PIPER_WASM_PATHS },
  })
    .then((session) => {
      mod.TtsSession._instance = null;
      return session;
    })
    .catch((err: unknown) => {
      if (sessionCache.get(voiceId) === sessionPromise) {
        sessionCache.delete(voiceId);
      }
      mod.TtsSession._instance = null;
      throw err;
    });

  sessionCache.set(voiceId, sessionPromise);
  return sessionPromise;
}

export async function downloadLocalNeuralVoice(
  voiceId: string,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void
): Promise<void> {
  if (!isLocalNeuralSupported()) {
    throw new Error("Bu tarayıcı yerel çevrimdışı yapay zekâ seslerini desteklemiyor.");
  }

  const existingDownload = activeDownloads.get(voiceId);
  if (existingDownload) {
    return existingDownload;
  }

  const task = (async () => {
    const mod = await loadPiperModule();
    const modelPath = mod.PATH_MAP[voiceId as keyof typeof mod.PATH_MAP];
    if (!modelPath) {
      throw new Error(`Desteklenmeyen yerel ses modeli: ${voiceId}`);
    }

    const alreadyStored = await isLocalNeuralVoiceStored(voiceId);

    // 1) Yerel WASM çalışma zamanını çevrimdışı için önbelleğe al (0..15%)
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
        throw new Error("İndirilen ses modeli eksik görünüyor. Lütfen tekrar dene.");
      }

      await writeOpfsFile(`${voiceId}.onnx`, onnxBlob);
    }

    // 2) Oturumu çevrimiçiyken bir kez ısındır ki lazy-loaded eSpeak/ONNX JS
    // parçaları da tarayıcı ve Service Worker önbelleğine kesin olarak yerleşsin.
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

  if (sessionCache.delete(voiceId)) {
    try {
      const mod = await loadPiperModule();
      mod.TtsSession._instance = null;
    } catch {
      // Sessiz geçilir.
    }
  }
  notifyStorageListeners();
}

async function getOrCreateSession(
  voiceId: string,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void,
  allowAutoDownload = true
): Promise<InstanceType<PiperModule["TtsSession"]>> {
  const ready = await isLocalNeuralVoiceStored(voiceId);
  if (!ready) {
    if (!allowAutoDownload) {
      throw new Error(
        "Seçili çevrimdışı ses paketi cihazda yüklü değil."
      );
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error(
        "Seçili çevrimdışı ses paketi henüz indirilmemiş. İnternet varken Ayarlar'dan indirebilirsin."
      );
    }
    await downloadLocalNeuralVoice(voiceId, onProgress);
  } else {
    // Model cihazda hazır; WASM çalışma zamanı önbelleğini arka planda garantile.
    void warmPiperRuntimeCache();
  }

  return createAndCacheSession(voiceId);
}

/**
 * Verilen İngilizce veya Türkçe metni tarayıcı içi Piper ONNX/WASM ile %100 yerel
 * WAV sesine dönüştürür. Eşzamanlı ONNX çağrılarını sıraya alarak kararlılık sağlar.
 */
export async function synthesizeWithLocalNeural(
  text: string,
  voicePreference: string,
  lang: TtsSpeechLang,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void,
  allowAutoDownload = true
): Promise<{ blob: Blob; resolvedVoiceId: string }> {
  const clean = sanitizeTextForLocalNeural(text);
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

  const runTask = async (): Promise<{ blob: Blob; resolvedVoiceId: string }> => {
    const session = await getOrCreateSession(
      resolvedVoiceId,
      onProgress,
      allowAutoDownload
    );
    const rawBlob = await session.predict(clean);
    const buf = await rawBlob.arrayBuffer();
    if (buf.byteLength <= 44) {
      throw new Error("Yerel yapay zekâ ses üretimi boş döndü.");
    }
    return {
      blob: new Blob([buf], { type: "audio/wav" }),
      resolvedVoiceId,
    };
  };

  const queued = inferenceChain.then(runTask, runTask);
  inferenceChain = queued.catch(() => {});
  return queued;
}
