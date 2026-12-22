"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, m, type PanInfo } from "motion/react";
import { Check, RefreshCw, X } from "lucide-react";
import {
  CAROUSEL_SLIDE_TRANSITION,
  SPRING_BUTTON,
  SPRING_MICRO_POP,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import type { ClozeDrillQuestion } from "@/lib/ingilizce/phrase-drill";
import { clampSlideIndex } from "@/lib/ingilizce/sentence-slides";
import type { LexiconItem } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";
import {
  InteractiveSentence,
  useIsRangeSelecting,
  useWordLookup,
} from "./word-lookup-popover";

const DRILL_SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 44 : -44,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    pointerEvents: "auto" as const,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -44 : 44,
    opacity: 0,
    scale: 0.985,
    pointerEvents: "none" as const,
  }),
};

export interface PhraseClozeDrillProps {
  item?: LexiconItem;
  drills: readonly ClozeDrillQuestion[];
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  onManualSpeak?: () => void;
}

export const PhraseClozeDrill = memo(function PhraseClozeDrill({
  item,
  drills,
  accent,
  rate,
  onManualSpeak,
}: PhraseClozeDrillProps) {
  const [navState, setNavState] = useState<{ index: number; direction: number }>({
    index: 0,
    direction: 1,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const [wrongAttempts, setWrongAttempts] = useState<string[]>([]);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const draggedRef = useRef(false);
  const dragResetTimerRef = useRef<number | null>(null);
  const wordLookup = useWordLookup();
  const isRangeSelecting = useIsRangeSelecting();

  useEffect(() => {
    return () => {
      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
      }
    };
  }, []);

  const total = drills.length;
  const activeIndex = clampSlideIndex(navState.index, total);
  const drill = drills[activeIndex];

  const resetAttemptState = useCallback(() => {
    setSelected(null);
    setWrongAttempts([]);
    setShakeKey(null);
  }, []);

  const goToDrill = useCallback(
    (targetIndex: number, explicitDirection?: 1 | -1) => {
      if (total <= 1) return;
      const clamped = clampSlideIndex(targetIndex, total);
      setNavState((prev) => {
        if (clamped === prev.index) return prev;
        return {
          index: clamped,
          direction: explicitDirection ?? (clamped > prev.index ? 1 : -1),
        };
      });
      resetAttemptState();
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
    [resetAttemptState, total, wordLookup]
  );

  const handleNextDrill = useCallback(() => {
    if (total <= 1) return;
    const nextIdx = (activeIndex + 1) % total;
    goToDrill(nextIdx, 1);
  }, [activeIndex, goToDrill, total]);

  const handleDragStart = useCallback(() => {
    draggedRef.current = true;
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
        goToDrill(activeIndex + 1, 1);
      } else if (wantsPrev) {
        goToDrill(activeIndex - 1, -1);
      }

      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
      }
      dragResetTimerRef.current = window.setTimeout(() => {
        draggedRef.current = false;
        dragResetTimerRef.current = null;
      }, 60);
    },
    [activeIndex, goToDrill, total]
  );

  if (!drill) return null;

  const isSolved =
    selected !== null &&
    selected.toLowerCase() === drill.answer.toLowerCase();

  const handleSelect = (option: string) => {
    if (draggedRef.current) return;
    wordLookup?.closeLookup();
    setSelected(option);
    if (option.toLowerCase() !== drill.answer.toLowerCase()) {
      setShakeKey(`${drill.id}-${option}`);
      setWrongAttempts((prev) =>
        prev.includes(option) ? prev : [...prev, option]
      );
    }
  };

  return (
    <div
      data-testid="phrase-cloze-drill"
      data-drill-index={activeIndex}
      data-drill-count={total}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className="space-y-2.5 select-none"
    >
      {/* Üst bilgi satırı */}
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span
          data-testid="cloze-counter"
          className="min-w-0 truncate font-mono tabular-nums"
        >
          Alıştırma {activeIndex + 1} / {total} · {drill.kindLabel}
        </span>
        {total > 1 ? (
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_BUTTON}
            data-testid="cloze-next-btn"
            onClick={handleNextDrill}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Başka cümle</span>
          </m.button>
        ) : null}
      </div>

      {/* Yatay kaydırılabilir alıştırma sahnesi */}
      <div className="relative overflow-x-hidden">
        <AnimatePresence
          mode="popLayout"
          initial={false}
          custom={navState.direction}
        >
          <m.div
            key={drill.id}
            data-testid="cloze-drill-slide"
            custom={navState.direction}
            variants={DRILL_SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={CAROUSEL_SLIDE_TRANSITION}
            drag={total > 1 && !isRangeSelecting ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.26}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            style={{ willChange: "transform, opacity" }}
            className={cn(
              "space-y-2.5 touch-pan-y",
              total > 1 &&
                !isRangeSelecting &&
                "cursor-grab active:cursor-grabbing"
            )}
          >
            {/* Boşluklu cümle kartı: cümledeki diğer kelimelere de dokunulabilir */}
            <div className="glass-panel rounded-[20px] px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <p
                  data-testid="cloze-sentence"
                  className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-foreground sm:text-[15px]"
                >
                  <InteractiveSentence
                    sentence={drill.before}
                    turkishSentence={drill.tr}
                    contextItem={item}
                    accent={accent}
                    rate={rate}
                    scopeKey={`${drill.id}-before`}
                  />
                  {isSolved ? (
                    <m.strong
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={SPRING_MICRO_POP}
                      className="inline-block rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300"
                    >
                      {drill.answer}
                    </m.strong>
                  ) : (
                    <span
                      aria-label="boşluk"
                      className="mx-0.5 inline-block min-w-[4.5rem] border-b-2 border-amber-500/80 px-1 text-center font-mono text-sm text-amber-700 dark:text-amber-400"
                    >
                      _____
                    </span>
                  )}
                  <InteractiveSentence
                    sentence={drill.after}
                    turkishSentence={drill.tr}
                    contextItem={item}
                    accent={accent}
                    rate={rate}
                    scopeKey={`${drill.id}-after`}
                  />
                </p>

                {isSolved ? (
                  <SpeakButton
                    text={drill.fullSentence}
                    accent={accent}
                    rate={rate}
                    size="sm"
                    testId="cloze-speak-btn"
                    ariaLabel="Tamamlanan cümleyi dinle"
                    title="Tamamlanan cümleyi dinle"
                    onBeforeSpeak={onManualSpeak}
                    className="shrink-0"
                  />
                ) : null}
              </div>

              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground sm:text-[13px]">
                {drill.tr}
              </p>
            </div>

            {/* 4 dokunmatik seçenek (mobilde de 2x2 ızgara ile kaydırmadan tüm seçenekler + noktalar görünür) */}
            <div
              role="group"
              aria-label="Boşluk seçenekleri"
              className="grid grid-cols-2 gap-1.5 sm:gap-2"
            >
              {drill.options.map((option, idx) => {
                const isCorrectOption =
                  option.toLowerCase() === drill.answer.toLowerCase();
                const isPickedCorrect = isSolved && isCorrectOption;
                const isPickedWrong = wrongAttempts.includes(option);
                const shouldShake = shakeKey === `${drill.id}-${option}`;

                return (
                  <m.button
                    key={`${drill.id}-opt-${idx}`}
                    type="button"
                    data-testid={`cloze-option-${idx}`}
                    data-correct={isCorrectOption ? "true" : "false"}
                    disabled={isSolved || isPickedWrong}
                    whileTap={
                      !isSolved && !isPickedWrong ? { scale: 0.98 } : undefined
                    }
                    animate={
                      shouldShake
                        ? { x: [0, -5, 5, -3, 3, 0] }
                        : isPickedCorrect
                          ? { scale: [1, 1.025, 1] }
                          : { x: 0, scale: 1 }
                    }
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    onClick={() => handleSelect(option)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-between gap-1.5 rounded-2xl border px-3 py-2 text-left text-[13px] font-medium leading-snug transition-colors touch-manipulation select-none sm:px-3.5 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      isPickedCorrect
                        ? "border-emerald-500/60 bg-emerald-500/14 text-emerald-800 dark:text-emerald-300"
                        : isPickedWrong
                          ? "border-rose-500/45 bg-rose-500/10 text-rose-700 line-through opacity-75 dark:text-rose-300"
                          : "glass-control text-foreground disabled:opacity-50"
                    )}
                  >
                    <span className="min-w-0 flex-1 break-words">{option}</span>
                    {isPickedCorrect ? (
                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : isPickedWrong ? (
                      <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : null}
                  </m.button>
                );
              })}
            </div>

            {/* Açık metinli geri bildirim */}
            <AnimatePresence mode="popLayout" initial={false}>
              {isSolved ? (
                <m.div
                  key="solved-feedback"
                  data-testid="cloze-feedback"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center justify-between gap-2 pt-0.5 text-xs"
                >
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    Doğru! Kalıp cümleye tam oturdu.
                  </span>
                  {total > 1 ? (
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={handleNextDrill}
                      className="min-h-[36px] shrink-0 rounded-lg border border-border bg-card px-3 font-medium whitespace-nowrap text-foreground transition-colors hover:bg-muted/70"
                    >
                      Sıradaki cümle
                    </m.button>
                  ) : null}
                </m.div>
              ) : wrongAttempts.length > 0 ? (
                <m.p
                  key="wrong-feedback"
                  data-testid="cloze-feedback"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="text-xs font-medium text-rose-700 dark:text-rose-400"
                >
                  Olmadı — anlam ipucuna bakıp başka bir seçenek dene.
                </m.p>
              ) : null}
            </AnimatePresence>
          </m.div>
        </AnimatePresence>
      </div>

      {/* Alt nokta şeridi: alıştırmalar arasında kaydırma ve doğrudan geçiş */}
      {total > 1 ? (
        <div
          role="tablist"
          aria-label="Alıştırma cümleleri"
          data-testid="cloze-dots"
          className="flex items-center justify-center pt-0.5"
        >
          {drills.map((d, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Alıştırma ${idx + 1} / ${total}`}
                data-testid={`cloze-dot-${idx}`}
                onClick={(event) => {
                  event.stopPropagation();
                  goToDrill(idx);
                }}
                className="group relative inline-flex min-h-[36px] w-7 items-center justify-center rounded-full touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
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
                    layoutId={`cloze-dot-active-${item?.id ?? "drill"}`}
                    transition={SPRING_TAB}
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[6px] w-5 rounded-full bg-amber-600 dark:bg-amber-400"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
});

