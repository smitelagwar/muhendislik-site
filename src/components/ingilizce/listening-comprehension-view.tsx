"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Gauge,
  Headphones,
  Loader2,
  Moon,
  MoreHorizontal,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Sun,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  LISTENING_LEVEL_ORDER,
  LISTENING_PASSAGES,
  LISTENING_SKILL_LABELS,
  type ListeningPassage,
} from "@/lib/ingilizce/listening-comprehension-data";
import {
  LISTENING_PLAYBACK_MODES,
  buildVisiblePassageDotIndices,
  computeLevelMasterySummaries,
  computeListeningStats,
  countPassagesByLevel,
  evaluateListeningChoice,
  filterListeningPassages,
  findRecommendedListeningLevel,
  findResumePassageIndex,
  getListeningPlaybackMode,
  getNextListeningPlaybackSpeed,
  loadListeningProgress,
  recordListeningAttempt,
  splitSentenceWithEvidence,
  subscribeListeningComprehensionProgress,
  type ListeningLevelFilter,
  type ListeningPlaybackSpeed,
} from "@/lib/ingilizce/listening-comprehension";
import {
  isLocalNeuralSupported,
  listStoredLocalNeuralEnglishVoices,
  subscribeLocalNeuralStorage,
} from "@/lib/ingilizce/local-neural-tts";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import {
  listBrowserEnglishVoices,
  prefetchSpeech,
  speakText,
  stopSpeech,
  subscribeSpeechVoices,
  unlockAudioPlayback,
  type BrowserVoiceInfo,
} from "@/lib/ingilizce/speech";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import {
  LOCAL_NEURAL_VOICES,
  resolveVoiceForEngine,
  type TtsAccent,
  type TtsEngineId,
} from "@/lib/ingilizce/tts-catalog";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";

export interface ListeningComprehensionViewProps {
  settings: EnglishSettings;
  settingsOpen?: boolean;
  isTabActive?: boolean;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onSwitchToWordQuiz?: () => void;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onOpenSettings: () => void;
}

type PlaybackStatus = "idle" | "loading" | "speaking";

const OPTION_LETTERS = ["A", "B", "C"] as const;

function getCompactVoiceLabel(settings: EnglishSettings): string {
  const accentTag = settings.accent === "en-GB" ? "UK" : "US";
  if (settings.ttsEngine === "local-neural") {
    const resolved = resolveVoiceForEngine("local-neural", settings.ttsVoice);
    if (resolved === "auto") return `${accentTag} Otomatik`;
    const found = LOCAL_NEURAL_VOICES.find((v) => v.id === resolved);
    return found ? found.shortName : `${accentTag} Otomatik`;
  }
  const cleanVoice = (settings.ttsVoice || "").trim();
  if (!cleanVoice || cleanVoice === "auto") return `Cihaz · ${accentTag}`;
  const compact = cleanVoice
    .replace(/^Microsoft\s+/i, "")
    .replace(/^Google\s+/i, "")
    .replace(/\s*\(.*?\)\s*/g, " ")
    .trim();
  return compact.length > 16 ? `${compact.slice(0, 15)}…` : compact;
}

export const ListeningComprehensionView = memo(
  function ListeningComprehensionView({
    settings,
    settingsOpen = false,
    isTabActive = true,
    resolvedTheme,
    onToggleTheme,
    onBackToHome,
    onSwitchToWordQuiz,
    onUpdateSettings,
    onOpenSettings,
  }: ListeningComprehensionViewProps) {
    const prefersReduced = Boolean(useReducedMotion());

    const [viewMode, setViewMode] = useState<"levels" | "practice">("levels");
    const [levelFilter, setLevelFilter] = useState<ListeningLevelFilter>("A1");
    const [progress, setProgress] = useState(() => loadListeningProgress());
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedChoice, setSelectedChoice] = useState<0 | 1 | 2 | null>(null);
    const [speed, setSpeed] = useState<ListeningPlaybackSpeed>("normal");
    const [showLiveText, setShowLiveText] = useState(false);
    const [optionsOpen, setOptionsOpen] = useState(false);
    const [showTranslation, setShowTranslation] = useState(true);
    const [listenCount, setListenCount] = useState(0);
    const [showSummary, setShowSummary] = useState(false);

    const [playbackStatus, setPlaybackStatus] =
      useState<PlaybackStatus>("idle");
    const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(
      null
    );
    const [singleSentenceIdx, setSingleSentenceIdx] = useState<number | null>(
      null
    );

    const [browserVoices, setBrowserVoices] = useState<BrowserVoiceInfo[]>(() =>
      listBrowserEnglishVoices(settings.accent)
    );
    const [storedNeuralVoices, setStoredNeuralVoices] = useState<string[]>([]);
    const localNeuralSupported = useMemo(() => isLocalNeuralSupported(), []);

    const mountedRef = useRef(true);
    const playSessionRef = useRef(0);
    const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      mountedRef.current = true;
      const unsubscribe = subscribeListeningComprehensionProgress(() => {
        setProgress(loadListeningProgress());
      });
      return () => {
        mountedRef.current = false;
        unsubscribe();
        playSessionRef.current += 1;
        if (pauseTimerRef.current !== null) {
          clearTimeout(pauseTimerRef.current);
          pauseTimerRef.current = null;
        }
        stopSpeech();
      };
    }, []);

    useEffect(() => {
      const refreshVoices = () => {
        setBrowserVoices(listBrowserEnglishVoices(settings.accent));
      };
      refreshVoices();
      return subscribeSpeechVoices(refreshVoices);
    }, [settings.accent]);

    useEffect(() => {
      let alive = true;
      const refreshStored = () => {
        void listStoredLocalNeuralEnglishVoices()
          .then((list) => {
            if (alive) setStoredNeuralVoices(list);
          })
          .catch(() => {});
      };
      refreshStored();
      const unsub = subscribeLocalNeuralStorage(refreshStored);
      return () => {
        alive = false;
        unsub();
      };
    }, []);

    useEffect(() => {
      if (!optionsOpen) return;
      const onEsc = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          setOptionsOpen(false);
        }
      };
      window.addEventListener("keydown", onEsc);
      return () => window.removeEventListener("keydown", onEsc);
    }, [optionsOpen]);

    const levelCounts = useMemo(() => countPassagesByLevel(), []);
    const levelSummaries = useMemo(
      () => computeLevelMasterySummaries(progress),
      [progress]
    );
    const recommendedLevel = useMemo(
      () => findRecommendedListeningLevel(progress),
      [progress]
    );
    const filteredPassages = useMemo(
      () => filterListeningPassages(levelFilter),
      [levelFilter]
    );

    const safeIdx =
      filteredPassages.length > 0
        ? Math.min(currentIdx, filteredPassages.length - 1)
        : 0;
    const passage: ListeningPassage | null = filteredPassages[safeIdx] ?? null;

    const visibleDotIndices = useMemo(
      () =>
        buildVisiblePassageDotIndices(
          filteredPassages.length,
          safeIdx,
          filteredPassages.length <= 20 ? 20 : 12
        ),
      [filteredPassages.length, safeIdx]
    );

    const filteredStats = useMemo(
      () => computeListeningStats(progress, filteredPassages),
      [filteredPassages, progress]
    );
    const globalStats = useMemo(
      () => computeListeningStats(progress),
      [progress]
    );

    const storedNeuralSet = useMemo(
      () => new Set(storedNeuralVoices),
      [storedNeuralVoices]
    );
    const compactVoiceLabel = useMemo(
      () => getCompactVoiceLabel(settings),
      [settings]
    );
    const currentSpeedMode = useMemo(
      () => getListeningPlaybackMode(speed),
      [speed]
    );
    const nextSpeedMode = useMemo(
      () => getListeningPlaybackMode(getNextListeningPlaybackSpeed(speed)),
      [speed]
    );
    const currentSpeedStepIdx = useMemo(
      () => LISTENING_PLAYBACK_MODES.findIndex((m) => m.id === speed),
      [speed]
    );

    const stopPassageAudio = useCallback(() => {
      playSessionRef.current += 1;
      if (pauseTimerRef.current !== null) {
        clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      stopSpeech();
      if (mountedRef.current) {
        setPlaybackStatus("idle");
        setActiveSentenceIdx(null);
        setSingleSentenceIdx(null);
      }
    }, []);

    // KeepAlive sekmesi arka plana geçtiğinde devam eden sesli okumayı hemen durdur
    useEffect(() => {
      if (!isTabActive) {
        stopPassageAudio();
      }
    }, [isTabActive, stopPassageAudio]);

    const playPassageSequentially = useCallback(
      (
        targetPassage: ListeningPassage,
        targetSpeed: ListeningPlaybackSpeed,
        overrideAudio?: {
          accent?: TtsAccent;
          engine?: TtsEngineId;
          voice?: string;
        }
      ) => {
        stopPassageAudio();
        unlockAudioPlayback();

        const sessionId = playSessionRef.current;
        const mode = getListeningPlaybackMode(targetSpeed);
        const accent = overrideAudio?.accent ?? settings.accent;
        const engine = overrideAudio?.engine ?? settings.ttsEngine;
        const voice = overrideAudio?.voice ?? settings.ttsVoice;
        setListenCount((c) => c + 1);

        const speakAt = (idx: number) => {
          if (!mountedRef.current || playSessionRef.current !== sessionId) {
            return;
          }
          const sentence = targetPassage.sentences[idx];
          if (!sentence) {
            setPlaybackStatus("idle");
            setActiveSentenceIdx(null);
            return;
          }

          setActiveSentenceIdx(idx);
          setSingleSentenceIdx(null);

          const nextSentence = targetPassage.sentences[idx + 1];
          if (nextSentence) {
            prefetchSpeech(
              nextSentence.en,
              accent,
              undefined,
              mode.rate,
              mode.delivery,
              nextSentence.breathGroups
            );
          }

          const started = speakText(sentence.en, {
            accent,
            rate: mode.rate,
            delivery: mode.delivery,
            breathGroups: sentence.breathGroups,
            engine,
            voice,
            onLoading: () => {
              if (mountedRef.current && playSessionRef.current === sessionId) {
                setPlaybackStatus("loading");
              }
            },
            onStart: () => {
              if (mountedRef.current && playSessionRef.current === sessionId) {
                setPlaybackStatus("speaking");
              }
            },
            onEnd: () => {
              if (!mountedRef.current || playSessionRef.current !== sessionId) {
                return;
              }
              if (idx + 1 < targetPassage.sentences.length) {
                pauseTimerRef.current = setTimeout(() => {
                  pauseTimerRef.current = null;
                  speakAt(idx + 1);
                }, mode.betweenSentencePauseMs);
              } else {
                setPlaybackStatus("idle");
                setActiveSentenceIdx(null);
              }
            },
            onCancel: () => {
              if (mountedRef.current && playSessionRef.current === sessionId) {
                setPlaybackStatus("idle");
                setActiveSentenceIdx(null);
              }
            },
            onError: (msg) => {
              if (mountedRef.current && playSessionRef.current === sessionId) {
                setPlaybackStatus("idle");
                setActiveSentenceIdx(null);
              }
              toast.error(msg);
            },
          });

          if (
            !started &&
            mountedRef.current &&
            playSessionRef.current === sessionId
          ) {
            setPlaybackStatus("idle");
            setActiveSentenceIdx(null);
          }
        };

        speakAt(0);
      },
      [
        settings.accent,
        settings.ttsEngine,
        settings.ttsVoice,
        stopPassageAudio,
      ]
    );

    const handleToggleMainAudio = useCallback(() => {
      if (!passage) return;
      triggerHaptic("tap", settings.haptics);
      if (playbackStatus !== "idle" && singleSentenceIdx === null) {
        stopPassageAudio();
        return;
      }
      playPassageSequentially(passage, speed);
    }, [
      passage,
      playbackStatus,
      playPassageSequentially,
      settings.haptics,
      singleSentenceIdx,
      speed,
      stopPassageAudio,
    ]);

    const handlePlaySingleSentence = useCallback(
      (
        idx: number,
        overrideAudio?: {
          accent?: TtsAccent;
          engine?: TtsEngineId;
          voice?: string;
        },
        overrideSpeed?: ListeningPlaybackSpeed
      ) => {
        if (!passage) return;
        const sentence = passage.sentences[idx];
        if (!sentence) return;

        triggerHaptic("tap", settings.haptics);
        if (
          !overrideAudio &&
          !overrideSpeed &&
          singleSentenceIdx === idx &&
          playbackStatus !== "idle"
        ) {
          stopPassageAudio();
          return;
        }

        stopPassageAudio();
        unlockAudioPlayback();
        const sessionId = playSessionRef.current;
        setSingleSentenceIdx(idx);
        setActiveSentenceIdx(idx);
        setListenCount((c) => c + 1);

        const accent = overrideAudio?.accent ?? settings.accent;
        const engine = overrideAudio?.engine ?? settings.ttsEngine;
        const voice = overrideAudio?.voice ?? settings.ttsVoice;
        const mode = getListeningPlaybackMode(overrideSpeed ?? speed);

        const started = speakText(sentence.en, {
          accent,
          rate: mode.rate,
          delivery: mode.delivery,
          breathGroups: sentence.breathGroups,
          engine,
          voice,
          onLoading: () => {
            if (mountedRef.current && playSessionRef.current === sessionId) {
              setPlaybackStatus("loading");
            }
          },
          onStart: () => {
            if (mountedRef.current && playSessionRef.current === sessionId) {
              setPlaybackStatus("speaking");
            }
          },
          onEnd: () => {
            if (mountedRef.current && playSessionRef.current === sessionId) {
              setPlaybackStatus("idle");
              setSingleSentenceIdx(null);
              setActiveSentenceIdx(null);
            }
          },
          onCancel: () => {
            if (mountedRef.current && playSessionRef.current === sessionId) {
              setPlaybackStatus("idle");
              setSingleSentenceIdx(null);
              setActiveSentenceIdx(null);
            }
          },
          onError: (msg) => {
            if (mountedRef.current && playSessionRef.current === sessionId) {
              setPlaybackStatus("idle");
              setSingleSentenceIdx(null);
              setActiveSentenceIdx(null);
            }
            toast.error(msg);
          },
        });

        if (
          !started &&
          mountedRef.current &&
          playSessionRef.current === sessionId
        ) {
          setPlaybackStatus("idle");
          setSingleSentenceIdx(null);
          setActiveSentenceIdx(null);
        }
      },
      [
        passage,
        playbackStatus,
        settings.accent,
        settings.haptics,
        settings.ttsEngine,
        settings.ttsVoice,
        singleSentenceIdx,
        speed,
        stopPassageAudio,
      ]
    );

    const handleCycleSpeed = useCallback(() => {
      if (!passage) return;
      triggerHaptic("tap", settings.haptics);
      const nextSpeed = getNextListeningPlaybackSpeed(speed);
      setSpeed(nextSpeed);
      if (playbackStatus !== "idle" && singleSentenceIdx === null) {
        playPassageSequentially(passage, nextSpeed);
      } else if (singleSentenceIdx !== null && playbackStatus !== "idle") {
        handlePlaySingleSentence(singleSentenceIdx, undefined, nextSpeed);
      }
    }, [
      handlePlaySingleSentence,
      passage,
      playPassageSequentially,
      playbackStatus,
      settings.haptics,
      singleSentenceIdx,
      speed,
    ]);

    const handleSelectEngine = useCallback(
      (nextEngine: TtsEngineId) => {
        if (nextEngine === settings.ttsEngine) return;
        triggerHaptic("tap", settings.haptics);
        stopPassageAudio();
        onUpdateSettings({ ttsEngine: nextEngine, ttsVoice: "auto" });
      },
      [onUpdateSettings, settings.haptics, settings.ttsEngine, stopPassageAudio]
    );

    const handleSelectAccent = useCallback(
      (nextAccent: TtsAccent) => {
        if (nextAccent === settings.accent) return;
        triggerHaptic("tap", settings.haptics);
        stopPassageAudio();
        const patch: Partial<EnglishSettings> = { accent: nextAccent };
        if (settings.ttsEngine === "local-neural") {
          const currentVoice = LOCAL_NEURAL_VOICES.find(
            (v) => v.id === settings.ttsVoice
          );
          if (currentVoice?.lang && currentVoice.lang !== nextAccent) {
            patch.ttsVoice = "auto";
          }
        } else {
          patch.ttsVoice = "auto";
        }
        onUpdateSettings(patch);
      },
      [
        onUpdateSettings,
        settings.accent,
        settings.haptics,
        settings.ttsEngine,
        settings.ttsVoice,
        stopPassageAudio,
      ]
    );

    const handleSelectNeuralVoice = useCallback(
      (voiceId: string) => {
        triggerHaptic("tap", settings.haptics);
        stopPassageAudio();
        const meta = LOCAL_NEURAL_VOICES.find((v) => v.id === voiceId);
        const nextAccent: TtsAccent =
          meta?.lang === "en-GB"
            ? "en-GB"
            : meta?.lang === "en-US"
              ? "en-US"
              : settings.accent;
        onUpdateSettings({
          ttsEngine: "local-neural",
          ttsVoice: voiceId,
          accent: nextAccent,
        });
      },
      [onUpdateSettings, settings.accent, settings.haptics, stopPassageAudio]
    );

    const handleSelectBrowserVoice = useCallback(
      (voiceName: string) => {
        triggerHaptic("tap", settings.haptics);
        stopPassageAudio();
        onUpdateSettings({
          ttsEngine: "browser",
          ttsVoice: voiceName,
        });
      },
      [onUpdateSettings, settings.haptics, stopPassageAudio]
    );

    const navigateToIndex = useCallback(
      (nextIndex: number) => {
        stopPassageAudio();
        setShowSummary(false);
        setSelectedChoice(null);
        setShowLiveText(false);
        setListenCount(0);
        setCurrentIdx(
          Math.max(
            0,
            Math.min(nextIndex, Math.max(0, filteredPassages.length - 1))
          )
        );
      },
      [filteredPassages.length, stopPassageAudio]
    );

    const handleOpenLevel = useCallback(
      (nextLevel: ListeningLevelFilter, closeSheet = false) => {
        triggerHaptic("tap", settings.haptics);
        stopPassageAudio();
        const nextList = filterListeningPassages(nextLevel);
        const resumeIdx = findResumePassageIndex(nextList, progress);
        setLevelFilter(nextLevel);
        setViewMode("practice");
        setShowSummary(false);
        setSelectedChoice(null);
        setShowLiveText(false);
        setListenCount(0);
        setCurrentIdx(resumeIdx);
        if (closeSheet) {
          setOptionsOpen(false);
        }
      },
      [progress, settings.haptics, stopPassageAudio]
    );

    const handleReturnToLevels = useCallback(() => {
      triggerHaptic("tap", settings.haptics);
      stopPassageAudio();
      setShowSummary(false);
      setSelectedChoice(null);
      setShowLiveText(false);
      setListenCount(0);
      setViewMode("levels");
    }, [settings.haptics, stopPassageAudio]);

    const handleChangeLevel = useCallback(
      (nextLevel: ListeningLevelFilter) => {
        handleOpenLevel(nextLevel, true);
      },
      [handleOpenLevel]
    );

    const handleSelectOption = useCallback(
      (choiceIndex: 0 | 1 | 2) => {
        if (!passage || selectedChoice !== null) return;
        const evalResult = evaluateListeningChoice(passage, choiceIndex);
        setSelectedChoice(choiceIndex);
        setShowLiveText(false);
        triggerHaptic(
          evalResult.isCorrect ? "success" : "error",
          settings.haptics
        );
        const updated = recordListeningAttempt(
          passage.id,
          choiceIndex,
          evalResult.isCorrect
        );
        setProgress(updated);
      },
      [passage, selectedChoice, settings.haptics]
    );

    const handleNext = useCallback(() => {
      triggerHaptic("tap", settings.haptics);
      if (safeIdx + 1 >= filteredPassages.length) {
        stopPassageAudio();
        setShowSummary(true);
        return;
      }
      navigateToIndex(safeIdx + 1);
    }, [
      filteredPassages.length,
      navigateToIndex,
      safeIdx,
      settings.haptics,
      stopPassageAudio,
    ]);

    const handlePrev = useCallback(() => {
      if (safeIdx <= 0) return;
      triggerHaptic("tap", settings.haptics);
      navigateToIndex(safeIdx - 1);
    }, [navigateToIndex, safeIdx, settings.haptics]);

    const handleRetryCurrent = useCallback(() => {
      triggerHaptic("tap", settings.haptics);
      setSelectedChoice(null);
      setShowLiveText(false);
      if (passage) {
        playPassageSequentially(passage, speed);
      }
    }, [passage, playPassageSequentially, settings.haptics, speed]);

    // Masaüstü klavye kısayolları: Space/R tümünü dinle, 1-3 şık seç, Enter/Sağ Ok sonraki
    useEffect(() => {
      if (
        !isTabActive ||
        viewMode !== "practice" ||
        settingsOpen ||
        optionsOpen ||
        showSummary ||
        !passage
      ) {
        return;
      }
      const onKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable)
        ) {
          return;
        }

        if (
          (e.key === "1" || e.key === "2" || e.key === "3") &&
          selectedChoice === null &&
          !e.shiftKey
        ) {
          e.preventDefault();
          handleSelectOption((Number(e.key) - 1) as 0 | 1 | 2);
          return;
        }

        if (e.code === "KeyR") {
          e.preventDefault();
          handleToggleMainAudio();
          return;
        }

        if (e.code === "ArrowRight" && selectedChoice !== null) {
          e.preventDefault();
          handleNext();
          return;
        }

        if (e.code === "Space" || e.code === "Enter") {
          if (target?.closest("button")) return;
          e.preventDefault();
          if (selectedChoice !== null && e.code === "Enter") {
            handleNext();
          } else {
            handleToggleMainAudio();
          }
        }
      };

      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [
      handleNext,
      handleSelectOption,
      handleToggleMainAudio,
      isTabActive,
      optionsOpen,
      passage,
      selectedChoice,
      settingsOpen,
      showSummary,
      viewMode,
    ]);

    const isAnswered = selectedChoice !== null;
    const evaluation = useMemo(() => {
      if (!passage || selectedChoice === null) return null;
      return evaluateListeningChoice(passage, selectedChoice);
    }, [passage, selectedChoice]);

    const isMainPlaying = playbackStatus !== "idle" && singleSentenceIdx === null;
    const isTextDrawerOpen = showLiveText && !isAnswered;
    const progressRatio =
      filteredPassages.length > 0
        ? filteredStats.masteredCount / filteredPassages.length
        : 0;

    if (!passage) {
      return null;
    }

    const playbackCaption =
      singleSentenceIdx !== null && playbackStatus !== "idle"
        ? speed === "articulated"
          ? `${singleSentenceIdx + 1}. cümle · tane tane`
          : `${singleSentenceIdx + 1}. cümle okunuyor…`
        : isMainPlaying && activeSentenceIdx !== null
          ? speed === "articulated"
            ? `Cümle ${activeSentenceIdx + 1}/${passage.sentences.length} · tane tane`
            : `Cümle ${activeSentenceIdx + 1}/${passage.sentences.length} okunuyor…`
          : listenCount > 0
            ? "Tekrar dinle veya cümle seç"
            : "Tümünü dinle veya cümle seç";

    const optionsSheet =
      optionsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              data-testid="lc-options-backdrop"
              onClick={() => setOptionsOpen(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Dinle ve Anla seçenekleri"
                data-testid="lc-options-sheet"
                onClick={(e) => e.stopPropagation()}
                className="pb-safe flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-border bg-card text-foreground shadow-2xl sm:max-w-[460px] sm:rounded-2xl sm:border"
              >
                {/* Mobil tutma çizgisi */}
                <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
                  <span
                    aria-hidden="true"
                    className="h-1 w-10 rounded-full bg-foreground/20"
                  />
                </div>

                {/* Başlık */}
                <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3 sm:px-5">
                  <div>
                    <h2 className="text-[15.5px] font-semibold tracking-[-0.01em] text-foreground">
                      Seçenekler
                    </h2>
                    <p
                      data-testid="lc-global-stats"
                      className="mt-0.5 font-mono text-[11.5px] text-muted-foreground tabular-nums"
                    >
                      {viewMode === "levels"
                        ? `${globalStats.masteredCount}/${globalStats.totalPassages}`
                        : `${filteredStats.masteredCount}/${filteredStats.totalPassages}`}{" "}
                      kavrandı
                      {globalStats.accuracyPct !== null
                        ? ` · İlk deneme %${globalStats.accuracyPct}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="lc-options-close-btn"
                    onClick={() => setOptionsOpen(false)}
                    aria-label="Seçenekleri kapat"
                    className="inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {/* İçerik */}
                <div className="app-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
                  {/* 1. Seviye Filtresi + İlerleme */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-muted-foreground">
                        Seviye seç
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {viewMode === "levels"
                          ? `A1–C2 · ${LISTENING_PASSAGES.length} parça`
                          : `${levelFilter === "ALL" ? "Tümü" : levelFilter} · ${filteredPassages.length} parça`}
                      </span>
                    </div>

                    <div
                      role="group"
                      aria-label="CEFR seviye filtresi"
                      className="space-y-1.5"
                    >
                      <button
                        type="button"
                        data-testid="lc-filter-ALL"
                        aria-pressed={viewMode === "practice" && levelFilter === "ALL"}
                        onClick={() => handleChangeLevel("ALL")}
                        className={cn(
                          "flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3 text-[12.5px] font-medium transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                          viewMode === "practice" && levelFilter === "ALL"
                            ? "border-teal-600/55 bg-teal-600/[0.10] font-semibold text-foreground dark:border-teal-400/55"
                            : "border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                        )}
                      >
                        <span>Tüm seviyeler (A1–C2)</span>
                        <span className="font-mono text-[11px] tabular-nums opacity-80">
                          {levelCounts.ALL} parça
                        </span>
                      </button>

                      <div className="glass-track isolate grid grid-cols-3 gap-1 rounded-xl p-1 sm:grid-cols-6">
                        {LISTENING_LEVEL_ORDER.map((lvl) => {
                          const active =
                            viewMode === "practice" && levelFilter === lvl;
                          const count = levelCounts[lvl];
                          return (
                            <button
                              key={lvl}
                              type="button"
                              data-testid={`lc-filter-${lvl}`}
                              aria-pressed={active}
                              onClick={() => handleChangeLevel(lvl)}
                              className={cn(
                                "relative inline-flex min-h-[40px] flex-col items-center justify-center rounded-lg px-1.5 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                                active
                                  ? "font-semibold text-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-background shadow-xs ring-1 ring-border"
                                />
                              ) : null}
                              <span className="relative z-10 leading-tight">
                                {lvl}
                              </span>
                              <span className="relative z-10 font-mono text-[10px] opacity-70 tabular-nums">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                      <div
                        style={{
                          transform: `scaleX(${
                            viewMode === "levels"
                              ? LISTENING_PASSAGES.length > 0
                                ? globalStats.masteredCount /
                                  LISTENING_PASSAGES.length
                                : 0
                              : progressRatio
                          })`,
                        }}
                        className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
                      />
                    </div>
                  </section>

                  {/* 2. Ses ve Aksan */}
                  <section className="space-y-3 border-t border-border/60 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[12.5px] font-semibold text-foreground">
                          Konuşan ses · {compactVoiceLabel}
                        </div>
                        <div className="text-[11.5px] text-muted-foreground">
                          Farklı motor, aksan veya konuşmacı seçebilirsin.
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="lc-voice-test-btn"
                        onClick={() => handlePlaySingleSentence(0)}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-teal-600/40 bg-teal-600/[0.09] px-3 text-[12px] font-medium text-teal-800 transition-colors hover:bg-teal-600/[0.15] dark:border-teal-400/40 dark:text-teal-200"
                      >
                        <Play
                          className="h-3 w-3 fill-current"
                          aria-hidden="true"
                        />
                        <span>Dene</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Ses motoru
                        </span>
                        <div
                          role="group"
                          aria-label="Ses motoru"
                          className="glass-track isolate grid grid-cols-2 gap-1 rounded-xl p-1"
                        >
                          {(
                            [
                              {
                                id: "local-neural" as const,
                                label: "Nöral AI",
                                disabled: !localNeuralSupported,
                              },
                              {
                                id: "browser" as const,
                                label: "Cihaz Sesi",
                                disabled: false,
                              },
                            ] as const
                          ).map((eng) => {
                            const active = settings.ttsEngine === eng.id;
                            return (
                              <button
                                key={eng.id}
                                type="button"
                                data-testid={`lc-engine-${eng.id}`}
                                disabled={eng.disabled}
                                aria-pressed={active}
                                onClick={() => handleSelectEngine(eng.id)}
                                className={cn(
                                  "relative min-h-[38px] rounded-lg px-2 text-[12px] font-medium whitespace-nowrap transition-colors disabled:opacity-40",
                                  active
                                    ? "bg-background font-semibold text-foreground shadow-xs ring-1 ring-border"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {eng.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Aksan
                        </span>
                        <div
                          role="group"
                          aria-label="İngilizce aksanı"
                          className="glass-track isolate grid grid-cols-2 gap-1 rounded-xl p-1"
                        >
                          {(
                            [
                              { id: "en-US" as const, label: "Amerikan (US)" },
                              { id: "en-GB" as const, label: "İngiliz (UK)" },
                            ] as const
                          ).map((acc) => {
                            const active = settings.accent === acc.id;
                            return (
                              <button
                                key={acc.id}
                                type="button"
                                data-testid={`lc-accent-${acc.id}`}
                                aria-pressed={active}
                                onClick={() => handleSelectAccent(acc.id)}
                                className={cn(
                                  "relative min-h-[38px] rounded-lg px-2 text-[12px] font-medium whitespace-nowrap transition-colors",
                                  active
                                    ? "bg-background font-semibold text-foreground shadow-xs ring-1 ring-border"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {acc.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-muted-foreground">
                        {settings.ttsEngine === "local-neural"
                          ? "Nöral konuşmacılar"
                          : "Cihaz sesleri"}
                      </span>

                      {settings.ttsEngine === "local-neural" ? (
                        <div className="grid grid-cols-2 gap-1.5">
                          {LOCAL_NEURAL_VOICES.map((voice) => {
                            const resolved = resolveVoiceForEngine(
                              "local-neural",
                              settings.ttsVoice
                            );
                            const active = resolved === voice.id;
                            const isStored =
                              voice.id === "auto" ||
                              storedNeuralSet.has(voice.id);
                            return (
                              <button
                                key={voice.id}
                                type="button"
                                data-testid={`lc-voice-opt-${voice.id}`}
                                aria-pressed={active}
                                onClick={() => handleSelectNeuralVoice(voice.id)}
                                className={cn(
                                  "flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                                  active
                                    ? "border-teal-600/55 bg-teal-600/[0.10] text-foreground dark:border-teal-400/55"
                                    : "border-border/70 bg-background/60 text-foreground/90 hover:border-foreground/25 hover:bg-background"
                                )}
                              >
                                <div className="flex w-full items-center justify-between gap-1">
                                  <span className="truncate text-[12.5px] font-semibold">
                                    {voice.label}
                                  </span>
                                  {active ? (
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-300"
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                </div>
                                <span className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                  {voice.id === "auto"
                                    ? "Aksana göre en uygun"
                                    : isStored
                                      ? `${voice.tone} · Hazır`
                                      : voice.tone}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="max-h-[168px] space-y-1 overflow-y-auto pr-0.5">
                          <button
                            type="button"
                            data-testid="lc-voice-opt-auto"
                            aria-pressed={
                              !settings.ttsVoice || settings.ttsVoice === "auto"
                            }
                            onClick={() => handleSelectBrowserVoice("auto")}
                            className={cn(
                              "flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors",
                              !settings.ttsVoice || settings.ttsVoice === "auto"
                                ? "border-teal-600/55 bg-teal-600/[0.10] font-semibold text-foreground dark:border-teal-400/55"
                                : "border-border/70 bg-background/60 text-foreground/90 hover:border-foreground/25"
                            )}
                          >
                            <span>Otomatik (En doğal cihaz sesi)</span>
                            {!settings.ttsVoice ||
                            settings.ttsVoice === "auto" ? (
                              <Check
                                className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-300"
                                aria-hidden="true"
                              />
                            ) : null}
                          </button>

                          {browserVoices.length > 0 ? (
                            browserVoices.slice(0, 12).map((bv) => {
                              const active = settings.ttsVoice === bv.name;
                              return (
                                <button
                                  key={bv.name}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() =>
                                    handleSelectBrowserVoice(bv.name)
                                  }
                                  className={cn(
                                    "flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors",
                                    active
                                      ? "border-teal-600/55 bg-teal-600/[0.10] font-semibold text-foreground dark:border-teal-400/55"
                                      : "border-border/70 bg-background/60 text-foreground/90 hover:border-foreground/25"
                                  )}
                                >
                                  <span className="min-w-0 truncate">
                                    {bv.name}
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                                    <span>{bv.lang}</span>
                                    {bv.isNatural ? (
                                      <span className="text-teal-700 dark:text-teal-300">
                                        · Doğal
                                      </span>
                                    ) : null}
                                    {active ? (
                                      <Check
                                        className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300"
                                        aria-hidden="true"
                                      />
                                    ) : null}
                                  </span>
                                </button>
                              );
                            })
                          ) : (
                            <p className="px-1 pt-1 text-[11.5px] text-muted-foreground">
                              Bu tarayıcı ek sistem sesi listelemiyor; varsayılan İngilizce ses kullanılıyor.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      data-testid="lc-open-full-voice-settings"
                      onClick={() => {
                        stopPassageAudio();
                        setOptionsOpen(false);
                        onOpenSettings();
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-[12.5px] font-medium text-teal-700 transition-colors hover:text-teal-600 dark:text-teal-300 dark:hover:text-teal-200"
                    >
                      <SlidersHorizontal
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>Tüm ses paketlerini yönet</span>
                    </button>
                  </section>

                  {/* 3. Mod ve Görünüm */}
                  <section className="space-y-2 border-t border-border/60 pt-4">
                    <span className="text-[12px] font-semibold text-muted-foreground">
                      Diğer
                    </span>
                    <div className="space-y-1.5">
                      {onSwitchToWordQuiz ? (
                        <button
                          type="button"
                          data-testid="lc-switch-word-quiz-btn"
                          onClick={() => {
                            stopPassageAudio();
                            setOptionsOpen(false);
                            onSwitchToWordQuiz();
                          }}
                          className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl border border-border/75 bg-background/60 px-3.5 text-left text-[13.5px] font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-background"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Headphones
                              className="h-4 w-4 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span>Kelime Tanıma moduna geç</span>
                          </span>
                          <ChevronRight
                            className="h-4 w-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </button>
                      ) : null}

                      {onToggleTheme ? (
                        <button
                          type="button"
                          data-testid="lc-options-theme-btn"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            onToggleTheme();
                          }}
                          className="flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl border border-border/75 bg-background/60 px-3.5 text-left text-[13.5px] font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-background"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            {resolvedTheme === "dark" ? (
                              <Sun
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                              />
                            ) : (
                              <Moon
                                className="h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {resolvedTheme === "dark"
                                ? "Açık temaya geç"
                                : "Koyu temaya geç"}
                            </span>
                          </span>
                        </button>
                      ) : null}
                    </div>
                  </section>
                </div>
              </div>
            </div>,
            document.body
          )
        : null;

    return (
      <div
        data-testid="listening-comprehension-view"
        className="mx-auto w-full max-w-[740px] space-y-3 sm:space-y-4"
      >
        {/* Sade Odaklı Üst Şerit: ← Geri · Başlık · ⋯ Seçenekler */}
        <div className="flex min-h-[44px] items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {viewMode === "practice" ? (
              <m.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={SPRING_BUTTON}
                data-testid="lc-back-to-levels-btn"
                onClick={handleReturnToLevels}
                aria-label="Seviyelere dön"
                className="inline-flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </m.button>
            ) : onBackToHome ? (
              <m.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={SPRING_BUTTON}
                data-testid="lc-back-btn"
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  stopPassageAudio();
                  onBackToHome();
                }}
                aria-label="Anasayfaya dön"
                className="inline-flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring lg:hidden"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </m.button>
            ) : null}

            <div className="flex min-w-0 items-baseline gap-2">
              <h2 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-foreground sm:text-[17px]">
                Dinle ve Anla
              </h2>
              {viewMode === "practice" ? (
                <span className="shrink-0 font-mono text-[12px] font-semibold text-teal-700 dark:text-teal-300">
                  · {levelFilter === "ALL" ? "Tümü" : levelFilter}
                </span>
              ) : (
                <span className="shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums">
                  · A1–C2
                </span>
              )}
            </div>
          </div>

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            data-testid="lc-options-btn"
            aria-label="Seçenekler ve filtreler"
            aria-expanded={optionsOpen}
            aria-haspopup="dialog"
            onClick={() => {
              triggerHaptic("tap", settings.haptics);
              setOptionsOpen(true);
            }}
            className="glass-control relative inline-flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            {viewMode === "practice" && levelFilter !== "ALL" ? (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 h-2 w-2 rounded-full bg-teal-500"
              />
            ) : null}
          </m.button>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {viewMode === "levels" ? (
            <m.section
              key="lc-level-hub"
              data-testid="lc-level-hub"
              aria-label="Dinle ve Anla seviye kategorileri"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
              className="space-y-3 sm:space-y-4"
            >
              {/* Sessiz Özet Satırı */}
              <div className="flex items-baseline justify-between gap-2 px-1">
                <p className="text-[13px] font-medium text-muted-foreground">
                  Seviyene göre seç ve dinlemeye başla
                </p>
                <span
                  data-testid="lc-hub-total-meta"
                  className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums"
                >
                  {globalStats.masteredCount > 0
                    ? `${globalStats.masteredCount}/${LISTENING_PASSAGES.length} kavrandı`
                    : `${LISTENING_PASSAGES.length} parça`}
                </span>
              </div>

              {/* A1–C2 Mimari Seviye Izgarası */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {levelSummaries.map((item) => {
                  const ratio = item.total > 0 ? item.mastered / item.total : 0;
                  const isRecommended =
                    recommendedLevel.level === item.level &&
                    (recommendedLevel.isResume || item.level === "A1");
                  const isCompleted =
                    item.total > 0 && item.mastered >= item.total;

                  return (
                    <m.button
                      key={item.level}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_BUTTON}
                      data-testid={`lc-level-card-${item.level}`}
                      onClick={() => handleOpenLevel(item.level)}
                      className="glass-card group flex min-h-[118px] flex-col justify-between rounded-2xl p-3.5 text-left transition-[border-color,background-color] duration-150 hover:border-foreground/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation sm:min-h-[126px] sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-8 min-w-[36px] items-center justify-center rounded-xl px-2 font-mono text-[12px] font-semibold tracking-tight transition-colors duration-150",
                            isCompleted
                              ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950"
                              : isRecommended
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-foreground/90 group-hover:bg-foreground/10 group-hover:text-foreground"
                          )}
                        >
                          {item.level}
                        </span>

                        <span className="flex shrink-0 items-center gap-1 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                          <span
                            className={
                              item.mastered > 0
                                ? "font-semibold text-teal-700 dark:text-teal-300"
                                : undefined
                            }
                          >
                            {item.mastered}
                          </span>
                          <span className="opacity-45">/</span>
                          <span>{item.total}</span>
                          <ChevronRight
                            className="ml-0.5 h-3.5 w-3.5 text-muted-foreground/45 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <div className="mt-3 space-y-1">
                        <div className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-foreground sm:text-[15px]">
                          {item.titleTr}
                        </div>
                        <p className="line-clamp-2 text-[11.5px] leading-snug text-muted-foreground sm:text-[12px]">
                          {item.subtitleTr}
                        </p>
                      </div>

                      <div
                        aria-hidden="true"
                        className="mt-3 h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]"
                      >
                        <div
                          style={{
                            transform: `scaleX(${ratio})`,
                          }}
                          className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
                        />
                      </div>
                    </m.button>
                  );
                })}
              </div>

              {/* Sessiz Alt Geçiş: Tüm 120 Parça */}
              <m.button
                type="button"
                whileTap={{ scale: 0.99 }}
                transition={SPRING_BUTTON}
                data-testid="lc-open-all-btn"
                onClick={() => handleOpenLevel("ALL")}
                className="glass-card group flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:border-foreground/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground/85 transition-colors group-hover:bg-foreground/10"
                  >
                    <Headphones className="h-4 w-4" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13.5px] font-semibold text-foreground">
                      Tüm seviyeler · Sıralı akış
                    </div>
                    <div className="truncate text-[11.5px] text-muted-foreground">
                      A1&apos;den C2&apos;ye {LISTENING_PASSAGES.length} gerçek hayat parçası
                    </div>
                  </div>
                </div>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground/55 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </m.button>
            </m.section>
          ) : showSummary ? (
            <m.section
              key="lc-summary"
              data-testid="lc-summary-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="glass-card rounded-[24px] p-6 text-center sm:p-8"
            >
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-teal-500/35 bg-teal-500/12 text-teal-700 dark:text-teal-300">
                <Check className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-mono text-xs text-muted-foreground">
                {levelFilter === "ALL"
                  ? `${LISTENING_PASSAGES.length} Parça`
                  : `${levelFilter} Seviyesi`}{" "}
                · Dinle ve Anla
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                Setin sonuna geldin
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                Bu sette{" "}
                <strong className="font-semibold text-foreground tabular-nums">
                  {filteredStats.masteredCount} / {filteredStats.totalPassages}
                </strong>{" "}
                parçayı doğru kavradın
                {filteredStats.accuracyPct !== null
                  ? ` · ilk deneme doğruluğu %${filteredStats.accuracyPct}.`
                  : "."}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_BUTTON}
                  data-testid="lc-restart-set-btn"
                  onClick={() => navigateToIndex(0)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Baştan dinle</span>
                </m.button>
                <button
                  type="button"
                  data-testid="lc-summary-levels-btn"
                  onClick={handleReturnToLevels}
                  className="glass-control inline-flex min-h-[46px] items-center justify-center rounded-xl px-5 text-sm font-medium text-foreground"
                >
                  Seviyelere dön
                </button>
              </div>
            </m.section>
          ) : (
            <m.div
              key={passage.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
              className="space-y-3 sm:space-y-4"
            >
              {/* 1. Kompakt Dinleme Kartı — İlk Ekranda Hem Ses Hem Sorular Görünsün */}
              <section
                aria-label="Dinleme sahnesi"
                className="glass-card rounded-[24px] p-3.5 sm:p-5"
              >
                {/* Üst Bilgi Satırı */}
                <div className="flex items-center justify-between gap-2 border-b border-border/55 pb-2.5">
                  <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
                    <span className="shrink-0 font-mono font-semibold text-teal-700 dark:text-teal-300">
                      {passage.level}
                    </span>
                    <span aria-hidden="true" className="shrink-0">
                      ·
                    </span>
                    <span className="truncate font-medium text-foreground">
                      {passage.topicTr}
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden shrink-0 sm:inline"
                    >
                      ·
                    </span>
                    <span className="hidden truncate sm:inline">
                      {LISTENING_SKILL_LABELS[passage.skill]}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      data-testid="lc-prev-btn"
                      disabled={safeIdx === 0}
                      onClick={handlePrev}
                      aria-label="Önceki parça"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      data-testid="lc-counter"
                      className="min-w-[46px] text-center font-mono text-[12px] text-muted-foreground tabular-nums"
                    >
                      {safeIdx + 1} / {filteredPassages.length}
                    </span>
                    <button
                      type="button"
                      data-testid="lc-next-nav-btn"
                      disabled={safeIdx + 1 >= filteredPassages.length}
                      onClick={() => navigateToIndex(safeIdx + 1)}
                      aria-label="Sonraki parça"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Kompakt Oynatıcı Satırı: Sol Hoparlör + Sağ Başlık & Tek Hız Tuşu + Metni Gör */}
                <div className="flex items-center gap-3.5 pt-3 sm:gap-4">
                  <div className="relative flex shrink-0 items-center justify-center">
                    {!prefersReduced &&
                    isMainPlaying &&
                    playbackStatus === "speaking" ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="audio-ripple-ring pointer-events-none absolute inset-0 rounded-full border-2 border-teal-500/45"
                        />
                        <span
                          aria-hidden="true"
                          className="audio-ripple-ring audio-ripple-ring-delayed pointer-events-none absolute inset-0 rounded-full border-2 border-teal-500/25"
                        />
                      </>
                    ) : null}

                    <m.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      transition={SPRING_BUTTON}
                      data-testid="lc-play-btn"
                      data-playback-status={playbackStatus}
                      onClick={handleToggleMainAudio}
                      aria-label={
                        isMainPlaying
                          ? "Seslendirmeyi durdur"
                          : "Tüm cümleleri sırayla dinle"
                      }
                      aria-pressed={isMainPlaying}
                      className={cn(
                        "relative inline-flex h-[58px] w-[58px] items-center justify-center rounded-full border transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ring sm:h-[66px] sm:w-[66px]",
                        isMainPlaying
                          ? "border-teal-600/50 bg-teal-600 text-white shadow-sm dark:border-teal-400/50 dark:bg-teal-500 dark:text-slate-950"
                          : "border-foreground/15 bg-primary text-primary-foreground shadow-sm hover:opacity-92"
                      )}
                    >
                      {playbackStatus === "loading" &&
                      singleSentenceIdx === null ? (
                        <Loader2
                          className="h-6 w-6 animate-spin sm:h-7 sm:w-7"
                          aria-hidden="true"
                        />
                      ) : isMainPlaying ? (
                        <span className="flex flex-col items-center justify-center gap-0.5">
                          <span
                            className="audio-eq-wave"
                            aria-hidden="true"
                          >
                            <span className="audio-eq-bar" />
                            <span className="audio-eq-bar" />
                            <span className="audio-eq-bar" />
                          </span>
                          <span className="flex items-center gap-0.5 font-mono text-[9px] font-semibold opacity-90">
                            <Square
                              className="h-2 w-2 fill-current"
                              aria-hidden="true"
                            />
                            <span>dur</span>
                          </span>
                        </span>
                      ) : (
                        <Volume2
                          className="h-6 w-6 sm:h-7 sm:w-7"
                          aria-hidden="true"
                        />
                      )}
                    </m.button>
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <p
                      data-testid="lc-playback-caption"
                      className="truncate text-[13px] font-medium text-foreground sm:text-[14px]"
                    >
                      {playbackCaption}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {/* Tek Tuş Hız Döngüsü: Normal 1.0× -> Yavaş 0.78× -> Tane tane -> Normal 1.0× */}
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_BUTTON}
                        data-testid="lc-speed-cycle-btn"
                        data-speed-mode={speed}
                        onClick={handleCycleSpeed}
                        aria-label={`Okuma hızı: ${currentSpeedMode.label}. Sonraki mod için dokun: ${nextSpeedMode.label}`}
                        title={`Sonraki: ${nextSpeedMode.label}`}
                        className={cn(
                          "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                          speed === "articulated"
                            ? "border-teal-600/50 bg-teal-600/[0.11] font-semibold text-teal-800 dark:border-teal-400/50 dark:bg-teal-400/[0.12] dark:text-teal-200"
                            : speed === "slow"
                              ? "border-foreground/25 bg-foreground/[0.06] font-semibold text-foreground"
                              : "border-border/80 bg-background/65 text-foreground/90 hover:border-foreground/25 hover:bg-background"
                        )}
                      >
                        {speed === "articulated" ? (
                          <AudioLines
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Gauge
                            className="h-3.5 w-3.5 shrink-0 opacity-80"
                            aria-hidden="true"
                          />
                        )}
                        <span className="font-mono text-[11.5px] tabular-nums">
                          {currentSpeedMode.label}
                        </span>
                        <span
                          aria-hidden="true"
                          className="ml-0.5 inline-flex items-center gap-0.5"
                        >
                          {LISTENING_PLAYBACK_MODES.map((m, i) => (
                            <span
                              key={m.id}
                              className={cn(
                                "h-1 w-1 rounded-full transition-opacity",
                                i === currentSpeedStepIdx
                                  ? "bg-current opacity-100"
                                  : "bg-current opacity-25"
                              )}
                            />
                          ))}
                        </span>
                      </m.button>

                      {!isAnswered ? (
                        <button
                          type="button"
                          data-testid="lc-reveal-text-btn"
                          aria-expanded={isTextDrawerOpen}
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setShowLiveText((prev) => !prev);
                          }}
                          className={cn(
                            "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                            isTextDrawerOpen
                              ? "border-teal-600/45 bg-teal-600/[0.09] text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                              : "border-border/80 bg-background/65 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                          )}
                        >
                          {isTextDrawerOpen ? (
                            <>
                              <EyeOff
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Gizle</span>
                            </>
                          ) : (
                            <>
                              <Eye
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Metni gör</span>
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Etkileşimli Cümle Seçici (1. Cümle / 2. Cümle / 3. Cümle) */}
                <div
                  role="group"
                  aria-label="Cümleleri tek tek dinle"
                  className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2"
                >
                  {passage.sentences.map((_, sIdx) => {
                    const isThisActive =
                      activeSentenceIdx === sIdx && playbackStatus !== "idle";
                    const isThisLoading =
                      isThisActive && playbackStatus === "loading";
                    const isThisSpeaking =
                      isThisActive && playbackStatus === "speaking";
                    const isPastInSequence =
                      isMainPlaying &&
                      activeSentenceIdx !== null &&
                      sIdx < activeSentenceIdx;

                    return (
                      <m.button
                        key={`${passage.id}-track-${sIdx}`}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_BUTTON}
                        data-testid={`lc-sentence-btn-${sIdx}`}
                        aria-pressed={isThisActive}
                        aria-label={
                          isThisActive
                            ? `${sIdx + 1}. cümleyi durdur`
                            : `${sIdx + 1}. cümleyi tek başına dinle`
                        }
                        onClick={() => handlePlaySingleSentence(sIdx)}
                        className={cn(
                          "group relative flex min-h-[40px] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border px-2 py-1.5 transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-[42px]",
                          isThisActive
                            ? "border-teal-600/55 bg-teal-600/[0.11] text-teal-800 dark:border-teal-400/55 dark:bg-teal-400/[0.12] dark:text-teal-200"
                            : "border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:bg-background hover:text-foreground"
                        )}
                      >
                        <span className="inline-flex items-center gap-1 font-mono text-[11.5px] font-medium whitespace-nowrap tabular-nums sm:text-[12px]">
                          {isThisLoading ? (
                            <Loader2
                              className="h-3 w-3 animate-spin"
                              aria-hidden="true"
                            />
                          ) : isThisSpeaking ? (
                            <span
                              className="audio-eq-wave text-teal-600 dark:text-teal-300"
                              aria-hidden="true"
                            >
                              <span className="audio-eq-bar" />
                              <span className="audio-eq-bar" />
                              <span className="audio-eq-bar" />
                            </span>
                          ) : (
                            <Volume2
                              className="h-3 w-3 opacity-75 transition-opacity group-hover:opacity-100"
                              aria-hidden="true"
                            />
                          )}
                          <span>{sIdx + 1}. Cümle</span>
                        </span>

                        <span
                          aria-hidden="true"
                          className="h-[2px] w-full overflow-hidden rounded-full bg-foreground/10"
                        >
                          <span
                            className={cn(
                              "block h-full w-full origin-left rounded-full transition-transform duration-300",
                              isThisActive
                                ? "scale-x-100 bg-teal-600 dark:bg-teal-400"
                                : isPastInSequence
                                  ? "scale-x-100 bg-teal-600/45 dark:bg-teal-400/45"
                                  : "scale-x-0 bg-teal-600/60"
                            )}
                          />
                        </span>
                      </m.button>
                    );
                  })}
                </div>

                {/* Açılır Metin Çekmecesi (İsteğe Bağlı) */}
                <AnimatePresence initial={false}>
                  {isTextDrawerOpen ? (
                    <m.div
                      key="drawer-text"
                      data-testid="lc-live-transcript"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="mt-3 w-full text-left"
                    >
                      <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/75 bg-background/70">
                        {passage.sentences.map((sent, sIdx) => {
                          const isSpeakingThis =
                            activeSentenceIdx === sIdx &&
                            playbackStatus !== "idle";
                          return (
                            <button
                              key={`${passage.id}-live-${sIdx}`}
                              type="button"
                              data-testid={`lc-live-sent-${sIdx}`}
                              onClick={() => handlePlaySingleSentence(sIdx)}
                              className={cn(
                                "group flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                                isSpeakingThis
                                  ? "bg-teal-600/[0.09] dark:bg-teal-400/[0.11]"
                                  : "hover:bg-foreground/[0.03]"
                              )}
                            >
                              <span
                                className={cn(
                                  "mt-0.5 shrink-0 font-mono text-[11px] font-semibold tabular-nums",
                                  isSpeakingThis
                                    ? "text-teal-700 dark:text-teal-300"
                                    : "text-muted-foreground/75"
                                )}
                              >
                                0{sIdx + 1}
                              </span>
                              <span className="min-w-0 flex-1 text-[14px] leading-relaxed text-foreground">
                                {speed === "articulated" &&
                                sent.breathGroups.length > 1
                                  ? sent.breathGroups.map((group, gIdx) => (
                                      <span key={gIdx}>
                                        {gIdx > 0 ? (
                                          <span
                                            aria-hidden="true"
                                            data-testid="lc-breath-divider"
                                            className="mx-1.5 font-mono text-[12px] font-semibold text-teal-600/75 dark:text-teal-400/75"
                                          >
                                            /
                                          </span>
                                        ) : null}
                                        <span>{group}</span>
                                      </span>
                                    ))
                                  : sent.en}
                              </span>
                              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors group-hover:text-foreground">
                                {isSpeakingThis ? (
                                  <span
                                    className="audio-eq-wave text-teal-600 dark:text-teal-300"
                                    aria-hidden="true"
                                  >
                                    <span className="audio-eq-bar" />
                                    <span className="audio-eq-bar" />
                                    <span className="audio-eq-bar" />
                                  </span>
                                ) : (
                                  <Volume2
                                    className="h-3.5 w-3.5 opacity-65 group-hover:opacity-100"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p
                        data-testid="lc-live-transcript-hint"
                        className="mt-1.5 px-1 text-[11px] text-muted-foreground"
                      >
                        {speed === "articulated"
                          ? "Cümleye dokunup tekrar dinle · / işaretleri doğal durakları gösterir."
                          : "Cümleye dokunarak yalnızca o cümleyi tekrar dinleyebilirsin."}
                      </p>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </section>

              {/* 2. Soru ve 3 Yakın Anlamlı Seçenek (İlk Ekranda Doğrudan Görünür) */}
              <section aria-label="Kavrama sorusu" className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
                  <h3
                    data-testid="lc-question-text"
                    className="text-[15.5px] leading-snug font-semibold tracking-[-0.01em] text-balance text-foreground sm:text-[17.5px]"
                  >
                    {passage.questionTr}
                  </h3>
                  {evaluation ? (
                    <span
                      data-testid="lc-verdict-label"
                      className={cn(
                        "inline-flex items-center gap-1 text-[12.5px] font-semibold",
                        evaluation.isCorrect
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {evaluation.isCorrect ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Doğru kavradın</span>
                        </>
                      ) : (
                        <>
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Çeldiriciye yakalandın</span>
                        </>
                      )}
                    </span>
                  ) : null}
                </div>

                <div data-testid="lc-options-list" className="space-y-2">
                  {passage.options.map((opt, idx) => {
                    const optionIdx = idx as 0 | 1 | 2;
                    const isSelected = selectedChoice === optionIdx;
                    const isCorrectOption = passage.correctIndex === optionIdx;
                    const showAsCorrect = isAnswered && isCorrectOption;
                    const showAsWrong =
                      isAnswered && isSelected && !isCorrectOption;
                    const showAsOther =
                      isAnswered && !showAsCorrect && !showAsWrong;

                    return (
                      <m.button
                        key={`${passage.id}-opt-${idx}`}
                        type="button"
                        data-testid={`lc-option-${idx}`}
                        disabled={isAnswered}
                        whileTap={isAnswered ? undefined : { scale: 0.99 }}
                        transition={SPRING_BUTTON}
                        onClick={() => handleSelectOption(optionIdx)}
                        className={cn(
                          "group w-full rounded-2xl border px-3.5 py-3 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-4",
                          !isAnswered &&
                            "cursor-pointer border-border/80 bg-card/85 hover:border-foreground/30 hover:bg-card",
                          showAsCorrect &&
                            "border-teal-600/55 bg-teal-600/[0.08] dark:border-teal-400/50 dark:bg-teal-400/[0.09]",
                          showAsWrong &&
                            "border-rose-500/55 bg-rose-500/[0.08] dark:border-rose-400/50 dark:bg-rose-400/[0.10]",
                          showAsOther &&
                            "border-border/60 bg-card/45 opacity-80"
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold transition-colors",
                              !isAnswered &&
                                "bg-secondary text-foreground/85 group-hover:bg-primary group-hover:text-primary-foreground",
                              showAsCorrect &&
                                "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950",
                              showAsWrong &&
                                "bg-rose-600 text-white dark:bg-rose-400 dark:text-slate-950",
                              showAsOther &&
                                "bg-secondary/70 text-muted-foreground"
                            )}
                          >
                            {showAsCorrect ? (
                              <Check className="h-4 w-4" aria-hidden="true" />
                            ) : showAsWrong ? (
                              <X className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              OPTION_LETTERS[idx]
                            )}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[14px] leading-snug font-medium text-foreground sm:text-[15px]">
                                {opt.textTr}
                              </span>
                              {showAsCorrect ? (
                                <span className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                                  Doğru cevap
                                </span>
                              ) : showAsWrong ? (
                                <span className="font-mono text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                                  Seçtiğin çeldirici
                                </span>
                              ) : null}
                            </div>

                            {isAnswered ? (
                              <p
                                data-testid={`lc-option-why-${idx}`}
                                className={cn(
                                  "text-[12.5px] leading-relaxed sm:text-[13px]",
                                  showAsCorrect
                                    ? "text-foreground/85"
                                    : "text-muted-foreground"
                                )}
                              >
                                {opt.whyTr}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </m.button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Cevap Sonrası: İnteraktif Transkript + Kanıt Vurgusu + Öğretmen Notu */}
              <AnimatePresence initial={false}>
                {isAnswered ? (
                  <m.section
                    key={`lc-review-${passage.id}`}
                    data-testid="lc-transcript-panel"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                    className="glass-card space-y-4 rounded-[24px] p-4 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">
                          Dinlediğin Metin ve Kanıt Noktası
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Tekrar dinlemek için cümle yanındaki hoparlöre dokun.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid="lc-toggle-translation"
                        onClick={() => setShowTranslation((v) => !v)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border/75 bg-background/60 px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {showTranslation ? (
                          <>
                            <EyeOff
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Çeviriyi gizle</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Çeviriyi göster</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="divide-y divide-border/60 rounded-2xl border border-border/70 bg-background/55">
                      {passage.sentences.map((sent, sIdx) => {
                        const segments = splitSentenceWithEvidence(
                          sent.en,
                          passage.keyEvidenceEn
                        );
                        const isPlayingThis =
                          singleSentenceIdx === sIdx &&
                          playbackStatus !== "idle";

                        return (
                          <div
                            key={`${passage.id}-sent-${sIdx}`}
                            className="flex items-start justify-between gap-3 px-3.5 py-3 sm:px-4 sm:py-3.5"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-[14px] leading-relaxed text-foreground sm:text-[15px]">
                                {segments.map((seg, segIdx) =>
                                  seg.highlighted ? (
                                    <mark
                                      key={segIdx}
                                      data-testid="lc-evidence-highlight"
                                      className="rounded-md bg-teal-600/16 px-1 py-0.5 font-semibold text-teal-900 dark:bg-teal-400/20 dark:text-teal-200"
                                    >
                                      {seg.text}
                                    </mark>
                                  ) : (
                                    <span key={segIdx}>{seg.text}</span>
                                  )
                                )}
                              </p>
                              {showTranslation ? (
                                <p className="text-[12.5px] leading-relaxed text-muted-foreground sm:text-[13px]">
                                  {sent.tr}
                                </p>
                              ) : null}
                            </div>

                            <button
                              type="button"
                              data-testid={`lc-replay-sent-${sIdx}`}
                              onClick={() => handlePlaySingleSentence(sIdx)}
                              aria-label={`${sIdx + 1}. cümleyi dinle`}
                              className={cn(
                                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                                isPlayingThis
                                  ? "border-teal-600/50 bg-teal-600/15 text-teal-700 dark:border-teal-400/50 dark:text-teal-300"
                                  : "border-border/75 bg-card text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {isPlayingThis ? (
                                <span
                                  className="audio-eq-wave"
                                  aria-hidden="true"
                                >
                                  <span className="audio-eq-bar" />
                                  <span className="audio-eq-bar" />
                                  <span className="audio-eq-bar" />
                                </span>
                              ) : (
                                <Volume2
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Öğretmen Strateji Notu */}
                    <div className="rounded-xl border border-border/70 bg-background/70 px-4 py-3">
                      <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        Öğretmen Notu · {LISTENING_SKILL_LABELS[passage.skill]}
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-foreground/90 sm:text-[13.5px]">
                        {passage.teacherNoteTr}
                      </p>
                    </div>

                    {/* Alt Aksiyonlar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <button
                        type="button"
                        data-testid="lc-retry-btn"
                        onClick={handleRetryCurrent}
                        className="glass-control inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-foreground"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Tekrar dinle</span>
                      </button>

                      <m.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        transition={SPRING_BUTTON}
                        data-testid="lc-next-btn"
                        onClick={handleNext}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                      >
                        <span>
                          {safeIdx + 1 >= filteredPassages.length
                            ? "Set özetini gör"
                            : "Sonraki parça"}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </m.button>
                    </div>
                  </m.section>
                ) : null}
              </AnimatePresence>

              {/* 4. Kompakt Parça Gezgini (Seviyede 1–20, Tümü modunda akıllı pencere) */}
              <nav
                aria-label="Parça gezgini"
                className="flex flex-wrap items-center justify-center gap-1.5 pt-1 sm:gap-1"
              >
                {visibleDotIndices[0] > 0 ? (
                  <>
                    <button
                      type="button"
                      data-testid="lc-dot-0"
                      onClick={() => navigateToIndex(0)}
                      aria-label={`1. parça: ${filteredPassages[0].topicTr}`}
                      className="inline-flex h-8 min-w-[31px] items-center justify-center rounded-lg border border-border/70 bg-card/60 font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums transition-colors hover:text-foreground touch-manipulation focus-visible:outline-2 focus-visible:outline-ring sm:min-w-[30px]"
                    >
                      1
                    </button>
                    <span
                      aria-hidden="true"
                      className="px-0.5 font-mono text-[11px] text-muted-foreground/60"
                    >
                      …
                    </span>
                  </>
                ) : null}

                {visibleDotIndices.map((idx) => {
                  const p = filteredPassages[idx];
                  if (!p) return null;
                  const rec = progress.records[p.id];
                  const isCurrent = idx === safeIdx;
                  const mastered = Boolean(rec?.mastered);
                  const attemptedWrong = Boolean(rec && !rec.mastered);

                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`lc-dot-${idx}`}
                      onClick={() => navigateToIndex(idx)}
                      aria-label={`${idx + 1}. parça: ${p.topicTr}${
                        mastered ? " (doğru çözüldü)" : ""
                      }`}
                      aria-current={isCurrent ? "step" : undefined}
                      className={cn(
                        "inline-flex h-8 min-w-[31px] items-center justify-center rounded-lg px-1.5 font-mono text-[11.5px] font-medium tabular-nums transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring sm:min-w-[30px]",
                        isCurrent
                          ? "bg-primary font-semibold text-primary-foreground"
                          : mastered
                            ? "border border-teal-600/35 bg-teal-600/12 text-teal-800 dark:border-teal-400/35 dark:text-teal-300"
                            : attemptedWrong
                              ? "border border-rose-500/35 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:text-rose-300"
                              : "border border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}

                {visibleDotIndices.length > 0 &&
                visibleDotIndices[visibleDotIndices.length - 1] <
                  filteredPassages.length - 1 ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="px-0.5 font-mono text-[11px] text-muted-foreground/60"
                    >
                      …
                    </span>
                    <button
                      type="button"
                      data-testid={`lc-dot-${filteredPassages.length - 1}`}
                      onClick={() =>
                        navigateToIndex(filteredPassages.length - 1)
                      }
                      aria-label={`${filteredPassages.length}. parça: ${
                        filteredPassages[filteredPassages.length - 1].topicTr
                      }`}
                      className="inline-flex h-8 min-w-[31px] items-center justify-center rounded-lg border border-border/70 bg-card/60 px-1.5 font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums transition-colors hover:text-foreground touch-manipulation focus-visible:outline-2 focus-visible:outline-ring sm:min-w-[30px]"
                    >
                      {filteredPassages.length}
                    </button>
                  </>
                ) : null}
              </nav>
            </m.div>
          )}
        </AnimatePresence>

        {optionsSheet}
      </div>
    );
  }
);
