"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  LISTENING_LEVEL_ORDER,
  LISTENING_SKILL_LABELS,
  type ListeningPassage,
} from "@/lib/ingilizce/listening-comprehension-data";
import {
  computeListeningStats,
  countPassagesByLevel,
  evaluateListeningChoice,
  filterListeningPassages,
  loadListeningProgress,
  recordListeningAttempt,
  splitSentenceWithEvidence,
  subscribeListeningComprehensionProgress,
  type ListeningLevelFilter,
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
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onOpenSettings: () => void;
}

type PlaybackSpeed = "normal" | "slow";
type PlaybackStatus = "idle" | "loading" | "speaking";
type ActiveDrawer = "none" | "text" | "voice";

const OPTION_LETTERS = ["A", "B", "C"] as const;
const BETWEEN_SENTENCE_PAUSE_MS = 320;
const SPEED_RATES: Record<PlaybackSpeed, number> = {
  normal: 1,
  slow: 0.78,
};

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
  return compact.length > 14 ? `${compact.slice(0, 13)}…` : compact;
}

export const ListeningComprehensionView = memo(
  function ListeningComprehensionView({
    settings,
    settingsOpen = false,
    onUpdateSettings,
    onOpenSettings,
  }: ListeningComprehensionViewProps) {
    const prefersReduced = Boolean(useReducedMotion());

    const [levelFilter, setLevelFilter] = useState<ListeningLevelFilter>("ALL");
    const [progress, setProgress] = useState(() => loadListeningProgress());
    const [currentIdx, setCurrentIdx] = useState(0);
    const [selectedChoice, setSelectedChoice] = useState<0 | 1 | 2 | null>(null);
    const [speed, setSpeed] = useState<PlaybackSpeed>("normal");
    const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>("none");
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

    const levelCounts = useMemo(() => countPassagesByLevel(), []);
    const filteredPassages = useMemo(
      () => filterListeningPassages(levelFilter),
      [levelFilter]
    );

    const safeIdx =
      filteredPassages.length > 0
        ? Math.min(currentIdx, filteredPassages.length - 1)
        : 0;
    const passage: ListeningPassage | null = filteredPassages[safeIdx] ?? null;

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

    const playPassageSequentially = useCallback(
      (
        targetPassage: ListeningPassage,
        targetSpeed: PlaybackSpeed,
        overrideAudio?: {
          accent?: TtsAccent;
          engine?: TtsEngineId;
          voice?: string;
        }
      ) => {
        stopPassageAudio();
        unlockAudioPlayback();

        const sessionId = playSessionRef.current;
        const rate = SPEED_RATES[targetSpeed];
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
            prefetchSpeech(nextSentence.en, accent);
          }

          const started = speakText(sentence.en, {
            accent,
            rate,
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
                }, BETWEEN_SENTENCE_PAUSE_MS);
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
        overrideSpeed?: PlaybackSpeed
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
        const targetSpeed = overrideSpeed ?? speed;

        const started = speakText(sentence.en, {
          accent,
          rate: SPEED_RATES[targetSpeed],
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
        // Seçili nöral ses başka bir aksana aitse Otomatik'e döndür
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
        setActiveDrawer("none");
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

    const handleChangeLevel = useCallback(
      (nextLevel: ListeningLevelFilter) => {
        if (nextLevel === levelFilter) return;
        triggerHaptic("tap", settings.haptics);
        stopPassageAudio();
        setLevelFilter(nextLevel);
        setShowSummary(false);
        setSelectedChoice(null);
        setActiveDrawer("none");
        setListenCount(0);
        setCurrentIdx(0);
      },
      [levelFilter, settings.haptics, stopPassageAudio]
    );

    const handleSelectOption = useCallback(
      (choiceIndex: 0 | 1 | 2) => {
        if (!passage || selectedChoice !== null) return;
        const evalResult = evaluateListeningChoice(passage, choiceIndex);
        setSelectedChoice(choiceIndex);
        setActiveDrawer((prev) => (prev === "text" ? "none" : prev));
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
      setActiveDrawer("none");
      if (passage) {
        playPassageSequentially(passage, speed);
      }
    }, [passage, playPassageSequentially, settings.haptics, speed]);

    // Masaüstü klavye kısayolları: Space/R tümünü dinle, 1-3 şık seç, Enter/Sağ Ok sonraki
    useEffect(() => {
      if (settingsOpen || showSummary || !passage) return;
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
      passage,
      selectedChoice,
      settingsOpen,
      showSummary,
    ]);

    const isAnswered = selectedChoice !== null;
    const evaluation = useMemo(() => {
      if (!passage || selectedChoice === null) return null;
      return evaluateListeningChoice(passage, selectedChoice);
    }, [passage, selectedChoice]);

    const isMainPlaying = playbackStatus !== "idle" && singleSentenceIdx === null;
    const isTextDrawerOpen = activeDrawer === "text" && !isAnswered;
    const isVoiceDrawerOpen = activeDrawer === "voice";
    const progressRatio =
      filteredPassages.length > 0
        ? filteredStats.masteredCount / filteredPassages.length
        : 0;

    if (!passage) {
      return null;
    }

    const playbackCaption =
      singleSentenceIdx !== null && playbackStatus !== "idle"
        ? `${singleSentenceIdx + 1}. cümle tek başına okunuyor`
        : isMainPlaying && activeSentenceIdx !== null
          ? `Cümle ${activeSentenceIdx + 1} / ${passage.sentences.length} okunuyor…`
          : listenCount > 0
            ? "Tümünü tekrar dinle veya aşağıdan tek cümle seç"
            : `Hoparlöre dokun — ${passage.sentences.length} cümleyi art arda ya da tek tek dinle`;

    return (
      <div
        data-testid="listening-comprehension-view"
        className="mx-auto w-full max-w-[780px] space-y-4 sm:space-y-5"
      >
        {/* Üst Kontrol Şeridi: Seviye Filtresi + İlerleme Özeti */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="CEFR seviye filtresi"
            className="glass-track isolate inline-flex w-full items-center gap-1 overflow-x-auto rounded-xl p-1 sm:w-auto"
          >
            {(["ALL", ...LISTENING_LEVEL_ORDER] as const).map((lvl) => {
              const active = levelFilter === lvl;
              const count = levelCounts[lvl];
              return (
                <button
                  key={lvl}
                  type="button"
                  data-testid={`lc-filter-${lvl}`}
                  aria-pressed={active}
                  onClick={() => handleChangeLevel(lvl)}
                  className={cn(
                    "relative inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors sm:flex-initial touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    active
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active ? (
                    <m.span
                      layoutId="lc-level-filter-pill"
                      transition={SPRING_TAB}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-card shadow-xs ring-1 ring-border"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1">
                    <span>{lvl === "ALL" ? "Tümü" : lvl}</span>
                    <span className="font-mono text-[11px] opacity-70 tabular-nums">
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div
            data-testid="lc-global-stats"
            className="flex items-center gap-2 px-1 font-mono text-[12px] text-muted-foreground tabular-nums sm:justify-end"
          >
            <span>
              <strong className="font-semibold text-foreground">
                {filteredStats.masteredCount}/{filteredStats.totalPassages}
              </strong>{" "}
              kavrandı
            </span>
            {globalStats.accuracyPct !== null ? (
              <>
                <span aria-hidden="true">·</span>
                <span>İlk deneme %{globalStats.accuracyPct}</span>
              </>
            ) : null}
          </div>
        </div>

        {/* İnce 2px Kavrama İlerleme Çizgisi */}
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
          <m.div
            initial={false}
            animate={{ scaleX: progressRatio }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            className="h-full w-full origin-left bg-teal-600 dark:bg-teal-400"
          />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {showSummary ? (
            <m.section
              key="lc-summary"
              data-testid="lc-summary-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="glass-card rounded-[28px] p-6 text-center sm:p-8"
            >
              <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-teal-500/35 bg-teal-500/12 text-teal-700 dark:text-teal-300">
                <Check className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-mono text-xs text-muted-foreground">
                {levelFilter === "ALL" ? "20 Parça" : `${levelFilter} Seviyesi`} · Dinle ve Anla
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
                {levelFilter !== "ALL" ? (
                  <button
                    type="button"
                    onClick={() => handleChangeLevel("ALL")}
                    className="glass-control inline-flex min-h-[46px] items-center justify-center rounded-xl px-5 text-sm font-medium text-foreground"
                  >
                    Tüm 20 parçayı gör
                  </button>
                ) : null}
              </div>
            </m.section>
          ) : (
            <m.div
              key={passage.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
              className="space-y-4"
            >
              {/* 1. Odak Noktası: Merkezi Dinleme Sahnesi */}
              <section
                aria-label="Dinleme sahnesi"
                className="glass-card rounded-[28px] p-4 sm:p-6"
              >
                {/* Üst Bilgi Satırı (Kutusuz Temiz Tipografi) */}
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-3">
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
                      className="min-w-[50px] text-center font-mono text-[12px] text-muted-foreground tabular-nums"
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

                {/* Merkezi Hoparlör Düğmesi + Etkileşimli Cümle Seçici */}
                <div className="flex flex-col items-center pt-5 pb-1 text-center">
                  <div className="relative flex items-center justify-center">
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
                        "relative inline-flex h-20 w-20 items-center justify-center rounded-full border transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:h-[84px] sm:w-[84px]",
                        isMainPlaying
                          ? "border-teal-600/50 bg-teal-600 text-white shadow-sm dark:border-teal-400/50 dark:bg-teal-500 dark:text-slate-950"
                          : "border-foreground/15 bg-primary text-primary-foreground shadow-sm hover:opacity-92"
                      )}
                    >
                      {playbackStatus === "loading" &&
                      singleSentenceIdx === null ? (
                        <Loader2
                          className="h-8 w-8 animate-spin"
                          aria-hidden="true"
                        />
                      ) : isMainPlaying ? (
                        <span className="flex flex-col items-center justify-center gap-1">
                          <span
                            className="audio-eq-wave audio-eq-wave-lg"
                            aria-hidden="true"
                          >
                            <span className="audio-eq-bar" />
                            <span className="audio-eq-bar" />
                            <span className="audio-eq-bar" />
                          </span>
                          <span className="flex items-center gap-1 font-mono text-[10px] font-semibold opacity-90">
                            <Square
                              className="h-2.5 w-2.5 fill-current"
                              aria-hidden="true"
                            />
                            <span>durdur</span>
                          </span>
                        </span>
                      ) : (
                        <Volume2
                          className="h-8 w-8 sm:h-9 sm:w-9"
                          aria-hidden="true"
                        />
                      )}
                    </m.button>
                  </div>

                  <p
                    data-testid="lc-playback-caption"
                    className="mt-3.5 text-[13.5px] font-medium text-foreground sm:text-sm"
                  >
                    {playbackCaption}
                  </p>

                  {/* Etkileşimli Cümle Seçici (1. Cümle / 2. Cümle / 3. Cümle) */}
                  <div
                    role="group"
                    aria-label="Cümleleri tek tek dinle"
                    className="mt-3.5 grid w-full max-w-[400px] grid-cols-3 gap-2"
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
                            "group relative flex min-h-[42px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                            isThisActive
                              ? "border-teal-600/55 bg-teal-600/[0.11] text-teal-800 dark:border-teal-400/55 dark:bg-teal-400/[0.12] dark:text-teal-200"
                              : "border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:bg-background hover:text-foreground"
                          )}
                        >
                          <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-medium whitespace-nowrap tabular-nums">
                            {isThisLoading ? (
                              <Loader2
                                className="h-3.5 w-3.5 animate-spin"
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
                                className="h-3.5 w-3.5 opacity-75 transition-opacity group-hover:opacity-100"
                                aria-hidden="true"
                              />
                            )}
                            <span>{sIdx + 1}. Cümle</span>
                          </span>

                          {/* Dahili akustik durum çizgisi */}
                          <span
                            aria-hidden="true"
                            className="h-[2.5px] w-full overflow-hidden rounded-full bg-foreground/10"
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

                  {/* Alt Yardımcı Araç Çubuğu: Hız · Metni Gör · Ses Değiştir */}
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <div
                      role="group"
                      aria-label="Okuma hızı"
                      className="glass-track isolate inline-flex items-center gap-0.5 rounded-xl p-1"
                    >
                      {(
                        [
                          { id: "normal" as const, label: "Normal 1.0×" },
                          { id: "slow" as const, label: "Yavaş 0.78×" },
                        ] as const
                      ).map((opt) => {
                        const active = speed === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`lc-speed-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => {
                              triggerHaptic("tap", settings.haptics);
                              setSpeed(opt.id);
                              if (isMainPlaying) {
                                playPassageSequentially(passage, opt.id);
                              } else if (
                                singleSentenceIdx !== null &&
                                playbackStatus !== "idle"
                              ) {
                                handlePlaySingleSentence(
                                  singleSentenceIdx,
                                  undefined,
                                  opt.id
                                );
                              }
                            }}
                            className={cn(
                              "relative min-h-[34px] rounded-lg px-2.5 font-mono text-[11.5px] font-medium whitespace-nowrap transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                              active
                                ? "font-semibold text-foreground"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {active ? (
                              <m.span
                                layoutId="lc-speed-pill"
                                transition={SPRING_TAB}
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-card shadow-xs ring-1 ring-border"
                              />
                            ) : null}
                            <span className="relative z-10">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {!isAnswered ? (
                      <button
                        type="button"
                        data-testid="lc-reveal-text-btn"
                        aria-expanded={isTextDrawerOpen}
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setActiveDrawer((prev) =>
                            prev === "text" ? "none" : "text"
                          );
                        }}
                        className={cn(
                          "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                          isTextDrawerOpen
                            ? "border-teal-600/45 bg-teal-600/[0.09] text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                            : "border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                        )}
                      >
                        {isTextDrawerOpen ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Metni gizle</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Metni gör</span>
                          </>
                        )}
                      </button>
                    ) : null}

                    <button
                      type="button"
                      data-testid="lc-voice-toggle-btn"
                      aria-expanded={isVoiceDrawerOpen}
                      aria-label="Konuşan sesi ve aksanı değiştir"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        setActiveDrawer((prev) =>
                          prev === "voice" ? "none" : "voice"
                        );
                      }}
                      className={cn(
                        "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                        isVoiceDrawerOpen
                          ? "border-teal-600/45 bg-teal-600/[0.09] text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                          : "border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                      )}
                    >
                      <AudioLines className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="max-w-[130px] truncate">
                        Ses · {compactVoiceLabel}
                      </span>
                      <ChevronDown
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                          isVoiceDrawerOpen && "rotate-180"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Açılır Çekmeceler: Tek Tıkla Komple Metin VEYA Hızlı Ses Seçici */}
                  <AnimatePresence mode="wait" initial={false}>
                    {isTextDrawerOpen ? (
                      <m.div
                        key="drawer-text"
                        data-testid="lc-live-transcript"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="mt-4 w-full text-left"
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
                                  "group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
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
                                <span className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-foreground">
                                  {sent.en}
                                </span>
                                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors group-hover:text-foreground">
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
                        <p className="mt-2 px-1 text-[11.5px] text-muted-foreground">
                          İstediğin cümleye dokunarak yalnızca o cümleyi tekrar dinleyebilirsin.
                        </p>
                      </m.div>
                    ) : isVoiceDrawerOpen ? (
                      <m.div
                        key="drawer-voice"
                        data-testid="lc-voice-panel"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                        className="mt-4 w-full rounded-2xl border border-border/75 bg-background/75 p-4 text-left"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
                          <div>
                            <div className="text-[13px] font-semibold text-foreground">
                              Konuşan Sesi Değiştir
                            </div>
                            <div className="text-[11.5px] text-muted-foreground">
                              Anlaşılmayan cümlelerde farklı motor, aksan veya konuşmacı dene.
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid="lc-voice-test-btn"
                            onClick={() => handlePlaySingleSentence(0)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-teal-600/40 bg-teal-600/[0.09] px-3 text-[12px] font-medium text-teal-800 transition-colors hover:bg-teal-600/[0.15] dark:border-teal-400/40 dark:text-teal-200"
                          >
                            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                            <span>1. cümleyle dene</span>
                          </button>
                        </div>

                        {/* Motor ve Aksan Anahtarları */}
                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                                      "relative min-h-[34px] rounded-lg px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors disabled:opacity-40",
                                      active
                                        ? "font-semibold text-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                    )}
                                  >
                                    {active ? (
                                      <m.span
                                        layoutId="lc-voice-engine-pill"
                                        transition={SPRING_TAB}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-card shadow-xs ring-1 ring-border"
                                      />
                                    ) : null}
                                    <span className="relative z-10">
                                      {eng.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[11px] font-medium text-muted-foreground">
                              İngilizce aksanı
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
                                      "relative min-h-[34px] rounded-lg px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                                      active
                                        ? "font-semibold text-foreground"
                                        : "text-muted-foreground hover:text-foreground"
                                    )}
                                  >
                                    {active ? (
                                      <m.span
                                        layoutId="lc-voice-accent-pill"
                                        transition={SPRING_TAB}
                                        aria-hidden="true"
                                        className="pointer-events-none absolute inset-0 z-0 rounded-lg bg-card shadow-xs ring-1 ring-border"
                                      />
                                    ) : null}
                                    <span className="relative z-10">
                                      {acc.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Konuşmacı Listesi */}
                        <div className="mt-3 space-y-1.5">
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {settings.ttsEngine === "local-neural"
                              ? "Nöral konuşmacılar"
                              : "Cihaz sesleri"}
                          </span>

                          {settings.ttsEngine === "local-neural" ? (
                            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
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
                                    onClick={() =>
                                      handleSelectNeuralVoice(voice.id)
                                    }
                                    className={cn(
                                      "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
                                      active
                                        ? "border-teal-600/55 bg-teal-600/[0.10] text-foreground dark:border-teal-400/55"
                                        : "border-border/70 bg-card/60 text-foreground/90 hover:border-foreground/25 hover:bg-card"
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
                            <div className="max-h-[172px] space-y-1 overflow-y-auto pr-0.5">
                              <button
                                type="button"
                                data-testid="lc-voice-opt-auto"
                                aria-pressed={
                                  !settings.ttsVoice ||
                                  settings.ttsVoice === "auto"
                                }
                                onClick={() => handleSelectBrowserVoice("auto")}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors",
                                  !settings.ttsVoice ||
                                    settings.ttsVoice === "auto"
                                    ? "border-teal-600/55 bg-teal-600/[0.10] font-semibold text-foreground dark:border-teal-400/55"
                                    : "border-border/70 bg-card/60 text-foreground/90 hover:border-foreground/25"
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
                                        "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] transition-colors",
                                        active
                                          ? "border-teal-600/55 bg-teal-600/[0.10] font-semibold text-foreground dark:border-teal-400/55"
                                          : "border-border/70 bg-card/60 text-foreground/90 hover:border-foreground/25"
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

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                          <button
                            type="button"
                            data-testid="lc-open-full-voice-settings"
                            onClick={() => {
                              stopPassageAudio();
                              onOpenSettings();
                            }}
                            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-teal-700 transition-colors hover:text-teal-600 dark:text-teal-300 dark:hover:text-teal-200"
                          >
                            <SlidersHorizontal
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Tüm ses paketlerini yönet</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveDrawer("none")}
                            className="text-[12px] font-medium text-muted-foreground hover:text-foreground"
                          >
                            Kapat
                          </button>
                        </div>
                      </m.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </section>

              {/* 2. Soru ve 3 Yakın Anlamlı Seçenek */}
              <section aria-label="Kavrama sorusu" className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <h3
                    data-testid="lc-question-text"
                    className="text-[17px] leading-snug font-semibold tracking-[-0.01em] text-balance text-foreground sm:text-[18px]"
                  >
                    {passage.questionTr}
                  </h3>
                  {evaluation ? (
                    <span
                      data-testid="lc-verdict-label"
                      className={cn(
                        "inline-flex items-center gap-1.5 text-[13px] font-semibold",
                        evaluation.isCorrect
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {evaluation.isCorrect ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Doğru kavradın</span>
                        </>
                      ) : (
                        <>
                          <X className="h-4 w-4" aria-hidden="true" />
                          <span>Çeldiriciye yakalandın</span>
                        </>
                      )}
                    </span>
                  ) : null}
                </div>

                <div data-testid="lc-options-list" className="space-y-2.5">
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
                          "group w-full rounded-2xl border p-4 text-left transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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
                        <div className="flex items-start gap-3.5">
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

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[14.5px] leading-snug font-medium text-foreground sm:text-[15px]">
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
                                  "text-[13px] leading-relaxed",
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
                    className="glass-card space-y-4 rounded-[24px] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">
                          Dinlediğin Metin ve Kanıt Noktası
                        </h4>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Herhangi bir cümleyi tek başına tekrar dinlemek için yanındaki hoparlöre dokun.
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
                            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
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
                            className="flex items-start justify-between gap-3 px-4 py-3.5"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-[14.5px] leading-relaxed text-foreground sm:text-[15px]">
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
                                <p className="text-[13px] leading-relaxed text-muted-foreground">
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
                      <p className="mt-1 text-[13.5px] leading-relaxed text-foreground/90">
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
                        <span>Tekrar dinle ve çöz</span>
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

              {/* 4. Kompakt Parça Gezgini (1–20 hızlı atlama + durum) */}
              <nav
                aria-label="Parça gezgini"
                className="flex flex-wrap items-center justify-center gap-1.5 pt-1"
              >
                {filteredPassages.map((p, idx) => {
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
                        "inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg font-mono text-[11.5px] font-medium tabular-nums transition-colors touch-manipulation focus-visible:outline-2 focus-visible:outline-ring",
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
              </nav>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);
