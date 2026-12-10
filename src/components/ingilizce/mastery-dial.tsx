"use client";

import { memo, useEffect, useRef, useState } from "react";
import {
  animate,
  m,
  useMotionValue,
  useReducedMotion,
} from "framer-motion";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_DIAL_DRAW,
} from "@/lib/ingilizce/motion-presets";

interface MasteryDialProps {
  knownCount: number;
  unknownCount: number;
  totalCount: number;
  onOpenWeak?: () => void;
}

const DIAL_SIZE = 188;
const STROKE_WIDTH = 10;
const RADIUS = (DIAL_SIZE - STROKE_WIDTH * 2) / 2;
const CENTER = DIAL_SIZE / 2;
const TICK_COUNT = 36;
const DIAL_TICKS = Array.from({ length: TICK_COUNT }, (_, i) => {
  const angle = (i / TICK_COUNT) * Math.PI * 2;
  const isQuarter = i % 9 === 0;
  const r1 = RADIUS + 9;
  const r2 = RADIUS + (isQuarter ? 14 : 12);
  return {
    i,
    isQuarter,
    x1: Number((CENTER + Math.cos(angle) * r1).toFixed(2)),
    y1: Number((CENTER + Math.sin(angle) * r1).toFixed(2)),
    x2: Number((CENTER + Math.cos(angle) * r2).toFixed(2)),
    y2: Number((CENTER + Math.sin(angle) * r2).toFixed(2)),
  };
});

/**
 * Runmo-inspired illuminated circular progress dial:
 * - Precomputed perimeter tick marks + frosted circular track
 * - Glowing warm-amber SVG arc drawing smoothly via pathLength
 * - Zero-re-render imperative tabular count-up metric
 * - Translucent 3-column summary capsule underneath
 */
export const MasteryDial = memo(function MasteryDial({
  knownCount,
  unknownCount,
  totalCount,
  onOpenWeak,
}: MasteryDialProps) {
  const prefersReduced = useReducedMotion();
  const remainingCount = Math.max(0, totalCount - knownCount);
  const rawRatio = totalCount > 0 ? Math.min(1, knownCount / totalCount) : 0;
  // Küçük ilerlemeler bile dial üzerinde parlak bir başlangıç kıvılcımı gösterir.
  const visualRatio =
    knownCount > 0 ? Math.max(0.035, rawRatio) : 0;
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
      duration: 0.95,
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
      initial={prefersReduced ? false : { opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
      aria-label="Genel öğrenme ilerlemesi"
      className="glass-card relative overflow-hidden rounded-[28px] px-5 pt-5 pb-4"
    >
      {/* Seamless warm radial bloom behind the illuminated ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 34%, var(--ambient-glow-primary) 0%, transparent 58%)",
        }}
      />

      {/* Circular Dial */}
      <div className="relative mx-auto flex flex-col items-center justify-center">
        <div className="relative flex h-[188px] w-[188px] items-center justify-center">
          <svg
            width={DIAL_SIZE}
            height={DIAL_SIZE}
            viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
            className="-rotate-90 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="runmo-dial-gradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#eab308" />
              </linearGradient>
              <filter
                id="runmo-dial-glow"
                x="-25%"
                y="-25%"
                width="150%"
                height="150%"
              >
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="4.5"
                  floodColor="#f5b800"
                  floodOpacity="0.42"
                />
              </filter>
            </defs>

            {/* Outer subtle perimeter tick marks (module-level precomputed) */}
            {DIAL_TICKS.map((tick) => (
              <line
                key={tick.i}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                stroke="currentColor"
                strokeWidth={tick.isQuarter ? 1.5 : 1}
                strokeLinecap="round"
                className={
                  tick.isQuarter
                    ? "text-foreground/25"
                    : "text-foreground/12"
                }
              />
            ))}

            {/* Base circular track */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={STROKE_WIDTH}
              className="text-foreground/[0.07]"
            />

            {/* Illuminated animated amber progress arc (or luminous 12-o'clock starter spark) */}
            {visualRatio > 0 ? (
              <m.circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke="url(#runmo-dial-gradient)"
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
                filter="url(#runmo-dial-glow)"
                initial={{ pathLength: prefersReduced ? visualRatio : 0 }}
                animate={{ pathLength: visualRatio }}
                transition={SPRING_DIAL_DRAW}
              />
            ) : (
              <m.circle
                cx={CENTER + RADIUS}
                cy={CENTER}
                r={4.2}
                fill="url(#runmo-dial-gradient)"
                filter="url(#runmo-dial-glow)"
                initial={prefersReduced ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.48, delay: 0.14, ease: EASE_OUT_EXPO }}
              />
            )}
          </svg>

          {/* Center metric readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              Öğrenilen
            </span>
            <span
              ref={countSpanRef}
              data-testid="mastery-dial-count"
              className="mt-0.5 text-[34px] leading-none font-bold tracking-tight text-foreground tabular-nums"
            >
              {initialCountText}
            </span>
            <span className="mt-1.5 font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300 tabular-nums">
              {knownCount > 0
                ? `%${exactPercent.toLocaleString("tr-TR")} tamamlandı`
                : `${totalCount.toLocaleString("tr-TR")} kelime hazır`}
            </span>
          </div>
        </div>
      </div>

      {/* Runmo-style translucent 3-column summary capsule */}
      <div className="glass-panel relative mt-4 grid grid-cols-3 divide-x divide-border/80 rounded-[20px] py-2.5 text-center">
        <div className="px-2">
          <div className="font-mono text-[14px] font-semibold text-foreground tabular-nums">
            {knownCount.toLocaleString("tr-TR")}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            Biliyorum
          </div>
        </div>

        {unknownCount > 0 && onOpenWeak ? (
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_BUTTON}
            onClick={onOpenWeak}
            className="cursor-pointer px-2 transition-colors hover:text-rose-600 dark:hover:text-rose-300"
          >
            <div className="font-mono text-[14px] font-semibold text-rose-600 dark:text-rose-300 tabular-nums">
              {unknownCount.toLocaleString("tr-TR")}
            </div>
            <div className="mt-0.5 text-[11px] text-rose-600/80 dark:text-rose-300/80">
              Tekrar et
            </div>
          </m.button>
        ) : (
          <div className="px-2">
            <div className="font-mono text-[14px] font-semibold text-foreground/80 tabular-nums">
              {unknownCount.toLocaleString("tr-TR")}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Bilmiyorum
            </div>
          </div>
        )}

        <div className="px-2">
          <div className="font-mono text-[14px] font-semibold text-foreground/85 tabular-nums">
            {remainingCount.toLocaleString("tr-TR")}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            Kalan
          </div>
        </div>
      </div>
    </m.section>
  );
});
