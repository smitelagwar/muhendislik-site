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
  Gauge,
  Keyboard,
  Loader2,
  Moon,
  MoreHorizontal,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import {
  CONNECTED_SPEECH_CATEGORIES,
  CONNECTED_SPEECH_ITEMS,
  computeConnectedSpeechStats,
  evaluateConnectedSpeechTypedDecode,
  filterConnectedSpeechItems,
  loadConnectedSpeechProgress,
  recordConnectedSpeechAttempt,
  subscribeConnectedSpeechProgress,
  type ConnectedSpeechFilter,
  type ConnectedSpeechItem,
} from "@/lib/ingilizce/connected-speech";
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
import { DialogueShadowRecorder } from "./dialogue-shadow-recorder";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import { InteractiveSentence } from "./word-lookup-popover";

export interface ConnectedSpeechViewProps {
  settings: EnglishSettings;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onOpenSettings: () => void;
}

type PlaybackFlavor = "fast" | "articulated" | null;

export const ConnectedSpeechView = memo(function ConnectedSpeechView({
  settings,
  resolvedTheme,
  onToggleTheme,
  onBackToHome,
  onOpenSettings,
}: ConnectedSpeechViewProps) {
  const [filter, setFilter] = useState<ConnectedSpeechFilter>("ALL");
  const [cursor, setCursor] = useState(0);
  const [progress, setProgress] = useState(() => loadConnectedSpeechProgress());
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [typedMode, setTypedMode] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [typedResult, setTypedResult] = useState<{
    passed: boolean;
    score: number;
    matchedForm: "written" | "spoken";
  } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [playingFlavor, setPlayingFlavor] = useState<PlaybackFlavor>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);

  const playGenRef = useRef(0);

  const filteredItems = useMemo(
    () => filterConnectedSpeechItems(filter),
    [filter]
  );

  const safeCursor = Math.min(cursor, Math.max(0, filteredItems.length - 1));
  const activeItem: ConnectedSpeechItem =
    filteredItems[safeCursor] ?? CONNECTED_SPEECH_ITEMS[0];

  const stats = useMemo(
    () => computeConnectedSpeechStats(progress, CONNECTED_SPEECH_ITEMS),
    [progress]
  );

  const categoryMeta = useMemo(
    () =>
      CONNECTED_SPEECH_CATEGORIES.find((c) => c.id === activeItem.category) ??
      CONNECTED_SPEECH_CATEGORIES[0],
    [activeItem.category]
  );

  const trackingId = `connected-speech-${activeItem.id}`;
  const speechProgress = useSentenceSpeechProgress({
    trackingId,
    text: activeItem.writtenEn,
    enabled: playingFlavor !== null,
  });

  useEffect(() => {
    const unsub = subscribeConnectedSpeechProgress(() => {
      setProgress(loadConnectedSpeechProgress());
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

  // Bir sonraki kartı önceden ısıt
  useEffect(() => {
    const nextItem = filteredItems[safeCursor + 1];
    if (!nextItem) return;
    prefetchSpeech(
      nextItem.writtenEn,
      "en-US",
      settings.ttsEngine,
      1.08,
      "natural",
      nextItem.breathGroups
    );
  }, [filteredItems, safeCursor, settings.ttsEngine]);

  const stopPlayback = useCallback(() => {
    playGenRef.current += 1;
    stopSpeech();
    setPlayingFlavor(null);
  }, []);

  const resetCardInteraction = useCallback(() => {
    stopPlayback();
    setSelectedOption(null);
    setTypedInput("");
    setTypedResult(null);
    setRevealed(false);
  }, [stopPlayback]);

  const handleSelectFilter = useCallback(
    (nextFilter: ConnectedSpeechFilter) => {
      if (nextFilter === filter) return;
      triggerHaptic("tap", settings.haptics);
      resetCardInteraction();
      setFilter(nextFilter);
      setCursor(0);
    },
    [filter, resetCardInteraction, settings.haptics]
  );

  const handleNavigate = useCallback(
    (delta: number) => {
      triggerHaptic("tap", settings.haptics);
      resetCardInteraction();
      setCursor((prev) => {
        const len = filteredItems.length;
        if (len === 0) return 0;
        return (prev + delta + len) % len;
      });
    },
    [filteredItems.length, resetCardInteraction, settings.haptics]
  );

  const handlePlay = useCallback(
    (flavor: "fast" | "articulated") => {
      unlockAudioPlayback();
      if (playingFlavor === flavor) {
        stopPlayback();
        return;
      }
      stopPlayback();
      const gen = playGenRef.current;
      setPlayingFlavor(flavor);

      const started = speakText(activeItem.writtenEn, {
        accent: "en-US",
        engine: settings.ttsEngine,
        rate: flavor === "fast" ? 1.08 : 0.78,
        delivery: flavor === "fast" ? "natural" : "articulated",
        breathGroups: activeItem.breathGroups,
        trackingId,
        onEnd: () => {
          if (gen === playGenRef.current) setPlayingFlavor(null);
        },
        onCancel: () => {
          if (gen === playGenRef.current) setPlayingFlavor(null);
        },
        onError: () => {
          if (gen === playGenRef.current) {
            setPlayingFlavor(null);
            toast.error("Ses oynatılamadı. Cihaz ses ayarını kontrol et.");
          }
        },
      });
      if (!started && gen === playGenRef.current) {
        setPlayingFlavor(null);
      }
    },
    [
      activeItem.breathGroups,
      activeItem.writtenEn,
      playingFlavor,
      settings.ttsEngine,
      stopPlayback,
      trackingId,
    ]
  );

  const handlePickOption = useCallback(
    (optionIndex: number) => {
      if (revealed) return;
      const isCorrect = optionIndex === activeItem.correctOptionIndex;
      triggerHaptic(isCorrect ? "success" : "error", settings.haptics);
      setSelectedOption(optionIndex);
      setRevealed(true);
      recordConnectedSpeechAttempt(activeItem.id, { correct: isCorrect });
    },
    [activeItem.correctOptionIndex, activeItem.id, revealed, settings.haptics]
  );

  const handleSubmitTyped = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!typedInput.trim()) return;
      const res = evaluateConnectedSpeechTypedDecode(typedInput, activeItem);
      triggerHaptic(res.passed ? "success" : "error", settings.haptics);
      setTypedResult(res);
      setRevealed(true);
      recordConnectedSpeechAttempt(activeItem.id, { correct: res.passed });
    },
    [activeItem, settings.haptics, typedInput]
  );

  const handleSpeakScored = useCallback(
    (score: number) => {
      recordConnectedSpeechAttempt(activeItem.id, { speakScore: score });
    },
    [activeItem.id]
  );

  const currentRecord = progress.records[activeItem.id];
  const isAnsweredCorrectly =
    (selectedOption !== null &&
      selectedOption === activeItem.correctOptionIndex) ||
    Boolean(typedResult?.passed);

  return (
    <div data-testid="connected-speech-view" className="space-y-4 pb-8">
      {/* Clean Focused Top Bar */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {onBackToHome ? (
            <button
              type="button"
              data-testid="connected-speech-back-btn"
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
              Hızlı Konuşma Çözücü
            </h2>
            <p className="truncate font-mono text-[11.5px] text-muted-foreground tabular-nums">
              {stats.decodedCount > 0
                ? `${stats.decodedCount}/${stats.total} çözüldü${stats.accuracyPercent !== null ? ` · %${stats.accuracyPercent} isabet` : ""}`
                : `${stats.total} gerçek ABD hızlanma kalıbı · Kulak çözme`}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="connected-speech-menu-btn"
          onClick={() => setOptionsOpen(true)}
          aria-label="Seçenekler"
          className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Category Filter Strip (Scrollable on Mobile, Zero Select) */}
      <div
        role="tablist"
        aria-label="Ses birleşme kategorileri"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === "ALL"}
          data-testid="cs-filter-ALL"
          onClick={() => handleSelectFilter("ALL")}
          className={cn(
            "min-h-[36px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors touch-manipulation",
            filter === "ALL"
              ? "border-teal-600/50 bg-teal-500/10 font-semibold text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
              : "border-border/80 bg-card/70 text-muted-foreground hover:text-foreground"
          )}
        >
          Tümü ({CONNECTED_SPEECH_ITEMS.length})
        </button>
        {CONNECTED_SPEECH_CATEGORIES.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`cs-filter-${cat.id}`}
              onClick={() => handleSelectFilter(cat.id)}
              className={cn(
                "min-h-[36px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors touch-manipulation",
                active
                  ? "border-teal-600/50 bg-teal-500/10 font-semibold text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
                  : "border-border/80 bg-card/70 text-muted-foreground hover:text-foreground"
              )}
            >
              {cat.shortLabelTr}
            </button>
          );
        })}
      </div>

      {/* Primary Interactive Ear-Decode Card */}
      <article
        data-testid="connected-speech-card"
        className="glass-card space-y-5 rounded-3xl p-5 sm:p-6"
      >
        {/* Quiet Metadata Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {activeItem.level}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{categoryMeta.labelTr}</span>
            {currentRecord?.decoded ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-teal-700 dark:text-teal-300">
                  Çözüldü
                </span>
              </>
            ) : null}
          </div>
          <span className="shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums">
            {safeCursor + 1} / {filteredItems.length}
          </span>
        </div>

        {/* Audio Action Row: Fast US (1.08x) vs Articulated A/B Comparison */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            data-testid="cs-play-fast-btn"
            onClick={() => handlePlay("fast")}
            className={cn(
              "inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl px-4 text-[14px] font-semibold transition-[transform,opacity] active:scale-[0.98] touch-manipulation",
              playingFlavor === "fast"
                ? "bg-rose-600 text-white dark:bg-rose-500"
                : "bg-primary text-primary-foreground hover:opacity-92"
            )}
          >
            {speechProgress.isLoading && playingFlavor === "fast" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : playingFlavor === "fast" ? (
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Zap className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {playingFlavor === "fast"
                ? "Durdur"
                : "Hızlı ABD Akışı (1.08×)"}
            </span>
          </button>

          <button
            type="button"
            data-testid="cs-play-slow-btn"
            onClick={() => handlePlay("articulated")}
            className={cn(
              "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border px-4 text-[13.5px] font-medium transition-colors active:scale-[0.98] touch-manipulation",
              playingFlavor === "articulated"
                ? "border-teal-600/50 bg-teal-500/12 text-teal-900 dark:border-teal-400/50 dark:text-teal-200"
                : "border-border bg-background/75 text-foreground hover:bg-secondary"
            )}
          >
            {speechProgress.isLoading && playingFlavor === "articulated" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : playingFlavor === "articulated" ? (
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Gauge className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            )}
            <span>
              {playingFlavor === "articulated"
                ? "Durdur"
                : "Tane Tane Karşılaştır"}
            </span>
          </button>
        </div>

        {/* Ear-Decode Prompt (Before Reveal) */}
        {!revealed ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-border/80 bg-background/60 p-4">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
                  <Ear className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                  <span className="truncate">Dinle ve kaybolan kalıbı yakala</span>
                </span>
                <button
                  type="button"
                  data-testid="cs-toggle-input-mode"
                  onClick={() => setTypedMode((v) => !v)}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12px] font-medium text-teal-700 hover:underline dark:text-teal-300"
                >
                  <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{typedMode ? "Seçeneklere dön" : "Yazarak çöz"}</span>
                </button>
              </div>
              <p className="text-[17px] leading-[1.6] font-medium tracking-[-0.01em] text-foreground sm:text-[18px]">
                {activeItem.clozeTemplate}
              </p>
              <p className="mt-1.5 text-[13px] text-muted-foreground">
                {activeItem.tr}
              </p>
            </div>

            {typedMode ? (
              <form onSubmit={handleSubmitTyped} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  data-testid="cs-typed-input"
                  value={typedInput}
                  onChange={(e) => setTypedInput(e.target.value)}
                  placeholder="Duyduğun kalıbı veya cümleyi yaz (ör. going to / gonna)..."
                  autoComplete="off"
                  spellCheck={false}
                  className="min-h-[46px] flex-1 rounded-xl border border-border bg-background px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus:border-teal-600 focus:outline-none dark:focus:border-teal-400"
                />
                <button
                  type="submit"
                  data-testid="cs-typed-submit"
                  className="min-h-[46px] shrink-0 rounded-xl bg-teal-600 px-5 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-92 dark:bg-teal-500 dark:text-zinc-950"
                >
                  Kontrol Et
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {activeItem.clozeOptions.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    data-testid={`cs-option-${idx}`}
                    onClick={() => handlePickOption(idx)}
                    className="min-h-[48px] rounded-2xl border border-border bg-card px-4 py-2.5 text-[14.5px] font-medium text-foreground transition-[transform,border-color,background-color] hover:border-foreground/30 hover:bg-secondary/60 active:scale-[0.98] touch-manipulation"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="cs-reveal-btn"
                onClick={() => setRevealed(true)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hızlı/Yazılı köprüsünü hemen göster</span>
              </button>
            </div>
          </div>
        ) : (
          /* Revealed Written <-> Spoken Bridge + IPA + Mechanic + Optional Shadow Recorder */
          <div data-testid="cs-revealed-panel" className="space-y-4">
            {/* Result Feedback Banner (if user answered) */}
            {selectedOption !== null || typedResult !== null ? (
              <div
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[13px] font-medium",
                  isAnsweredCorrectly
                    ? "border-teal-600/35 bg-teal-500/10 text-teal-900 dark:border-teal-400/35 dark:text-teal-200"
                    : "border-amber-600/35 bg-amber-500/10 text-amber-950 dark:border-amber-400/35 dark:text-amber-100"
                )}
              >
                <span className="flex items-center gap-2">
                  {isAnsweredCorrectly ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Ear className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isAnsweredCorrectly
                      ? "Kulağın tam yakaladı!"
                      : `Doğru kalıp: "${activeItem.targetWritten}" (hızlı akışta "${activeItem.targetSpoken}")`}
                  </span>
                </span>
                {typedResult ? (
                  <span className="font-mono text-[12px] tabular-nums">
                    %{typedResult.score}
                  </span>
                ) : null}
              </div>
            ) : null}

            {/* Written <-> Spoken Side-by-Side Reduction Bridge */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-background/70 p-4">
                <div className="font-mono text-[11px] font-semibold text-muted-foreground">
                  YAZILI STANDART · {activeItem.ipaWritten}
                </div>
                <div className="mt-1.5 text-[18px] font-semibold tracking-[-0.015em] text-foreground">
                  {activeItem.targetWritten}
                </div>
              </div>
              <div className="rounded-2xl border border-teal-600/35 bg-teal-500/[0.06] p-4 dark:border-teal-400/35 dark:bg-teal-400/[0.08]">
                <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                  HIZLI ABD AKIŞI · {activeItem.ipaSpoken}
                </div>
                <div className="mt-1.5 text-[18px] font-semibold tracking-[-0.015em] text-teal-900 dark:text-teal-100">
                  {activeItem.targetSpoken}
                </div>
              </div>
            </div>

            {/* Full Interactive Sentence (Tap any word for 9,528-word dictionary) */}
            <div className="space-y-2 rounded-2xl border border-border/80 bg-background/60 p-4">
              <div className="text-[17px] leading-[1.6] font-medium tracking-[-0.01em] text-foreground">
                <InteractiveSentence
                  sentence={activeItem.writtenEn}
                  turkishSentence={activeItem.tr}
                  accent="en-US"
                  rate={playingFlavor === "articulated" ? 0.75 : 1}
                  scopeKey={activeItem.id}
                  readingMode="color-sync"
                  activeWordIndex={
                    playingFlavor !== null ? speechProgress.activeWordIndex : null
                  }
                  readingSpeedMode={
                    playingFlavor === "articulated" ? "slow" : "normal"
                  }
                />
              </div>
              <p className="font-mono text-[13px] text-teal-700 dark:text-teal-300">
                Kulakta: &ldquo;{activeItem.spokenEn}&rdquo;
              </p>
              <p className="text-[13.5px] text-muted-foreground">
                {activeItem.tr}
              </p>
            </div>

            {/* Turkish Phonetic Mechanic Explanation */}
            <div className="rounded-2xl border border-border/75 bg-card/80 p-3.5">
              <div className="text-[12px] font-semibold text-foreground">
                Neden böyle duyuluyor?
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                {activeItem.mechanicTr}
              </p>
            </div>

            {/* Optional Speak / Shadow Verification (Zero Passive Mic) */}
            <DialogueShadowRecorder
              key={activeItem.id}
              targetSentence={activeItem.writtenEn}
              keyPhrase={activeItem.targetWritten}
              onBeforeInteract={stopPlayback}
              onPlayModel={() => handlePlay("fast")}
              onScored={handleSpeakScored}
            />
          </div>
        )}

        {/* Bottom Prev / Retry / Next Controls */}
        <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-4">
          <button
            type="button"
            data-testid="cs-prev-btn"
            onClick={() => handleNavigate(-1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.98] touch-manipulation"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Önceki</span>
          </button>

          {revealed ? (
            <button
              type="button"
              onClick={resetCardInteraction}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tekrar dene</span>
            </button>
          ) : null}

          <button
            type="button"
            data-testid="cs-next-btn"
            onClick={() => handleNavigate(1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-92 active:scale-[0.98] touch-manipulation"
          >
            <span>Sonraki Kalıp</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </article>

      {/* Quiet Category Pattern Reference */}
      <div className="rounded-2xl border border-border/80 bg-card/75 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-semibold text-foreground">
            {categoryMeta.labelTr}
          </span>
          <span className="font-mono text-[11.5px] text-teal-700 dark:text-teal-300">
            {categoryMeta.patternHint}
          </span>
        </div>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          {categoryMeta.descriptionTr}
        </p>
      </div>

      {/* Options Drawer */}
      {optionsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Hızlı konuşma seçenekleri"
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
                      setTypedMode((v) => !v);
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Giriş Yöntemi</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {typedMode ? "Yazarak Çöz" : "3 Seçenek"}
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
