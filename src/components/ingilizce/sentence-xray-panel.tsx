"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, Volume2, X } from "lucide-react";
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
    chipIdle: string;
    chipActive: string;
    trIdle: string;
    trActive: string;
    num: string;
    rowActive: string;
  }
> = {
  sky: {
    chipIdle:
      "bg-sky-500/[0.08] text-foreground/92 decoration-sky-500/45 hover:bg-sky-500/[0.15] dark:bg-sky-400/[0.10] dark:hover:bg-sky-400/[0.18]",
    chipActive:
      "bg-sky-500/[0.20] text-sky-950 ring-1 ring-sky-500/55 dark:bg-sky-400/[0.24] dark:text-sky-50 dark:ring-sky-400/60",
    trIdle:
      "bg-sky-500/[0.07] text-foreground/82 hover:bg-sky-500/[0.14] dark:bg-sky-400/[0.09] dark:text-foreground/85",
    trActive:
      "bg-sky-500/[0.22] text-sky-950 ring-1 ring-sky-500/50 dark:bg-sky-400/[0.24] dark:text-sky-50 dark:ring-sky-400/55",
    num: "text-sky-700 dark:text-sky-300",
    rowActive:
      "bg-sky-500/[0.09] ring-1 ring-sky-500/35 dark:bg-sky-400/[0.11]",
  },
  emerald: {
    chipIdle:
      "bg-emerald-500/[0.08] text-foreground/92 decoration-emerald-500/45 hover:bg-emerald-500/[0.15] dark:bg-emerald-400/[0.10] dark:hover:bg-emerald-400/[0.18]",
    chipActive:
      "bg-emerald-500/[0.20] text-emerald-950 ring-1 ring-emerald-500/55 dark:bg-emerald-400/[0.24] dark:text-emerald-50 dark:ring-emerald-400/60",
    trIdle:
      "bg-emerald-500/[0.07] text-foreground/82 hover:bg-emerald-500/[0.14] dark:bg-emerald-400/[0.09] dark:text-foreground/85",
    trActive:
      "bg-emerald-500/[0.22] text-emerald-950 ring-1 ring-emerald-500/50 dark:bg-emerald-400/[0.24] dark:text-emerald-50 dark:ring-emerald-400/55",
    num: "text-emerald-700 dark:text-emerald-300",
    rowActive:
      "bg-emerald-500/[0.09] ring-1 ring-emerald-500/35 dark:bg-emerald-400/[0.11]",
  },
  violet: {
    chipIdle:
      "bg-violet-500/[0.08] text-foreground/92 decoration-violet-500/45 hover:bg-violet-500/[0.15] dark:bg-violet-400/[0.10] dark:hover:bg-violet-400/[0.18]",
    chipActive:
      "bg-violet-500/[0.20] text-violet-950 ring-1 ring-violet-500/55 dark:bg-violet-400/[0.24] dark:text-violet-50 dark:ring-violet-400/60",
    trIdle:
      "bg-violet-500/[0.07] text-foreground/82 hover:bg-violet-500/[0.14] dark:bg-violet-400/[0.09] dark:text-foreground/85",
    trActive:
      "bg-violet-500/[0.22] text-violet-950 ring-1 ring-violet-500/50 dark:bg-violet-400/[0.24] dark:text-violet-50 dark:ring-violet-400/55",
    num: "text-violet-700 dark:text-violet-300",
    rowActive:
      "bg-violet-500/[0.09] ring-1 ring-violet-500/35 dark:bg-violet-400/[0.11]",
  },
  amber: {
    chipIdle:
      "bg-amber-500/[0.09] text-foreground/92 decoration-amber-500/50 hover:bg-amber-500/[0.16] dark:bg-amber-400/[0.10] dark:hover:bg-amber-400/[0.18]",
    chipActive:
      "bg-amber-500/[0.22] text-amber-950 ring-1 ring-amber-500/55 dark:bg-amber-400/[0.24] dark:text-amber-50 dark:ring-amber-400/60",
    trIdle:
      "bg-amber-500/[0.08] text-foreground/82 hover:bg-amber-500/[0.15] dark:bg-amber-400/[0.09] dark:text-foreground/85",
    trActive:
      "bg-amber-500/[0.24] text-amber-950 ring-1 ring-amber-500/50 dark:bg-amber-400/[0.24] dark:text-amber-50 dark:ring-amber-400/55",
    num: "text-amber-700 dark:text-amber-300",
    rowActive:
      "bg-amber-500/[0.10] ring-1 ring-amber-500/35 dark:bg-amber-400/[0.12]",
  },
  rose: {
    chipIdle:
      "bg-rose-500/[0.08] text-foreground/92 decoration-rose-500/45 hover:bg-rose-500/[0.15] dark:bg-rose-400/[0.10] dark:hover:bg-rose-400/[0.18]",
    chipActive:
      "bg-rose-500/[0.20] text-rose-950 ring-1 ring-rose-500/55 dark:bg-rose-400/[0.24] dark:text-rose-50 dark:ring-rose-400/60",
    trIdle:
      "bg-rose-500/[0.07] text-foreground/82 hover:bg-rose-500/[0.14] dark:bg-rose-400/[0.09] dark:text-foreground/85",
    trActive:
      "bg-rose-500/[0.22] text-rose-950 ring-1 ring-rose-500/50 dark:bg-rose-400/[0.24] dark:text-rose-50 dark:ring-rose-400/55",
    num: "text-rose-700 dark:text-rose-300",
    rowActive:
      "bg-rose-500/[0.09] ring-1 ring-rose-500/35 dark:bg-rose-400/[0.11]",
  },
  teal: {
    chipIdle:
      "bg-teal-500/[0.08] text-foreground/92 decoration-teal-500/45 hover:bg-teal-500/[0.15] dark:bg-teal-400/[0.10] dark:hover:bg-teal-400/[0.18]",
    chipActive:
      "bg-teal-500/[0.20] text-teal-950 ring-1 ring-teal-500/55 dark:bg-teal-400/[0.24] dark:text-teal-50 dark:ring-teal-400/60",
    trIdle:
      "bg-teal-500/[0.07] text-foreground/82 hover:bg-teal-500/[0.14] dark:bg-teal-400/[0.09] dark:text-foreground/85",
    trActive:
      "bg-teal-500/[0.22] text-teal-950 ring-1 ring-teal-500/50 dark:bg-teal-400/[0.24] dark:text-teal-50 dark:ring-teal-400/55",
    num: "text-teal-700 dark:text-teal-300",
    rowActive:
      "bg-teal-500/[0.09] ring-1 ring-teal-500/35 dark:bg-teal-400/[0.11]",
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
  variant?: "overlay" | "inline";
}

/**
 * Cümle Öbek / Blok Röntgeni (B2–C2 Uzun Cümle Çözücü).
 * Uzun İngilizce cümleleri doğal anlam bloklarına ayırır, her bloğu Türkçe cümledeki
 * gerçek karşılığıyla aynı renkte hizalar, EN→TR sıra farkını gösterir ve
 * hafif duraksamalı blok blok seslendirme sunar.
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
  variant = "overlay",
}: SentenceXrayPanelProps) {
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

  // Diyalog slaytı değiştiğinde ilk satıra dön
  useEffect(() => {
    setTurnIndex(0);
  }, [dialogueTurns]);

  // Cümle veya diyalog satırı değişince seçimi sıfırla ve aktif blok okumasını durdur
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

  // Panel kapanınca yalnızca bu panelden başlayan blok sesini temizle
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

      // speakBlocksSequentially üzerinden çalmak, başka bir hoparlör/stopSpeech araya
      // girdiğinde dahi playingBlockIndex'in anında temizlenmesini garantiler.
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

  // Öncelik sırası: canlı okunan blok > seçili blok > masaüstü hover
  const focusedBlockIndex =
    playingBlockIndex !== null
      ? playingBlockIndex
      : selectedIndex !== null
        ? selectedIndex
        : hoveredIndex;

  const isOverlay = variant === "overlay";

  return (
    <div
      data-testid={isOverlay ? "card-xray-overlay" : "card-xray-inline"}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        "flex flex-col text-left",
        isOverlay ? "min-h-0 flex-1" : "mt-2.5"
      )}
    >
      {/* Üst başlık ve duraksamalı seslendirme kontrolleri */}
      <div
        className={cn(
          "flex shrink-0 flex-nowrap items-center justify-between gap-1.5 sm:gap-2",
          isOverlay ? "border-b border-border/60 pb-2.5" : "pb-2"
        )}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs whitespace-nowrap">
            <span className="font-semibold text-foreground">Blok röntgeni</span>
            <span aria-hidden="true" className="text-muted-foreground/60">
              ·
            </span>
            <span
              data-testid="xray-block-count"
              className="font-mono text-[11px] tabular-nums text-muted-foreground"
            >
              {analysis.blocks.length} blok
            </span>
            {analysis.hasInvertedOrder ? (
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span aria-hidden="true" className="text-muted-foreground/60">
                  ·
                </span>
                <span className="text-[11px] text-amber-700 dark:text-amber-300">
                  ters sıra
                </span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Hız geçişi: 1× / 0.68× */}
          <button
            type="button"
            data-testid="xray-speed-toggle"
            onClick={() => setSlowBlocks((prev) => !prev)}
            aria-pressed={slowBlocks}
            title={
              slowBlocks
                ? "Yavaş blok hızı (0.68×) — normale geç"
                : "Normal blok hızı (1×) — yavaşa geç"
            }
            className={cn(
              "inline-flex min-h-[32px] items-center justify-center rounded-lg px-2 font-mono text-[11px] font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              slowBlocks
                ? "bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 dark:text-sky-300"
                : "bg-foreground/[0.05] text-muted-foreground hover:text-foreground"
            )}
          >
            {slowBlocks ? "0.68×" : "1×"}
          </button>

          {/* Duraksamalı blok blok dinle / Durdur */}
          <button
            type="button"
            data-testid="xray-play-blocks-btn"
            onClick={handleToggleSequence}
            className={cn(
              "inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2 sm:px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              isSequencePlaying
                ? "bg-amber-500/18 text-amber-800 ring-1 ring-amber-500/40 dark:text-amber-200"
                : "bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.12]"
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
                <span className="hidden sm:inline">Blok blok dinle</span>
              </>
            )}
          </button>

          {isOverlay && onClose ? (
            <button
              type="button"
              data-testid="card-xray-close"
              onClick={onClose}
              aria-label="Blok röntgenini kapat"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Mini diyaloglarda 2 uygun satır varsa temiz satır seçici */}
      {eligibleTurns.length > 1 ? (
        <div
          role="tablist"
          aria-label="Diyalog satırı seçimi"
          className="mt-2 inline-flex w-fit items-center gap-1 rounded-lg bg-foreground/[0.05] p-0.5"
        >
          {eligibleTurns.map((turn, idx) => (
            <button
              key={turn.speaker}
              type="button"
              role="tab"
              aria-selected={idx === safeTurnIndex}
              onClick={() => setTurnIndex(idx)}
              className={cn(
                "min-h-[30px] rounded-md px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
                idx === safeTurnIndex
                  ? "bg-background text-foreground shadow-xs dark:bg-card"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {turn.speaker} satırı
            </button>
          ))}
        </div>
      ) : null}

      {/* Kaydırılabilir ana röntgen içeriği */}
      <div
        className={cn(
          isOverlay
            ? "app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain pt-3 pr-0.5"
            : "pt-2.5"
        )}
      >
        {/* 1. BÖLGE: Eşzamanlı EN ↔ TR Renkli Röntgen Haritası */}
        <div className="space-y-2.5 pb-3 border-b border-border/60">
          {/* İngilizce bloklu cümle */}
          <div
            data-testid="xray-en-sentence"
            className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1.5 text-[15px] leading-relaxed"
          >
            {analysis.blocks.map((block) => {
              const toneStyle = TONE_STYLES[block.tone];
              const isActive = focusedBlockIndex === block.index;
              const isDimmed =
                focusedBlockIndex !== null && focusedBlockIndex !== block.index;

              return (
                <button
                  key={block.index}
                  type="button"
                  data-testid={`xray-en-block-${block.index}`}
                  data-active={isActive ? "true" : "false"}
                  onClick={() => handleSelectBlock(block.index, true)}
                  onMouseEnter={() => setHoveredIndex(block.index)}
                  onMouseLeave={() =>
                    setHoveredIndex((prev) =>
                      prev === block.index ? null : prev
                    )
                  }
                  className={cn(
                    "inline-flex items-baseline gap-1 rounded-lg px-2 py-0.5 text-left transition-[background-color,opacity,box-shadow] duration-150 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    isActive ? toneStyle.chipActive : toneStyle.chipIdle,
                    isDimmed && "opacity-45"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-[10.5px] font-semibold tabular-nums select-none",
                      toneStyle.num
                    )}
                  >
                    {block.number}
                  </span>
                  <span className={cn(block.containsTarget && "font-semibold")}>
                    {block.enText}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Türkçe eşleşmeli cümle */}
          {analysis.turkishSentence ? (
            <div
              data-testid="xray-tr-sentence"
              className="text-[13.5px] leading-relaxed text-muted-foreground"
            >
              {analysis.turkishSegments.map((seg, segIdx) => {
                if (seg.blockIndex === null) {
                  return (
                    <span
                      key={`sep-${segIdx}`}
                      className={cn(
                        "transition-opacity duration-150",
                        focusedBlockIndex !== null && "opacity-50"
                      )}
                    >
                      {seg.text}
                    </span>
                  );
                }
                const block = analysis.blocks[seg.blockIndex];
                if (!block) return <span key={`raw-${segIdx}`}>{seg.text}</span>;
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
                    onMouseEnter={() => setHoveredIndex(block.index)}
                    onMouseLeave={() =>
                      setHoveredIndex((prev) =>
                        prev === block.index ? null : prev
                      )
                    }
                    className={cn(
                      "inline rounded-md px-[3px] py-[1px] text-left transition-[background-color,opacity,box-shadow] duration-150 touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      isActive ? toneStyle.trActive : toneStyle.trIdle,
                      isDimmed && "opacity-45"
                    )}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* EN → TR Okuma Sırası Karşılaştırması (yalnızca sıra ters/farklıysa) */}
          {analysis.hasInvertedOrder ? (
            <div
              data-testid="xray-order-map"
              className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11.5px] text-muted-foreground"
            >
              <span>Akış sırası:</span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <span className="text-muted-foreground/75">EN</span>
                {analysis.blocks.map((b, i) => (
                  <span key={`en-o-${b.index}`} className="inline-flex items-center gap-1">
                    {i > 0 ? (
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                    ) : null}
                    <span className={cn("font-semibold", TONE_STYLES[b.tone].num)}>
                      {b.number}
                    </span>
                  </span>
                ))}
              </span>
              <span aria-hidden="true" className="opacity-50">
                →
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                <span className="text-muted-foreground/75">TR</span>
                {analysis.turkishReadingOrder.map((blockNum, i) => {
                  const b = analysis.blocks[blockNum - 1];
                  return (
                    <span
                      key={`tr-o-${blockNum}-${i}`}
                      className="inline-flex items-center gap-1"
                    >
                      {i > 0 ? (
                        <span aria-hidden="true" className="opacity-40">
                          ·
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "font-semibold",
                          b ? TONE_STYLES[b.tone].num : "text-foreground"
                        )}
                      >
                        {blockNum}
                      </span>
                    </span>
                  );
                })}
              </span>
            </div>
          ) : null}
        </div>

        {/* 2. BÖLGE: Blok Blok Karşılık Listesi (sıfır iç içe kutu karmaşası) */}
        <ul
          data-testid="xray-block-list"
          className="divide-y divide-border/50 pt-1"
        >
          {analysis.blocks.map((block) => {
            const toneStyle = TONE_STYLES[block.tone];
            const isActive = focusedBlockIndex === block.index;
            const isSpeakingThis = playingBlockIndex === block.index;

            return (
              <li key={block.index} className="py-1">
                <div
                  data-testid={`xray-row-${block.index}`}
                  data-active={isActive ? "true" : "false"}
                  onMouseEnter={() => setHoveredIndex(block.index)}
                  onMouseLeave={() =>
                    setHoveredIndex((prev) =>
                      prev === block.index ? null : prev
                    )
                  }
                  className={cn(
                    "flex items-start justify-between gap-2 rounded-xl px-2 py-1.5 transition-[background-color,box-shadow] duration-150",
                    isActive
                      ? toneStyle.rowActive
                      : "hover:bg-foreground/[0.03]"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectBlock(block.index, true)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-lg"
                  >
                    <span
                      className={cn(
                        "mt-0.5 w-4 shrink-0 font-mono text-xs font-semibold tabular-nums",
                        toneStyle.num
                      )}
                    >
                      {block.number}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                        <span className="text-[13.5px] font-medium leading-snug text-foreground/95">
                          {block.enText}
                        </span>
                        <span
                          aria-hidden="true"
                          className="text-[11px] text-muted-foreground/50"
                        >
                          ·
                        </span>
                        <span className="text-[11.5px] text-muted-foreground/80">
                          {block.roleLabel}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-foreground">
                        {block.trText || "bağlam içinde örtük"}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid={`xray-speak-block-${block.index}`}
                    onClick={() => handleSpeakSingleBlock(block.index)}
                    aria-label={`${block.number}. bloğu dinle: ${block.enText}`}
                    title="Bu bloğu dinle"
                    className={cn(
                      "mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      isSpeakingThis
                        ? "bg-amber-500/18 text-amber-700 dark:text-amber-300"
                        : "text-muted-foreground/75 hover:bg-foreground/[0.07] hover:text-foreground"
                    )}
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
});
