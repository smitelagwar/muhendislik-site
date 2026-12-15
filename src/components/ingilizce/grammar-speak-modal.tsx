"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, m } from "motion/react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Cpu,
  Download,
  Loader2,
  Mic,
  Minus,
  Play,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON, SPRING_SHEET } from "@/lib/ingilizce/motion-presets";
import {
  decodeBlobTo16kMono,
  deleteOfflineSttModel,
  getOfflineSttModelInfo,
  inspectOfflineSttCache,
  isBrowserSpeechRecognitionSupported,
  isOfflineWhisperLoaded,
  loadSttPreferences,
  OFFLINE_STT_MODELS,
  preloadOfflineWhisperModel,
  saveSttPreferences,
  startBrowserSpeechRecognition,
  transcribeWithOfflineWhisper,
  trimAndNormalizePcm,
  type BrowserSpeechSession,
  type OfflineSttCacheStatus,
  type SttDownloadProgress,
  type SttEngineMode,
  type SttPreferences,
  type WhisperModelKey,
} from "@/lib/ingilizce/offline-stt";
import {
  evaluateSpokenSentence,
  type PronunciationWordStatus,
  type SentencePronunciationReport,
  type WordPronunciationResult,
} from "@/lib/ingilizce/pronunciation-evaluator";
import {
  SLOW_SPEAK_RATE,
  speakText,
  stopSpeech,
  unlockAudioPlayback,
} from "@/lib/ingilizce/speech";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import {
  GrammarInsightCallout,
  HighlightedText,
} from "./grammar-insight-callout";
import type { GrammarSpeakTarget } from "./grammar-speak-context";
import { SpeakButton } from "./speak-button";

type CapturePhase =
  | "idle"
  | "downloading"
  | "recording"
  | "processing"
  | "result"
  | "error";

const MAX_RECORD_SECONDS = 22;
const WAVEFORM_BAR_COUNT = 24;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function getWordStatusMeta(status: PronunciationWordStatus): {
  labelTr: string;
  chipClass: string;
  badgeClass: string;
} {
  switch (status) {
    case "correct":
      return {
        labelTr: "Net algılandı",
        chipClass:
          "border-teal-600/35 bg-teal-600/[0.09] text-foreground hover:bg-teal-600/[0.15] dark:border-teal-400/35 dark:bg-teal-400/[0.12] dark:hover:bg-teal-400/[0.18]",
        badgeClass: "text-teal-700 dark:text-teal-300",
      };
    case "unclear":
      return {
        labelTr: "Zayıf / yakın telaffuz",
        chipClass:
          "border-amber-600/45 bg-amber-500/[0.12] text-foreground hover:bg-amber-500/[0.18] dark:border-amber-400/40 dark:bg-amber-400/[0.14] dark:hover:bg-amber-400/[0.2]",
        badgeClass: "text-amber-800 dark:text-amber-300",
      };
    case "wrong":
      return {
        labelTr: "Yanlış algılandı",
        chipClass:
          "border-rose-500/45 bg-rose-500/[0.11] text-foreground hover:bg-rose-500/[0.17] dark:border-rose-400/40 dark:bg-rose-400/[0.14] dark:hover:bg-rose-400/[0.2]",
        badgeClass: "text-rose-700 dark:text-rose-300",
      };
    case "missing":
      return {
        labelTr: "Atlandı / duyulmadı",
        chipClass:
          "border-dashed border-foreground/30 bg-foreground/[0.04] text-muted-foreground hover:bg-foreground/[0.08] hover:text-foreground",
        badgeClass: "text-muted-foreground",
      };
  }
}

export interface GrammarSpeakPracticeModalProps {
  target: GrammarSpeakTarget | null;
  settings: EnglishSettings;
  onClose: () => void;
}

export function GrammarSpeakPracticeModal({
  target,
  settings,
  onClose,
}: GrammarSpeakPracticeModalProps) {
  const titleId = useId();
  const open = target !== null;

  const [prefs, setPrefs] = useState<SttPreferences>(() => loadSttPreferences());
  const [cacheMap, setCacheMap] = useState<
    Record<WhisperModelKey, OfflineSttCacheStatus>
  >({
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
  });
  const [enginePanelOpen, setEnginePanelOpen] = useState(false);

  const [phase, setPhase] = useState<CapturePhase>("idle");
  const [downloadProgress, setDownloadProgress] =
    useState<SttDownloadProgress | null>(null);
  const [recordingSec, setRecordingSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() =>
    new Array(WAVEFORM_BAR_COUNT).fill(0.12)
  );
  const [lowVolumeHint, setLowVolumeHint] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [report, setReport] = useState<SentencePronunciationReport | null>(null);
  const [selectedWordIdx, setSelectedWordIdx] = useState<number | null>(null);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [playingSelf, setPlayingSelf] = useState(false);
  const [activeDeviceLabel, setActiveDeviceLabel] = useState<string | null>(
    null
  );

  // Refs for clean teardown
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const timerIdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const browserSessionRef = useRef<BrowserSpeechSession | null>(null);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const cancelledRef = useRef(false);
  const maxPeakDuringRecRef = useRef(0);
  const lowVolumeFramesRef = useRef(0);
  const targetRef = useRef<GrammarSpeakTarget | null>(target);
  // Portal adaptörü: ref render sırasında yazılmaz; hedef değişiminde etki ile eşitlenir.
  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  const browserSttSupported = useMemo(
    () => isBrowserSpeechRecognitionSupported(),
    []
  );

  const activeModelInfo = useMemo(
    () => getOfflineSttModelInfo(prefs.modelKey),
    [prefs.modelKey]
  );

  const activeModelCache = cacheMap[prefs.modelKey];
  const isWhisperReady =
    activeModelCache.downloaded || isOfflineWhisperLoaded(prefs.modelKey);

  const refreshCacheStatus = useCallback(async () => {
    const status = await inspectOfflineSttCache();
    setCacheMap(status);
  }, []);

  const stopRecordingHardware = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (timerIdRef.current !== null) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
    setLevels(new Array(WAVEFORM_BAR_COUNT).fill(0.12));
    setLowVolumeHint(false);
  }, []);

  const stopSelfPlayback = useCallback(() => {
    if (selfAudioRef.current) {
      selfAudioRef.current.pause();
      selfAudioRef.current.currentTime = 0;
      selfAudioRef.current = null;
    }
    setPlayingSelf(false);
  }, []);

  const cleanupAll = useCallback(() => {
    cancelledRef.current = true;
    stopSpeech();
    stopSelfPlayback();
    if (browserSessionRef.current) {
      browserSessionRef.current.abort();
      browserSessionRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    stopRecordingHardware();
  }, [stopRecordingHardware, stopSelfPlayback]);

  // Portal adaptörü: modal, hedef cümle başına ana bileşen tarafından yeniden
  // anahtarlanır (key). Bu yüzden durum sıfırlaması effect içinde setState ile
  // yapılmaz; effect yalnızca donanım/önbellek tarafını yönetir.
  useEffect(() => {
    cancelledRef.current = false;
    // Portal adaptörü: önbellek denetimi effect gövdesinde senkron setState
    // üretmesin diye bir sonraki görev turuna taşınır.
    const timer = window.setTimeout(() => {
      void refreshCacheStatus();
    }, 0);
    return () => {
      window.clearTimeout(timer);
      cleanupAll();
    };
  }, [cleanupAll, refreshCacheStatus]);

  useEffect(() => {
    return () => {
      if (userAudioUrl) {
        URL.revokeObjectURL(userAudioUrl);
      }
    };
  }, [userAudioUrl]);

  // Analiz tamamlandığında ilk sorunlu kelimeyi otomatik vurgula
  const applyTranscriptResult = useCallback(
    (transcript: string, deviceText?: string) => {
      const currentTarget = targetRef.current;
      if (!currentTarget) return;
      const evaluated = evaluateSpokenSentence(
        currentTarget.en,
        transcript,
        currentTarget.highlight
      );
      setReport(evaluated);
      setActiveDeviceLabel(deviceText ?? null);
      const firstIssueIdx = evaluated.words.findIndex(
        (w) => w.status !== "correct"
      );
      setSelectedWordIdx(firstIssueIdx >= 0 ? firstIssueIdx : null);
      setPhase("result");
      triggerHaptic(
        evaluated.grade === "excellent" || evaluated.grade === "good"
          ? "success"
          : "tap",
        settings.haptics
      );
    },
    [settings.haptics]
  );

  // Offline Whisper modelini indirip hazırla
  const handleDownloadModel = useCallback(
    async (modelKey: WhisperModelKey) => {
      setErrorMessage(null);
      setPhase("downloading");
      setDownloadProgress({
        modelKey,
        status: "initiate",
        file: "",
        loaded: 0,
        total: 0,
        percent: 2,
      });

      try {
        const res = await preloadOfflineWhisperModel(modelKey, (prog) => {
          setDownloadProgress(prog);
        });
        await refreshCacheStatus();
        setActiveDeviceLabel(res.device === "webgpu" ? "WebGPU" : "WASM");
        setDownloadProgress(null);
        setPhase("idle");
        toast.success(
          `${getOfflineSttModelInfo(modelKey).label} çevrimdışı kullanıma hazır.`
        );
      } catch (err) {
        setDownloadProgress(null);
        setPhase("error");
        setErrorMessage(
          err instanceof Error
            ? `Model indirilemedi: ${err.message}`
            : "Çevrimdışı yapay zeka modeli indirilemedi. İnternet bağlantını kontrol edip tekrar dene."
        );
      }
    },
    [refreshCacheStatus]
  );

  const handleDeleteModel = useCallback(
    async (modelKey: WhisperModelKey) => {
      await deleteOfflineSttModel(modelKey);
      await refreshCacheStatus();
      toast.success(`${getOfflineSttModelInfo(modelKey).label} cihazdan silindi.`);
    },
    [refreshCacheStatus]
  );

  const handleSelectEngine = useCallback(
    (engine: SttEngineMode, modelKey?: WhisperModelKey) => {
      const next: SttPreferences = {
        engine,
        modelKey: modelKey ?? prefs.modelKey,
      };
      setPrefs(next);
      saveSttPreferences(next);
      setEnginePanelOpen(false);
      setErrorMessage(null);
      if (phase === "error") setPhase("idle");
      triggerHaptic("tap", settings.haptics);
    },
    [phase, prefs.modelKey, settings.haptics]
  );

  // Canlı mikrofon dalga formu başlatıcı
  const attachLiveMeter = useCallback((stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      const timeData = new Uint8Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      maxPeakDuringRecRef.current = 0;
      lowVolumeFramesRef.current = 0;

      const tick = () => {
        analyser.getByteTimeDomainData(timeData);
        analyser.getByteFrequencyData(freqData);

        let peak = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = Math.abs((timeData[i] - 128) / 128);
          if (norm > peak) peak = norm;
        }
        if (peak > maxPeakDuringRecRef.current) {
          maxPeakDuringRecRef.current = peak;
        }

        if (peak < 0.025) {
          lowVolumeFramesRef.current++;
          if (lowVolumeFramesRef.current === 85) {
            setLowVolumeHint(true);
          }
        } else {
          lowVolumeFramesRef.current = 0;
          setLowVolumeHint(false);
        }

        const bars: number[] = new Array(WAVEFORM_BAR_COUNT);
        const usableBins = Math.min(48, freqData.length);
        const step = usableBins / WAVEFORM_BAR_COUNT;
        for (let i = 0; i < WAVEFORM_BAR_COUNT; i++) {
          const bin = Math.min(freqData.length - 1, Math.floor(i * step));
          const val = freqData[bin] / 255;
          bars[i] = Math.max(0.1, Math.min(1, val * 1.15 + peak * 0.3));
        }
        setLevels(bars);
        rafIdRef.current = requestAnimationFrame(tick);
      };

      rafIdRef.current = requestAnimationFrame(tick);
    } catch {
      // Ses ölçer başlatılamazsa kayıt yine de çalışmaya devam eder.
    }
  }, []);

  // Kaydı bitir ve çevrimdışı analiz et
  const stopAndAnalyze = useCallback(() => {
    if (phase !== "recording") return;
    triggerHaptic("tap", settings.haptics);

    if (prefs.engine === "browser") {
      if (browserSessionRef.current) {
        setPhase("processing");
        browserSessionRef.current.stop();
      }
      stopRecordingHardware();
      return;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      setPhase("processing");
      recorder.stop();
    } else {
      stopRecordingHardware();
      setPhase("idle");
    }
  }, [phase, prefs.engine, settings.haptics, stopRecordingHardware]);

  // Mikrofonu aç ve kaydı başlat
  const startRecording = useCallback(async () => {
    if (!target) return;
    stopSpeech();
    stopSelfPlayback();
    setErrorMessage(null);
    setReport(null);
    setSelectedWordIdx(null);
    setInterimText("");
    setRecordingSec(0);
    cancelledRef.current = false;

    // 1) İsteğe bağlı tarayıcı motoru seçiliyse
    if (prefs.engine === "browser") {
      if (!browserSttSupported) {
        setPhase("error");
        setErrorMessage(
          "Bu tarayıcı yerleşik konuşma tanımayı desteklemiyor. Çevrimdışı Yerel YZ (Whisper) modelini kullanabilirsin."
        );
        return;
      }

      // Canlı dalga formu için mikrofon akışı almaya çalış (izin yoksa sadece tanımayı aç)
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          mediaStreamRef.current = stream;
          attachLiveMeter(stream);
        } catch {
          // SpeechRecognition kendi mikrofon iznini isteyecek
        }
      }

      let latestInterim = "";
      setPhase("recording");
      triggerHaptic("tap", settings.haptics);

      timerIdRef.current = setInterval(() => {
        setRecordingSec((s) => {
          if (s + 1 >= MAX_RECORD_SECONDS) {
            browserSessionRef.current?.stop();
            return MAX_RECORD_SECONDS;
          }
          return s + 1;
        });
      }, 1000);

      browserSessionRef.current = startBrowserSpeechRecognition(
        settings.accent,
        {
          onInterim: (txt) => {
            latestInterim = txt;
            setInterimText(txt);
          },
          onFinal: (finalTxt) => {
            if (cancelledRef.current) return;
            stopRecordingHardware();
            const merged = (finalTxt || latestInterim).trim();
            if (!merged) {
              setPhase("error");
              setErrorMessage(
                "Ses algılanmadı. Mikrofona yakın ve net şekilde İngilizce cümleyi tekrar et."
              );
              return;
            }
            applyTranscriptResult(merged, "Tarayıcı Motoru");
          },
          onError: (msg) => {
            if (cancelledRef.current) return;
            stopRecordingHardware();
            setPhase("error");
            setErrorMessage(msg);
          },
          onEnd: () => {
            browserSessionRef.current = null;
          },
        }
      );
      return;
    }

    // 2) Ana Yol: %100 Çevrimdışı Yerel YZ (Whisper ONNX)
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase("error");
      setErrorMessage(
        "Bu tarayıcı veya güvenlik bağlamı mikrofona erişimi desteklemiyor."
      );
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setPhase("error");
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setErrorMessage(
          "Mikrofon izni verilmedi. Tarayıcı adres çubuğundaki kilit/mikrofon simgesinden izin verip tekrar dene."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setErrorMessage(
          "Cihazda kullanılabilir bir mikrofon bulunamadı. Mikrofon bağlantını kontrol et."
        );
      } else {
        setErrorMessage("Mikrofon açılamadı. Başka bir uygulama mikrofonu kullanıyor olabilir.");
      }
      return;
    }

    if (cancelledRef.current) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }

    mediaStreamRef.current = stream;
    recordedChunksRef.current = [];
    attachLiveMeter(stream);

    const preferredMime =
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : typeof MediaRecorder !== "undefined" &&
            MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";

    let recorder: MediaRecorder;
    try {
      recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
    } catch {
      stopRecordingHardware();
      setPhase("error");
      setErrorMessage("Bu tarayıcı ses kaydını başlatamadı.");
      return;
    }

    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        recordedChunksRef.current.push(ev.data);
      }
    };

    recorder.onstop = async () => {
      const chunks = recordedChunksRef.current;
      recordedChunksRef.current = [];
      mediaRecorderRef.current = null;
      stopRecordingHardware();

      if (cancelledRef.current) return;

      const audioBlob = new Blob(chunks, {
        type: recorder.mimeType || "audio/webm",
      });

      if (audioBlob.size < 400) {
        setPhase("error");
        setErrorMessage("Kayıt çok kısa kaldı. Cümleyi tam söyleyip kaydı bitir.");
        return;
      }

      const nextUrl = URL.createObjectURL(audioBlob);
      setUserAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });

      try {
        setPhase("processing");
        const pcm16k = await decodeBlobTo16kMono(audioBlob);
        const normalized = trimAndNormalizePcm(pcm16k, 16000);

        if (normalized.peak < 0.005 || normalized.voicedSeconds < 0.15) {
          setPhase("error");
          setErrorMessage(
            "Kayıtta konuşma sesi duyulamadı. Mikrofonunun açık olduğundan emin olup biraz daha net söyle."
          );
          return;
        }

        const whisperRes = await transcribeWithOfflineWhisper(
          normalized.pcm,
          prefs.modelKey,
          {
            onProgress: (prog) => {
              setDownloadProgress(prog);
            },
            onTranscribing: () => {
              setDownloadProgress(null);
            },
          }
        );

        if (cancelledRef.current) return;
        await refreshCacheStatus();
        applyTranscriptResult(
          whisperRes.text,
          `${getOfflineSttModelInfo(whisperRes.modelKey).label} · ${
            whisperRes.device === "webgpu" ? "WebGPU" : "WASM"
          }`
        );
      } catch (err) {
        if (cancelledRef.current) return;
        setPhase("error");
        setErrorMessage(
          err instanceof Error
            ? `Ses çözümlenemedi: ${err.message}`
            : "Ses kaydı çözümlenirken bir sorun oluştu. Tekrar deneyebilirsin."
        );
      }
    };

    recorder.start(150);
    setPhase("recording");
    triggerHaptic("tap", settings.haptics);

    timerIdRef.current = setInterval(() => {
      setRecordingSec((s) => {
        if (s + 1 >= MAX_RECORD_SECONDS) {
          if (
            mediaRecorderRef.current &&
            mediaRecorderRef.current.state !== "inactive"
          ) {
            mediaRecorderRef.current.stop();
          }
          return MAX_RECORD_SECONDS;
        }
        return s + 1;
      });
    }, 1000);
  }, [
    applyTranscriptResult,
    attachLiveMeter,
    browserSttSupported,
    prefs.engine,
    prefs.modelKey,
    refreshCacheStatus,
    settings.accent,
    settings.haptics,
    stopRecordingHardware,
    stopSelfPlayback,
    target,
  ]);

  const handleCancelRecording = useCallback(() => {
    cancelledRef.current = true;
    if (browserSessionRef.current) {
      browserSessionRef.current.abort();
      browserSessionRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    stopRecordingHardware();
    setPhase("idle");
    setRecordingSec(0);
    setInterimText("");
  }, [stopRecordingHardware]);

  // Kullanıcının kendi kaydettiği sesi çal
  const handleToggleSelfAudio = useCallback(() => {
    if (!userAudioUrl) return;
    stopSpeech();
    if (playingSelf) {
      stopSelfPlayback();
      return;
    }
    const audio = new Audio(userAudioUrl);
    selfAudioRef.current = audio;
    setPlayingSelf(true);
    audio.onended = () => {
      setPlayingSelf(false);
      selfAudioRef.current = null;
    };
    audio.onerror = () => {
      setPlayingSelf(false);
      selfAudioRef.current = null;
    };
    void audio.play().catch(() => {
      setPlayingSelf(false);
      selfAudioRef.current = null;
    });
  }, [playingSelf, stopSelfPlayback, userAudioUrl]);

  // Analiz edilen cümlede bir kelimeye tıklayınca o kelimeyi yavaş (0.68x) telaffuz et
  const handleInspectWord = useCallback(
    (word: WordPronunciationResult) => {
      setSelectedWordIdx(word.index);
      stopSelfPlayback();
      unlockAudioPlayback();
      triggerHaptic("tap", settings.haptics);
      speakText(word.targetClean, {
        accent: settings.accent,
        rate: SLOW_SPEAK_RATE,
        engine: settings.ttsEngine,
        voice: settings.ttsVoice,
      });
    },
    [
      settings.accent,
      settings.haptics,
      settings.ttsEngine,
      settings.ttsVoice,
      stopSelfPlayback,
    ]
  );

  // Klavye kısayolları: Esc kapat, Boşluk kaydı başlat/durdur
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cleanupAll();
        onClose();
        return;
      }
      if (event.code === "Space") {
        const el = event.target as HTMLElement | null;
        if (
          el &&
          (el.tagName === "BUTTON" ||
            el.tagName === "INPUT" ||
            el.tagName === "TEXTAREA")
        ) {
          return;
        }
        event.preventDefault();
        if (phase === "recording") {
          stopAndAnalyze();
        } else if (
          (phase === "idle" || phase === "result" || phase === "error") &&
          (prefs.engine === "browser" || isWhisperReady)
        ) {
          void startRecording();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [
    cleanupAll,
    isWhisperReady,
    onClose,
    open,
    phase,
    prefs.engine,
    startRecording,
    stopAndAnalyze,
  ]);

  const inspectedWord =
    report && selectedWordIdx !== null
      ? (report.words[selectedWordIdx] ?? null)
      : null;

  return (
    <AnimatePresence>
      {open && target ? (
        <m.div
          key="grammar-speak-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4 md:bg-black/55 md:backdrop-blur-[4px]"
          onClick={() => {
            cleanupAll();
            onClose();
          }}
          role="presentation"
        >
          <m.div
            key="grammar-speak-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            data-testid="grammar-speak-modal"
            initial={{ y: 28, opacity: 0, scale: 0.985 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 22, opacity: 0, scale: 0.985 }}
            transition={SPRING_SHEET}
            onClick={(e) => e.stopPropagation()}
            className="glass-sheet flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[86dvh] sm:max-w-[640px] sm:rounded-3xl"
          >
            {/* Üst Başlık */}
            <div className="flex items-start justify-between gap-3 border-b border-border/75 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-teal-700 dark:text-teal-300">
                  <Mic className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {target.contextLabel
                      ? `${target.contextLabel} · Çevrimdışı Telaffuz`
                      : "Çevrimdışı Telaffuz Stüdyosu"}
                  </span>
                </div>
                <h2
                  id={titleId}
                  className="mt-0.5 text-[18px] leading-snug font-semibold tracking-[-0.02em] text-foreground"
                >
                  Cümleyi Tekrar Et
                </h2>
              </div>

              <button
                type="button"
                data-testid="grammar-speak-modal-close"
                onClick={() => {
                  cleanupAll();
                  onClose();
                }}
                aria-label="Telaffuz penceresini kapat"
                className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Kaydırılabilir İçerik */}
            <div className="app-scroll flex-1 space-y-3 overflow-y-auto px-5 py-3.5 sm:px-6 sm:py-4">
              {/* Hedef Cümle Kartı */}
              <div className="rounded-2xl border border-border/80 bg-card/90 p-3.5 sm:p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11.5px] font-medium text-muted-foreground">
                      Hedef İngilizce cümle
                    </div>
                    <p
                      data-testid="grammar-speak-target-en"
                      className="text-[19px] leading-[1.4] font-semibold tracking-[-0.015em] text-foreground sm:text-[20px]"
                    >
                      {target.highlight ? (
                        <HighlightedText
                          sentence={target.en}
                          highlight={target.highlight}
                        />
                      ) : (
                        target.en
                      )}
                    </p>
                    {target.tr ? (
                      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                        {target.tr}
                      </p>
                    ) : null}
                  </div>

                  <SpeakButton
                    text={target.en}
                    accent={settings.accent}
                    rate={settings.rate}
                    size="md"
                    testId="grammar-speak-reference-audio"
                    ariaLabel="Örnek cümleyi dinle"
                    title="Örneği dinle (ikinci dokunuşta yavaş)"
                    onBeforeSpeak={stopSelfPlayback}
                  />
                </div>
              </div>

              {/* Çevrimdışı Motor Seçim & Durum Şeridi (Sade, açılır-kapanır) */}
              <div className="rounded-2xl border border-border/75 bg-background/55">
                <button
                  type="button"
                  data-testid="grammar-speak-engine-toggle"
                  aria-expanded={enginePanelOpen}
                  disabled={phase === "recording" || phase === "downloading"}
                  onClick={() => setEnginePanelOpen((v) => !v)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-foreground/[0.02] disabled:opacity-60"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Cpu
                      className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 text-[12.5px]">
                      <span className="font-semibold text-foreground">
                        {prefs.engine === "whisper"
                          ? activeModelInfo.label
                          : "Tarayıcı Konuşma Motoru"}
                      </span>
                      <span
                        aria-hidden="true"
                        className="mx-1.5 text-muted-foreground/60"
                      >
                        ·
                      </span>
                      <span className="text-muted-foreground">
                        {prefs.engine === "whisper"
                          ? isWhisperReady
                            ? "Çevrimdışı hazır"
                            : `~${activeModelInfo.approxMb} MB tek seferlik indirme`
                          : "İndirmesiz yedek"}
                      </span>
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
                      enginePanelOpen && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {enginePanelOpen ? (
                    <m.div
                      key="engine-panel"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="overflow-hidden border-t border-border/70"
                    >
                      <div
                        data-testid="grammar-speak-engine-panel"
                        className="space-y-2 p-3"
                      >
                        {OFFLINE_STT_MODELS.map((model) => {
                          const cached = cacheMap[model.id];
                          const isSelected =
                            prefs.engine === "whisper" &&
                            prefs.modelKey === model.id;
                          return (
                            <div
                              key={model.id}
                              className={cn(
                                "flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors",
                                isSelected
                                  ? "border-teal-600/45 bg-teal-600/[0.06] dark:border-teal-400/40 dark:bg-teal-400/[0.08]"
                                  : "border-border/70 bg-card/70"
                              )}
                            >
                              <button
                                type="button"
                                data-testid={`stt-select-${model.id}`}
                                onClick={() =>
                                  handleSelectEngine("whisper", model.id)
                                }
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] font-semibold text-foreground">
                                  <span>{model.label}</span>
                                  <span className="font-mono text-[11px] font-normal text-muted-foreground tabular-nums">
                                    {cached.downloaded && cached.cachedBytes > 0
                                      ? `${formatMb(cached.cachedBytes)} · indirildi`
                                      : `~${model.approxMb} MB`}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
                                  {model.descriptionTr}
                                </p>
                              </button>

                              <div className="flex shrink-0 items-center gap-1.5">
                                {cached.downloaded ? (
                                  <button
                                    type="button"
                                    aria-label={`${model.label} modelini cihazdan sil`}
                                    onClick={() => handleDeleteModel(model.id)}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                                  >
                                    <Trash2
                                      className="h-4 w-4"
                                      aria-hidden="true"
                                    />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    data-testid={`stt-download-${model.id}`}
                                    onClick={() => {
                                      handleSelectEngine("whisper", model.id);
                                      void handleDownloadModel(model.id);
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-secondary px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-foreground/12"
                                  >
                                    <Download
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>İndir</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {browserSttSupported ? (
                          <button
                            type="button"
                            data-testid="stt-select-browser"
                            onClick={() => handleSelectEngine("browser")}
                            className={cn(
                              "flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors",
                              prefs.engine === "browser"
                                ? "border-teal-600/45 bg-teal-600/[0.06] dark:border-teal-400/40 dark:bg-teal-400/[0.08]"
                                : "border-border/70 bg-card/70 hover:border-foreground/25"
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-foreground">
                                Tarayıcı Konuşma Motoru (Yedek)
                              </div>
                              <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">
                                İndirme gerektirmez, ancak bazı tarayıcılarda
                                internet bağlantısına ihtiyaç duyabilir. %100
                                çevrimdışı doğruluk için Whisper önerilir.
                              </p>
                            </div>
                          </button>
                        ) : null}
                      </div>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* İNDİRME AŞAMASI */}
              {phase === "downloading" ? (
                <div
                  data-testid="grammar-speak-downloading"
                  className="space-y-3 rounded-2xl border border-border/80 bg-card/90 p-5 text-center"
                >
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-teal-600/12 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300">
                    <Loader2
                      className="h-5 w-5 animate-spin"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[14.5px] font-semibold text-foreground">
                      {activeModelInfo.label} cihazına indiriliyor…
                    </p>
                    <p className="font-mono text-[12px] text-muted-foreground tabular-nums">
                      %{downloadProgress?.percent ?? 0}
                      {downloadProgress && downloadProgress.total > 0
                        ? ` · ${formatMb(downloadProgress.loaded)} / ${formatMb(downloadProgress.total)}`
                        : ""}
                    </p>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                    <div
                      className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-200 dark:bg-teal-400"
                      style={{
                        transform: `scaleX(${Math.max(
                          0.03,
                          (downloadProgress?.percent ?? 2) / 100
                        )})`,
                      }}
                    />
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    Tek seferlik indirme — tamamlandığında internet kapalıyken
                    bile anında çalışır.
                  </p>
                </div>
              ) : null}

              {/* BEKLEME (HAZIR) AŞAMASI */}
              {phase === "idle" ? (
                <div
                  data-testid="grammar-speak-idle"
                  className="flex flex-col items-center gap-3.5 rounded-2xl border border-border/80 bg-card/85 px-5 py-7 text-center"
                >
                  {prefs.engine === "whisper" && !isWhisperReady ? (
                    <>
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-teal-600/12 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300">
                        <Download className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="max-w-md space-y-1">
                        <p className="text-[15px] font-semibold text-foreground">
                          Çevrimdışı Yapay Zeka Modelini Hazırla
                        </p>
                        <p className="text-[13px] leading-relaxed text-muted-foreground">
                          {activeModelInfo.label} (~{activeModelInfo.approxMb}{" "}
                          MB) tarayıcına bir kez indirilir. Ardından tüm gramer
                          cümlelerini internetsiz, yüksek doğrulukla analiz
                          edebilirsin.
                        </p>
                      </div>
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        transition={SPRING_BUTTON}
                        data-testid="grammar-speak-prepare-model-btn"
                        onClick={() => void handleDownloadModel(prefs.modelKey)}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-primary px-6 text-[14px] font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-92"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>
                          Çevrimdışı Modeli İndir (~{activeModelInfo.approxMb}{" "}
                          MB)
                        </span>
                      </m.button>
                      {browserSttSupported ? (
                        <button
                          type="button"
                          data-testid="grammar-speak-use-browser-quick"
                          onClick={() => handleSelectEngine("browser")}
                          className="text-[12.5px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                          İndirmeden tarayıcı mikrofonuyla hemen dene
                        </button>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        transition={SPRING_BUTTON}
                        data-testid="grammar-speak-record-btn"
                        onClick={() => void startRecording()}
                        aria-label="Mikrofonu aç ve İngilizce cümleyi söyle"
                        className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-opacity hover:opacity-92 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                      >
                        <Mic className="h-7 w-7" aria-hidden="true" />
                      </m.button>
                      <div className="space-y-1">
                        <p className="text-[15px] font-semibold text-foreground">
                          Mikrofona dokun ve cümleyi İngilizce söyle
                        </p>
                        <p className="text-[12.5px] text-muted-foreground">
                          Önce hoparlörden dinleyip ardından kendi sesinle
                          tekrar edebilirsin.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              ) : null}

              {/* KAYIT AŞAMASI */}
              {phase === "recording" ? (
                <div
                  data-testid="grammar-speak-recording"
                  className="flex flex-col items-center gap-4 rounded-2xl border border-teal-600/35 bg-teal-600/[0.04] px-5 py-6 text-center dark:border-teal-400/35 dark:bg-teal-400/[0.06]"
                >
                  <div className="flex items-center gap-2 font-mono text-[12px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                    <span>Dinleniyor</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {formatTimer(recordingSec)} /{" "}
                      {formatTimer(MAX_RECORD_SECONDS)}
                    </span>
                  </div>

                  {/* Gerçek zamanlı Web Audio 24 çubuklu ses dalgası */}
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-full max-w-[320px] items-center justify-center gap-1"
                  >
                    {levels.map((lvl, idx) => (
                      <span
                        key={idx}
                        className="h-full w-1.5 origin-center rounded-full bg-teal-600/80 transition-transform duration-75 dark:bg-teal-400/85"
                        style={{ transform: `scaleY(${lvl})` }}
                      />
                    ))}
                  </div>

                  {interimText ? (
                    <p className="max-w-md text-[13.5px] italic text-foreground/85">
                      “{interimText}”
                    </p>
                  ) : lowVolumeHint ? (
                    <p className="text-[12.5px] text-amber-800 dark:text-amber-300">
                      Ses seviyesi düşük görünüyor — mikrofona biraz daha
                      yaklaş.
                    </p>
                  ) : (
                    <p className="text-[12.5px] text-muted-foreground">
                      Cümleyi tamamladığında aşağıdaki düğmeye dokun.
                    </p>
                  )}

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleCancelRecording}
                      className="inline-flex min-h-[44px] items-center rounded-xl border border-border bg-card px-4 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      İptal
                    </button>
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BUTTON}
                      data-testid="grammar-speak-stop-btn"
                      onClick={stopAndAnalyze}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-rose-600 px-5 text-[13.5px] font-semibold text-white shadow-xs transition-opacity hover:opacity-92"
                    >
                      <Square
                        className="h-3.5 w-3.5 fill-current"
                        aria-hidden="true"
                      />
                      <span>Kaydı Bitir ve Analiz Et</span>
                    </m.button>
                  </div>
                </div>
              ) : null}

              {/* ÇÖZÜMLEME AŞAMASI */}
              {phase === "processing" ? (
                <div
                  data-testid="grammar-speak-processing"
                  className="flex flex-col items-center gap-3 rounded-2xl border border-border/80 bg-card/90 px-5 py-8 text-center"
                >
                  <Loader2
                    className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-300"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="text-[14.5px] font-semibold text-foreground">
                      {downloadProgress
                        ? `${activeModelInfo.label} hazırlanıyor (%${downloadProgress.percent})…`
                        : "Konuşman çevrimdışı analiz ediliyor…"}
                    </p>
                    <p className="text-[12.5px] text-muted-foreground">
                      Her kelime hedef cümleyle ses ve ek düzeyinde
                      karşılaştırılıyor.
                    </p>
                  </div>
                </div>
              ) : null}

              {/* HATA AŞAMASI */}
              {phase === "error" && errorMessage ? (
                <div
                  data-testid="grammar-speak-error"
                  className="space-y-3 rounded-2xl border border-rose-500/35 bg-rose-500/[0.06] p-4 sm:p-5"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                      aria-hidden="true"
                    />
                    <p className="text-[13.5px] leading-relaxed text-foreground">
                      {errorMessage}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="grammar-speak-error-retry"
                      onClick={() => {
                        setErrorMessage(null);
                        setPhase("idle");
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tekrar Dene</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* KELİME KELİME ANALİZ SONUCU */}
              {phase === "result" && report ? (
                <div
                  data-testid="grammar-speak-result"
                  className="space-y-3"
                >
                  {/* Skor ve Özet Satırı */}
                  <div className="rounded-2xl border border-border/80 bg-card/95 p-3.5 sm:p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="text-[15.5px] font-semibold text-foreground">
                          {report.headlineTr}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                          <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Net {report.counts.correct}</span>
                          </span>
                          {report.counts.unclear > 0 ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                                <AlertCircle
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                <span>Zayıf {report.counts.unclear}</span>
                              </span>
                            </>
                          ) : null}
                          {report.counts.wrong > 0 ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                                <X className="h-3 w-3" aria-hidden="true" />
                                <span>Yanlış {report.counts.wrong}</span>
                              </span>
                            </>
                          ) : null}
                          {report.counts.missing > 0 ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Minus className="h-3 w-3" aria-hidden="true" />
                                <span>Atlanan {report.counts.missing}</span>
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>

                      <div
                        data-testid="grammar-speak-score"
                        className={cn(
                          "shrink-0 font-mono text-[26px] leading-none font-bold tabular-nums",
                          report.grade === "excellent"
                            ? "text-teal-700 dark:text-teal-300"
                            : report.grade === "good"
                              ? "text-foreground"
                              : report.grade === "fair"
                                ? "text-amber-700 dark:text-amber-300"
                                : "text-rose-700 dark:text-rose-300"
                        )}
                      >
                        %{report.score}
                      </div>
                    </div>

                    {/* Etkileşimli Kelime Kelime Harita */}
                    <div className="mt-3.5 border-t border-border/70 pt-3.5">
                      <div className="mb-2.5 flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                        <span className="min-w-0">
                          Kelime kelime analiz (dinlemek için dokun)
                        </span>
                        {report.grammarFocusMatched !== null ? (
                          <span
                            className={cn(
                              "shrink-0 whitespace-nowrap font-medium",
                              report.grammarFocusMatched
                                ? "text-teal-700 dark:text-teal-300"
                                : "text-amber-800 dark:text-amber-300"
                            )}
                          >
                            {report.grammarFocusMatched
                              ? "Gramer odağı net"
                              : "Gramer odağını tekrar dene"}
                          </span>
                        ) : null}
                      </div>

                      <div
                        data-testid="grammar-speak-word-list"
                        className="flex flex-wrap gap-1.5"
                      >
                        {report.words.map((word) => {
                          const meta = getWordStatusMeta(word.status);
                          const isSelected = selectedWordIdx === word.index;
                          return (
                            <button
                              key={`${word.index}-${word.targetClean}`}
                              type="button"
                              data-testid={`speak-word-${word.index}`}
                              data-word-status={word.status}
                              onClick={() => handleInspectWord(word)}
                              aria-label={`${word.targetDisplay} — ${meta.labelTr}${word.spokenDisplay && word.status !== "correct" ? `, algılanan: ${word.spokenDisplay}` : ""}`}
                              className={cn(
                                "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[14.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                meta.chipClass,
                                word.inGrammarFocus &&
                                  "underline decoration-teal-600/60 decoration-2 underline-offset-4 dark:decoration-teal-400/60",
                                isSelected && "ring-2 ring-foreground/45"
                              )}
                            >
                              {word.status === "correct" ? (
                                <Check
                                  className="h-3.5 w-3.5 shrink-0 text-teal-700 dark:text-teal-300"
                                  aria-hidden="true"
                                />
                              ) : word.status === "unclear" ? (
                                <AlertCircle
                                  className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300"
                                  aria-hidden="true"
                                />
                              ) : word.status === "wrong" ? (
                                <X
                                  className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Minus
                                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{word.targetDisplay}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Seçili Kelime Detay Kartı */}
                      {inspectedWord ? (
                        <div
                          data-testid="grammar-speak-word-inspector"
                          className="mt-3 rounded-xl border border-border/80 bg-background/70 p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12.5px]">
                                <span className="font-semibold text-foreground">
                                  “{inspectedWord.targetDisplay}”
                                </span>
                                <span
                                  className={cn(
                                    "font-medium",
                                    getWordStatusMeta(inspectedWord.status)
                                      .badgeClass
                                  )}
                                >
                                  {getWordStatusMeta(inspectedWord.status)
                                    .labelTr}
                                </span>
                                {inspectedWord.spokenDisplay &&
                                inspectedWord.status !== "correct" ? (
                                  <span className="text-muted-foreground">
                                    Algılanan: “{inspectedWord.spokenDisplay}”
                                  </span>
                                ) : null}
                              </div>
                              <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                                {inspectedWord.tipTr ??
                                  "Bu kelime net ve doğru şekilde algılandı. Yavaş telaffuzunu tekrar dinlemek için üzerine dokunabilirsin."}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleInspectWord(inspectedWord)}
                              aria-label={`${inspectedWord.targetClean} kelimesini yavaş dinle`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground transition-colors hover:bg-foreground/12"
                            >
                              <Volume2
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {/* Fazladan söylenen kelimeler */}
                      {report.extraWords.length > 0 ? (
                        <p
                          data-testid="grammar-speak-extra-words"
                          className="mt-3 text-[12.5px] text-amber-800 dark:text-amber-300"
                        >
                          <span className="font-semibold">
                            Fazladan algılanan:{" "}
                          </span>
                          {report.extraWords.map((w) => `“${w}”`).join(", ")}
                        </p>
                      ) : null}
                    </div>

                    {/* Algılanan Ham Metin (Şeffaflık) */}
                    <div className="mt-3.5 border-t border-border/70 pt-3">
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Algılanan cümle:{" "}
                        </span>
                        <span data-testid="grammar-speak-transcript">
                          {report.spokenTranscript
                            ? `“${report.spokenTranscript}”`
                            : "—"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Öğretmen Değerlendirmesi (Modern Nüans Kutusu) */}
                  <GrammarInsightCallout
                    variant={
                      report.grade === "excellent" ? "rule" : "nuance"
                    }
                    label={
                      report.grade === "excellent"
                        ? "Harika Ritim"
                        : "Telaffuz İpucu"
                    }
                    text={report.summaryTipTr}
                  />
                </div>
              ) : null}
            </div>

            {/* Sabit Alt Çubuk — Sonuç aşamasında Tekrar Söyle & Kendi Sesin her zaman erişilebilir */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/75 bg-background/75 px-5 py-3 sm:px-6">
              {phase === "result" && report ? (
                <>
                  <div className="flex items-center gap-2">
                    {userAudioUrl ? (
                      <button
                        type="button"
                        data-testid="grammar-speak-play-self"
                        onClick={handleToggleSelfAudio}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground/30"
                      >
                        {playingSelf ? (
                          <Square
                            className="h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                        ) : (
                          <Play
                            className="h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {playingSelf ? "Durdur" : "Kendi Sesini Dinle"}
                        </span>
                      </button>
                    ) : (
                      <span className="hidden truncate text-[11.5px] text-muted-foreground sm:inline">
                        {activeDeviceLabel
                          ? `Analiz: ${activeDeviceLabel} · cihaz içi`
                          : "Ses cihazda işlenir"}
                      </span>
                    )}
                  </div>

                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        cleanupAll();
                        onClose();
                      }}
                      className="inline-flex min-h-[42px] shrink-0 items-center rounded-xl bg-secondary px-3.5 text-[13px] font-semibold text-foreground transition-colors hover:bg-foreground/12"
                    >
                      Kapat
                    </button>
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_BUTTON}
                      data-testid="grammar-speak-retry-btn"
                      onClick={() => void startRecording()}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-92"
                    >
                      <Mic className="h-4 w-4" aria-hidden="true" />
                      <span>Tekrar Söyle</span>
                    </m.button>
                  </div>
                </>
              ) : (
                <>
                  <span className="truncate text-[11.5px] text-muted-foreground">
                    {activeDeviceLabel
                      ? `Analiz: ${activeDeviceLabel} · ses cihazda işlenir`
                      : "Ses verisi dış sunucuya gönderilmez · cihaz içi analiz"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      cleanupAll();
                      onClose();
                    }}
                    className="inline-flex min-h-[38px] shrink-0 items-center rounded-xl bg-secondary px-4 text-[13px] font-semibold text-foreground transition-colors hover:bg-foreground/12"
                  >
                    Kapat
                  </button>
                </>
              )}
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
