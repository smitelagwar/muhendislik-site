"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { computeDeckSummaries } from "@/lib/ingilizce/deck";
import type {
  DeckId,
  LexiconBundle,
  ProgressRecord,
} from "@/lib/ingilizce/types";

const numberFmt = new Intl.NumberFormat("tr-TR");

export interface DeckListProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  onSelectDeck: (deckId: DeckId) => void;
  onOpenList: () => void;
  onOpenSettings: () => void;
}

export function DeckList({
  bundle,
  progress,
  onSelectDeck,
  onOpenList,
  onOpenSettings,
}: DeckListProps) {
  const { decks, weakCount } = useMemo(
    () => computeDeckSummaries(bundle, progress),
    [bundle, progress]
  );

  return (
    <div
      data-testid="decks-screen"
      className="flex h-full w-full flex-col overflow-hidden bg-background"
    >
      {/* Üst başlık satırı: mobilde portal dönüş oku, başlık ve ayarlar */}
      <header className="mx-auto flex h-12 w-full max-w-[560px] shrink-0 items-center justify-between px-2 sm:px-4">
        <div className="flex items-center gap-1">
          <Link
            href="/"
            data-testid="portal-back-link"
            aria-label="Portala dön"
            className="inline-flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <h1 className="pl-1 text-lg font-semibold tracking-tight text-foreground md:pl-2">
            İngilizce
          </h1>
        </div>

        <button
          type="button"
          data-testid="settings-open-btn"
          onClick={onOpenSettings}
          aria-label="Ayarlar"
          className="inline-flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Deste listesi */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-[560px]">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <ul className="divide-y divide-border/70">
              {decks.map((deck) => {
                const ratio =
                  deck.totalCount > 0 ? deck.knownCount / deck.totalCount : 0;

                return (
                  <li key={deck.id}>
                    <button
                      type="button"
                      data-testid={`deck-row-${deck.id}`}
                      onClick={() => onSelectDeck(deck.id)}
                      className="group relative flex min-h-[54px] w-full flex-col justify-center px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:outline-none"
                    >
                      <div className="flex w-full items-center justify-between gap-3">
                        <span className="truncate text-[15px] font-medium text-foreground">
                          {deck.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-2 font-mono text-sm tabular-nums text-muted-foreground">
                          <span>
                            {numberFmt.format(deck.knownCount)} /{" "}
                            {numberFmt.format(deck.totalCount)}
                          </span>
                          <ChevronRight
                            className="h-4 w-4 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      {/* 2 px ince ilerleme çizgisi */}
                      <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-border/60">
                        {ratio > 0 ? (
                          <div
                            className="h-full bg-emerald-600/80 transition-[width] duration-200 dark:bg-emerald-400/80"
                            style={{ width: `${Math.max(1, Math.round(ratio * 100))}%` }}
                          />
                        ) : null}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Ayırıcı + Bilmediklerim destesi */}
            <div className="border-t-2 border-border">
              <button
                type="button"
                data-testid="deck-row-WEAK"
                onClick={() => onSelectDeck("WEAK")}
                className="group flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:bg-muted/60 focus-visible:outline-none"
              >
                <span className="text-[15px] font-medium text-foreground">
                  Bilmediklerim
                </span>
                <span className="flex shrink-0 items-center gap-2 font-mono text-sm tabular-nums">
                  <span
                    className={
                      weakCount > 0
                        ? "text-rose-700 dark:text-rose-400"
                        : "text-muted-foreground"
                    }
                  >
                    {numberFmt.format(weakCount)}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Altta küçük Kelime listesi bağlantısı */}
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              data-testid="open-word-list-btn"
              onClick={onOpenList}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl px-4 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Kelime listesi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
