"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Cpu,
  Download,
  Keyboard,
  Lightbulb,
  Loader2,
  Mic,
  Minus,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  loadInteractiveLabsProgress,
  markInteractiveLabItemSolved,
  subscribeInteractiveLabsProgress,
} from "@/lib/ingilizce/grammar-interactive-storage";
import {
  GRAMMAR_LEVEL_IDS,
  type GrammarLevelId,
} from "@/lib/ingilizce/grammar-types";
import {
  evaluateVoiceReflexAttempt,
  filterVoiceReflexDrills,
  VOICE_REFLEX_CATEGORIES,
  type VoiceReflexCategory,
  type VoiceReflexEvaluation,
} from "@/lib/ingilizce/grammar-voice-reflex";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import {
  decodeBlobTo16kMono,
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
import type { WordPronunciationResult } from "@/lib/ingilizce/pronunciation-evaluator";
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
import {
  LabHeader,
  LabRevealBlock,
  LabStageTransition,
} from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";

type CapturePhase =
  | "idle"
  | "downloading"
  | "recording"
  | "processing"
  | "result"
  | "error";

const WAVEFORM_BAR_COUNT = 22;
const MAX_RECORD_SECONDS = 20;

function formatTimer(sec: number): string {
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

export interface LabVoiceReflexProps {
  settings: EnglishSettings;
  onBack: () => void;
}

export const LabVoiceReflex = memo(function LabVoiceReflex({
  settings,
  onBack,
}: LabVoiceReflexProps) {
  const [selectedLevel, setSelectedLevel] = useState<GrammarLevelId | "ALL">(
    "ALL"
  );
  const [selectedCategory, setSelectedCategory] = useState<
    VoiceReflexCategory | "ALL"
  >("ALL");
  const [drillIdx, setDrillIdx] = useState(0);
  const [navDir, setNavDir] = useState<1 | -1 | 0>(0);
  const [solvedIds, setSolvedIds] = useState<Record<string, boolean>>(
    () => loadInteractiveLabsProgress().voiceReflex
  );
  const [showHint, setShowHint] = useState(false);

  // Mikrofon vs sessiz ortam klavye modu
  const [typeMode, setTypeMode] = useState(false);
  const [typedDraft, setTypedDraft] = useState("");

  // Offline Whisper STT durumu
  const [prefs, setPrefs] = useState<SttPreferences>(() => loadSttPreferences());
  const [engineOpen, setEngineOpen] = useState(false);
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

  const [phase, setPhase] = useState<CapturePhase>("idle");
  const [downloadProgress, setDownloadProgress] =
    useState<SttDownloadProgress | null>(null);
  const [recordingSec, setRecordingSec] = useState(0);
  const [levels, setLevels] = useState<number[]>(() =>
    new Array(WAVEFORM_BAR_COUNT).fill(0.14)
  );
  const [interimText, setInterimText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [evaluation, setEvaluation] = useState<VoiceReflexEvaluation | null>(
    null
  );
  const [selectedWordIdx, setSelectedWordIdx] = useState<number | null>(null);
  const [userAudioUrl, setUserAudioUrl] = useState<string | null>(null);
  const [playingSelf, setPlayingSelf] = useState(false);

  // Refs for clean teardown
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const browserSessionRef = useRef<BrowserSpeechSession | null>(null);
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const cancelledRef = useRef(false);

  const drills = useMemo(
    () => filterVoiceReflexDrills(selectedLevel, selectedCategory),
    [selectedLevel, selectedCategory]
  );

  const safeIdx = drills.length > 0 ? drillIdx % drills.length : 0;
  const activeDrill = drills[safeIdx] ?? null;
  const activeDrillRef = useRef(activeDrill);
  activeDrillRef.current = activeDrill;

  const browserSttSupported = useMemo(
    () => isBrowserSpeechRecognitionSupported(),
    []
  );
  const activeModelInfo = useMemo(
    () => getOfflineSttModelInfo(prefs.modelKey),
    [prefs.modelKey]
  );
  const isWhisperReady =
    cacheMap[prefs.modelKey].downloaded ||
    isOfflineWhisperLoaded(prefs.modelKey);

  const refreshCache = useCallback(async () => {
    const status = await inspectOfflineSttCache();
    setCacheMap(status);
  }, []);

  useEffect(() => {
    void refreshCache();
  }, [refreshCache]);

  useEffect(() => {
    setSolvedIds(loadInteractiveLabsProgress().voiceReflex);
    return subscribeInteractiveLabsProgress(() => {
      setSolvedIds(loadInteractiveLabsProgress().voiceReflex);
    });
  }, []);

  const stopHardware = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    setLevels(new Array(WAVEFORM_BAR_COUNT).fill(0.14));
  }, []);

  const stopSelfAudio = useCallback(() => {
    if (selfAudioRef.current) {
      selfAudioRef.current.pause();
      selfAudioRef.current.currentTime = 0;
      selfAudioRef.current = null;
    }
    setPlayingSelf(false);
  }, []);

  const resetAttempt = useCallback(() => {
    cancelledRef.current = true;
    stopSpeech();
    stopSelfAudio();
    if (browserSessionRef.current) {
      browserSessionRef.current.abort();
      browserSessionRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    chunksRef.current = [];
    stopHardware();
    setPhase("idle");
    setEvaluation(null);
    setSelectedWordIdx(null);
    setErrorMessage(null);
    setInterimText("");
    setRecordingSec(0);
    setTypedDraft("");
    setShowHint(false);
    setUserAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [stopHardware, stopSelfAudio]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopSpeech();
      stopSelfAudio();
      browserSessionRef.current?.abort();
      stopHardware();
    };
  }, [stopHardware, stopSelfAudio]);

  const applyEvaluation = useCallback(
    (transcript: string) => {
      const drill = activeDrillRef.current;
      if (!drill) return;
      const res = evaluateVoiceReflexAttempt(drill, transcript);
      setEvaluation(res);
      const firstIssue = res.pronunciation.words.findIndex(
        (w) => w.status !== "correct"
      );
      setSelectedWordIdx(firstIssue >= 0 ? firstIssue : null);
      setPhase("result");

      if (res.grammarPassed) {
        const nextSnap = markInteractiveLabItemSolved("voiceReflex", drill.id);
        setSolvedIds(nextSnap.voiceReflex);
        triggerHaptic("success", settings.haptics);
      } else {
        triggerHaptic("tap", settings.haptics);
      }
    },
    [settings.haptics]
  );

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
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      const freq = new Uint8Array(analyser.frequencyBinCount);
      const time = new Uint8Array(analyser.fftSize);

      const tick = () => {
        analyser.getByteFrequencyData(freq);
        analyser.getByteTimeDomainData(time);
        let peak = 0;
        for (let i = 0; i < time.length; i++) {
          const norm = Math.abs((time[i] - 128) / 128);
          if (norm > peak) peak = norm;
        }
        const bars: number[] = new Array(WAVEFORM_BAR_COUNT);
        const usable = Math.min(44, freq.length);
        const step = usable / WAVEFORM_BAR_COUNT;
        for (let i = 0; i < WAVEFORM_BAR_COUNT; i++) {
          const bin = Math.min(freq.length - 1, Math.floor(i * step));
          bars[i] = Math.max(0.12, Math.min(1, (freq[bin] / 255) * 1.15 + peak * 0.3));
        }
        setLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // ignore meter error
    }
  }, []);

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
        await preloadOfflineWhisperModel(modelKey, (p) =>
          setDownloadProgress(p)
        );
        await refreshCache();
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
            : "Çevrimdışı model indirilemedi."
        );
      }
    },
    [refreshCache]
  );

  const handleSelectEngine = useCallback(
    (engine: SttEngineMode, modelKey?: WhisperModelKey) => {
      const next: SttPreferences = {
        engine,
        modelKey: modelKey ?? prefs.modelKey,
      };
      setPrefs(next);
      saveSttPreferences(next);
      setEngineOpen(false);
      setErrorMessage(null);
      if (phase === "error") setPhase("idle");
      triggerHaptic("tap", settings.haptics);
    },
    [phase, prefs.modelKey, settings.haptics]
  );

  const stopAndAnalyze = useCallback(() => {
    if (phase !== "recording") return;
    triggerHaptic("tap", settings.haptics);
    if (prefs.engine === "browser") {
      if (browserSessionRef.current) {
        setPhase("processing");
        browserSessionRef.current.stop();
      }
      stopHardware();
      return;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      setPhase("processing");
      rec.stop();
    } else {
      stopHardware();
      setPhase("idle");
    }
  }, [phase, prefs.engine, settings.haptics, stopHardware]);

  const startRecording = useCallback(async () => {
    if (!activeDrillRef.current) return;
    stopSpeech();
    stopSelfAudio();
    setErrorMessage(null);
    setEvaluation(null);
    setSelectedWordIdx(null);
    setInterimText("");
    setRecordingSec(0);
    cancelledRef.current = false;

    if (prefs.engine === "browser") {
      if (!browserSttSupported) {
        setPhase("error");
        setErrorMessage(
          "Tarayıcı konuşma motoru bu cihazda desteklenmiyor. Whisper modelini veya klavye modunu kullan."
        );
        return;
      }

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
          });
          streamRef.current = stream;
          attachLiveMeter(stream);
        } catch {
          // SpeechRecognition handles mic prompt itself
        }
      }

      let latest = "";
      setPhase("recording");
      triggerHaptic("tap", settings.haptics);

      timerRef.current = setInterval(() => {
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
            latest = txt;
            setInterimText(txt);
          },
          onFinal: (finalTxt) => {
            if (cancelledRef.current) return;
            stopHardware();
            const merged = (finalTxt || latest).trim();
            if (!merged) {
              setPhase("error");
              setErrorMessage(
                "Konuşma algılanmadı. Mikrofona yakın ve net şekilde İngilizce cümleyi söyle."
              );
              return;
            }
            applyEvaluation(merged);
          },
          onError: (msg) => {
            if (cancelledRef.current) return;
            stopHardware();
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

    // %100 Çevrimdışı Whisper ONNX yolu
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase("error");
      setErrorMessage(
        "Bu tarayıcı bağlamı mikrofon erişimini desteklemiyor. 'Sessiz ortamda yaz' seçeneğini kullanabilirsin."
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
      setErrorMessage(
        name === "NotAllowedError" || name === "PermissionDeniedError"
          ? "Mikrofon izni verilmedi. Adres çubuğundan izin verip tekrar dene ya da klavye modunu kullan."
          : "Mikrofon açılamadı. Bağlantıyı kontrol et ya da klavye modunu kullan."
      );
      return;
    }

    if (cancelledRef.current) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    attachLiveMeter(stream);

    const mime =
      typeof MediaRecorder !== "undefined" &&
      MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : typeof MediaRecorder !== "undefined" &&
            MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";

    let rec: MediaRecorder;
    try {
      rec = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
    } catch {
      stopHardware();
      setPhase("error");
      setErrorMessage("Ses kaydı başlatılamadı.");
      return;
    }

    recorderRef.current = rec;
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
    };

    rec.onstop = async () => {
      const blobs = chunksRef.current;
      chunksRef.current = [];
      recorderRef.current = null;
      stopHardware();
      if (cancelledRef.current) return;

      const audioBlob = new Blob(blobs, { type: rec.mimeType || "audio/webm" });
      if (audioBlob.size < 400) {
        setPhase("error");
        setErrorMessage("Kayıt çok kısa kaldı. Cümleyi tam söyleyip kaydı durdur.");
        return;
      }

      const nextUrl = URL.createObjectURL(audioBlob);
      setUserAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });

      try {
        setPhase("processing");
        const pcm = await decodeBlobTo16kMono(audioBlob);
        const norm = trimAndNormalizePcm(pcm, 16000);
        if (norm.peak < 0.005 || norm.voicedSeconds < 0.15) {
          setPhase("error");
          setErrorMessage(
            "Kayıtta konuşma sesi duyulamadı. Biraz daha yüksek ve net söyle."
          );
          return;
        }
        const out = await transcribeWithOfflineWhisper(
          norm.pcm,
          prefs.modelKey,
          {
            onProgress: (p) => setDownloadProgress(p),
            onTranscribing: () => setDownloadProgress(null),
          }
        );
        if (cancelledRef.current) return;
        await refreshCache();
        applyEvaluation(out.text);
      } catch (err) {
        if (cancelledRef.current) return;
        setPhase("error");
        setErrorMessage(
          err instanceof Error
            ? `Ses çözümlenemedi: ${err.message}`
            : "Ses kaydı çözümlenemedi."
        );
      }
    };

    rec.start(150);
    setPhase("recording");
    triggerHaptic("tap", settings.haptics);

    timerRef.current = setInterval(() => {
      setRecordingSec((s) => {
        if (s + 1 >= MAX_RECORD_SECONDS) {
          if (recorderRef.current && recorderRef.current.state !== "inactive") {
            recorderRef.current.stop();
          }
          return MAX_RECORD_SECONDS;
        }
        return s + 1;
      });
    }, 1000);
  }, [
    applyEvaluation,
    attachLiveMeter,
    browserSttSupported,
    prefs.engine,
    prefs.modelKey,
    refreshCache,
    settings.accent,
    settings.haptics,
    stopHardware,
    stopSelfAudio,
  ]);

  const handleToggleSelfAudio = useCallback(() => {
    if (!userAudioUrl) return;
    stopSpeech();
    if (playingSelf) {
      stopSelfAudio();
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
  }, [playingSelf, stopSelfAudio, userAudioUrl]);

  const handleInspectWord = useCallback(
    (word: WordPronunciationResult) => {
      setSelectedWordIdx(word.index);
      stopSelfAudio();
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
      stopSelfAudio,
    ]
  );

  const handleSubmitTyped = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!typedDraft.trim()) return;
      triggerHaptic("tap", settings.haptics);
      applyEvaluation(typedDraft.trim());
    },
    [applyEvaluation, settings.haptics, typedDraft]
  );

  const goToDrill = useCallback(
    (nextIndex: number, dir: 1 | -1 | 0 = 0) => {
      resetAttempt();
      setNavDir(dir);
      setDrillIdx(nextIndex);
    },
    [resetAttempt]
  );

  const solvedCount = useMemo(
    () => drills.filter((d) => solvedIds[d.id]).length,
    [drills, solvedIds]
  );

  const inspectedWord =
    evaluation && selectedWordIdx !== null
      ? (evaluation.pronunciation.words[selectedWordIdx] ?? null)
      : null;

  return (
    <div
      data-testid="lab-voice-reflex"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="01"
        compactKicker="Çevrimdışı Whisper"
        fullKicker="Çevrimdışı Whisper · Sözlü Dönüşüm"
        title="Sesli Gramer Refleksi"
        maxWidthClass="max-w-[920px]"
        onBack={() => {
          resetAttempt();
          onBack();
        }}
        rightSlot={
          <div className="font-mono text-[12px] text-muted-foreground tabular-nums">
            {drills.length > 0 ? `${safeIdx + 1} / ${drills.length}` : "0 / 0"}{" "}
            ·{" "}
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {solvedCount} geçildi
            </span>
          </div>
        }
      />

      {/* Kaydırılabilir İçerik */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-12">
        <div className="mx-auto w-full max-w-[820px] space-y-4">
          {/* Filtre Şeridi (Seviye + Kategori) */}
          <div className="space-y-2">
            <div
              role="group"
              aria-label="Seviye filtresi"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:pr-0 sm:[mask-image:none]"
            >
              {(["ALL", ...GRAMMAR_LEVEL_IDS] as const).map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    data-testid={`vr-level-${lvl}`}
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic("tap", settings.haptics);
                      setSelectedLevel(lvl);
                      goToDrill(0);
                    }}
                    className={cn(
                      "min-h-[36px] shrink-0 rounded-xl border px-3 font-mono text-xs font-medium whitespace-nowrap transition-colors",
                      active
                        ? "border-foreground bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {lvl === "ALL" ? "Tümü" : lvl}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Refleks kategorisi"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:pr-0 sm:[mask-image:none]"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "ALL"}
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  setSelectedCategory("ALL");
                  goToDrill(0);
                }}
                className={cn(
                  "min-h-[34px] shrink-0 rounded-lg px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                  selectedCategory === "ALL"
                    ? "bg-teal-600/12 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200"
                    : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                )}
              >
                Tüm Refleksler
              </button>
              {VOICE_REFLEX_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`vr-cat-${cat.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic("tap", settings.haptics);
                      setSelectedCategory(cat.id);
                      goToDrill(0);
                    }}
                    className={cn(
                      "min-h-[34px] shrink-0 rounded-lg px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-teal-600/12 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200"
                        : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                    )}
                  >
                    {cat.labelTr}
                  </button>
                );
              })}
            </div>
          </div>

          {!activeDrill ? (
            <div className="glass-card rounded-2xl p-6 text-center">
              <p className="text-[14px] text-muted-foreground">
                Bu seviye ve kategori birleşiminde görev yok. Filtreyi “Tümü” yap.
              </p>
            </div>
          ) : (
            <>
              {/* 1. GÖREV KARTI: Başlangıç Cümlesi + Dönüşüm Talimatı */}
              <LabStageTransition stageKey={activeDrill.id} direction={navDir}>
              <div className="glass-card rounded-2xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
                      <span>
                        {activeDrill.level} ·{" "}
                        {
                          VOICE_REFLEX_CATEGORIES.find(
                            (c) => c.id === activeDrill.category
                          )?.labelTr
                        }
                      </span>
                      {solvedIds[activeDrill.id] ? (
                        <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300">
                          · <Check className="h-3 w-3" aria-hidden="true" />
                          Tamamlandı
                        </span>
                      ) : null}
                    </div>
                    <p
                      data-testid="vr-source-en"
                      className="text-[20px] leading-snug font-semibold tracking-[-0.02em] text-foreground sm:text-[22px]"
                    >
                      {activeDrill.sourceEn}
                    </p>
                    <p className="text-[13.5px] text-muted-foreground">
                      {activeDrill.sourceTr}
                    </p>
                  </div>

                  <SpeakButton
                    text={activeDrill.sourceEn}
                    accent={settings.accent}
                    rate={settings.rate}
                    size="md"
                    testId="vr-source-speak"
                    ariaLabel="Başlangıç cümlesini dinle"
                  />
                </div>

                {/* Dönüşüm Talimat Şeridi */}
                <div className="mt-4 flex flex-col gap-3 border-t border-border/75 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <div className="text-[11.5px] font-medium text-teal-700 dark:text-teal-300">
                      Sesli Dönüşüm Görevi
                    </div>
                    <p
                      data-testid="vr-instruction"
                      className="text-[15.5px] font-semibold text-foreground"
                    >
                      {activeDrill.instructionTr}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="vr-hint-btn"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        setShowHint((v) => !v);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/30"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showHint ? "İpucunu Gizle" : "İpucu"}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="vr-mode-toggle"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        setTypeMode((v) => !v);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/30"
                    >
                      {typeMode ? (
                        <>
                          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Mikrofon</span>
                        </>
                      ) : (
                        <>
                          <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Yazarak</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {showHint ? (
                    <m.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      data-testid="vr-hint-box"
                      className="mt-3 rounded-xl border border-border/75 bg-background/70 px-3.5 py-2.5 text-[13px] text-muted-foreground"
                    >
                      <span className="font-semibold text-foreground">
                        Yapı parçaları:{" "}
                      </span>
                      {activeDrill.hintChunks.join("  →  ")}
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </div>
              </LabStageTransition>

              {/* 2. CEVAPLAMA ALANI (Mikrofon / Whisper veya Sessiz Yazma) */}
              {typeMode ? (
                <form
                  onSubmit={handleSubmitTyped}
                  data-testid="vr-type-form"
                  className="glass-card space-y-3 rounded-2xl p-4 sm:p-5"
                >
                  <label
                    htmlFor="vr-typed-input"
                    className="block text-[12.5px] font-medium text-muted-foreground"
                  >
                    Sessiz ortam modu — dönüştürülmüş İngilizce cümleyi yaz:
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="vr-typed-input"
                      data-testid="vr-typed-input"
                      type="text"
                      value={typedDraft}
                      onChange={(e) => setTypedDraft(e.target.value)}
                      placeholder="Dönüştürdüğün İngilizce cümleyi buraya yaz…"
                      autoComplete="off"
                      className="min-h-[44px] flex-1 rounded-xl border border-border bg-background px-3.5 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
                    />
                    <button
                      type="submit"
                      data-testid="vr-typed-submit"
                      disabled={!typedDraft.trim()}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-92 disabled:opacity-45"
                    >
                      Kontrol Et
                    </button>
                  </div>
                </form>
              ) : (
                <div className="glass-card space-y-3.5 rounded-2xl p-4 sm:p-5">
                  {/* Motor Seçim Şeridi */}
                  <div className="rounded-xl border border-border/75 bg-background/55">
                    <button
                      type="button"
                      data-testid="vr-engine-toggle"
                      aria-expanded={engineOpen}
                      disabled={phase === "recording" || phase === "downloading"}
                      onClick={() => setEngineOpen((v) => !v)}
                      className="flex min-h-[42px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-[12.5px]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Cpu
                          className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300"
                          aria-hidden="true"
                        />
                        <span className="truncate font-semibold text-foreground">
                          {prefs.engine === "whisper"
                            ? activeModelInfo.label
                            : "Tarayıcı Konuşma Motoru"}
                        </span>
                        <span aria-hidden="true" className="text-muted-foreground">
                          ·
                        </span>
                        <span className="truncate text-muted-foreground">
                          {prefs.engine === "whisper"
                            ? isWhisperReady
                              ? "Çevrimdışı hazır"
                              : `~${activeModelInfo.approxMb} MB tek seferlik`
                            : "İndirmesiz yedek"}
                        </span>
                      </div>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
                          engineOpen && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {engineOpen ? (
                        <m.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                          className="space-y-2 border-t border-border/70 p-3"
                        >
                          {OFFLINE_STT_MODELS.map((model) => {
                            const selected =
                              prefs.engine === "whisper" &&
                              prefs.modelKey === model.id;
                            const cached = cacheMap[model.id];
                            return (
                              <div
                                key={model.id}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-xl border p-2.5 transition-colors",
                                  selected
                                    ? "border-teal-600/45 bg-teal-600/[0.06] dark:border-teal-400/40"
                                    : "border-border/70 bg-card/70"
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSelectEngine("whisper", model.id)
                                  }
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <div className="text-[13px] font-semibold text-foreground">
                                    {model.label}{" "}
                                    <span className="font-mono text-[11px] font-normal text-muted-foreground">
                                      ~{model.approxMb} MB
                                    </span>
                                  </div>
                                  <div className="text-[11.5px] text-muted-foreground">
                                    {model.descriptionTr}
                                  </div>
                                </button>
                                {cached.downloaded ? (
                                  <span className="shrink-0 font-mono text-[11px] font-medium text-teal-700 dark:text-teal-300">
                                    Hazır
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleSelectEngine("whisper", model.id);
                                      void handleDownloadModel(model.id);
                                    }}
                                    className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-secondary px-2.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-secondary/80"
                                  >
                                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>İndir</span>
                                  </button>
                                )}
                              </div>
                            );
                          })}

                          {browserSttSupported ? (
                            <button
                              type="button"
                              data-testid="vr-select-browser"
                              onClick={() => handleSelectEngine("browser")}
                              className={cn(
                                "w-full rounded-xl border p-2.5 text-left transition-colors",
                                prefs.engine === "browser"
                                  ? "border-teal-600/45 bg-teal-600/[0.06] dark:border-teal-400/40"
                                  : "border-border/70 bg-card/70"
                              )}
                            >
                              <div className="text-[13px] font-semibold text-foreground">
                                Tarayıcı Konuşma Motoru (Yedek)
                              </div>
                              <div className="text-[11.5px] text-muted-foreground">
                                İndirme gerektirmez; hızlı test için yedek seçenek.
                              </div>
                            </button>
                          ) : null}
                        </m.div>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  {/* İndirme Aşaması */}
                  {phase === "downloading" ? (
                    <div className="space-y-2.5 py-2">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="inline-flex items-center gap-2 font-medium text-foreground">
                          <Loader2
                            className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-300"
                            aria-hidden="true"
                          />
                          <span>{activeModelInfo.label} indiriliyor…</span>
                        </span>
                        <span className="font-mono text-[12px] font-semibold tabular-nums">
                          %{downloadProgress?.percent ?? 0}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full origin-left rounded-full bg-teal-600 transition-transform duration-150 dark:bg-teal-400"
                          style={{
                            transform: `scaleX(${Math.max(0.03, (downloadProgress?.percent ?? 2) / 100)})`,
                          }}
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* Hazır / Model Gerekli */}
                  {phase === "idle" ? (
                    prefs.engine === "whisper" && !isWhisperReady ? (
                      <div className="flex flex-col items-center gap-3 py-3 text-center">
                        <p className="max-w-md text-[13px] leading-relaxed text-muted-foreground">
                          {activeModelInfo.label} (~{activeModelInfo.approxMb} MB)
                          bir kez indirilir; sonrasında tüm sesli gramer
                          dönüşümleri %100 internetsiz çalışır.
                        </p>
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          transition={SPRING_BUTTON}
                          onClick={() => void handleDownloadModel(prefs.modelKey)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          <span>Modeli İndir (~{activeModelInfo.approxMb} MB)</span>
                        </m.button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2.5 py-2 text-center">
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_BUTTON}
                          data-testid="vr-record-btn"
                          onClick={() => void startRecording()}
                          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-2xl bg-primary px-6 text-[14.5px] font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-92"
                        >
                          <Mic className="h-4 w-4" aria-hidden="true" />
                          <span>Dönüştür ve Söyle</span>
                        </m.button>
                        <p className="text-[12px] text-muted-foreground">
                          Doğru cevabı aklında kur, butona bas ve İngilizce olarak
                          yüksek sesle söyle.
                        </p>
                      </div>
                    )
                  ) : null}

                  {/* Kayıt Aşaması */}
                  {phase === "recording" ? (
                    <div className="flex flex-col items-center gap-3.5 py-2">
                      <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                        <span>Dinleniyor</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimer(recordingSec)}</span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-full max-w-[340px] items-center justify-center gap-1"
                      >
                        {levels.map((lv, idx) => (
                          <div
                            key={idx}
                            className="w-1.5 rounded-full bg-teal-600 transition-transform duration-75 dark:bg-teal-400"
                            style={{
                              height: "100%",
                              transform: `scaleY(${lv})`,
                            }}
                          />
                        ))}
                      </div>
                      {interimText ? (
                        <p className="max-w-md text-center text-[13px] italic text-muted-foreground">
                          “{interimText}”
                        </p>
                      ) : null}
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={resetAttempt}
                          className="inline-flex min-h-[42px] items-center rounded-xl border border-border bg-card px-4 text-[13px] font-medium text-foreground"
                        >
                          İptal
                        </button>
                        <m.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_BUTTON}
                          data-testid="vr-stop-btn"
                          onClick={stopAndAnalyze}
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-rose-600 px-5 text-[13.5px] font-semibold text-white"
                        >
                          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Bitir ve Değerlendir</span>
                        </m.button>
                      </div>
                    </div>
                  ) : null}

                  {/* Çözümleme Aşaması */}
                  {phase === "processing" ? (
                    <div className="flex flex-col items-center gap-2.5 py-4 text-center">
                      <Loader2
                        className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-300"
                        aria-hidden="true"
                      />
                      <p className="text-[13.5px] font-medium text-foreground">
                        Gramer dönüşümü ve telaffuz cihazında analiz ediliyor…
                      </p>
                    </div>
                  ) : null}

                  {/* Hata Aşaması */}
                  {phase === "error" && errorMessage ? (
                    <div className="space-y-3 rounded-xl border border-rose-500/35 bg-rose-500/[0.06] p-3.5">
                      <div className="flex items-start gap-2">
                        <AlertCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                          aria-hidden="true"
                        />
                        <p className="text-[13px] leading-relaxed text-foreground">
                          {errorMessage}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMessage(null);
                          setPhase("idle");
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tekrar Dene</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              )}

              {/* 3. ÇİFT KATMANLI SONUÇ PANELİ (Gramer Kararı + Kelime Kelime Telaffuz) */}
              <AnimatePresence mode="wait">
                {phase === "result" && evaluation ? (
                  <LabRevealBlock
                    key={`${activeDrill.id}-${evaluation.pronunciation.spokenTranscript}`}
                    testId="vr-result-panel"
                    className="glass-card space-y-4 rounded-2xl p-5"
                  >
                  {/* Üst Karar & Skor */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div
                        data-testid="vr-verdict-badge"
                        className={cn(
                          "inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold",
                          evaluation.grammarPassed
                            ? "text-teal-700 dark:text-teal-300"
                            : "text-rose-700 dark:text-rose-300"
                        )}
                      >
                        {evaluation.grammarPassed ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {evaluation.grammarPassed
                            ? "Gramer dönüşümü doğru"
                            : "Gramer kalıbı kaçtı"}
                        </span>
                      </div>
                      <h2 className="text-[16px] font-semibold text-foreground">
                        {evaluation.headlineTr}
                      </h2>
                    </div>

                    <div
                      data-testid="vr-score"
                      className="shrink-0 text-right"
                    >
                      {evaluation.grammarPassed ? (
                        <div
                          className={cn(
                            "font-mono text-[26px] leading-none font-bold tabular-nums",
                            evaluation.verdict === "mastered"
                              ? "text-teal-700 dark:text-teal-300"
                              : "text-amber-700 dark:text-amber-300"
                          )}
                        >
                          %{evaluation.pronunciation.score}
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="font-mono text-[13px] font-semibold text-rose-700 dark:text-rose-300">
                            Tekrar Dene
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            Telaffuz %{evaluation.pronunciation.score}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Doğru Hedef Cümle + Dinle */}
                  <div className="flex items-start justify-between gap-3 rounded-xl border border-border/75 bg-background/60 p-3.5">
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11.5px] font-medium text-muted-foreground">
                        Hedef Dönüşüm
                      </div>
                      <p
                        data-testid="vr-target-en"
                        className="text-[16.5px] leading-snug font-semibold text-foreground"
                      >
                        <HighlightedText
                          sentence={evaluation.matchedTargetEn}
                          highlight={activeDrill.focusStructure}
                        />
                      </p>
                    </div>
                    <SpeakButton
                      text={evaluation.matchedTargetEn}
                      accent={settings.accent}
                      rate={settings.rate}
                      size="sm"
                      testId="vr-target-speak"
                      ariaLabel="Doğru dönüşümü dinle"
                    />
                  </div>

                  {/* Kelime Kelime Telaffuz Haritası */}
                  <div className="space-y-2.5">
                    <div className="text-[11.5px] text-muted-foreground">
                      Kelime kelime analiz (yavaş dinlemek için dokun)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {evaluation.pronunciation.words.map((word) => {
                        const selected = selectedWordIdx === word.index;
                        return (
                          <m.button
                            key={`${word.index}-${word.targetClean}`}
                            type="button"
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.18,
                              delay: Math.min(0.24, word.index * 0.025),
                              ease: EASE_OUT_EXPO,
                            }}
                            whileTap={{ scale: 0.96 }}
                            data-word-status={word.status}
                            onClick={() => handleInspectWord(word)}
                            className={cn(
                              "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[14px] font-medium transition-colors",
                              word.status === "correct"
                                ? "border-teal-600/35 bg-teal-600/[0.09] text-foreground dark:border-teal-400/35 dark:bg-teal-400/[0.12]"
                                : word.status === "unclear"
                                  ? "border-amber-600/45 bg-amber-500/[0.12] text-foreground dark:border-amber-400/40"
                                  : word.status === "wrong"
                                    ? "border-rose-500/45 bg-rose-500/[0.11] text-foreground dark:border-rose-400/40"
                                    : "border-dashed border-foreground/30 bg-foreground/[0.04] text-muted-foreground",
                              selected && "ring-2 ring-foreground/45"
                            )}
                          >
                            {word.status === "correct" ? (
                              <Check className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                            ) : word.status === "unclear" ? (
                              <AlertCircle className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                            ) : word.status === "wrong" ? (
                              <X className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                            ) : (
                              <Minus className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                            )}
                            <span>{word.targetDisplay}</span>
                          </m.button>
                        );
                      })}
                    </div>

                    {inspectedWord ? (
                      <div className="flex items-start justify-between gap-3 rounded-xl border border-border/75 bg-background/65 p-3 text-[12.5px]">
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-semibold text-foreground">
                            “{inspectedWord.targetDisplay}”
                            {inspectedWord.spokenDisplay &&
                            inspectedWord.status !== "correct"
                              ? ` — Algılanan: “${inspectedWord.spokenDisplay}”`
                              : ""}
                          </div>
                          <p className="text-muted-foreground">
                            {inspectedWord.tipTr ??
                              "Bu kelime net algılandı. Yavaş dinlemek için dokunabilirsin."}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleInspectWord(inspectedWord)}
                          aria-label={`${inspectedWord.targetClean} kelimesini yavaş dinle`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}

                    <p className="text-[12.5px] text-muted-foreground">
                      <span className="font-medium text-foreground">
                        Senin cevabın:{" "}
                      </span>
                      “{evaluation.pronunciation.spokenTranscript}”
                    </p>
                  </div>

                  {/* Kural & Tuzak Açıklaması */}
                  <GrammarInsightCallout
                    variant={evaluation.detectedTrapTr ? "trap" : "rule"}
                    label={
                      evaluation.detectedTrapTr
                        ? "Refleks Tuzağı Yakalandı"
                        : "Gramer Mekanizması"
                    }
                    text={evaluation.guidanceTr}
                  />

                  {/* Alt Eylem Çubuğu */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-3">
                    <div className="flex items-center gap-2">
                      {userAudioUrl ? (
                        <button
                          type="button"
                          onClick={handleToggleSelfAudio}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[12.5px] font-medium text-foreground"
                        >
                          {playingSelf ? (
                            <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          ) : (
                            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          )}
                          <span>{playingSelf ? "Durdur" : "Sesini Dinle"}</span>
                        </button>
                      ) : null}
                      <button
                        type="button"
                        data-testid="vr-retry-btn"
                        onClick={() => {
                          resetAttempt();
                          if (!typeMode) void startRecording();
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-secondary px-3.5 text-[12.5px] font-semibold text-foreground"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tekrar Dene</span>
                      </button>
                    </div>

                    <m.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_BUTTON}
                      data-testid="vr-next-btn"
                      onClick={() => goToDrill((safeIdx + 1) % drills.length, 1)}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground"
                    >
                      <span>Sonraki Görev</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </m.button>
                  </div>
                </LabRevealBlock>
                ) : null}
              </AnimatePresence>

              {/* Hızlı Görev Geçiş Alt Şeridi */}
              {phase !== "result" ? (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_BUTTON}
                    onClick={() =>
                      goToDrill((safeIdx - 1 + drills.length) % drills.length, -1)
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground/30"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Önceki</span>
                  </m.button>
                  <span className="truncate text-[12px] text-muted-foreground">
                    {activeDrill.commonMistakeTrapTr}
                  </span>
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_BUTTON}
                    onClick={() => goToDrill((safeIdx + 1) % drills.length, 1)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:border-foreground/30"
                  >
                    <span>Atla</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </m.button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
});
