"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, m, useIsPresent, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  Check,
  Headphones,
  Loader2,
  MoreHorizontal,
  RotateCcw,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildAudioQuizQuestion,
  buildAudioQuizQueue,
  loadAudioQuizStats,
  saveAudioQuizStats,
  type AudioQuizDifficulty,
  type AudioQuizLength,
} from "@/lib/ingilizce/audio-quiz";
import { getDeckMeta, getTrackItems } from "@/lib/ingilizce/deck";
import {
  shouldKeepScreenAwake,
  useWakeLock,
} from "@/lib/ingilizce/device-media";
import { useEdgeSwipeBack } from "@/lib/ingilizce/edge-swipe";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_MICRO_POP,
} from "@/lib/ingilizce/motion-presets";
import {
  getNextAlternatingSpeakMode,
  getRateForSpeakMode,
  prefetchSpeech,
  speakText,
  stopSpeech,
  unlockAudioPlayback,
  type SpeakSpeedMode,
} from "@/lib/ingilizce/speech";
import type {
  DeckId,
  EnglishSettings,
  LexiconBundle,
  LexiconItem,
  MasteryStatus,
  ProgressRecord,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { EdgeSwipeIndicator } from "./edge-swipe-indicator";

const numberFmt = new Intl.NumberFormat("tr-TR");

export interface AudioQuizScreenProps {
  bundle: LexiconBundle;
  deckId: DeckId | "QUICK";
  difficulty: AudioQuizDifficulty;
  roundLength: AudioQuizLength;
  seed: number;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  settingsOpen: boolean;
  onBackToDecks: () => void;
  onOpenSettings: () => void;
  onRestartRound: () => void;
  onMarkStatus: (
    id: string,
    status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">
  ) => void;
}

type AudioVisualState = "idle" | "loading" | "speaking";

export const AudioQuizScreen = memo(function AudioQuizScreen({
  bundle,
  deckId,
  difficulty,
  roundLength,
  seed,
  progress,
  settings,
  settingsOpen,
  onBackToDecks,
  onOpenSettings,
  onRestartRound,
  onMarkStatus,
}: AudioQuizScreenProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const queue = useMemo(
    () => buildAudioQuizQueue(bundle, progress, deckId, roundLength, seed),
    // Oturum boyunca kuyruk kaymasın diye progress değişiminde sıfırlanmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bundle, deckId, roundLength, seed]
  );

  const deckItems = useMemo(() => {
    if (deckId === "QUICK" || deckId === "WEAK") return queue;
    return getTrackItems(bundle, deckId);
  }, [bundle, deckId, queue]);

  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestRoundStreak, setBestRoundStreak] = useState(0);
  const [missedItems, setMissedItems] = useState<LexiconItem[]>([]);
  const [finished, setFinished] = useState(false);

  const [audioState, setAudioState] = useState<AudioVisualState>("idle");
  const [lastSpeedMode, setLastSpeedMode] = useState<SpeakSpeedMode | null>(
    null
  );
  const [speakingOptionId, setSpeakingOptionId] = useState<string | null>(null);
  const [savedWeakIds, setSavedWeakIds] = useState<Record<string, boolean>>({});

  const quizRootRef = useRef<HTMLDivElement | null>(null);
  const lastSpeedModeRef = useRef<SpeakSpeedMode | null>(null);
  const isPresent = useIsPresent();
  const mountedRef = useRef(true);
  const autoPlayedKeyRef = useRef<string | null>(null);
  const accuracyTextRef = useRef<HTMLDivElement | null>(null);

  useWakeLock(
    shouldKeepScreenAwake({
      audioQuizActive: !finished && !settingsOpen && queue.length > 0,
    })
  );

  const edgeSwipe = useEdgeSwipeBack({
    containerRef: quizRootRef,
    enabled: !settingsOpen,
    onBack: () => {
      triggerHaptic("tap", settings.haptics);
      stopSpeech();
      onBackToDecks();
    },
  });

  const currentItem = !finished ? queue[index] ?? null : null;
  const nextItem = !finished ? queue[index + 1] ?? null : null;

  const currentQuestion = useMemo(() => {
    if (!currentItem) return null;
    return buildAudioQuizQuestion(currentItem, bundle.items, {
      difficulty,
      seed: seed + index * 7919 + 31,
      preferredDeckItems: deckItems,
    });
  }, [bundle.items, currentItem, deckItems, difficulty, index, seed]);

  const deckLabel = useMemo(() => {
    if (deckId === "QUICK") return "Hızlı Tur";
    const meta = getDeckMeta(deckId);
    return deckId === "WEAK" ? meta.label : deckId;
  }, [deckId]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isPresent) stopSpeech();
  }, [isPresent]);

  const speakTarget = useCallback(
    (mode: SpeakSpeedMode) => {
      if (!currentItem) return;
      unlockAudioPlayback();
      lastSpeedModeRef.current = mode;
      setLastSpeedMode(mode);
      setSpeakingOptionId(null);

      const started = speakText(currentItem.w, {
        accent: settings.accent,
        rate: getRateForSpeakMode(mode),
        engine: settings.ttsEngine,
        voice: settings.ttsVoice,
        partOfSpeech: currentItem.p,
        onLoading: () => {
          if (mountedRef.current) setAudioState("loading");
        },
        onStart: () => {
          if (mountedRef.current) setAudioState("speaking");
        },
        onEnd: () => {
          if (mountedRef.current) setAudioState("idle");
        },
        onCancel: () => {
          if (mountedRef.current) setAudioState("idle");
        },
        onError: (msg) => {
          if (mountedRef.current) setAudioState("idle");
          toast.error(msg);
        },
      });
      if (!started && mountedRef.current) {
        setAudioState("idle");
      }
    },
    [currentItem, settings.accent, settings.ttsEngine, settings.ttsVoice]
  );

  // Her yeni soruda hedef kelimeyi otomatik olarak normal öğretmen hızında seslendir
  // ve bir sonraki soruyu arka planda önbelleğe al.
  useEffect(() => {
    if (!isPresent || !currentItem || finished || settingsOpen) return;
    const playKey = `${seed}:${index}:${currentItem.id}`;
    if (autoPlayedKeyRef.current === playKey) return;

    lastSpeedModeRef.current = null;
    setLastSpeedMode(null);
    setSpeakingOptionId(null);

    const timer = setTimeout(() => {
      if (mountedRef.current) {
        autoPlayedKeyRef.current = playKey;
        speakTarget("normal");
      }
    }, 140);

    const controller = new AbortController();
    const prefetchTimer = setTimeout(() => {
      if (nextItem) {
        prefetchSpeech(
          nextItem.w,
          settings.accent,
          nextItem.p,
          settings.rate,
          controller.signal
        );
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      clearTimeout(prefetchTimer);
      controller.abort();
    };
  }, [currentItem, finished, index, isPresent, nextItem, seed, settings.accent, settings.rate, settingsOpen, speakTarget]);

  const handlePlayToggle = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    const nextMode = getNextAlternatingSpeakMode(lastSpeedModeRef.current);
    speakTarget(nextMode);
  }, [settings.haptics, speakTarget]);

  const handleSpeakOption = useCallback(
    (item: LexiconItem, e: React.MouseEvent) => {
      e.stopPropagation();
      unlockAudioPlayback();
      setAudioState("idle");
      setSpeakingOptionId(item.id);
      speakText(item.w, {
        accent: settings.accent,
        rate: 1,
        engine: settings.ttsEngine,
        voice: settings.ttsVoice,
        partOfSpeech: item.p,
        onEnd: () => {
          if (mountedRef.current) {
            setSpeakingOptionId((prev) => (prev === item.id ? null : prev));
          }
        },
        onCancel: () => {
          if (mountedRef.current) {
            setSpeakingOptionId((prev) => (prev === item.id ? null : prev));
          }
        },
        onError: (msg) => {
          if (mountedRef.current) setSpeakingOptionId(null);
          toast.error(msg);
        },
      });
    },
    [settings.accent, settings.ttsEngine, settings.ttsVoice]
  );

  // Özet ekranında doğruluk yüzdesini React re-render tetiklemeden yumuşakça say
  useEffect(() => {
    if (!finished) return;
    const targetAccuracy =
      answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    const node = accuracyTextRef.current;
    if (!node) return;
    if (prefersReduced) {
      node.textContent = `%${targetAccuracy}`;
      return;
    }
    const controls = animate(0, targetAccuracy, {
      duration: 0.55,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => {
        if (accuracyTextRef.current) {
          accuracyTextRef.current.textContent = `%${Math.round(latest)}`;
        }
      },
    });
    return () => controls.stop();
  }, [answeredCount, correctCount, finished, prefersReduced]);

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || selectedIdx !== null) return;
      const picked = currentQuestion.options[optionIdx];
      if (!picked) return;

      setSelectedIdx(optionIdx);
      const isRight = picked.isCorrect;
      triggerHaptic(isRight ? "success" : "error", settings.haptics);

      const nextAnswered = answeredCount + 1;
      const nextCorrect = isRight ? correctCount + 1 : correctCount;
      const nextStreak = isRight ? streak + 1 : 0;
      const nextBest = Math.max(bestRoundStreak, nextStreak);

      setAnsweredCount(nextAnswered);
      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      setBestRoundStreak(nextBest);

      if (!isRight) {
        setMissedItems((prev) =>
          prev.some((m) => m.id === currentQuestion.target.id)
            ? prev
            : [...prev, currentQuestion.target]
        );
      }

      const prevStats = loadAudioQuizStats();
      saveAudioQuizStats({
        totalAnswered: prevStats.totalAnswered + 1,
        totalCorrect: prevStats.totalCorrect + (isRight ? 1 : 0),
        bestStreak: Math.max(prevStats.bestStreak, nextStreak),
        lastDeckId: deckId === "QUICK" ? prevStats.lastDeckId : deckId,
      });
    },
    [
      answeredCount,
      bestRoundStreak,
      correctCount,
      currentQuestion,
      deckId,
      selectedIdx,
      settings.haptics,
      streak,
    ]
  );

  const handleNext = useCallback(() => {
    if (selectedIdx === null) return;
    triggerHaptic("tap", settings.haptics);
    stopSpeech();
    setAudioState("idle");
    setSpeakingOptionId(null);

    if (index + 1 >= queue.length) {
      setFinished(true);
      return;
    }

    setSelectedIdx(null);
    setIndex((prev) => prev + 1);
  }, [index, queue.length, selectedIdx, settings.haptics]);

  const handleSaveWeak = useCallback(
    (item: LexiconItem) => {
      triggerHaptic("tap", settings.haptics);
      onMarkStatus(item.id, "bilmiyorum");
      setSavedWeakIds((prev) => ({ ...prev, [item.id]: true }));
      toast.success(`"${item.w}" Bilmediklerim destesine eklendi.`);
    },
    [onMarkStatus, settings.haptics]
  );

  const handleSaveAllMissed = useCallback(() => {
    let added = 0;
    const nextMap: Record<string, boolean> = { ...savedWeakIds };
    for (const item of missedItems) {
      if (!nextMap[item.id] && progress[item.id]?.status !== "bilmiyorum") {
        onMarkStatus(item.id, "bilmiyorum");
        nextMap[item.id] = true;
        added += 1;
      }
    }
    setSavedWeakIds(nextMap);
    toast.success(
      added > 0
        ? `${added} kelime Bilmediklerim destesine eklendi.`
        : "Tüm kelimeler zaten Bilmediklerim destesinde."
    );
  }, [missedItems, onMarkStatus, progress, savedWeakIds]);

  // Masaüstü klavye kısayolları: 1-4 şık seçimi, R/A tekrar dinle, Enter/Space sonraki
  useEffect(() => {
    if (settingsOpen || finished || !currentQuestion) return;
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

      if (e.key >= "1" && e.key <= "4" && selectedIdx === null) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          e.preventDefault();
          handleSelectOption(idx);
        }
        return;
      }

      if (e.code === "KeyR" || e.code === "KeyA") {
        e.preventDefault();
        handlePlayToggle();
        return;
      }

      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        if (selectedIdx !== null) {
          handleNext();
        } else {
          handlePlayToggle();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentQuestion,
    finished,
    handleNext,
    handlePlayToggle,
    handleSelectOption,
    selectedIdx,
    settingsOpen,
  ]);

  const progressRatio =
    queue.length > 0
      ? Math.min(1, (answeredCount / queue.length) || 0)
      : 0;
  const isAnswered = selectedIdx !== null;
  const isSlowPlaying =
    lastSpeedMode === "slow" &&
    (audioState === "speaking" || audioState === "loading");

  // Boş deste durumu (ör. Bilmediklerim boşken)
  if (queue.length === 0) {
    return (
      <div
        ref={quizRootRef}
        data-testid="audio-quiz-screen"
        className="flex h-full w-full flex-col overflow-hidden"
      >
        <EdgeSwipeIndicator state={edgeSwipe} />
        <header className="pt-safe mx-auto flex min-h-16 w-full max-w-[640px] shrink-0 items-center justify-between px-4">
          <button
            type="button"
            data-testid="audio-quiz-back-btn"
            onClick={() => {
              stopSpeech();
              onBackToDecks();
            }}
            aria-label="Ana sayfaya dön"
            className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/85 hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="text-sm font-medium text-foreground">
            Duy ve Seç
          </span>
          <div className="w-11" aria-hidden="true" />
        </header>

        <div className="flex flex-1 items-center justify-center px-4">
          <div className="glass-card w-full max-w-sm rounded-[28px] p-6 text-center">
            <p className="text-base font-semibold text-foreground">
              Bu destede henüz kelime yok
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Başka bir seviye seçerek Duy ve Seç alıştırmasına hemen başlayabilirsin.
            </p>
            <button
              type="button"
              onClick={onBackToDecks}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Ana sayfaya dön
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Tur sonu özet ekranı
  if (finished) {
    const accuracy =
      answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

    return (
      <div
        ref={quizRootRef}
        data-testid="audio-quiz-summary"
        className="flex h-full w-full flex-col overflow-hidden"
      >
        <EdgeSwipeIndicator state={edgeSwipe} />
        <header className="pt-safe mx-auto flex min-h-16 w-full max-w-[640px] shrink-0 items-center justify-between px-4">
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            data-testid="audio-quiz-back-btn"
            onClick={() => {
              stopSpeech();
              onBackToDecks();
            }}
            aria-label="Ana sayfaya dön"
            className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/85 hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </m.button>
          <span className="text-sm font-medium text-foreground">
            {deckLabel} · Tur Özeti
          </span>
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            data-testid="settings-open-btn"
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/85 hover:text-foreground"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </m.button>
        </header>

        <div className="app-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto w-full max-w-[560px] space-y-5 pt-2">
            <m.div
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="glass-card rounded-[28px] p-6 text-center"
            >
              <m.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...SPRING_MICRO_POP, delay: 0.04 }}
                className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/14 text-emerald-600 dark:border-emerald-400/35 dark:text-emerald-300"
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                  <m.path
                    d="M5 13l4 4L19 7"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.36, delay: 0.12, ease: EASE_OUT_EXPO }}
                  />
                </svg>
              </m.div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Duy ve Seç Tamamlandı
              </p>
              <m.div
                ref={accuracyTextRef}
                initial={{ opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 360, damping: 26, delay: 0.06 }}
                className="mt-2 font-mono text-4xl font-semibold tracking-tight text-foreground tabular-nums"
              >
                %{accuracy}
              </m.div>
              <div className="mt-2 flex items-center justify-center gap-3 font-mono text-xs text-muted-foreground tabular-nums">
                <span>
                  {numberFmt.format(correctCount)} / {numberFmt.format(answeredCount)} doğru
                </span>
                <span aria-hidden="true">·</span>
                <span>En iyi seri {bestRoundStreak}</span>
              </div>
            </m.div>

            {missedItems.length > 0 ? (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Karıştırdığın kelimeler ({missedItems.length})
                  </h2>
                  <button
                    type="button"
                    data-testid="audio-quiz-save-all-missed"
                    onClick={handleSaveAllMissed}
                    className="text-xs font-medium text-amber-700 hover:underline dark:text-amber-300"
                  >
                    Hepsini Bilmediklerime ekle
                  </button>
                </div>

                <div className="glass-card divide-y divide-border/70 overflow-hidden rounded-[24px]">
                  {missedItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-semibold text-foreground">
                          {item.w}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {item.tr}
                        </div>
                      </div>
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        transition={SPRING_BUTTON}
                        onClick={(e) => handleSpeakOption(item, e)}
                        aria-label={`${item.w} telaffuzunu dinle`}
                        className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-border/75 bg-background/70 text-foreground/85 hover:text-foreground"
                      >
                        {speakingOptionId === item.id ? (
                          <span className="audio-eq-wave text-amber-500" aria-hidden="true">
                            <span className="audio-eq-bar" />
                            <span className="audio-eq-bar" />
                            <span className="audio-eq-bar" />
                          </span>
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </m.button>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <p className="text-center text-sm text-emerald-700 dark:text-emerald-300">
                Tek hata bile yapmadan turu tamamladın.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-restart-btn"
                onClick={onRestartRound}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Yeni tur</span>
              </m.button>
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                onClick={onBackToDecks}
                className="glass-control inline-flex min-h-[52px] items-center justify-center rounded-2xl px-4 text-sm font-medium text-foreground"
              >
                Ana sayfa
              </m.button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const targetItem = currentQuestion?.target ?? null;
  const alreadyWeak =
    targetItem !== null &&
    (savedWeakIds[targetItem.id] ||
      progress[targetItem.id]?.status === "bilmiyorum");
  const isWrongAnswer =
    isAnswered &&
    currentQuestion !== null &&
    selectedIdx !== currentQuestion.correctIndex;

  return (
    <div
      ref={quizRootRef}
      data-testid="audio-quiz-screen"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <EdgeSwipeIndicator state={edgeSwipe} />
      {/* Üst başlık: tek satır, sıfır kalabalık */}
      <header className="pt-safe mx-auto flex min-h-16 w-full max-w-[640px] shrink-0 items-center justify-between gap-2 px-4">
        <m.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={SPRING_BUTTON}
          data-testid="audio-quiz-back-btn"
          onClick={() => {
            stopSpeech();
            onBackToDecks();
          }}
          aria-label="Ana sayfaya dön"
          className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </m.button>

        <div className="flex min-w-0 items-center gap-2 font-mono text-[13px] tabular-nums text-muted-foreground">
          <span className="truncate font-sans text-sm font-medium text-foreground">
            {deckLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span data-testid="audio-quiz-progress" className="shrink-0">
            {numberFmt.format(index + 1)}
            {roundLength > 0 ? ` / ${numberFmt.format(queue.length)}` : ""}
          </span>
          {streak >= 2 ? (
            <>
              <span aria-hidden="true">·</span>
              <m.span
                key={`streak-${streak}`}
                initial={{ opacity: 0, scale: 0.78, y: 3 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-streak"
                className="shrink-0 font-medium text-teal-700 dark:text-teal-400"
              >
                Seri {streak}
              </m.span>
            </>
          ) : null}
        </div>

        <m.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={SPRING_BUTTON}
          data-testid="settings-open-btn"
          onClick={onOpenSettings}
          aria-label="Ayarlar"
          className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
        </m.button>
      </header>

      {/* İnce 2px ilerleme çizgisi */}
      <div className="mx-auto w-full max-w-[640px] shrink-0 px-4">
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
          <m.div
            initial={false}
            animate={{ scaleX: progressRatio }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            className="h-full w-full origin-left bg-teal-600 dark:bg-teal-400"
          />
        </div>
      </div>

      {/* Ana çalışma sahnesi */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-[600px] flex-col gap-5">
          {/* Odak noktası: Merkezi Dinleme Sahnesi */}
          <div className="glass-card relative flex flex-col items-center justify-center rounded-[28px] px-6 py-7 text-center">
            <div className="relative flex items-center justify-center">
              {!prefersReduced && audioState === "speaking" ? (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "audio-ripple-ring pointer-events-none absolute inset-0 rounded-full border-2",
                      isSlowPlaying
                        ? "border-sky-400/70"
                        : "border-foreground/35"
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "audio-ripple-ring audio-ripple-ring-delayed pointer-events-none absolute inset-0 rounded-full border-2",
                      isSlowPlaying
                        ? "border-sky-400/45"
                        : "border-foreground/20"
                    )}
                  />
                </>
              ) : null}

              <m.button
                type="button"
                whileTap={{ scale: 0.94 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-play-btn"
                data-speak-speed={lastSpeedMode ?? "none"}
                onClick={handlePlayToggle}
                aria-label={
                  lastSpeedMode === "normal"
                    ? "Yavaş telaffuzu dinle"
                    : "Kelimeyi dinle"
                }
                aria-pressed={audioState === "speaking"}
                className={cn(
                  "relative inline-flex h-24 w-24 items-center justify-center rounded-full border transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                  isSlowPlaying
                    ? "border-sky-500/65 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                    : audioState === "speaking" || audioState === "loading"
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-foreground/20 bg-primary text-primary-foreground hover:opacity-92 shadow-sm"
                )}
              >
                {audioState === "loading" ? (
                  <Loader2
                    className="h-9 w-9 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <span className="flex flex-col items-center justify-center leading-none">
                    {audioState === "speaking" ? (
                      <span
                        className="audio-eq-wave audio-eq-wave-lg"
                        aria-hidden="true"
                      >
                        <span className="audio-eq-bar" />
                        <span className="audio-eq-bar" />
                        <span className="audio-eq-bar" />
                      </span>
                    ) : (
                      <Volume2 className="h-9 w-9" aria-hidden="true" />
                    )}
                    {isSlowPlaying ? (
                      <span
                        data-testid="audio-quiz-slow-label"
                        className="mt-1.5 font-mono text-[10px] font-semibold tracking-tight"
                      >
                        yavaş
                      </span>
                    ) : null}
                  </span>
                )}
              </m.button>
            </div>

            <AnimatePresence mode="popLayout" initial={false}>
              {!isAnswered ? (
                <m.div
                  key="quiz-prompt-hint"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="mt-4 space-y-1"
                >
                  <p className="text-sm font-medium text-foreground">
                    Duyduğun kelimeyi seç
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tekrar dokun: normal ve yavaş hız arasında geçiş yapar
                  </p>
                </m.div>
              ) : targetItem ? (
                <m.div
                  key={`quiz-reveal-${targetItem.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  data-testid="audio-quiz-feedback"
                  className="mt-4 w-full max-w-md space-y-1.5"
                >
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-xl font-semibold tracking-tight text-foreground">
                      {targetItem.w}
                    </span>
                    {targetItem.p ? (
                      <span className="text-xs text-muted-foreground">
                        {targetItem.p}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-medium text-foreground/90">
                    {targetItem.tr}
                  </p>
                  {targetItem.ex ? (
                    <p className="pt-1 text-xs leading-relaxed text-muted-foreground">
                      “{targetItem.ex}”
                    </p>
                  ) : null}

                  {isWrongAnswer ? (
                    <div className="pt-2">
                      <button
                        type="button"
                        data-testid="audio-quiz-add-weak-btn"
                        disabled={alreadyWeak}
                        onClick={() => handleSaveWeak(targetItem)}
                        className={cn(
                          "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors",
                          alreadyWeak
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-border/80 bg-background/70 text-foreground hover:border-amber-500/50"
                        )}
                      >
                        {alreadyWeak ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Bilmediklerimde</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            <span>Bilmediklerime ekle</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                </m.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* 4 Benzer Seçenek (sorular arası yatay akıcı geçiş + doğru/yanlış dokunsal tepki) */}
          <AnimatePresence mode="popLayout" initial={false}>
            {currentQuestion ? (
              <m.div
                key={`quiz-q-${seed}-${index}-${currentQuestion.target.id}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                data-testid="audio-quiz-options"
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3"
              >
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = selectedIdx === idx;
                  const showCorrect = isAnswered && opt.isCorrect;
                  const showWrong = isAnswered && isSelected && !opt.isCorrect;
                  const dimmed = isAnswered && !showCorrect && !showWrong;

                  return (
                    <m.div
                      key={`${currentQuestion.target.id}-${opt.item.id}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={
                        showWrong
                          ? { opacity: 1, y: 0, x: [0, -7, 7, -4, 3, 0], scale: 1 }
                          : showCorrect
                            ? { opacity: 1, y: 0, x: 0, scale: [1, 1.028, 1] }
                            : { opacity: dimmed ? 0.56 : 1, y: 0, x: 0, scale: 1 }
                      }
                      whileTap={!isAnswered ? { scale: 0.975 } : undefined}
                      transition={
                        showWrong
                          ? { duration: 0.3, ease: "easeOut" }
                          : showCorrect
                            ? { duration: 0.28, ease: EASE_OUT_EXPO }
                            : {
                                duration: 0.2,
                                delay: isAnswered ? 0 : idx * 0.03,
                                ease: EASE_OUT_EXPO,
                              }
                      }
                      className={cn(
                        "relative flex min-h-[66px] items-center justify-between gap-2 rounded-[22px] border transition-colors",
                        !isAnswered &&
                          "quiz-option-surface border-border/75 hover:border-foreground/30",
                        showCorrect &&
                          "border-emerald-500/70 bg-emerald-500/14 text-foreground",
                        showWrong &&
                          "border-rose-500/70 bg-rose-500/14 text-foreground",
                        dimmed && "border-border/50 bg-background/35"
                      )}
                    >
                      <button
                        type="button"
                        data-testid={`audio-quiz-option-${idx}`}
                        data-correct={opt.isCorrect ? "true" : "false"}
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(idx)}
                        className="flex min-h-[66px] min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default touch-manipulation"
                      >
                        <span
                          className={cn(
                            "w-5 shrink-0 font-mono text-xs font-medium tabular-nums",
                            showCorrect
                              ? "text-emerald-700 dark:text-emerald-300"
                              : showWrong
                                ? "text-rose-700 dark:text-rose-300"
                                : "text-muted-foreground"
                          )}
                        >
                          {showCorrect ? (
                            <m.span
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={SPRING_BUTTON}
                              className="inline-flex"
                            >
                              <Check className="h-4 w-4" aria-label="Doğru" />
                            </m.span>
                          ) : showWrong ? (
                            <m.span
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={SPRING_BUTTON}
                              className="inline-flex"
                            >
                              <X className="h-4 w-4" aria-label="Yanlış" />
                            </m.span>
                          ) : (
                            idx + 1
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[17px] font-semibold tracking-tight text-foreground">
                            {opt.item.w}
                          </span>
                          {isAnswered ? (
                            <m.span
                              initial={{ opacity: 0, y: 3 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                              className="mt-0.5 block truncate text-xs text-muted-foreground"
                            >
                              {opt.item.tr}
                            </m.span>
                          ) : null}
                        </span>
                      </button>

                      {/* Cevaplandıktan sonra şıklar arası telaffuz farkını dinleyebilme */}
                      {isAnswered ? (
                        <m.button
                          type="button"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileTap={{ scale: 0.9 }}
                          transition={SPRING_BUTTON}
                          data-testid={`audio-quiz-option-speak-${idx}`}
                          onClick={(e) => handleSpeakOption(opt.item, e)}
                          aria-label={`${opt.item.w} telaffuzunu dinle`}
                          title={`${opt.item.w} telaffuzunu karşılaştır`}
                          className="mr-2 inline-flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground touch-manipulation"
                        >
                          {speakingOptionId === opt.item.id ? (
                            <span className="audio-eq-wave text-foreground" aria-hidden="true">
                              <span className="audio-eq-bar" />
                              <span className="audio-eq-bar" />
                              <span className="audio-eq-bar" />
                            </span>
                          ) : (
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </m.button>
                      ) : null}
                    </m.div>
                  );
                })}
              </m.div>
            ) : null}
          </AnimatePresence>

          {/* Cevap sonrası altta rahat başparmak alanında Sonraki düğmesi */}
          <div className="min-h-[54px] pt-1">
            {isAnswered ? (
              <m.button
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-next-btn"
                onClick={handleNext}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
              >
                <span>
                  {index + 1 >= queue.length ? "Turu bitir" : "Sonraki kelime"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </m.button>
            ) : (
              <div className="flex items-center justify-center gap-2 pt-2 text-xs text-muted-foreground">
                <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {difficulty === "similar"
                    ? "Benzer sesli seçenekler"
                    : "Karışık seçenekler"}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
