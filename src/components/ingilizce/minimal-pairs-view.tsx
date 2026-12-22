"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Ear,
  Eye,
  Moon,
  MoreHorizontal,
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
  MINIMAL_PAIR_GROUPS,
  MINIMAL_PAIR_ITEMS,
  computeMinimalPairGroupSummaries,
  computeMinimalPairsStats,
  filterMinimalPairItems,
  loadMinimalPairsProgress,
  pickMinimalPairTarget,
  recordMinimalPairAttempt,
  requiresMinimalPairSentenceContext,
  subscribeMinimalPairsProgress,
  type MinimalPairFilter,
  type MinimalPairItem,
  type MinimalPairSide,
} from "@/lib/ingilizce/minimal-pairs";
import {
  speakText,
  stopSpeech,
  unlockAudioPlayback,
} from "@/lib/ingilizce/speech";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { DialogueShadowRecorder } from "./dialogue-shadow-recorder";
import { InteractiveSentence } from "./word-lookup-popover";

export interface MinimalPairsViewProps {
  settings: EnglishSettings;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onOpenSettings: () => void;
}

type AudioContextMode = "word" | "sentence";
type PlayingSlot = "target" | "A" | "B" | null;

export const MinimalPairsView = memo(function MinimalPairsView({
  settings,
  resolvedTheme,
  onToggleTheme,
  onBackToHome,
  onOpenSettings,
}: MinimalPairsViewProps) {
  const [filter, setFilter] = useState<MinimalPairFilter>("ALL");
  const [cursor, setCursor] = useState(0);
  const [roundSeed, setRoundSeed] = useState(1);
  const [audioMode, setAudioMode] = useState<AudioContextMode>("word");
  const [selectedSide, setSelectedSide] = useState<MinimalPairSide | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [playingSlot, setPlayingSlot] = useState<PlayingSlot>(null);
  const [progress, setProgress] = useState(() => loadMinimalPairsProgress());
  const [optionsOpen, setOptionsOpen] = useState(false);

  const playGenRef = useRef(0);

  const filteredItems = useMemo(
    () => filterMinimalPairItems(filter),
    [filter]
  );
  const safeCursor = Math.min(cursor, Math.max(0, filteredItems.length - 1));
  const activePair: MinimalPairItem =
    filteredItems[safeCursor] ?? MINIMAL_PAIR_ITEMS[0];

  const targetSide: MinimalPairSide = useMemo(
    () => pickMinimalPairTarget(activePair.id, roundSeed),
    [activePair.id, roundSeed]
  );
  const targetVariant = targetSide === "A" ? activePair.sideA : activePair.sideB;

  const groupMeta = useMemo(
    () =>
      MINIMAL_PAIR_GROUPS.find((g) => g.id === activePair.group) ??
      MINIMAL_PAIR_GROUPS[0],
    [activePair.group]
  );
  const forceSentenceAudio = requiresMinimalPairSentenceContext(activePair.group);
  const effectiveAudioMode: AudioContextMode = forceSentenceAudio
    ? "sentence"
    : audioMode;

  const groupSummaries = useMemo(
    () => computeMinimalPairGroupSummaries(progress, MINIMAL_PAIR_ITEMS),
    [progress]
  );

  const stats = useMemo(
    () => computeMinimalPairsStats(progress, MINIMAL_PAIR_ITEMS),
    [progress]
  );

  useEffect(() => {
    const unsub = subscribeMinimalPairsProgress(() => {
      setProgress(loadMinimalPairsProgress());
    });
    return () => {
      unsub();
      playGenRef.current += 1;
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

  const stopPlayback = useCallback(() => {
    playGenRef.current += 1;
    stopSpeech();
    setPlayingSlot(null);
  }, []);

  const resetRound = useCallback(
    (bumpSeed = false) => {
      stopPlayback();
      setSelectedSide(null);
      setCompareOpen(false);
      if (bumpSeed) setRoundSeed((s) => s + 1);
    },
    [stopPlayback]
  );

  const handleSelectFilter = useCallback(
    (next: MinimalPairFilter) => {
      if (next === filter) return;
      triggerHaptic("tap", settings.haptics);
      resetRound(false);
      setFilter(next);
      setCursor(0);
    },
    [filter, resetRound, settings.haptics]
  );

  const handleNavigate = useCallback(
    (delta: number) => {
      triggerHaptic("tap", settings.haptics);
      resetRound(true);
      setCursor((prev) => {
        const len = filteredItems.length;
        if (len === 0) return 0;
        return (prev + delta + len) % len;
      });
    },
    [filteredItems.length, resetRound, settings.haptics]
  );

  const playVariant = useCallback(
    (slot: Exclude<PlayingSlot, null>, side: MinimalPairSide) => {
      unlockAudioPlayback();
      if (playingSlot === slot) {
        stopPlayback();
        return;
      }
      stopPlayback();
      const variant = side === "A" ? activePair.sideA : activePair.sideB;
      const text =
        effectiveAudioMode === "word" ? variant.word : variant.sentenceEn;
      const gen = playGenRef.current;
      setPlayingSlot(slot);

      const started = speakText(text, {
        accent: "en-US",
        engine: settings.ttsEngine,
        rate: effectiveAudioMode === "word" ? 0.92 : 0.98,
        delivery: "natural",
        breathGroups:
          effectiveAudioMode === "sentence" ? variant.breathGroups : undefined,
        onEnd: () => {
          if (gen === playGenRef.current) setPlayingSlot(null);
        },
        onCancel: () => {
          if (gen === playGenRef.current) setPlayingSlot(null);
        },
        onError: () => {
          if (gen === playGenRef.current) {
            setPlayingSlot(null);
            toast.error("Ses oynatılamadı. Cihaz ses ayarını kontrol et.");
          }
        },
      });
      if (!started && gen === playGenRef.current) {
        setPlayingSlot(null);
      }
    },
    [
      activePair.sideA,
      activePair.sideB,
      effectiveAudioMode,
      playingSlot,
      settings.ttsEngine,
      stopPlayback,
    ]
  );

  const handleChooseSide = useCallback(
    (choice: MinimalPairSide) => {
      if (selectedSide !== null) {
        // Zaten cevaplandıysa doğrudan o tarafın sesini karşılaştırmalı dinlet
        playVariant(choice, choice);
        return;
      }
      const isCorrect = choice === targetSide;
      triggerHaptic(isCorrect ? "success" : "error", settings.haptics);
      setSelectedSide(choice);
      setCompareOpen(true);
      recordMinimalPairAttempt(activePair.id, isCorrect);
    },
    [activePair.id, playVariant, selectedSide, settings.haptics, targetSide]
  );

  const isRevealed = selectedSide !== null || compareOpen;
  const isCorrect = selectedSide !== null && selectedSide === targetSide;

  return (
    <div data-testid="minimal-pairs-view" className="space-y-4 pb-8">
      {/* Clean Focused Top Bar */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {onBackToHome ? (
            <button
              type="button"
              data-testid="minimal-pairs-back-btn"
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
              Minimal Çiftler & Ses
            </h2>
            <p className="truncate font-mono text-[11.5px] text-muted-foreground tabular-nums">
              {stats.attempts > 0
                ? `${stats.masteredCount}/${stats.totalPairs} çift · %${stats.accuracyPercent ?? 0} kulak ayrımı`
                : `${stats.totalPairs} Amerikan ses çifti · ${MINIMAL_PAIR_GROUPS.length} temel ayrım`}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="minimal-pairs-menu-btn"
          onClick={() => setOptionsOpen(true)}
          aria-label="Seçenekler"
          className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Contrast Group Filter Strip */}
      <div
        role="tablist"
        aria-label="Amerikan ses ayrımları"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === "ALL"}
          data-testid="mp-filter-ALL"
          onClick={() => handleSelectFilter("ALL")}
          className={cn(
            "min-h-[36px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors touch-manipulation",
            filter === "ALL"
              ? "border-teal-600/50 bg-teal-500/10 font-semibold text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
              : "border-border/80 bg-card/70 text-muted-foreground hover:text-foreground"
          )}
        >
          Tümü ({MINIMAL_PAIR_ITEMS.length})
        </button>
        {MINIMAL_PAIR_GROUPS.map((g) => {
          const active = filter === g.id;
          const summary = groupSummaries.find((s) => s.group === g.id);
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`mp-filter-${g.id}`}
              onClick={() => handleSelectFilter(g.id)}
              className={cn(
                "min-h-[36px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors touch-manipulation",
                active
                  ? "border-teal-600/50 bg-teal-500/10 font-semibold text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
                  : "border-border/80 bg-card/70 text-muted-foreground hover:text-foreground"
              )}
            >
              <span>{g.shortLabelTr}</span>
              {summary?.accuracyPercent !== null &&
              summary?.accuracyPercent !== undefined ? (
                <span className="ml-1.5 font-mono text-[11px] opacity-75">
                  %{summary.accuracyPercent}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Main Sound Lab Card */}
      <article
        data-testid="minimal-pairs-card"
        className="glass-card space-y-5 rounded-3xl p-5 sm:p-6"
      >
        {/* Header Row: Group IPA Contrast + Word/Sentence Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                {groupMeta.ipaContrast}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{groupMeta.labelTr}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {safeCursor + 1}/{filteredItems.length}
              </span>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 rounded-xl border border-border/80 bg-background/70 p-0.5">
            <button
              type="button"
              data-testid="mp-mode-word"
              disabled={forceSentenceAudio}
              aria-pressed={effectiveAudioMode === "word"}
              title={
                forceSentenceAudio
                  ? "Bu ayrımda vurgu ve ses yalnızca cümle içinde net duyulur."
                  : undefined
              }
              onClick={() => {
                if (forceSentenceAudio) return;
                stopPlayback();
                setAudioMode("word");
              }}
              className={cn(
                "min-h-[32px] rounded-[9px] px-3 text-[12px] font-medium transition-colors touch-manipulation",
                effectiveAudioMode === "word"
                  ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-border/75"
                  : forceSentenceAudio
                    ? "cursor-not-allowed text-muted-foreground/45"
                    : "text-muted-foreground hover:text-foreground"
              )}
            >
              Kelime
            </button>
            <button
              type="button"
              data-testid="mp-mode-sentence"
              aria-pressed={effectiveAudioMode === "sentence"}
              onClick={() => {
                stopPlayback();
                setAudioMode("sentence");
              }}
              className={cn(
                "min-h-[32px] rounded-[9px] px-3 text-[12px] font-medium transition-colors touch-manipulation",
                effectiveAudioMode === "sentence"
                  ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-border/75"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Cümle İçi
            </button>
          </div>
        </div>

        {/* Hidden Target Ear-Test Play Button */}
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-border/80 bg-background/60 p-4 text-center">
          <p className="text-[13px] font-medium text-muted-foreground">
            {isRevealed
              ? `Hedef ses: "${targetVariant.word}" (${targetVariant.ipa})`
              : forceSentenceAudio
                ? "Bu ayrımda vurgu cümle içinde duyulur — cümleyi dinle ve doğru olanı seç"
                : effectiveAudioMode === "word"
                  ? "Sesi dinle ve hangi kelimeyi duyduğunu seç"
                  : "Amerikan cümlesini dinle ve hangi kelimeyi duyduğunu seç"}
          </p>
          <button
            type="button"
            data-testid="mp-play-target-btn"
            onClick={() => playVariant("target", targetSide)}
            className={cn(
              "inline-flex min-h-[50px] w-full max-w-[300px] items-center justify-center gap-2.5 rounded-2xl px-5 text-[14.5px] font-semibold transition-[transform,opacity] active:scale-[0.98] touch-manipulation",
              playingSlot === "target"
                ? "bg-rose-600 text-white dark:bg-rose-500"
                : "bg-primary text-primary-foreground hover:opacity-92"
            )}
          >
            {playingSlot === "target" ? (
              <>
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Durdur</span>
              </>
            ) : (
              <>
                <Ear className="h-4 w-4" aria-hidden="true" />
                <span>
                  {effectiveAudioMode === "word"
                    ? "Hedef Kelimeyi Dinle"
                    : "Hedef Cümleyi Dinle"}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Two Large Contrast Choice Cards (A vs B) */}
        <div className="grid grid-cols-2 gap-3">
          {(["A", "B"] as const).map((side) => {
            const variant = side === "A" ? activePair.sideA : activePair.sideB;
            const isTarget = side === targetSide;
            const isPicked = selectedSide === side;
            const showCorrectRing = isRevealed && isTarget;
            const showWrongRing = isPicked && !isTarget;
            return (
              <button
                key={side}
                type="button"
                data-testid={`mp-choice-${side}`}
                onClick={() => handleChooseSide(side)}
                className={cn(
                  "flex min-h-[124px] flex-col justify-between rounded-2xl border p-4 text-left transition-[transform,border-color,background-color] active:scale-[0.98] touch-manipulation",
                  showCorrectRing
                    ? "border-teal-600/60 bg-teal-500/[0.08] ring-1 ring-teal-600/25 dark:border-teal-400/60 dark:bg-teal-400/[0.1] dark:ring-teal-400/30"
                    : showWrongRing
                      ? "border-rose-500/55 bg-rose-500/[0.07] dark:border-rose-400/55"
                      : "border-border bg-card hover:border-foreground/30"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11.5px] font-semibold text-muted-foreground">
                    {variant.ipa}
                  </span>
                  {isRevealed ? (
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-full border",
                        playingSlot === side
                          ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-zinc-950"
                          : "border-border/80 bg-background/70 text-foreground/75"
                      )}
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>

                <div className="mt-2 space-y-1">
                  <div className="text-[22px] font-semibold tracking-[-0.02em] text-foreground sm:text-[24px]">
                    {variant.word}
                  </div>
                  <div className="text-[12.5px] leading-snug text-muted-foreground">
                    {variant.tr}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Before reveal: direct Compare shortcut */}
        {!isRevealed ? (
          <div className="flex justify-end">
            <button
              type="button"
              data-testid="mp-compare-now-btn"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>İkisini yan yana karşılaştır & ağız rehberini gör</span>
            </button>
          </div>
        ) : (
          /* Stage 2: Feedback + Sentence Contrast + Mouth Guide + Optional Speak Check */
          <div data-testid="mp-compare-panel" className="space-y-4">
            {selectedSide !== null ? (
              <div
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[13px] font-medium",
                  isCorrect
                    ? "border-teal-600/35 bg-teal-500/10 text-teal-900 dark:border-teal-400/35 dark:text-teal-200"
                    : "border-amber-600/35 bg-amber-500/10 text-amber-950 dark:border-amber-400/35 dark:text-amber-100"
                )}
              >
                <span className="flex items-center gap-2">
                  {isCorrect ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Ear className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isCorrect
                      ? `Harika! "${targetVariant.word}" sesini doğru ayırdın.`
                      : `Çalan ses "${targetVariant.word}" (${targetVariant.ipa}) idi. Yukarıdaki iki karta dokunarak farkı arka arkaya dinle.`}
                  </span>
                </span>
              </div>
            ) : null}

            {/* Side-by-side Sentence Context Cards */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(["A", "B"] as const).map((side) => {
                const variant = side === "A" ? activePair.sideA : activePair.sideB;
                return (
                  <div
                    key={side}
                    className="space-y-2 rounded-2xl border border-border/80 bg-background/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-semibold text-teal-700 dark:text-teal-300">
                        {variant.word} · {variant.ipa}
                      </span>
                      <button
                        type="button"
                        data-testid={`mp-play-side-${side}`}
                        onClick={() => playVariant(side, side)}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11.5px] font-medium text-foreground hover:bg-secondary"
                      >
                        <Volume2 className="h-3 w-3" aria-hidden="true" />
                        <span>Dinle</span>
                      </button>
                    </div>
                    <div className="text-[14.5px] leading-relaxed font-medium text-foreground">
                      <InteractiveSentence
                        sentence={variant.sentenceEn}
                        turkishSentence={variant.sentenceTr}
                        accent="en-US"
                        rate={settings.rate}
                        scopeKey={`${activePair.id}-${side}`}
                      />
                    </div>
                    <p className="text-[12.5px] text-muted-foreground">
                      {variant.sentenceTr}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Mouth & Tongue Articulation Guide */}
            <div className="space-y-2 rounded-2xl border border-border/80 bg-card/80 p-4">
              <div className="text-[12.5px] font-semibold text-foreground">
                Dil, Dudak ve Amerikan Kulağı İpucu
              </div>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                {activePair.mouthTipTr}
              </p>
              <p className="border-t border-border/60 pt-2 text-[12.5px] font-medium text-teal-800 dark:text-teal-200">
                {activePair.usKeyRuleTr}
              </p>
            </div>

            {/* Optional Speak Check for Target Sentence */}
            <DialogueShadowRecorder
              key={`${activePair.id}-${targetSide}`}
              targetSentence={targetVariant.sentenceEn}
              keyPhrase={targetVariant.word}
              onBeforeInteract={stopPlayback}
              onPlayModel={() => playVariant("target", targetSide)}
              onScored={() => {}}
            />
          </div>
        )}

        {/* Bottom Prev / New Round / Next */}
        <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-4">
          <button
            type="button"
            data-testid="mp-prev-btn"
            onClick={() => handleNavigate(-1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-secondary active:scale-[0.98] touch-manipulation"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Önceki</span>
          </button>

          {isRevealed ? (
            <button
              type="button"
              data-testid="mp-retry-btn"
              onClick={() => resetRound(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Yeni Tur</span>
            </button>
          ) : null}

          <button
            type="button"
            data-testid="mp-next-btn"
            onClick={() => handleNavigate(1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-92 active:scale-[0.98] touch-manipulation"
          >
            <span>Sonraki Çift</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </article>

      {/* Options Drawer */}
      {optionsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Minimal çiftler seçenekleri"
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOptionsOpen(false);
              }}
            >
              <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                  <h3 className="text-[15px] font-semibold text-foreground">
                    Seçenekler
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
                      stopPlayback();
                      setAudioMode((m) => (m === "word" ? "sentence" : "word"));
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Dinleme Modu</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {audioMode === "word" ? "Kelime" : "Cümle İçi"}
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
