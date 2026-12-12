"use client";

import {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  animate,
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { Check, X } from "lucide-react";
import { formatTurkishPrompt } from "@/lib/ingilizce/highlight";
import {
  computeCardExitTrajectory,
  computeCardUndoEntry,
  EASE_OUT_EXPO,
  SPRING_CARD_RETURN,
  SPRING_CARD_UNDO,
  SPRING_DECK_PROMOTE,
  SPRING_STACK_BREATHE,
  type CardExitMode,
} from "@/lib/ingilizce/motion-presets";
import type {
  CardDirection,
  ExampleLayoutMode,
  LexiconItem,
  MasteryStatus,
  ProgressRecord,
  SentenceReadingMode,
} from "@/lib/ingilizce/types";
import type { NetworkJumpReason } from "@/lib/ingilizce/word-network";
import { cn } from "@/lib/utils";
import { CardFace } from "./card-face";
import type { ActiveExampleTarget } from "./sentence-carousel";
import { useIsRangeSelecting, useWordLookup } from "./word-lookup-popover";

export interface SwipeCardHandle {
  triggerSwipe: (
    status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">
  ) => void;
  triggerListeningAdvance: (onAdvance: () => void) => void;
}

export interface StackEntry {
  cardKey: string;
  item: LexiconItem;
}

export interface UndoArrivalHint {
  cardKey: string;
  direction: 1 | -1;
  nonce: number;
}

export interface SwipeCardProps {
  /** Visible stack from top (`[0]`) to depth (`[1]`, `[2]`). */
  stackEntries: readonly StackEntry[];
  revealed: boolean;
  onToggleReveal: () => void;
  onSwipeCommit: (
    status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">
  ) => void;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  direction: CardDirection;
  exampleLayout?: ExampleLayoutMode;
  sentenceReadingMode?: SentenceReadingMode;
  sameDeckItems?: readonly LexiconItem[];
  progress?: Record<string, ProgressRecord>;
  undoArrival?: UndoArrivalHint | null;
  riffleNonce?: number;
  onOpenNetworkCard?: (item: LexiconItem, via: NetworkJumpReason) => void;
  onManualSpeak?: () => void;
  onActiveExampleChange?: (target: ActiveExampleTarget | undefined) => void;
}

interface ExitingCardSnapshot {
  uid: string;
  item: LexiconItem;
  revealed: boolean;
  cardDirection: CardDirection;
  exitDirection: 1 | -1;
  mode: CardExitMode;
  startX: number;
  startY: number;
  startRotate: number;
  releaseVelocityX: number;
  cardWidth: number;
}

const MAX_CONCURRENT_EXITING = 5;

function getFrontText(item: LexiconItem, direction: CardDirection): string {
  return direction === "tr-en" ? formatTurkishPrompt(item.tr, item.w) : item.w;
}

function getFrontSizeClass(frontText: string): string {
  if (frontText.length > 48) return "text-xl sm:text-2xl";
  if (frontText.length > 26) return "text-2xl sm:text-3xl";
  if (frontText.length > 16) return "text-[1.75rem] sm:text-4xl";
  return "text-3xl sm:text-[2.5rem]";
}

/**
 * Lightweight, GPU-composited snapshot of a departing card that glides out along
 * a physical parabolic arc while the next card beneath it promotes smoothly.
 */
const ExitingCardLayer = memo(function ExitingCardLayer({
  snapshot,
  reducedMotion,
  onDone,
}: {
  snapshot: ExitingCardSnapshot;
  reducedMotion: boolean;
  onDone: (uid: string) => void;
}) {
  const finishedRef = useRef(false);
  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onDone(snapshot.uid);
  }, [onDone, snapshot.uid]);

  const trajectory = useMemo(
    () =>
      computeCardExitTrajectory({
        direction: snapshot.exitDirection,
        startX: snapshot.startX,
        startRotate: snapshot.startRotate,
        releaseVelocityX: snapshot.releaseVelocityX,
        cardWidth: snapshot.cardWidth,
        mode: snapshot.mode,
        reducedMotion,
      }),
    [
      reducedMotion,
      snapshot.cardWidth,
      snapshot.exitDirection,
      snapshot.mode,
      snapshot.releaseVelocityX,
      snapshot.startRotate,
      snapshot.startX,
    ]
  );

  // Safety cleanup if an animation is cancelled by tab backgrounding or reduced motion.
  useEffect(() => {
    const timer = window.setTimeout(
      finishOnce,
      Math.round(trajectory.duration * 1000) + 180
    );
    return () => window.clearTimeout(timer);
  }, [finishOnce, trajectory.duration]);

  const isKnown = snapshot.exitDirection === 1;
  const isListening = snapshot.mode === "listening";
  const isReverse = snapshot.cardDirection === "tr-en";
  const frontText = getFrontText(snapshot.item, snapshot.cardDirection);
  const frontSizeClass = getFrontSizeClass(frontText);

  return (
    <m.div
      aria-hidden="true"
      data-testid="study-card-exiting"
      data-exit-direction={isKnown ? "known" : "unknown"}
      initial={{
        x: snapshot.startX,
        y: snapshot.startY,
        rotate: snapshot.startRotate,
        scale: 1,
        opacity: 1,
      }}
      animate={{
        x: trajectory.targetX,
        y: [snapshot.startY, snapshot.startY + trajectory.peakY, trajectory.endY],
        rotate: trajectory.targetRotate,
        scale: trajectory.targetScale,
        opacity: trajectory.opacityKeyframes,
      }}
      transition={{
        x: { duration: trajectory.duration, ease: trajectory.ease },
        y: {
          duration: trajectory.duration,
          times: [0, 0.34, 1],
          ease: trajectory.ease,
        },
        rotate: { duration: trajectory.duration, ease: trajectory.ease },
        scale: { duration: trajectory.duration, ease: trajectory.ease },
        opacity: {
          duration: trajectory.duration,
          times: trajectory.opacityTimes,
          ease: "linear",
        },
      }}
      onAnimationComplete={finishOnce}
      style={{ willChange: "transform, opacity" }}
      className="study-deck-card pointer-events-none absolute inset-0 z-30 flex flex-col overflow-hidden rounded-[28px]"
    >
      {/* Yön renk ışıması (Dinleme modu hariç) */}
      {!isListening ? (
        <m.div
          initial={{ opacity: snapshot.mode === "drag" ? 0.85 : 0.15 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.13, ease: EASE_OUT_EXPO }}
          className={cn(
            "pointer-events-none absolute inset-0 rounded-[28px] border-2",
            isKnown
              ? "border-emerald-500/85 bg-emerald-500/[0.08] shadow-[inset_0_0_32px_rgba(16,185,129,0.12)] dark:border-emerald-400/85 dark:bg-emerald-400/[0.09]"
              : "border-rose-500/85 bg-rose-500/[0.08] shadow-[inset_0_0_32px_rgba(244,63,94,0.12)] dark:border-rose-400/85 dark:bg-rose-400/[0.09]"
          )}
        />
      ) : null}

      {/* Karar damgası (Biliyorum ✓ / Bilmiyorum ✕) */}
      {!isListening ? (
        <m.div
          initial={{ opacity: snapshot.mode === "drag" ? 0.9 : 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
          className={cn(
            "pointer-events-none absolute top-4 z-20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight shadow-sm",
            isKnown
              ? "left-4 border-emerald-500/60 bg-emerald-50/95 text-emerald-700 dark:border-emerald-400/60 dark:bg-emerald-950/92 dark:text-emerald-200"
              : "right-4 border-rose-500/60 bg-rose-50/95 text-rose-700 dark:border-rose-400/60 dark:bg-rose-950/92 dark:text-rose-200"
          )}
        >
          {isKnown ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Biliyorum</span>
            </>
          ) : (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bilmiyorum</span>
            </>
          )}
        </m.div>
      ) : null}

      {/* Ayrılan kartın görsel içeriği */}
      <div className="relative z-10 flex h-full w-full flex-col px-4 pt-4 pb-3 sm:px-7 sm:pt-6 sm:pb-5">
        <div
          className={cn(
            "flex shrink-0 flex-col items-center px-10 text-center",
            snapshot.revealed ? "pt-0.5 pb-2" : "my-auto py-6"
          )}
        >
          <p
            className={cn(
              "max-w-full break-words font-semibold leading-tight tracking-tight text-foreground text-balance",
              frontSizeClass
            )}
          >
            {frontText}
          </p>
          {snapshot.item.p ? (
            <p
              className={cn(
                "text-muted-foreground",
                snapshot.revealed ? "mt-0.5 text-xs" : "mt-1.5 text-sm"
              )}
            >
              {snapshot.item.p}
            </p>
          ) : null}
          {!snapshot.revealed ? (
            <p className="mt-5 text-xs text-muted-foreground/60">
              Anlamı görmek için dokun
            </p>
          ) : null}
        </div>

        {snapshot.revealed ? (
          <div className="flex min-h-0 flex-1 flex-col border-t border-border/70 pt-2.5 text-center">
            <p className="text-[17px] font-medium leading-snug text-foreground text-balance sm:text-xl">
              {isReverse ? snapshot.item.w : snapshot.item.tr}
            </p>
            {snapshot.item.ex ? (
              <div className="glass-panel mt-3 flex flex-1 flex-col items-center justify-center rounded-[22px] px-4 py-3.5">
                <p className="line-clamp-3 text-[15px] leading-relaxed text-foreground/88">
                  &ldquo;{snapshot.item.ex}&rdquo;
                </p>
                {snapshot.item.ext ? (
                  <p className="mt-1.5 line-clamp-2 text-[13px] text-muted-foreground">
                    {snapshot.item.ext}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </m.div>
  );
});

interface StackCardSurfaceProps {
  entry: StackEntry;
  depth: 0 | 1 | 2;
  revealed: boolean;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  direction: CardDirection;
  exampleLayout: ExampleLayoutMode;
  sentenceReadingMode: SentenceReadingMode;
  sameDeckItems?: readonly LexiconItem[];
  progress?: Record<string, ProgressRecord>;
  dragProgress: MotionValue<number>;
  undoArrival?: UndoArrivalHint | null;
  riffleNonce: number;
  reducedMotion: boolean;
  onToggleReveal: () => void;
  onDragCommit: (
    directionSign: 1 | -1,
    snapshot: { startX: number; startY: number; startRotate: number; velocityX: number; cardWidth: number }
  ) => void;
  onOpenNetworkCard?: (item: LexiconItem, via: NetworkJumpReason) => void;
  onManualSpeak?: () => void;
  onActiveExampleChange?: (target: ActiveExampleTarget | undefined) => void;
  registerActiveReadout?: (
    getter: (() => { x: number; y: number; rotate: number; width: number }) | null
  ) => void;
}

const StackCardSurface = memo(function StackCardSurface({
  entry,
  depth,
  revealed,
  accent,
  rate,
  direction,
  exampleLayout,
  sentenceReadingMode,
  sameDeckItems,
  progress,
  dragProgress,
  undoArrival,
  riffleNonce,
  reducedMotion,
  onToggleReveal,
  onDragCommit,
  onOpenNetworkCard,
  onManualSpeak,
  onActiveExampleChange,
  registerActiveReadout,
}: StackCardSurfaceProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const cardWidthRef = useRef<number>(360);
  const draggedRef = useRef(false);
  const dragResetTimerRef = useRef<number | null>(null);
  const wordLookup = useWordLookup();
  const isRangeSelecting = useIsRangeSelecting();
  const isActive = depth === 0;
  const isReverse = direction === "tr-en";

  const x = useMotionValue(0);
  const dragY = useTransform(x, [-260, 0, 260], [14, 0, 14]);
  const rotate = useTransform(x, [-260, 0, 260], [-12, 0, 12]);
  const sheenX = useTransform(x, [-240, 0, 240], ["-35%", "0%", "35%"]);
  const sheenOpacity = useTransform(
    x,
    [-180, -24, 0, 24, 180],
    [0.18, 0.06, 0, 0.06, 0.18]
  );
  const knownTintOpacity = useTransform(x, [14, 125], [0, 1]);
  const unknownTintOpacity = useTransform(x, [-125, -14], [1, 0]);
  const knownStampOpacity = useTransform(x, [32, 118], [0, 1]);
  const unknownStampOpacity = useTransform(x, [-118, -32], [1, 0]);
  const knownStampScale = useTransform(x, [32, 118], [0.84, 1]);
  const unknownStampScale = useTransform(x, [-118, -32], [1, 0.84]);

  useEffect(() => {
    return () => {
      if (dragResetTimerRef.current !== null) {
        window.clearTimeout(dragResetTimerRef.current);
      }
    };
  }, []);

  // Background depth cards smoothly breathe upward with spring inertia as the active card is dragged.
  const boostScale = useTransform(
    dragProgress,
    [0, 1],
    depth === 1 ? [1, 1.036] : depth === 2 ? [1, 1.038] : [1, 1]
  );
  const boostY = useTransform(
    dragProgress,
    [0, 1],
    depth === 1 ? [0, -10] : depth === 2 ? [0, -9] : [0, 0]
  );

  // Cache card width via ResizeObserver so x.on("change") never triggers forced synchronous layout reflow.
  useEffect(() => {
    if (!isActive) return;
    const node = cardRef.current;
    if (!node) return;
    const updateWidth = () => {
      const measured = node.getBoundingClientRect().width;
      if (measured > 0) {
        cardWidthRef.current = measured;
      }
    };
    updateWidth();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) {
        cardWidthRef.current = w;
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [isActive]);

  // Sync live drag progress from active card to stack depth layers (zero DOM reads per frame).
  useEffect(() => {
    if (!isActive) return;
    x.set(0);
    const unsub = x.on("change", (latest) => {
      const threshold = Math.max(110, cardWidthRef.current * 0.42);
      dragProgress.set(Math.min(1, Math.abs(latest) / threshold));
    });
    return () => {
      unsub();
    };
  }, [dragProgress, isActive, x]);

  // Expose live transform readout so button-triggered exit can inherit any mid-drag pose.
  useEffect(() => {
    if (!isActive || !registerActiveReadout) return;
    registerActiveReadout(() => ({
      x: x.get(),
      y: dragY.get(),
      rotate: rotate.get(),
      width: cardWidthRef.current,
    }));
    return () => registerActiveReadout(null);
  }, [dragY, isActive, registerActiveReadout, rotate, x]);

  const outerSwipeEnabled = isActive && !revealed && !isRangeSelecting;

  const handleDragStart = () => {
    if (!outerSwipeEnabled) return;
    draggedRef.current = true;
    wordLookup?.closeLookup();
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (!outerSwipeEnabled) return;
    const cardWidth = cardWidthRef.current;
    const distanceThreshold = Math.max(94, cardWidth * 0.32);
    const absOffset = Math.abs(info.offset.x);
    const absVelocity = Math.abs(info.velocity.x);

    const passedDistance = absOffset > distanceThreshold;
    const passedVelocity = absVelocity > 460 && absOffset >= 24;

    if (passedDistance || passedVelocity) {
      const dir: 1 | -1 = info.offset.x >= 0 ? 1 : -1;
      onDragCommit(dir, {
        startX: x.get(),
        startY: dragY.get(),
        startRotate: rotate.get(),
        velocityX: info.velocity.x,
        cardWidth,
      });
    } else {
      animate(x, 0, {
        ...SPRING_CARD_RETURN,
        velocity: info.velocity.x,
      });
    }

    if (dragResetTimerRef.current !== null) {
      window.clearTimeout(dragResetTimerRef.current);
    }
    dragResetTimerRef.current = window.setTimeout(() => {
      draggedRef.current = false;
      dragResetTimerRef.current = null;
    }, 60);
  };

  const handleCardClick = () => {
    if (!isActive || revealed || draggedRef.current) return;
    wordLookup?.closeLookup();
    onToggleReveal();
  };

  const handleHeaderCollapse = useCallback(() => {
    wordLookup?.closeLookup();
    onToggleReveal();
  }, [onToggleReveal, wordLookup]);

  const isUndoArrival =
    isActive && undoArrival?.cardKey === entry.cardKey;

  const targetPose =
    depth === 0
      ? { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
      : depth === 1
        ? { x: 0, y: 10, rotate: 0, scale: 0.956, opacity: 0.92 }
        : { x: 0, y: 19, rotate: 0, scale: 0.912, opacity: 0.65 };

  const initialPose = isUndoArrival
    ? computeCardUndoEntry(
        undoArrival.direction,
        cardWidthRef.current,
        reducedMotion
      )
    : depth === 0
      ? reducedMotion
        ? { opacity: 0, scale: 1, y: 0, x: 0, rotate: 0 }
        : { opacity: 0, scale: 0.972, y: 8, x: 0, rotate: 0 }
      : depth === 1
        ? { opacity: 0, scale: 0.92, y: 16, x: 0, rotate: 0 }
        : { opacity: 0, scale: 0.875, y: 24, x: 0, rotate: 0 };

  const slotTransition = reducedMotion
    ? { duration: 0.14, ease: EASE_OUT_EXPO }
    : isUndoArrival
      ? SPRING_CARD_UNDO
      : SPRING_DECK_PROMOTE;

  const frontText = getFrontText(entry.item, direction);
  const ariaLabel = isReverse
    ? revealed
      ? `${frontText}: ${entry.item.w}`
      : `${frontText}. İngilizcesini görmek için dokun`
    : revealed
      ? `${entry.item.w}: ${entry.item.tr}`
      : `${entry.item.w}. Anlamı görmek için dokun`;

  return (
    <m.div
      data-stack-depth={depth}
      initial={initialPose}
      animate={targetPose}
      transition={slotTransition}
      style={{
        zIndex: depth === 0 ? 20 : depth === 1 ? 10 : 5,
        transformOrigin: "50% 100%",
        willChange: depth < 2 ? "transform, opacity" : undefined,
      }}
      className={cn(
        "absolute inset-0",
        !isActive && "pointer-events-none"
      )}
    >
      {/* Subtle riffle settle when deck order/shuffle refreshes */}
      <m.div
        key={`riffle-${riffleNonce}`}
        initial={
          riffleNonce > 0 && !reducedMotion
            ? { y: 10 + depth * 4, scale: 0.975, opacity: 0.7 }
            : false
        }
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{
          duration: 0.24,
          delay: depth * 0.035,
          ease: EASE_OUT_EXPO,
        }}
        style={
          isActive
            ? undefined
            : { scale: boostScale, y: boostY, transformOrigin: "50% 100%" }
        }
        className="h-full w-full"
      >
        {isActive ? (
          <m.div
            ref={cardRef}
            data-testid="study-card-active"
            data-item-id={entry.item.id}
            data-swipe-enabled={outerSwipeEnabled ? "true" : "false"}
            drag={outerSwipeEnabled ? "x" : false}
            dragElastic={0.2}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onClick={handleCardClick}
            style={{ x, y: dragY, rotate, willChange: "transform" }}
            role={outerSwipeEnabled ? "button" : undefined}
            tabIndex={outerSwipeEnabled ? 0 : undefined}
            aria-label={ariaLabel}
            onKeyDown={(event) => {
              if (outerSwipeEnabled && event.key === "Enter") {
                event.preventDefault();
                wordLookup?.closeLookup();
                onToggleReveal();
              }
            }}
            className={cn(
              "study-deck-card relative flex h-full w-full flex-col rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              outerSwipeEnabled
                ? "cursor-grab touch-pan-y active:cursor-grabbing"
                : "cursor-default"
            )}
          >
            {/* Geri al (Undo) ile dönüşte kısa bir renk yankısı */}
            {isUndoArrival ? (
              <m.div
                key={`undo-echo-${undoArrival.nonce}`}
                aria-hidden="true"
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
                className={cn(
                  "pointer-events-none absolute inset-0 rounded-[28px] border-2",
                  undoArrival.direction === 1
                    ? "border-emerald-500/70 bg-emerald-500/[0.06] dark:border-emerald-400/70"
                    : "border-rose-500/70 bg-rose-500/[0.06] dark:border-rose-400/70"
                )}
              />
            ) : null}

            {/* Sürükleme sırasında GPU-only ışık yansıması (sıfır React re-render) */}
            {!reducedMotion ? (
              <m.div
                aria-hidden="true"
                style={{ x: sheenX, opacity: sheenOpacity }}
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-[28px]"
              >
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      "linear-gradient(112deg, transparent 28%, rgba(255,255,255,0.42) 50%, transparent 72%)",
                  }}
                />
              </m.div>
            ) : null}

            {/* Sağa kaydırırken zümrüt kenar ışıması + Biliyorum damgası */}
            <m.div
              aria-hidden="true"
              style={{ opacity: knownTintOpacity }}
              className="pointer-events-none absolute inset-0 rounded-[28px] border-2 border-emerald-500/80 bg-emerald-500/[0.07] dark:border-emerald-400/80 dark:bg-emerald-400/[0.08]"
            />
            <m.div
              aria-hidden="true"
              style={{ opacity: knownStampOpacity, scale: knownStampScale }}
              className="pointer-events-none absolute top-4 left-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/60 bg-emerald-50/95 px-3 py-1 text-xs font-semibold tracking-tight text-emerald-700 shadow-sm dark:border-emerald-400/60 dark:bg-emerald-950/92 dark:text-emerald-200"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Biliyorum</span>
            </m.div>

            {/* Sola kaydırırken gül-kırmızı kenar ışıması + Bilmiyorum damgası */}
            <m.div
              aria-hidden="true"
              style={{ opacity: unknownTintOpacity }}
              className="pointer-events-none absolute inset-0 rounded-[28px] border-2 border-rose-500/80 bg-rose-500/[0.07] dark:border-rose-400/80 dark:bg-rose-400/[0.08]"
            />
            <m.div
              aria-hidden="true"
              style={{ opacity: unknownStampOpacity, scale: unknownStampScale }}
              className="pointer-events-none absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-rose-500/60 bg-rose-50/95 px-3 py-1 text-xs font-semibold tracking-tight text-rose-700 shadow-sm dark:border-rose-400/60 dark:bg-rose-950/92 dark:text-rose-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bilmiyorum</span>
            </m.div>

            <div className="relative z-10 flex h-full w-full flex-col overflow-hidden rounded-[28px]">
              <CardFace
                key={`${entry.item.id}:${direction}`}
                item={entry.item}
                revealed={revealed}
                accent={accent}
                rate={rate}
                direction={direction}
                exampleLayout={exampleLayout}
                sentenceReadingMode={sentenceReadingMode}
                sameDeckItems={sameDeckItems}
                progress={progress}
                onOpenNetworkCard={onOpenNetworkCard}
                onHeaderCollapse={revealed ? handleHeaderCollapse : undefined}
                onManualSpeak={onManualSpeak}
                onActiveExampleChange={onActiveExampleChange}
              />
            </div>
          </m.div>
        ) : (
          /* Arkadaki fiziksel kart katmanları (depth 1 ve depth 2) */
          <div
            aria-hidden="true"
            className="study-deck-card-back relative flex h-full w-full flex-col overflow-hidden rounded-[28px]"
          >
            {depth === 1 ? (
              <div
                className={cn(
                  "flex h-full flex-col items-center px-6 text-center",
                  revealed ? "justify-start pt-5 sm:pt-7" : "justify-center"
                )}
              >
                <p
                  className={cn(
                    "max-w-full font-semibold tracking-tight text-foreground/82 text-balance",
                    isReverse
                      ? "line-clamp-2 text-xl sm:text-2xl"
                      : "truncate text-2xl sm:text-3xl"
                  )}
                >
                  {frontText}
                </p>
                {revealed ? (
                  <p className="mt-3 line-clamp-2 max-w-full border-t border-border/50 pt-3 text-base text-muted-foreground/75">
                    {isReverse ? entry.item.w : entry.item.tr}
                  </p>
                ) : entry.item.p ? (
                  <p className="mt-1.5 text-sm text-muted-foreground/75">
                    {entry.item.p}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        )}
      </m.div>
    </m.div>
  );
});

export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(
  function SwipeCard(
    {
      stackEntries,
      revealed,
      onToggleReveal,
      onSwipeCommit,
      accent,
      rate,
      direction,
      exampleLayout = "carousel",
      sentenceReadingMode = "color-sync",
      sameDeckItems,
      progress,
      undoArrival,
      riffleNonce = 0,
      onOpenNetworkCard,
      onManualSpeak,
      onActiveExampleChange,
    },
    ref
  ) {
    const prefersReduced = Boolean(useReducedMotion());
    const wordLookup = useWordLookup();
    const dragProgress = useMotionValue(0);
    const smoothDragProgress = useSpring(dragProgress, SPRING_STACK_BREATHE);
    const depthDragProgress = prefersReduced ? dragProgress : smoothDragProgress;
    const activeReadoutRef = useRef<
      (() => { x: number; y: number; rotate: number; width: number }) | null
    >(null);
    const registerActiveReadout = useCallback(
      (
        getter:
          | (() => { x: number; y: number; rotate: number; width: number })
          | null
      ) => {
        activeReadoutRef.current = getter;
      },
      []
    );
    const exitSeqRef = useRef(0);
    const [exitingCards, setExitingCards] = useState<ExitingCardSnapshot[]>([]);

    const activeEntry = stackEntries[0];

    // Hızlı ardışık Geri Al (Undo) basıldığında hâlâ uçmakta olan aynı kartın çıkış katmanını temizle.
    useEffect(() => {
      if (!undoArrival) return;
      setExitingCards((prev) =>
        prev.filter((card) => !card.uid.startsWith(`${undoArrival.cardKey}-`))
      );
    }, [undoArrival]);

    const removeExitingCard = useCallback((uid: string) => {
      setExitingCards((prev) => prev.filter((card) => card.uid !== uid));
    }, []);

    const spawnExit = useCallback(
      (
        exitDirection: 1 | -1,
        mode: CardExitMode,
        pose?: {
          startX: number;
          startY: number;
          startRotate: number;
          velocityX: number;
          cardWidth: number;
        }
      ) => {
        if (!activeEntry) return;
        wordLookup?.closeLookup();

        if (
          mode !== "listening" &&
          typeof navigator !== "undefined" &&
          typeof navigator.vibrate === "function"
        ) {
          try {
            navigator.vibrate(8);
          } catch {
            // Desteklenmeyen ortamlarda sessiz geçilir.
          }
        }

        const live = activeReadoutRef.current?.();
        const startX = pose?.startX ?? live?.x ?? 0;
        const startY = pose?.startY ?? live?.y ?? 0;
        const startRotate = pose?.startRotate ?? live?.rotate ?? 0;
        const cardWidth = pose?.cardWidth ?? live?.width ?? 360;
        const releaseVelocityX = pose?.velocityX ?? 0;

        exitSeqRef.current += 1;
        const snapshot: ExitingCardSnapshot = {
          uid: `${activeEntry.cardKey}-${exitSeqRef.current}`,
          item: activeEntry.item,
          revealed,
          cardDirection: direction,
          exitDirection,
          mode,
          startX,
          startY,
          startRotate,
          releaseVelocityX,
          cardWidth,
        };

        setExitingCards((prev) => {
          const next = [...prev, snapshot];
          return next.length > MAX_CONCURRENT_EXITING
            ? next.slice(next.length - MAX_CONCURRENT_EXITING)
            : next;
        });

        // Smoothly relax dragProgress so promoted stack layers never dip.
        if (dragProgress.get() > 0.001) {
          animate(dragProgress, 0, { duration: 0.16, ease: EASE_OUT_EXPO });
        }
      },
      [activeEntry, direction, dragProgress, revealed, wordLookup]
    );

    const handleDragCommit = useCallback(
      (
        directionSign: 1 | -1,
        pose: {
          startX: number;
          startY: number;
          startRotate: number;
          velocityX: number;
          cardWidth: number;
        }
      ) => {
        const status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum"> =
          directionSign === 1 ? "biliyorum" : "bilmiyorum";
        spawnExit(directionSign, "drag", pose);
        onSwipeCommit(status);
      },
      [onSwipeCommit, spawnExit]
    );

    useImperativeHandle(
      ref,
      () => ({
        triggerSwipe: (status) => {
          const dir: 1 | -1 = status === "biliyorum" ? 1 : -1;
          spawnExit(dir, "button");
          onSwipeCommit(status);
        },
        triggerListeningAdvance: (onAdvance) => {
          spawnExit(-1, "listening");
          onAdvance();
        },
      }),
      [onSwipeCommit, spawnExit]
    );

    // Render from deepest card to active card for natural paint order.
    const visibleStack = stackEntries.slice(0, 3);

    return (
      <div
        data-testid="study-card-stack"
        className="relative h-full w-full select-none"
      >
        {[...visibleStack].reverse().map((entry, revIdx) => {
          const depth = (visibleStack.length - 1 - revIdx) as 0 | 1 | 2;
          return (
            <StackCardSurface
              key={entry.cardKey}
              entry={entry}
              depth={depth}
              revealed={revealed}
              accent={accent}
              rate={rate}
              direction={direction}
              exampleLayout={exampleLayout}
              sentenceReadingMode={sentenceReadingMode}
              sameDeckItems={sameDeckItems}
              progress={depth === 0 ? progress : undefined}
              dragProgress={depth === 0 ? dragProgress : depthDragProgress}
              undoArrival={undoArrival}
              riffleNonce={riffleNonce}
              reducedMotion={prefersReduced}
              onToggleReveal={onToggleReveal}
              onDragCommit={handleDragCommit}
              onOpenNetworkCard={depth === 0 ? onOpenNetworkCard : undefined}
              onManualSpeak={onManualSpeak}
              onActiveExampleChange={onActiveExampleChange}
              registerActiveReadout={
                depth === 0 ? registerActiveReadout : undefined
              }
            />
          );
        })}

        {/* Ayrılan kart katmanları: hızlı seri tıklamalarda bile kesintisiz fiziksel yay çizer */}
        {exitingCards.map((snap) => (
          <ExitingCardLayer
            key={snap.uid}
            snapshot={snap}
            reducedMotion={prefersReduced}
            onDone={removeExitingCard}
          />
        ))}
      </div>
    );
  }
);
