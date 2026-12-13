"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AnimatePresence,
  m,
  useDragControls,
  type PanInfo,
} from "motion/react";
import { ArrowLeft, Check, X } from "lucide-react";
import { getDeckMeta, getTrackItems } from "@/lib/ingilizce/deck";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  shouldDismissSheetDrag,
  SPRING_BUTTON,
  SPRING_SHEET,
} from "@/lib/ingilizce/motion-presets";
import { stopSpeech } from "@/lib/ingilizce/speech";
import type {
  EnglishSettings,
  LexiconBundle,
  LexiconItem,
  MasteryStatus,
  ProgressRecord,
} from "@/lib/ingilizce/types";
import {
  createNetworkTrail,
  getActiveTrailItem,
  jumpToNetworkTrailIndex,
  popNetworkTrail,
  pushNetworkTrail,
  type NetworkJumpReason,
  type NetworkTrailState,
} from "@/lib/ingilizce/word-network";
import { cn } from "@/lib/utils";
import { CardFace } from "./card-face";
import { NetworkBreadcrumbBar } from "./network-breadcrumb-bar";
import {
  useIsRangeSelecting,
  useRegisterWordLookupCardNavigator,
  useWordLookup,
} from "./word-lookup-popover";

export interface AudioQuizWordModalProps {
  item: LexiconItem | null;
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  onClose: () => void;
  onMarkStatus: (
    id: string,
    status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">
  ) => void;
}

export const AudioQuizWordModal = memo(function AudioQuizWordModal({
  item,
  bundle,
  progress,
  settings,
  onClose,
  onMarkStatus,
}: AudioQuizWordModalProps) {
  const wordLookup = useWordLookup();
  const isRangeSelecting = useIsRangeSelecting();
  const dragControls = useDragControls();
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const [trail, setTrail] = useState<NetworkTrailState | null>(() =>
    item ? createNetworkTrail(item) : null
  );
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Dışarıdan yeni bir kelime açıldığında veya kapatıldığında izi senkronize et
  useEffect(() => {
    if (!item) {
      setTrail(null);
      return;
    }
    setTrail(createNetworkTrail(item));
  }, [item]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const activeItem = trail ? getActiveTrailItem(trail) : null;
  const isTrailExploring = Boolean(trail && trail.stack.length > 0);

  const handleClose = useCallback(() => {
    wordLookup?.closeLookup();
    stopSpeech();
    onClose();
  }, [onClose, wordLookup]);

  const handleOpenNetworkCard = useCallback(
    (targetItem: LexiconItem, via: NetworkJumpReason) => {
      wordLookup?.closeLookup();
      stopSpeech();
      setTrail((prev) =>
        prev
          ? pushNetworkTrail(prev, targetItem, via)
          : createNetworkTrail(targetItem)
      );
    },
    [wordLookup]
  );

  const handleStepBack = useCallback(() => {
    wordLookup?.closeLookup();
    stopSpeech();
    setTrail((prev) => (prev ? popNetworkTrail(prev) : null));
  }, [wordLookup]);

  const handleJumpToAnchor = useCallback(() => {
    wordLookup?.closeLookup();
    stopSpeech();
    setTrail((prev) => (prev ? jumpToNetworkTrailIndex(prev, -1) : null));
  }, [wordLookup]);

  const handleJumpToIndex = useCallback(
    (stackIndex: number) => {
      wordLookup?.closeLookup();
      stopSpeech();
      setTrail((prev) =>
        prev ? jumpToNetworkTrailIndex(prev, stackIndex) : null
      );
    },
    [wordLookup]
  );

  useRegisterWordLookupCardNavigator(trail ? handleOpenNetworkCard : null);

  useEffect(() => {
    if (activeItem?.id) {
      bodyRef.current?.scrollTo({ top: 0 });
    }
  }, [activeItem?.id]);

  // ESC: kelime ağı keşfindeyken bir adım geri döner, kökteyken pencereyi kapatır
  useEffect(() => {
    if (!trail) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (trail.stack.length > 0) {
        handleStepBack();
      } else {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose, handleStepBack, trail]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (shouldDismissSheetDrag(info.offset.y, info.velocity.y)) {
        handleClose();
      }
    },
    [handleClose]
  );

  const activeTrack = activeItem?.t;
  const sameDeckItems = useMemo(() => {
    if (
      activeTrack !== "PV" &&
      activeTrack !== "GK" &&
      activeTrack !== "ED"
    ) {
      return undefined;
    }
    return getTrackItems(bundle, activeTrack);
  }, [activeTrack, bundle]);

  const deckLabel = useMemo(() => {
    if (!activeItem) return "";
    const meta = getDeckMeta(activeItem.t);
    return meta ? `${activeItem.t} · ${meta.label}` : activeItem.t;
  }, [activeItem]);

  const activeStatus: MasteryStatus = activeItem
    ? (progress[activeItem.id]?.status ?? "none")
    : "none";

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {activeItem && trail ? (
        <m.div
          key="audio-quiz-word-modal-backdrop"
          data-testid="audio-quiz-word-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[140] flex items-end justify-center bg-black/45 md:items-center md:bg-black/40 md:p-4 md:backdrop-blur-[6px]"
          onClick={handleClose}
        >
          <m.div
            key={trail.anchor.id}
            role="dialog"
            aria-modal="true"
            aria-label={`${activeItem.w} kelime detayları`}
            data-testid="audio-quiz-word-modal"
            data-item-id={activeItem.id}
            initial={{ opacity: 0, y: 38, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.98 }}
            transition={SPRING_SHEET}
            drag={isMobileViewport && !isRangeSelecting ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            onClick={(event) => event.stopPropagation()}
            className="ingilizce-scope glass-sheet flex max-h-[86dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-[30px] md:rounded-[28px]"
          >
            {/* Mobil sürükleme tutamacı */}
            <div
              onPointerDown={(event) => {
                if (isMobileViewport && !isRangeSelecting) {
                  dragControls.start(event);
                }
              }}
              className="shrink-0 cursor-grab pt-2.5 pb-1 touch-none active:cursor-grabbing md:hidden"
            >
              <div
                aria-hidden="true"
                className="mx-auto h-1.5 w-11 rounded-full bg-foreground/20"
              />
            </div>

            {/* Üst başlık çubuğu: seviye/iz + her an tek dokunuşla Kapat düğmesi */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 py-2.5">
              {isTrailExploring ? (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <button
                    type="button"
                    data-testid="audio-quiz-word-modal-step-back"
                    onClick={handleStepBack}
                    aria-label="Önceki kelimeye dön"
                    className="glass-control inline-flex h-9 w-9 min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <NetworkBreadcrumbBar
                    trail={trail}
                    onJumpToAnchor={handleJumpToAnchor}
                    onJumpToIndex={handleJumpToIndex}
                  />
                </div>
              ) : (
                <div className="flex min-w-0 items-center gap-2">
                  <span className="font-mono text-xs font-semibold tracking-tight text-teal-700 dark:text-teal-400">
                    {activeItem.t}
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground/50">
                    ·
                  </span>
                  <span className="truncate text-xs font-medium text-muted-foreground">
                    {deckLabel.includes("·")
                      ? deckLabel.split("·")[1]?.trim()
                      : "Kelime detayı"}
                  </span>
                </div>
              )}

              <m.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-word-modal-close"
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  handleClose();
                }}
                aria-label="Detay penceresini kapat"
                className="glass-control inline-flex h-9 w-9 min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full text-foreground/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </m.button>
            </div>

            {/* Kelime detayları, tüm örnek cümleler, diyaloglar, Blok röntgeni ve Kelime ağı */}
            <div
              ref={bodyRef}
              className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
            >
              <CardFace
                key={activeItem.id}
                item={activeItem}
                revealed={true}
                accent={settings.accent}
                rate={settings.rate}
                sentenceReadingMode={settings.sentenceReadingMode}
                compact
                sameDeckItems={sameDeckItems}
                progress={progress}
                onOpenNetworkCard={handleOpenNetworkCard}
              />
            </div>

            {/* Alt hızlı işaretleme çubuğu */}
            <div className="flex shrink-0 items-center justify-center gap-3 border-t border-border/70 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <m.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-word-modal-unknown"
                onClick={() => {
                  triggerHaptic("unknown", settings.haptics);
                  onMarkStatus(activeItem.id, "bilmiyorum");
                }}
                aria-label="Bilmiyorum olarak işaretle"
                aria-pressed={activeStatus === "bilmiyorum"}
                className={cn(
                  "inline-flex h-11 min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors touch-manipulation",
                  activeStatus === "bilmiyorum"
                    ? "border-rose-600 bg-rose-600 text-white dark:border-rose-500 dark:bg-rose-600"
                    : "border-rose-300/80 bg-card text-rose-700 hover:bg-rose-50 dark:border-rose-500/35 dark:text-rose-400 dark:hover:bg-rose-950/40"
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Bilmiyorum</span>
              </m.button>

              <m.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={SPRING_BUTTON}
                data-testid="audio-quiz-word-modal-known"
                onClick={() => {
                  triggerHaptic("known", settings.haptics);
                  onMarkStatus(activeItem.id, "biliyorum");
                }}
                aria-label="Biliyorum olarak işaretle"
                aria-pressed={activeStatus === "biliyorum"}
                className={cn(
                  "inline-flex h-11 min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors touch-manipulation",
                  activeStatus === "biliyorum"
                    ? "border-teal-600 bg-teal-600 text-white dark:border-teal-500 dark:bg-teal-600"
                    : "border-teal-300/80 bg-card text-teal-700 hover:bg-teal-50 dark:border-teal-500/35 dark:text-teal-400 dark:hover:bg-teal-950/40"
                )}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Biliyorum</span>
              </m.button>
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
});
