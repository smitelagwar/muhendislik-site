"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { BookOpen, X } from "lucide-react";
import type { GrammarPatternExample } from "@/lib/ingilizce/grammar-lab-types";
import type { GrammarLevelId } from "@/lib/ingilizce/grammar-types";
import { EASE_OUT_EXPO, SPRING_SHEET } from "@/lib/ingilizce/motion-presets";
import { stopSpeech } from "@/lib/ingilizce/speech";
import { cn } from "@/lib/utils";
import {
  GrammarInsightCallout,
  HighlightedText,
} from "./grammar-insight-callout";
import { RepeatSentenceButton } from "./grammar-speak-context";
import { SpeakButton } from "./speak-button";

export interface GrammarExampleModalTab {
  id: string;
  label: string;
  subtitle?: string;
  examples: readonly GrammarPatternExample[];
}

export interface GrammarExamplesModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  level?: GrammarLevelId | string;
  insightTr?: string;
  tabs: readonly GrammarExampleModalTab[];
  initialTabId?: string;
  accent: "en-US" | "en-GB";
  rate: number;
}

export function GrammarExamplesModal({
  open,
  onClose,
  title,
  level,
  insightTr,
  tabs,
  initialTabId,
  accent,
  rate,
}: GrammarExamplesModalProps) {
  const titleId = useId();
  const [activeTabId, setActiveTabId] = useState<string>(
    initialTabId ?? tabs[0]?.id ?? ""
  );

  const [previousContext, setPreviousContext] = useState({ open, initialTabId, tabs });
  if (open !== previousContext.open || initialTabId !== previousContext.initialTabId || tabs !== previousContext.tabs) {
    setPreviousContext({ open, initialTabId, tabs });
    if (open) setActiveTabId(initialTabId ?? tabs[0]?.id ?? "");
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        stopSpeech();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  return (
    <AnimatePresence>
      {open && activeTab ? (
        <m.div
          key="grammar-examples-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4 md:bg-black/50 md:backdrop-blur-[4px]"
          onClick={() => {
            stopSpeech();
            onClose();
          }}
          role="presentation"
        >
          <m.div
            key="grammar-examples-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            data-testid="grammar-examples-modal"
            initial={{ y: 28, opacity: 0, scale: 0.985 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 22, opacity: 0, scale: 0.985 }}
            transition={SPRING_SHEET}
            onClick={(e) => e.stopPropagation()}
            className="glass-sheet flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[84dvh] sm:max-w-[640px] sm:rounded-3xl"
          >
            {/* Üst başlık */}
            <div className="flex items-start justify-between gap-3 border-b border-border/75 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium text-teal-700 dark:text-teal-300">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {level ? `${level} · ` : ""}Hazır Örnek Bankası
                  </span>
                </div>
                <h2
                  id={titleId}
                  className="mt-0.5 text-[18px] leading-snug font-semibold tracking-[-0.02em] text-foreground"
                >
                  {title}
                </h2>
              </div>

              <button
                type="button"
                data-testid="grammar-examples-modal-close"
                onClick={() => {
                  stopSpeech();
                  onClose();
                }}
                aria-label="Örnek penceresini kapat"
                className="flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Sekme değiştirici (ör. few ↔ a few) */}
            {tabs.length > 1 ? (
              <div className="border-b border-border/75 bg-background/45 px-5 py-3 sm:px-6">
                <div
                  role="tablist"
                  aria-label="Yapı seçenekleri"
                  className="grid gap-1.5 rounded-xl border border-border/80 bg-card/80 p-1"
                  style={{
                    gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`,
                  }}
                >
                  {tabs.map((tab) => {
                    const isActive = tab.id === activeTab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        data-testid={`examples-modal-tab-${tab.id}`}
                        onClick={() => setActiveTabId(tab.id)}
                        className={cn(
                          "flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span className="truncate">{tab.label}</span>
                        <span
                          className={cn(
                            "font-mono text-[11px] tabular-nums",
                            isActive ? "opacity-80" : "text-muted-foreground/80"
                          )}
                        >
                          ({tab.examples.length})
                        </span>
                      </button>
                    );
                  })}
                </div>
                {activeTab.subtitle ? (
                  <p className="mt-2 text-[12.5px] leading-snug text-muted-foreground">
                    {activeTab.subtitle}
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Örnek cümle listesi */}
            <div className="app-scroll flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
              {insightTr ? (
                <GrammarInsightCallout
                  variant="nuance"
                  label="Anlam Nüansı"
                  text={insightTr}
                />
              ) : null}

              {activeTab.examples.map((ex, idx) => (
                <div
                  key={`${activeTab.id}-${idx}`}
                  data-testid={`examples-modal-item-${idx}`}
                  className="rounded-2xl border border-border/80 bg-card/90 p-4 transition-colors hover:border-foreground/20"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                        <span className="font-semibold">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans font-medium">
                          {ex.contextTr}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[15px] leading-[1.45] font-semibold text-foreground">
                        <HighlightedText
                          sentence={ex.en}
                          highlight={ex.highlight}
                        />
                      </p>
                      <p className="mt-1 text-[13px] leading-[1.5] text-muted-foreground">
                        {ex.tr}
                      </p>
                      {ex.noteTr ? (
                        <p className="mt-1.5 text-[12px] leading-[1.45] text-amber-800/90 dark:text-amber-300/90">
                          Not: {ex.noteTr}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <SpeakButton
                        text={ex.en}
                        accent={accent}
                        rate={rate}
                        size="sm"
                        testId={`examples-modal-speak-${idx}`}
                        ariaLabel={`Örnek cümleyi dinle: ${ex.en}`}
                      />
                      <RepeatSentenceButton
                        text={ex.en}
                        tr={ex.tr}
                        highlight={ex.highlight}
                        contextLabel={ex.contextTr}
                        size="sm"
                        testId={`examples-modal-repeat-${idx}`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Alt bilgi çubuğu */}
            <div className="flex items-center justify-between gap-3 border-t border-border/75 bg-background/50 px-5 py-3 sm:px-6">
              <span className="text-[12px] text-muted-foreground">
                {activeTab.examples.length} sesli örnek · dinle veya mikrofonla tekrar et
              </span>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onClose();
                }}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-opacity hover:opacity-92"
              >
                Kapat
              </button>
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}

