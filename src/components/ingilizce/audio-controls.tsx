"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { speakText } from "@/lib/ingilizce/speech";
import { cn } from "@/lib/utils";

export interface SpeakButtonProps {
  text: string;
  accent: "en-US" | "en-GB";
  rate: number;
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
  stopPropagation?: boolean;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", { iconOnly: string; withLabel: string; icon: string }> = {
  sm: {
    iconOnly: "h-9 w-9",
    withLabel: "h-9 min-w-9 px-2.5 gap-1.5 text-xs",
    icon: "h-4 w-4",
  },
  md: {
    iconOnly: "h-11 min-w-11 w-11",
    withLabel: "h-11 min-w-11 px-3.5 gap-2 text-xs",
    icon: "h-[18px] w-[18px]",
  },
  lg: {
    iconOnly: "h-12 min-w-12 w-12",
    withLabel: "h-12 min-w-12 px-4 gap-2 text-sm",
    icon: "h-5 w-5",
  },
};

export function SpeakButton({
  text,
  accent,
  rate,
  size = "md",
  label,
  className,
  stopPropagation = true,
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
    if (stopPropagation) {
      event.stopPropagation();
    }

    if (fallbackTimerRef.current !== null) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    // Must call speakText synchronously inside click handler for iOS Safari gesture trust.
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
    if (stopPropagation) {
      event.stopPropagation();
    }
  };

  const sizing = SIZE_CLASSES[size];

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      aria-label={ariaLabel ?? `${text} telaffuzunu dinle`}
      aria-pressed={isSpeaking}
      title={ariaLabel ?? "Telaffuzu dinle (A)"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted/60 font-medium text-foreground transition-colors touch-manipulation select-none",
        "hover:border-amber-500/60 hover:bg-amber-500/10 hover:text-amber-800 dark:hover:text-amber-300",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        "active:scale-[0.97]",
        isSpeaking &&
          "border-amber-500/80 bg-amber-500/15 text-amber-800 ring-2 ring-amber-500/20 dark:text-amber-300",
        label ? sizing.withLabel : sizing.iconOnly,
        className
      )}
    >
      <Volume2
        className={cn(sizing.icon, isSpeaking && "animate-pulse")}
        aria-hidden="true"
      />
      {label ? <span>{label}</span> : null}
    </button>
  );
}

export interface AudioSettingsPillProps {
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  onChangeAccent: (a: "en-US" | "en-GB") => void;
  onChangeRate: (r: 0.75 | 1) => void;
  compact?: boolean;
}

export function AudioSettingsPill({
  accent,
  rate,
  onChangeAccent,
  onChangeRate,
  compact = false,
}: AudioSettingsPillProps) {
  const segPadding = compact ? "px-2 py-1" : "px-2.5 py-1.5";

  return (
    <div
      className="inline-flex items-center gap-1.5 font-mono text-xs"
      role="group"
      aria-label="Telaffuz ayarları"
    >
      <div
        className="inline-flex items-center rounded-xl border border-border/80 bg-muted/70 p-0.5"
        role="group"
        aria-label="Aksan seçimi"
      >
        <button
          type="button"
          onClick={() => onChangeAccent("en-US")}
          aria-pressed={accent === "en-US"}
          className={cn(
            "rounded-lg font-medium transition-colors touch-manipulation select-none",
            segPadding,
            accent === "en-US"
              ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          US
        </button>
        <button
          type="button"
          onClick={() => onChangeAccent("en-GB")}
          aria-pressed={accent === "en-GB"}
          className={cn(
            "rounded-lg font-medium transition-colors touch-manipulation select-none",
            segPadding,
            accent === "en-GB"
              ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          UK
        </button>
      </div>

      <div
        className="inline-flex items-center rounded-xl border border-border/80 bg-muted/70 p-0.5"
        role="group"
        aria-label="Konuşma hızı"
      >
        <button
          type="button"
          onClick={() => onChangeRate(0.75)}
          aria-pressed={rate === 0.75}
          className={cn(
            "rounded-lg font-medium transition-colors touch-manipulation select-none",
            segPadding,
            rate === 0.75
              ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          0.75×
        </button>
        <button
          type="button"
          onClick={() => onChangeRate(1)}
          aria-pressed={rate === 1}
          className={cn(
            "rounded-lg font-medium transition-colors touch-manipulation select-none",
            segPadding,
            rate === 1
              ? "bg-card text-foreground shadow-2xs ring-1 ring-border/70"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          1×
        </button>
      </div>
    </div>
  );
}
