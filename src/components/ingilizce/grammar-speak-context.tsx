"use client";

import {
  createContext,
  memo,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { m, useReducedMotion } from "motion/react";
import { Mic } from "lucide-react";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import { stopSpeech } from "@/lib/ingilizce/speech";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { GrammarSpeakPracticeModal } from "./grammar-speak-modal";

export interface GrammarSpeakTarget {
  en: string;
  tr?: string;
  highlight?: string;
  contextLabel?: string;
}

interface GrammarSpeakContextValue {
  openSpeakPractice: (target: GrammarSpeakTarget) => void;
}

const GrammarSpeakContext = createContext<GrammarSpeakContextValue | null>(
  null
);

export function GrammarSpeakProvider({
  settings,
  children,
}: {
  settings: EnglishSettings;
  children: ReactNode;
}) {
  const [target, setTarget] = useState<GrammarSpeakTarget | null>(null);

  const openSpeakPractice = useCallback(
    (next: GrammarSpeakTarget) => {
      stopSpeech();
      triggerHaptic("tap", settings.haptics);
      setTarget(next);
    },
    [settings.haptics]
  );

  const handleClose = useCallback(() => {
    stopSpeech();
    setTarget(null);
  }, []);

  const value = useMemo(
    () => ({ openSpeakPractice }),
    [openSpeakPractice]
  );

  return (
    <GrammarSpeakContext.Provider value={value}>
      {children}
      <GrammarSpeakPracticeModal
        // Portal adaptörü: hedef cümle değişince modal yeniden anahtarlanır;
        // böylece effect içinde setState ile durum sıfırlamaya gerek kalmaz.
        key={target ? `${target.en}|${target.contextLabel ?? ""}` : "closed"}
        target={target}
        settings={settings}
        onClose={handleClose}
      />
    </GrammarSpeakContext.Provider>
  );
}

export function useGrammarSpeakPractice(): GrammarSpeakContextValue | null {
  return useContext(GrammarSpeakContext);
}

export interface RepeatSentenceButtonProps {
  text: string;
  tr?: string;
  highlight?: string;
  contextLabel?: string;
  size?: "md" | "sm";
  className?: string;
  testId?: string;
  ariaLabel?: string;
}

/**
 * Herhangi bir gramer örnek cümlesinin yanında duran sakin mikrofon butonu.
 * Tıklandığında çevrimdışı telaffuz & kelime kelime analiz stüdyosunu açar.
 */
export const RepeatSentenceButton = memo(function RepeatSentenceButton({
  text,
  tr,
  highlight,
  contextLabel,
  size = "sm",
  className,
  testId = "repeat-sentence-btn",
  ariaLabel,
}: RepeatSentenceButtonProps) {
  const ctx = useGrammarSpeakPractice();
  const prefersReduced = useReducedMotion();

  if (!ctx) return null;

  return (
    <m.button
      type="button"
      whileTap={prefersReduced ? undefined : { scale: 0.91 }}
      transition={SPRING_BUTTON}
      onClick={(e) => {
        e.stopPropagation();
        ctx.openSpeakPractice({
          en: text,
          tr,
          highlight,
          contextLabel,
        });
      }}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={ariaLabel ?? `Cümleyi mikrofonla tekrar et: ${text}`}
      title="Mikrofonla tekrar et (çevrimdışı analiz)"
      data-testid={testId}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors touch-manipulation select-none",
        size === "sm"
          ? "h-11 w-11 min-h-[44px] min-w-[44px]"
          : "h-12 w-12 min-h-[48px] min-w-[48px]",
        "hover:bg-teal-600/10 hover:text-teal-700 dark:hover:bg-teal-400/12 dark:hover:text-teal-300",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      <Mic
        className={cn(size === "sm" ? "h-[16px] w-[16px]" : "h-5 w-5")}
        aria-hidden="true"
      />
    </m.button>
  );
});
