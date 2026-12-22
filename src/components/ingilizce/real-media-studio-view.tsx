"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Captions,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  MoreHorizontal,
  MoreVertical,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sun,
  Type,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { REAL_MEDIA_CLIPS } from "@/lib/ingilizce/real-media-clips";
import {
  buildDiscoveryCatalogOrder,
  clampClipTime,
  computeClipDuration,
  computeClipProgressRatio,
  computeFullscreenVideoScale,
  computeRealMediaStats,
  countRealMediaByCategory,
  countRealMediaByLevel,
  createMediaSyncClock,
  evaluateLockedSegmentLoop,
  filterRealMediaCatalog,
  findActiveSegmentAndWord,
  findActiveSegmentIndex,
  formatMediaTimestamp,
  formatRealMediaCardTitle,
  getWordSeekTime,
  getYoutubePosterUrl,
  getYoutubeThumbnailUrl,
  hasReachedClipEnd,
  ingestYoutubeClockSample,
  isPortraitViewport,
  isShortLandscapeViewport,
  loadRealMediaProgress,
  mapSegmentWordIndexToLookupIndex,
  pauseMediaSyncClock,
  recordRealMediaPlayback,
  resolveFullscreenEscapeAction,
  resolveFullscreenHudVisible,
  resolveNextPlayerStatusAfterSeek,
  resolveSubtitleWordVisualState,
  resolveTtsJumpSegmentIndex,
  resolveVideoOverlayMode,
  sampleMediaSyncClock,
  seekMediaSyncClock,
  setRealMediaPlaybackRate,
  shouldAcceptPolledTime,
  shouldSeekYoutubeOnResume,
  shouldShowFullscreenCaption,
  shouldShowPortraitVideoFullscreenButton,
  subscribeRealMediaProgress,
  toggleRealMediaBookmark,
  tokenizeSegmentWords,
  type FullscreenVideoFitMode,
} from "@/lib/ingilizce/real-media-engine";
import {
  REAL_MEDIA_CATEGORY_SHORT_LABELS,
  REAL_MEDIA_PLAYBACK_RATES,
  type ActiveSyncCursor,
  type MediaSyncClockState,
  type RealMediaAudioSource,
  type RealMediaClip,
  type RealMediaFilter,
  type RealMediaLevelFilter,
  type RealMediaPlaybackRate,
  type RealMediaPlayerStatus,
  type RealMediaSegment,
  type RealMediaStatusFilter,
  type RealMediaTapMode,
} from "@/lib/ingilizce/real-media-types";
import { YoutubeAudioController } from "@/lib/ingilizce/youtube-audio-player";
import { lookupEnglishWord } from "@/lib/ingilizce/word-lookup";
import {
  speakText,
  stopSpeech,
  unlockAudioPlayback,
} from "@/lib/ingilizce/speech";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import {
  FullscreenCinemaOptionsSheet,
  FullscreenCinemaTranscriptSheet,
  FullscreenWordLookupCard,
  type FullscreenWordLookupState,
} from "./real-media-fullscreen-overlays";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import { InteractiveSentence, useWordLookup } from "./word-lookup-popover";

export interface RealMediaStudioViewProps {
  settings: EnglishSettings;
  settingsOpen?: boolean;
  isTabActive?: boolean;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onOpenSettings: () => void;
  onPlayerViewChange?: (active: boolean) => void;
  onFullscreenChange?: (fullscreen: boolean) => void;
}

const CATALOG_PAGE_SIZE = 24;
const DISCOVERY_CLIPS = buildDiscoveryCatalogOrder(REAL_MEDIA_CLIPS);

const FILTER_OPTIONS: readonly { id: RealMediaFilter; label: string }[] = [
  { id: "ALL", label: "Tümü" },
  { id: "movie", label: REAL_MEDIA_CATEGORY_SHORT_LABELS.movie },
  { id: "series", label: REAL_MEDIA_CATEGORY_SHORT_LABELS.series },
  { id: "animation", label: REAL_MEDIA_CATEGORY_SHORT_LABELS.animation },
  { id: "news", label: REAL_MEDIA_CATEGORY_SHORT_LABELS.news },
  { id: "talk", label: REAL_MEDIA_CATEGORY_SHORT_LABELS.talk },
];

const LEVEL_FILTER_OPTIONS: readonly {
  id: RealMediaLevelFilter;
  label: string;
}[] = [
  { id: "ALL", label: "Tüm Seviyeler" },
  { id: "A2", label: "A2" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

const STATUS_FILTER_OPTIONS: readonly {
  id: RealMediaStatusFilter;
  label: string;
}[] = [
  { id: "ALL", label: "Hepsi" },
  { id: "listened", label: "Dinlenenler" },
  { id: "bookmarked", label: "Kayıtlılar" },
];

const CATEGORY_FALLBACK_TONE: Record<RealMediaClip["category"], string> = {
  movie: "from-zinc-900 via-stone-800 to-zinc-950",
  series: "from-slate-900 via-zinc-800 to-slate-950",
  animation: "from-teal-950 via-slate-900 to-zinc-950",
  news: "from-zinc-900 via-slate-800 to-neutral-950",
  talk: "from-neutral-900 via-zinc-800 to-stone-950",
};

interface RealMediaThumbProps {
  clip: RealMediaClip;
  durationSec: number;
  className?: string;
  showPlayOverlay?: boolean;
  showDesktopBadges?: boolean;
  completed?: boolean;
  bookmarkCount?: number;
}

const RealMediaThumb = memo(function RealMediaThumb({
  clip,
  durationSec,
  className,
  showPlayOverlay = false,
  showDesktopBadges = false,
  completed = false,
  bookmarkCount = 0,
}: RealMediaThumbProps) {
  const [failedYoutubeId, setFailedYoutubeId] = useState<string | null>(null);
  const imgFailed = failedYoutubeId === clip.youtubeId;

  const monogram = useMemo(() => {
    const clean = clip.sourceName.replace(/[^A-Za-z0-9 ]/g, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase() || "RM";
  }, [clip.sourceName]);

  return (
    <div
      className={cn(
        "relative aspect-video overflow-hidden bg-zinc-900 select-none",
        className
      )}
    >
      {!imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={getYoutubeThumbnailUrl(clip.youtubeId)}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailedYoutubeId(clip.youtubeId)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.035]"
        />
      ) : (
        <div
          className={cn(
            "flex h-full w-full items-center justify-center bg-gradient-to-br",
            CATEGORY_FALLBACK_TONE[clip.category]
          )}
        >
          <span className="font-mono text-[18px] font-semibold tracking-[0.14em] text-white/35">
            {monogram}
          </span>
        </div>
      )}

      {/* Subtle bottom scrim for crisp duration readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
      />

      {showPlayOverlay ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/30"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-zinc-950 shadow-sm">
            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </span>
        </span>
      ) : null}

      {showDesktopBadges ? (
        <>
          <span className="pointer-events-none absolute top-2 left-2 hidden rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.04em] text-white sm:inline-block">
            {clip.level}
          </span>
          {completed || bookmarkCount > 0 ? (
            <div className="pointer-events-none absolute top-2 right-2 hidden items-center gap-1 sm:flex">
              {bookmarkCount > 0 ? (
                <span
                  aria-label={`${bookmarkCount} kayıtlı cümle`}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-amber-300"
                >
                  <Bookmark className="h-2.5 w-2.5 fill-current" />
                </span>
              ) : null}
              {completed ? (
                <span
                  aria-label="Tamamlandı"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-white"
                >
                  <Check className="h-3 w-3" />
                </span>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-white tabular-nums">
        {formatMediaTimestamp(durationSec)}
      </span>
    </div>
  );
});

interface FocusedCinemaSubtitleProps {
  segment: RealMediaSegment;
  index: number;
  activeWordIndex: number;
  passedUntilWordIndex: number;
  tapMode: RealMediaTapMode;
  showTranslation: boolean;
  largeFont: boolean;
  ttsSpeakingThisRow: boolean;
  onSeekToWord: (segmentIndex: number, wordIndex: number) => void;
  onPauseForLookup: () => void;
}

/**
 * Tek sayfalık sıfır kaydırmalı sinema sahnesi için odaklanmış aktif altyazı bileşeni.
 * Cümle geçişlerinde sayfayı asla aşağı kaydırmadan 0 ms kelime vurgusu ve çeviri sunar.
 */
const FocusedCinemaSubtitle = memo(function FocusedCinemaSubtitle({
  segment,
  index,
  activeWordIndex,
  passedUntilWordIndex,
  tapMode,
  showTranslation,
  largeFont,
  ttsSpeakingThisRow,
  onSeekToWord,
  onPauseForLookup,
}: FocusedCinemaSubtitleProps) {
  const tokens = useMemo(() => tokenizeSegmentWords(segment.en), [segment.en]);

  const ttsProgress = useSentenceSpeechProgress({
    trackingId: `real-media-tts-${segment.id}`,
    text: segment.en,
    enabled: ttsSpeakingThisRow,
  });

  const effectiveWordIndex = ttsSpeakingThisRow
    ? ttsProgress.activeWordIndex
    : activeWordIndex >= 0
      ? activeWordIndex
      : null;

  const lookupWordIndex = ttsSpeakingThisRow
    ? ttsProgress.activeWordIndex
    : activeWordIndex >= 0
      ? mapSegmentWordIndexToLookupIndex(segment.en, activeWordIndex)
      : null;

  return (
    <div
      data-testid={`real-media-segment-${index}`}
      data-active="true"
      className="flex flex-col justify-center space-y-2 sm:space-y-2.5"
    >
      <div
        className={cn(
          "font-medium tracking-[-0.014em] text-foreground",
          largeFont
            ? "text-[19px] leading-[1.48] sm:text-[22px] lg:text-[25px]"
            : "text-[16.5px] leading-[1.52] sm:text-[19.5px] lg:text-[22px]"
        )}
      >
        {tapMode === "lookup" ? (
          <div onPointerDownCapture={onPauseForLookup}>
            <InteractiveSentence
              sentence={segment.en}
              turkishSentence={segment.tr}
              accent="en-US"
              rate={1}
              scopeKey={`rm-${segment.id}`}
              readingMode="color-sync"
              activeWordIndex={lookupWordIndex}
              readingSpeedMode="normal"
            />
          </div>
        ) : (
          <p className="select-text">
            {tokens.map((tok, tIdx) => {
              if (!tok.isWord) {
                return <span key={`${segment.id}-p-${tIdx}`}>{tok.raw}</span>;
              }
              const isSpoken =
                effectiveWordIndex !== null &&
                tok.wordIndex === effectiveWordIndex;
              const isPassed =
                effectiveWordIndex !== null
                  ? tok.wordIndex < effectiveWordIndex
                  : passedUntilWordIndex >= 0 &&
                    tok.wordIndex <= passedUntilWordIndex;
              return (
                <button
                  key={`${segment.id}-w-${tok.wordIndex}`}
                  type="button"
                  data-testid={`rm-word-${index}-${tok.wordIndex}`}
                  data-word-state={
                    isSpoken ? "active" : isPassed ? "passed" : "upcoming"
                  }
                  onClick={() => onSeekToWord(index, tok.wordIndex)}
                  className={cn(
                    "inline cursor-pointer rounded-md -mx-[1.5px] px-[2px] font-sans font-medium hover:bg-teal-500/12 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-ring dark:hover:bg-teal-400/15 dark:hover:text-teal-200",
                    isSpoken
                      ? "bg-teal-600/20 font-semibold text-teal-900 dark:bg-teal-400/25 dark:text-teal-100"
                      : isPassed
                        ? "text-foreground/68"
                        : "text-foreground"
                  )}
                >
                  {tok.raw}
                </button>
              );
            })}
          </p>
        )}
      </div>

      {showTranslation ? (
        <p
          className={cn(
            "leading-snug text-muted-foreground",
            largeFont
              ? "text-[14px] sm:text-[15.5px] lg:text-[16.5px]"
              : "text-[13px] sm:text-[14.5px] lg:text-[15.5px]"
          )}
        >
          {segment.tr}
        </p>
      ) : null}

      {segment.noteTr ? (
        <p className="line-clamp-2 border-l-2 border-teal-600/35 pl-2.5 text-[11.5px] leading-snug text-teal-800/90 sm:text-[12.5px] dark:border-teal-400/35 dark:text-teal-300/90">
          {segment.noteTr}
        </p>
      ) : null}
    </div>
  );
});

interface FullscreenCinemaCaptionProps {
  segment: RealMediaSegment;
  index: number;
  activeWordIndex: number;
  passedUntilWordIndex: number;
  largeFont: boolean;
  wordHighlightEnabled: boolean;
  tapMode: RealMediaTapMode;
  ttsSpeakingThisRow: boolean;
  hudVisible: boolean;
  isShortLandscape: boolean;
  isPortraitFs: boolean;
  onSeekToWord: (segIdx: number, wordIdx: number) => void;
  onLookupWord: (segIdx: number, wordIdx: number, rawWord: string) => void;
}

/**
 * Tam ekran modunda YouTube altyazı estetiğinde YALNIZCA İngilizce altyazı gösterir;
 * YouTube'dan farkı, 60 FPS faz kilitli saatle o an okunan kelimeyi 0 ms gecikmeyle
 * milisaniye hassasiyetinde vurgulaması ve kelimeye tıklayıp atlama / sözlük bakma sunmasıdır.
 */
const FullscreenCinemaCaption = memo(function FullscreenCinemaCaption({
  segment,
  index,
  activeWordIndex,
  passedUntilWordIndex,
  largeFont,
  wordHighlightEnabled,
  tapMode,
  ttsSpeakingThisRow,
  hudVisible,
  isShortLandscape,
  isPortraitFs,
  onSeekToWord,
  onLookupWord,
}: FullscreenCinemaCaptionProps) {
  const ttsProgress = useSentenceSpeechProgress({
    trackingId: `real-media-tts-${segment.id}`,
    text: segment.en,
    enabled: ttsSpeakingThisRow,
  });
  const tokens = useMemo(() => tokenizeSegmentWords(segment.en), [segment.en]);

  let effectiveActiveWordIdx = activeWordIndex;
  let effectivePassedUntilIdx = passedUntilWordIndex;
  if (ttsSpeakingThisRow) {
    if (ttsProgress.activeWordIndex !== null) {
      effectiveActiveWordIdx = ttsProgress.activeWordIndex;
      effectivePassedUntilIdx = Math.max(-1, ttsProgress.activeWordIndex - 1);
    } else {
      effectiveActiveWordIdx = -1;
      effectivePassedUntilIdx = -1;
    }
  }

  return (
    <div
      data-testid="real-media-fs-subtitle"
      data-segment-index={index}
      data-word-highlight={wordHighlightEnabled ? "on" : "off"}
      aria-live="off"
      className={cn(
        "pointer-events-none absolute inset-x-3 z-30 flex justify-center sm:inset-x-6",
        isPortraitFs
          ? "top-[calc(50%+min(50dvh,50vw*9/16)+14px)]"
          : cn(
              "transition-[bottom] duration-200 ease-out",
              hudVisible
                ? isShortLandscape
                  ? "bottom-[5rem]"
                  : "bottom-[5.65rem] sm:bottom-[6.15rem]"
                : isShortLandscape
                  ? "bottom-3"
                  : "bottom-[max(0.85rem,env(safe-area-inset-bottom))] sm:bottom-6"
            )
      )}
    >
      <p
        className={cn(
          "pointer-events-auto max-w-[min(92vw,800px)] rounded-lg bg-black/82 px-3.5 py-1.5 text-center font-sans font-medium tracking-[-0.01em] text-white shadow-[0_6px_24px_rgba(0,0,0,0.45)] [text-shadow:0_1px_2px_rgba(0,0,0,0.92)] sm:px-5 sm:py-2",
          largeFont
            ? "text-[clamp(16.5px,3vw,30px)] leading-[1.36]"
            : "text-[clamp(14.5px,2.45vw,25px)] leading-[1.36]"
        )}
      >
        {tokens.map((tok, tIdx) => {
          if (!tok.isWord) {
            return <span key={`fs-p-${tIdx}`}>{tok.raw}</span>;
          }
          const wordState = resolveSubtitleWordVisualState(
            tok.wordIndex,
            effectiveActiveWordIdx,
            effectivePassedUntilIdx
          );
          return (
            <button
              key={`fs-w-${tok.wordIndex}`}
              type="button"
              data-testid={`real-media-fs-word-${tok.wordIndex}`}
              data-word-state={wordHighlightEnabled ? wordState : "plain"}
              onClick={(e) => {
                e.stopPropagation();
                if (tapMode === "lookup") {
                  onLookupWord(index, tok.wordIndex, tok.raw);
                } else {
                  onSeekToWord(index, tok.wordIndex);
                }
              }}
              className={cn(
                "inline cursor-pointer transition-none focus-visible:outline-2 focus-visible:outline-teal-300 touch-manipulation",
                !wordHighlightEnabled
                  ? "text-white hover:text-teal-200"
                  : wordState === "active"
                    ? "rounded-[5px] bg-teal-400 px-[4px] -mx-[2px] font-semibold text-zinc-950 [text-shadow:none]"
                    : wordState === "passed"
                      ? "text-white/58 hover:text-white"
                      : "text-white hover:text-teal-200"
              )}
            >
              {tok.raw}
            </button>
          );
        })}
      </p>
    </div>
  );
});

export const RealMediaStudioView = memo(function RealMediaStudioView({
  settings,
  settingsOpen = false,
  isTabActive = true,
  resolvedTheme,
  onToggleTheme,
  onBackToHome,
  onOpenSettings,
  onPlayerViewChange,
  onFullscreenChange,
}: RealMediaStudioViewProps) {
  const [viewMode, setViewMode] = useState<"catalog" | "player">("catalog");
  const [categoryFilter, setCategoryFilter] = useState<RealMediaFilter>("ALL");
  const [levelFilter, setLevelFilter] = useState<RealMediaLevelFilter>("ALL");
  const [statusFilter, setStatusFilter] =
    useState<RealMediaStatusFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(CATALOG_PAGE_SIZE);
  const [activeClipId, setActiveClipId] = useState<string>(() => {
    const saved = loadRealMediaProgress().lastClipId;
    if (saved && REAL_MEDIA_CLIPS.some((c) => c.id === saved)) return saved;
    return REAL_MEDIA_CLIPS[0].id;
  });
  const [progress, setProgress] = useState(() => loadRealMediaProgress());
  const [playbackRate, setPlaybackRate] = useState<RealMediaPlaybackRate>(
    () => loadRealMediaProgress().playbackRate
  );
  const [audioSource, setAudioSource] =
    useState<RealMediaAudioSource>("youtube");
  const [status, setStatus] = useState<RealMediaPlayerStatus>("idle");
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);
  const [hasRenderedVideoFrame, setHasRenderedVideoFrame] = useState(false);
  const [ttsEnded, setTtsEnded] = useState(false);
  const [failedPosterYoutubeId, setFailedPosterYoutubeId] = useState<
    string | null
  >(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stallNotice, setStallNotice] = useState<string | null>(null);
  const [syncCursor, setSyncCursor] = useState<ActiveSyncCursor>({
    segmentIndex: 0,
    wordIndex: -1,
    passedUntilWordIndex: -1,
  });
  const [syncOffsetSec, setSyncOffsetSec] = useState<number>(0);
  const [loopSegment, setLoopSegment] = useState(false);
  const [tapMode, setTapMode] = useState<RealMediaTapMode>("seek");
  const [showTranslation, setShowTranslation] = useState(true);
  const [largeFont, setLargeFont] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [transcriptSheetOpen, setTranscriptSheetOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [ttsSpeakingIdx, setTtsSpeakingIdx] = useState<number | null>(null);
  const [ytMountNonce, setYtMountNonce] = useState(0);
  const wordLookup = useWordLookup();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fsHudRevealed, setFsHudRevealed] = useState(true);
  const [fsCaptionsEnabled, setFsCaptionsEnabled] = useState(true);
  const [fsWordHighlightEnabled, setFsWordHighlightEnabled] = useState(true);
  const [fsVideoFitMode, setFsVideoFitMode] =
    useState<FullscreenVideoFitMode>("contain");
  const [fsOptionsOpen, setFsOptionsOpen] = useState(false);
  const [fsTranscriptOpen, setFsTranscriptOpen] = useState(false);
  const [fsWordLookup, setFsWordLookup] =
    useState<FullscreenWordLookupState | null>(null);
  const [viewportSize, setViewportSize] = useState(() =>
    typeof window !== "undefined"
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 800 }
  );
  const isShortLandscape = isShortLandscapeViewport(
    viewportSize.width,
    viewportSize.height
  );
  const isPortrait = isPortraitViewport(
    viewportSize.width,
    viewportSize.height
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const cinemaStageRef = useRef<HTMLDivElement | null>(null);
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const fsHudTimerRef = useRef<number | null>(null);
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const scrubThumbRef = useRef<HTMLSpanElement | null>(null);
  const elapsedTextRef = useRef<HTMLSpanElement | null>(null);
  const scrubberSliderRef = useRef<HTMLDivElement | null>(null);
  const lastWholeRelSecRef = useRef<number>(-1);
  const controllerRef = useRef<YoutubeAudioController | null>(null);
  const mountedRef = useRef(true);
  const playbackRateRef = useRef<RealMediaPlaybackRate>(playbackRate);
  const loopSegmentRef = useRef<boolean>(loopSegment);
  const syncOffsetSecRef = useRef<number>(syncOffsetSec);
  const currentSecRef = useRef<number>(REAL_MEDIA_CLIPS[0].clipStartSec);
  const clockRef = useRef<MediaSyncClockState>(
    createMediaSyncClock(REAL_MEDIA_CLIPS[0].clipStartSec, 0)
  );
  const lockedLoopSegIdxRef = useRef<number>(0);
  const ttsRunRef = useRef(0);
  const clipCompletedRef = useRef(false);
  const lastRecordedSecRef = useRef(0);
  const lastAcceptedSecRef = useRef(REAL_MEDIA_CLIPS[0].clipStartSec);
  const isTransitioningRef = useRef(false);
  const seekGuardUntilRef = useRef(0);
  const seekTargetRef = useRef<number | null>(null);
  const isDraggingScrubberRef = useRef(false);
  const preClipRescueCountRef = useRef(0);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    loopSegmentRef.current = loopSegment;
  }, [loopSegment]);

  const activeClip: RealMediaClip = useMemo(
    () =>
      REAL_MEDIA_CLIPS.find((c) => c.id === activeClipId) ??
      REAL_MEDIA_CLIPS[0],
    [activeClipId]
  );

  const filteredClips = useMemo(
    () =>
      filterRealMediaCatalog(
        DISCOVERY_CLIPS,
        {
          category: categoryFilter,
          level: levelFilter,
          status: statusFilter,
          query: searchQuery,
        },
        progress
      ),
    [categoryFilter, levelFilter, progress, searchQuery, statusFilter]
  );

  const visibleClips = useMemo(
    () => filteredClips.slice(0, visibleCount),
    [filteredClips, visibleCount]
  );

  const hasActiveCatalogFilters =
    categoryFilter !== "ALL" ||
    levelFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    searchQuery.trim().length > 0;

  const handleResetCatalogFilters = useCallback(() => {
    setCategoryFilter("ALL");
    setLevelFilter("ALL");
    setStatusFilter("ALL");
    setSearchQuery("");
    setVisibleCount(CATALOG_PAGE_SIZE);
  }, []);

  const categoryCounts = useMemo(
    () => countRealMediaByCategory(REAL_MEDIA_CLIPS),
    []
  );

  const levelCounts = useMemo(
    () => countRealMediaByLevel(REAL_MEDIA_CLIPS),
    []
  );

  const stats = useMemo(
    () => computeRealMediaStats(progress, REAL_MEDIA_CLIPS),
    [progress]
  );

  const resumeClip = useMemo(() => {
    const lastId = progress.lastClipId;
    if (!lastId) return null;
    const rec = progress.records[lastId];
    if (!rec || (rec.playCount === 0 && !rec.completed && rec.bookmarkedSegmentIds.length === 0)) {
      return null;
    }
    return REAL_MEDIA_CLIPS.find((c) => c.id === lastId) ?? null;
  }, [progress.lastClipId, progress.records]);

  const activeClipRecord = progress.records[activeClip.id];
  const bookmarkedSet = useMemo(
    () => new Set(activeClipRecord?.bookmarkedSegmentIds ?? []),
    [activeClipRecord?.bookmarkedSegmentIds]
  );

  const updateScrubberDom = useCallback(
    (ratio: number, relSec: number, forceText = false) => {
      const clampedRatio = Math.max(0, Math.min(1, ratio));
      if (scrubFillRef.current) {
        scrubFillRef.current.style.transform = `scaleX(${clampedRatio})`;
      }
      if (scrubThumbRef.current) {
        scrubThumbRef.current.style.left = `${clampedRatio * 100}%`;
      }
      const wholeSec = Math.max(0, Math.floor(relSec));
      if (
        forceText ||
        wholeSec !== lastWholeRelSecRef.current ||
        !elapsedTextRef.current?.textContent
      ) {
        lastWholeRelSecRef.current = wholeSec;
        if (elapsedTextRef.current) {
          elapsedTextRef.current.textContent = formatMediaTimestamp(wholeSec);
        }
        if (scrubberSliderRef.current) {
          scrubberSliderRef.current.setAttribute(
            "aria-valuenow",
            String(wholeSec)
          );
        }
      }
    },
    []
  );

  const applyVisualPosition = useCallback(
    (sec: number, trackWords: boolean, forceText = false) => {
      currentSecRef.current = sec;
      if (!isDraggingScrubberRef.current) {
        updateScrubberDom(
          computeClipProgressRatio(activeClip, sec),
          Math.max(0, sec - activeClip.clipStartSec),
          forceText
        );
      }
      const next = findActiveSegmentAndWord(
        activeClip.segments,
        sec + syncOffsetSecRef.current,
        trackWords
      );
      setSyncCursor((prev) =>
        prev.segmentIndex === next.segmentIndex &&
        prev.wordIndex === next.wordIndex &&
        prev.passedUntilWordIndex === next.passedUntilWordIndex
          ? prev
          : next
      );
    },
    [activeClip, updateScrubberDom]
  );

  const setFineSyncOffset = useCallback(
    (updater: number | ((prev: number) => number)) => {
      setSyncOffsetSec((prev) => {
        const nextRaw = typeof updater === "function" ? updater(prev) : updater;
        const next = Number(Math.max(-5, Math.min(5, nextRaw)).toFixed(2));
        syncOffsetSecRef.current = next;
        if (audioSource === "youtube") {
          const trackWords =
            status === "playing" ||
            status === "paused" ||
            status === "buffering";
          const cursor = findActiveSegmentAndWord(
            activeClip.segments,
            currentSecRef.current + next,
            trackWords
          );
          setSyncCursor((curr) =>
            curr.segmentIndex === cursor.segmentIndex &&
            curr.wordIndex === cursor.wordIndex &&
            curr.passedUntilWordIndex === cursor.passedUntilWordIndex
              ? curr
              : cursor
          );
        }
        return next;
      });
    },
    [activeClip.segments, audioSource, status]
  );

  // Synchronize scrubber DOM immediately before paint when entering player view, toggling fullscreen, or switching clip
  useLayoutEffect(() => {
    if (viewMode !== "player") return;
    const sec = currentSecRef.current;
    updateScrubberDom(
      computeClipProgressRatio(activeClip, sec),
      Math.max(0, sec - activeClip.clipStartSec),
      true
    );
  }, [activeClip, isFullscreen, updateScrubberDom, viewMode]);

  const activeSegmentIdx =
    audioSource === "tts" && ttsSpeakingIdx !== null
      ? ttsSpeakingIdx
      : syncCursor.segmentIndex;

  const activeWordIdx = audioSource === "tts" ? -1 : syncCursor.wordIndex;
  const passedUntilWordIdx =
    audioSource === "tts" ? -1 : syncCursor.passedUntilWordIndex;

  const stopTtsReader = useCallback(() => {
    ttsRunRef.current += 1;
    stopSpeech();
    setTtsSpeakingIdx(null);
  }, []);

  const startTtsFromSegment = useCallback(
    (startIndex: number) => {
      unlockAudioPlayback();
      controllerRef.current?.pause();
      clockRef.current = pauseMediaSyncClock(
        clockRef.current,
        performance.now()
      );
      setAudioSource("tts");
      setHasStartedPlayback(true);
      setTtsEnded(false);
      setStallNotice(null);

      const safeStart = Math.min(
        activeClip.segments.length - 1,
        Math.max(0, startIndex)
      );
      lockedLoopSegIdxRef.current = safeStart;

      const runId = ttsRunRef.current + 1;
      ttsRunRef.current = runId;
      stopSpeech();

      recordRealMediaPlayback(
        activeClip.id,
        activeClip.segments[safeStart]?.startSec ?? activeClip.clipStartSec,
        { incrementPlay: true }
      );

      void (async () => {
        let i = safeStart;
        while (i < activeClip.segments.length) {
          if (!mountedRef.current || ttsRunRef.current !== runId) return;
          const seg = activeClip.segments[i];
          setTtsSpeakingIdx(i);
          applyVisualPosition(seg.startSec, false);
          lastAcceptedSecRef.current = seg.startSec;

          const ttsRate =
            playbackRateRef.current === 0.75
              ? 0.78
              : playbackRateRef.current === 1.25
                ? 1.16
                : 1;

          const startedAt = Date.now();
          const ok = await new Promise<boolean>((resolve) => {
            let settled = false;
            const finish = (v: boolean) => {
              if (settled) return;
              settled = true;
              resolve(v);
            };
            const started = speakText(seg.en, {
              accent: "en-US",
              engine: settings.ttsEngine,
              rate: ttsRate,
              delivery: "natural",
              trackingId: `real-media-tts-${seg.id}`,
              onEnd: () => finish(true),
              onCancel: () => finish(false),
              onError: () => {
                toast.error("Çevrimdışı ses oynatılamadı.");
                finish(false);
              },
            });
            if (!started) finish(false);
          });

          if (!ok || !mountedRef.current || ttsRunRef.current !== runId) return;

          // Tarayıcıda hiç yerleşik TTS sesi yoksa SpeechSynthesis 0ms içinde onEnd ateşleyebilir;
          // sessizce tüm cümleleri atlayıp kesiti "tamamlandı" işaretlemesini önle.
          if (Date.now() - startedAt < 80) {
            setTtsSpeakingIdx(null);
            toast.info(
              "Bu tarayıcıda yerleşik İngilizce TTS sesi hazır değil. YouTube Ses'i kullanabilir veya Ayarlar'dan çevrimdışı ses indirebilirsin."
            );
            return;
          }

          if (loopSegmentRef.current) {
            // Tekrar modu açıksa kilitli cümleyi baştan oku
            i = Math.min(
              activeClip.segments.length - 1,
              Math.max(0, lockedLoopSegIdxRef.current)
            );
          } else {
            i += 1;
          }
        }

        if (mountedRef.current && ttsRunRef.current === runId) {
          setTtsSpeakingIdx(null);
          setTtsEnded(true);
          applyVisualPosition(activeClip.clipEndSec, false, true);
          if (!clipCompletedRef.current) {
            clipCompletedRef.current = true;
            recordRealMediaPlayback(activeClip.id, activeClip.clipEndSec, {
              completed: true,
            });
          }
        }
      })();
    },
    [
      activeClip.clipEndSec,
      activeClip.clipStartSec,
      activeClip.id,
      activeClip.segments,
      applyVisualPosition,
      settings.ttsEngine,
    ]
  );

  // Subscribe to progress updates & cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    const unsub = subscribeRealMediaProgress(() => {
      setProgress(loadRealMediaProgress());
    });
    return () => {
      mountedRef.current = false;
      unsub();
      ttsRunRef.current += 1;
      stopSpeech();
      controllerRef.current?.destroy();
      controllerRef.current = null;
    };
  }, []);

  // Notify parent layout shell to lock outer scrolling when inside the cinema player view
  useEffect(() => {
    onPlayerViewChange?.(viewMode === "player");
    return () => {
      onPlayerViewChange?.(false);
    };
  }, [onPlayerViewChange, viewMode]);

  // Track viewport dimensions for portrait video trigger, short phone-landscape 2-col layout, and Fit/Fill scaling
  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateViewportSize = () => {
      setViewportSize((prev) =>
        prev.width === window.innerWidth && prev.height === window.innerHeight
          ? prev
          : { width: window.innerWidth, height: window.innerHeight }
      );
    };
    updateViewportSize();
    window.addEventListener("resize", updateViewportSize, { passive: true });
    window.addEventListener("orientationchange", updateViewportSize, {
      passive: true,
    });
    return () => {
      window.removeEventListener("resize", updateViewportSize);
      window.removeEventListener("orientationchange", updateViewportSize);
    };
  }, []);

  const revealFsHud = useCallback((durationMs = 2600) => {
    setFsHudRevealed(true);
    if (fsHudTimerRef.current !== null) {
      window.clearTimeout(fsHudTimerRef.current);
    }
    fsHudTimerRef.current = window.setTimeout(() => {
      fsHudTimerRef.current = null;
      setFsHudRevealed(false);
    }, durationMs);
  }, []);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    setFsOptionsOpen(false);
    setFsTranscriptOpen(false);
    setFsWordLookup(null);
    if (fsHudTimerRef.current !== null) {
      window.clearTimeout(fsHudTimerRef.current);
      fsHudTimerRef.current = null;
    }
    if (typeof document !== "undefined") {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (doc.fullscreenElement && typeof doc.exitFullscreen === "function") {
        void doc.exitFullscreen().catch(() => {});
      } else if (
        doc.webkitFullscreenElement &&
        typeof doc.webkitExitFullscreen === "function"
      ) {
        try {
          void Promise.resolve(doc.webkitExitFullscreen()).catch(() => {});
        } catch {
          // ignore
        }
      }
    }
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        unlock?: () => void;
      };
      orientation?.unlock?.();
    } catch {
      // ignore unsupported orientation unlock
    }
  }, []);

  const enterFullscreen = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    setOptionsOpen(false);
    setTranscriptSheetOpen(false);
    setIsFullscreen(true);
    revealFsHud(2800);

    const host = cinemaStageRef.current as
      | (HTMLDivElement & {
          webkitRequestFullscreen?: () => Promise<void> | void;
        })
      | null;
    if (host) {
      try {
        if (typeof host.requestFullscreen === "function") {
          void host.requestFullscreen().catch(() => {});
        } else if (typeof host.webkitRequestFullscreen === "function") {
          void Promise.resolve(host.webkitRequestFullscreen()).catch(() => {});
        }
      } catch {
        // Fallback to seamless full-viewport CSS cinema mode
      }
    }

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(pointer: coarse)").matches
    ) {
      try {
        const orientation = screen.orientation as ScreenOrientation & {
          lock?: (mode: string) => Promise<void>;
        };
        void orientation?.lock?.("landscape").catch(() => {});
      } catch {
        // ignore unsupported orientation lock
      }
    }
  }, [revealFsHud, settings.haptics]);

  const handleToggleFullscreen = useCallback(() => {
    if (isFullscreen) {
      triggerHaptic("tap", settings.haptics);
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen, isFullscreen, settings.haptics]);

  // Keep React fullscreen state synchronized if browser native fullscreen exits via system Esc/Back
  useEffect(() => {
    if (typeof document === "undefined") return;
    let enteredNative = false;
    const onFsChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const activeEl = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
      if (activeEl) {
        enteredNative = true;
      } else if (enteredNative) {
        enteredNative = false;
        setIsFullscreen(false);
        setFsOptionsOpen(false);
        setFsTranscriptOpen(false);
        setFsWordLookup(null);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, []);

  // Automatically exit fullscreen if leaving player view, switching tabs, or opening settings
  useEffect(() => {
    if (viewMode !== "player" || !isTabActive || settingsOpen) {
      if (isFullscreen) {
        exitFullscreen();
      }
    }
  }, [exitFullscreen, isFullscreen, isTabActive, settingsOpen, viewMode]);

  // Notify parent shell (DeckList -> EnglishWorkspace) so MobileBottomNav & KeepAlive containment lift cleanly
  useEffect(() => {
    onFullscreenChange?.(viewMode === "player" && isFullscreen);
    return () => {
      onFullscreenChange?.(false);
    };
  }, [isFullscreen, onFullscreenChange, viewMode]);

  useEffect(() => {
    return () => {
      if (fsHudTimerRef.current !== null) {
        window.clearTimeout(fsHudTimerRef.current);
      }
    };
  }, []);

  const posterImgFailed = failedPosterYoutubeId === activeClip.youtubeId;

  // Close drawers/sheets on Escape
  useEffect(() => {
    if ((!optionsOpen && !transcriptSheetOpen) || !isTabActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOptionsOpen(false);
        setTranscriptSheetOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isTabActive, optionsOpen, transcriptSheetOpen]);

  // KeepAlive sekmesi arka plana geçtiğinde (başka sekmeye veya Çalışma ekranına geçişte)
  // arka planda çalan YouTube akışını ve TTS okumasını anında duraklat.
  useEffect(() => {
    if (isTabActive) return;
    stopTtsReader();
    const ctrl = controllerRef.current;
    if (ctrl && ctrl.isReady()) {
      ctrl.pause();
    }
    clockRef.current = pauseMediaSyncClock(clockRef.current, performance.now());
    setStatus((prev) =>
      prev === "playing" || prev === "buffering" ? "paused" : prev
    );
  }, [isTabActive, stopTtsReader]);

  // Mount or cue YouTube audio controller whenever entering player mode, switching clip, or retrying.
  // NOTA: playbackRate bu bağımlılık listesinde BİLİNÇLİ OLARAK YOKTUR — hız değiştirmek sesi asla kesmez!
  useEffect(() => {
    if (viewMode !== "player") {
      controllerRef.current?.destroy();
      controllerRef.current = null;
      stopTtsReader();
      return;
    }

    isTransitioningRef.current = true;
    clipCompletedRef.current = false;
    seekGuardUntilRef.current = 0;
    seekTargetRef.current = null;
    preClipRescueCountRef.current = 0;
    lockedLoopSegIdxRef.current = 0;
    setErrorMsg(null);
    setStallNotice(null);
    clockRef.current = createMediaSyncClock(
      activeClip.clipStartSec,
      performance.now(),
      { rate: playbackRateRef.current, isPlaying: false }
    );
    applyVisualPosition(activeClip.clipStartSec, false, true);
    lastRecordedSecRef.current = activeClip.clipStartSec;
    lastAcceptedSecRef.current = activeClip.clipStartSec;

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      isTransitioningRef.current = false;
      setStatus("error");
      setErrorMsg(
        "İnternet bağlantısı yok. Çevrimdışı Ses moduna geçerek kesiti anında dinleyebilirsin."
      );
      return;
    }

    const hostEl = playerHostRef.current;
    if (!hostEl) return;

    const existing = controllerRef.current;
    if (existing && existing.isReady() && ytMountNonce === 0) {
      existing.setPlaybackRate(playbackRateRef.current);
      existing.cueClip(activeClip.youtubeId, activeClip.clipStartSec);
      setStatus("ready");
      const settleTimer = window.setTimeout(() => {
        isTransitioningRef.current = false;
      }, 220);
      return () => window.clearTimeout(settleTimer);
    }

    existing?.destroy();
    const ctrl = new YoutubeAudioController();
    ctrl.setPlaybackRate(playbackRateRef.current);
    controllerRef.current = ctrl;
    setStatus("loading");

    void ctrl
      .mount(hostEl, activeClip.youtubeId, activeClip.clipStartSec, {
        onStatusChange: (nextStatus) => {
          if (!mountedRef.current || controllerRef.current !== ctrl) return;
          setStatus(nextStatus);
          if (nextStatus === "playing") {
            stopTtsReader();
            setHasStartedPlayback(true);
            setHasRenderedVideoFrame(true);
            setTtsEnded(false);
            setErrorMsg(null);
            setStallNotice(null);
            setAudioSource("youtube");
            isTransitioningRef.current = false;
            // Kullanıcı oynatmayı kesit bittikten sonra başlattıysa baştan başlat
            const liveSec = ctrl.getCurrentTime();
            if (liveSec !== null && liveSec >= activeClip.clipEndSec - 0.3) {
              seekTargetRef.current = activeClip.clipStartSec;
              seekGuardUntilRef.current = Date.now() + 850;
              ctrl.seekTo(activeClip.clipStartSec, true);
              clockRef.current = seekMediaSyncClock(
                clockRef.current,
                activeClip.clipStartSec,
                performance.now(),
                false,
                playbackRateRef.current
              );
              applyVisualPosition(activeClip.clipStartSec, true);
              lastAcceptedSecRef.current = activeClip.clipStartSec;
            }
          } else if (nextStatus === "paused" || nextStatus === "ended") {
            clockRef.current = pauseMediaSyncClock(
              clockRef.current,
              performance.now()
            );
          } else if (nextStatus === "ready") {
            isTransitioningRef.current = false;
            clockRef.current = pauseMediaSyncClock(
              clockRef.current,
              performance.now()
            );
          }
        },
        onError: (_code, msg) => {
          if (!mountedRef.current || controllerRef.current !== ctrl) return;
          isTransitioningRef.current = false;
          setHasRenderedVideoFrame(false);
          setStallNotice(null);
          setErrorMsg(msg);
          setStatus("error");
        },
        onReady: () => {
          if (!mountedRef.current || controllerRef.current !== ctrl) return;
          isTransitioningRef.current = false;
          ctrl.setPlaybackRate(playbackRateRef.current);
        },
      })
      .catch((err: unknown) => {
        if (!mountedRef.current || controllerRef.current !== ctrl) return;
        isTransitioningRef.current = false;
        setStatus("error");
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "YouTube ses akışı başlatılamadı."
        );
      });
  }, [
    activeClip.clipEndSec,
    activeClip.clipStartSec,
    activeClip.id,
    activeClip.youtubeId,
    applyVisualPosition,
    stopTtsReader,
    viewMode,
    ytMountNonce,
  ]);

  // Buffering stall watchdog: eğer tarayıcı autoplay politikası veya ağ YouTube'u 9 sn boyunca bekletirse
  // kullanıcıyı sonsuz dönen simgede bırakma; ancak YouTube zaten çalıyorsa durumu hemen 'playing'e yükselt.
  useEffect(() => {
    if (
      viewMode !== "player" ||
      audioSource !== "youtube" ||
      status !== "buffering"
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (!mountedRef.current) return;
      const liveState = controllerRef.current?.getLivePlayerState();
      if (liveState === 1) {
        setHasRenderedVideoFrame(true);
        setStallNotice(null);
        setStatus("playing");
        return;
      }
      if (liveState === 2) {
        setStallNotice(null);
        setStatus("paused");
        return;
      }
      setStallNotice(
        "Video akışı tarayıcı tarafından bekletiliyor olabilir. Videoya tekrar dokunabilir veya Çevrimdışı Ses moduna geçebilirsin."
      );
      setStatus("ready");
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [audioSource, status, viewMode]);

  // 60 FPS phase-locked YouTube sync loop (ZERO 60Hz React setState — scrubber via DOM refs,
  // React state updates ONLY on the exact millisecond a spoken word or sentence changes!)
  useEffect(() => {
    if (viewMode !== "player" || audioSource !== "youtube" || !isTabActive) {
      return;
    }
    if (status !== "playing" && status !== "buffering") return;

    let cancelled = false;
    let rafId = 0;

    const tick = () => {
      if (cancelled || !mountedRef.current) return;

      const ctrl = controllerRef.current;
      if (ctrl && ctrl.isReady()) {
        const nowPerf = performance.now();
        const nowMs = Date.now();

        // YouTube önbellekli bir aramada onStateChange tetiklemese bile canlı durumu yakala
        const liveState = ctrl.getLivePlayerState();
        if (liveState === 1 && status === "buffering") {
          setHasRenderedVideoFrame(true);
          setStallNotice(null);
          setStatus("playing");
        } else if (liveState === 2 && status === "playing") {
          clockRef.current = pauseMediaSyncClock(clockRef.current, nowPerf);
          setStatus("paused");
          return;
        }

        const rawSec = ctrl.getCurrentTime();
        if (rawSec !== null) {
          // YouTube kesit başının belirgin biçimde öncesinden çalıyorsa (ör. 0:00'dan başladıysa)
          // metnin donmasını önlemek için tek seferlik güvenli kesit başına hizala.
          if (
            liveState === 1 &&
            !isTransitioningRef.current &&
            nowMs >= seekGuardUntilRef.current &&
            activeClip.clipStartSec >= 4 &&
            rawSec < activeClip.clipStartSec - 2.0 &&
            preClipRescueCountRef.current < 2
          ) {
            preClipRescueCountRef.current += 1;
            seekTargetRef.current = activeClip.clipStartSec;
            seekGuardUntilRef.current = nowMs + 900;
            ctrl.seekTo(activeClip.clipStartSec, true);
            clockRef.current = seekMediaSyncClock(
              clockRef.current,
              activeClip.clipStartSec,
              nowPerf,
              false,
              playbackRateRef.current
            );
            applyVisualPosition(activeClip.clipStartSec, true);
            lastAcceptedSecRef.current = activeClip.clipStartSec;
            rafId = window.requestAnimationFrame(tick);
            return;
          }

          const accepted = shouldAcceptPolledTime({
            rawSec,
            clipStartSec: activeClip.clipStartSec,
            clipEndSec: activeClip.clipEndSec,
            nowMs,
            seekGuardUntilMs: seekGuardUntilRef.current,
            seekTargetSec: seekTargetRef.current,
            isTransitioning: isTransitioningRef.current,
          });

          if (accepted) {
            // Hedefe ulaşıldığında atlama korumasını temizle
            if (
              seekTargetRef.current !== null &&
              Math.abs(rawSec - seekTargetRef.current) <= 1.25
            ) {
              seekGuardUntilRef.current = 0;
              seekTargetRef.current = null;
            }

            lastAcceptedSecRef.current = rawSec;

            if (liveState === 1) {
              clockRef.current = ingestYoutubeClockSample(
                clockRef.current,
                rawSec,
                nowPerf,
                playbackRateRef.current
              );
            } else {
              clockRef.current = pauseMediaSyncClock(
                clockRef.current,
                nowPerf,
                rawSec
              );
              rafId = window.requestAnimationFrame(tick);
              return;
            }

            const liveSec = sampleMediaSyncClock(clockRef.current, nowPerf);

            // Kilitli cümle tekrarı kontrolü
            if (loopSegmentRef.current) {
              const loopTarget = evaluateLockedSegmentLoop({
                segments: activeClip.segments,
                lockedSegmentIdx: lockedLoopSegIdxRef.current,
                adjustedSec: liveSec + syncOffsetSecRef.current,
                syncOffsetSec: syncOffsetSecRef.current,
              });
              if (loopTarget !== null) {
                seekTargetRef.current = loopTarget;
                seekGuardUntilRef.current = nowMs + 750;
                ctrl.seekTo(loopTarget, true);
                clockRef.current = seekMediaSyncClock(
                  clockRef.current,
                  loopTarget,
                  nowPerf,
                  false,
                  playbackRateRef.current
                );
                applyVisualPosition(loopTarget, true);
                rafId = window.requestAnimationFrame(tick);
                return;
              }
            }

            // Kesit sonu sınırı kontrolü (gerçek rawSec ile: son heceyi erken kesme)
            if (
              hasReachedClipEnd({
                rawSec,
                clipStartSec: activeClip.clipStartSec,
                clipEndSec: activeClip.clipEndSec,
                lastAcceptedSec: lastAcceptedSecRef.current,
              })
            ) {
              ctrl.pause();
              clockRef.current = pauseMediaSyncClock(
                clockRef.current,
                nowPerf,
                activeClip.clipEndSec
              );
              applyVisualPosition(activeClip.clipEndSec, false, true);
              setStatus("ended");
              if (!clipCompletedRef.current) {
                clipCompletedRef.current = true;
                recordRealMediaPlayback(activeClip.id, activeClip.clipEndSec, {
                  completed: true,
                });
              }
              return;
            }

            applyVisualPosition(liveSec, true);

            if (Math.abs(rawSec - lastRecordedSecRef.current) >= 4) {
              lastRecordedSecRef.current = rawSec;
              recordRealMediaPlayback(activeClip.id, rawSec);
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [
    activeClip.clipEndSec,
    activeClip.clipStartSec,
    activeClip.id,
    activeClip.segments,
    applyVisualPosition,
    audioSource,
    isTabActive,
    status,
    viewMode,
  ]);

  const handleOpenClip = useCallback(
    (clip: RealMediaClip) => {
      stopTtsReader();
      triggerHaptic("tap", settings.haptics);
      currentSecRef.current = clip.clipStartSec;
      clockRef.current = createMediaSyncClock(
        clip.clipStartSec,
        performance.now(),
        { rate: playbackRateRef.current, isPlaying: false }
      );
      setActiveClipId(clip.id);
      setAudioSource("youtube");
      setHasStartedPlayback(false);
      setHasRenderedVideoFrame(false);
      setTtsEnded(false);
      setFailedPosterYoutubeId(null);
      setSyncOffsetSec(0);
      syncOffsetSecRef.current = 0;
      setLoopSegment(false);
      setTranscriptSheetOpen(false);
      setOptionsOpen(false);
      setFsOptionsOpen(false);
      setFsTranscriptOpen(false);
      setFsWordLookup(null);
      setStallNotice(null);
      isDraggingScrubberRef.current = false;
      setYtMountNonce(0);
      setViewMode("player");
    },
    [settings.haptics, stopTtsReader]
  );

  const handleBackToCatalog = useCallback(() => {
    controllerRef.current?.destroy();
    controllerRef.current = null;
    stopTtsReader();
    setHasStartedPlayback(false);
    setHasRenderedVideoFrame(false);
    setTtsEnded(false);
    setTranscriptSheetOpen(false);
    setViewMode("catalog");
  }, [stopTtsReader]);

  const handleRetryYoutube = useCallback(() => {
    stopTtsReader();
    setAudioSource("youtube");
    setHasRenderedVideoFrame(false);
    setErrorMsg(null);
    setStallNotice(null);
    setYtMountNonce((n) => n + 1);
  }, [stopTtsReader]);

  const handleSwitchAudioSource = useCallback(
    (next: RealMediaAudioSource) => {
      triggerHaptic("tap", settings.haptics);
      if (next === audioSource) return;
      if (next === "tts") {
        controllerRef.current?.pause();
        clockRef.current = pauseMediaSyncClock(
          clockRef.current,
          performance.now()
        );
        setAudioSource("tts");
        setStallNotice(null);
      } else {
        stopTtsReader();
        setAudioSource("youtube");
        if (status === "error") {
          setYtMountNonce((n) => n + 1);
        }
      }
    },
    [audioSource, settings.haptics, status, stopTtsReader]
  );

  const seekYoutubeAndPlay = useCallback(
    (targetSec: number, explicitSegIdx?: number, explicitWordIdx?: number) => {
      stopTtsReader();
      const clamped = clampClipTime(activeClip, targetSec);
      clockRef.current = seekMediaSyncClock(
        clockRef.current,
        clamped,
        performance.now(),
        false,
        playbackRateRef.current
      );
      if (explicitSegIdx !== undefined && explicitWordIdx !== undefined) {
        currentSecRef.current = clamped;
        updateScrubberDom(
          computeClipProgressRatio(activeClip, clamped),
          Math.max(0, clamped - activeClip.clipStartSec),
          true
        );
        setSyncCursor({
          segmentIndex: explicitSegIdx,
          wordIndex: explicitWordIdx,
          passedUntilWordIndex: explicitWordIdx - 1,
        });
      } else {
        applyVisualPosition(clamped, true, true);
      }
      lastAcceptedSecRef.current = clamped;
      seekTargetRef.current = clamped;
      seekGuardUntilRef.current = Date.now() + 850;
      setStallNotice(null);

      if (explicitSegIdx !== undefined) {
        lockedLoopSegIdxRef.current = explicitSegIdx;
      } else {
        const idx = findActiveSegmentIndex(
          activeClip.segments,
          clamped + syncOffsetSecRef.current
        );
        lockedLoopSegIdxRef.current = idx >= 0 ? idx : 0;
      }

      const ctrl = controllerRef.current;
      if (ctrl && status !== "error") {
        setHasStartedPlayback(true);
        setTtsEnded(false);
        // Oynatıcı zaten PLAYING (1) durumundaysa önbellekli seek yeni onStateChange tetiklemeyebilir;
        // 'buffering'e zorlamak yerine canlı PLAYING durumunu koru.
        setStatus(resolveNextPlayerStatusAfterSeek(ctrl.getLivePlayerState()));
        ctrl.seekTo(clamped, true);
      }
      recordRealMediaPlayback(activeClip.id, clamped);
    },
    [activeClip, applyVisualPosition, status, stopTtsReader, updateScrubberDom]
  );

  const handlePauseForLookup = useCallback(() => {
    stopTtsReader();
    const ctrl = controllerRef.current;
    if (ctrl && ctrl.isReady()) {
      const liveState = ctrl.getLivePlayerState();
      if (status === "playing" || liveState === 1 || status === "buffering") {
        ctrl.pause();
        clockRef.current = pauseMediaSyncClock(
          clockRef.current,
          performance.now()
        );
        setStatus("paused");
      }
    }
  }, [status, stopTtsReader]);

  const handleReplayClip = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    clipCompletedRef.current = false;
    setTtsEnded(false);
    setHasStartedPlayback(true);
    setStallNotice(null);
    lockedLoopSegIdxRef.current = 0;

    if (audioSource === "tts" || status === "error") {
      startTtsFromSegment(0);
      return;
    }

    stopTtsReader();
    const ctrl = controllerRef.current;
    if (!ctrl) return;

    const startTarget = activeClip.clipStartSec;
    clockRef.current = seekMediaSyncClock(
      clockRef.current,
      startTarget,
      performance.now(),
      false,
      playbackRateRef.current
    );
    applyVisualPosition(startTarget, true, true);
    lastAcceptedSecRef.current = startTarget;
    seekTargetRef.current = startTarget;
    seekGuardUntilRef.current = Date.now() + 850;
    setStatus("buffering");
    ctrl.seekTo(startTarget, true);
    recordRealMediaPlayback(activeClip.id, startTarget, {
      incrementPlay: true,
    });
  }, [
    activeClip.clipStartSec,
    activeClip.id,
    applyVisualPosition,
    audioSource,
    settings.haptics,
    startTtsFromSegment,
    status,
    stopTtsReader,
  ]);

  const handleTogglePlayPause = useCallback(() => {
    triggerHaptic("tap", settings.haptics);

    // Çevrimdışı TTS modunda veya YouTube hata durumundayken tek tuşla kesintisiz kontrol
    if (audioSource === "tts") {
      if (ttsSpeakingIdx !== null) {
        stopTtsReader();
      } else {
        const startIdx =
          ttsEnded || currentSecRef.current >= activeClip.clipEndSec - 0.3
            ? 0
            : activeSegmentIdx;
        startTtsFromSegment(startIdx);
      }
      return;
    }

    if (status === "error") {
      startTtsFromSegment(activeSegmentIdx);
      return;
    }

    stopTtsReader();
    const ctrl = controllerRef.current;
    if (!ctrl) return;

    if (
      status === "playing" ||
      status === "buffering" ||
      ctrl.getLivePlayerState() === 1
    ) {
      ctrl.pause();
      clockRef.current = pauseMediaSyncClock(
        clockRef.current,
        performance.now()
      );
      setStatus("paused");
      return;
    }

    setStallNotice(null);
    setHasStartedPlayback(true);
    setTtsEnded(false);
    const liveCur = currentSecRef.current;
    const shouldRestart =
      status === "ended" ||
      liveCur >= activeClip.clipEndSec - 0.3 ||
      liveCur < activeClip.clipStartSec;

    if (shouldRestart) {
      clipCompletedRef.current = false;
    }

    const startTarget = shouldRestart ? activeClip.clipStartSec : liveCur;
    clockRef.current = seekMediaSyncClock(
      clockRef.current,
      startTarget,
      performance.now(),
      false,
      playbackRateRef.current
    );
    applyVisualPosition(startTarget, true, true);
    lastAcceptedSecRef.current = startTarget;
    seekTargetRef.current = startTarget;
    seekGuardUntilRef.current = Date.now() + 850;
    lockedLoopSegIdxRef.current = Math.max(
      0,
      findActiveSegmentIndex(
        activeClip.segments,
        startTarget + syncOffsetSecRef.current
      )
    );
    setStatus("buffering");

    const needsSeek =
      shouldRestart ||
      shouldSeekYoutubeOnResume(ctrl.getCurrentTime(), startTarget);
    if (needsSeek) {
      ctrl.seekTo(startTarget, true);
    } else {
      ctrl.play(startTarget);
    }

    recordRealMediaPlayback(activeClip.id, startTarget, {
      incrementPlay: true,
    });
  }, [
    activeClip.clipEndSec,
    activeClip.clipStartSec,
    activeClip.id,
    activeClip.segments,
    activeSegmentIdx,
    applyVisualPosition,
    audioSource,
    settings.haptics,
    startTtsFromSegment,
    status,
    stopTtsReader,
    ttsEnded,
    ttsSpeakingIdx,
  ]);

  const handleSeekToSegment = useCallback(
    (segIdx: number) => {
      const seg = activeClip.segments[segIdx];
      if (!seg) return;
      triggerHaptic("tap", settings.haptics);
      lockedLoopSegIdxRef.current = segIdx;

      if (audioSource === "tts" || status === "error") {
        startTtsFromSegment(segIdx);
        return;
      }

      const target = clampClipTime(
        activeClip,
        Math.max(
          activeClip.clipStartSec,
          seg.startSec - syncOffsetSecRef.current
        )
      );
      seekYoutubeAndPlay(target, segIdx, 0);
    },
    [
      activeClip,
      audioSource,
      seekYoutubeAndPlay,
      settings.haptics,
      startTtsFromSegment,
      status,
    ]
  );

  const handleSeekToWord = useCallback(
    (segIdx: number, wordIdx: number) => {
      const seg = activeClip.segments[segIdx];
      if (!seg) return;
      triggerHaptic("tap", settings.haptics);
      lockedLoopSegIdxRef.current = segIdx;

      if (audioSource === "tts" || status === "error") {
        startTtsFromSegment(segIdx);
        return;
      }

      const wordSec = getWordSeekTime(seg, wordIdx);
      const target = clampClipTime(
        activeClip,
        Math.max(
          activeClip.clipStartSec,
          wordSec - syncOffsetSecRef.current
        )
      );
      seekYoutubeAndPlay(target, segIdx, wordIdx);
    },
    [
      activeClip,
      audioSource,
      seekYoutubeAndPlay,
      settings.haptics,
      startTtsFromSegment,
      status,
    ]
  );

  const handleJumpRelative = useCallback(
    (deltaSec: number) => {
      triggerHaptic("tap", settings.haptics);
      const liveCur = currentSecRef.current;
      if (audioSource === "tts" || status === "error") {
        const segIdx = resolveTtsJumpSegmentIndex({
          segments: activeClip.segments,
          activeSegmentIdx,
          currentSec: liveCur,
          deltaSec,
          clipStartSec: activeClip.clipStartSec,
          clipEndSec: activeClip.clipEndSec,
        });
        startTtsFromSegment(segIdx);
        return;
      }
      const target = clampClipTime(activeClip, liveCur + deltaSec);
      seekYoutubeAndPlay(target);
    },
    [
      activeClip,
      activeSegmentIdx,
      audioSource,
      seekYoutubeAndPlay,
      settings.haptics,
      startTtsFromSegment,
      status,
    ]
  );

  const handlePrevNextSegment = useCallback(
    (dir: -1 | 1) => {
      const base = activeSegmentIdx < 0 ? 0 : activeSegmentIdx;
      const nextIdx = Math.min(
        activeClip.segments.length - 1,
        Math.max(0, base + dir)
      );
      handleSeekToSegment(nextIdx);
    },
    [activeClip.segments.length, activeSegmentIdx, handleSeekToSegment]
  );

  const computeScrubberRatio = useCallback(
    (clientX: number, targetEl: HTMLDivElement): number => {
      const rect = targetEl.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    },
    []
  );

  const commitScrubberRatio = useCallback(
    (ratio: number) => {
      const target =
        activeClip.clipStartSec + ratio * computeClipDuration(activeClip);

      if (audioSource === "tts" || status === "error") {
        const segIdx = Math.max(
          0,
          findActiveSegmentIndex(activeClip.segments, target)
        );
        startTtsFromSegment(segIdx);
        return;
      }
      seekYoutubeAndPlay(target);
    },
    [
      activeClip,
      audioSource,
      seekYoutubeAndPlay,
      startTtsFromSegment,
      status,
    ]
  );

  const handleScrubberPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isDraggingScrubberRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Sentetik pointer olaylarında yoksay
      }
      const ratio = computeScrubberRatio(e.clientX, e.currentTarget);
      updateScrubberDom(ratio, ratio * computeClipDuration(activeClip), true);
    },
    [activeClip, computeScrubberRatio, updateScrubberDom]
  );

  const handleScrubberPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubberRef.current) return;
      const ratio = computeScrubberRatio(e.clientX, e.currentTarget);
      updateScrubberDom(ratio, ratio * computeClipDuration(activeClip));
    },
    [activeClip, computeScrubberRatio, updateScrubberDom]
  );

  const handleScrubberPointerUp = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubberRef.current) return;
      isDraggingScrubberRef.current = false;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // yoksay
      }
      const ratio = computeScrubberRatio(e.clientX, e.currentTarget);
      commitScrubberRatio(ratio);
    },
    [commitScrubberRatio, computeScrubberRatio]
  );

  const handleScrubberPointerCancel = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!isDraggingScrubberRef.current) return;
      isDraggingScrubberRef.current = false;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // yoksay
      }
      const sec = currentSecRef.current;
      updateScrubberDom(
        computeClipProgressRatio(activeClip, sec),
        Math.max(0, sec - activeClip.clipStartSec),
        true
      );
    },
    [activeClip, updateScrubberDom]
  );

  const handleCycleSpeed = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    const idx = REAL_MEDIA_PLAYBACK_RATES.indexOf(playbackRate);
    const nextRate =
      REAL_MEDIA_PLAYBACK_RATES[(idx + 1) % REAL_MEDIA_PLAYBACK_RATES.length];
    playbackRateRef.current = nextRate;
    setPlaybackRate(nextRate);
    setRealMediaPlaybackRate(nextRate);
    controllerRef.current?.setPlaybackRate(nextRate);
  }, [playbackRate, settings.haptics]);

  const handleToggleLoop = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    setLoopSegment((prev) => {
      const next = !prev;
      if (next) {
        lockedLoopSegIdxRef.current = Math.max(0, activeSegmentIdx);
      }
      return next;
    });
  }, [activeSegmentIdx, settings.haptics]);

  const handleToggleBookmark = useCallback(
    (segmentId: string) => {
      triggerHaptic("tap", settings.haptics);
      toggleRealMediaBookmark(activeClip.id, segmentId);
    },
    [activeClip.id, settings.haptics]
  );

  const handleSelectPlaybackRate = useCallback(
    (nextRate: RealMediaPlaybackRate) => {
      triggerHaptic("tap", settings.haptics);
      playbackRateRef.current = nextRate;
      setPlaybackRate(nextRate);
      setRealMediaPlaybackRate(nextRate);
      controllerRef.current?.setPlaybackRate(nextRate);
    },
    [settings.haptics]
  );

  const handleFullscreenLookupWord = useCallback(
    (segIdx: number, wordIdx: number, rawWord: string) => {
      const seg = activeClip.segments[segIdx];
      if (!seg) return;
      triggerHaptic("tap", settings.haptics);
      handlePauseForLookup();
      setFsOptionsOpen(false);
      setFsTranscriptOpen(false);
      const lookupWordIdx = mapSegmentWordIndexToLookupIndex(seg.en, wordIdx);
      const result = lookupEnglishWord(rawWord, wordLookup?.bundle ?? null, {
        sentence: seg.en,
        wordIndex: lookupWordIdx ?? wordIdx,
      });
      setFsWordLookup({
        segmentIndex: segIdx,
        wordIndex: wordIdx,
        segment: seg,
        result,
      });
    },
    [activeClip.segments, handlePauseForLookup, settings.haptics, wordLookup]
  );

  const handleSpeakFullscreenWord = useCallback(
    (word: string) => {
      triggerHaptic("tap", settings.haptics);
      unlockAudioPlayback();
      stopSpeech();
      speakText(word, {
        accent: "en-US",
        rate: 0.92,
        engine: settings.ttsEngine,
      });
    },
    [settings.haptics, settings.ttsEngine]
  );

  const anyFsOverlayPanelOpen =
    fsOptionsOpen || fsTranscriptOpen || fsWordLookup !== null;

  // Desktop keyboard controls inside player view (only when tab is truly active & no modal open)
  useEffect(() => {
    if (
      !isTabActive ||
      settingsOpen ||
      viewMode !== "player" ||
      optionsOpen ||
      transcriptSheetOpen
    ) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Escape" && isFullscreen) {
        const action = resolveFullscreenEscapeAction({
          isFullscreen,
          fsWordLookupOpen: fsWordLookup !== null,
          fsTranscriptOpen,
          fsOptionsOpen,
        });
        if (action !== "none") {
          e.preventDefault();
          if (action === "close-word-lookup") {
            setFsWordLookup(null);
            revealFsHud(2400);
          } else if (action === "close-transcript") {
            setFsTranscriptOpen(false);
            revealFsHud(2400);
          } else if (action === "close-options") {
            setFsOptionsOpen(false);
            revealFsHud(2400);
          } else if (action === "exit-fullscreen") {
            exitFullscreen();
          }
        }
        return;
      }
      // Pause playback shortcuts while a fullscreen options/transcript/word overlay is open
      if (anyFsOverlayPanelOpen) {
        return;
      }
      if (e.code === "Space") {
        if (
          target?.closest("button") &&
          !target.closest('[data-testid="real-media-play-btn"]') &&
          !target.closest('[data-testid="real-media-video-tap-overlay"]')
        ) {
          return;
        }
        e.preventDefault();
        handleTogglePlayPause();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleJumpRelative(-5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleJumpRelative(5);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleSeekToSegment(Math.max(0, activeSegmentIdx));
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        handleToggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    activeSegmentIdx,
    anyFsOverlayPanelOpen,
    exitFullscreen,
    fsOptionsOpen,
    fsTranscriptOpen,
    fsWordLookup,
    handleJumpRelative,
    handleSeekToSegment,
    handleToggleFullscreen,
    handleTogglePlayPause,
    isFullscreen,
    isTabActive,
    optionsOpen,
    revealFsHud,
    settingsOpen,
    transcriptSheetOpen,
    viewMode,
  ]);

  const { prevClip, nextClip } = useMemo(() => {
    const list =
      filteredClips.some((c) => c.id === activeClip.id)
        ? filteredClips
        : DISCOVERY_CLIPS;
    const idx = list.findIndex((c) => c.id === activeClip.id);
    if (idx < 0) return { prevClip: null, nextClip: null };
    return {
      prevClip: idx > 0 ? list[idx - 1] : null,
      nextClip: idx < list.length - 1 ? list[idx + 1] : null,
    };
  }, [activeClip.id, filteredClips]);

  // =========================================================================
  // VIEW 1: Gerçek Medya Katalogu — Editöryal Sinema & Sesli Kitap Kütüphanesi
  // =========================================================================
  if (viewMode === "catalog") {
    const remainingCount = Math.max(
      0,
      filteredClips.length - visibleClips.length
    );
    const activeSecondaryFilterCount =
      (levelFilter !== "ALL" ? 1 : 0) + (statusFilter !== "ALL" ? 1 : 0);

    return (
      <div
        data-testid="real-media-catalog"
        className="mx-auto max-w-[1120px] space-y-3 pb-10 sm:space-y-4"
      >
        {/* Compact Single-Row Editorial Header */}
        <header className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {onBackToHome ? (
              <button
                type="button"
                data-testid="real-media-back-home-btn"
                onClick={() => {
                  stopTtsReader();
                  onBackToHome();
                }}
                aria-label="Anasayfaya dön"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
              >
                <ArrowLeft className="h-[17px] w-[17px]" aria-hidden="true" />
              </button>
            ) : null}
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="truncate text-[18px] font-semibold tracking-[-0.025em] text-foreground sm:text-[21px]">
                Gerçek Medya
              </h2>
              <span
                data-testid="real-media-result-count"
                className="font-mono text-[11.5px] text-muted-foreground tabular-nums"
              >
                {hasActiveCatalogFilters
                  ? `${filteredClips.length} / ${REAL_MEDIA_CLIPS.length} sahne`
                  : stats.completedCount > 0
                    ? `${stats.completedCount}/${stats.totalClips} dinlendi`
                    : `${stats.totalClips} sahne`}
              </span>
            </div>
          </div>

          <button
            type="button"
            data-testid="real-media-catalog-menu-btn"
            onClick={() => setOptionsOpen(true)}
            aria-label="Seçenekler"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
          >
            <MoreHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>
        </header>

        {/* Sleek Quick-Resume Strip with Mini 16:9 Thumbnail */}
        {resumeClip && !hasActiveCatalogFilters ? (
          <button
            type="button"
            data-testid="real-media-resume-card"
            onClick={() => handleOpenClip(resumeClip)}
            className="group flex w-full items-center gap-3 rounded-2xl border border-border/85 bg-card p-2 pr-3 text-left transition-colors hover:border-foreground/20 active:scale-[0.99] touch-manipulation"
          >
            <RealMediaThumb
              clip={resumeClip}
              durationSec={computeClipDuration(resumeClip)}
              showPlayOverlay
              className="w-[88px] shrink-0 rounded-xl sm:w-[100px]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium text-teal-700 dark:text-teal-300">
                <span>Kaldığın yerden devam et</span>
              </div>
              <div className="mt-0.5 truncate text-[14px] font-semibold tracking-[-0.015em] text-foreground sm:text-[14.5px]">
                {formatRealMediaCardTitle(resumeClip)}
              </div>
              <div className="truncate text-[11.5px] text-muted-foreground">
                {resumeClip.level} · {resumeClip.sourceName}
              </div>
            </div>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
              aria-hidden="true"
            />
          </button>
        ) : null}

        {/* Single-Row Search + Mobile Filter Trigger */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="text"
              role="searchbox"
              data-testid="real-media-search-input"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(CATALOG_PAGE_SIZE);
              }}
              placeholder="Film, dizi veya ifade ara..."
              aria-label="Gerçek medya sahnelerinde ara"
              className="h-10 w-full rounded-xl border border-border/85 bg-card pr-9 pl-10 text-[13.5px] text-foreground placeholder:text-muted-foreground/75 focus:border-teal-600/60 focus:outline-none dark:focus:border-teal-400/60"
            />
            {searchQuery ? (
              <button
                type="button"
                data-testid="real-media-search-clear"
                onClick={() => {
                  setSearchQuery("");
                  setVisibleCount(CATALOG_PAGE_SIZE);
                }}
                aria-label="Aramayı temizle"
                className="absolute top-1/2 right-1.5 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            data-testid="real-media-mobile-filter-btn"
            onClick={() => setFilterSheetOpen(true)}
            aria-label="Seviye ve durum filtreleri"
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-medium transition-colors touch-manipulation md:hidden",
              activeSecondaryFilterCount > 0
                ? "border-teal-600/50 bg-teal-500/10 text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
                : "border-border/85 bg-card text-foreground/85 hover:bg-secondary/70"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filtre</span>
            {activeSecondaryFilterCount > 0 ? (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-600 px-1 font-mono text-[10px] font-semibold text-white dark:bg-teal-400 dark:text-zinc-950">
                {activeSecondaryFilterCount}
              </span>
            ) : null}
          </button>
        </div>

        {/* Architectural Editorial Category Underline Tabs + Desktop Inline Filters */}
        <div className="flex items-end justify-between gap-4 border-b border-border/80">
          <div
            role="tablist"
            aria-label="Medya türü filtresi"
            className="-mb-px flex min-w-0 items-center gap-3.5 overflow-x-auto pr-2 sm:gap-5 sm:pr-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = categoryFilter === opt.id;
              const count =
                opt.id === "ALL"
                  ? REAL_MEDIA_CLIPS.length
                  : categoryCounts[opt.id];
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`rm-filter-${opt.id}`}
                  onClick={() => {
                    setCategoryFilter(opt.id);
                    setVisibleCount(CATALOG_PAGE_SIZE);
                  }}
                  className={cn(
                    "relative inline-flex shrink-0 items-baseline gap-1.5 pt-1 pb-2.5 text-[13.5px] whitespace-nowrap transition-colors touch-manipulation",
                    active
                      ? "font-semibold text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-teal-600 dark:after:bg-teal-400"
                      : "font-medium text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{opt.label}</span>
                  <span className="font-mono text-[11px] font-normal text-muted-foreground/75 tabular-nums">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop Inline Level & Status Segmented Micro-Controls */}
          <div className="hidden shrink-0 items-center gap-2 pb-1.5 md:flex">
            <div
              role="group"
              aria-label="CEFR seviyesi filtresi"
              className="inline-flex items-center rounded-lg bg-secondary/75 p-0.5"
            >
              {LEVEL_FILTER_OPTIONS.map((opt) => {
                const active = levelFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`rm-level-${opt.id}`}
                    onClick={() => {
                      setLevelFilter(opt.id);
                      setVisibleCount(CATALOG_PAGE_SIZE);
                    }}
                    className={cn(
                      "min-h-[26px] rounded-md px-2 font-mono text-[11px] font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-card text-foreground shadow-2xs ring-1 ring-border/80"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.id === "ALL" ? "Tümü" : opt.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="İlerleme filtresi"
              className="inline-flex items-center rounded-lg bg-secondary/75 p-0.5"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => {
                const active = statusFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`rm-status-${opt.id}`}
                    onClick={() => {
                      setStatusFilter(opt.id);
                      setVisibleCount(CATALOG_PAGE_SIZE);
                    }}
                    className={cn(
                      "min-h-[26px] rounded-md px-2 text-[11.5px] font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-card text-foreground shadow-2xs ring-1 ring-border/80"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Filter Summary Bar (only shown when filters are active) */}
        {hasActiveCatalogFilters ? (
          <div className="flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
            <span className="truncate">
              {levelFilter !== "ALL" ? `Seviye ${levelFilter}` : null}
              {levelFilter !== "ALL" && statusFilter !== "ALL" ? " · " : null}
              {statusFilter === "listened"
                ? "Dinlenenler"
                : statusFilter === "bookmarked"
                  ? "Kayıtlılar"
                  : null}
              {(levelFilter !== "ALL" || statusFilter !== "ALL") &&
              searchQuery.trim()
                ? " · "
                : null}
              {searchQuery.trim() ? `"${searchQuery.trim()}"` : null}
              {levelFilter === "ALL" &&
              statusFilter === "ALL" &&
              !searchQuery.trim()
                ? `${REAL_MEDIA_CATEGORY_SHORT_LABELS[categoryFilter as RealMediaClip["category"]] ?? "Filtrelenmiş"} sahneleri`
                : null}
            </span>
            <button
              type="button"
              data-testid="real-media-reset-filters-btn"
              onClick={handleResetCatalogFilters}
              className="shrink-0 font-medium text-teal-700 hover:underline dark:text-teal-300"
            >
              Temizle
            </button>
          </div>
        ) : null}

        {/* Curated Cinema Scenes: Compact Thumbnail List on Mobile, 16:9 Poster Grid on Tablet/Desktop */}
        {filteredClips.length === 0 ? (
          <div
            data-testid="real-media-empty-state"
            className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-border/80 bg-card px-6 py-12 text-center"
          >
            <p className="text-[14.5px] font-semibold text-foreground">
              Bu filtreyle eşleşen sahne bulunamadı
            </p>
            <p className="max-w-xs text-[13px] text-muted-foreground">
              Arama terimini değiştirebilir veya tüm {REAL_MEDIA_CLIPS.length}{" "}
              gerçek sahneye geri dönebilirsin.
            </p>
            <button
              type="button"
              onClick={handleResetCatalogFilters}
              className="mt-1 inline-flex min-h-[38px] items-center rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-92"
            >
              Tüm Sahneleri Göster
            </button>
          </div>
        ) : (
          <>
            <section
              aria-label="Gerçek YouTube kesitleri"
              className="divide-y divide-border/65 sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-y-0 lg:grid-cols-3"
            >
              {visibleClips.map((clip) => {
                const rec = progress.records[clip.id];
                const durSec = computeClipDuration(clip);
                const bookmarkCount = rec?.bookmarkedSegmentIds.length ?? 0;
                const cleanTitle = formatRealMediaCardTitle(clip);
                return (
                  <button
                    key={clip.id}
                    type="button"
                    data-testid={`real-media-card-${clip.id}`}
                    onClick={() => handleOpenClip(clip)}
                    className="group flex w-full items-center gap-3.5 py-3 text-left transition-colors active:opacity-80 touch-manipulation sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-border/80 sm:bg-card sm:p-0 sm:shadow-2xs sm:transition-[transform,border-color,box-shadow] sm:duration-150 sm:hover:border-foreground/20 sm:hover:shadow-sm sm:active:scale-[0.99]"
                  >
                    <RealMediaThumb
                      clip={clip}
                      durationSec={durSec}
                      showDesktopBadges
                      completed={Boolean(rec?.completed)}
                      bookmarkCount={bookmarkCount}
                      className="w-[116px] shrink-0 rounded-xl sm:w-full sm:rounded-none"
                    />

                    <div className="flex min-w-0 flex-1 flex-col justify-center sm:justify-between sm:p-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                          <span className="truncate">
                            <span className="font-semibold text-teal-700 sm:hidden dark:text-teal-300">
                              {clip.level}
                            </span>
                            <span className="sm:hidden" aria-hidden="true">
                              {" · "}
                            </span>
                            <span>
                              {REAL_MEDIA_CATEGORY_SHORT_LABELS[clip.category]}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{clip.segments.length} cümle</span>
                          </span>
                          {(rec?.completed || bookmarkCount > 0) ? (
                            <span className="flex shrink-0 items-center gap-1 sm:hidden">
                              {bookmarkCount > 0 ? (
                                <Bookmark className="h-3 w-3 fill-amber-500 text-amber-500" />
                              ) : null}
                              {rec?.completed ? (
                                <Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                              ) : null}
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-0.5 line-clamp-2 text-[14.5px] font-semibold leading-snug tracking-[-0.015em] text-foreground sm:mt-1 sm:text-[15px]">
                          {cleanTitle}
                        </div>

                        <p className="hidden sm:mt-1.5 sm:line-clamp-2 sm:text-[12.5px] sm:leading-relaxed sm:text-muted-foreground">
                          {clip.summaryTr}
                        </p>
                      </div>

                      <div className="mt-1 flex items-center justify-between gap-2 text-[12px] text-muted-foreground sm:mt-3 sm:border-t sm:border-border/55 sm:pt-2.5">
                        <span className="truncate sm:font-medium sm:text-foreground/80">
                          {clip.sourceName}
                          {clip.year ? ` (${clip.year})` : ""}
                        </span>
                        <span className="hidden shrink-0 font-mono text-[11px] text-muted-foreground sm:inline">
                          {clip.accentLabel}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </section>

            {remainingCount > 0 ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  data-testid="real-media-load-more-btn"
                  onClick={() =>
                    setVisibleCount((prev) => prev + CATALOG_PAGE_SIZE)
                  }
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-border bg-card px-5 text-[13px] font-semibold text-foreground transition-colors hover:bg-secondary active:scale-[0.98] touch-manipulation"
                >
                  <span>
                    Daha fazla sahne göster (+
                    {Math.min(CATALOG_PAGE_SIZE, remainingCount)})
                  </span>
                  <span className="font-mono text-[11.5px] font-normal text-muted-foreground tabular-nums">
                    {remainingCount} kaldı
                  </span>
                </button>
              </div>
            ) : null}
          </>
        )}

        {/* Mobile Filter Bottom Sheet (Level + Status — Zero mobile backdrop-blur) */}
        {filterSheetOpen && typeof document !== "undefined"
          ? createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Sahneleri filtrele"
                data-testid="real-media-filter-sheet"
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setFilterSheetOpen(false);
                }}
              >
                <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                  <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                    <h3 className="text-[15px] font-semibold text-foreground">
                      Sahneleri Filtrele
                    </h3>
                    <button
                      type="button"
                      onClick={() => setFilterSheetOpen(false)}
                      aria-label="Kapat"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-5 p-5">
                    <div className="space-y-2">
                      <div className="text-[12px] font-semibold text-muted-foreground">
                        CEFR Seviyesi
                      </div>
                      <div
                        role="group"
                        aria-label="CEFR seviyesi filtresi"
                        className="grid grid-cols-5 gap-1.5"
                      >
                        {LEVEL_FILTER_OPTIONS.map((opt) => {
                          const active = levelFilter === opt.id;
                          const count =
                            opt.id === "ALL"
                              ? REAL_MEDIA_CLIPS.length
                              : levelCounts[opt.id];
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              data-testid={`rm-level-${opt.id}`}
                              onClick={() => {
                                setLevelFilter(opt.id);
                                setVisibleCount(CATALOG_PAGE_SIZE);
                              }}
                              className={cn(
                                "flex min-h-[46px] flex-col items-center justify-center rounded-xl border px-1 py-1 font-mono transition-colors touch-manipulation",
                                active
                                  ? "border-teal-600/55 bg-teal-500/12 text-teal-800 dark:border-teal-400/55 dark:text-teal-200"
                                  : "border-border bg-background text-muted-foreground hover:text-foreground"
                              )}
                            >
                              <span className="text-[12px] font-semibold leading-tight">
                                {opt.id === "ALL" ? "Tümü" : opt.label}
                              </span>
                              <span className="text-[10px] leading-tight opacity-70 tabular-nums">
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[12px] font-semibold text-muted-foreground">
                        Dinleme Durumu
                      </div>
                      <div
                        role="group"
                        aria-label="İlerleme filtresi"
                        className="grid grid-cols-3 gap-2"
                      >
                        {STATUS_FILTER_OPTIONS.map((opt) => {
                          const active = statusFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={active}
                              data-testid={`rm-status-${opt.id}`}
                              onClick={() => {
                                setStatusFilter(opt.id);
                                setVisibleCount(CATALOG_PAGE_SIZE);
                              }}
                              className={cn(
                                "inline-flex min-h-[38px] items-center justify-center rounded-xl border px-2 text-[12.5px] font-medium transition-colors touch-manipulation",
                                active
                                  ? "border-teal-600/55 bg-teal-500/12 font-semibold text-teal-800 dark:border-teal-400/55 dark:text-teal-200"
                                  : "border-border bg-background text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {activeSecondaryFilterCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setLevelFilter("ALL");
                            setStatusFilter("ALL");
                            setVisibleCount(CATALOG_PAGE_SIZE);
                          }}
                          className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl border border-border bg-background px-4 text-[13px] font-medium text-foreground"
                        >
                          Sıfırla
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setFilterSheetOpen(false)}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-primary px-4 text-[13.5px] font-semibold text-primary-foreground"
                      >
                        {filteredClips.length} Sahneyi Göster
                      </button>
                    </div>
                  </div>
                </div>
              </div>,
              document.body
            )
          : null}

        {/* Catalog Options Drawer */}
        {optionsOpen && typeof document !== "undefined"
          ? createPortal(
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Gerçek Medya seçenekleri"
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setOptionsOpen(false);
                }}
              >
                <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                  <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                    <h3 className="text-[15px] font-semibold text-foreground">
                      Gerçek Medya Seçenekleri
                    </h3>
                    <button
                      type="button"
                      onClick={() => setOptionsOpen(false)}
                      aria-label="Kapat"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-border/70 p-2">
                    {onToggleTheme ? (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleTheme();
                          setOptionsOpen(false);
                        }}
                        className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                      >
                        <span>
                          {resolvedTheme === "dark"
                            ? "Açık temaya geç"
                            : "Koyu temaya geç"}
                        </span>
                        {resolvedTheme === "dark" ? (
                          <Sun className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Moon className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setOptionsOpen(false);
                        onOpenSettings();
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                        <span>Tüm Ayarlar</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )
          : null}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: Tek Sayfalık Sıfır-Kaydırmalı Sinema Oynatıcı + Canlı Altyazı Sahnesi
  // =========================================================================
  const clipDuration = computeClipDuration(activeClip);
  const syncOffsetMs = Math.round(syncOffsetSec * 1000);
  const isPlaying =
    audioSource === "tts" ? ttsSpeakingIdx !== null : status === "playing";
  const isBusy =
    audioSource === "youtube" &&
    (status === "buffering" || (status === "loading" && hasStartedPlayback));
  const cleanActiveTitle = formatRealMediaCardTitle(activeClip);

  const safeActiveIdx = Math.min(
    activeClip.segments.length - 1,
    Math.max(0, activeSegmentIdx)
  );
  const activeSegment = activeClip.segments[safeActiveIdx] ?? activeClip.segments[0];
  const prevSegment = safeActiveIdx > 0 ? activeClip.segments[safeActiveIdx - 1] : null;
  const nextSegment =
    safeActiveIdx < activeClip.segments.length - 1
      ? activeClip.segments[safeActiveIdx + 1]
      : null;

  const overlayMode = resolveVideoOverlayMode({
    audioSource,
    status,
    hasStartedPlayback,
    ttsSpeaking: ttsSpeakingIdx !== null,
    ttsEnded,
  });
  const isEnded = overlayMode === "ended";
  const showPosterBackdrop =
    audioSource === "tts" ||
    overlayMode === "poster-play" ||
    overlayMode === "paused" ||
    overlayMode === "ended" ||
    !hasRenderedVideoFrame;

  const posterUrl = getYoutubePosterUrl(activeClip.youtubeId);
  const fsHudVisible = resolveFullscreenHudVisible({
    isFullscreen,
    overlayMode,
    hudRevealed: fsHudRevealed,
    anyOverlayPanelOpen: anyFsOverlayPanelOpen,
  });
  const showFsCaption = shouldShowFullscreenCaption({
    isFullscreen,
    overlayMode,
    hasText: Boolean(activeSegment?.en),
    captionsEnabled: fsCaptionsEnabled,
  });
  const showPortraitVideoFsBtn = shouldShowPortraitVideoFullscreenButton({
    isFullscreen,
    isPortrait,
    overlayMode,
  });
  const fsVideoScale = isFullscreen
    ? computeFullscreenVideoScale(
        viewportSize.width,
        viewportSize.height,
        fsVideoFitMode
      )
    : 1;

  const handleVideoSurfaceTap = () => {
    if (isFullscreen) {
      revealFsHud(2400);
    }
    if (isEnded) {
      handleReplayClip();
    } else {
      handleTogglePlayPause();
    }
  };

  // Unified compact control dock (used under video on desktop and pinned cleanly at bottom on phone/tablet)
  const renderControlDock = (extraClassName?: string) => (
    <section
      data-testid="real-media-console"
      aria-label="Oynatıcı kontrolleri"
      className={cn(
        "shrink-0 rounded-2xl border border-border/80 bg-card px-3 py-2 sm:px-4 sm:py-2.5",
        extraClassName
      )}
    >
      {/* Inline Scrubber Timeline with sentence boundary ticks */}
      <div className="flex items-center gap-2.5">
        <span
          ref={elapsedTextRef}
          data-testid="real-media-elapsed"
          className="w-[34px] shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums"
        />
        <div
          ref={scrubberSliderRef}
          role="slider"
          tabIndex={0}
          aria-label="Zaman çizelgesi"
          aria-valuemin={0}
          aria-valuemax={Math.round(clipDuration)}
          aria-valuenow={0}
          data-testid="real-media-scrubber"
          onPointerDown={handleScrubberPointerDown}
          onPointerMove={handleScrubberPointerMove}
          onPointerUp={handleScrubberPointerUp}
          onPointerCancel={handleScrubberPointerCancel}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") {
              e.preventDefault();
              e.stopPropagation();
              handleJumpRelative(-3);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              e.stopPropagation();
              handleJumpRelative(3);
            }
          }}
          className="relative flex h-5 flex-1 cursor-pointer select-none items-center touch-none sm:h-6"
        >
          <div className="relative h-[5px] w-full overflow-hidden rounded-full bg-foreground/[0.11] sm:h-[6px]">
            <div
              ref={scrubFillRef}
              className="h-full w-full origin-left rounded-full bg-teal-600 dark:bg-teal-400"
            />
            {activeClip.segments.slice(1).map((seg) => {
              const pos = computeClipProgressRatio(activeClip, seg.startSec);
              return (
                <span
                  key={seg.id}
                  aria-hidden="true"
                  style={{ left: `${pos * 100}%` }}
                  className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-card/85"
                />
              );
            })}
          </div>
          <span
            ref={scrubThumbRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-teal-600 shadow-xs dark:bg-teal-400"
          />
        </div>
        <span className="w-[34px] shrink-0 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
          {formatMediaTimestamp(clipDuration)}
        </span>
      </div>

      {/* Zero-Squish Transport + Utilities Row */}
      <div
        className={cn(
          "mt-1.5 flex items-center justify-between",
          isShortLandscape ? "gap-0.5" : "gap-1 sm:gap-3"
        )}
      >
        <div
          className={cn(
            "flex items-center",
            isShortLandscape ? "gap-0" : "gap-0.5 sm:gap-1.5"
          )}
        >
          <button
            type="button"
            data-testid="real-media-prev-seg-btn"
            onClick={() => handlePrevNextSegment(-1)}
            aria-label="Önceki cümle"
            title="Önceki cümle"
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.92] touch-manipulation",
              isShortLandscape ? "h-7 w-7" : "h-8 w-8 sm:h-9 sm:w-9"
            )}
          >
            <SkipBack
              className={
                isShortLandscape
                  ? "h-3.5 w-3.5"
                  : "h-4 w-4 sm:h-[17px] sm:w-[17px]"
              }
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            data-testid="real-media-back-5s-btn"
            onClick={() => handleJumpRelative(-5)}
            aria-label="5 saniye geri"
            title="-5 sn"
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full font-mono font-medium text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.94] touch-manipulation",
              isShortLandscape
                ? "h-7 px-1 text-[10px]"
                : "h-8 px-1 text-[10.5px] sm:h-9 sm:px-2 sm:text-[11px]"
            )}
          >
            <RotateCcw
              className={
                isShortLandscape ? "h-3 w-3" : "h-3 w-3 sm:h-3.5 sm:w-3.5"
              }
              aria-hidden="true"
            />
            <span>5</span>
          </button>

          <button
            type="button"
            data-testid="real-media-play-btn"
            onClick={handleVideoSurfaceTap}
            aria-label={
              isEnded ? "Tekrar izle" : isPlaying ? "Duraklat" : "Oynat"
            }
            className={cn(
              "mx-0.5 inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary text-[13px] font-semibold text-primary-foreground shadow-sm transition-[transform,opacity] hover:opacity-92 active:scale-[0.95] touch-manipulation",
              isShortLandscape
                ? "h-8 w-8"
                : "h-9 w-9 sm:h-10 sm:w-auto sm:min-w-[112px] sm:px-4"
            )}
          >
            {isBusy ? (
              <>
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
                {!isShortLandscape ? (
                  <span className="hidden sm:inline">Hazırlanıyor</span>
                ) : null}
              </>
            ) : isEnded ? (
              <>
                <RotateCcw
                  className="h-4 w-4"
                  aria-hidden="true"
                />
                {!isShortLandscape ? (
                  <span className="hidden sm:inline">Tekrar</span>
                ) : null}
              </>
            ) : isPlaying ? (
              <>
                <Pause
                  className="h-4 w-4 fill-current"
                  aria-hidden="true"
                />
                {!isShortLandscape ? (
                  <span className="hidden sm:inline">Duraklat</span>
                ) : null}
              </>
            ) : (
              <>
                <Play
                  className={cn(
                    "h-4 w-4 fill-current",
                    !isShortLandscape && "ml-0.5 sm:ml-0"
                  )}
                  aria-hidden="true"
                />
                {!isShortLandscape ? (
                  <span className="hidden sm:inline">Oynat</span>
                ) : null}
              </>
            )}
          </button>

          <button
            type="button"
            data-testid="real-media-fwd-5s-btn"
            onClick={() => handleJumpRelative(5)}
            aria-label="5 saniye ileri"
            title="+5 sn"
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full font-mono font-medium text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.94] touch-manipulation",
              isShortLandscape
                ? "h-7 px-1 text-[10px]"
                : "h-8 px-1 text-[10.5px] sm:h-9 sm:px-2 sm:text-[11px]"
            )}
          >
            <span>5</span>
            <RotateCw
              className={
                isShortLandscape ? "h-3 w-3" : "h-3 w-3 sm:h-3.5 sm:w-3.5"
              }
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            data-testid="real-media-next-seg-btn"
            onClick={() => handlePrevNextSegment(1)}
            aria-label="Sonraki cümle"
            title="Sonraki cümle"
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.92] touch-manipulation",
              isShortLandscape ? "h-7 w-7" : "h-8 w-8 sm:h-9 sm:w-9"
            )}
          >
            <SkipForward
              className={
                isShortLandscape
                  ? "h-3.5 w-3.5"
                  : "h-4 w-4 sm:h-[17px] sm:w-[17px]"
              }
              aria-hidden="true"
            />
          </button>
        </div>

        <div
          className={cn(
            "flex shrink-0 items-center",
            isShortLandscape ? "gap-0.5" : "gap-0.5 sm:gap-1"
          )}
        >
          <button
            type="button"
            data-testid="real-media-speed-btn"
            onClick={handleCycleSpeed}
            aria-label={`Oynatma hızı ${playbackRate}x`}
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-lg font-mono font-semibold text-foreground/85 transition-colors hover:bg-secondary touch-manipulation",
              isShortLandscape
                ? "h-7 px-1 text-[10.5px]"
                : "h-8 px-1.5 text-[11px] sm:px-2 sm:text-[11.5px]"
            )}
          >
            {playbackRate}×
          </button>

          <button
            type="button"
            data-testid="real-media-loop-btn"
            aria-pressed={loopSegment}
            aria-label={
              loopSegment ? "Cümle tekrarını kapat" : "Aktif cümleyi tekrarla"
            }
            onClick={handleToggleLoop}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1 rounded-lg font-medium transition-colors touch-manipulation",
              isShortLandscape
                ? "h-7 w-7"
                : "h-8 px-1.5 text-[11.5px] sm:px-2",
              loopSegment
                ? "bg-teal-500/15 text-teal-800 dark:bg-teal-400/20 dark:text-teal-200"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            {!isShortLandscape ? (
              <span className="hidden sm:inline">Tekrar</span>
            ) : null}
          </button>

          <button
            type="button"
            data-testid="real-media-tr-btn"
            aria-pressed={showTranslation}
            aria-label={
              showTranslation
                ? "Türkçe çeviriyi gizle"
                : "Türkçe çeviriyi göster"
            }
            onClick={() => setShowTranslation((v) => !v)}
            className={cn(
              "inline-flex shrink-0 items-center justify-center gap-1 rounded-lg font-mono font-semibold transition-colors touch-manipulation",
              isShortLandscape
                ? "h-7 px-1.5 text-[10.5px]"
                : "h-8 px-1.5 text-[11px] sm:px-2 sm:text-[11.5px]",
              showTranslation
                ? "bg-teal-500/15 text-teal-800 dark:bg-teal-400/20 dark:text-teal-200"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            {!isShortLandscape ? (
              showTranslation ? (
                <Eye className="hidden h-3.5 w-3.5 sm:inline" aria-hidden="true" />
              ) : (
                <EyeOff
                  className="hidden h-3.5 w-3.5 sm:inline"
                  aria-hidden="true"
                />
              )
            ) : null}
            <span>TR</span>
          </button>

          <button
            type="button"
            data-testid="real-media-fullscreen-btn"
            onClick={handleToggleFullscreen}
            aria-label="Tam ekran"
            title="Tam ekran (F)"
            className={cn(
              "inline-flex shrink-0 items-center justify-center rounded-lg text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.92] touch-manipulation",
              isShortLandscape ? "h-7 w-7" : "h-8 w-8"
            )}
          >
            <Maximize2 className="h-[15px] w-[15px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );

  return (
    <div
      ref={rootRef}
      data-testid="real-media-player"
      data-fullscreen={isFullscreen ? "true" : "false"}
      className={cn(
        "flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden",
        isFullscreen ? "gap-0" : isShortLandscape ? "gap-1.5" : "gap-2 sm:gap-3"
      )}
    >
      {/* Compact Single-Row Cinema Header (hidden during fullscreen cinema mode) */}
      {!isFullscreen ? (
        <header className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              data-testid="real-media-back-catalog-btn"
              onClick={handleBackToCatalog}
              aria-label="Sahne listesine dön"
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92] touch-manipulation",
                isShortLandscape ? "h-8 w-8" : "h-9 w-9"
              )}
            >
              <ArrowLeft
                className={isShortLandscape ? "h-4 w-4" : "h-[17px] w-[17px]"}
                aria-hidden="true"
              />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground sm:text-[11px]">
                <span className="shrink-0 font-semibold text-teal-700 dark:text-teal-300">
                  {activeClip.level}
                </span>
                <span aria-hidden="true" className="shrink-0">
                  ·
                </span>
                <span className="truncate">{activeClip.sourceName}</span>
              </div>
              <h2
                className={cn(
                  "truncate font-semibold leading-tight tracking-[-0.02em] text-foreground",
                  isShortLandscape
                    ? "text-[13.5px]"
                    : "text-[14.5px] sm:text-[17px]"
                )}
              >
                {cleanActiveTitle}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-testid="real-media-transcript-btn"
              onClick={() => setTranscriptSheetOpen(true)}
              aria-label="Tüm cümleleri ve ifadeleri aç"
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border/80 bg-card font-mono text-[11.5px] font-medium text-foreground/85 tabular-nums transition-colors hover:bg-secondary touch-manipulation",
                isShortLandscape ? "h-8 px-2.5" : "h-9 px-2.5 sm:px-3"
              )}
            >
              <List
                className="h-3.5 w-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <span data-testid="real-media-seg-counter">
                {safeActiveIdx + 1}/{activeClip.segments.length}
              </span>
            </button>

            <button
              type="button"
              data-testid="real-media-stage-menu-btn"
              onClick={() => setOptionsOpen(true)}
              aria-label="Oynatıcı seçenekleri"
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92] touch-manipulation",
                isShortLandscape ? "h-8 w-8" : "h-9 w-9"
              )}
            >
              <MoreHorizontal
                className={isShortLandscape ? "h-4 w-4" : "h-[17px] w-[17px]"}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>
      ) : null}

      {/* Main Single-Screen Cinema Grid:
          - Phone Portrait / Portrait Tablet: 3-row viewport-locked stack [Video | Live Subtitles (1fr) | Control Dock]
          - Phone Landscape (short height <= 520px): 2-column side-by-side [Left: Video + Compact Dock | Right: Full-Height Subtitles]
          - Desktop (lg:): 2-column studio [Left: Video + Control Dock + Scene Switcher | Right: Full-Height Live Subtitles]
          - Fullscreen: cinemaStageRef expands to fixed 100vw × 100dvh edge-to-edge black theater WITHOUT unmounting the YouTube iframe! */}
      <div
        className={cn(
          "grid min-h-0 flex-1 overflow-hidden",
          isShortLandscape
            ? "grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5"
            : "grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-2 sm:gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_minmax(0,1fr)] lg:gap-x-5 lg:gap-y-3"
        )}
      >
        {/* Cell 1: Chromeless 16:9 Cinema Video (persistent mount — NEVER unmounts iframe on fullscreen toggle!) */}
        <div
          className={cn(
            "flex flex-col gap-2",
            isShortLandscape
              ? "col-start-1 row-start-1 min-h-0 justify-center"
              : "shrink-0 lg:col-start-1 lg:row-start-1 lg:min-h-0"
          )}
        >
          <div
            ref={cinemaStageRef}
            data-testid="real-media-yt-wrapper"
            data-fullscreen={isFullscreen ? "true" : "false"}
            onPointerMove={(e) => {
              if (isFullscreen && e.pointerType === "mouse") {
                revealFsHud(2600);
              }
            }}
            className={cn(
              isFullscreen
                ? "fixed inset-0 z-[80] flex h-dvh w-screen items-center justify-center overflow-hidden bg-black select-none"
                : cn(
                    "relative mx-auto aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-border/75",
                    isShortLandscape
                      ? "max-h-full max-w-[min(100%,calc((100dvh-190px)*16/9))]"
                      : "max-w-[calc(35dvh*16/9)] sm:max-w-[min(100%,calc(42dvh*16/9))] lg:max-w-[min(100%,calc((100dvh-250px)*16/9))]"
                  )
            )}
          >
            {/* Exact 16:9 Cinema Aperture — fills maximum edge-to-edge area in fullscreen on ANY aspect ratio with optional Fit/Fill scaling */}
            <div
              style={
                isFullscreen && fsVideoScale > 1
                  ? { transform: `scale(${fsVideoScale})` }
                  : undefined
              }
              className={cn(
                "relative overflow-hidden bg-black transition-transform duration-200 ease-out",
                isFullscreen
                  ? "aspect-video h-[min(100dvh,calc(100vw*9/16))] w-[min(100vw,calc(100dvh*16/9))]"
                  : "h-full w-full"
              )}
            >
              {/*
                YouTube IFrame mounted inside vertical overscan aperture:
                16:9 video renders pixel-perfect in the exact visible 16:9 center with ZERO cropping,
                while any YouTube top title/share bar or bottom watermark sits completely outside the mask.
              */}
              <div
                ref={playerHostRef}
                className={cn(
                  "pointer-events-none absolute inset-x-0 w-full",
                  isFullscreen
                    ? "-top-[clamp(64px,14%,130px)] -bottom-[clamp(64px,14%,130px)] h-[calc(100%+clamp(128px,28%,260px))]"
                    : "-top-[64px] -bottom-[64px] h-[calc(100%+128px)]"
                )}
              />

              {/* Clean Poster Backdrop — conceals YouTube idle UI, paused related-videos wall, & end screen */}
              {showPosterBackdrop ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[5] bg-zinc-950"
                >
                  {!posterImgFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={posterUrl}
                      alt=""
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedPosterYoutubeId(activeClip.youtubeId)
                      }
                      className={cn(
                        "h-full w-full object-cover transition-opacity duration-200",
                        overlayMode === "ended"
                          ? "opacity-25"
                          : overlayMode === "paused"
                            ? "opacity-55"
                            : "opacity-100"
                      )}
                    />
                  ) : (
                    <div
                      className={cn(
                        "h-full w-full bg-gradient-to-br opacity-90",
                        CATEGORY_FALLBACK_TONE[activeClip.category]
                      )}
                    />
                  )}
                  {overlayMode === "ended" ? (
                    <div className="absolute inset-0 bg-black/55" />
                  ) : overlayMode === "paused" ? (
                    <div className="absolute inset-0 bg-black/30" />
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Pure Single-Tap Interactive Cinema Surface — ZERO play/pause/YouTube buttons on video; Replay appears ONLY when ended */}
            <button
              type="button"
              data-testid="real-media-video-tap-overlay"
              data-overlay-mode={overlayMode}
              onClick={handleVideoSurfaceTap}
              aria-label={
                isEnded
                  ? "Videoyu tekrar oynat"
                  : isPlaying
                    ? "Videoyu duraklat"
                    : "Videoyu oynat"
              }
              className="group absolute inset-0 z-10 flex cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring touch-manipulation"
            >
              {overlayMode === "buffering" ? (
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white">
                  <Loader2
                    className="h-5 w-5 animate-spin"
                    aria-hidden="true"
                  />
                </span>
              ) : overlayMode === "ended" ? (
                <span
                  data-testid="real-media-replay-btn"
                  className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-2.5 text-[14px] font-semibold text-zinc-950 shadow-xl ring-1 ring-black/10 transition-transform duration-150 group-hover:scale-[1.03] group-active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Tekrar İzle</span>
                </span>
              ) : null}
            </button>

            {/* Portrait-Only Discreet Bottom-Right Fullscreen Button on Video (YouTube-style one-tap entry) */}
            {showPortraitVideoFsBtn ? (
              <button
                type="button"
                data-testid="real-media-video-fs-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleFullscreen();
                }}
                aria-label="Videoyu tam ekran yap"
                title="Tam ekran (F)"
                className="absolute right-2.5 bottom-2.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black/62 text-white ring-1 ring-white/20 transition-transform hover:bg-black/82 active:scale-95 focus-visible:outline-2 focus-visible:outline-teal-300 touch-manipulation"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}

            {/* Fullscreen YouTube-Style English-Only Millisecond Word-Sync Subtitle Caption */}
            {showFsCaption && !anyFsOverlayPanelOpen ? (
              <FullscreenCinemaCaption
                segment={activeSegment}
                index={safeActiveIdx}
                activeWordIndex={activeWordIdx}
                passedUntilWordIndex={passedUntilWordIdx}
                largeFont={largeFont}
                wordHighlightEnabled={fsWordHighlightEnabled}
                tapMode={tapMode}
                ttsSpeakingThisRow={
                  audioSource === "tts" && ttsSpeakingIdx === safeActiveIdx
                }
                hudVisible={fsHudVisible}
                isShortLandscape={isShortLandscape}
                isPortraitFs={isPortrait}
                onSeekToWord={handleSeekToWord}
                onLookupWord={handleFullscreenLookupWord}
              />
            ) : null}

            {/* Fullscreen YouTube-Style Top Bar + Always-Accessible Top-Right Action Cluster */}
            {isFullscreen ? (
              <>
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 bg-gradient-to-b from-black/80 via-black/38 to-transparent px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-7 transition-opacity duration-200 sm:px-6",
                    fsHudVisible ? "opacity-100" : "opacity-0"
                  )}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      "flex min-w-0 items-center gap-2.5 pr-32",
                      fsHudVisible ? "pointer-events-auto" : "pointer-events-none"
                    )}
                  >
                    <button
                      type="button"
                      data-testid="real-media-fs-top-back-btn"
                      onClick={handleToggleFullscreen}
                      aria-label="Tam ekrandan çık"
                      title="Tam ekrandan çık (Esc)"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/15 transition-colors hover:bg-black/80 active:scale-95 touch-manipulation"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-white/70">
                        <span className="font-semibold text-teal-300">
                          {activeClip.level}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{activeClip.sourceName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {safeActiveIdx + 1}/{activeClip.segments.length}
                        </span>
                      </div>
                      <div className="truncate text-[14px] font-semibold text-white sm:text-[15.5px]">
                        {cleanActiveTitle}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top-Right YouTube-Style Cinema Actions: Bookmark · CC · Three-Dot Options (always gently reachable on touchscreens) */}
                {!anyFsOverlayPanelOpen ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      "absolute top-[max(0.75rem,env(safe-area-inset-top))] right-4 z-30 flex items-center gap-1.5 transition-opacity duration-200 sm:right-6",
                      fsHudVisible ? "opacity-100" : "opacity-45 hover:opacity-100"
                    )}
                  >
                    <button
                      type="button"
                      data-testid="real-media-fs-bookmark-btn"
                      aria-pressed={bookmarkedSet.has(activeSegment.id)}
                      onClick={() => {
                        revealFsHud(2600);
                        handleToggleBookmark(activeSegment.id);
                      }}
                      aria-label={
                        bookmarkedSet.has(activeSegment.id)
                          ? "Cümle yer imini kaldır"
                          : "Bu cümleyi işaretle"
                      }
                      title="Cümleyi işaretle"
                      className={cn(
                        "inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/62 ring-1 ring-white/18 transition-colors hover:bg-black/85 active:scale-95 touch-manipulation",
                        bookmarkedSet.has(activeSegment.id)
                          ? "text-amber-400"
                          : "text-white/90"
                      )}
                    >
                      <Bookmark
                        className={cn(
                          "h-4 w-4",
                          bookmarkedSet.has(activeSegment.id) && "fill-current"
                        )}
                        aria-hidden="true"
                      />
                    </button>

                    <button
                      type="button"
                      data-testid="real-media-fs-cc-btn"
                      aria-pressed={fsCaptionsEnabled}
                      onClick={() => {
                        revealFsHud(2600);
                        triggerHaptic("tap", settings.haptics);
                        setFsCaptionsEnabled((v) => !v);
                      }}
                      aria-label={
                        fsCaptionsEnabled
                          ? "İngilizce altyazıyı kapat"
                          : "İngilizce altyazıyı aç"
                      }
                      title="İngilizce Altyazı (CC)"
                      className={cn(
                        "inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/62 ring-1 transition-colors hover:bg-black/85 active:scale-95 touch-manipulation",
                        fsCaptionsEnabled
                          ? "text-teal-300 ring-teal-400/55"
                          : "text-white/70 ring-white/18"
                      )}
                    >
                      <Captions className="h-[17px] w-[17px]" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      data-testid="real-media-fs-menu-btn"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        setFsWordLookup(null);
                        setFsTranscriptOpen(false);
                        setFsOptionsOpen(true);
                      }}
                      aria-label="Tam ekran seçenekleri"
                      title="Seçenekler"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/62 text-white ring-1 ring-white/18 transition-colors hover:bg-black/85 active:scale-95 touch-manipulation"
                    >
                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}

                {/* Fullscreen Slim Bottom Timeline & Custom Learning Controls (single active scrubber instance — zero duplicate refs!) */}
                <div
                  data-testid="real-media-fs-hud"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 bottom-0 z-25 bg-gradient-to-t from-black/88 via-black/58 to-transparent px-4 pt-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-opacity duration-200 sm:px-6",
                    fsHudVisible ? "opacity-100" : "opacity-0"
                  )}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                      "mx-auto max-w-[940px] space-y-1.5",
                      fsHudVisible ? "pointer-events-auto" : "pointer-events-none"
                    )}
                  >
                    {/* Scrubber */}
                    <div className="flex items-center gap-2.5">
                      <span
                        ref={elapsedTextRef}
                        data-testid="real-media-elapsed"
                        className="w-[34px] shrink-0 font-mono text-[11px] text-white/80 tabular-nums"
                      />
                      <div
                        ref={scrubberSliderRef}
                        role="slider"
                        tabIndex={0}
                        aria-label="Zaman çizelgesi"
                        aria-valuemin={0}
                        aria-valuemax={Math.round(clipDuration)}
                        aria-valuenow={0}
                        data-testid="real-media-scrubber"
                        onPointerDown={(e) => {
                          revealFsHud(3000);
                          handleScrubberPointerDown(e);
                        }}
                        onPointerMove={handleScrubberPointerMove}
                        onPointerUp={handleScrubberPointerUp}
                        onPointerCancel={handleScrubberPointerCancel}
                        className="relative flex h-5 flex-1 cursor-pointer select-none items-center touch-none"
                      >
                        <div className="relative h-[5px] w-full overflow-hidden rounded-full bg-white/25">
                          <div
                            ref={scrubFillRef}
                            className="h-full w-full origin-left rounded-full bg-teal-400"
                          />
                          {activeClip.segments.slice(1).map((seg) => {
                            const pos = computeClipProgressRatio(
                              activeClip,
                              seg.startSec
                            );
                            return (
                              <span
                                key={seg.id}
                                aria-hidden="true"
                                style={{ left: `${pos * 100}%` }}
                                className="pointer-events-none absolute top-0 bottom-0 w-[1.5px] bg-black/75"
                              />
                            );
                          })}
                        </div>
                        <span
                          ref={scrubThumbRef}
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-950 bg-teal-400 shadow-xs"
                        />
                      </div>
                      <span className="w-[34px] shrink-0 text-right font-mono text-[11px] text-white/80 tabular-nums">
                        {formatMediaTimestamp(clipDuration)}
                      </span>
                    </div>

                    {/* Minimal Cinema Controls (NO play/pause clutter — video single tap controls play/pause!) */}
                    <div className="flex items-center justify-between gap-2 text-white">
                      <div className="flex items-center gap-0.5 sm:gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            revealFsHud(2600);
                            handlePrevNextSegment(-1);
                          }}
                          aria-label="Önceki cümle"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95 touch-manipulation"
                        >
                          <SkipBack className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            revealFsHud(2600);
                            handleJumpRelative(-5);
                          }}
                          aria-label="5 saniye geri"
                          className="inline-flex h-8 items-center gap-0.5 rounded-full px-1.5 font-mono text-[11px] text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95 touch-manipulation sm:px-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>5</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            revealFsHud(2600);
                            handleJumpRelative(5);
                          }}
                          aria-label="5 saniye ileri"
                          className="inline-flex h-8 items-center gap-0.5 rounded-full px-1.5 font-mono text-[11px] text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95 touch-manipulation sm:px-2"
                        >
                          <span>5</span>
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            revealFsHud(2600);
                            handlePrevNextSegment(1);
                          }}
                          aria-label="Sonraki cümle"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95 touch-manipulation"
                        >
                          <SkipForward className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-testid="real-media-fs-transcript-btn"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setFsOptionsOpen(false);
                            setFsWordLookup(null);
                            setFsTranscriptOpen(true);
                          }}
                          aria-label="Tüm cümleleri aç"
                          className="ml-0.5 inline-flex h-8 items-center gap-1 rounded-lg px-2 font-mono text-[11px] text-white/80 tabular-nums transition-colors hover:bg-white/15 hover:text-white touch-manipulation"
                        >
                          <List className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {safeActiveIdx + 1}/{activeClip.segments.length}
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center gap-0.5 sm:gap-1">
                        <button
                          type="button"
                          data-testid="real-media-fs-speed-btn"
                          onClick={() => {
                            revealFsHud(2600);
                            handleCycleSpeed();
                          }}
                          aria-label={`Oynatma hızı ${playbackRate}x`}
                          className="inline-flex h-8 items-center justify-center rounded-lg px-2 font-mono text-[11.5px] font-semibold text-white/90 transition-colors hover:bg-white/15 touch-manipulation"
                        >
                          {playbackRate}×
                        </button>
                        <button
                          type="button"
                          data-testid="real-media-fs-loop-btn"
                          aria-pressed={loopSegment}
                          onClick={() => {
                            revealFsHud(2600);
                            handleToggleLoop();
                          }}
                          aria-label={
                            loopSegment
                              ? "Cümle tekrarını kapat"
                              : "Aktif cümleyi tekrarla"
                          }
                          className={cn(
                            "inline-flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-[11.5px] font-medium transition-colors touch-manipulation",
                            loopSegment
                              ? "bg-teal-400/25 text-teal-200"
                              : "text-white/80 hover:bg-white/15 hover:text-white"
                          )}
                        >
                          <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Tekrar</span>
                        </button>
                        <button
                          type="button"
                          data-testid="real-media-fs-tap-mode-btn"
                          aria-pressed={tapMode === "lookup"}
                          onClick={() => {
                            revealFsHud(2600);
                            triggerHaptic("tap", settings.haptics);
                            setTapMode((m) => (m === "seek" ? "lookup" : "seek"));
                          }}
                          aria-label={
                            tapMode === "lookup"
                              ? "Sözlük modu açık, kelimeye atlamaya geç"
                              : "Sözlük modunu aç"
                          }
                          title={
                            tapMode === "lookup"
                              ? "Kelimeye tıklayınca sözlük açılır"
                              : "Kelimeye tıklayınca o ana atlar"
                          }
                          className={cn(
                            "inline-flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-[11.5px] font-medium transition-colors touch-manipulation",
                            tapMode === "lookup"
                              ? "bg-teal-400/25 text-teal-200"
                              : "text-white/80 hover:bg-white/15 hover:text-white"
                          )}
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Sözlük</span>
                        </button>
                        <button
                          type="button"
                          data-testid="real-media-fs-exit-btn"
                          onClick={handleToggleFullscreen}
                          aria-label="Tam ekrandan çık"
                          title="Tam ekrandan çık (Esc)"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/95 transition-colors hover:bg-white/15 hover:text-white active:scale-95 touch-manipulation sm:w-auto sm:gap-1 sm:px-2"
                        >
                          <Minimize2 className="h-4 w-4" aria-hidden="true" />
                          <span className="hidden text-[11.5px] font-medium sm:inline">
                            Çık
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Top-Layer-Safe Fullscreen Three-Dot Options Sheet */}
                <FullscreenCinemaOptionsSheet
                  open={fsOptionsOpen}
                  onClose={() => {
                    setFsOptionsOpen(false);
                    revealFsHud(2400);
                  }}
                  playbackRate={playbackRate}
                  onSelectPlaybackRate={handleSelectPlaybackRate}
                  captionsEnabled={fsCaptionsEnabled}
                  onToggleCaptions={() => {
                    triggerHaptic("tap", settings.haptics);
                    setFsCaptionsEnabled((v) => !v);
                  }}
                  wordHighlightEnabled={fsWordHighlightEnabled}
                  onToggleWordHighlight={() => {
                    triggerHaptic("tap", settings.haptics);
                    setFsWordHighlightEnabled((v) => !v);
                  }}
                  tapMode={tapMode}
                  onSelectTapMode={(mode) => {
                    triggerHaptic("tap", settings.haptics);
                    setTapMode(mode);
                  }}
                  loopSegment={loopSegment}
                  onToggleLoop={handleToggleLoop}
                  largeFont={largeFont}
                  onToggleLargeFont={() => {
                    triggerHaptic("tap", settings.haptics);
                    setLargeFont((v) => !v);
                  }}
                  videoFitMode={fsVideoFitMode}
                  onSelectVideoFitMode={(mode) => {
                    triggerHaptic("tap", settings.haptics);
                    setFsVideoFitMode(mode);
                  }}
                  syncOffsetMs={syncOffsetMs}
                  onAdjustSyncOffset={(delta) =>
                    setFineSyncOffset((s) => s + delta)
                  }
                  onResetSyncOffset={() => setFineSyncOffset(0)}
                  audioSource={audioSource}
                  onSwitchAudioSource={handleSwitchAudioSource}
                  activeSegmentNumber={safeActiveIdx + 1}
                  totalSegments={activeClip.segments.length}
                  onOpenTranscript={() => {
                    setFsOptionsOpen(false);
                    setFsTranscriptOpen(true);
                  }}
                  prevClip={prevClip}
                  nextClip={nextClip}
                  onSelectClip={(clip) => {
                    setFsOptionsOpen(false);
                    handleOpenClip(clip);
                  }}
                />

                {/* Top-Layer-Safe Fullscreen Transcript & Key Expressions Sheet */}
                <FullscreenCinemaTranscriptSheet
                  open={fsTranscriptOpen}
                  onClose={() => {
                    setFsTranscriptOpen(false);
                    revealFsHud(2400);
                  }}
                  clip={activeClip}
                  cleanTitle={cleanActiveTitle}
                  activeSegmentIndex={safeActiveIdx}
                  onSelectSegment={(idx) => {
                    setFsTranscriptOpen(false);
                    revealFsHud(2400);
                    handleSeekToSegment(idx);
                  }}
                />

                {/* Top-Layer-Safe Fullscreen Inline Offline Word Lookup Card */}
                <FullscreenWordLookupCard
                  lookup={fsWordLookup}
                  onClose={() => {
                    setFsWordLookup(null);
                    revealFsHud(2400);
                  }}
                  onSpeakWord={handleSpeakFullscreenWord}
                  onSeekToWord={(segIdx, wordIdx) => {
                    setFsWordLookup(null);
                    revealFsHud(2200);
                    handleSeekToWord(segIdx, wordIdx);
                  }}
                />
              </>
            ) : null}

            {/* Optional quick Next Scene pill when clip ends */}
            {isEnded && nextClip && !anyFsOverlayPanelOpen ? (
              <button
                type="button"
                data-testid="real-media-ended-next-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenClip(nextClip);
                }}
                className={cn(
                  "absolute right-3 z-25 inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-zinc-900/90 px-3.5 text-[12px] font-medium text-white ring-1 ring-white/20 transition-colors hover:bg-zinc-800 active:scale-95 touch-manipulation",
                  isFullscreen ? "bottom-[5.75rem] right-6" : "bottom-3"
                )}
              >
                <span>Sonraki Sahne</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Compact inline network/stall fallback notice (never causes page scroll) */}
          {(errorMsg || stallNotice) && audioSource === "youtube" ? (
            <div
              role="status"
              data-testid="real-media-error-banner"
              className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/[0.08] px-3 py-1.5 text-[11.5px] text-foreground/90"
            >
              <span className="flex min-w-0 items-center gap-1.5 truncate">
                <WifiOff
                  className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <span className="truncate">{errorMsg ?? stallNotice}</span>
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  data-testid="real-media-fallback-tts-btn"
                  onClick={() => startTtsFromSegment(safeActiveIdx)}
                  className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground"
                >
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                  <span>Çevrimdışı</span>
                </button>
                <button
                  type="button"
                  data-testid="real-media-retry-yt-btn"
                  onClick={handleRetryYoutube}
                  aria-label="Tekrar dene"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-foreground"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Cell 2: Focused Live Synchronized Subtitle Stage (NEVER scrolls the outer page; hidden in fullscreen so YouTube-style overlay takes over) */}
        {!isFullscreen ? (
        <section
          data-testid="real-media-reader"
          aria-label="Senkronize altyazı sahnesi"
          className={cn(
            "flex min-h-0 flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card",
            isShortLandscape
              ? "col-start-2 row-span-2 row-start-1 px-3 py-2"
              : "px-3.5 py-2.5 sm:px-5 sm:py-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:p-5"
          )}
        >
          {/* Top Utility Row: Tap Mode + Speaker + Bookmark */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/55 pb-2">
            <div
              role="group"
              aria-label="Kelimeye dokunma modu"
              className={cn(
                "relative grid shrink-0 grid-cols-2 rounded-lg bg-secondary/80 p-0.5",
                isShortLandscape ? "text-[10.5px]" : "text-[11.5px]"
              )}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0.5 right-0.5 left-0.5"
              >
                <span
                  style={{
                    transform: `translate3d(${tapMode === "lookup" ? 100 : 0}%, 0, 0)`,
                  }}
                  className="block h-full w-1/2 rounded-md bg-card shadow-2xs ring-1 ring-border/80 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </span>
              <button
                type="button"
                data-testid="real-media-tap-seek"
                aria-pressed={tapMode === "seek"}
                onClick={() => setTapMode("seek")}
                className={cn(
                  "relative z-10 min-h-[26px] rounded-md font-medium whitespace-nowrap transition-colors touch-manipulation",
                  isShortLandscape ? "px-1.5" : "px-2",
                  tapMode === "seek"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Kelimeye Atla
              </button>
              <button
                type="button"
                data-testid="real-media-tap-lookup"
                aria-pressed={tapMode === "lookup"}
                onClick={() => {
                  if (audioSource === "tts" && ttsSpeakingIdx !== null) {
                    stopTtsReader();
                  } else if (status === "playing" || status === "buffering") {
                    controllerRef.current?.pause();
                    clockRef.current = pauseMediaSyncClock(
                      clockRef.current,
                      performance.now()
                    );
                    setStatus("paused");
                  }
                  setTapMode("lookup");
                }}
                className={cn(
                  "relative z-10 min-h-[26px] rounded-md font-medium whitespace-nowrap transition-colors touch-manipulation",
                  isShortLandscape ? "px-1.5" : "px-2",
                  tapMode === "lookup"
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Sözlük Bak
              </button>
            </div>

            <div className="flex min-w-0 items-center gap-1.5">
              {activeSegment.speaker ? (
                <span className="truncate text-[11.5px] font-medium text-muted-foreground">
                  {activeSegment.speaker}
                </span>
              ) : (
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {formatMediaTimestamp(
                    Math.max(0, activeSegment.startSec - activeClip.clipStartSec)
                  )}
                </span>
              )}
              {syncOffsetMs !== 0 ? (
                <span className="hidden font-mono text-[10.5px] text-teal-700 tabular-nums sm:inline dark:text-teal-300">
                  {syncOffsetMs > 0 ? "+" : ""}
                  {syncOffsetMs}ms
                </span>
              ) : null}
              <button
                type="button"
                data-testid={`real-media-bookmark-${safeActiveIdx}`}
                onClick={() => handleToggleBookmark(activeSegment.id)}
                aria-pressed={bookmarkedSet.has(activeSegment.id)}
                aria-label={
                  bookmarkedSet.has(activeSegment.id)
                    ? "Cümle yer imini kaldır"
                    : "Bu cümleyi işaretle"
                }
                className={cn(
                  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors touch-manipulation",
                  bookmarkedSet.has(activeSegment.id)
                    ? "bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
                    : "text-muted-foreground/55 hover:bg-secondary hover:text-foreground"
                )}
              >
                <Bookmark
                  className={cn(
                    "h-3.5 w-3.5",
                    bookmarkedSet.has(activeSegment.id) && "fill-current"
                  )}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Center Focused Live Subtitle Area (updates in place for every sentence 1..N) */}
          <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* Subtle Previous Sentence Preview (tablet & desktop) */}
            {prevSegment ? (
              <button
                type="button"
                onClick={() => handleSeekToSegment(safeActiveIdx - 1)}
                className="mb-3 hidden w-full truncate text-left text-[13px] text-muted-foreground/45 transition-colors hover:text-muted-foreground sm:block"
              >
                {prevSegment.en}
              </button>
            ) : null}

            <FocusedCinemaSubtitle
              segment={activeSegment}
              index={safeActiveIdx}
              activeWordIndex={activeWordIdx}
              passedUntilWordIndex={passedUntilWordIdx}
              tapMode={tapMode}
              showTranslation={showTranslation}
              largeFont={largeFont}
              ttsSpeakingThisRow={
                audioSource === "tts" && ttsSpeakingIdx === safeActiveIdx
              }
              onSeekToWord={handleSeekToWord}
              onPauseForLookup={handlePauseForLookup}
            />
          </div>

          {/* Quiet Next Sentence Preview Footer (tappable to jump ahead — never scrolls page) */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/55 pt-2">
            {nextSegment ? (
              <button
                type="button"
                data-testid="real-media-next-preview-btn"
                onClick={() => handleSeekToSegment(safeActiveIdx + 1)}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[12px] text-muted-foreground/75 transition-colors hover:text-foreground touch-manipulation"
              >
                <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-[0.04em] text-muted-foreground/60">
                  Sonraki
                </span>
                <span className="truncate">{nextSegment.en}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReplayClip}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-teal-700 hover:underline dark:text-teal-300"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Son cümle · Sahneyi baştan izle</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTranscriptSheetOpen(true)}
              className="hidden shrink-0 text-[11.5px] font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
            >
              Tüm metin
            </button>
          </div>
        </section>
        ) : null}

        {/* Cell 3: SINGLE Control Dock (mounted ONLY when not in fullscreen so scrubber refs stay 1-to-1) */}
        {!isFullscreen
          ? renderControlDock(
              isShortLandscape
                ? "col-start-1 row-start-2 px-2.5 py-1.5"
                : "lg:col-start-1 lg:row-start-2"
            )
          : null}

        {/* Cell 4: Desktop Prev / Next Scene Switcher */}
        {!isFullscreen && (prevClip || nextClip) ? (
          <div className="hidden items-start justify-between gap-2 lg:col-start-1 lg:row-start-3 lg:flex">
            {prevClip ? (
              <button
                type="button"
                data-testid="real-media-prev-clip-btn"
                onClick={() => handleOpenClip(prevClip)}
                className="inline-flex min-h-[36px] max-w-[48%] items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 text-[12.5px] font-medium text-foreground/85 transition-colors hover:bg-secondary hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
                data-testid="real-media-next-clip-btn"
                onClick={() => handleOpenClip(nextClip)}
                className="inline-flex min-h-[36px] max-w-[48%] items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3 text-[12.5px] font-medium text-foreground/85 transition-colors hover:bg-secondary hover:text-foreground"
              >
                <span className="truncate">
                  {formatRealMediaCardTitle(nextClip)}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Full Transcript & Key Expressions Modal Sheet (on-demand — keeps main player 100% single-screen!) */}
      {transcriptSheetOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Tüm cümleler ve ifadeler"
              data-testid="real-media-transcript-sheet"
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
              onClick={(e) => {
                if (e.target === e.currentTarget) setTranscriptSheetOpen(false);
              }}
            >
              <div className="flex max-h-[82dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                <div className="flex shrink-0 items-center justify-between border-b border-border/80 px-5 py-3.5">
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-semibold text-foreground">
                      {cleanActiveTitle}
                    </h3>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {activeClip.segments.length} cümle · {activeClip.accentLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTranscriptSheetOpen(false)}
                    aria-label="Kapat"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
                  {/* All Sentences (tap any to jump directly) */}
                  <div className="divide-y divide-border/60 rounded-2xl border border-border/75 bg-background/50">
                    {activeClip.segments.map((seg, idx) => {
                      const isCurrent = idx === safeActiveIdx;
                      const relSec = Math.max(0, seg.startSec - activeClip.clipStartSec);
                      return (
                        <button
                          key={seg.id}
                          type="button"
                          data-testid={`real-media-sheet-seg-${idx}`}
                          onClick={() => {
                            setTranscriptSheetOpen(false);
                            handleSeekToSegment(idx);
                          }}
                          className={cn(
                            "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors hover:bg-secondary/60",
                            isCurrent && "bg-teal-500/[0.08]"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums",
                              isCurrent
                                ? "bg-teal-600 font-semibold text-white dark:bg-teal-400 dark:text-zinc-950"
                                : "bg-secondary text-muted-foreground"
                            )}
                          >
                            {formatMediaTimestamp(relSec)}
                          </span>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-[13.5px] font-medium leading-snug text-foreground">
                              {seg.en}
                            </p>
                            <p className="text-[12px] leading-snug text-muted-foreground">
                              {seg.tr}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Key Natural Expressions */}
                  {activeClip.keyExpressions.length > 0 ? (
                    <div className="rounded-2xl border border-border/75 bg-background/50 p-3.5">
                      <h4 className="text-[12px] font-semibold text-foreground">
                        Kesitteki Doğal Konuşma İfadeleri
                      </h4>
                      <div className="mt-2 space-y-1.5">
                        {activeClip.keyExpressions.map((expr) => (
                          <div key={expr.en} className="text-[12.5px] leading-snug">
                            <span className="font-semibold text-teal-800 dark:text-teal-200">
                              {expr.en}
                            </span>
                            <span className="mx-1.5 text-muted-foreground/60">—</span>
                            <span className="text-muted-foreground">{expr.tr}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Prev / Next Scene Navigation */}
                  {prevClip || nextClip ? (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      {prevClip ? (
                        <button
                          type="button"
                          onClick={() => handleOpenClip(prevClip)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 text-[12.5px] font-medium text-foreground hover:bg-secondary"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Önceki Sahne</span>
                        </button>
                      ) : (
                        <span />
                      )}
                      {nextClip ? (
                        <button
                          type="button"
                          onClick={() => handleOpenClip(nextClip)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:opacity-92"
                        >
                          <span>Sonraki Sahne</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Player Options Drawer */}
      {optionsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Oynatıcı seçenekleri"
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOptionsOpen(false);
              }}
            >
              <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                  <h3 className="text-[15px] font-semibold text-foreground">
                    Oynatıcı Seçenekleri
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOptionsOpen(false)}
                    aria-label="Kapat"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="divide-y divide-border/70 p-2">
                  {/* Audio Source Selector (Video Audio / Offline TTS) */}
                  <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-foreground">
                        Ses Kaynağı
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">
                        İnternetsiz ortamda çevrimdışı sese geçebilirsin
                      </div>
                    </div>
                    <div
                      role="group"
                      aria-label="Ses kaynağı"
                      className="grid shrink-0 grid-cols-2 rounded-lg bg-secondary/80 p-0.5 text-[11.5px]"
                    >
                      <button
                        type="button"
                        data-testid="real-media-source-youtube"
                        aria-pressed={audioSource === "youtube"}
                        onClick={() => handleSwitchAudioSource("youtube")}
                        className={cn(
                          "min-h-[30px] rounded-md px-2.5 font-medium transition-colors",
                          audioSource === "youtube"
                            ? "bg-card text-foreground shadow-2xs ring-1 ring-border/80"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Video
                      </button>
                      <button
                        type="button"
                        data-testid="real-media-source-tts"
                        aria-pressed={audioSource === "tts"}
                        onClick={() => handleSwitchAudioSource("tts")}
                        className={cn(
                          "min-h-[30px] rounded-md px-2.5 font-medium transition-colors",
                          audioSource === "tts"
                            ? "bg-card text-foreground shadow-2xs ring-1 ring-border/80"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Çevrimdışı
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setLargeFont((v) => !v);
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span className="flex items-center gap-2">
                      <Type className="h-4 w-4 text-muted-foreground" />
                      <span>Altyazı Yazı Boyutu</span>
                    </span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {largeFont ? "Büyük (A+)" : "Normal (A)"}
                    </span>
                  </button>

                  <div className="space-y-2.5 px-3.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[14px] font-medium text-foreground">
                          Senkron İnce Ayar
                        </div>
                        <div className="text-[11.5px] text-muted-foreground">
                          Bluetooth / cihaz gecikmesini ±50 ms ayarla
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[12px] tabular-nums">
                        <span
                          data-testid="rm-sync-value"
                          className="min-w-[54px] text-right font-semibold text-teal-700 dark:text-teal-300"
                        >
                          {syncOffsetMs > 0 ? "+" : ""}
                          {syncOffsetMs} ms
                        </span>
                        {syncOffsetMs !== 0 ? (
                          <button
                            type="button"
                            data-testid="rm-sync-reset"
                            onClick={() => setFineSyncOffset(0)}
                            className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            Sıfırla
                          </button>
                        ) : null}
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 font-mono text-[11.5px] tabular-nums">
                      <button
                        type="button"
                        data-testid="rm-sync-minus-250"
                        onClick={() => setFineSyncOffset((s) => s - 0.25)}
                        aria-label="Senkronu 250 milisaniye geri al"
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background font-medium hover:bg-secondary"
                      >
                        -250ms
                      </button>
                      <button
                        type="button"
                        data-testid="rm-sync-minus-50"
                        onClick={() => setFineSyncOffset((s) => s - 0.05)}
                        aria-label="Senkronu 50 milisaniye geri al"
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background font-medium hover:bg-secondary"
                      >
                        -50ms
                      </button>
                      <button
                        type="button"
                        data-testid="rm-sync-plus-50"
                        onClick={() => setFineSyncOffset((s) => s + 0.05)}
                        aria-label="Senkronu 50 milisaniye ileri al"
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background font-medium hover:bg-secondary"
                      >
                        +50ms
                      </button>
                      <button
                        type="button"
                        data-testid="rm-sync-plus-250"
                        onClick={() => setFineSyncOffset((s) => s + 0.25)}
                        aria-label="Senkronu 250 milisaniye ileri al"
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-border bg-background font-medium hover:bg-secondary"
                      >
                        +250ms
                      </button>
                    </div>
                  </div>

                  {onToggleTheme ? (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleTheme();
                        setOptionsOpen(false);
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span>
                        {resolvedTheme === "dark"
                          ? "Açık temaya geç"
                          : "Koyu temaya geç"}
                      </span>
                      {resolvedTheme === "dark" ? (
                        <Sun className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Moon className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      setOptionsOpen(false);
                      onOpenSettings();
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span className="flex items-center gap-2.5">
                      <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                      <span>Tüm Ayarlar</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
});
