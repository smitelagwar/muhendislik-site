"use client";

import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { formatTurkishPrompt } from "@/lib/ingilizce/highlight";
import {
  EASE_OUT_EXPO,
  SPRING_CARD_RETURN,
} from "@/lib/ingilizce/motion-presets";
import type {
  CardDirection,
  ExampleLayoutMode,
  LexiconItem,
  MasteryStatus,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { CardFace } from "./card-face";
import { useWordLookup } from "./word-lookup-popover";

export interface SwipeCardHandle {
  triggerSwipe: (status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => void;
}

export interface SwipeCardProps {
  item: LexiconItem;
  nextItem?: LexiconItem;
  revealed: boolean;
  onToggleReveal: () => void;
  onSwipeCommit: (status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">) => void;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  direction: CardDirection;
  exampleLayout?: ExampleLayoutMode;
  sameDeckItems?: readonly LexiconItem[];
  onManualSpeak?: () => void;
  onActiveExampleChange?: (text: string | undefined) => void;
}

export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(
  function SwipeCard(
    {
      item,
      nextItem,
      revealed,
      onToggleReveal,
      onSwipeCommit,
      accent,
      rate,
      direction,
      exampleLayout = "carousel",
      sameDeckItems,
      onManualSpeak,
      onActiveExampleChange,
    },
    ref
  ) {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const draggedRef = useRef(false);
    const committingRef = useRef(false);
    const wordLookup = useWordLookup();

    const x = useMotionValue(0);
    const rotate = useTransform(x, [-260, 0, 260], [-11, 0, 11]);
    const knownTintOpacity = useTransform(x, [12, 130], [0, 1]);
    const unknownTintOpacity = useTransform(x, [-130, -12], [1, 0]);
    const nextCardScale = useTransform(x, [-190, 0, 190], [1, 0.945, 1]);
    const nextCardY = useTransform(x, [-190, 0, 190], [0, 10, 0]);
    const nextCardOpacity = useTransform(x, [-190, 0, 190], [1, 0.56, 1]);

    const commitDirection = useCallback(
      (directionSign: 1 | -1, releaseVelocity = 0) => {
        if (committingRef.current) return;
        committingRef.current = true;
        wordLookup?.closeLookup();

        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          try {
            navigator.vibrate(8);
          } catch {
            // Desteklenmeyen ortamlarda sessiz geçilir.
          }
        }

        const status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum"> =
          directionSign === 1 ? "biliyorum" : "bilmiyorum";

        const targetX = directionSign * 560;
        const speedBoost = Math.min(0.06, Math.abs(releaseVelocity) / 24000);
        const controls = animate(x, targetX, {
          duration: Math.max(0.14, 0.2 - speedBoost),
          ease: EASE_OUT_EXPO,
          onComplete: () => {
            onSwipeCommit(status);
          },
        });

        // Animasyon ortamı (ör. reduced motion) onComplete'i geciktirirse yedek koruma.
        void controls.finished.catch(() => {
          onSwipeCommit(status);
        });
      },
      [onSwipeCommit, wordLookup, x]
    );

    useImperativeHandle(
      ref,
      () => ({
        triggerSwipe: (status) => {
          commitDirection(status === "biliyorum" ? 1 : -1);
        },
      }),
      [commitDirection]
    );

    const handleDragStart = () => {
      if (revealed) return;
      draggedRef.current = true;
      wordLookup?.closeLookup();
    };

    const handleDragEnd = (
      _event: MouseEvent | TouchEvent | PointerEvent,
      info: PanInfo
    ) => {
      if (revealed) return;
      const cardWidth = cardRef.current?.offsetWidth ?? 320;
      const distanceThreshold = Math.max(96, cardWidth * 0.34);
      const absOffset = Math.abs(info.offset.x);
      const absVelocity = Math.abs(info.velocity.x);

      const passedDistance = absOffset > distanceThreshold;
      const passedVelocity = absVelocity > 480 && absOffset >= 24;

      if (passedDistance || passedVelocity) {
        commitDirection(info.offset.x >= 0 ? 1 : -1, info.velocity.x);
      } else {
        animate(x, 0, {
          ...SPRING_CARD_RETURN,
          velocity: info.velocity.x,
        });
      }

      window.setTimeout(() => {
        draggedRef.current = false;
      }, 60);
    };

    const handleCardClick = () => {
      // Anlam açıkken kart gövdesine dokunmak ön yüze dönmez; yalnızca üst başlık döndürür.
      if (revealed || draggedRef.current || committingRef.current) return;
      wordLookup?.closeLookup();
      onToggleReveal();
    };

    const handleHeaderCollapse = useCallback(() => {
      if (committingRef.current) return;
      wordLookup?.closeLookup();
      onToggleReveal();
    }, [onToggleReveal, wordLookup]);

    const isReverse = direction === "tr-en";
    const activePrompt = isReverse
      ? formatTurkishPrompt(item.tr, item.w)
      : item.w;
    const nextPrompt = nextItem
      ? isReverse
        ? formatTurkishPrompt(nextItem.tr, nextItem.w)
        : nextItem.w
      : "";

    const ariaLabel = isReverse
      ? revealed
        ? `${activePrompt}: ${item.w}`
        : `${activePrompt}. İngilizcesini görmek için dokun`
      : revealed
        ? `${item.w}: ${item.tr}`
        : `${item.w}. Anlamı görmek için dokun`;

    const outerSwipeEnabled = !revealed;

    return (
      <div className="relative h-full w-full select-none">
        {/* Sıradaki kart: aktif kart sürüklendikçe arkadan derinlik ve şeffaflıkla yükselir */}
        {nextItem ? (
          <motion.div
            aria-hidden="true"
            style={{ scale: nextCardScale, y: nextCardY, opacity: nextCardOpacity }}
            className="glass-card pointer-events-none absolute inset-0 rounded-[28px]"
          >
            <div
              className={cn(
                "flex h-full flex-col items-center px-6 text-center",
                revealed ? "justify-start pt-5 sm:pt-7" : "justify-center"
              )}
            >
              <p
                className={
                  isReverse
                    ? "line-clamp-2 max-w-full text-xl font-semibold tracking-tight text-foreground/70 sm:text-2xl"
                    : "max-w-full truncate text-2xl font-semibold tracking-tight text-foreground/70 sm:text-3xl"
                }
              >
                {nextPrompt}
              </p>
              {revealed ? (
                <p className="mt-3 line-clamp-2 max-w-full border-t border-border/50 pt-3 text-base text-muted-foreground/65">
                  {isReverse ? nextItem.w : nextItem.tr}
                </p>
              ) : nextItem.p ? (
                <p className="mt-2 text-sm text-muted-foreground/65">
                  {nextItem.p}
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}

        {/* Aktif kart: şeffaf cam yüzey, yumuşak köşeler ve hız aktarımlı kaydırma */}
        <motion.div
          ref={cardRef}
          data-testid="study-card-active"
          data-item-id={item.id}
          data-swipe-enabled={outerSwipeEnabled ? "true" : "false"}
          initial={{ opacity: 0, scale: 0.965, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          drag={outerSwipeEnabled ? "x" : false}
          dragElastic={0.18}
          dragMomentum={false}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onClick={handleCardClick}
          style={{ x, rotate, willChange: "transform" }}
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
            "glass-card relative flex h-full w-full flex-col rounded-[28px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            outerSwipeEnabled
              ? "cursor-grab touch-pan-y active:cursor-grabbing"
              : "cursor-default"
          )}
        >
          {/* Sağa kaydırırken yumuşak zümrüt kenar ışıması */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: knownTintOpacity }}
            className="pointer-events-none absolute inset-0 rounded-[28px] border-2 border-emerald-500/80 bg-emerald-500/[0.06] dark:border-emerald-400/80 dark:bg-emerald-400/[0.07]"
          />
          {/* Sola kaydırırken yumuşak gül-kırmızı kenar ışıması */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: unknownTintOpacity }}
            className="pointer-events-none absolute inset-0 rounded-[28px] border-2 border-rose-500/80 bg-rose-500/[0.06] dark:border-rose-400/80 dark:bg-rose-400/[0.07]"
          />

          <div className="relative z-10 flex h-full w-full flex-col overflow-hidden rounded-[28px]">
            <CardFace
              key={`${item.id}:${direction}`}
              item={item}
              revealed={revealed}
              accent={accent}
              rate={rate}
              direction={direction}
              exampleLayout={exampleLayout}
              sameDeckItems={sameDeckItems}
              onHeaderCollapse={revealed ? handleHeaderCollapse : undefined}
              onManualSpeak={onManualSpeak}
              onActiveExampleChange={onActiveExampleChange}
            />
          </div>
        </motion.div>
      </div>
    );
  }
);
