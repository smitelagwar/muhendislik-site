"use client";

import { memo, useCallback, useMemo } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  BookOpen,
  ChevronRight,
  Headphones,
  Layers,
  Moon,
  MoreHorizontal,
  Play,
  Sun,
} from "lucide-react";
import {
  loadAudioQuizStats,
  type AudioQuizDifficulty,
  type AudioQuizLength,
} from "@/lib/ingilizce/audio-quiz";
import { computeDeckSummaries } from "@/lib/ingilizce/deck";
import { TRACK_META } from "@/lib/ingilizce/lexicon-loader";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type {
  CardDirection,
  DeckId,
  DeckOrder,
  LexiconBundle,
  ProgressRecord,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { MasteryDial } from "./mastery-dial";
import { PWAInstallButton } from "./pwa-controls";

export type HomeStudyMode = "cards" | "audio-quiz";

const numberFmt = new Intl.NumberFormat("tr-TR");

export interface DeckListProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  homeMode: HomeStudyMode;
  audioQuizDifficulty: AudioQuizDifficulty;
  audioQuizLength: AudioQuizLength;
  direction: CardDirection;
  order: DeckOrder;
  resolvedTheme: ResolvedTheme;
  onChangeHomeMode: (mode: HomeStudyMode) => void;
  onChangeAudioQuizDifficulty: (difficulty: AudioQuizDifficulty) => void;
  onChangeAudioQuizLength: (length: AudioQuizLength) => void;
  onStartAudioQuizQuick: () => void;
  onToggleTheme: () => void;
  onChangeDirection: (direction: CardDirection) => void;
  onChangeOrder: (order: DeckOrder) => void;
  onSelectDeck: (deckId: DeckId) => void;
  onOpenList: () => void;
  onOpenSettings: () => void;
}

export const DeckList = memo(function DeckList({
  bundle,
  progress,
  homeMode,
  audioQuizDifficulty,
  audioQuizLength,
  direction,
  order,
  resolvedTheme,
  onChangeHomeMode,
  onChangeAudioQuizDifficulty,
  onChangeAudioQuizLength,
  onStartAudioQuizQuick,
  onToggleTheme,
  onChangeDirection,
  onChangeOrder,
  onSelectDeck,
  onOpenList,
  onOpenSettings,
}: DeckListProps) {
  const { decks, weakCount } = useMemo(
    () => computeDeckSummaries(bundle, progress),
    [bundle, progress]
  );

  const audioStats = useMemo(
    () => (homeMode === "audio-quiz" ? loadAudioQuizStats() : null),
    [homeMode]
  );

  const totalKnown = useMemo(
    () =>
      decks.reduce(
        (sum, d) => (d.id === "WEAK" ? sum : sum + d.knownCount),
        0
      ),
    [decks]
  );

  const cefrDecks = useMemo(
    () =>
      decks.filter((d) => d.id !== "WEAK" && TRACK_META[d.id].group === "CEFR"),
    [decks]
  );
  const phraseDecks = useMemo(
    () =>
      decks.filter(
        (d) => d.id !== "WEAK" && TRACK_META[d.id].group === "PHRASES"
      ),
    [decks]
  );

  const isAudioQuizMode = homeMode === "audio-quiz";
  const handleOpenWeak = useCallback(
    () => onSelectDeck("WEAK"),
    [onSelectDeck]
  );

  const renderDeckGroup = (items: typeof decks, groupOffset: number) => (
    <div className="glass-card overflow-hidden rounded-[26px]">
      <ul className="divide-y divide-border/70">
        {items.map((deck, idx) => {
          const ratio =
            deck.totalCount > 0 ? deck.knownCount / deck.totalCount : 0;

          return (
            <m.li
              key={deck.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: Math.min((groupOffset + idx) * 0.025, 0.22),
                ease: EASE_OUT_EXPO,
              }}
            >
              <m.button
                type="button"
                whileTap={{ scale: 0.99 }}
                transition={SPRING_BUTTON}
                data-testid={`deck-row-${deck.id}`}
                onClick={() => onSelectDeck(deck.id)}
                className="group relative flex min-h-[58px] w-full flex-col justify-center px-4.5 py-3.5 text-left transition-colors hover:bg-foreground/[0.035] focus-visible:bg-foreground/[0.05] focus-visible:outline-none"
              >
                <div className="flex w-full items-center justify-between gap-3">
                  <span className="truncate text-[15px] font-medium tracking-[-0.01em] text-foreground">
                    {deck.label}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-mono text-[13px] tabular-nums text-muted-foreground">
                    {isAudioQuizMode ? (
                      <span>{numberFmt.format(deck.totalCount)} kelime</span>
                    ) : (
                      <span>
                        {numberFmt.format(deck.knownCount)} /{" "}
                        {numberFmt.format(deck.totalCount)}
                      </span>
                    )}
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground/65 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                {/* Kartlar modunda ilerleme çubuğu */}
                {!isAudioQuizMode ? (
                  <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.07]">
                    {ratio > 0 ? (
                      <m.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.02, ratio) }}
                        transition={{
                          duration: 0.5,
                          ease: EASE_OUT_EXPO,
                        }}
                        className="h-full w-full origin-left rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 dark:from-amber-400 dark:to-emerald-400"
                      />
                    ) : null}
                  </div>
                ) : null}
              </m.button>
            </m.li>
          );
        })}
      </ul>
    </div>
  );

  const accuracyPct =
    audioStats && audioStats.totalAnswered > 0
      ? Math.round((audioStats.totalCorrect / audioStats.totalAnswered) * 100)
      : null;

  return (
    <div
      data-testid="decks-screen"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Üst başlık: tek satır, temiz marka + tema + ayarlar */}
      <header className="mx-auto flex h-16 w-full max-w-[560px] shrink-0 items-center justify-between px-4 lg:max-w-[960px] lg:px-6">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-foreground">
            İngilizce
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton variant="compact" />
          <m.button
            type="button"
            whileTap={{ scale: 0.91 }}
            transition={SPRING_BUTTON}
            data-testid="theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Açık temaya geç"
                : "Koyu temaya geç"
            }
            title={resolvedTheme === "dark" ? "Açık tema" : "Koyu tema"}
            className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {resolvedTheme === "dark" ? (
                <m.span
                  key="icon-sun"
                  initial={{ opacity: 0, rotate: -40, scale: 0.75 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 40, scale: 0.75 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="inline-flex"
                >
                  <Sun
                    className="h-[18px] w-[18px] text-amber-300"
                    aria-hidden="true"
                  />
                </m.span>
              ) : (
                <m.span
                  key="icon-moon"
                  initial={{ opacity: 0, rotate: 40, scale: 0.75 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -40, scale: 0.75 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="inline-flex"
                >
                  <Moon
                    className="h-[18px] w-[18px] text-amber-700"
                    aria-hidden="true"
                  />
                </m.span>
              )}
            </AnimatePresence>
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.91 }}
            transition={SPRING_BUTTON}
            data-testid="settings-open-btn"
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/85 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </m.button>
        </div>
      </header>

      {/* Ana içerik */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-1 pb-[max(1.75rem,env(safe-area-inset-bottom))] lg:px-6">
        <div className="mx-auto w-full max-w-[560px] space-y-5 lg:max-w-[960px]">
          {/* Çalışma Modu Seçici: gelecekte eklenecek yeni modlara hazır temiz geçiş */}
          <div
            role="tablist"
            aria-label="Çalışma modu"
            data-testid="home-mode-switcher"
            className="glass-track relative grid grid-cols-2 gap-1 rounded-[20px] p-1 text-[13.5px] lg:max-w-[340px]"
          >
            {(
              [
                {
                  id: "cards" as const,
                  label: "Kartlar",
                  Icon: Layers,
                },
                {
                  id: "audio-quiz" as const,
                  label: "Duy ve Seç",
                  Icon: Headphones,
                },
              ] as const
            ).map(({ id, label, Icon }) => {
              const selected = homeMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  data-testid={`home-mode-${id}`}
                  onClick={() => onChangeHomeMode(id)}
                  className={cn(
                    "relative z-10 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[16px] px-3 font-medium whitespace-nowrap transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    selected
                      ? id === "audio-quiz"
                        ? "text-amber-800 dark:text-amber-200"
                        : "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {selected ? (
                    <m.span
                      layoutId="home-mode-indicator"
                      transition={SPRING_TAB}
                      className={cn(
                        "absolute inset-0 -z-10 rounded-[16px] shadow-xs ring-1",
                        id === "audio-quiz"
                          ? "bg-amber-500/18 ring-amber-500/45"
                          : "bg-background/95 ring-border/90 dark:bg-white/12 dark:ring-white/14"
                      )}
                    />
                  ) : null}
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr] lg:items-start lg:gap-7">
            {/* Sol / Üst Sütun: Seçili moda göre İlerleme Kadranı veya Duy ve Seç Paneli */}
            <div className="space-y-4 lg:sticky lg:top-2">
              <div className="relative">
                <AnimatePresence mode="popLayout" initial={false}>
                  {!isAudioQuizMode ? (
                    <m.div
                      key="home-panel-cards"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="w-full space-y-4"
                    >
                    <MasteryDial
                      knownCount={totalKnown}
                      unknownCount={weakCount}
                      totalCount={bundle.total}
                      onOpenWeak={weakCount > 0 ? handleOpenWeak : undefined}
                    />

                    {/* Çalışma modu: Yön & Sıra */}
                    <div
                      data-testid="deck-mode-bar"
                      className="flex items-center justify-between gap-2"
                    >
                      <div
                        role="group"
                        aria-label="Kart yönü"
                        className="glass-track relative inline-flex flex-1 rounded-2xl p-1 font-mono text-xs"
                      >
                        <button
                          type="button"
                          data-testid="deck-dir-en-tr"
                          onClick={() => onChangeDirection("en-tr")}
                          aria-pressed={direction === "en-tr"}
                          className={cn(
                            "relative z-10 min-h-[40px] flex-1 rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                            direction === "en-tr"
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {direction === "en-tr" ? (
                            <m.span
                              layoutId="deck-dir-indicator"
                              transition={SPRING_TAB}
                              className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                            />
                          ) : null}
                          EN → TR
                        </button>
                        <button
                          type="button"
                          data-testid="deck-dir-tr-en"
                          onClick={() => onChangeDirection("tr-en")}
                          aria-pressed={direction === "tr-en"}
                          className={cn(
                            "relative z-10 min-h-[40px] flex-1 rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                            direction === "tr-en"
                              ? "text-amber-800 dark:text-amber-300"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {direction === "tr-en" ? (
                            <m.span
                              layoutId="deck-dir-indicator"
                              transition={SPRING_TAB}
                              className="absolute inset-0 -z-10 rounded-xl bg-amber-500/18 shadow-xs ring-1 ring-amber-500/40"
                            />
                          ) : null}
                          TR → EN
                        </button>
                      </div>

                      <div
                        role="group"
                        aria-label="Kart sırası"
                        className="glass-track relative inline-flex flex-1 rounded-2xl p-1 text-xs"
                      >
                        <button
                          type="button"
                          data-testid="deck-order-sequential"
                          onClick={() => onChangeOrder("sequential")}
                          aria-pressed={order === "sequential"}
                          className={cn(
                            "relative z-10 min-h-[40px] flex-1 rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                            order === "sequential"
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {order === "sequential" ? (
                            <m.span
                              layoutId="deck-order-indicator"
                              transition={SPRING_TAB}
                              className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                            />
                          ) : null}
                          Sıralı
                        </button>
                        <button
                          type="button"
                          data-testid="deck-order-shuffle"
                          onClick={() => onChangeOrder("shuffle")}
                          aria-pressed={order === "shuffle"}
                          className={cn(
                            "relative z-10 min-h-[40px] flex-1 rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                            order === "shuffle"
                              ? "text-amber-800 dark:text-amber-300"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {order === "shuffle" ? (
                            <m.span
                              layoutId="deck-order-indicator"
                              transition={SPRING_TAB}
                              className="absolute inset-0 -z-10 rounded-xl bg-amber-500/18 shadow-xs ring-1 ring-amber-500/40"
                            />
                          ) : null}
                          Karışık
                        </button>
                      </div>
                    </div>
                  </m.div>
                  ) : (
                    <m.div
                      key="home-panel-audio-quiz"
                      data-testid="audio-quiz-setup-card"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="glass-card w-full space-y-4 rounded-[26px] p-5"
                    >
                    <div className="space-y-1.5">
                      <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
                        Duy ve Seç
                      </h2>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Yalnızca telaffuzu dinle, kulağa yakın 4 seçenek arasından
                        doğru kelimeyi bul.
                      </p>
                    </div>

                    {accuracyPct !== null && audioStats ? (
                      <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Doğruluk %{accuracyPct}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>En iyi seri {audioStats.bestStreak}</span>
                        <span aria-hidden="true">·</span>
                        <span>{numberFmt.format(audioStats.totalAnswered)} soru</span>
                      </div>
                    ) : null}

                    {/* Seçenek yakınlığı */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-muted-foreground">
                        Seçenek zorluğu
                      </span>
                      <div
                        role="group"
                        aria-label="Seçenek zorluğu"
                        className="glass-track relative grid grid-cols-2 gap-1 rounded-2xl p-1 text-xs"
                      >
                        {(
                          [
                            { id: "similar" as const, label: "Benzer sesli" },
                            { id: "mixed" as const, label: "Karışık" },
                          ] as const
                        ).map((opt) => {
                          const active = audioQuizDifficulty === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`audio-quiz-diff-${opt.id}`}
                              aria-pressed={active}
                              onClick={() => onChangeAudioQuizDifficulty(opt.id)}
                              className={cn(
                                "relative z-10 min-h-[40px] rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                                active
                                  ? "text-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <m.span
                                  layoutId="audio-quiz-diff-bg"
                                  transition={SPRING_TAB}
                                  className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/14"
                                />
                              ) : null}
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Tur uzunluğu */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-muted-foreground">
                        Tur uzunluğu
                      </span>
                      <div
                        role="group"
                        aria-label="Tur uzunluğu"
                        className="glass-track relative grid grid-cols-3 gap-1 rounded-2xl p-1 font-mono text-xs tabular-nums"
                      >
                        {(
                          [
                            { value: 10 as const, label: "10" },
                            { value: 20 as const, label: "20" },
                            { value: 0 as const, label: "Süresiz" },
                          ] as const
                        ).map((opt) => {
                          const active = audioQuizLength === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              data-testid={`audio-quiz-len-${opt.value}`}
                              aria-pressed={active}
                              onClick={() => onChangeAudioQuizLength(opt.value)}
                              className={cn(
                                "relative z-10 min-h-[40px] rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                                active
                                  ? "text-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <m.span
                                  layoutId="audio-quiz-len-bg"
                                  transition={SPRING_TAB}
                                  className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/14"
                                />
                              ) : null}
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <m.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_BUTTON}
                      data-testid="audio-quiz-quick-start"
                      onClick={onStartAudioQuizQuick}
                      className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 text-sm font-semibold text-stone-950 shadow-sm transition-colors hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Hızlı başla (A1–B2)</span>
                    </m.button>

                    <p className="text-[11.5px] leading-relaxed text-muted-foreground">
                      Belirli bir seviye için listeden istediğin desteye dokun.
                    </p>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Masaüstünde sol sütunda şık cam Kelime Listesi düğmesi */}
              <div className="hidden lg:block">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_BUTTON}
                  data-testid="open-word-list-btn-desktop"
                  onClick={onOpenList}
                  className="glass-control flex min-h-[50px] w-full items-center justify-between rounded-[22px] px-4 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <BookOpen
                      className="h-4 w-4 text-amber-600 dark:text-amber-300"
                      aria-hidden="true"
                    />
                    <span>Kelime listesi</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {numberFmt.format(bundle.total)}
                    <ChevronRight
                      className="h-4 w-4 opacity-70"
                      aria-hidden="true"
                    />
                  </span>
                </m.button>
              </div>
            </div>

            {/* Sağ / Alt Sütun: Deste grupları (aktif moda göre Kartlar veya Duy ve Seç açar) */}
            <div className="space-y-5">
              {/* Seviye desteleri (A1–C2) */}
              <section aria-label="Seviye desteleri" className="space-y-2">
                <p className="px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {isAudioQuizMode
                    ? "Seviye seç · Duy ve Seç"
                    : "Seviye desteleri"}
                </p>
                {renderDeckGroup(cefrDecks, 0)}
              </section>

              {/* Kalıp ve kullanım desteleri (PV, GK, ED) */}
              <section
                aria-label="Kalıp ve kullanım desteleri"
                className="space-y-2"
              >
                <p className="px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Kalıp ve kullanım
                </p>
                {renderDeckGroup(phraseDecks, cefrDecks.length)}
              </section>

              {/* Bilmediklerim destesi */}
              <div className="glass-card overflow-hidden rounded-[26px]">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  transition={SPRING_BUTTON}
                  data-testid="deck-row-WEAK"
                  onClick={() => onSelectDeck("WEAK")}
                  className="group flex min-h-[58px] w-full items-center justify-between gap-3 px-4.5 py-3.5 text-left transition-colors hover:bg-foreground/[0.035] focus-visible:bg-foreground/[0.05] focus-visible:outline-none"
                >
                  <span className="text-[15px] font-medium text-foreground">
                    Bilmediklerim
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-mono text-[13px] tabular-nums">
                    <span
                      className={
                        weakCount > 0
                          ? "font-semibold text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground"
                      }
                    >
                      {numberFmt.format(weakCount)}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground/65 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </span>
                </m.button>
              </div>

              {/* Mobilde altta şeffaf cam Kelime Listesi düğmesi */}
              <div className="flex justify-center pt-1 lg:hidden">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_BUTTON}
                  data-testid="open-word-list-btn"
                  onClick={onOpenList}
                  className="glass-control inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-sm font-medium text-foreground/90 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <BookOpen
                    className="h-4 w-4 text-amber-600 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <span>Kelime listesi</span>
                </m.button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
