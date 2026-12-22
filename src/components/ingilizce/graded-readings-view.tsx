"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Gauge,
  Loader2,
  Moon,
  MoreHorizontal,
  Play,
  SlidersHorizontal,
  Square,
  Sun,
  Type,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  GRADED_READINGS,
  GRADED_READING_FORMAT_LABELS,
  computeGradedReadingsLevelSummaries,
  computeGradedReadingsStats,
  computeReadingWordCount,
  estimateReadingMinutes,
  filterGradedReadings,
  loadGradedReadingsProgress,
  recordGradedReadingCompletion,
  subscribeGradedReadingsProgress,
  type GradedReadingFilter,
  type GradedReadingItem,
  type GradedReadingParagraph,
} from "@/lib/ingilizce/graded-readings";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  prefetchSpeech,
  speakText,
  stopSpeech,
  unlockAudioPlayback,
} from "@/lib/ingilizce/speech";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import { InteractiveSentence } from "./word-lookup-popover";

export interface GradedReadingsViewProps {
  settings: EnglishSettings;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onOpenSettings: () => void;
}

type ReaderSpeedMode = "normal" | "slow" | "articulated";

const READER_SPEED_CONFIG: Record<
  ReaderSpeedMode,
  { label: string; rate: number; delivery: "natural" | "articulated" }
> = {
  normal: { label: "Normal", rate: 1, delivery: "natural" },
  slow: { label: "Yavaş", rate: 0.78, delivery: "natural" },
  articulated: { label: "Tane tane", rate: 0.78, delivery: "articulated" },
};

interface ReadingParagraphBlockProps {
  paragraph: GradedReadingParagraph;
  index: number;
  isPlaying: boolean;
  showTranslation: boolean;
  largeFont: boolean;
  speedMode: ReaderSpeedMode;
  onPlayParagraph: (index: number) => void;
}

const ReadingParagraphBlock = memo(function ReadingParagraphBlock({
  paragraph,
  index,
  isPlaying,
  showTranslation,
  largeFont,
  speedMode,
  onPlayParagraph,
}: ReadingParagraphBlockProps) {
  const trackingId = `graded-reading-${paragraph.id}`;
  const speechProgress = useSentenceSpeechProgress({
    trackingId,
    text: paragraph.en,
    enabled: isPlaying,
  });

  return (
    <div
      data-testid={`reading-paragraph-${index}`}
      className={cn(
        "rounded-2xl border p-4 transition-colors sm:p-5",
        isPlaying
          ? "border-teal-600/55 bg-teal-500/[0.045] ring-1 ring-teal-600/20 dark:border-teal-400/55 dark:bg-teal-400/[0.06] dark:ring-teal-400/25"
          : "border-border/75 bg-card/80"
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
          Paragraf {index + 1}
        </span>
        <button
          type="button"
          data-testid={`reading-paragraph-play-${index}`}
          onClick={() => onPlayParagraph(index)}
          aria-label={`Paragraf ${index + 1} sesini oynat`}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors touch-manipulation",
            isPlaying
              ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-zinc-950"
              : "border-border/80 bg-background/70 text-foreground/75 hover:bg-secondary hover:text-foreground"
          )}
        >
          {speechProgress.isLoading && isPlaying ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : isPlaying ? (
            <Square className="h-3 w-3 fill-current" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div
        className={cn(
          "font-medium tracking-[-0.01em] text-foreground",
          largeFont
            ? "text-[18px] leading-[1.72] sm:text-[19px]"
            : "text-[16px] leading-[1.68] sm:text-[17px]"
        )}
      >
        <InteractiveSentence
          sentence={paragraph.en}
          turkishSentence={paragraph.tr}
          accent="en-US"
          rate={speedMode === "normal" ? 1 : 0.75}
          scopeKey={paragraph.id}
          readingMode="color-sync"
          activeWordIndex={isPlaying ? speechProgress.activeWordIndex : null}
          readingSpeedMode={speedMode === "normal" ? "normal" : "slow"}
        />
      </div>

      {showTranslation ? (
        <p className="mt-2.5 border-t border-border/55 pt-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {paragraph.tr}
        </p>
      ) : null}
    </div>
  );
});

export const GradedReadingsView = memo(function GradedReadingsView({
  settings,
  resolvedTheme,
  onToggleTheme,
  onBackToHome,
  onOpenSettings,
}: GradedReadingsViewProps) {
  const [viewMode, setViewMode] = useState<"catalog" | "reader">("catalog");
  const [levelFilter, setLevelFilter] = useState<GradedReadingFilter>("ALL");
  const [activeId, setActiveId] = useState<string>(GRADED_READINGS[0].id);
  const [speedMode, setSpeedMode] = useState<ReaderSpeedMode>("normal");
  const [showTranslation, setShowTranslation] = useState(false);
  const [largeFont, setLargeFont] = useState(false);
  const [playingParaIdx, setPlayingParaIdx] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState(() => loadGradedReadingsProgress());
  const [optionsOpen, setOptionsOpen] = useState(false);

  const playRunRef = useRef(0);
  const mountedRef = useRef(true);

  const activeReading: GradedReadingItem = useMemo(
    () => GRADED_READINGS.find((r) => r.id === activeId) ?? GRADED_READINGS[0],
    [activeId]
  );

  const filteredReadings = useMemo(
    () => filterGradedReadings(levelFilter),
    [levelFilter]
  );
  const levelSummaries = useMemo(
    () => computeGradedReadingsLevelSummaries(progress, GRADED_READINGS),
    [progress]
  );
  const stats = useMemo(
    () => computeGradedReadingsStats(progress, GRADED_READINGS),
    [progress]
  );

  const stopPlayback = useCallback(() => {
    playRunRef.current += 1;
    stopSpeech();
    setPlayingParaIdx(null);
    setIsPlayingAll(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const unsub = subscribeGradedReadingsProgress(() => {
      setProgress(loadGradedReadingsProgress());
    });
    return () => {
      mountedRef.current = false;
      unsub();
      playRunRef.current += 1;
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (!optionsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOptionsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [optionsOpen]);

  const handleOpenReading = useCallback(
    (item: GradedReadingItem) => {
      stopPlayback();
      triggerHaptic("tap", settings.haptics);
      setActiveId(item.id);
      setAnswers({});
      setViewMode("reader");
    },
    [settings.haptics, stopPlayback]
  );

  const handleBackToCatalog = useCallback(() => {
    stopPlayback();
    setViewMode("catalog");
  }, [stopPlayback]);

  const speakParagraphPromise = useCallback(
    (idx: number, runId: number): Promise<boolean> => {
      return new Promise((resolve) => {
        if (!mountedRef.current || runId !== playRunRef.current) {
          resolve(false);
          return;
        }
        const para = activeReading.paragraphs[idx];
        if (!para) {
          resolve(false);
          return;
        }
        const cfg = READER_SPEED_CONFIG[speedMode];
        setPlayingParaIdx(idx);

        // Bir sonraki paragrafı önden ısıt
        const nextPara = activeReading.paragraphs[idx + 1];
        if (nextPara) {
          prefetchSpeech(
            nextPara.en,
            "en-US",
            settings.ttsEngine,
            cfg.rate,
            cfg.delivery,
            nextPara.breathGroups
          );
        }

        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          resolve(ok && mountedRef.current && runId === playRunRef.current);
        };

        const started = speakText(para.en, {
          accent: "en-US",
          engine: settings.ttsEngine,
          rate: cfg.rate,
          delivery: cfg.delivery,
          breathGroups: para.breathGroups,
          trackingId: `graded-reading-${para.id}`,
          onEnd: () => done(true),
          onCancel: () => done(false),
          onError: () => {
            if (mountedRef.current && runId === playRunRef.current) {
              toast.error("Ses oynatılamadı. Cihaz ses ayarını kontrol et.");
            }
            done(false);
          },
        });
        if (!started) done(false);
      });
    },
    [activeReading.paragraphs, settings.ttsEngine, speedMode]
  );

  const handlePlaySingleParagraph = useCallback(
    (idx: number) => {
      unlockAudioPlayback();
      if (playingParaIdx === idx && !isPlayingAll) {
        stopPlayback();
        return;
      }
      stopPlayback();
      const runId = playRunRef.current;
      void speakParagraphPromise(idx, runId).then(() => {
        if (mountedRef.current && runId === playRunRef.current) {
          setPlayingParaIdx(null);
        }
      });
    },
    [isPlayingAll, playingParaIdx, speakParagraphPromise, stopPlayback]
  );

  const handleTogglePlayAll = useCallback(() => {
    unlockAudioPlayback();
    if (isPlayingAll || playingParaIdx !== null) {
      stopPlayback();
      return;
    }
    stopPlayback();
    const runId = playRunRef.current;
    setIsPlayingAll(true);

    void (async () => {
      for (let i = 0; i < activeReading.paragraphs.length; i += 1) {
        const ok = await speakParagraphPromise(i, runId);
        if (!ok) return;
      }
      if (mountedRef.current && runId === playRunRef.current) {
        setPlayingParaIdx(null);
        setIsPlayingAll(false);
      }
    })();
  }, [
    activeReading.paragraphs.length,
    isPlayingAll,
    playingParaIdx,
    speakParagraphPromise,
    stopPlayback,
  ]);

  const handleCycleSpeed = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    stopPlayback();
    setSpeedMode((prev) =>
      prev === "normal" ? "slow" : prev === "slow" ? "articulated" : "normal"
    );
  }, [settings.haptics, stopPlayback]);

  const handleAnswerQuestion = useCallback(
    (questionId: string, optionIndex: number) => {
      if (answers[questionId] !== undefined) return;
      const q = activeReading.questions.find((item) => item.id === questionId);
      const isCorrect = q ? q.correctIndex === optionIndex : false;
      triggerHaptic(isCorrect ? "success" : "error", settings.haptics);

      const nextAnswers = { ...answers, [questionId]: optionIndex };
      setAnswers(nextAnswers);

      const allAnswered = activeReading.questions.every(
        (item) => nextAnswers[item.id] !== undefined
      );
      if (allAnswered) {
        const correctCount = activeReading.questions.filter(
          (item) => nextAnswers[item.id] === item.correctIndex
        ).length;
        const pct = Math.round(
          (correctCount / activeReading.questions.length) * 100
        );
        recordGradedReadingCompletion(activeReading.id, pct);
      }
    },
    [activeReading.id, activeReading.questions, answers, settings.haptics]
  );

  const nextReading = useMemo(() => {
    const idx = GRADED_READINGS.findIndex((r) => r.id === activeReading.id);
    if (idx < 0 || idx >= GRADED_READINGS.length - 1) return null;
    return GRADED_READINGS[idx + 1];
  }, [activeReading.id]);

  // =========================================================================
  // VIEW 1: A1–C2 Okuma Parçaları Katalogu
  // =========================================================================
  if (viewMode === "catalog") {
    return (
      <div data-testid="graded-readings-catalog" className="space-y-5 pb-8">
        {/* Focused Top Bar */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {onBackToHome ? (
              <button
                type="button"
                data-testid="graded-readings-back-home-btn"
                onClick={() => {
                  stopPlayback();
                  onBackToHome();
                }}
                aria-label="Anasayfaya dön"
                className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
              >
                <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            ) : null}
            <div className="min-w-0">
              <h2 className="truncate text-[19px] font-semibold tracking-[-0.02em] text-foreground">
                ABD Okuma Parçaları
              </h2>
              <p className="truncate font-mono text-[11.5px] text-muted-foreground tabular-nums">
                {stats.completedCount > 0
                  ? `${stats.completedCount}/${stats.total} parça tamamlandı · A1–C2`
                  : `${stats.total} seviyeli ABD okuması · Kelimeye dokun-öğren`}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="graded-readings-menu-btn"
            onClick={() => setOptionsOpen(true)}
            aria-label="Seçenekler"
            className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        {/* A1–C2 Level Selector Grid */}
        <section aria-label="Okuma seviyesi seç" className="space-y-2.5">
          <div className="flex items-baseline justify-between px-1">
            <h3 className="text-[13px] font-medium text-muted-foreground">
              Seviye seç
            </h3>
            <button
              type="button"
              data-testid="gr-filter-ALL"
              onClick={() => setLevelFilter("ALL")}
              className={cn(
                "font-mono text-[11.5px] transition-colors",
                levelFilter === "ALL"
                  ? "font-semibold text-teal-700 dark:text-teal-300"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Tümü ({GRADED_READINGS.length})
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-2.5">
            {levelSummaries.map((item) => {
              const active = levelFilter === item.level;
              const ratio = item.total > 0 ? item.completed / item.total : 0;
              return (
                <button
                  key={item.level}
                  type="button"
                  data-testid={`gr-filter-${item.level}`}
                  onClick={() =>
                    setLevelFilter((prev) =>
                      prev === item.level ? "ALL" : item.level
                    )
                  }
                  className={cn(
                    "glass-card flex min-h-[68px] flex-col justify-between rounded-2xl p-3 text-left transition-[transform,border-color] duration-150 active:scale-[0.97] touch-manipulation",
                    active &&
                      "border-teal-600/55 ring-1 ring-teal-600/20 dark:border-teal-400/55 dark:ring-teal-400/25"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "font-mono text-[13px] font-semibold",
                        active
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-foreground"
                      )}
                    >
                      {item.level}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {item.completed}/{item.total}
                    </span>
                  </div>
                  <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                    {ratio > 0 ? (
                      <div
                        style={{ transform: `scaleX(${Math.max(0.12, ratio)})` }}
                        className="h-full w-full origin-left rounded-full bg-teal-600 dark:bg-teal-400"
                      />
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Readings List */}
        <section aria-label="Okuma parçaları" className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:gap-3">
          {filteredReadings.map((item) => {
            const rec = progress.records[item.id];
            const wordCount = computeReadingWordCount(item);
            const mins = estimateReadingMinutes(item);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`reading-card-${item.id}`}
                onClick={() => handleOpenReading(item)}
                className="glass-card group flex min-h-[112px] flex-col justify-between rounded-2xl p-4 text-left transition-[transform,border-color] duration-150 hover:border-foreground/22 active:scale-[0.985] touch-manipulation"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                      <span className="font-semibold text-foreground/85">
                        {item.level}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{GRADED_READING_FORMAT_LABELS[item.format]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{wordCount} kelime</span>
                      <span aria-hidden="true">·</span>
                      <span>~{mins} dk</span>
                    </div>
                    <div className="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
                      {item.titleEn}
                    </div>
                    <p className="line-clamp-1 text-[12.5px] text-muted-foreground">
                      {item.titleTr}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                    {rec?.completed ? (
                      <span
                        aria-label="Tamamlandı"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-500/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : null}
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground/50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/55 pt-2.5 text-[12px] text-muted-foreground">
                  <span className="truncate">{item.subtitleTr}</span>
                  {rec?.bestQuizScore !== null && rec?.bestQuizScore !== undefined ? (
                    <span className="shrink-0 font-mono text-[11.5px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                      Test %{rec.bestQuizScore}
                    </span>
                  ) : (
                    <span className="shrink-0 font-mono text-[11px]">
                      {item.paragraphs.length} paragraf
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </section>

        {/* Catalog Options Drawer */}
        {optionsOpen && typeof document !== "undefined"
          ? createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Okuma seçenekleri"
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setOptionsOpen(false);
                }}
              >
                <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                  <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                    <h3 className="text-[15px] font-semibold text-foreground">
                      Okuma Seçenekleri
                    </h3>
                    <button
                      type="button"
                      onClick={() => setOptionsOpen(false)}
                      aria-label="Kapat"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-border/70 p-2">
                    {onToggleTheme ? (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleTheme();
                          setOptionsOpen(false);
                        }}
                        className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                      >
                        <span>
                          {resolvedTheme === "dark"
                            ? "Açık temaya geç"
                            : "Koyu temaya geç"}
                        </span>
                        {resolvedTheme === "dark" ? (
                          <Sun className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Moon className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setOptionsOpen(false);
                        onOpenSettings();
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                        <span>Tüm Ayarlar</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )
          : null}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: Editorial Okuma Sahnesi (Tap-any-word + Sesli Takip + 2 Soru)
  // =========================================================================
  const allQuestionsAnswered = activeReading.questions.every(
    (q) => answers[q.id] !== undefined
  );
  const quizCorrectCount = activeReading.questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  return (
    <div data-testid="graded-readings-reader" className="space-y-4 pb-10">
      {/* Focused Single-Row Top Bar */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            data-testid="reading-back-catalog-btn"
            onClick={handleBackToCatalog}
            aria-label="Okuma listesine dön"
            className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
          >
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                {activeReading.level}
              </span>
              <span aria-hidden="true">·</span>
              <span>{GRADED_READING_FORMAT_LABELS[activeReading.format]}</span>
              <span aria-hidden="true">·</span>
              <span>{computeReadingWordCount(activeReading)} kelime</span>
            </div>
            <h2 className="truncate text-[17.5px] font-semibold tracking-[-0.02em] text-foreground">
              {activeReading.titleEn}
            </h2>
          </div>
        </div>

        <button
          type="button"
          data-testid="reading-stage-menu-btn"
          onClick={() => setOptionsOpen(true)}
          aria-label="Seçenekler"
          className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Editorial Audio & Reading Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/75 p-2.5">
        <button
          type="button"
          data-testid="reading-play-all-btn"
          onClick={handleTogglePlayAll}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-[13px] font-semibold transition-opacity touch-manipulation",
            isPlayingAll || playingParaIdx !== null
              ? "bg-rose-600 text-white dark:bg-rose-500"
              : "bg-primary text-primary-foreground hover:opacity-92"
          )}
        >
          {isPlayingAll || playingParaIdx !== null ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Durdur</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Tümünü Sesli Dinle</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="reading-speed-btn"
            onClick={handleCycleSpeed}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background/80 px-2.5 text-[12px] font-medium text-foreground hover:bg-secondary touch-manipulation"
          >
            <Gauge className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <span>{READER_SPEED_CONFIG[speedMode].label}</span>
          </button>

          <button
            type="button"
            data-testid="reading-tr-toggle-btn"
            onClick={() => setShowTranslation((v) => !v)}
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-[12px] font-medium transition-colors touch-manipulation",
              showTranslation
                ? "border-teal-600/45 bg-teal-500/10 text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                : "border-border bg-background/80 text-muted-foreground hover:text-foreground"
            )}
          >
            {showTranslation ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>TR</span>
          </button>

          <button
            type="button"
            data-testid="reading-font-toggle-btn"
            onClick={() => setLargeFont((v) => !v)}
            aria-label="Yazı boyutunu büyüt veya normal yap"
            className={cn(
              "inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 text-[12px] font-medium transition-colors touch-manipulation",
              largeFont
                ? "border-teal-600/45 bg-teal-500/10 text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                : "border-border bg-background/80 text-muted-foreground hover:text-foreground"
            )}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{largeFont ? "A+" : "A"}</span>
          </button>
        </div>
      </div>

      {/* Subtle Tap-to-Lookup Tip */}
      <p className="flex items-center gap-1.5 px-1 text-[12px] text-muted-foreground">
        <BookOpenText className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        <span>
          Bilmediğin herhangi bir kelimeye dokun — anında Türkçe karşılığını gör ve Bilmediklerime ekle.
        </span>
      </p>

      {/* Multi-Paragraph Editorial Article */}
      <div className="space-y-3">
        {activeReading.paragraphs.map((para, idx) => (
          <ReadingParagraphBlock
            key={para.id}
            paragraph={para}
            index={idx}
            isPlaying={playingParaIdx === idx}
            showTranslation={showTranslation}
            largeFont={largeFont}
            speedMode={speedMode}
            onPlayParagraph={handlePlaySingleParagraph}
          />
        ))}
      </div>

      {/* Key US Expressions Box */}
      <section className="rounded-2xl border border-border/80 bg-card/75 p-4">
        <h3 className="text-[12.5px] font-semibold text-foreground">
          Parçadaki Doğal ABD İfadeleri
        </h3>
        <div className="mt-2.5 space-y-2">
          {activeReading.keyExpressions.map((expr) => (
            <div key={expr.en} className="text-[13px] leading-snug">
              <span className="font-semibold text-teal-800 dark:text-teal-200">
                {expr.en}
              </span>
              <span className="mx-1.5 text-muted-foreground/60">—</span>
              <span className="text-muted-foreground">{expr.tr}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 2-Question Reading Comprehension Check */}
      <section
        data-testid="reading-comprehension-quiz"
        className="space-y-3 rounded-3xl border border-border/80 bg-card/85 p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[14.5px] font-semibold text-foreground">
            Anlama Kontrolü (2 Soru)
          </h3>
          {allQuestionsAnswered ? (
            <span className="font-mono text-[12px] font-semibold text-teal-700 dark:text-teal-300">
              {quizCorrectCount}/{activeReading.questions.length} doğru
            </span>
          ) : null}
        </div>

        <div className="space-y-4">
          {activeReading.questions.map((q, qIdx) => {
            const picked = answers[q.id];
            const isAnswered = picked !== undefined;
            return (
              <div key={q.id} className="space-y-2">
                <p className="text-[14px] font-medium text-foreground">
                  {qIdx + 1}. {q.promptTr}
                </p>
                <div className="space-y-1.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isCorrectOpt = optIdx === q.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        data-testid={`reading-q${qIdx}-opt-${optIdx}`}
                        disabled={isAnswered}
                        onClick={() => handleAnswerQuestion(q.id, optIdx)}
                        className={cn(
                          "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] transition-colors touch-manipulation",
                          isAnswered && isCorrectOpt
                            ? "border-teal-600/55 bg-teal-500/10 font-medium text-teal-900 dark:border-teal-400/55 dark:text-teal-100"
                            : isAnswered && isPicked && !isCorrectOpt
                              ? "border-rose-500/55 bg-rose-500/10 text-rose-900 dark:border-rose-400/55 dark:text-rose-100"
                              : "border-border bg-background/70 text-foreground hover:bg-secondary/70"
                        )}
                      >
                        <span>{opt}</span>
                        {isAnswered && isCorrectOpt ? (
                          <Check className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                {isAnswered ? (
                  <p className="rounded-xl bg-background/70 px-3 py-2 text-[12.5px] leading-relaxed text-muted-foreground">
                    {q.explanationTr}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>

        {allQuestionsAnswered && nextReading ? (
          <div className="flex justify-end border-t border-border/65 pt-3">
            <button
              type="button"
              data-testid="reading-next-article-btn"
              onClick={() => handleOpenReading(nextReading)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-92"
            >
              <span>Sonraki Parça ({nextReading.level})</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </section>

      {/* Reader Options Drawer */}
      {optionsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Okuma seçenekleri"
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOptionsOpen(false);
              }}
            >
              <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                  <h3 className="text-[15px] font-semibold text-foreground">
                    Okuma Seçenekleri
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOptionsOpen(false)}
                    aria-label="Kapat"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="divide-y divide-border/70 p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTranslation((v) => !v);
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Türkçe Paragraf Çevirileri</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {showTranslation ? "Açık" : "Kapalı"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLargeFont((v) => !v);
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Yazı Boyutu</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {largeFont ? "Büyük (A+)" : "Normal (A)"}
                    </span>
                  </button>
                  {onToggleTheme ? (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleTheme();
                        setOptionsOpen(false);
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span>
                        {resolvedTheme === "dark"
                          ? "Açık temaya geç"
                          : "Koyu temaya geç"}
                      </span>
                      {resolvedTheme === "dark" ? (
                        <Sun className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Moon className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setOptionsOpen(false);
                      onOpenSettings();
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span className="flex items-center gap-2.5">
                      <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                      <span>Tüm Ayarlar</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
});
