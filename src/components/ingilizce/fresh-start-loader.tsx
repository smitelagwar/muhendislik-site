"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import {
  computeFreshLoaderDurations,
  EASE_OUT_EXPO,
  EASE_RUNMO,
  SPRING_MICRO_POP,
} from "@/lib/ingilizce/motion-presets";

interface FreshStartLoaderProps {
  ready: boolean;
  totalWords?: number;
  onComplete?: () => void;
}

type LoaderPhase = "loading" | "ready" | "done";

function isAutostartRequested(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("autostart") === "1";
  } catch {
    return false;
  }
}

/**
 * Runmo-inspired Fresh Start Loader interaction:
 * - Adaptive warm/cold timing: cached boots finish in ~225ms with zero artificial lag
 * - Smooth filling capsule + crisp spring checkmark "Hazır." morph
 */
export function FreshStartLoader({
  ready,
  totalWords,
  onComplete,
}: FreshStartLoaderProps) {
  const prefersReduced = useReducedMotion();
  const mountTimeRef = useRef<number | null>(null);
  const [phase, setPhase] = useState<LoaderPhase>(() =>
    ready && (prefersReduced || isAutostartRequested()) ? "done" : "loading"
  );
  const notifyComplete = useEffectEvent(() => onComplete?.());
  const completedRef = useRef(phase === "done");
  const sequenceStartedRef = useRef(phase === "done");

  // Portal adaptörü: montaj zaman damgası render sırasında değil, etki içinde alınır.
  useEffect(() => {
    if (mountTimeRef.current === null) {
      mountTimeRef.current =
        typeof performance !== "undefined" ? performance.now() : Date.now();
    }
  }, []);

  useEffect(() => {
    if (!ready || sequenceStartedRef.current || completedRef.current) return;
    sequenceStartedRef.current = true;
    if (prefersReduced || isAutostartRequested()) {
      const finish = window.setTimeout(() => {
        completedRef.current = true;
        setPhase("done");
        notifyComplete();
      }, 0);
      return () => window.clearTimeout(finish);
    }

    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const elapsed = Math.max(0, now - (mountTimeRef.current ?? now));
    const { readyDelayMs, exitDelayMs } = computeFreshLoaderDurations(
      elapsed,
      Boolean(prefersReduced)
    );

    const toReady = window.setTimeout(() => {
      setPhase("ready");
    }, readyDelayMs);

    const toDone = window.setTimeout(() => {
      completedRef.current = true;
      setPhase("done");
      notifyComplete();
    }, readyDelayMs + exitDelayMs);

    return () => {
      window.clearTimeout(toReady);
      window.clearTimeout(toDone);
    };
  }, [prefersReduced, ready]);

  return (
    <AnimatePresence>
      {phase !== "done" ? (
        <m.div
          key="fresh-start-loader"
          data-testid="english-loading"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.02,
          }}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-background px-6 select-none"
        >
          {/* Ambient Runmo perimeter radial halo */}
          <m.div
            aria-hidden="true"
            initial={prefersReduced ? false : { opacity: 0.72, scale: 0.98 }}
            animate={
              prefersReduced
                ? { opacity: 0.86, scale: 1 }
                : {
                    opacity: phase === "ready" ? 1 : [0.72, 0.96, 0.78],
                    scale: phase === "ready" ? 1.04 : [0.98, 1.02, 0.99],
                  }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : phase === "ready"
                  ? { duration: 0.24, ease: EASE_OUT_EXPO }
                  : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
            }
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, transparent 20%, var(--ambient-glow-primary) 76%, var(--ambient-glow-primary) 100%)",
            }}
          />

          <div className="relative z-10 flex w-full max-w-[260px] flex-col items-center text-center">
            {/* Crossfading status message */}
            <div className="relative flex h-10 w-full items-center justify-center">
              <AnimatePresence mode="popLayout" initial={false}>
                {phase === "loading" ? (
                  <m.p
                    key="loader-preparing"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.14, ease: EASE_RUNMO }}
                    className="text-[17px] font-medium tracking-tight text-foreground"
                  >
                    Sözlük hazırlanıyor
                  </m.p>
                ) : (
                  <m.div
                    key="loader-ready"
                    initial={{ opacity: 0, y: 5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={SPRING_MICRO_POP}
                    className="inline-flex items-center gap-2 text-[19px] font-semibold tracking-tight text-foreground"
                  >
                    <m.span
                      initial={prefersReduced ? false : { scale: 0.55 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_MICRO_POP}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-600/15 text-teal-700 dark:bg-teal-400/20 dark:text-teal-300"
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                    </m.span>
                    <span>Hazır.</span>
                  </m.div>
                )}
              </AnimatePresence>
            </div>

            {/* Frosted horizontal filling progress capsule */}
            <m.div
              animate={{
                opacity: phase === "ready" ? 0.55 : 1,
                scaleX: phase === "ready" ? 0.94 : 1,
              }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="glass-track relative mt-3 h-2 w-44 overflow-hidden rounded-full"
            >
              <m.div
                initial={{ scaleX: 0.16 }}
                animate={{ scaleX: ready ? 1 : 0.78 }}
                transition={{
                  duration: ready ? 0.26 : 1.1,
                  ease: EASE_OUT_EXPO,
                }}
                style={{ transformOrigin: "0% 50%" }}
                className="h-full w-full rounded-full bg-primary"
              />
            </m.div>

            {/* Subtle word count caption */}
            <m.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.06, duration: 0.22 }}
              className="mt-3 font-mono text-[11px] tracking-wide text-muted-foreground tabular-nums"
            >
              {totalWords
                ? `${totalWords.toLocaleString("tr-TR")} kelime · CEFR A1–C2`
                : "CEFR A1–C2 · Kalıplar"}
            </m.p>
          </div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
