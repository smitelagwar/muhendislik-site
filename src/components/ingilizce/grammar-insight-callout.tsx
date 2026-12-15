"use client";

import { AlertTriangle, BookOpen, Ear, Lightbulb, Repeat2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type GrammarInsightVariant =
  | "nuance"
  | "rule"
  | "ear"
  | "transform"
  | "trap";

interface GrammarInsightCalloutProps {
  label?: string;
  text: string;
  variant?: GrammarInsightVariant;
  className?: string;
  testId?: string;
}

const VARIANT_CONFIG: Record<
  GrammarInsightVariant,
  {
    defaultLabel: string;
    containerClass: string;
    iconWrapClass: string;
    labelClass: string;
    Icon: typeof Lightbulb;
  }
> = {
  nuance: {
    defaultLabel: "Anlam Nüansı",
    containerClass:
      "border-amber-500/25 bg-amber-500/[0.06] dark:border-amber-400/20 dark:bg-amber-400/[0.07]",
    iconWrapClass:
      "bg-amber-500/15 text-amber-800 dark:bg-amber-400/18 dark:text-amber-300",
    labelClass: "text-amber-900 dark:text-amber-300",
    Icon: Lightbulb,
  },
  rule: {
    defaultLabel: "Temel Mantık",
    containerClass:
      "border-amber-500/25 bg-amber-500/[0.06] dark:border-amber-400/20 dark:bg-amber-400/[0.07]",
    iconWrapClass:
      "bg-amber-500/15 text-amber-800 dark:bg-amber-400/18 dark:text-amber-300",
    labelClass: "text-amber-900 dark:text-amber-300",
    Icon: BookOpen,
  },
  ear: {
    defaultLabel: "Kulak İpucu",
    containerClass:
      "border-teal-600/25 bg-teal-600/[0.06] dark:border-teal-400/20 dark:bg-teal-400/[0.08]",
    iconWrapClass:
      "bg-teal-600/15 text-teal-800 dark:bg-teal-400/18 dark:text-teal-300",
    labelClass: "text-teal-900 dark:text-teal-300",
    Icon: Ear,
  },
  transform: {
    defaultLabel: "Dönüşüm İpucu",
    containerClass:
      "border-sky-600/25 bg-sky-600/[0.06] dark:border-sky-400/20 dark:bg-sky-400/[0.08]",
    iconWrapClass:
      "bg-sky-600/15 text-sky-800 dark:bg-sky-400/18 dark:text-sky-300",
    labelClass: "text-sky-900 dark:text-sky-300",
    Icon: Repeat2,
  },
  trap: {
    defaultLabel: "Yaygın Tuzak",
    containerClass:
      "border-rose-500/25 bg-rose-500/[0.06] dark:border-rose-400/22 dark:bg-rose-400/[0.08]",
    iconWrapClass:
      "bg-rose-500/15 text-rose-800 dark:bg-rose-400/18 dark:text-rose-300",
    labelClass: "text-rose-900 dark:text-rose-300",
    Icon: AlertTriangle,
  },
};

/**
 * Modern, göz yormayan ama ilk bakışta bilgi/nüans notu olarak ayrışan
 * editoryal açıklama bloğu (Porcelain Light ve Obsidian Dark uyumlu).
 */
export function GrammarInsightCallout({
  label,
  text,
  variant = "nuance",
  className,
  testId = "grammar-insight-callout",
}: GrammarInsightCalloutProps) {
  const cfg = VARIANT_CONFIG[variant];
  const Icon = cfg.Icon;
  const resolvedLabel = label ?? cfg.defaultLabel;

  return (
    <div
      role="note"
      data-testid={testId}
      className={cn(
        "flex items-start gap-3 rounded-2xl border px-4 py-3.5",
        cfg.containerClass,
        className
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
          cfg.iconWrapClass
        )}
        aria-hidden="true"
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "text-[12px] font-semibold tracking-[-0.005em]",
            cfg.labelClass
          )}
        >
          {resolvedLabel}
        </p>
        <p className="mt-1 text-[13.5px] leading-[1.6] text-foreground/92">
          {text}
        </p>
      </div>
    </div>
  );
}

/**
 * Bir cümle içindeki hedef vurguyu (birden fazla parça için "..." destekli)
 * sakin teal zeminle işaretler.
 */
export function HighlightedText({
  sentence,
  highlight,
  tone = "teal",
}: {
  sentence: string;
  highlight: string;
  tone?: "teal" | "amber";
}) {
  const parts = highlight
    .split("...")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) return <>{sentence}</>;

  type Span = { start: number; end: number };
  const spans: Span[] = [];
  const lower = sentence.toLowerCase();
  let searchFrom = 0;

  for (const part of parts) {
    const idx = lower.indexOf(part.toLowerCase(), searchFrom);
    if (idx >= 0) {
      spans.push({ start: idx, end: idx + part.length });
      searchFrom = idx + part.length;
    } else {
      const fallbackIdx = lower.indexOf(part.toLowerCase());
      if (fallbackIdx >= 0) {
        spans.push({ start: fallbackIdx, end: fallbackIdx + part.length });
      }
    }
  }

  if (spans.length === 0) return <>{sentence}</>;
  spans.sort((a, b) => a.start - b.start);

  const markClass =
    tone === "amber"
      ? "rounded-md bg-amber-500/16 px-1 py-0.5 font-semibold text-amber-900 dark:bg-amber-400/20 dark:text-amber-200"
      : "rounded-md bg-teal-600/15 px-1 py-0.5 font-semibold text-teal-800 dark:bg-teal-400/20 dark:text-teal-200";

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  spans.forEach((span, i) => {
    if (span.start < cursor) return;
    if (span.start > cursor) {
      nodes.push(
        <span key={`t-${i}`}>{sentence.slice(cursor, span.start)}</span>
      );
    }
    nodes.push(
      <mark key={`h-${i}`} className={markClass}>
        {sentence.slice(span.start, span.end)}
      </mark>
    );
    cursor = span.end;
  });
  if (cursor < sentence.length) {
    nodes.push(<span key="tail">{sentence.slice(cursor)}</span>);
  }
  return <>{nodes}</>;
}

