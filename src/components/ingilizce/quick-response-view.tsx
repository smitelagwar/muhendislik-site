"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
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
  QUICK_RESPONSE_CARDS,
  QUICK_RESPONSE_CATEGORIES,
  computeQuickResponseStats,
  evaluateQuickResponse,
  filterQuickResponseCards,
  loadQuickResponseProgress,
  recordQuickResponsePractice,
  subscribeQuickResponseProgress,
  type QuickResponseCard,
  type QuickResponseEvaluation,
  type QuickResponseFilter,
  type QuickResponseRegister,
} from "@/lib/ingilizce/quick-response";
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

export interface QuickResponseViewProps {
  settings: EnglishSettings;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onOpenSettings: () => void;
}

const REGISTER_META: Record<
  QuickResponseRegister,
  { labelTr: string; toneTr: string }
> = {
  casual: { labelTr: "Günlük / Samimi", toneTr: "En yaygın ABD akışı" },
  polite: { labelTr: "Kibar / Standart", toneTr: "Nazik ve güvenli" },
  short: { labelTr: "Kısa / Direkt", toneTr: "3 saniyelik hızlı refleks" },
};

type PlayingAudioId = "partner" | QuickResponseRegister | null;

export const QuickResponseView = memo(function QuickResponseView({
  settings,
  resolvedTheme,
  onToggleTheme,
  onBackToHome,
  onOpenSettings,
}: QuickResponseViewProps) {
  const [filter, setFilter] = useState<QuickResponseFilter>("ALL");
  const [cursor, setCursor] = useState(0);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [countdownMs, setCountdownMs] = useState<number | null>(null);
  const [userInput, setUserInput] = useState("");
  const [evaluation, setEvaluation] = useState<QuickResponseEvaluation | null>(
    null
  );
  const [revealed, setRevealed] = useState(false);
  const [playingId, setPlayingId] = useState<PlayingAudioId>(null);
  const [progress, setProgress] = useState(() => loadQuickResponseProgress());
  const [optionsOpen, setOptionsOpen] = useState(false);

  const playGenRef = useRef(0);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const filteredCards = useMemo(
    () => filterQuickResponseCards(filter),
    [filter]
  );
  const safeCursor = Math.min(cursor, Math.max(0, filteredCards.length - 1));
  const activeCard: QuickResponseCard =
    filteredCards[safeCursor] ?? QUICK_RESPONSE_CARDS[0];

  const stats = useMemo(
    () => computeQuickResponseStats(progress, QUICK_RESPONSE_CARDS),
    [progress]
  );

  const categoryMeta = useMemo(
    () =>
      QUICK_RESPONSE_CATEGORIES.find((c) => c.id === activeCard.category) ??
      QUICK_RESPONSE_CATEGORIES[0],
    [activeCard.category]
  );

  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setCountdownMs(null);
  }, []);

  const stopPlayback = useCallback(() => {
    playGenRef.current += 1;
    stopSpeech();
    setPlayingId(null);
  }, []);

  useEffect(() => {
    const unsub = subscribeQuickResponseProgress(() => {
      setProgress(loadQuickResponseProgress());
    });
    return () => {
      unsub();
      stopTimer();
      playGenRef.current += 1;
      stopSpeech();
    };
  }, [stopTimer]);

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

  const startReflexCountdown = useCallback(
    (seconds: number) => {
      stopTimer();
      if (!timerEnabled) return;
      const totalMs = seconds * 1000;
      const endAt = Date.now() + totalMs;
      setCountdownMs(totalMs);
      timerIntervalRef.current = setInterval(() => {
        const left = Math.max(0, endAt - Date.now());
        setCountdownMs(left);
        if (left <= 0) {
          if (timerIntervalRef.current !== null) {
            clearInterval(timerIntervalRef.current);
            timerIntervalRef.current = null;
          }
        }
      }, 100);
    },
    [stopTimer, timerEnabled]
  );

  const resetCard = useCallback(() => {
    stopPlayback();
    stopTimer();
    setUserInput("");
    setEvaluation(null);
    setRevealed(false);
  }, [stopPlayback, stopTimer]);

  const handleSelectFilter = useCallback(
    (next: QuickResponseFilter) => {
      if (next === filter) return;
      triggerHaptic("tap", settings.haptics);
      resetCard();
      setFilter(next);
      setCursor(0);
    },
    [filter, resetCard, settings.haptics]
  );

  const handleNavigate = useCallback(
    (delta: number) => {
      triggerHaptic("tap", settings.haptics);
      resetCard();
      setCursor((prev) => {
        const len = filteredCards.length;
        if (len === 0) return 0;
        return (prev + delta + len) % len;
      });
    },
    [filteredCards.length, resetCard, settings.haptics]
  );

  const handlePlayPartner = useCallback(() => {
    unlockAudioPlayback();
    if (playingId === "partner") {
      stopPlayback();
      return;
    }
    stopPlayback();
    const gen = playGenRef.current;
    setPlayingId("partner");

    const started = speakText(activeCard.partnerEn, {
      accent: "en-US",
      engine: settings.ttsEngine,
      rate: 1.02,
      delivery: "natural",
      breathGroups: activeCard.breathGroups,
      onEnd: () => {
        if (gen === playGenRef.current) {
          setPlayingId(null);
          if (!revealed && timerEnabled) {
            startReflexCountdown(activeCard.recommendedSeconds);
          }
        }
      },
      onCancel: () => {
        if (gen === playGenRef.current) setPlayingId(null);
      },
      onError: () => {
        if (gen === playGenRef.current) {
          setPlayingId(null);
          toast.error("Ses oynatılamadı. Cihaz ses ayarını kontrol et.");
        }
      },
    });
    if (!started && gen === playGenRef.current) {
      setPlayingId(null);
    }
  }, [
    activeCard.breathGroups,
    activeCard.partnerEn,
    activeCard.recommendedSeconds,
    playingId,
    revealed,
    settings.ttsEngine,
    startReflexCountdown,
    stopPlayback,
    timerEnabled,
  ]);

  const handlePlayRegister = useCallback(
    (reg: QuickResponseRegister) => {
      unlockAudioPlayback();
      if (playingId === reg) {
        stopPlayback();
        return;
      }
      stopPlayback();
      const gen = playGenRef.current;
      setPlayingId(reg);

      const started = speakText(activeCard.responses[reg].en, {
        accent: "en-US",
        engine: settings.ttsEngine,
        rate: 1,
        delivery: "natural",
        onEnd: () => {
          if (gen === playGenRef.current) setPlayingId(null);
        },
        onCancel: () => {
          if (gen === playGenRef.current) setPlayingId(null);
        },
        onError: () => {
          if (gen === playGenRef.current) setPlayingId(null);
        },
      });
      if (!started && gen === playGenRef.current) {
        setPlayingId(null);
      }
    },
    [activeCard.responses, playingId, settings.ttsEngine, stopPlayback]
  );

  const handleSubmitResponse = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!userInput.trim()) return;
      stopTimer();
      const res = evaluateQuickResponse(userInput, activeCard);
      triggerHaptic(res.passed ? "success" : "tap", settings.haptics);
      setEvaluation(res);
      setRevealed(true);
      recordQuickResponsePractice(activeCard.id, res.score);
    },
    [activeCard, settings.haptics, stopTimer, userInput]
  );

  const handleRevealModels = useCallback(() => {
    stopTimer();
    triggerHaptic("tap", settings.haptics);
    setRevealed(true);
    recordQuickResponsePractice(activeCard.id, null);
  }, [activeCard.id, settings.haptics, stopTimer]);

  const handleShadowScored = useCallback(
    (score: number) => {
      recordQuickResponsePractice(activeCard.id, score);
    },
    [activeCard.id]
  );

  const totalTimerMs = activeCard.recommendedSeconds * 1000;
  const countdownRatio =
    countdownMs !== null ? Math.max(0, Math.min(1, countdownMs / totalTimerMs)) : 0;

  return (
    <div data-testid="quick-response-view" className="space-y-4 pb-8">
      {/* Clean Focused Top Bar */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {onBackToHome ? (
            <button
              type="button"
              data-testid="quick-response-back-btn"
              onClick={() => {
                stopPlayback();
                stopTimer();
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
              Ne Dersin? · Refleks
            </h2>
            <p className="truncate font-mono text-[11.5px] text-muted-foreground tabular-nums">
              {stats.completedCount > 0
                ? `${stats.completedCount}/${stats.total} durum çalışıldı · 3 ABD tonu`
                : `${stats.total} günlük ABD anlık tepkisi · 3 saniyelik refleks`}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="quick-response-menu-btn"
          onClick={() => setOptionsOpen(true)}
          aria-label="Seçenekler"
          className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Category Filter Strip */}
      <div
        role="tablist"
        aria-label="Durum kategorileri"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={filter === "ALL"}
          data-testid="qr-filter-ALL"
          onClick={() => handleSelectFilter("ALL")}
          className={cn(
            "min-h-[36px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors touch-manipulation",
            filter === "ALL"
              ? "border-teal-600/50 bg-teal-500/10 font-semibold text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
              : "border-border/80 bg-card/70 text-muted-foreground hover:text-foreground"
          )}
        >
          Tümü ({QUICK_RESPONSE_CARDS.length})
        </button>
        {QUICK_RESPONSE_CATEGORIES.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`qr-filter-${cat.id}`}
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

      {/* Main Reflex Card */}
      <article
        data-testid="quick-response-card"
        className="glass-card space-y-5 rounded-3xl p-5 sm:p-6"
      >
        {/* Quiet Meta Header + Timer Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {activeCard.level}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{categoryMeta.labelTr}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {safeCursor + 1}/{filteredCards.length}
            </span>
          </div>

          <button
            type="button"
            data-testid="qr-timer-toggle"
            onClick={() => {
              stopTimer();
              setTimerEnabled((v) => !v);
            }}
            className={cn(
              "inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-[11.5px] font-medium transition-colors touch-manipulation",
              timerEnabled
                ? "border-teal-600/40 bg-teal-500/10 text-teal-800 dark:border-teal-400/40 dark:text-teal-200"
                : "border-border bg-background/70 text-muted-foreground"
            )}
          >
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {timerEnabled ? `${activeCard.recommendedSeconds} sn sayaç` : "Sayaç kapalı"}
            </span>
          </button>
        </div>

        {/* Situation Context + Partner Speech Bubble */}
        <div className="space-y-3 rounded-2xl border border-border/80 bg-background/60 p-4">
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {activeCard.situationTr}
          </p>

          <div className="flex items-start justify-between gap-3 border-t border-border/60 pt-3">
            <div className="min-w-0 space-y-1">
              <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                {activeCard.partnerRoleTr} diyor ki:
              </div>
              <div className="text-[18px] leading-[1.5] font-semibold tracking-[-0.015em] text-foreground sm:text-[19px]">
                <InteractiveSentence
                  sentence={activeCard.partnerEn}
                  turkishSentence={activeCard.partnerTr}
                  accent="en-US"
                  rate={settings.rate}
                  scopeKey={`${activeCard.id}-partner`}
                />
              </div>
              <p className="text-[13px] text-muted-foreground">
                {activeCard.partnerTr}
              </p>
            </div>

            <button
              type="button"
              data-testid="qr-play-partner-btn"
              onClick={handlePlayPartner}
              aria-label="Karşı tarafın cümlesini dinle"
              className={cn(
                "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors touch-manipulation",
                playingId === "partner"
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-border bg-card text-foreground hover:bg-secondary"
              )}
            >
              {playingId === "partner" ? (
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Optional Calm Reflex Countdown Bar */}
          {countdownMs !== null ? (
            <div className="space-y-1 pt-1">
              <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
                <span>
                  {countdownMs > 0
                    ? "Şimdi içinden veya yüksek sesle tepki ver"
                    : "Süre doldu — cevabını yaz ya da 3 ABD kalıbını aç"}
                </span>
                <span>{(countdownMs / 1000).toFixed(1)} sn</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                <div
                  style={{ transform: `scaleX(${countdownRatio})` }}
                  className={cn(
                    "h-full w-full origin-left rounded-full transition-transform duration-100",
                    countdownMs > 0
                      ? "bg-teal-600 dark:bg-teal-400"
                      : "bg-amber-500"
                  )}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* User Response Stage (Before Reveal) */}
        {!revealed ? (
          <div className="space-y-3">
            <form
              onSubmit={handleSubmitResponse}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                data-testid="qr-response-input"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="İlk aklına gelen doğal İngilizce tepkiyi yaz..."
                autoComplete="off"
                spellCheck={false}
                className="min-h-[48px] flex-1 rounded-xl border border-border bg-background px-3.5 text-[14.5px] text-foreground placeholder:text-muted-foreground/70 focus:border-teal-600 focus:outline-none dark:focus:border-teal-400"
              />
              <button
                type="submit"
                data-testid="qr-submit-btn"
                className="min-h-[48px] shrink-0 rounded-xl bg-primary px-5 text-[13.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-92"
              >
                Tepkimi Ölç
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {timerEnabled && countdownMs === null ? (
                <button
                  type="button"
                  data-testid="qr-start-timer-btn"
                  onClick={handlePlayPartner}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-teal-700 hover:underline dark:text-teal-300"
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dinle ve {activeCard.recommendedSeconds} sn sayacı başlat</span>
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                data-testid="qr-reveal-btn"
                onClick={handleRevealModels}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3 Doğal ABD Cevabını Gör</span>
              </button>
            </div>
          </div>
        ) : (
          /* Revealed 3 Natural US Registers + Turklish Trap + Speak Practice */
          <div data-testid="qr-revealed-panel" className="space-y-4">
            {evaluation ? (
              <div
                data-testid={
                  evaluation.trapDetected ? "qr-eval-trap" : "qr-eval-result"
                }
                className={cn(
                  "flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-[13px] font-medium",
                  evaluation.passed
                    ? "border-teal-600/35 bg-teal-500/10 text-teal-900 dark:border-teal-400/35 dark:text-teal-200"
                    : evaluation.trapDetected
                      ? "border-rose-500/45 bg-rose-500/10 text-rose-950 dark:border-rose-400/45 dark:text-rose-100"
                      : "border-amber-600/35 bg-amber-500/10 text-amber-950 dark:border-amber-400/35 dark:text-amber-100"
                )}
              >
                <span className="flex items-center gap-2">
                  {evaluation.passed ? (
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {evaluation.passed ? (
                      <>
                        Harika refleks · En yakın ton:{" "}
                        <strong>{REGISTER_META[evaluation.bestRegister].labelTr}</strong>{" "}
                        (%{evaluation.score} uyum)
                      </>
                    ) : evaluation.trapDetected ? (
                      <>
                        Dikkat: Klasik Türkçeden çeviri tuzağına yakalandın! Aşağıdaki uyarıyı ve 3 doğal ABD yanıtını incele.
                      </>
                    ) : (
                      <>
                        Farklı bir kalıp denedin (%{evaluation.score}) — aşağıdaki 3 doğal ABD yanıtını dinle.
                      </>
                    )}
                  </span>
                </span>
              </div>
            ) : null}

            {/* 3 Playable Natural US Registers */}
            <div className="space-y-2.5">
              {(["casual", "polite", "short"] as const).map((reg) => {
                const option = activeCard.responses[reg];
                const isBest =
                  evaluation?.passed === true && evaluation.bestRegister === reg;
                const isPlaying = playingId === reg;
                return (
                  <div
                    key={reg}
                    data-testid={`qr-register-${reg}`}
                    className={cn(
                      "rounded-2xl border p-3.5 transition-colors",
                      isBest
                        ? "border-teal-600/45 bg-teal-500/[0.06] dark:border-teal-400/45 dark:bg-teal-400/[0.08]"
                        : "border-border/80 bg-background/60"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                          <span className="font-semibold text-teal-700 dark:text-teal-300">
                            {REGISTER_META[reg].labelTr}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{REGISTER_META[reg].toneTr}</span>
                        </div>
                        <div className="text-[16px] font-semibold leading-snug text-foreground">
                          <InteractiveSentence
                            sentence={option.en}
                            turkishSentence={option.tr}
                            accent="en-US"
                            rate={settings.rate}
                            scopeKey={`${activeCard.id}-${reg}`}
                          />
                        </div>
                        <p className="text-[13px] text-muted-foreground">
                          {option.tr}
                        </p>
                        <p className="text-[12px] text-muted-foreground/85">
                          {option.noteTr}
                        </p>
                      </div>

                      <button
                        type="button"
                        data-testid={`qr-play-${reg}`}
                        onClick={() => handlePlayRegister(reg)}
                        aria-label={`${REGISTER_META[reg].labelTr} cevabını dinle`}
                        className={cn(
                          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors touch-manipulation",
                          isPlaying
                            ? "border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-zinc-950"
                            : "border-border bg-card text-foreground/80 hover:bg-secondary"
                        )}
                      >
                        {isPlaying ? (
                          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Turklish Trap Warning */}
            <div
              data-testid="qr-turklish-trap"
              className="flex items-start gap-2.5 rounded-2xl border border-amber-600/35 bg-amber-500/[0.07] p-3.5 dark:border-amber-400/35 dark:bg-amber-400/[0.09]"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1 text-[12.5px]">
                <div className="font-semibold text-amber-950 dark:text-amber-100">
                  Klasik Türkçeden Çeviri Tuzağı:{" "}
                  <span className="font-mono line-through opacity-80">
                    {activeCard.turklishTrap.wrongEn}
                  </span>
                </div>
                <p className="leading-relaxed text-amber-950/85 dark:text-amber-100/85">
                  {activeCard.turklishTrap.whyTr}
                </p>
              </div>
            </div>

            {/* Optional Speak Verification against Casual Natural US Model */}
            <DialogueShadowRecorder
              key={activeCard.id}
              targetSentence={activeCard.responses.casual.en}
              onBeforeInteract={stopPlayback}
              onPlayModel={() => handlePlayRegister("casual")}
              onScored={handleShadowScored}
            />
          </div>
        )}

        {/* Bottom Prev / Retry / Next */}
        <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-4">
          <button
            type="button"
            data-testid="qr-prev-btn"
            onClick={() => handleNavigate(-1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[13px] font-medium text-foreground hover:bg-secondary active:scale-[0.98] touch-manipulation"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Önceki</span>
          </button>

          {revealed ? (
            <button
              type="button"
              onClick={resetCard}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tekrar dene</span>
            </button>
          ) : null}

          <button
            type="button"
            data-testid="qr-next-btn"
            onClick={() => handleNavigate(1)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-92 active:scale-[0.98] touch-manipulation"
          >
            <span>Sonraki Durum</span>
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
              aria-label="Refleks seçenekleri"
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
                      stopTimer();
                      setTimerEnabled((v) => !v);
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>3–5 sn Refleks Sayacı</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {timerEnabled ? "Açık" : "Kapalı"}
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
