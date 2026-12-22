"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m, useDragControls, type PanInfo } from "motion/react";
import {
  CAROUSEL_SLIDE_TRANSITION,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import { shouldStartSlideDragFromTarget } from "@/lib/ingilizce/sentence-drag-arbitration";
import {
  clampSlideIndex,
  type SentenceSlide,
} from "@/lib/ingilizce/sentence-slides";
import { computeDialogueTurnWordOffsets } from "@/lib/ingilizce/sentence-tracker";
import type { TtsDialogueTurn } from "@/lib/ingilizce/tts-catalog";
import type {
  ExampleKind,
  LexiconItem,
  SentenceReadingMode,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import {
  AlignedTurkishSentence,
  InteractiveSentence,
  useIsRangeSelecting,
  useWordLookup,
} from "./word-lookup-popover";

const SLIDE_KIND_COLOR: Record<ExampleKind, string> = {
  ex: "text-muted-foreground",
  q: "text-sky-600 dark:text-sky-400/90",
  warn: "text-amber-600 dark:text-amber-400",
  sense: "text-emerald-600 dark:text-emerald-400/90",
  dial: "text-violet-600 dark:text-violet-400/90",
};

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 44 : -44,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -44 : 44,
    opacity: 0,
    scale: 0.985,
  }),
};

export interface ActiveExampleTarget {
  text: string;
  trackingId: string;
  dialogue?: readonly TtsDialogueTurn[];
}

export interface SentenceCarouselProps {
  item: LexiconItem;
  slides: readonly SentenceSlide[];
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  readingMode?: SentenceReadingMode;
  onManualSpeak?: () => void;
  onActiveSpeakTextChange?: (target: ActiveExampleTarget | undefined) => void;
  onActiveSlideChange?: (slide: SentenceSlide | undefined) => void;
}

/**
 * Mobil öncelikli, 60fps GPU-kompozit yatay cümle slayt görünümü.
 * Yalnızca yatay kaydırma ve alt nokta göstergesi ile slaytlar arası geçiş yapar.
 */
export const SentenceCarousel = memo(function SentenceCarousel({
  item,
  slides,
  accent,
  rate,
  readingMode = "color-sync",
  onManualSpeak,
  onActiveSpeakTextChange,
  onActiveSlideChange,
}: SentenceCarouselProps) {
  const [navState, setNavState] = useState<{ index: number; direction: number }>({
    index: 0,
    direction: 1,
  });
  const wordLookup = useWordLookup();
  const isRangeSelecting = useIsRangeSelecting();
  const slideDragControls = useDragControls();

  const total = slides.length;
  const activeIndex = clampSlideIndex(navState.index, total);
  const activeSlide = slides[activeIndex];

  const speechProgress = useSentenceSpeechProgress({
    trackingId: activeSlide?.id,
    text: activeSlide?.speakText ?? "",
    enabled: Boolean(activeSlide) && readingMode !== "off",
  });

  const dialogueTurnRanges = useMemo(
    () =>
      activeSlide?.kind === "dial" && activeSlide.dialogueTurns
        ? computeDialogueTurnWordOffsets(activeSlide.dialogueTurns)
        : [],
    [activeSlide]
  );

  useEffect(() => {
    onActiveSlideChange?.(activeSlide);
    if (!activeSlide) {
      onActiveSpeakTextChange?.(undefined);
      return;
    }
    onActiveSpeakTextChange?.({
      text: activeSlide.speakText,
      trackingId: activeSlide.id,
      dialogue: activeSlide.dialogueTurns?.map((t) => ({
        speaker: t.speaker,
        text: t.en,
      })),
    });
  }, [activeSlide, onActiveSlideChange, onActiveSpeakTextChange]);

  const goTo = useCallback(
    (targetIndex: number) => {
      const clamped = clampSlideIndex(targetIndex, total);
      if (clamped === activeIndex) return;
      setNavState((prev) => {
        if (clamped === prev.index) return prev;
        return {
          index: clamped,
          direction: clamped > prev.index ? 1 : -1,
        };
      });
      wordLookup?.closeLookup();
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.vibrate === "function"
      ) {
        try {
          navigator.vibrate(6);
        } catch {
          // Desteklenmeyen ortamlarda sessiz geçilir.
        }
      }
    },
    [activeIndex, total, wordLookup]
  );

  const handleDragStart = useCallback(() => {
    wordLookup?.closeLookup();
  }, [wordLookup]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const offsetX = info.offset.x;
      const velocityX = info.velocity.x;

      const wantsNext =
        (offsetX < -38 || (velocityX < -280 && offsetX < -12)) &&
        activeIndex < total - 1;
      const wantsPrev =
        (offsetX > 38 || (velocityX > 280 && offsetX > 12)) && activeIndex > 0;

      if (wantsNext) {
        goTo(activeIndex + 1);
      } else if (wantsPrev) {
        goTo(activeIndex - 1);
      }
    },
    [activeIndex, goTo, total]
  );

  if (!activeSlide) return null;

  const heading = activeSlide.subLabel
    ? `${activeSlide.kindLabel} · ${activeSlide.subLabel}`
    : activeSlide.kindLabel;

  const isCenteredSingle =
    activeSlide.kind !== "dial" && activeSlide.kind !== "warn";

  return (
    <div
      data-testid="sentence-carousel"
      data-slide-index={activeIndex}
      data-slide-count={total}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className="flex min-h-0 flex-1 flex-col justify-between select-none"
    >
      {/* Yatay kaydırılabilir slayt sahnesi */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <AnimatePresence
          mode="popLayout"
          initial={false}
          custom={navState.direction}
        >
          <m.div
            key={activeSlide.id}
            data-testid="sentence-carousel-slide"
            custom={navState.direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={CAROUSEL_SLIDE_TRANSITION}
            drag={total > 1 && !isRangeSelecting ? "x" : false}
            dragControls={slideDragControls}
            dragListener={false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.28}
            dragMomentum={false}
            onPointerDown={(event) => {
              if (
                shouldStartSlideDragFromTarget(event.target, {
                  totalSlides: total,
                  isRangeSelecting,
                })
              ) {
                slideDragControls.start(event);
              }
            }}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            style={{ willChange: "transform, opacity" }}
            className={cn(
              "app-scroll flex min-h-0 w-full flex-1 flex-col overflow-y-auto overscroll-y-contain rounded-[22px] px-4 py-3.5 touch-pan-y sm:px-4.5 sm:py-4",
              activeSlide.kind === "warn"
                ? "border border-amber-500/35 bg-amber-500/[0.06]"
                : "glass-panel",
              total > 1 &&
                !isRangeSelecting &&
                "cursor-grab active:cursor-grabbing"
            )}
          >
            {/* Slayt üst satırı: kategori etiketi + seslendirme */}
            <div className="flex shrink-0 items-start justify-between gap-2">
              <div className="min-w-0 flex-1 pt-1">
                <p
                  data-testid="sentence-slide-heading"
                  className={cn(
                    "line-clamp-2 font-mono text-[11px] font-medium uppercase leading-snug tracking-wider",
                    SLIDE_KIND_COLOR[activeSlide.kind]
                  )}
                >
                  <span>{heading}</span>
                  {speechProgress.isReading &&
                  speechProgress.activeWordIndex !== null &&
                  speechProgress.totalWords > 0 ? (
                    <span
                      data-testid="sentence-reading-position"
                      className={cn(
                        "ml-1.5 inline-block font-semibold tabular-nums",
                        speechProgress.speedMode === "slow"
                          ? "text-sky-600 dark:text-sky-300"
                          : "text-amber-600 dark:text-amber-300"
                      )}
                    >
                      ·{" "}
                      {Math.min(
                        speechProgress.totalWords,
                        speechProgress.activeWordIndex + 1
                      )}
                      /{speechProgress.totalWords}
                    </span>
                  ) : null}
                </p>
              </div>
              <SpeakButton
                text={activeSlide.speakText}
                dialogue={activeSlide.dialogueTurns?.map((t) => ({
                  speaker: t.speaker,
                  text: t.en,
                }))}
                trackingId={activeSlide.id}
                accent={accent}
                rate={rate}
                size="sm"
                testId={
                  activeSlide.isPrimary
                    ? "speak-example-btn"
                    : `speak-slide-btn-${activeIndex}`
                }
                ariaLabel={
                  activeSlide.kind === "dial"
                    ? "Diyalogu dinle"
                    : "Örnek cümleyi dinle"
                }
                title="Cümleyi dinle (E)"
                onBeforeSpeak={onManualSpeak}
                className="-mr-1.5 -mt-1 shrink-0"
              />
            </div>

            {/* Slayt içeriği */}
            <div
              className={cn(
                "my-auto flex flex-col py-2",
                isCenteredSingle ? "items-center text-center" : "text-left"
              )}
            >
              {activeSlide.kind === "dial" && activeSlide.dialogueTurns ? (
                <div
                  data-testid="study-card-extra-dial"
                  className="w-full space-y-2.5"
                >
                  {activeSlide.dialogueTurns.map((turn, turnIdx) => {
                    const range = dialogueTurnRanges[turnIdx];
                    const activeIdx = speechProgress.activeWordIndex;
                    const isTurnActive = Boolean(
                      speechProgress.isReading &&
                        range &&
                        activeIdx !== null &&
                        activeIdx >= range.startWordIndex &&
                        activeIdx <= range.endWordIndex
                    );
                    const isTurnSpoken = Boolean(
                      speechProgress.isReading &&
                        range &&
                        activeIdx !== null &&
                        activeIdx > range.endWordIndex
                    );

                    return (
                      <div
                        key={turn.speaker}
                        data-dialogue-turn-state={
                          isTurnActive
                            ? "active"
                            : isTurnSpoken
                              ? "spoken"
                              : "idle"
                        }
                        className={cn(
                          "flex items-start gap-2 rounded-xl px-2 py-1 -mx-2 transition-[background-color,opacity,box-shadow] duration-150",
                          isTurnActive &&
                            (speechProgress.speedMode === "slow"
                              ? "bg-sky-500/[0.08] ring-1 ring-sky-500/25"
                              : "bg-amber-500/[0.08] ring-1 ring-amber-500/25"),
                          isTurnSpoken && "opacity-60"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 w-4 shrink-0 font-mono text-[11px] font-semibold transition-colors",
                            isTurnActive
                              ? speechProgress.speedMode === "slow"
                                ? "text-sky-600 dark:text-sky-300"
                                : "text-amber-600 dark:text-amber-300"
                              : "text-muted-foreground"
                          )}
                        >
                          {turn.speaker}:
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            data-sentence-text="true"
                            className="cursor-text text-[14.5px] leading-relaxed text-foreground/92 sm:text-[15px]"
                          >
                            <InteractiveSentence
                              sentence={turn.en}
                              turkishSentence={turn.tr}
                              targetWord={item.w}
                              contextItem={item}
                              accent={accent}
                              rate={rate}
                              scopeKey={`${activeSlide.id}-${turn.speaker}`}
                              readingMode={readingMode}
                              activeWordIndex={speechProgress.activeWordIndex}
                              wordIndexOffset={range?.startWordIndex ?? 0}
                              readingSpeedMode={speechProgress.speedMode}
                            />
                          </p>
                          <p
                            data-sentence-text="true"
                            className="mt-0.5 cursor-text text-[13px] leading-relaxed text-muted-foreground"
                          >
                            <AlignedTurkishSentence
                              text={turn.tr}
                              scopeKey={`${activeSlide.id}-${turn.speaker}`}
                              englishSentence={turn.en}
                              targetWord={item.w}
                              contextItem={item}
                              accent={accent}
                              rate={rate}
                              readingMode={readingMode}
                            />
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  data-testid={
                    activeSlide.isPrimary
                      ? "study-card-example"
                      : `study-card-extra-${activeSlide.kind}`
                  }
                  className="w-full space-y-2"
                >
                  {activeSlide.bad && activeSlide.good ? (
                    <div
                      data-testid="study-card-warn-contrast"
                      className="grid grid-cols-1 gap-1 rounded-xl border border-border/60 bg-background/65 px-2.5 py-2 text-xs sm:grid-cols-2"
                    >
                      <p className="text-rose-700 dark:text-rose-400">
                        <span className="font-mono font-semibold">Yanlış:</span>{" "}
                        <span className="line-through opacity-85">
                          {activeSlide.bad}
                        </span>
                      </p>
                      <p className="text-emerald-700 dark:text-emerald-400">
                        <span className="font-mono font-semibold">Doğru:</span>{" "}
                        <span className="font-medium">{activeSlide.good}</span>
                      </p>
                    </div>
                  ) : null}

                  <p
                    data-sentence-text="true"
                    className={cn(
                      "cursor-text leading-relaxed text-foreground/92",
                      isCenteredSingle
                        ? "text-[15.5px] sm:text-[16.5px]"
                        : "text-[14.5px] sm:text-[15px]"
                    )}
                  >
                    {activeSlide.isPrimary ? <>&ldquo;</> : null}
                    <InteractiveSentence
                      sentence={activeSlide.en}
                      turkishSentence={activeSlide.tr}
                      targetWord={item.w}
                      contextItem={item}
                      accent={accent}
                      rate={rate}
                      scopeKey={activeSlide.id}
                      readingMode={readingMode}
                      activeWordIndex={speechProgress.activeWordIndex}
                      readingSpeedMode={speechProgress.speedMode}
                    />
                    {activeSlide.isPrimary ? <>&rdquo;</> : null}
                  </p>

                  {activeSlide.tr ? (
                    <p
                      data-testid="study-card-example-tr"
                      data-sentence-text="true"
                      className="cursor-text text-[13.5px] leading-relaxed text-muted-foreground sm:text-sm"
                    >
                      <AlignedTurkishSentence
                        text={activeSlide.tr}
                        scopeKey={activeSlide.id}
                        englishSentence={activeSlide.en}
                        targetWord={item.w}
                        contextItem={item}
                        accent={accent}
                        rate={rate}
                        readingMode={readingMode}
                      />
                    </p>
                  ) : null}

                  {activeSlide.note ? (
                    <p className="pt-0.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300/90">
                      {activeSlide.note}
                    </p>
                  ) : null}

                  {activeSlide.isPrimary && !wordLookup?.hasUsedLookup ? (
                    <p
                      data-testid="word-tap-hint"
                      className="pt-1 text-[11px] text-muted-foreground/70"
                    >
                      İngilizce veya Türkçe kelimelere dokun
                    </p>
                  ) : null}
                </div>
              )}
            </div>

            {/* Sesli okuma ilerleme çizgisi (sabit 2px yer ayırır, kayma yaratmaz) */}
            <div
              aria-hidden="true"
              data-testid="sentence-reading-progress"
              data-active={speechProgress.isReading ? "true" : "false"}
              className={cn(
                "mt-1 h-[2px] w-full shrink-0 overflow-hidden rounded-full bg-foreground/[0.08] transition-opacity duration-200",
                speechProgress.isReading ? "opacity-100" : "opacity-0"
              )}
            >
              <div
                style={{
                  transform: `scaleX(${Math.max(0.03, Math.min(1, speechProgress.progress))})`,
                }}
                className={cn(
                  "h-full w-full origin-left rounded-full transition-transform duration-100 ease-out",
                  speechProgress.speedMode === "slow"
                    ? "bg-sky-500 dark:bg-sky-400"
                    : "bg-amber-500 dark:bg-amber-400"
                )}
              />
            </div>
          </m.div>
        </AnimatePresence>
      </div>

      {/* Alt nokta şeridi ve kompakt sayaç (ok butonu yok, tam ortalanmış noktalar) */}
      {total > 1 ? (
        <div
          data-testid="sentence-carousel-footer"
          className="mt-1 flex shrink-0 items-center justify-between gap-2 px-1"
        >
          <span aria-hidden="true" className="w-8 shrink-0" />
          <div
            role="tablist"
            aria-label="Örnek cümleler"
            data-testid="sentence-carousel-dots"
            className="flex flex-1 items-center justify-center"
          >
            {slides.map((slide, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Cümle ${idx + 1} / ${total}: ${slide.kindLabel}`}
                  data-testid={`sentence-dot-${idx}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    goTo(idx);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowRight" && idx < total - 1) {
                      event.preventDefault();
                      event.stopPropagation();
                      goTo(idx + 1);
                    } else if (event.key === "ArrowLeft" && idx > 0) {
                      event.preventDefault();
                      event.stopPropagation();
                      goTo(idx - 1);
                    }
                  }}
                  className={cn(
                    "group relative inline-flex min-h-[44px] items-center justify-center rounded-full touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    total > 7 ? "w-5" : "w-7"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "block h-[6px] w-[6px] rounded-full bg-foreground/22 transition-opacity duration-150 group-hover:bg-foreground/45",
                      isCurrent && "opacity-0"
                    )}
                  />
                  {isCurrent ? (
                    <m.span
                      layoutId={`carousel-dot-active-${item.id}`}
                      transition={SPRING_TAB}
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute h-[6px] rounded-full bg-amber-500 shadow-[0_0_8px_var(--dial-glow)] dark:bg-amber-400",
                        total > 7 ? "w-3.5" : "w-5"
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <span
            data-testid="sentence-carousel-counter"
            className="w-8 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted-foreground/75"
          >
            {activeIndex + 1}/{total}
          </span>
        </div>
      ) : null}
    </div>
  );
});
