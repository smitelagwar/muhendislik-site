"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowLeft, Check, Search, X } from "lucide-react";
import { filterLexicon, TRACK_META } from "@/lib/ingilizce/lexicon-loader";
import {
  LEXICON_TRACKS,
  type EnglishSettings,
  type LexiconBundle,
  type LexiconItem,
  type LexiconTrack,
  type MasteryStatus,
  type ProgressRecord,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { CardFace } from "./card-face";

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

export function WordList({
  bundle,
  progress,
  settings,
  onBack,
  onMarkItem,
}: WordListProps) {
  const [query, setQuery] = useState("");
  const [deck, setDeck] = useState<LexiconTrack | "ALL">("ALL");
  const [status, setStatus] = useState<MasteryStatus | "ALL">("ALL");
  const [selectedItem, setSelectedItem] = useState<LexiconItem | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(
    () => filterLexicon(bundle, progress, { deck, status, query }),
    [bundle, deck, progress, query, status]
  );

  // eslint-disable-next-line react-hooks/incompatible-library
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

  // Seçili kart paneli ESC ile kapanır
  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItem]);

  const selectedStatus: MasteryStatus = selectedItem
    ? (progress[selectedItem.id]?.status ?? "none")
    : "none";

  return (
    <div
      data-testid="word-list-screen"
      className="flex h-full w-full flex-col overflow-hidden bg-background"
    >
      {/* Üst başlık */}
      <header className="mx-auto flex h-12 w-full max-w-[680px] shrink-0 items-center justify-between px-1.5 sm:px-4">
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="list-back-btn"
            onClick={onBack}
            aria-label="Destelere dön"
            className="inline-flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h1 className="text-base font-semibold tracking-tight text-foreground">
            Kelime listesi
          </h1>
        </div>

        <span
          data-testid="word-list-count"
          className="pr-3 font-mono text-xs tabular-nums text-muted-foreground"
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
            className="h-12 w-full rounded-xl border border-border bg-card pr-10 pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-500"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Aramayı temizle"
              className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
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
            className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-500"
          >
            <option value="ALL">Tüm desteler</option>
            {LEXICON_TRACKS.map((track) => (
              <option key={track} value={track}>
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
            className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-500"
          >
            <option value="ALL">Tümü</option>
            <option value="bilmiyorum">Bilmiyorum</option>
            <option value="biliyorum">Biliyorum</option>
            <option value="none">Bakılmadı</option>
          </select>
        </div>
      </div>

      {/* Sanallaştırılmış liste */}
      <div
        ref={scrollRef}
        data-testid="word-list-scroll"
        className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto w-full max-w-[680px]">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Eşleşen kelime bulunamadı.
            </div>
          ) : (
            <div
              className="relative w-full overflow-hidden rounded-2xl border border-border bg-card"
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
                    onClick={() => setSelectedItem(item)}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: `${vRow.size}px`,
                      transform: `translateY(${vRow.start}px)`,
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

      {/* Satıra dokununca alttan açılan kart paneli */}
      {selectedItem ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-center md:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedItem.w}
            data-testid="word-detail-sheet"
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[82dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-lg md:rounded-2xl"
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
              <CardFace
                key={selectedItem.id}
                item={selectedItem}
                revealed={true}
                accent={settings.accent}
                rate={settings.rate}
                compact
              />
            </div>

            <div className="flex shrink-0 items-center justify-center gap-6 border-t border-border/70 px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                data-testid="word-sheet-unknown"
                onClick={() => {
                  onMarkItem(selectedItem.id, "bilmiyorum");
                  setSelectedItem(null);
                }}
                aria-label="Bilmiyorum"
                className={cn(
                  "inline-flex h-12 min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors",
                  selectedStatus === "bilmiyorum"
                    ? "border-rose-600 bg-rose-600 text-white dark:border-rose-500 dark:bg-rose-600"
                    : "border-rose-300/80 bg-card text-rose-700 hover:bg-rose-50 dark:border-rose-500/35 dark:text-rose-400 dark:hover:bg-rose-950/40"
                )}
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Bilmiyorum</span>
              </button>

              <button
                type="button"
                data-testid="word-sheet-known"
                onClick={() => {
                  onMarkItem(selectedItem.id, "biliyorum");
                  setSelectedItem(null);
                }}
                aria-label="Biliyorum"
                className={cn(
                  "inline-flex h-12 min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-colors",
                  selectedStatus === "biliyorum"
                    ? "border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-600"
                    : "border-emerald-300/80 bg-card text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/35 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                )}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Biliyorum</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
