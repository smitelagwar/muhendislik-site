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
  partOfSpeech?: string;
  dialogue?: readonly TtsDialogueTurn[];
  trackingId?: string;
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
  partOfSpeech,
  dialogue,
  trackingId,
  size = "md",
  className,
  ariaLabel,
  title,
  testId = "speak-btn",
  onBeforeSpeak,
}: SpeakButtonProps) {
  const [visualState, setVisualState] = useState<SpeakVisualState>("idle");
  const [lastMode, setLastMode] = useState<SpeakSpeedMode | null>(null);
  const [trackedText, setTrackedText] = useState(text);
  const lastModeRef = useRef<SpeakSpeedMode | null>(null);
  const mountedRef = useRef(true);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Yeni kelimeye veya cümleye geçilince ilk tıklama her zaman normal hızdan başlasın (unmount etmeden).
  if (trackedText !== text) {
    setTrackedText(text);
    setLastMode(null);
    setVisualState("idle");
  }

  useEffect(() => {
    lastModeRef.current = null;
  }, [text]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (fallbackTimerRef.current !== null) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const clearSpeaking = () => {
    if (fallbackTimerRef.current !== null) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (mountedRef.current) {
      setVisualState("idle");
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
    const nextMode = getNextAlternatingSpeakMode(lastModeRef.current);
    const effectiveRate = getRateForSpeakMode(nextMode);
    lastModeRef.current = nextMode;
    setLastMode(nextMode);

    const started = speakText(text, {
      accent,
      rate: effectiveRate,
      partOfSpeech,
      dialogue,
      trackingId,
      onLoading: () => {
        if (mountedRef.current) {
          setVisualState("loading");
        }
      },
      onStart: () => {
        if (mountedRef.current) {
          setVisualState("speaking");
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
      setVisualState((prev) => (prev === "idle" ? "speaking" : prev));
      fallbackTimerRef.current = setTimeout(() => {
        clearSpeaking();
      }, 28000);
    } else {
      setVisualState("idle");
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
