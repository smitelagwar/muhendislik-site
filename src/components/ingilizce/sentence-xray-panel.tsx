"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  m,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { Play, Square, Volume2, X } from "lucide-react";
import {
  EASE_OUT_EXPO,
  shouldDismissSheetDrag,
  SPRING_BUTTON,
  SPRING_SHEET,
} from "@/lib/ingilizce/motion-presets";
import {
  analyzeSentenceBlocks,
  canAnalyzeSentenceBlocks,
  type BlockTone,
} from "@/lib/ingilizce/sentence-blocks";
import {
  NORMAL_SPEAK_RATE,
  SLOW_SPEAK_RATE,
  speakBlocksSequentially,
  stopSpeech,
} from "@/lib/ingilizce/speech";
import type { LexiconBundle, LexiconItem } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";

const TONE_STYLES: Record<
  BlockTone,
  {
    underlineIdle: string;
    highlightActive: string;
    badge: string;
    roleText: string;
    cardActive: string;
    speakActive: string;
  }
> = {
  sky: {
    underlineIdle:
      "decoration-sky-500/65 hover:bg-sky-500/[0.11] dark:decoration-sky-400/70 dark:hover:bg-sky-400/[0.14]",
    highlightActive:
      "bg-sky-500/[0.20] text-sky-950 decoration-sky-600 dark:bg-sky-400/[0.24] dark:text-sky-50 dark:decoration-sky-300",
    badge:
      "bg-sky-500/14 text-sky-700 ring-1 ring-sky-500/30 dark:bg-sky-400/18 dark:text-sky-200 dark:ring-sky-400/35",
    roleText: "text-sky-700 dark:text-sky-300",
    cardActive:
      "border-sky-500/45 bg-sky-500/[0.08] shadow-xs dark:border-sky-400/45 dark:bg-sky-400/[0.10]",
    speakActive:
      "bg-sky-500/18 text-sky-700 dark:bg-sky-400/22 dark:text-sky-200",
  },
  emerald: {
    underlineIdle:
      "decoration-emerald-500/65 hover:bg-emerald-500/[0.11] dark:decoration-emerald-400/70 dark:hover:bg-emerald-400/[0.14]",
    highlightActive:
      "bg-emerald-500/[0.20] text-emerald-950 decoration-emerald-600 dark:bg-emerald-400/[0.24] dark:text-emerald-50 dark:decoration-emerald-300",
    badge:
      "bg-emerald-500/14 text-emerald-700 ring-1 ring-emerald-500/30 dark:bg-emerald-400/18 dark:text-emerald-200 dark:ring-emerald-400/35",
    roleText: "text-emerald-700 dark:text-emerald-300",
    cardActive:
      "border-emerald-500/45 bg-emerald-500/[0.08] shadow-xs dark:border-emerald-400/45 dark:bg-emerald-400/[0.10]",
    speakActive:
      "bg-emerald-500/18 text-emerald-700 dark:bg-emerald-400/22 dark:text-emerald-200",
  },
  violet: {
    underlineIdle:
      "decoration-violet-500/65 hover:bg-violet-500/[0.11] dark:decoration-violet-400/70 dark:hover:bg-violet-400/[0.14]",
    highlightActive:
      "bg-violet-500/[0.20] text-violet-950 decoration-violet-600 dark:bg-violet-400/[0.24] dark:text-violet-50 dark:decoration-violet-300",
    badge:
      "bg-violet-500/14 text-violet-700 ring-1 ring-violet-500/30 dark:bg-violet-400/18 dark:text-violet-200 dark:ring-violet-400/35",
    roleText: "text-violet-700 dark:text-violet-300",
    cardActive:
      "border-violet-500/45 bg-violet-500/[0.08] shadow-xs dark:border-violet-400/45 dark:bg-violet-400/[0.10]",
    speakActive:
      "bg-violet-500/18 text-violet-700 dark:bg-violet-400/22 dark:text-violet-200",
  },
  amber: {
    underlineIdle:
      "decoration-amber-500/70 hover:bg-amber-500/[0.12] dark:decoration-amber-400/75 dark:hover:bg-amber-400/[0.15]",
    highlightActive:
      "bg-amber-500/[0.22] text-amber-950 decoration-amber-600 dark:bg-amber-400/[0.24] dark:text-amber-50 dark:decoration-amber-300",
    badge:
      "bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/35 dark:bg-amber-400/18 dark:text-amber-200 dark:ring-amber-400/35",
    roleText: "text-amber-800 dark:text-amber-300",
    cardActive:
      "border-amber-500/45 bg-amber-500/[0.09] shadow-xs dark:border-amber-400/45 dark:bg-amber-400/[0.11]",
    speakActive:
      "bg-amber-500/20 text-amber-800 dark:bg-amber-400/22 dark:text-amber-200",
  },
  rose: {
    underlineIdle:
      "decoration-rose-500/65 hover:bg-rose-500/[0.11] dark:decoration-rose-400/70 dark:hover:bg-rose-400/[0.14]",
    highlightActive:
      "bg-rose-500/[0.20] text-rose-950 decoration-rose-600 dark:bg-rose-400/[0.24] dark:text-rose-50 dark:decoration-rose-300",
    badge:
      "bg-rose-500/14 text-rose-700 ring-1 ring-rose-500/30 dark:bg-rose-400/18 dark:text-rose-200 dark:ring-rose-400/35",
    roleText: "text-rose-700 dark:text-rose-300",
    cardActive:
      "border-rose-500/45 bg-rose-500/[0.08] shadow-xs dark:border-rose-400/45 dark:bg-rose-400/[0.10]",
    speakActive:
      "bg-rose-500/18 text-rose-700 dark:bg-rose-400/22 dark:text-rose-200",
  },
  teal: {
    underlineIdle:
      "decoration-teal-500/65 hover:bg-teal-500/[0.11] dark:decoration-teal-400/70 dark:hover:bg-teal-400/[0.14]",
    highlightActive:
      "bg-teal-500/[0.20] text-teal-950 decoration-teal-600 dark:bg-teal-400/[0.24] dark:text-teal-50 dark:decoration-teal-300",
    badge:
      "bg-teal-500/14 text-teal-700 ring-1 ring-teal-500/30 dark:bg-teal-400/18 dark:text-teal-200 dark:ring-teal-400/35",
    roleText: "text-teal-700 dark:text-teal-300",
    cardActive:
      "border-teal-500/45 bg-teal-500/[0.08] shadow-xs dark:border-teal-400/45 dark:bg-teal-400/[0.10]",
    speakActive:
      "bg-teal-500/18 text-teal-700 dark:bg-teal-400/22 dark:text-teal-200",
  },
};

export interface XrayDialogueTurnOption {
  speaker: string;
  en: string;
  tr: string;
}

export interface SentenceXrayPanelProps {
  englishSentence: string;
  turkishSentence: string;
  /** Mini diyalog slaytlarında uygun satırları ayrı ayrı röntgenlemek için */
  dialogueTurns?: readonly XrayDialogueTurnOption[];
  targetWord?: string;
  contextItem?: LexiconItem;
  bundle: LexiconBundle | null;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  onManualSpeak?: () => void;
  onClose?: () => void;
  variant?: "modal" | "overlay" | "inline";
}

/**
 * Yeni başlayanlar için sadeleştirilmiş, ferah ve sezgisel Blok Röntgeni içeriği.
 * Üstte tam İngilizce ve Türkçe cümleyi alt çizgili renk bağıyla doğal akışta gösterir;
 * altta her parçayı sade Türkçe soru etiketi ("Kim / Ne?", "Ne oldu?", "Nerede?") ve
 * doğrudan Türkçe anlamıyla tek tek listeler.
 */
export const SentenceXrayPanel = memo(function SentenceXrayPanel({
  englishSentence,
  turkishSentence,
  dialogueTurns,
  targetWord,
  contextItem,
  bundle,
  accent,
  rate,
  onManualSpeak,
  onClose,
  variant = "modal",
}: SentenceXrayPanelProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const eligibleTurns = useMemo(
    () =>
      dialogueTurns
        ? dialogueTurns.filter((t) => canAnalyzeSentenceBlocks(t.en, t.tr))
        : [],
    [dialogueTurns]
  );

  const [turnIndex, setTurnIndex] = useState(0);
  const safeTurnIndex =
    eligibleTurns.length > 0 ? Math.min(turnIndex, eligibleTurns.length - 1) : 0;

  const activeEn =
    eligibleTurns.length > 0
      ? eligibleTurns[safeTurnIndex].en
      : englishSentence;
  const activeTr =
    eligibleTurns.length > 0
      ? eligibleTurns[safeTurnIndex].tr
      : turkishSentence;

  const analysis = useMemo(
    () =>
      analyzeSentenceBlocks({
        englishSentence: activeEn,
        turkishSentence: activeTr,
        targetWord,
        bundle,
        contextItem,
      }),
    [activeEn, activeTr, targetWord, bundle, contextItem]
  );

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [playingBlockIndex, setPlayingBlockIndex] = useState<number | null>(
    null
  );
  const [isSequencePlaying, setIsSequencePlaying] = useState(false);
  const [slowBlocks, setSlowBlocks] = useState(() => rate < 0.85);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    setTurnIndex(0);
  }, [dialogueTurns]);

  useEffect(() => {
    setSelectedIndex(null);
    setHoveredIndex(null);
    if (isPlayingRef.current) {
      stopSpeech();
      isPlayingRef.current = false;
      setIsSequencePlaying(false);
      setPlayingBlockIndex(null);
    }
  }, [activeEn, activeTr]);

  useEffect(() => {
    return () => {
      if (isPlayingRef.current) {
        stopSpeech();
        isPlayingRef.current = false;
      }
    };
  }, []);

  const effectiveRate = slowBlocks ? SLOW_SPEAK_RATE : NORMAL_SPEAK_RATE;

  const handleStopPlayback = useCallback(() => {
    stopSpeech();
    isPlayingRef.current = false;
    setIsSequencePlaying(false);
    setPlayingBlockIndex(null);
  }, []);

  const handleToggleSequence = useCallback(() => {
    if (isSequencePlaying) {
      handleStopPlayback();
      return;
    }
    if (analysis.blocks.length === 0) return;

    onManualSpeak?.();
    isPlayingRef.current = true;
    setIsSequencePlaying(true);
    setSelectedIndex(null);

    const started = speakBlocksSequentially(
      analysis.blocks.map((b) => b.speakText),
      {
        accent,
        rate: effectiveRate,
        onBlockStart: (idx) => {
          setPlayingBlockIndex(idx);
        },
        onFinish: () => {
          isPlayingRef.current = false;
          setIsSequencePlaying(false);
          setPlayingBlockIndex(null);
        },
      }
    );
    if (!started) {
      isPlayingRef.current = false;
      setIsSequencePlaying(false);
      setPlayingBlockIndex(null);
    }
  }, [
    accent,
    analysis.blocks,
    effectiveRate,
    handleStopPlayback,
    isSequencePlaying,
    onManualSpeak,
  ]);

  const handleSpeakSingleBlock = useCallback(
    (blockIdx: number) => {
      const block = analysis.blocks[blockIdx];
      if (!block) return;

      onManualSpeak?.();
      isPlayingRef.current = true;
      setIsSequencePlaying(false);
      setSelectedIndex(blockIdx);
      setPlayingBlockIndex(blockIdx);

      const started = speakBlocksSequentially([block.speakText], {
        accent,
        rate: effectiveRate,
        onBlockStart: () => {
          setPlayingBlockIndex(blockIdx);
        },
        onFinish: () => {
          isPlayingRef.current = false;
          setPlayingBlockIndex((prev) => (prev === blockIdx ? null : prev));
        },
      });
      if (!started) {
        isPlayingRef.current = false;
        setPlayingBlockIndex((prev) => (prev === blockIdx ? null : prev));
      }
    },
    [accent, analysis.blocks, effectiveRate, onManualSpeak]
  );

  const handleSelectBlock = useCallback(
    (blockIdx: number, speak: boolean) => {
      if (isSequencePlaying) {
        handleStopPlayback();
      }
      if (speak) {
        handleSpeakSingleBlock(blockIdx);
      } else {
        setSelectedIndex((prev) => (prev === blockIdx ? null : blockIdx));
      }
    },
    [handleSpeakSingleBlock, handleStopPlayback, isSequencePlaying]
  );

  // Öncelik sırası: canlı okunan parça > seçili parça > masaüstü hover
  const focusedBlockIndex =
    playingBlockIndex !== null
      ? playingBlockIndex
      : selectedIndex !== null
        ? selectedIndex
        : hoveredIndex;

  const isDialog = variant === "modal" || variant === "overlay";

  return (
    <div
      data-testid={isDialog ? "card-xray-overlay" : "card-xray-inline"}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "flex flex-col text-left",
        isDialog ? "min-h-0 flex-1" : "mt-2.5"
      )}
    >
      {/* Sade ve ferah üst başlık çubuğu */}
      <div
        className={cn(
          "flex shrink-0 items-center justify-between gap-3",
          isDialog
            ? "border-b border-border/60 px-5 pt-3 pb-3.5 sm:px-7 sm:pt-5 sm:pb-4"
            : "pb-3"
        )}
      >
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold tracking-tight text-foreground sm:text-[19px]">
            Blok röntgeni
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-[13px]">
            Parçaya dokun, cümledeki yerini gör ve dinle
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Hız geçişi: 1× / 0.68× */}
          <m.button
            type="button"
            whileTap={prefersReduced ? undefined : { scale: 0.94 }}
            transition={SPRING_BUTTON}
            data-testid="xray-speed-toggle"
            onClick={() => setSlowBlocks((prev) => !prev)}
            aria-pressed={slowBlocks}
            title={
              slowBlocks
                ? "Yavaş hız (0.68×) — normale geç"
                : "Normal hız (1×) — yavaşa geç"
            }
            className={cn(
              "inline-flex min-h-[38px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl px-2.5 font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              slowBlocks
                ? "bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:text-sky-300"
                : "bg-foreground/[0.06] text-muted-foreground hover:text-foreground"
            )}
          >
            {slowBlocks ? "0.68×" : "1×"}
          </m.button>

          {/* Parça parça sırayla dinle / Durdur */}
          <m.button
            type="button"
            whileTap={prefersReduced ? undefined : { scale: 0.96 }}
            transition={SPRING_BUTTON}
            data-testid="xray-play-blocks-btn"
            onClick={handleToggleSequence}
            className={cn(
              "inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 sm:px-3.5 text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              isSequencePlaying
                ? "bg-amber-500/18 text-amber-800 ring-1 ring-amber-500/40 dark:text-amber-200"
                : "bg-foreground text-background hover:opacity-90"
            )}
          >
            {isSequencePlaying ? (
              <>
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Durdur</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span className="sm:hidden">Dinle</span>
                <span className="hidden sm:inline">Hepsini dinle</span>
              </>
            )}
          </m.button>

          {isDialog && onClose ? (
            <m.button
              type="button"
              whileTap={prefersReduced ? undefined : { scale: 0.92 }}
              transition={SPRING_BUTTON}
              data-testid="card-xray-close"
              onClick={onClose}
              aria-label="Blok röntgenini kapat"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </m.button>
          ) : null}
        </div>
      </div>

      {/* Mini diyaloglarda 2 uygun satır varsa temiz satır seçici */}
      {eligibleTurns.length > 1 ? (
        <div
          className={cn(
            "shrink-0",
            isDialog ? "px-5 pt-3.5 sm:px-7" : "pt-2"
          )}
        >
          <div
            role="tablist"
            aria-label="Diyalog satırı seçimi"
            className="inline-flex w-fit items-center gap-1 rounded-xl bg-foreground/[0.05] p-1"
          >
            {eligibleTurns.map((turn, idx) => (
              <button
                key={turn.speaker}
                type="button"
                role="tab"
                aria-selected={idx === safeTurnIndex}
                onClick={() => setTurnIndex(idx)}
                className={cn(
                  "min-h-[34px] rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors",
                  idx === safeTurnIndex
                    ? "bg-background text-foreground shadow-xs dark:bg-card"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {turn.speaker} satırı
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Ferah, kaydırılabilir içerik alanı */}
      <div
        className={cn(
          isDialog
            ? "app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 py-5 sm:px-7 sm:py-6"
            : "pt-3"
        )}
      >
        <div className="space-y-6">
          {/* 1. BÖLGE: Tam Cümle — Doğal akış, sıfır hap kalabalığı, renkli alt çizgi bağı */}
          <section
            aria-label="Tam cümle"
            className="rounded-2xl bg-foreground/[0.03] px-4 py-4 sm:px-5 sm:py-5 dark:bg-white/[0.035]"
          >
            {/* İngilizce tam cümle */}
            <p
              data-testid="xray-en-sentence"
              className="text-[17.5px] font-medium leading-[1.7] text-foreground sm:text-[19.5px]"
            >
              {analysis.blocks.map((block, idx) => {
                const toneStyle = TONE_STYLES[block.tone];
                const isActive = focusedBlockIndex === block.index;
                const isDimmed =
                  focusedBlockIndex !== null &&
                  focusedBlockIndex !== block.index;

                return (
                  <span key={block.index}>
                    {idx > 0 ? " " : null}
                    <button
                      type="button"
                      data-testid={`xray-en-block-${block.index}`}
                      data-active={isActive ? "true" : "false"}
                      onClick={() => handleSelectBlock(block.index, true)}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredIndex(block.index);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredIndex((prev) =>
                            prev === block.index ? null : prev
                          );
                        }
                      }}
                      className={cn(
                        "inline cursor-pointer rounded-md px-1 -mx-1 py-0.5 text-left underline decoration-[2.5px] underline-offset-[5px] transition-[background-color,color,opacity] duration-150 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        isActive
                          ? toneStyle.highlightActive
                          : toneStyle.underlineIdle,
                        isDimmed && "opacity-40"
                      )}
                    >
                      {block.enText}
                    </button>
                  </span>
                );
              })}
            </p>

            {/* Türkçe tam çeviri — aynı renkli alt çizgiyle senkron */}
            {analysis.turkishSentence ? (
              <p
                data-testid="xray-tr-sentence"
                className="mt-3.5 border-t border-border/50 pt-3.5 text-[15px] leading-[1.7] text-foreground/82 sm:text-[16px]"
              >
                {analysis.turkishSegments.map((seg, segIdx) => {
                  if (seg.blockIndex === null) {
                    return (
                      <span
                        key={`sep-${segIdx}`}
                        className={cn(
                          "transition-opacity duration-150",
                          focusedBlockIndex !== null && "opacity-40"
                        )}
                      >
                        {seg.text}
                      </span>
                    );
                  }
                  const block = analysis.blocks[seg.blockIndex];
                  if (!block) {
                    return <span key={`raw-${segIdx}`}>{seg.text}</span>;
                  }
                  const toneStyle = TONE_STYLES[block.tone];
                  const isActive = focusedBlockIndex === block.index;
                  const isDimmed =
                    focusedBlockIndex !== null &&
                    focusedBlockIndex !== block.index;

                  return (
                    <button
                      key={`tr-${segIdx}`}
                      type="button"
                      data-testid={`xray-tr-seg-${block.index}`}
                      data-active={isActive ? "true" : "false"}
                      onClick={() => handleSelectBlock(block.index, true)}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredIndex(block.index);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredIndex((prev) =>
                            prev === block.index ? null : prev
                          );
                        }
                      }}
                      className={cn(
                        "inline cursor-pointer rounded-md px-0.5 -mx-0.5 py-0.5 text-left underline decoration-[2px] underline-offset-[5px] transition-[background-color,color,opacity] duration-150 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        isActive
                          ? toneStyle.highlightActive
                          : toneStyle.underlineIdle,
                        isDimmed && "opacity-40"
                      )}
                    >
                      {seg.text}
                    </button>
                  );
                })}
              </p>
            ) : null}
          </section>

          {/* 2. BÖLGE: Parça Parça Sade Karşılıklar */}
          <section aria-label="Cümlenin parçaları" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/85">
                  Cümlenin parçaları
                </span>
                <span aria-hidden="true" className="opacity-50">
                  ·
                </span>
                <span
                  data-testid="xray-block-count"
                  className="font-mono tabular-nums"
                >
                  {analysis.blocks.length} parça
                </span>
              </div>

              {selectedIndex !== null && !isSequencePlaying ? (
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="cursor-pointer text-xs font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
                >
                  Tümünü göster
                </button>
              ) : analysis.hasInvertedOrder ? (
                <p className="text-xs text-muted-foreground/85">
                  Türkçe sıralaması farklı — renklerden takip et
                </p>
              ) : null}
            </div>

            <ul data-testid="xray-block-list" className="space-y-2.5">
              {analysis.blocks.map((block, rowIdx) => {
                const toneStyle = TONE_STYLES[block.tone];
                const isActive = focusedBlockIndex === block.index;
                const isDimmed =
                  focusedBlockIndex !== null &&
                  focusedBlockIndex !== block.index;
                const isSpeakingThis = playingBlockIndex === block.index;

                return (
                  <m.li
                    key={block.index}
                    initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.16,
                      delay: prefersReduced ? 0 : Math.min(0.1, rowIdx * 0.025),
                      ease: EASE_OUT_EXPO,
                    }}
                  >
                    <div
                      data-testid={`xray-row-${block.index}`}
                      data-active={isActive ? "true" : "false"}
                      onPointerEnter={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredIndex(block.index);
                        }
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType === "mouse") {
                          setHoveredIndex((prev) =>
                            prev === block.index ? null : prev
                          );
                        }
                      }}
                      className={cn(
                        "flex items-center gap-3.5 rounded-2xl border px-4 py-3.5 transition-[background-color,border-color,box-shadow,opacity] duration-150 sm:gap-4 sm:px-5 sm:py-4",
                        isActive
                          ? toneStyle.cardActive
                          : "border-border/65 bg-background/80 hover:bg-foreground/[0.025] dark:bg-white/[0.025] dark:hover:bg-white/[0.045]",
                        isDimmed && "opacity-55"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectBlock(block.index, true)}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-xl sm:gap-4"
                      >
                        {/* Renkli adım numarası */}
                        <span
                          className={cn(
                            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums",
                            toneStyle.badge
                          )}
                        >
                          {block.number}
                        </span>

                        {/* Sade soru etiketi + İngilizce parça + Türkçe anlamı */}
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block text-xs font-medium",
                              toneStyle.roleText
                            )}
                          >
                            {block.roleLabel}
                          </span>
                          <span className="mt-0.5 block text-[16px] font-semibold leading-snug text-foreground sm:text-[17px]">
                            {block.enText}
                          </span>
                          <span className="mt-1.5 flex items-baseline gap-1.5 text-[14.5px] leading-snug text-foreground/78 sm:text-[15.5px]">
                            <span
                              aria-hidden="true"
                              className="shrink-0 text-muted-foreground/60"
                            >
                              →
                            </span>
                            <span>
                              {block.trText || "cümle akışında örtük"}
                            </span>
                          </span>
                        </span>
                      </button>

                      {/* Tek parça dinleme düğmesi */}
                      <button
                        type="button"
                        data-testid={`xray-speak-block-${block.index}`}
                        onClick={() => handleSpeakSingleBlock(block.index)}
                        aria-label={`${block.number}. parçayı dinle: ${block.enText}`}
                        title="Bu parçayı dinle"
                        className={cn(
                          "inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                          isSpeakingThis
                            ? toneStyle.speakActive
                            : "bg-foreground/[0.04] text-muted-foreground hover:bg-foreground/[0.09] hover:text-foreground"
                        )}
                      >
                        {isSpeakingThis && !prefersReduced ? (
                          <span
                            aria-hidden="true"
                            className="inline-flex h-3.5 w-3.5 items-end justify-center gap-[2px]"
                          >
                            <span className="audio-eq-bar audio-eq-bar-1 h-full w-[2px] rounded-full bg-current" />
                            <span className="audio-eq-bar audio-eq-bar-2 h-full w-[2px] rounded-full bg-current" />
                            <span className="audio-eq-bar audio-eq-bar-3 h-full w-[2px] rounded-full bg-current" />
                          </span>
                        ) : (
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </m.li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
});

export interface SentenceXrayModalProps
  extends Omit<SentenceXrayPanelProps, "variant"> {
  open: boolean;
  onClose: () => void;
}

/**
 * Geniş ve ferah Blok Röntgeni penceresi:
 * Masaüstünde ortalanmış 680px genişliğinde modal, mobilde aşağı kaydırılarak
 * kapatılabilen tam genişlikli alt çekmece olarak `document.body` üzerine portallanır.
 */
export const SentenceXrayModal = memo(function SentenceXrayModal({
  open,
  onClose,
  ...panelProps
}: SentenceXrayModalProps) {
  const dragControls = useDragControls();
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767px)").matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (event: MediaQueryListEvent) =>
      setIsMobileViewport(event.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (shouldDismissSheetDrag(info.offset.y, info.velocity.y)) {
        onClose();
      }
    },
    [onClose]
  );

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <m.div
          key="sentence-xray-modal-backdrop"
          data-testid="xray-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          onPointerDown={(event) => event.stopPropagation()}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 md:items-center md:bg-black/40 md:p-6 md:backdrop-blur-[6px]"
        >
          <m.div
            key="sentence-xray-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Blok röntgeni"
            data-testid="xray-modal-dialog"
            initial={{ opacity: 0, y: 32, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.985 }}
            transition={SPRING_SHEET}
            drag={isMobileViewport ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
            className="ingilizce-scope glass-sheet flex max-h-[90dvh] w-full max-w-[680px] flex-col overflow-hidden rounded-t-[30px] shadow-2xl md:max-h-[86dvh] md:rounded-[28px]"
          >
            {/* Mobil sürükleme tutamacı */}
            <div
              onPointerDown={(event) => {
                if (isMobileViewport) {
                  dragControls.start(event);
                }
              }}
              className="shrink-0 cursor-grab pt-3 pb-1 touch-none active:cursor-grabbing md:hidden"
            >
              <div
                aria-hidden="true"
                className="mx-auto h-1.5 w-11 rounded-full bg-foreground/20"
              />
            </div>

            <SentenceXrayPanel
              {...panelProps}
              onClose={onClose}
              variant="modal"
            />
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
});
