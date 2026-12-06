"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { speakText } from "@/lib/ingilizce/speech";
import { cn } from "@/lib/utils";

export interface SpeakButtonProps {
  text: string;
  accent: "en-US" | "en-GB";
  rate: number;
  className?: string;
  ariaLabel?: string;
}

export function SpeakButton({
  text,
  accent,
  rate,
  className,
  ariaLabel,
}: SpeakButtonProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const mountedRef = useRef(true);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setIsSpeaking(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();

    if (fallbackTimerRef.current !== null) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    // iOS Safari kullanıcı jestini korumak için speakText doğrudan tıklama içinde çağrılır.
    const started = speakText(text, {
      accent,
      rate,
      onStart: () => {
        if (mountedRef.current) {
          setIsSpeaking(true);
        }
      },
      onEnd: () => {
        clearSpeaking();
      },
    });

    if (started) {
      setIsSpeaking(true);
      fallbackTimerRef.current = setTimeout(() => {
        clearSpeaking();
      }, 12000);
    } else {
      setIsSpeaking(false);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      aria-label={ariaLabel ?? `${text} telaffuzunu dinle`}
      aria-pressed={isSpeaking}
      title="Telaffuzu dinle (A)"
      data-testid="speak-btn"
      className={cn(
        "inline-flex h-12 w-12 min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors touch-manipulation select-none",
        "hover:bg-muted/80 hover:text-foreground active:scale-95",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        isSpeaking && "text-amber-700 dark:text-amber-400",
        className
      )}
    >
      <Volume2
        className={cn("h-5 w-5", isSpeaking && "animate-pulse")}
        aria-hidden="true"
      />
    </button>
  );
}
