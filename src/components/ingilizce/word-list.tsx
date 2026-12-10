"use client";

import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  m,
  useDragControls,
  type PanInfo,
} from "framer-motion";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowLeft, Check, Search, X } from "lucide-react";
import { filterLexicon, TRACK_META } from "@/lib/ingilizce/lexicon-loader";
import {
  shouldDismissSheetDrag,
  SPRING_BUTTON,
  SPRING_SHEET,
} from "@/lib/ingilizce/motion-presets";
import { stopSpeech } from "@/lib/ingilizce/speech";
import {
  LEXICON_TRACKS,
  type EnglishSettings,
  type LexiconBundle,
  type LexiconItem,
  type LexiconTrack,
  type MasteryStatus,
  type ProgressRecord,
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
  useRegisterWordLookupCardNavigator,
  useWordLookup,
} from "./word-lookup-popover";

const numberFmt = new Intl.NumberFormat("tr-TR");

export interface WordListProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  settings: EnglishSettings;
  onBack: () => void;
  onMarkItem: (
    id: string,
    status: Extract<MasteryStatus, "biliyorum" | "bilmiyorum">
  ) => void;
}

export const WordList = memo(function WordList({
  bundle,
  progress,
  settings,
  onBack,
  onMarkItem,
}: WordListProps) {
  const [query, setQuery] = useState("");
  const [deck, setDeck] = useState<LexiconTrack | "ALL">("ALL");
  const [status, setStatus] = useState<MasteryStatus | "ALL">("ALL");
  const [sheetTrail, setSheetTrail] = useState<NetworkTrailState | null>(null);
  const sheetBodyRef = useRef<HTMLDivElement | null>(null);
  const wordLookup = useWordLookup();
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

  useRegisterWordLookupCardNavigator(sheetTrail ? handleOpenNetworkCard : null);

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
    return bundle.items.filter((it) => it.t === selectedTrack);
  }, [bundle.items, selectedTrack]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(
    () => filterLexicon(bundle, progress, { deck, status, query: deferredQuery }),
    [bundle, deck, deferredQuery, progress, status]
  );

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 56,
    overscan: 10,
  });

  // Filtre değişince listenin en üstüne dön
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [deck, status, query]);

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
      {/* Üst başlık */}
      <header className="mx-auto flex h-15 w-full max-w-[680px] shrink-0 items-center justify-between px-3 sm:px-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-testid="list-back-btn"
            onClick={onBack}
            aria-label="Destelere dön"
            className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/85 hover:text-foreground active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h1 className="text-[17px] font-semibold tracking-tight text-foreground">
            Kelime listesi
          </h1>
        </div>

        <span
          data-testid="word-list-count"
          className="pr-1 font-mono text-xs tabular-nums text-muted-foreground"
        >
          {numberFmt.format(filtered.length)}
        </span>
      </header>

      {/* Arama ve tek satırda iki açılır menü */}
      <div className="mx-auto w-full max-w-[680px] shrink-0 space-y-2.5 px-4 pt-1 pb-3">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Kelime veya anlam ara..."
            aria-label="Kelime veya anlam ara"
            data-testid="word-list-search"
            className="glass-control h-12 w-full rounded-2xl pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-400"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Aramayı temizle"
              className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <select
            aria-label="Deste filtresi"
            data-testid="word-list-deck-select"
            value={deck}
            onChange={(event) =>
              setDeck(event.target.value as LexiconTrack | "ALL")
            }
            className="glass-control h-11 w-full rounded-2xl px-3.5 text-sm text-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-400"
          >
            <option value="ALL" className="bg-background text-foreground">
              Tüm desteler
            </option>
            {LEXICON_TRACKS.map((track) => (
              <option
                key={track}
                value={track}
                className="bg-background text-foreground"
              >
                {TRACK_META[track].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Durum filtresi"
            data-testid="word-list-status-select"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as MasteryStatus | "ALL")
            }
            className="glass-control h-11 w-full rounded-2xl px-3.5 text-sm text-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-400"
          >
            <option value="ALL" className="bg-background text-foreground">
              Tümü
            </option>
            <option value="bilmiyorum" className="bg-background text-foreground">
              Bilmiyorum
            </option>
            <option value="biliyorum" className="bg-background text-foreground">
              Biliyorum
            </option>
            <option value="none" className="bg-background text-foreground">
              Bakılmadı
            </option>
          </select>
        </div>
      </div>

      {/* Sanallaştırılmış liste */}
      <div
        ref={scrollRef}
        data-testid="word-list-scroll"
        className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto w-full max-w-[680px]">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Eşleşen kelime bulunamadı.
            </div>
          ) : (
            <div
              className="glass-card relative w-full overflow-hidden rounded-[26px]"
              style={{ height: `${virtualizer.getTotalSize()}px` }}
            >
              {virtualizer.getVirtualItems().map((vRow) => {
                const item = filtered[vRow.index];
                const itemStatus = progress[item.id]?.status ?? "none";

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid="word-list-row"
                    onClick={() => setSheetTrail(createNetworkTrail(item))}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: `${vRow.size}px`,
                      transform: `translate3d(0, ${vRow.start}px, 0)`,
                      contain: "layout style paint",
                    }}
                    className="flex items-center justify-between gap-3 border-b border-border/60 px-4 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:outline-none"
                  >
                    <span className="min-w-0 shrink-0 max-w-[44%] truncate text-[15px] font-medium text-foreground">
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
                        "h-2.5 w-2.5 shrink-0 rounded-full",
                        itemStatus === "biliyorum" &&
                          "bg-emerald-600 dark:bg-emerald-400",
                        itemStatus === "bilmiyorum" &&
                          "bg-rose-600 dark:bg-rose-400",
                        itemStatus === "none" &&
                          "border border-muted-foreground/45 bg-transparent"
                      )}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Satıra dokununca alttan açılan animasyonlu kart paneli */}
      <AnimatePresence>
        {selectedItem && sheetTrail ? (
          <m.div
            key="word-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-[130] flex items-end justify-center bg-black/45 md:items-center md:bg-black/40 md:p-4 md:backdrop-blur-[6px]"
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
              drag={isMobileViewport ? "y" : false}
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
                  if (isMobileViewport) {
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
