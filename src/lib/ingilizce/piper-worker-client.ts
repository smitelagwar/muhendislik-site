import type { LocalNeuralSynthesisResult } from "./local-neural-tts";
import type { TtsSpeechLang } from "./tts-catalog";

interface SynthesisArgs {
  text: string;
  voice: string;
  accent: TtsSpeechLang;
  rate: number;
  partOfSpeech?: string;
}

export interface PiperRequest {
  id: number;
  args?: SynthesisArgs;
  warmVoice?: string;
}

export type PiperReply =
  | { id: number; result: LocalNeuralSynthesisResult | void }
  | { id: number; error: string };

let worker: Worker | undefined;
let nextId = 0;
let disabled = false;
let warmup: Promise<unknown> | undefined;
const pending = new Map<number, {
  resolve: (result: LocalNeuralSynthesisResult | void) => void;
  reject: (error: Error) => void;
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

async function request(args?: SynthesisArgs, warmVoice?: string): Promise<LocalNeuralSynthesisResult | void> {
  const current = getWorker();
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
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

export async function synthesizePiper(args: SynthesisArgs): Promise<LocalNeuralSynthesisResult> {
  try {
    const result = await request(args);
    if (!result) throw new Error("Piper returned no audio.");
    return result;
  } catch (error) {
    if (!(error instanceof WorkerUnavailable)) throw error;
    // The current worker was already terminated. Avoid a second model cache.
    disabled = true;
    const { synthesizeWithLocalNeural } = await import("./local-neural-tts");
    return synthesizeWithLocalNeural(args.text, args.voice, args.accent, undefined, false, args.rate, args.partOfSpeech);
  }
}
