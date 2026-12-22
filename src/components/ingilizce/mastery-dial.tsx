"use client";

import { memo, useEffect, useRef, useState } from "react";
import { animate, m, useMotionValue, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";

import { cn } from "@/lib/utils";

interface MasteryDialProps {
  knownCount: number;
  unknownCount: number;
  totalCount: number;
  onOpenWeak?: () => void;
  className?: string;
}

/**
 * Compact architectural progress summary strip.
 * Replaces the oversized empty circular dial so decks remain immediately visible
 * above the fold while preserving clear, scannable learning telemetry.
 */
export const MasteryDial = memo(function MasteryDial({
  knownCount,
  unknownCount,
  totalCount,
  onOpenWeak,
  className,
}: MasteryDialProps) {
  const prefersReduced = useReducedMotion();
  const remainingCount = Math.max(0, totalCount - knownCount);
  const knownRatio =
    totalCount > 0 ? Math.min(1, knownCount / totalCount) : 0;
  const weakRatio =
    totalCount > 0 ? Math.min(1 - knownRatio, unknownCount / totalCount) : 0;
  const exactPercent =
    totalCount > 0 ? Math.round((knownCount / totalCount) * 1000) / 10 : 0;

  const countValue = useMotionValue(prefersReduced ? knownCount : 0);
  const countSpanRef = useRef<HTMLSpanElement | null>(null);
  const [initialCountText] = useState(() =>
    (prefersReduced ? knownCount : 0).toLocaleString("tr-TR")
  );

  useEffect(() => {
    const node = countSpanRef.current;
    if (prefersReduced) {
      countValue.set(knownCount);
      if (node) {
        node.textContent = knownCount.toLocaleString("tr-TR");
      }
      return;
    }

    let lastRendered = Math.round(countValue.get());
    const controls = animate(countValue, knownCount, {
      duration: 0.65,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        if (rounded !== lastRendered) {
          lastRendered = rounded;
          if (countSpanRef.current) {
            countSpanRef.current.textContent = rounded.toLocaleString("tr-TR");
          }
        }
      },
      onComplete: () => {
        if (countSpanRef.current) {
          countSpanRef.current.textContent = knownCount.toLocaleString("tr-TR");
        }
      },
    });
    return () => controls.stop();
  }, [countValue, knownCount, prefersReduced]);

  return (
    <m.section
      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
      aria-label="Genel öğrenme ilerlemesi"
      className={cn("glass-card rounded-2xl p-4 sm:p-5", className)}
    >
      <div>
        {/* Top summary row */}
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span
              ref={countSpanRef}
              data-testid="mastery-dial-count"
              className="font-mono text-[20px] leading-none font-semibold tracking-tight text-foreground tabular-nums"
            >
              {initialCountText}
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              / {totalCount.toLocaleString("tr-TR")} öğrenildi
            </span>
          </div>
          <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {knownCount > 0 && exactPercent === 0
              ? "<%0,1"
              : `%${exactPercent.toLocaleString("tr-TR")}`}
          </span>
        </div>

        {/* Crisp single-bar segmented progress track */}
        <div
          className="mt-2.5 flex h-[5px] w-full overflow-hidden rounded-full bg-foreground/[0.07]"
          aria-hidden="true"
        >
          {knownRatio > 0 ? (
            <m.div
              initial={{ scaleX: prefersReduced ? 1 : 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
              style={{ width: `${Math.max(2, knownRatio * 100)}%` }}
              className="h-full origin-left bg-teal-600 dark:bg-teal-400"
            />
          ) : null}
          {weakRatio > 0 ? (
            <m.div
              initial={{ scaleX: prefersReduced ? 1 : 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, delay: 0.05, ease: EASE_OUT_EXPO }}
              style={{ width: `${Math.max(1.5, weakRatio * 100)}%` }}
              className="h-full origin-left bg-rose-600/85 dark:bg-rose-400/85"
            />
          ) : null}
        </div>
      </div>

      {/* Clean unboxed 3-column typographic stats (zero nested cards) */}
      <div className="mt-3.5 grid grid-cols-3 divide-x divide-border/80">
        <div className="pr-2">
          <div className="font-mono text-[13.5px] font-semibold text-foreground tabular-nums">
            {knownCount.toLocaleString("tr-TR")}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            Biliyorum
          </div>
        </div>

        {unknownCount > 0 && onOpenWeak ? (
          <div className="flex items-center justify-center px-1.5">
            <m.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={SPRING_BUTTON}
              onClick={onOpenWeak}
              data-testid="mastery-weak-btn"
              className="group -my-1 flex w-full flex-col items-center justify-center rounded-lg px-2 py-1 text-center transition-colors hover:bg-rose-500/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <div className="inline-flex items-center gap-0.5 font-mono text-[13.5px] font-semibold text-rose-700 tabular-nums dark:text-rose-400">
                <span>{unknownCount.toLocaleString("tr-TR")}</span>
                <ArrowUpRight
                  className="h-3 w-3 opacity-70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-rose-700/85 dark:text-rose-400/85">
                Tekrar et
              </div>
            </m.button>
          </div>
        ) : (
          <div className="px-2 text-center">
            <div className="font-mono text-[13.5px] font-semibold text-foreground/80 tabular-nums">
              {unknownCount.toLocaleString("tr-TR")}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Tekrar
            </div>
          </div>
        )}

        <div className="pl-2 text-right">
          <div className="font-mono text-[13.5px] font-semibold text-foreground/85 tabular-nums">
            {remainingCount.toLocaleString("tr-TR")}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">Kalan</div>
        </div>
      </div>
    </m.section>
  );
});
