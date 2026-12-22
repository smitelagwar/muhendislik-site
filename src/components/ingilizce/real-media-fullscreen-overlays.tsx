"use client";

import { memo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Captions,
  Expand,
  Gauge,
  List,
  Play,
  Repeat,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
  X,
} from "lucide-react";
import {
  formatMediaTimestamp,
  formatRealMediaCardTitle,
  type FullscreenVideoFitMode,
} from "@/lib/ingilizce/real-media-engine";
import {
  REAL_MEDIA_PLAYBACK_RATES,
  type RealMediaAudioSource,
  type RealMediaClip,
  type RealMediaPlaybackRate,
  type RealMediaSegment,
  type RealMediaTapMode,
} from "@/lib/ingilizce/real-media-types";
import type { WordLookupResult } from "@/lib/ingilizce/word-lookup";
import { cn } from "@/lib/utils";

export interface FullscreenCinemaOptionsSheetProps {
  open: boolean;
  onClose: () => void;
  playbackRate: RealMediaPlaybackRate;
  onSelectPlaybackRate: (rate: RealMediaPlaybackRate) => void;
  captionsEnabled: boolean;
  onToggleCaptions: () => void;
  wordHighlightEnabled: boolean;
  onToggleWordHighlight: () => void;
  tapMode: RealMediaTapMode;
  onSelectTapMode: (mode: RealMediaTapMode) => void;
  loopSegment: boolean;
  onToggleLoop: () => void;
  largeFont: boolean;
  onToggleLargeFont: () => void;
  videoFitMode: FullscreenVideoFitMode;
  onSelectVideoFitMode: (mode: FullscreenVideoFitMode) => void;
  syncOffsetMs: number;
  onAdjustSyncOffset: (deltaSec: number) => void;
  onResetSyncOffset: () => void;
  audioSource: RealMediaAudioSource;
  onSwitchAudioSource: (source: RealMediaAudioSource) => void;
  activeSegmentNumber: number;
  totalSegments: number;
  onOpenTranscript: () => void;
  prevClip: RealMediaClip | null;
  nextClip: RealMediaClip | null;
  onSelectClip: (clip: RealMediaClip) => void;
}

/**
 * YouTube tam ekran üç nokta (⋯) menüsü estetiğinde, doğrudan `cinemaStageRef`
 * içinde render edilen (yerel Fullscreen API top-layer uyumlu, 0 mobil backdrop-blur)
 * özel öğrenme seçenekleri paneli.
 */
export const FullscreenCinemaOptionsSheet = memo(
  function FullscreenCinemaOptionsSheet({
    open,
    onClose,
    playbackRate,
    onSelectPlaybackRate,
    captionsEnabled,
    onToggleCaptions,
    wordHighlightEnabled,
    onToggleWordHighlight,
    tapMode,
    onSelectTapMode,
    loopSegment,
    onToggleLoop,
    largeFont,
    onToggleLargeFont,
    videoFitMode,
    onSelectVideoFitMode,
    syncOffsetMs,
    onAdjustSyncOffset,
    onResetSyncOffset,
    audioSource,
    onSwitchAudioSource,
    activeSegmentNumber,
    totalSegments,
    onOpenTranscript,
    prevClip,
    nextClip,
    onSelectClip,
  }: FullscreenCinemaOptionsSheetProps) {
    if (!open) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tam ekran seçenekleri"
        data-testid="real-media-fs-options-sheet"
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget) onClose();
        }}
        className="absolute inset-0 z-40 flex items-end justify-center bg-black/68 sm:items-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[86dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-3xl border border-white/14 bg-zinc-950 text-white shadow-2xl sm:rounded-3xl"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
            <h3 className="text-[14.5px] font-semibold tracking-[-0.01em] text-white">
              Tam Ekran Seçenekleri
            </h3>
            <button
              type="button"
              data-testid="real-media-fs-options-close"
              onClick={onClose}
              aria-label="Seçenekleri kapat"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/18 hover:text-white touch-manipulation"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Settings Body */}
          <div className="min-h-0 flex-1 divide-y divide-white/10 overflow-y-auto px-2 py-1.5">
            {/* 1. Oynatma Hızı */}
            <div className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Gauge
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="text-[13.5px] font-medium text-white">
                  Oynatma Hızı
                </span>
              </div>
              <div
                role="group"
                aria-label="Tam ekran oynatma hızı"
                className="grid shrink-0 grid-cols-3 rounded-lg bg-white/10 p-0.5 font-mono text-[11.5px]"
              >
                {REAL_MEDIA_PLAYBACK_RATES.map((rate) => {
                  const active = playbackRate === rate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      data-testid={`fs-rate-${rate}`}
                      aria-pressed={active}
                      onClick={() => onSelectPlaybackRate(rate)}
                      className={cn(
                        "min-h-[30px] rounded-md px-2.5 font-semibold transition-colors touch-manipulation",
                        active
                          ? "bg-teal-400 text-zinc-950"
                          : "text-white/75 hover:text-white"
                      )}
                    >
                      {rate}×
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. İngilizce Altyazı (CC) */}
            <button
              type="button"
              data-testid="fs-opt-captions"
              aria-pressed={captionsEnabled}
              onClick={onToggleCaptions}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-left transition-colors hover:bg-white/[0.06] touch-manipulation"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Captions
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  İngilizce Altyazı
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-mono text-[11.5px] font-semibold",
                  captionsEnabled ? "text-teal-300" : "text-white/45"
                )}
              >
                {captionsEnabled ? "Açık" : "Kapalı"}
              </span>
            </button>

            {/* 3. Kelime Vurgusu (Milisaniye Takip) */}
            <button
              type="button"
              data-testid="fs-opt-word-highlight"
              aria-pressed={wordHighlightEnabled}
              onClick={onToggleWordHighlight}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-left transition-colors hover:bg-white/[0.06] touch-manipulation"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Sparkles
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-medium text-white">
                    Canlı Kelime Vurgusu
                  </span>
                  <span className="block truncate text-[11px] text-white/55">
                    Okunan kelimeyi milisaniyesinde vurgula
                  </span>
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-mono text-[11.5px] font-semibold",
                  wordHighlightEnabled ? "text-teal-300" : "text-white/45"
                )}
              >
                {wordHighlightEnabled ? "Açık" : "Kapalı"}
              </span>
            </button>

            {/* 4. Kelimeye Dokunma Modu (Kelimeye Atla / Sözlük Bak) */}
            <div className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <BookOpen
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  Kelimeye Dokunma
                </span>
              </div>
              <div
                role="group"
                aria-label="Tam ekran kelimeye dokunma modu"
                className="grid shrink-0 grid-cols-2 rounded-lg bg-white/10 p-0.5 text-[11.5px]"
              >
                <button
                  type="button"
                  data-testid="fs-tap-mode-seek"
                  aria-pressed={tapMode === "seek"}
                  onClick={() => onSelectTapMode("seek")}
                  className={cn(
                    "min-h-[30px] rounded-md px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                    tapMode === "seek"
                      ? "bg-teal-400 font-semibold text-zinc-950"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  Atla
                </button>
                <button
                  type="button"
                  data-testid="fs-tap-mode-lookup"
                  aria-pressed={tapMode === "lookup"}
                  onClick={() => onSelectTapMode("lookup")}
                  className={cn(
                    "min-h-[30px] rounded-md px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                    tapMode === "lookup"
                      ? "bg-teal-400 font-semibold text-zinc-950"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  Sözlük
                </button>
              </div>
            </div>

            {/* 5. Cümle Tekrarı (Döngü) */}
            <button
              type="button"
              data-testid="fs-opt-loop"
              aria-pressed={loopSegment}
              onClick={onToggleLoop}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-left transition-colors hover:bg-white/[0.06] touch-manipulation"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Repeat
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  Aktif Cümleyi Tekrarla
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-mono text-[11.5px] font-semibold",
                  loopSegment ? "text-teal-300" : "text-white/45"
                )}
              >
                {loopSegment ? "Açık" : "Kapalı"}
              </span>
            </button>

            {/* 6. Altyazı Boyutu */}
            <button
              type="button"
              data-testid="fs-opt-font-size"
              onClick={onToggleLargeFont}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-left transition-colors hover:bg-white/[0.06] touch-manipulation"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Type
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  Altyazı Boyutu
                </span>
              </span>
              <span className="shrink-0 font-mono text-[11.5px] font-semibold text-teal-300">
                {largeFont ? "Büyük (A+)" : "Normal (A)"}
              </span>
            </button>

            {/* 7. Görüntü Oranı (Sığdır / Doldur) */}
            <div className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Expand
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  Görüntü Oranı
                </span>
              </div>
              <div
                role="group"
                aria-label="Tam ekran görüntü oranı"
                className="grid shrink-0 grid-cols-2 rounded-lg bg-white/10 p-0.5 text-[11.5px]"
              >
                <button
                  type="button"
                  data-testid="fs-fit-contain"
                  aria-pressed={videoFitMode === "contain"}
                  onClick={() => onSelectVideoFitMode("contain")}
                  className={cn(
                    "min-h-[30px] rounded-md px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                    videoFitMode === "contain"
                      ? "bg-teal-400 font-semibold text-zinc-950"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  Sığdır
                </button>
                <button
                  type="button"
                  data-testid="fs-fit-fill"
                  aria-pressed={videoFitMode === "fill"}
                  onClick={() => onSelectVideoFitMode("fill")}
                  className={cn(
                    "min-h-[30px] rounded-md px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                    videoFitMode === "fill"
                      ? "bg-teal-400 font-semibold text-zinc-950"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  Doldur
                </button>
              </div>
            </div>

            {/* 8. Tüm Cümleler ve İfadeler */}
            <button
              type="button"
              data-testid="fs-opt-open-transcript"
              onClick={onOpenTranscript}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl px-3 text-left transition-colors hover:bg-white/[0.06] touch-manipulation"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <List
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  Tüm Cümleler ve İfadeler
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-mono text-[11.5px] text-white/65 tabular-nums">
                <span>
                  {activeSegmentNumber}/{totalSegments}
                </span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>

            {/* 9. Ses Kaynağı */}
            <div className="flex items-center justify-between gap-3 px-3 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Volume2
                  className="h-4 w-4 shrink-0 text-white/65"
                  aria-hidden="true"
                />
                <span className="truncate text-[13.5px] font-medium text-white">
                  Ses Kaynağı
                </span>
              </div>
              <div
                role="group"
                aria-label="Tam ekran ses kaynağı"
                className="grid shrink-0 grid-cols-2 rounded-lg bg-white/10 p-0.5 text-[11.5px]"
              >
                <button
                  type="button"
                  data-testid="fs-source-youtube"
                  aria-pressed={audioSource === "youtube"}
                  onClick={() => onSwitchAudioSource("youtube")}
                  className={cn(
                    "min-h-[30px] rounded-md px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                    audioSource === "youtube"
                      ? "bg-teal-400 font-semibold text-zinc-950"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  Video
                </button>
                <button
                  type="button"
                  data-testid="fs-source-tts"
                  aria-pressed={audioSource === "tts"}
                  onClick={() => onSwitchAudioSource("tts")}
                  className={cn(
                    "min-h-[30px] rounded-md px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                    audioSource === "tts"
                      ? "bg-teal-400 font-semibold text-zinc-950"
                      : "text-white/75 hover:text-white"
                  )}
                >
                  Çevrimdışı
                </button>
              </div>
            </div>

            {/* 10. Senkron İnce Ayar (±50ms / ±250ms) */}
            <div className="space-y-2 px-3 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal
                    className="h-4 w-4 shrink-0 text-white/65"
                    aria-hidden="true"
                  />
                  <span className="text-[13.5px] font-medium text-white">
                    Senkron İnce Ayar
                  </span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11.5px] tabular-nums">
                  <span
                    data-testid="fs-sync-value"
                    className="font-semibold text-teal-300"
                  >
                    {syncOffsetMs > 0 ? "+" : ""}
                    {syncOffsetMs} ms
                  </span>
                  {syncOffsetMs !== 0 ? (
                    <button
                      type="button"
                      data-testid="fs-sync-reset"
                      onClick={onResetSyncOffset}
                      className="rounded-md bg-white/12 px-1.5 py-0.5 text-[10.5px] font-medium text-white/80 hover:bg-white/20"
                    >
                      Sıfırla
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-[11px] tabular-nums">
                <button
                  type="button"
                  data-testid="fs-sync-minus-250"
                  onClick={() => onAdjustSyncOffset(-0.25)}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] font-medium text-white/90 hover:bg-white/14 touch-manipulation"
                >
                  -250ms
                </button>
                <button
                  type="button"
                  data-testid="fs-sync-minus-50"
                  onClick={() => onAdjustSyncOffset(-0.05)}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] font-medium text-white/90 hover:bg-white/14 touch-manipulation"
                >
                  -50ms
                </button>
                <button
                  type="button"
                  data-testid="fs-sync-plus-50"
                  onClick={() => onAdjustSyncOffset(0.05)}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] font-medium text-white/90 hover:bg-white/14 touch-manipulation"
                >
                  +50ms
                </button>
                <button
                  type="button"
                  data-testid="fs-sync-plus-250"
                  onClick={() => onAdjustSyncOffset(0.25)}
                  className="inline-flex h-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] font-medium text-white/90 hover:bg-white/14 touch-manipulation"
                >
                  +250ms
                </button>
              </div>
            </div>

            {/* 11. Önceki / Sonraki Sahne */}
            {prevClip || nextClip ? (
              <div className="flex items-center justify-between gap-2 px-3 py-3">
                {prevClip ? (
                  <button
                    type="button"
                    data-testid="fs-prev-clip-btn"
                    onClick={() => onSelectClip(prevClip)}
                    className="inline-flex min-h-[38px] max-w-[48%] items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.06] px-3 text-[12px] font-medium text-white/90 hover:bg-white/14 touch-manipulation"
                  >
                    <ArrowLeft
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {formatRealMediaCardTitle(prevClip)}
                    </span>
                  </button>
                ) : (
                  <span />
                )}
                {nextClip ? (
                  <button
                    type="button"
                    data-testid="fs-next-clip-btn"
                    onClick={() => onSelectClip(nextClip)}
                    className="inline-flex min-h-[38px] max-w-[48%] items-center gap-1.5 rounded-xl bg-teal-400 px-3 text-[12px] font-semibold text-zinc-950 hover:bg-teal-300 touch-manipulation"
                  >
                    <span className="truncate">
                      {formatRealMediaCardTitle(nextClip)}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
);

export interface FullscreenCinemaTranscriptSheetProps {
  open: boolean;
  onClose: () => void;
  clip: RealMediaClip;
  cleanTitle: string;
  activeSegmentIndex: number;
  onSelectSegment: (segIdx: number) => void;
}

/**
 * Tam ekran içinde cümle listesine ve doğal ifadelere erişim sağlayan
 * top-layer uyumlu koyu sinema çekmecesi.
 */
export const FullscreenCinemaTranscriptSheet = memo(
  function FullscreenCinemaTranscriptSheet({
    open,
    onClose,
    clip,
    cleanTitle,
    activeSegmentIndex,
    onSelectSegment,
  }: FullscreenCinemaTranscriptSheetProps) {
    if (!open) return null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tam ekran tüm cümleler"
        data-testid="real-media-fs-transcript-sheet"
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget) onClose();
        }}
        className="absolute inset-0 z-40 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[84dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl border border-white/14 bg-zinc-950 text-white shadow-2xl sm:rounded-3xl"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-3.5">
            <div className="min-w-0">
              <h3 className="truncate text-[14.5px] font-semibold text-white">
                {cleanTitle}
              </h3>
              <p className="font-mono text-[11px] text-white/55">
                {clip.segments.length} cümle · {clip.accentLabel}
              </p>
            </div>
            <button
              type="button"
              data-testid="real-media-fs-transcript-close"
              onClick={onClose}
              aria-label="Kapat"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/85 hover:bg-white/18 touch-manipulation"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4">
            <div className="divide-y divide-white/10 rounded-2xl border border-white/12 bg-white/[0.03]">
              {clip.segments.map((seg, idx) => {
                const isCurrent = idx === activeSegmentIndex;
                const relSec = Math.max(0, seg.startSec - clip.clipStartSec);
                return (
                  <button
                    key={seg.id}
                    type="button"
                    data-testid={`fs-transcript-seg-${idx}`}
                    onClick={() => onSelectSegment(idx)}
                    className={cn(
                      "flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-white/[0.07] touch-manipulation",
                      isCurrent && "bg-teal-400/14"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums",
                        isCurrent
                          ? "bg-teal-400 font-semibold text-zinc-950"
                          : "bg-white/10 text-white/65"
                      )}
                    >
                      {formatMediaTimestamp(relSec)}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[13.5px] font-medium leading-snug text-white">
                        {seg.en}
                      </p>
                      <p className="text-[12px] leading-snug text-white/60">
                        {seg.tr}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {clip.keyExpressions.length > 0 ? (
              <div className="rounded-2xl border border-white/12 bg-white/[0.03] p-3.5">
                <h4 className="text-[12px] font-semibold text-white/90">
                  Sahnedeki Doğal İfadeler
                </h4>
                <div className="mt-2 space-y-1.5">
                  {clip.keyExpressions.map((expr) => (
                    <div key={expr.en} className="text-[12.5px] leading-snug">
                      <span className="font-semibold text-teal-300">
                        {expr.en}
                      </span>
                      <span className="mx-1.5 text-white/40">—</span>
                      <span className="text-white/70">{expr.tr}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
);

export interface FullscreenWordLookupState {
  segmentIndex: number;
  wordIndex: number;
  segment: RealMediaSegment;
  result: WordLookupResult;
}

export interface FullscreenWordLookupCardProps {
  lookup: FullscreenWordLookupState | null;
  onClose: () => void;
  onSpeakWord: (word: string) => void;
  onSeekToWord: (segIdx: number, wordIdx: number) => void;
}

/**
 * Tam ekran modunda `Sözlük` dokunma modundayken herhangi bir İngilizce kelimeye
 * tıklandığında tam ekrandan çıkmadan anında çevrimdışı Türkçe anlam, telaffuz
 * ve "Bu kelimeden oynat" sunan top-layer uyumlu koyu sinema kartı.
 */
export const FullscreenWordLookupCard = memo(function FullscreenWordLookupCard({
  lookup,
  onClose,
  onSpeakWord,
  onSeekToWord,
}: FullscreenWordLookupCardProps) {
  const [showSentenceTr, setShowSentenceTr] = useState(false);

  if (!lookup) return null;

  const { result, segment, segmentIndex, wordIndex } = lookup;
  const speakTarget = result.speakText || result.lemma || result.surface;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${result.surface} sözlük anlamı`}
      data-testid="real-media-fs-word-sheet"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          setShowSentenceTr(false);
          onClose();
        }
      }}
      className="absolute inset-0 z-40 flex items-end justify-center bg-black/58 p-3 sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[400px] overflow-hidden rounded-2xl border border-white/15 bg-zinc-950 p-4 text-white shadow-2xl"
      >
        {/* Top Word Row */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span
                data-testid="fs-word-headword"
                className="text-[18px] font-semibold tracking-[-0.02em] text-white"
              >
                {result.surface}
              </span>
              {result.isInflected &&
              result.lemma.toLowerCase() !== result.surface.toLowerCase() ? (
                <span className="text-[12.5px] text-white/60">
                  → {result.lemma}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-white/55">
              {result.track ? (
                <span className="font-semibold text-teal-300">
                  {result.track}
                </span>
              ) : null}
              {result.track && result.pos ? <span aria-hidden="true">·</span> : null}
              {result.pos ? <span>{result.pos}</span> : null}
              {result.inflectionLabel ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{result.inflectionLabel}</span>
                </>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            data-testid="real-media-fs-word-close"
            onClick={() => {
              setShowSentenceTr(false);
              onClose();
            }}
            aria-label="Sözlük kartını kapat"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/18 hover:text-white touch-manipulation"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Meaning */}
        <p
          data-testid="fs-word-meaning"
          className="mt-3 text-[15px] font-medium leading-snug text-teal-200"
        >
          {result.found && result.tr
            ? result.tr
            : "Bu bağlamda doğrudan sözlük kaydı bulunamadı."}
        </p>

        {result.alternatives.length > 0 ? (
          <p className="mt-1.5 text-[12px] leading-snug text-white/60">
            Diğer anlamlar:{" "}
            {result.alternatives.map((alt) => alt.tr).join(" · ")}
          </p>
        ) : null}

        {/* Optional On-Demand Turkish Sentence Peek */}
        {showSentenceTr ? (
          <p
            data-testid="fs-word-sentence-tr"
            className="mt-2.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[12.5px] leading-snug text-white/80"
          >
            {segment.tr}
          </p>
        ) : null}

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="fs-word-speak-btn"
            onClick={() => onSpeakWord(speakTarget)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-3 text-[12.5px] font-medium text-white hover:bg-white/16 touch-manipulation"
          >
            <Volume2 className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
            <span>Dinle</span>
          </button>

          <button
            type="button"
            data-testid="fs-word-play-from-btn"
            onClick={() => {
              setShowSentenceTr(false);
              onClose();
              onSeekToWord(segmentIndex, wordIndex);
            }}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-400 px-3.5 text-[12.5px] font-semibold text-zinc-950 hover:bg-teal-300 touch-manipulation"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>Bu Kelimeden Oynat</span>
          </button>

          <button
            type="button"
            data-testid="fs-word-peek-tr-btn"
            onClick={() => setShowSentenceTr((v) => !v)}
            className="inline-flex min-h-[38px] items-center rounded-xl border border-white/12 px-2.5 text-[11.5px] font-medium text-white/75 hover:bg-white/10 hover:text-white touch-manipulation"
          >
            {showSentenceTr ? "Çeviriyi Gizle" : "Cümle TR"}
          </button>
        </div>
      </div>
    </div>
  );
});
