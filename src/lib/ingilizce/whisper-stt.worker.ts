/// <reference lib="webworker" />
import {
  env,
  pipeline,
  type AutomaticSpeechRecognitionPipeline,
} from "@huggingface/transformers";

export const WHISPER_CACHE_KEY = "ingilizce-whisper-stt-v1";

export type WhisperModelKey = "whisper-tiny-en" | "whisper-base-en";

const MODEL_HF_IDS: Record<WhisperModelKey, string> = {
  "whisper-tiny-en": "onnx-community/whisper-tiny.en",
  "whisper-base-en": "onnx-community/whisper-base.en",
};

interface LoadMessage {
  type: "load";
  requestId: number;
  modelKey: WhisperModelKey;
}

interface TranscribeMessage {
  type: "transcribe";
  requestId: number;
  modelKey: WhisperModelKey;
  audio: Float32Array;
}

interface DisposeMessage {
  type: "dispose";
  requestId: number;
}

type IncomingMessage = LoadMessage | TranscribeMessage | DisposeMessage;

// Transformers.js ortamını tarayıcı içi kalıcı önbellek ve çevrimdışı WASM ile yapılandır.
env.allowLocalModels = false;
env.useBrowserCache = true;
env.useWasmCache = true;
env.cacheKey = WHISPER_CACHE_KEY;

let activeModelKey: WhisperModelKey | null = null;
let activePipeline: AutomaticSpeechRecognitionPipeline | null = null;
let activeDevice: "webgpu" | "wasm" = "wasm";

async function detectPreferredDevice(): Promise<"webgpu" | "wasm"> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (nav?.gpu) {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        return "webgpu";
      }
    }
  } catch {
    // WebGPU kullanılamıyorsa güvenli WASM CPU yoluna dön.
  }
  return "wasm";
}

async function ensurePipeline(
  modelKey: WhisperModelKey,
  requestId: number
): Promise<AutomaticSpeechRecognitionPipeline> {
  if (activePipeline && activeModelKey === modelKey) {
    return activePipeline;
  }

  if (activePipeline) {
    try {
      await activePipeline.dispose();
    } catch {
      // Eski oturumu serbest bırakırken oluşan hataları yut.
    }
    activePipeline = null;
    activeModelKey = null;
  }

  const hfId = MODEL_HF_IDS[modelKey];
  const fileTotals = new Map<string, { loaded: number; total: number }>();

  const emitProgress = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const item = raw as {
      status?: string;
      file?: string;
      loaded?: number;
      total?: number;
      progress?: number;
    };

    if (item.file && typeof item.total === "number" && item.total > 0) {
      fileTotals.set(item.file, {
        loaded:
          item.status === "done"
            ? item.total
            : Math.min(item.total, item.loaded ?? 0),
        total: item.total,
      });
    }

    let sumLoaded = 0;
    let sumTotal = 0;
    for (const entry of fileTotals.values()) {
      sumLoaded += entry.loaded;
      sumTotal += entry.total;
    }

    const percent =
      sumTotal > 0
        ? Math.min(99, Math.round((sumLoaded / sumTotal) * 100))
        : typeof item.progress === "number"
          ? Math.min(99, Math.round(item.progress))
          : 0;

    self.postMessage({
      type: "progress",
      requestId,
      modelKey,
      status: item.status ?? "progress",
      file: item.file ?? "",
      loaded: sumLoaded,
      total: sumTotal,
      percent,
    });
  };

  const preferredDevice = await detectPreferredDevice();

  const buildWithDevice = async (device: "webgpu" | "wasm") => {
    const created = (await pipeline("automatic-speech-recognition", hfId, {
      device,
      dtype: {
        encoder_model: "q8",
        decoder_model_merged: "q8",
      },
      progress_callback: emitProgress,
    })) as AutomaticSpeechRecognitionPipeline;
    activeDevice = device;
    return created;
  };

  try {
    activePipeline = await buildWithDevice(preferredDevice);
  } catch (err) {
    if (preferredDevice === "webgpu") {
      activePipeline = await buildWithDevice("wasm");
    } else {
      throw err;
    }
  }

  activeModelKey = modelKey;
  return activePipeline;
}

self.addEventListener("message", async (event: MessageEvent<IncomingMessage>) => {
  const msg = event.data;

  try {
    if (msg.type === "dispose") {
      if (activePipeline) {
        try {
          await activePipeline.dispose();
        } catch {
          // ignore
        }
        activePipeline = null;
        activeModelKey = null;
      }
      self.postMessage({
        type: "disposed",
        requestId: msg.requestId,
      });
      return;
    }

    if (msg.type === "load") {
      await ensurePipeline(msg.modelKey, msg.requestId);
      self.postMessage({
        type: "loaded",
        requestId: msg.requestId,
        modelKey: msg.modelKey,
        device: activeDevice,
      });
      return;
    }

    if (msg.type === "transcribe") {
      const transcriber = await ensurePipeline(msg.modelKey, msg.requestId);
      self.postMessage({
        type: "transcribing",
        requestId: msg.requestId,
        modelKey: msg.modelKey,
        device: activeDevice,
      });

      const output = await transcriber(msg.audio, {
        chunk_length_s: 30,
        stride_length_s: 5,
        return_timestamps: false,
      });

      const single = Array.isArray(output) ? output[0] : output;
      self.postMessage({
        type: "result",
        requestId: msg.requestId,
        modelKey: msg.modelKey,
        device: activeDevice,
        text: typeof single?.text === "string" ? single.text : "",
      });
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Çevrimdışı ses tanıma sırasında beklenmeyen bir hata oluştu.";
    self.postMessage({
      type: "error",
      requestId: msg.requestId,
      error: message,
    });
  }
});
