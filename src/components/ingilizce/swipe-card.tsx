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
import type { LexiconItem, MasteryStatus } from "@/lib/ingilizce/types";
import { CardFace } from "./card-face";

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
}

export const SwipeCard = forwardRef<SwipeCardHandle, SwipeCardProps>(
  function SwipeCard(
    { item, nextItem, revealed, onToggleReveal, onSwipeCommit, accent, rate },
    ref
  ) {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const draggedRef = useRef(false);
    const committingRef = useRef(false);

    const x = useMotionValue(0);
    const rotate = useTransform(x, [-260, 0, 260], [-12, 0, 12]);
    const knownTintOpacity = useTransform(x, [12, 130], [0, 1]);
    const unknownTintOpacity = useTransform(x, [-130, -12], [1, 0]);
    const nextCardScale = useTransform(x, [-180, 0, 180], [1, 0.96, 1]);
    const nextCardOpacity = useTransform(x, [-180, 0, 180], [1, 0.65, 1]);

    const commitDirection = useCallback(
      (direction: 1 | -1) => {
        if (committingRef.current) return;
        committingRef.current = true;

        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          try {
            navigator.vibrate(8);
          } catch {
            // Desteklenmeyen ortamlarda sessiz geçilir.
          }
        }

        const status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum"> =
          direction === 1 ? "biliyorum" : "bilmiyorum";

        const targetX = direction * 520;
        const controls = animate(x, targetX, {
          duration: 0.16,
          ease: "easeOut",
          onComplete: () => {
            onSwipeCommit(status);
          },
        });

        // Animasyon ortamı (ör. reduced motion) onComplete'i geciktirirse yedek koruma.
        void controls.finished.catch(() => {
          onSwipeCommit(status);
        });
      },
      [onSwipeCommit, x]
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
      draggedRef.current = true;
    };

    const handleDragEnd = (
      _event: MouseEvent | TouchEvent | PointerEvent,
      info: PanInfo
    ) => {
      const cardWidth = cardRef.current?.offsetWidth ?? 320;
      const distanceThreshold = Math.max(100, cardWidth * 0.35);
      const absOffset = Math.abs(info.offset.x);
      const absVelocity = Math.abs(info.velocity.x);

      const passedDistance = absOffset > distanceThreshold;
      const passedVelocity = absVelocity > 500 && absOffset >= 28;

      if (passedDistance || passedVelocity) {
        commitDirection(info.offset.x >= 0 ? 1 : -1);
      } else {
        animate(x, 0, {
          type: "spring",
          stiffness: 420,
          damping: 32,
        });
      }

      window.setTimeout(() => {
        draggedRef.current = false;
      }, 60);
    };

    const handleClick = () => {
      if (draggedRef.current || committingRef.current) return;
      onToggleReveal();
    };

    return (
      <div className="relative h-full w-full select-none">
        {/* Sıradaki kart: aktif kart sürüklendikçe arkadan yumuşakça büyür */}
        {nextItem ? (
          <motion.div
            aria-hidden="true"
            style={{ scale: nextCardScale, opacity: nextCardOpacity }}
            className="pointer-events-none absolute inset-0 rounded-2xl border border-border bg-card shadow-xs"
          >
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <p className="max-w-full truncate text-2xl font-semibold tracking-tight text-foreground/75 sm:text-3xl">
                {nextItem.w}
              </p>
              {nextItem.p ? (
                <p className="mt-2 text-sm text-muted-foreground/70">
                  {nextItem.p}
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}

        {/* Aktif kart: yalnız yatay eksende sürüklenir */}
        <motion.div
          ref={cardRef}
          data-testid="study-card-active"
          data-item-id={item.id}
          drag="x"
          dragElastic={0.18}
          dragMomentum={false}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onClick={handleClick}
          style={{ x, rotate }}
          role="button"
          tabIndex={0}
          aria-label={
            revealed
              ? `${item.w}: ${item.tr}`
              : `${item.w}. Anlamı görmek için dokun`
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onToggleReveal();
            }
          }}
          className="relative flex h-full w-full cursor-grab flex-col rounded-2xl border border-border bg-card shadow-sm touch-pan-y active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {/* Sağa kaydırırken yeşil kenar vurgusu (yazı/damga yok) */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: knownTintOpacity }}
            className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-emerald-600/80 bg-emerald-500/[0.04] dark:border-emerald-400/80 dark:bg-emerald-400/[0.06]"
          />
          {/* Sola kaydırırken kırmızımsı kenar vurgusu (yazı/damga yok) */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: unknownTintOpacity }}
            className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-rose-600/80 bg-rose-500/[0.04] dark:border-rose-400/80 dark:bg-rose-400/[0.06]"
          />

          <div className="relative z-10 flex h-full w-full flex-col">
            <CardFace
              key={item.id}
              item={item}
              revealed={revealed}
              accent={accent}
              rate={rate}
            />
          </div>
        </motion.div>
      </div>
    );
  }
);
