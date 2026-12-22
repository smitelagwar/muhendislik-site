"use client";

import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  AnimatePresence,
  m,
  useDragControls,
  type PanInfo,
} from "motion/react";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowLeft,
  BookOpen,
  Check,
  GraduationCap,
  Headphones,
  LayoutGrid,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import { getTrackItems } from "@/lib/ingilizce/deck";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { filterLexicon } from "@/lib/ingilizce/lexicon-loader";
import {
  shouldDismissSheetDrag,
  SPRING_BUTTON,
  SPRING_SHEET,
} from "@/lib/ingilizce/motion-presets";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import {
  evaluateRowSwipeMove,
  shouldCommitRowSwipe,
  WORD_LIST_DECK_CHIPS,
  WORD_LIST_STATUS_CHIPS,
  type RowSwipeMarkAction,
} from "@/lib/ingilizce/row-swipe";
import { stopSpeech } from "@/lib/ingilizce/speech";
import type {
  EnglishSettings,
  LexiconBundle,
  LexiconItem,
  LexiconTrack,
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

import { PWAInstallButton } from "./pwa-controls";

const numberFmt = new Intl.NumberFormat("tr-TR");

export interface WordListProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  resolvedTheme?: ResolvedTheme;
  closeSheetRef?: { current: (() => void) | null };
  onBack: () => void;
  onNavigateGrammar?: () => void;
  onNavigateAudioQuiz?: () => void;
  onToggleTheme?: () => void;
  onOpenSettings?: () => void;
  onMarkItem: (id: string, status: RowSwipeMarkAction) => void;
}

interface SwipeableWordRowProps {
  item: LexiconItem;
  itemStatus: MasteryStatus;
  top: number;
  height: number;
  hapticsEnabled: boolean;
  onOpen: (item: LexiconItem) => void;
  onSwipeMark: (id: string, status: RowSwipeMarkAction) => void;
}

const SwipeableWordRow = memo(function SwipeableWordRow({
  item,
  itemStatus,
  top,
  height,
  hapticsEnabled,
  onOpen,
  onSwipeMark,
}: SwipeableWordRowProps) {
  const [swipeDir, setSwipeDir] = useState<-1 | 0 | 1>(0);
  const [readyDir, setReadyDir] = useState<-1 | 0 | 1>(0);

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    locked: boolean;
    cancelled: boolean;
    moved: boolean;
    wasReady: boolean;
    currentDir: -1 | 0 | 1;
  } | null>(null);
  const suppressNextClickRef = useRef(false);

  const applyRowTransform = useCallback((offsetX: number, dragging: boolean) => {
    const el = btnRef.current;
    if (!el) return;
    el.style.transition = dragging
      ? "none"
      : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
    el.style.transform =
      offsetX !== 0 ? `translate3d(${offsetX}px, 0, 0)` : "";
  }, []);

  const handleTouchStart = useCallback((event: ReactTouchEvent) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    const now = performance.now();
    gestureRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastTime: now,
      velocityX: 0,
      locked: false,
      cancelled: false,
      moved: false,
      wasReady: false,
      currentDir: 0,
    };
  }, []);

  const handleTouchMove = useCallback(
    (event: ReactTouchEvent) => {
      const g = gestureRef.current;
      if (!g || g.cancelled || event.touches.length !== 1) return;

      const touch = event.touches[0];
      const result = evaluateRowSwipeMove({
        startX: g.startX,
        startY: g.startY,
        currentX: touch.clientX,
        currentY: touch.clientY,
        locked: g.locked,
      });

      if (result.cancelled) {
        g.cancelled = true;
        if (g.locked) {
          applyRowTransform(0, false);
          g.currentDir = 0;
          setSwipeDir(0);
          setReadyDir(0);
        }
        return;
      }

      if (!result.active) return;

      const now = performance.now();
      const dt = Math.max(1, now - g.lastTime);
      g.velocityX = (touch.clientX - g.lastX) / dt;
      g.lastX = touch.clientX;
      g.lastTime = now;
      g.locked = true;
      g.moved = true;

      // Direct GPU transform mutation (0 React re-renders during drag)
      applyRowTransform(result.offsetX, true);

      const nextDir: -1 | 0 | 1 =
        result.offsetX > 0 ? 1 : result.offsetX < 0 ? -1 : 0;
      if (nextDir !== g.currentDir) {
        g.currentDir = nextDir;
        setSwipeDir(nextDir);
      }

      if (result.ready && !g.wasReady) {
        g.wasReady = true;
        triggerHaptic("tap", hapticsEnabled);
        setReadyDir(result.direction);
      } else if (!result.ready && g.wasReady) {
        g.wasReady = false;
        setReadyDir(0);
      }
    },
    [applyRowTransform, hapticsEnabled]
  );

  const finishTouch = useCallback(
    (commitAllowed: boolean) => {
      const g = gestureRef.current;
      gestureRef.current = null;
      if (!g) return;

      if (g.moved) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 320);

        if (commitAllowed && !g.cancelled) {
          const dx = g.lastX - g.startX;
          const decision = shouldCommitRowSwipe({
            dx,
            velocityX: g.velocityX,
          });
          if (decision) {
            triggerHaptic(
              decision === "biliyorum" ? "known" : "unknown",
              hapticsEnabled
            );
            onSwipeMark(item.id, decision);
          }
        }
      }

      applyRowTransform(0, false);
      setSwipeDir(0);
      setReadyDir(0);
    },
    [applyRowTransform, hapticsEnabled, item.id, onSwipeMark]
  );

  const handleClick = useCallback(() => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    triggerHaptic("tap", hapticsEnabled);
    onOpen(item);
  }, [hapticsEnabled, item, onOpen]);

  const showUnderlay = swipeDir !== 0;
  const isRightReveal = swipeDir > 0;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: `${height}px`,
        transform: `translate3d(0, ${top}px, 0)`,
        contain: "layout style paint",
      }}
      className="overflow-hidden border-b border-border/60"
    >
      {/* Kaydırma arkasındaki hızlı işaretleme katmanı */}
      {showUnderlay ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center px-4 text-xs font-semibold tracking-wide text-white transition-colors",
            isRightReveal
              ? "justify-start bg-emerald-600 dark:bg-emerald-500"
              : "justify-end bg-rose-600 dark:bg-rose-500"
          )}
        >
          <span
            className={cn(
              "inline-flex items-center gap-1.5 transition-transform duration-150",
              readyDir !== 0 ? "scale-105 opacity-100" : "scale-95 opacity-80"
            )}
          >
            {isRightReveal ? (
              <>
                <Check className="h-4 w-4" />
                <span>Biliyorum</span>
              </>
            ) : (
              <>
                <span>Bilmiyorum</span>
                <X className="h-4 w-4" />
              </>
            )}
          </span>
        </div>
      ) : null}

      {/* Ön yüz satır */}
      <button
        ref={btnRef}
        type="button"
        data-testid="word-list-row"
        data-item-id={item.id}
        data-status={itemStatus}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={() => finishTouch(true)}
        onTouchCancel={() => finishTouch(false)}
        className={cn(
          "relative flex h-full w-full items-center justify-between gap-3 px-4 text-left touch-pan-y select-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:outline-none",
          showUnderlay && "bg-card"
        )}
      >
        <span className="min-w-0 max-w-[44%] shrink-0 truncate text-[15px] font-medium text-foreground">
          {item.w}
        </span>
        <span className="min-w-0 flex-1 truncate text-right text-sm text-muted-foreground">
          {item.tr}
        </span>
        <span
          aria-label={
            itemStatus === "biliyorum"
              ? "Biliyorum"
              : itemStatus === "bilmiyorum"
                ? "Bilmiyorum"
                : "Bakılmadı"
          }
          className={cn(
            "h-2.5 w-2.5 shrink-0 rounded-full transition-colors",
            itemStatus === "biliyorum" && "bg-emerald-600 dark:bg-emerald-400",
            itemStatus === "bilmiyorum" && "bg-rose-600 dark:bg-rose-400",
            itemStatus === "none" &&
              "border border-muted-foreground/45 bg-transparent"
          )}
        />
      </button>
    </div>
  );
});

interface VirtualizedWordRowsProps {
  items: readonly LexiconItem[];
  progress: Record<string, ProgressRecord>;
  hapticsEnabled: boolean;
  isMobileViewport: boolean;
  resetScrollKey: string;
  onOpenRow: (item: LexiconItem) => void;
  onMarkItem: (id: string, status: RowSwipeMarkAction) => void;
}

const VirtualizedWordRows = memo(function VirtualizedWordRows({
  items,
  progress,
  hapticsEnabled,
  isMobileViewport,
  resetScrollKey,
  onOpenRow,
  onMarkItem,
}: VirtualizedWordRowsProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 56,
    overscan: isMobileViewport ? 3 : 7,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [resetScrollKey]);

  return (
    <div
      ref={scrollRef}
      data-testid="word-list-scroll"
      className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-6"
    >
      <div className="mx-auto w-full max-w-[680px]">
        {items.length === 0 ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            Eşleşen kelime bulunamadı.
          </div>
        ) : (
          <div
            className="virtual-list-surface relative w-full overflow-hidden rounded-[26px]"
            style={{ height: `${virtualizer.getTotalSize()}px` }}
          >
            {virtualizer.getVirtualItems().map((vRow) => {
              const item = items[vRow.index];
              const itemStatus = progress[item.id]?.status ?? "none";

              return (
                <SwipeableWordRow
                  key={item.id}
                  item={item}
                  itemStatus={itemStatus}
                  top={vRow.start}
                  height={vRow.size}
                  hapticsEnabled={hapticsEnabled}
                  onOpen={onOpenRow}
                  onSwipeMark={onMarkItem}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});

export const WordList = memo(function WordList({
  bundle,
  progress,
  settings,
  resolvedTheme = "dark",
  closeSheetRef,
  onBack,
  onNavigateGrammar,
  onNavigateAudioQuiz,
  onToggleTheme,
  onOpenSettings,
  onMarkItem,
}: WordListProps) {
  const [query, setQuery] = useState("");
  const [deck, setDeck] = useState<LexiconTrack | "ALL">("ALL");
  const [status, setStatus] = useState<MasteryStatus | "ALL">("ALL");
  const [sheetTrail, setSheetTrail] = useState<NetworkTrailState | null>(null);
  const sheetBodyRef = useRef<HTMLDivElement | null>(null);
  const wordLookup = useWordLookup();
  const isRangeSelecting = useIsRangeSelecting();
  const sheetDragControls = useDragControls();
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767px)").matches
      : true
  );

  const selectedItem = sheetTrail ? getActiveTrailItem(sheetTrail) : null;
  const isTrailExploring = Boolean(sheetTrail && sheetTrail.stack.length > 0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (event: MediaQueryListEvent) =>
      setIsMobileViewport(event.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const closeSheet = useCallback(() => {
    wordLookup?.closeLookup();
    stopSpeech();
    setSheetTrail(null);
  }, [wordLookup]);

  const handleOpenRow = useCallback((item: LexiconItem) => {
    setSheetTrail(createNetworkTrail(item));
  }, []);

  const handleOpenNetworkCard = useCallback(
    (targetItem: LexiconItem, via: NetworkJumpReason) => {
      wordLookup?.closeLookup();
      stopSpeech();
      setSheetTrail((prev) =>
        prev
          ? pushNetworkTrail(prev, targetItem, via)
          : createNetworkTrail(targetItem)
      );
    },
    [wordLookup]
  );

  const handleSheetStepBack = useCallback(() => {
    wordLookup?.closeLookup();
    stopSpeech();
    setSheetTrail((prev) => (prev ? popNetworkTrail(prev) : null));
  }, [wordLookup]);

  const handleSheetJumpToAnchor = useCallback(() => {
    wordLookup?.closeLookup();
    stopSpeech();
    setSheetTrail((prev) =>
      prev ? jumpToNetworkTrailIndex(prev, -1) : null
    );
  }, [wordLookup]);

  const handleSheetJumpToIndex = useCallback(
    (stackIndex: number) => {
      wordLookup?.closeLookup();
      stopSpeech();
      setSheetTrail((prev) =>
        prev ? jumpToNetworkTrailIndex(prev, stackIndex) : null
      );
    },
    [wordLookup]
  );

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  // Expose imperative close hook so keep-alive tab switches can dismiss open sheet without re-rendering WordList
  useEffect(() => {
    if (!closeSheetRef) return;
    closeSheetRef.current = () => {
      wordLookup?.closeLookup();
      setSheetTrail((prev) => (prev ? null : prev));
    };
    return () => {
      closeSheetRef.current = null;
    };
  }, [closeSheetRef, wordLookup]);

  useRegisterWordLookupCardNavigator(
    sheetTrail ? handleOpenNetworkCard : null
  );

  useEffect(() => {
    if (selectedItem?.id) {
      sheetBodyRef.current?.scrollTo({ top: 0 });
    }
  }, [selectedItem?.id]);

  const handleSheetDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (shouldDismissSheetDrag(info.offset.y, info.velocity.y)) {
        closeSheet();
      }
    },
    [closeSheet]
  );

  const selectedTrack = selectedItem?.t;
  const selectedSameDeckItems = useMemo(() => {
    if (
      selectedTrack !== "PV" &&
      selectedTrack !== "GK" &&
      selectedTrack !== "ED"
    ) {
      return undefined;
    }
    return getTrackItems(bundle, selectedTrack);
  }, [bundle, selectedTrack]);

  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(
    () => filterLexicon(bundle, progress, { deck, status, query: deferredQuery }),
    [bundle, deck, deferredQuery, progress, status]
  );

  const resetScrollKey = `${deck}|${status}|${query}`;

  // Seçili kart paneli: keşifteyken ESC bir adım geri döner, kökteyken paneli kapatır
  useEffect(() => {
    if (!sheetTrail) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (sheetTrail.stack.length > 0) {
          handleSheetStepBack();
        } else {
          closeSheet();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeSheet, handleSheetStepBack, sheetTrail]);

  const selectedStatus: MasteryStatus = selectedItem
    ? (progress[selectedItem.id]?.status ?? "none")
    : "none";

  return (
    <div
      data-testid="word-list-screen"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Üst başlık — masaüstünde tüm sekmelerle tutarlı 4-sekme gezinme çubuğu */}
      <header className="pt-safe mx-auto flex min-h-14 w-full max-w-[680px] shrink-0 items-center justify-between gap-4 px-4 lg:min-h-16 lg:max-w-[1040px] lg:px-8">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="list-back-btn"
            onClick={onBack}
            aria-label="Destelere dön"
            className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-foreground/85 transition-[transform,color] duration-150 ease-out hover:text-foreground active:scale-[0.92] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:inline-flex"
          >
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <h1 className="text-[19px] font-semibold tracking-[-0.025em] text-foreground whitespace-nowrap">
            <span className="lg:hidden">Sözlük</span>
            <span className="hidden lg:inline">İngilizce</span>
          </h1>
        </div>

        {/* Desktop 4-link primary navigation matching Anasayfa / Gramer / Duy ve Seç */}
        <nav
          aria-label="Ana bölümler"
          className="hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Anasayfa</span>
          </button>

          {onNavigateGrammar ? (
            <button
              type="button"
              onClick={onNavigateGrammar}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
            >
              <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Gramer</span>
            </button>
          ) : null}

          {onNavigateAudioQuiz ? (
            <button
              type="button"
              onClick={onNavigateAudioQuiz}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
            >
              <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Duy ve Seç</span>
            </button>
          ) : null}

          <button
            type="button"
            aria-current="page"
            data-testid="desktop-nav-list-active"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-card px-3.5 text-[13.5px] font-medium whitespace-nowrap text-foreground shadow-xs ring-1 ring-border"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sözlük</span>
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <span
            data-testid="word-list-count"
            className="pr-1 font-mono text-xs tabular-nums text-muted-foreground lg:pr-2"
          >
            {numberFmt.format(filtered.length)}
          </span>
          <PWAInstallButton variant="compact" />
          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                resolvedTheme === "dark"
                  ? "Açık temaya geç"
                  : "Koyu temaya geç"
              }
              className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 transition-[transform,color] duration-150 ease-out hover:text-foreground active:scale-[0.92] lg:inline-flex"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          ) : null}
          {onOpenSettings ? (
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Ayarlar"
              className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 transition-[transform,color] duration-150 ease-out hover:text-foreground active:scale-[0.92] lg:inline-flex"
            >
              <SlidersHorizontal
                className="h-[17px] w-[17px]"
                aria-hidden="true"
              />
            </button>
          ) : null}
        </div>
      </header>

      {/* Arama ve yatay kaydırılabilir dokunmatik filtre çipleri */}
      <div className="mx-auto w-full max-w-[680px] shrink-0 space-y-2 px-4 pt-1 pb-2.5">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 z-10 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="text"
            role="searchbox"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Kelime veya anlam ara..."
            aria-label="Kelime veya anlam ara"
            data-testid="word-list-search"
            className="glass-control h-11 w-full rounded-2xl pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-foreground/40 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Aramayı temizle"
              className="absolute right-1 z-10 inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Durum filtre çipleri */}
        <div
          role="group"
          aria-label="Durum filtresi"
          data-testid="word-list-status-chips"
          className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5"
        >
          {WORD_LIST_STATUS_CHIPS.map((chip) => {
            const active = status === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                data-testid={`status-chip-${chip.value}`}
                aria-pressed={active}
                aria-label={chip.ariaLabel}
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  setStatus(chip.value);
                }}
                className={cn(
                  "inline-flex h-9 min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors active:scale-[0.97] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/75 bg-background/60 text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                )}
              >
                {chip.value === "biliyorum" ? (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400"
                  />
                ) : chip.value === "bilmiyorum" ? (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400"
                  />
                ) : null}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Deste yatay kaydırılabilir çip şeridi */}
        <div
          role="group"
          aria-label="Deste filtresi"
          data-testid="word-list-deck-chips"
          className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-0.5"
        >
          {WORD_LIST_DECK_CHIPS.map((chip) => {
            const active = deck === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                data-testid={`deck-chip-${chip.value}`}
                aria-pressed={active}
                aria-label={chip.ariaLabel}
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  setDeck(chip.value);
                }}
                className={cn(
                  "inline-flex h-9 min-h-[36px] shrink-0 items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-colors active:scale-[0.97] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  chip.value !== "ALL" && "font-mono",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/75 bg-background/60 text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
                )}
              >
                {chip.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sanallaştırılmış liste (header ve filtrelerden izole, 60fps mobil kaydırma) */}
      <VirtualizedWordRows
        items={filtered}
        progress={progress}
        hapticsEnabled={settings.haptics}
        isMobileViewport={isMobileViewport}
        resetScrollKey={resetScrollKey}
        onOpenRow={handleOpenRow}
        onMarkItem={onMarkItem}
      />

      {/* Satıra dokununca alttan açılan animasyonlu kart paneli */}
      <AnimatePresence>
        {selectedItem && sheetTrail ? (
          <m.div
            key="word-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-center md:bg-black/40 md:p-4 md:backdrop-blur-[6px]"
            onClick={closeSheet}
          >
            <m.div
              key={sheetTrail.anchor.id}
              role="dialog"
              aria-modal="true"
              aria-label={selectedItem.w}
              data-testid="word-detail-sheet"
              data-item-id={selectedItem.id}
              initial={{ opacity: 0, y: 38, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 28, scale: 0.98 }}
              transition={SPRING_SHEET}
              drag={isMobileViewport && !isRangeSelecting ? "y" : false}
              dragControls={sheetDragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.05, bottom: 0.45 }}
              onDragEnd={handleSheetDragEnd}
              onClick={(event) => event.stopPropagation()}
              className="glass-sheet flex max-h-[84dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[30px] md:rounded-[28px]"
            >
              {/* Mobil sürükleme tutamacı */}
              <div
                onPointerDown={(event) => {
                  if (isMobileViewport && !isRangeSelecting) {
                    sheetDragControls.start(event);
                  }
                }}
                className="shrink-0 cursor-grab pt-2.5 pb-1 touch-none active:cursor-grabbing md:hidden"
              >
                <div
                  aria-hidden="true"
                  className="mx-auto h-1.5 w-11 rounded-full bg-foreground/20"
                />
              </div>

              {/* Kelime ağı gezinme geçmişi (detay kartında akrabaya geçildiğinde) */}
              {isTrailExploring ? (
                <div className="flex shrink-0 items-center gap-2 border-b border-border/60 px-3.5 py-2">
                  <button
                    type="button"
                    data-testid="word-sheet-step-back"
                    onClick={handleSheetStepBack}
                    aria-label="Önceki karta dön"
                    className="glass-control inline-flex h-9 w-9 min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <NetworkBreadcrumbBar
                    trail={sheetTrail}
                    onJumpToAnchor={handleSheetJumpToAnchor}
                    onJumpToIndex={handleSheetJumpToIndex}
                  />
                </div>
              ) : null}

              <div
                ref={sheetBodyRef}
                className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
              >
                <CardFace
                  key={selectedItem.id}
                  item={selectedItem}
                  revealed={true}
                  accent={settings.accent}
                  rate={settings.rate}
                  sentenceReadingMode={settings.sentenceReadingMode}
                  compact
                  sameDeckItems={selectedSameDeckItems}
                  progress={progress}
                  onOpenNetworkCard={handleOpenNetworkCard}
                />
              </div>

              <div className="flex shrink-0 items-center justify-center gap-4 border-t border-border/70 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_BUTTON}
                  data-testid="word-sheet-unknown"
                  onClick={() => {
                    triggerHaptic("unknown", settings.haptics);
                    onMarkItem(selectedItem.id, "bilmiyorum");
                    if (!isTrailExploring) {
                      closeSheet();
                    }
                  }}
                  aria-label="Bilmiyorum"
                  className={cn(
                    "inline-flex h-12 min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors touch-manipulation",
                    selectedStatus === "bilmiyorum"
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
                  data-testid="word-sheet-known"
                  onClick={() => {
                    triggerHaptic("known", settings.haptics);
                    onMarkItem(selectedItem.id, "biliyorum");
                    if (!isTrailExploring) {
                      closeSheet();
                    }
                  }}
                  aria-label="Biliyorum"
                  className={cn(
                    "inline-flex h-12 min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors touch-manipulation",
                    selectedStatus === "biliyorum"
                      ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-600"
                      : "border-emerald-300/80 bg-card text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/35 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                  )}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Biliyorum</span>
                </m.button>
              </div>
            </m.div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
});
