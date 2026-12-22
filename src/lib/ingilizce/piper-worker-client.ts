import type {
  LocalNeuralDownloadProgress,
  LocalNeuralSynthesisResult,
} from "./local-neural-tts";
import type { SpeechDeliveryStyle } from "./speech-pronunciation";
import type { TtsSpeechLang } from "./tts-catalog";

/**
 * Worker'a taşınan sentez parametreleri. `delivery` ve `breathGroups`
 * kaynak depodaki "nefesli / anlam öbekli okuma" yeteneğini worker
 * üzerinden de eksiksiz korur.
 */
export interface PiperSynthesisArgs {
  text: string;
  voice: string;
  accent: TtsSpeechLang;
  rate: number;
  partOfSpeech?: string;
  delivery: SpeechDeliveryStyle;
  breathGroups?: readonly string[];
  allowAutoDownload: boolean;
}

export interface PiperRequest {
  id: number;
  args?: PiperSynthesisArgs;
  warmVoice?: string;
}

export type PiperReply =
  | { id: number; result: LocalNeuralSynthesisResult | void }
  | { id: number; error: string }
  | { id: number; progress: LocalNeuralDownloadProgress };

let worker: Worker | undefined;
let nextId = 0;
let disabled = false;
let warmup: Promise<unknown> | undefined;
const pending = new Map<number, {
  resolve: (result: LocalNeuralSynthesisResult | void) => void;
  reject: (error: Error) => void;
  onProgress?: (progress: LocalNeuralDownloadProgress) => void;
}>();

class WorkerUnavailable extends Error {}

function resetWorker(current: Worker, reason: Error = new WorkerUnavailable()): void {
  if (worker !== current) return;
  worker = undefined;
  warmup = undefined;
  current.terminate();
  for (const task of pending.values()) task.reject(reason);
  pending.clear();
}

function getWorker(): Worker {
  if (worker) return worker;
  if (disabled || typeof Worker === "undefined") throw new WorkerUnavailable();
  try {
    const current = new Worker(new URL("./piper.worker.ts", import.meta.url), { name: "english-piper" });
    worker = current;
    current.addEventListener("message", ({ data }: MessageEvent<PiperReply>) => {
      if (worker !== current) return;
      if ("progress" in data) {
        // İndirme ilerlemesi sonucu değiştirmez; yalnızca arayüze aktarılır.
        pending.get(data.id)?.onProgress?.(data.progress);
        return;
      }
      const task = pending.get(data.id);
      if (!task) return;
      pending.delete(data.id);
      if ("error" in data) task.reject(new Error(data.error));
      else task.resolve(data.result);
    });
    current.addEventListener("error", (event) => {
      event.preventDefault();
      resetWorker(current);
    });
    current.addEventListener("messageerror", () => resetWorker(current));
    return current;
  } catch {
    throw new WorkerUnavailable();
  }
}

async function request(
  args?: PiperSynthesisArgs,
  warmVoice?: string,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void
): Promise<LocalNeuralSynthesisResult | void> {
  const current = getWorker();
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    try {
      current.postMessage({ id, args, warmVoice } satisfies PiperRequest);
    } catch {
      resetWorker(current);
    }
  });
}

// Prime the worker code while a model is being installed, so its chunks are
// available after switching offline. Warm the model once installation completes.
export function preparePiperWorker(voiceId?: string): Promise<unknown> {
  const prepare = () => request(undefined, voiceId).catch(async (error: unknown) => {
    if (!(error instanceof WorkerUnavailable)) throw error;
    disabled = true;
    const { prepareLocalNeuralSynthesis } = await import("./local-neural-tts");
    await prepareLocalNeuralSynthesis(voiceId);
  });
  if (voiceId) return prepare().catch(() => {});
  if (!warmup) {
    const preparing = prepare().catch(() => {
      if (warmup === preparing) warmup = undefined;
    });
    warmup = preparing;
  }
  return warmup;
}

export function discardPiperWorker(): void {
  if (worker) resetWorker(worker, new DOMException("Piper worker stopped.", "AbortError"));
}

/**
 * Piper VITS sentezini Web Worker üzerinde çalıştırır; ana iş parçacığı
 * (mobil 60 FPS kuralı) yalnızca mesaj gönderip sonucu bekler.
 *
 * Worker oluşturulamıyorsa (SSR, eski tarayıcı, worker hatası) aynı çağrı
 * ana iş parçacığında `local-neural-tts` üzerinden çalışır.
 */
export async function synthesizeWithLocalNeuralInWorker(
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
  const args: PiperSynthesisArgs = {
    text,
    voice: voicePreference,
    accent: lang,
    rate: requestedRate,
    partOfSpeech,
    delivery,
    breathGroups,
    allowAutoDownload,
  };
  try {
    const result = await request(args, undefined, onProgress);
    if (!result) throw new Error("Piper returned no audio.");
    return result;
  } catch (error) {
    if (!(error instanceof WorkerUnavailable)) throw error;
    // Worker yok: ikinci bir model önbelleği açmamak için doğrudan ana
    // iş parçacığında sentezlenir.
    disabled = true;
    const { synthesizeWithLocalNeural } = await import("./local-neural-tts");
    return synthesizeWithLocalNeural(
      text,
      voicePreference,
      lang,
      onProgress,
      allowAutoDownload,
      requestedRate,
      partOfSpeech,
      delivery,
      breathGroups
    );
  }
}

/**
 * Parametre nesnesiyle çalışan geriye uyumlu sarmalayıcı.
 */
export async function synthesizePiper(
  args: PiperSynthesisArgs,
  onProgress?: (progress: LocalNeuralDownloadProgress) => void
): Promise<LocalNeuralSynthesisResult> {
  return synthesizeWithLocalNeuralInWorker(
    args.text,
    args.voice,
    args.accent,
    onProgress,
    args.allowAutoDownload,
    args.rate,
    args.partOfSpeech,
    args.delivery,
    args.breathGroups
  );
}
