"use client";

import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  GraduationCap,
  Headphones,
  Layers,
  Moon,
  Play,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import {
  loadAudioQuizStats,
  subscribeAudioQuizStats,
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
import { resolveResumeDeckSuggestion } from "@/lib/ingilizce/resume-deck";
import {
  computeListeningStats,
  LISTENING_PASSAGES,
  loadListeningProgress,
  subscribeListeningComprehensionProgress,
} from "@/lib/ingilizce/listening-comprehension";
import { stopSpeech } from "@/lib/ingilizce/speech";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type {
  CardDirection,
  DeckCursorMap,
  DeckId,
  DeckOrder,
  EnglishSettings,
  LexiconBundle,
  ProgressRecord,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { MasteryDial } from "./mastery-dial";
import { PWAInstallButton } from "./pwa-controls";

const ListeningComprehensionView = lazy(() =>
  import("./listening-comprehension-view").then((mod) => ({
    default: mod.ListeningComprehensionView,
  }))
);

export type HomeStudyMode = "cards" | "audio-quiz";
export type AudioQuizWorkspaceTab = "words" | "comprehension";

const numberFmt = new Intl.NumberFormat("tr-TR");

function getDeckShortCode(id: DeckId): string {
  switch (id) {
    case "A1":
    case "A2":
    case "B1":
    case "B2":
    case "C1":
    case "C2":
      return id;
    case "PV":
      return "PV";
    case "GK":
      return "GK";
    case "ED":
      return "ED";
    default:
      return "TR";
  }
}

function getDeckSubtitle(id: DeckId): string {
  switch (id) {
    case "A1":
      return "Temel başlangıç kelimeleri";
    case "A2":
      return "Günlük iletişim ifadeleri";
    case "B1":
      return "Bağımsız orta düzey";
    case "B2":
      return "Akıcı tartışma ve okuma";
    case "C1":
      return "İleri akademik ve iş dili";
    case "C2":
      return "Ustalık ve nüans kelimeleri";
    case "PV":
      return "Fiil + edat birleşimleri";
    case "GK":
      return "Doğal konuşma kalıpları";
    case "ED":
      return "Birlikte kullanılan sözcükler";
    default:
      return "Zorlandığın kelimeleri pekiştir";
  }
}

export interface DeckListProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  deckCursor: DeckCursorMap;
  lastActiveDeck: DeckId | null;
  homeMode: HomeStudyMode;
  audioQuizDifficulty: AudioQuizDifficulty;
  audioQuizLength: AudioQuizLength;
  direction: CardDirection;
  order: DeckOrder;
  resolvedTheme: ResolvedTheme;
  settings: EnglishSettings;
  settingsOpen: boolean;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onChangeHomeMode: (mode: HomeStudyMode) => void;
  onChangeAudioQuizDifficulty: (difficulty: AudioQuizDifficulty) => void;
  onChangeAudioQuizLength: (length: AudioQuizLength) => void;
  onStartAudioQuizQuick: () => void;
  onToggleTheme: () => void;
  onChangeDirection: (direction: CardDirection) => void;
  onChangeOrder: (order: DeckOrder) => void;
  onSelectDeck: (deckId: DeckId) => void;
  onResumeDeck: (deckId: DeckId) => void;
  onOpenList: () => void;
  onOpenGrammar: () => void;
  onOpenSettings: () => void;
}

export const DeckList = memo(function DeckList({
  bundle,
  progress,
  deckCursor,
  lastActiveDeck,
  homeMode,
  audioQuizDifficulty,
  audioQuizLength,
  direction,
  order,
  resolvedTheme,
  settings,
  settingsOpen,
  onUpdateSettings,
  onChangeHomeMode,
  onChangeAudioQuizDifficulty,
  onChangeAudioQuizLength,
  onStartAudioQuizQuick,
  onToggleTheme,
  onChangeDirection,
  onChangeOrder,
  onSelectDeck,
  onResumeDeck,
  onOpenList,
  onOpenGrammar,
  onOpenSettings,
}: DeckListProps) {
  const { decks, weakCount } = useMemo(
    () => computeDeckSummaries(bundle, progress),
    [bundle, progress]
  );

  const resumeSuggestion = useMemo(
    () =>
      resolveResumeDeckSuggestion(bundle, progress, deckCursor, lastActiveDeck),
    [bundle, deckCursor, lastActiveDeck, progress]
  );

  const [audioSubTab, setAudioSubTab] =
    useState<AudioQuizWorkspaceTab>("words");
  const [audioStatsTick, setAudioStatsTick] = useState(0);
  const [listeningTick, setListeningTick] = useState(0);

  useEffect(() => {
    const unsubQuiz = subscribeAudioQuizStats(() => {
      setAudioStatsTick((t) => t + 1);
    });
    const unsubComp = subscribeListeningComprehensionProgress(() => {
      setListeningTick((t) => t + 1);
    });
    return () => {
      unsubQuiz();
      unsubComp();
    };
  }, []);

  const audioStats = useMemo(
    () => (homeMode === "audio-quiz" ? loadAudioQuizStats() : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [homeMode, audioStatsTick]
  );

  const listeningStats = useMemo(
    () =>
      homeMode === "audio-quiz"
        ? computeListeningStats(loadListeningProgress())
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [homeMode, listeningTick]
  );

  const handleChangeAudioSubTab = useCallback(
    (next: AudioQuizWorkspaceTab) => {
      if (next === audioSubTab) return;
      stopSpeech();
      setAudioSubTab(next);
    },
    [audioSubTab]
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

  const accuracyPct =
    audioStats && audioStats.totalAnswered > 0
      ? Math.round((audioStats.totalCorrect / audioStats.totalAnswered) * 100)
      : null;

  const renderDeckGroup = (items: typeof decks) => (
    <div className="glass-card overflow-hidden rounded-2xl">
      <ul className="divide-y divide-border">
        {items.map((deck) => {
          const ratio =
            deck.totalCount > 0 ? deck.knownCount / deck.totalCount : 0;
          const pct = Math.round(ratio * 100);
          const code = getDeckShortCode(deck.id);
          const isResumeTarget =
            !isAudioQuizMode &&
            resumeSuggestion.isResume &&
            resumeSuggestion.deckId === deck.id;

          return (
            <li key={deck.id}>
              <button
                type="button"
                data-testid={`deck-row-${deck.id}`}
                onClick={() => onSelectDeck(deck.id)}
                className="group relative flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 text-left transition-[transform,background-color] duration-150 hover:bg-foreground/[0.03] active:scale-[0.992] active:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05] focus-visible:outline-none touch-manipulation"
              >
                {/* Architectural monochrome deck index monogram */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-[12px] font-semibold tracking-tight transition-[background-color] duration-150",
                    isResumeTarget
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-foreground/85 group-hover:bg-foreground/10 group-hover:text-foreground"
                  )}
                >
                  {code}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-[15px] font-medium tracking-[-0.01em] text-foreground">
                      {deck.label}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[12.5px] tabular-nums text-muted-foreground">
                      {isAudioQuizMode ? (
                        <span>{numberFmt.format(deck.totalCount)}</span>
                      ) : (
                        <>
                          <span className={deck.knownCount > 0 ? "text-foreground/85" : undefined}>
                            {numberFmt.format(deck.knownCount)}
                          </span>
                          <span className="opacity-45">/</span>
                          <span>{numberFmt.format(deck.totalCount)}</span>
                        </>
                      )}
                      <ChevronRight
                        className="ml-0.5 h-4 w-4 text-muted-foreground/55 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  {/* Subtle progress line or clean subtitle */}
                  {!isAudioQuizMode ? (
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <div className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-foreground/[0.07]">
                        {ratio > 0 ? (
                          <div
                            style={{
                              transform: `scaleX(${Math.max(0.02, ratio)})`,
                            }}
                            className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
                          />
                        ) : null}
                      </div>
                      {pct > 0 ? (
                        <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                          %{pct}
                        </span>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {getDeckSubtitle(deck.id)}
                    </p>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div
      data-testid="decks-screen"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Clean single-row Top Bar */}
      <header className="pt-safe mx-auto flex min-h-14 w-full max-w-[560px] shrink-0 items-center justify-between gap-6 px-4 lg:min-h-16 lg:max-w-[1040px] lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <h1 className="shrink-0 text-[19px] font-semibold tracking-[-0.025em] text-foreground whitespace-nowrap">
          İngilizce
        </h1>

        {/* Zone 2 (Desktop only): Clean text navigation links */}
        <nav
          role="tablist"
          aria-label="Çalışma modu"
          data-testid="home-mode-switcher"
          className="relative isolate hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            role="tab"
            aria-selected={homeMode === "cards"}
            data-testid="home-mode-cards"
            onClick={() => onChangeHomeMode("cards")}
            className={cn(
              "relative inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              homeMode === "cards"
                ? "text-foreground"
                : "text-muted-foreground transition-colors duration-150 hover:text-foreground"
            )}
          >
            {homeMode === "cards" ? (
              <m.span
                layoutId="home-mode-indicator"
                transition={SPRING_TAB}
                className="absolute inset-0 -z-10 rounded-xl bg-card shadow-xs ring-1 ring-border"
              />
            ) : null}
            <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kartlar</span>
          </button>

          <button
            type="button"
            data-testid="open-grammar-btn-desktop"
            onClick={onOpenGrammar}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.04] hover:text-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Gramer</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={homeMode === "audio-quiz"}
            data-testid="home-mode-audio-quiz"
            onClick={() => onChangeHomeMode("audio-quiz")}
            className={cn(
              "relative inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              homeMode === "audio-quiz"
                ? "text-foreground"
                : "text-muted-foreground transition-colors duration-150 hover:text-foreground"
            )}
          >
            {homeMode === "audio-quiz" ? (
              <m.span
                layoutId="home-mode-indicator"
                transition={SPRING_TAB}
                className="absolute inset-0 -z-10 rounded-xl bg-card shadow-xs ring-1 ring-border"
              />
            ) : null}
            <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Duy ve Seç</span>
          </button>

          <button
            type="button"
            data-testid="open-word-list-btn-desktop"
            onClick={onOpenList}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.04] hover:text-foreground select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sözlük</span>
          </button>
        </nav>

        {/* Zone 3: Theme + Desktop Settings */}
        <div className="flex shrink-0 items-center gap-1.5">
          <PWAInstallButton variant="compact" />
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            data-testid="theme-toggle-btn"
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Açık temaya geç"
                : "Koyu temaya geç"
            }
            title={resolvedTheme === "dark" ? "Açık tema" : "Koyu tema"}
            className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {resolvedTheme === "dark" ? (
                <m.span
                  key="icon-sun"
                  initial={{ opacity: 0, rotate: -35, scale: 0.78 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 35, scale: 0.78 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  className="inline-flex"
                >
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                </m.span>
              ) : (
                <m.span
                  key="icon-moon"
                  initial={{ opacity: 0, rotate: 35, scale: 0.78 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -35, scale: 0.78 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  className="inline-flex"
                >
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                </m.span>
              )}
            </AnimatePresence>
          </m.button>

          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            data-testid="settings-open-btn"
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            title="Ayarlar"
            className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:inline-flex"
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </m.button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-1 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:px-8 lg:pt-3 lg:pb-10">
        <div className="mx-auto w-full max-w-[560px] space-y-5 lg:max-w-[1040px]">
          {isAudioQuizMode ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div
                role="tablist"
                aria-label="Duy ve Seç çalışma modu"
                className="isolate inline-grid w-full grid-cols-2 rounded-2xl border border-border/80 bg-background/60 p-1 sm:w-auto sm:min-w-[340px]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={audioSubTab === "words"}
                  data-testid="audio-tab-words"
                  onClick={() => handleChangeAudioSubTab("words")}
                  className={cn(
                    "relative min-h-[40px] rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:text-[13.5px] focus-visible:outline-2 focus-visible:outline-ring",
                    audioSubTab === "words"
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {audioSubTab === "words" ? (
                    <m.span
                      layoutId="audio-workspace-tab-pill"
                      transition={SPRING_TAB}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70"
                    />
                  ) : null}
                  <span className="relative z-10">Kelime Tanıma</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={audioSubTab === "comprehension"}
                  data-testid="audio-tab-comprehension"
                  onClick={() => handleChangeAudioSubTab("comprehension")}
                  className={cn(
                    "relative inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:text-[13.5px] focus-visible:outline-2 focus-visible:outline-ring",
                    audioSubTab === "comprehension"
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {audioSubTab === "comprehension" ? (
                    <m.span
                      layoutId="audio-workspace-tab-pill"
                      transition={SPRING_TAB}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>Dinle ve Anla</span>
                    <span className="font-mono text-[11px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                      {listeningStats && listeningStats.masteredCount > 0
                        ? `${listeningStats.masteredCount}/${LISTENING_PASSAGES.length}`
                        : LISTENING_PASSAGES.length}
                    </span>
                  </span>
                </button>
              </div>

              <p className="hidden text-[12.5px] text-muted-foreground lg:block">
                {audioSubTab === "comprehension"
                  ? "Çok cümleli parçaları dinle · birbirine yakın 3 şıktan asıl anlamı ayırt et"
                  : "Tek kelime telaffuzunu dinle · kulağa yakın 4 seçenekten doğruyu bul"}
              </p>
            </div>
          ) : null}

          {isAudioQuizMode && audioSubTab === "comprehension" ? (
            <Suspense
              fallback={
                <div
                  aria-busy="true"
                  className="flex min-h-[260px] w-full items-center justify-center"
                >
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground/65" />
                </div>
              }
            >
              <ListeningComprehensionView
                settings={settings}
                settingsOpen={settingsOpen}
                onUpdateSettings={onUpdateSettings}
                onOpenSettings={onOpenSettings}
              />
            </Suspense>
          ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_1fr] lg:items-start lg:gap-8">
            {/* Left / Top Column: Focus CTA + Compact Progress + Study Options */}
            <div className="space-y-3 lg:sticky lg:top-2">
              <div className="relative">
                <AnimatePresence mode="popLayout" initial={false}>
                  {!isAudioQuizMode ? (
                    <m.div
                      key="home-panel-cards"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4, pointerEvents: "none" }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="w-full space-y-3"
                    >
                      {/* Primary Focus Action Card */}
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.988 }}
                        transition={SPRING_BUTTON}
                        data-testid="resume-deck-card"
                        onClick={() => onResumeDeck(resumeSuggestion.deckId)}
                        className="glass-card group relative flex w-full flex-col gap-3 overflow-hidden rounded-2xl p-4 text-left transition-colors duration-150 hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[12px] font-medium text-muted-foreground">
                              {resumeSuggestion.isResume
                                ? "Kaldığın yerden devam et"
                                : "Başlangıç destesi"}
                            </div>
                            <div className="mt-0.5 truncate text-[20px] font-semibold tracking-[-0.02em] text-foreground">
                              {resumeSuggestion.label}
                            </div>
                            <div className="mt-1 truncate font-mono text-[12px] tabular-nums text-muted-foreground">
                              {resumeSuggestion.isResume ? (
                                <>
                                  Kart{" "}
                                  {numberFmt.format(
                                    resumeSuggestion.currentPosition
                                  )}{" "}
                                  /{" "}
                                  {numberFmt.format(
                                    resumeSuggestion.totalCount
                                  )}
                                  {resumeSuggestion.knownCount > 0
                                    ? resumeSuggestion.progressPct >= 1
                                      ? ` · %${resumeSuggestion.progressPct} bilindi`
                                      : ` · ${numberFmt.format(resumeSuggestion.knownCount)} bilindi`
                                    : ""}
                                </>
                              ) : (
                                <>
                                  {numberFmt.format(
                                    resumeSuggestion.totalCount
                                  )}{" "}
                                  kelime · Sıralı çalışma
                                </>
                              )}
                            </div>
                          </div>

                          <span className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold whitespace-nowrap text-primary-foreground shadow-xs transition-transform duration-150 group-hover:translate-x-0.5">
                            <Play
                              className="h-3.5 w-3.5 fill-current"
                              aria-hidden="true"
                            />
                            <span>
                              {resumeSuggestion.isResume ? "Devam et" : "Başla"}
                            </span>
                          </span>
                        </div>

                        {resumeSuggestion.isResume &&
                        resumeSuggestion.totalCount > 0 ? (
                          <div className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                            <div
                              className="h-full rounded-full bg-foreground transition-[width] duration-300"
                              style={{
                                width: `${Math.max(
                                  2,
                                  Math.min(100, resumeSuggestion.progressPct)
                                )}%`,
                              }}
                            />
                          </div>
                        ) : null}
                      </m.button>

                      {/* Compact Architectural Progress Strip */}
                      <MasteryDial
                        knownCount={totalKnown}
                        unknownCount={weakCount}
                        totalCount={bundle.total}
                        onOpenWeak={weakCount > 0 ? handleOpenWeak : undefined}
                      />

                      {/* Desktop Study Preferences (Direction & Order) */}
                      <div
                        data-testid="deck-mode-bar"
                        className="hidden items-center gap-2 lg:flex"
                      >
                        <div
                          role="group"
                          aria-label="Kart yönü"
                          className="glass-track relative inline-flex flex-1 rounded-xl p-1 font-mono text-[12px]"
                        >
                          {(
                            [
                              { id: "en-tr" as const, label: "EN → TR" },
                              { id: "tr-en" as const, label: "TR → EN" },
                            ] as const
                          ).map((opt) => {
                            const active = direction === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                data-testid={`deck-dir-${opt.id}`}
                                onClick={() => onChangeDirection(opt.id)}
                                aria-pressed={active}
                                className={cn(
                                  "relative z-10 min-h-[38px] flex-1 rounded-lg px-2 font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                  active
                                    ? "text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {active ? (
                                  <m.span
                                    layoutId="deck-dir-indicator"
                                    transition={SPRING_TAB}
                                    className="absolute inset-0 -z-10 rounded-lg bg-card shadow-xs ring-1 ring-border"
                                  />
                                ) : null}
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <div
                          role="group"
                          aria-label="Kart sırası"
                          className="glass-track relative inline-flex flex-1 rounded-xl p-1 text-[12px]"
                        >
                          {(
                            [
                              { id: "sequential" as const, label: "Sıralı" },
                              { id: "shuffle" as const, label: "Karışık" },
                            ] as const
                          ).map((opt) => {
                            const active = order === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                data-testid={`deck-order-${opt.id}`}
                                onClick={() => onChangeOrder(opt.id)}
                                aria-pressed={active}
                                className={cn(
                                  "relative z-10 min-h-[38px] flex-1 rounded-lg px-2 font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                  active
                                    ? "text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {active ? (
                                  <m.span
                                    layoutId="deck-order-indicator"
                                    transition={SPRING_TAB}
                                    className="absolute inset-0 -z-10 rounded-lg bg-card shadow-xs ring-1 ring-border"
                                  />
                                ) : null}
                                {opt.label}
                              </button>
                            );
                          })}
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
                      className="glass-card w-full space-y-4 rounded-2xl p-5"
                    >
                      <div className="space-y-1">
                        <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">
                          Duy ve Seç
                        </h2>
                        <p className="text-[13px] leading-relaxed text-muted-foreground">
                          Telaffuzu dinle, kulağa yakın 4 seçenek arasından
                          doğru kelimeyi seç.
                        </p>
                      </div>

                      {accuracyPct !== null && audioStats ? (
                        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            %{accuracyPct} doğruluk
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Seri {audioStats.bestStreak}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {numberFmt.format(audioStats.totalAnswered)} soru
                          </span>
                        </div>
                      ) : null}

                      <div className="space-y-1.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          Seçenek zorluğu
                        </span>
                        <div
                          role="group"
                          aria-label="Seçenek zorluğu"
                          className="glass-track relative grid grid-cols-2 gap-1 rounded-xl p-1 text-xs"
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
                                onClick={() =>
                                  onChangeAudioQuizDifficulty(opt.id)
                                }
                                className={cn(
                                  "relative z-10 min-h-[40px] rounded-lg px-2 font-medium whitespace-nowrap transition-colors duration-150 touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                  active
                                    ? "text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {active ? (
                                  <m.span
                                    layoutId="audio-quiz-diff-bg"
                                    transition={SPRING_TAB}
                                    className="absolute inset-0 -z-10 rounded-lg bg-card shadow-xs ring-1 ring-border"
                                  />
                                ) : null}
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          Tur uzunluğu
                        </span>
                        <div
                          role="group"
                          aria-label="Tur uzunluğu"
                          className="glass-track relative grid grid-cols-3 gap-1 rounded-xl p-1 font-mono text-xs tabular-nums"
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
                                onClick={() =>
                                  onChangeAudioQuizLength(opt.value)
                                }
                                className={cn(
                                  "relative z-10 min-h-[40px] rounded-lg px-2 font-medium whitespace-nowrap transition-colors duration-150 touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                  active
                                    ? "text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {active ? (
                                  <m.span
                                    layoutId="audio-quiz-len-bg"
                                    transition={SPRING_TAB}
                                    className="absolute inset-0 -z-10 rounded-lg bg-card shadow-xs ring-1 ring-border"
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
                        className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
                      >
                        <Play
                          className="h-3.5 w-3.5 fill-current"
                          aria-hidden="true"
                        />
                        <span>Hızlı başla (A1–B2)</span>
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </m.button>

                      <p className="text-[12px] text-muted-foreground">
                        Tek bir seviye için listeden istediğin desteye dokun.
                      </p>

                      <div className="border-t border-border/70 pt-3">
                        <button
                          type="button"
                          data-testid="audio-quiz-switch-comprehension"
                          onClick={() => handleChangeAudioSubTab("comprehension")}
                          className="group flex w-full items-center justify-between gap-2 text-left text-[12.5px] font-medium text-teal-700 transition-colors hover:text-teal-600 dark:text-teal-300 dark:hover:text-teal-200"
                        >
                          <span>
                            Çok cümleli Dinle ve Anla ({LISTENING_PASSAGES.length} parça · 3 yakın şık)
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Right / Main Column: Clean Deck Groups */}
            <div className="space-y-5">
              {/* Seviye desteleri (A1–C2) */}
              <section aria-label="Seviye desteleri" className="space-y-2">
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-[13px] font-medium text-muted-foreground">
                    {isAudioQuizMode
                      ? "Seviye seç · Duy ve Seç"
                      : "Seviye desteleri"}
                  </h2>
                  <span className="font-mono text-[11.5px] text-muted-foreground/75 tabular-nums">
                    A1–C2
                  </span>
                </div>
                {renderDeckGroup(cefrDecks)}
              </section>

              {/* Kalıp ve kullanım desteleri (PV, GK, ED) */}
              <section
                aria-label="Kalıp ve kullanım desteleri"
                className="cv-auto space-y-2"
              >
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-[13px] font-medium text-muted-foreground">
                    Kalıp ve kullanım
                  </h2>
                  <span className="font-mono text-[11.5px] text-muted-foreground/75 tabular-nums">
                    3 deste
                  </span>
                </div>
                {renderDeckGroup(phraseDecks)}
              </section>

              {/* Bilmediklerim destesi */}
              <section aria-label="Tekrar destesi" className="cv-auto space-y-2">
                <div className="glass-card overflow-hidden rounded-2xl">
                  <button
                    type="button"
                    data-testid="deck-row-WEAK"
                    onClick={() => onSelectDeck("WEAK")}
                    className="group flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 text-left transition-[transform,background-color] duration-150 hover:bg-foreground/[0.03] active:scale-[0.992] active:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05] focus-visible:outline-none touch-manipulation"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-[12px] font-semibold",
                        weakCount > 0
                          ? "bg-rose-500/10 text-rose-700 dark:bg-rose-400/12 dark:text-rose-400"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      TR
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[15px] font-medium text-foreground">
                        Bilmediklerim
                      </div>
                      <div className="text-[12px] text-muted-foreground">
                        {weakCount > 0
                          ? "Tekrar bekleyen kelimeler"
                          : "Henüz tekrar bekleyen kelime yok"}
                      </div>
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[13px] tabular-nums">
                      <span
                        className={
                          weakCount > 0
                            ? "font-semibold text-rose-700 dark:text-rose-400"
                            : "text-muted-foreground"
                        }
                      >
                        {numberFmt.format(weakCount)}
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground/55 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                </div>
              </section>
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
});

