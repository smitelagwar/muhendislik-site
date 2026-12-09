"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import {
  getNextAlternatingSpeakMode,
  getRateForSpeakMode,
  speakText,
  unlockAudioPlayback,
  type SpeakSpeedMode,
} from "@/lib/ingilizce/speech";
import type { TtsDialogueTurn } from "@/lib/ingilizce/tts-catalog";
import { cn } from "@/lib/utils";

export interface SpeakButtonProps {
  text: string;
  accent: "en-US" | "en-GB";
  rate: number;
  dialogue?: readonly TtsDialogueTurn[];
  size?: "md" | "sm";
  className?: string;
  ariaLabel?: string;
  title?: string;
  testId?: string;
  onBeforeSpeak?: () => void;
}

type SpeakVisualState = "idle" | "loading" | "speaking";

export function SpeakButton({
  text,
  accent,
  dialogue,
  size = "md",
  className,
  ariaLabel,
  title,
  testId = "speak-btn",
  onBeforeSpeak,
}: SpeakButtonProps) {
  const [speakState, setSpeakState] = useState<{
    text: string;
    visualState: SpeakVisualState;
    lastMode: SpeakSpeedMode | null;
  }>({ text, visualState: "idle", lastMode: null });
  const lastModeRef = useRef<{ text: string; mode: SpeakSpeedMode | null }>({
    text,
    mode: null,
  });
  const mountedRef = useRef(true);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Yeni kelimeye veya cümleye geçilince ilk tıklama her zaman normal hızdan başlasın.
  const visualState: SpeakVisualState =
    speakState.text === text ? speakState.visualState : "idle";
  const lastMode: SpeakSpeedMode | null =
    speakState.text === text ? speakState.lastMode : null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (fallbackTimerRef.current !== null) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const setVisualForCurrentText = (
    updater: SpeakVisualState | ((prev: SpeakVisualState) => SpeakVisualState)
  ) => {
    setSpeakState((prev) => {
      const currentVisual = prev.text === text ? prev.visualState : "idle";
      const currentMode = prev.text === text ? prev.lastMode : null;
      const nextVisual =
        typeof updater === "function" ? updater(currentVisual) : updater;
      return { text, visualState: nextVisual, lastMode: currentMode };
    });
  };

  const clearSpeaking = () => {
    if (fallbackTimerRef.current !== null) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (mountedRef.current) {
      setVisualForCurrentText("idle");
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onBeforeSpeak?.();
    unlockAudioPlayback();

    if (fallbackTimerRef.current !== null) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    // Her dokunuşta Normal (1×) ↔ Yavaş ve anlaşılır (0.68×) arasında geçiş yap.
    const previousMode =
      lastModeRef.current.text === text ? lastModeRef.current.mode : null;
    const nextMode = getNextAlternatingSpeakMode(previousMode);
    const effectiveRate = getRateForSpeakMode(nextMode);
    lastModeRef.current = { text, mode: nextMode };
    setSpeakState((prev) => ({
      text,
      visualState: prev.text === text ? prev.visualState : "idle",
      lastMode: nextMode,
    }));

    const started = speakText(text, {
      accent,
      rate: effectiveRate,
      dialogue,
      onLoading: () => {
        if (mountedRef.current) {
          setVisualForCurrentText("loading");
        }
      },
      onStart: () => {
        if (mountedRef.current) {
          setVisualForCurrentText("speaking");
        }
      },
      onEnd: () => {
        clearSpeaking();
      },
      onError: (message) => {
        clearSpeaking();
        toast.error(message);
      },
    });

    if (started) {
      setVisualForCurrentText((prev) => (prev === "idle" ? "speaking" : prev));
      fallbackTimerRef.current = setTimeout(() => {
        clearSpeaking();
      }, 28000);
    } else {
      setVisualForCurrentText("idle");
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
  };

  const isLoading = visualState === "loading";
  const isSpeaking = visualState === "speaking";
  const isSlowActive = lastMode === "slow" && (isSpeaking || isLoading);
  const nextTapHint =
    lastMode === "normal"
      ? "Tekrar dokun: yavaş ve anlaşılır telaffuz"
      : title ?? "Dinle (tekrar dokununca yavaş telaffuz)";

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      aria-label={
        ariaLabel
          ? `${ariaLabel}${lastMode === "normal" ? " (yavaş)" : ""}`
          : `${text} telaffuzunu dinle${lastMode === "normal" ? " (yavaş)" : ""}`
      }
      aria-pressed={isSpeaking}
      aria-busy={isLoading}
      title={nextTapHint}
      data-testid={testId}
      data-speak-speed={lastMode ?? "none"}
      data-speak-rate={
        lastMode ? String(getRateForSpeakMode(lastMode)) : undefined
      }
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors touch-manipulation select-none",
        size === "sm"
          ? "h-11 w-11 min-h-[44px] min-w-[44px]"
          : "h-12 w-12 min-h-[48px] min-w-[48px]",
        "hover:bg-muted/80 hover:text-foreground active:scale-95",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        isSlowActive
          ? "bg-sky-500/12 text-sky-700 dark:text-sky-300"
          : (isSpeaking || isLoading) && "text-amber-700 dark:text-amber-400",
        className
      )}
    >
      {isLoading ? (
        <Loader2
          className={cn(size === "sm" ? "h-4 w-4" : "h-5 w-5", "animate-spin")}
          aria-hidden="true"
        />
      ) : (
        <span className="flex flex-col items-center justify-center leading-none">
          <Volume2
            className={cn(
              size === "sm" ? "h-4 w-4" : "h-5 w-5",
              isSpeaking && "animate-pulse"
            )}
            aria-hidden="true"
          />
          {isSlowActive ? (
            <span
              data-testid={`${testId}-slow-label`}
              className="mt-0.5 font-mono text-[9px] font-semibold tracking-tight tabular-nums"
            >
              yavaş
            </span>
          ) : null}
        </span>
      )}
    </button>
  );
}
