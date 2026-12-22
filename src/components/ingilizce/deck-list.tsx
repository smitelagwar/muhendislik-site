"use client";

import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  GraduationCap,
  Headphones,
  LayoutGrid,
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
import { computeDeckSummaries, type DeckSummary } from "@/lib/ingilizce/deck";
import type { GrammarLabSnapshot } from "@/lib/ingilizce/grammar-lab-types";
import type { GrammarStoreSnapshot } from "@/lib/ingilizce/grammar-types";
import type { HomeFeatureId } from "@/lib/ingilizce/home-hub";
import { TRACK_META } from "@/lib/ingilizce/lexicon-loader";
import {
  resolveResumeDeckSuggestion,
  type ResumeDeckSuggestion,
} from "@/lib/ingilizce/resume-deck";
import { DIALOGUE_SCENARIOS } from "@/lib/ingilizce/dialogue-data";
import {
  computeDialogueStats,
  loadDialogueProgress,
  subscribeDialogueProgress,
} from "@/lib/ingilizce/dialogue-voices";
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
  CustomWeakWord,
  DeckCursorMap,
  DeckId,
  DeckOrder,
  EnglishSettings,
  LexiconBundle,
  ProgressRecord,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { HomeHubView } from "./home-hub-view";
import { PWAInstallButton } from "./pwa-controls";

const ListeningComprehensionView = lazy(() =>
  import("./listening-comprehension-view").then((mod) => ({
    default: mod.ListeningComprehensionView,
  }))
);

const DialogueStudioView = lazy(() =>
  import("./dialogue-studio-view").then((mod) => ({
    default: mod.DialogueStudioView,
  }))
);

const ConnectedSpeechView = lazy(() =>
  import("./connected-speech-view").then((mod) => ({
    default: mod.ConnectedSpeechView,
  }))
);

const MinimalPairsView = lazy(() =>
  import("./minimal-pairs-view").then((mod) => ({
    default: mod.MinimalPairsView,
  }))
);

const QuickResponseView = lazy(() =>
  import("./quick-response-view").then((mod) => ({
    default: mod.QuickResponseView,
  }))
);

const GradedReadingsView = lazy(() =>
  import("./graded-readings-view").then((mod) => ({
    default: mod.GradedReadingsView,
  }))
);

const RealMediaStudioView = lazy(() =>
  import("./real-media-studio-view").then((mod) => ({
    default: mod.RealMediaStudioView,
  }))
);

export type HomeStudyMode = "cards" | "audio-quiz";
export type AudioQuizWorkspaceTab =
  | "words"
  | "comprehension"
  | "dialogues"
  | "connected-speech"
  | "minimal-pairs"
  | "quick-response"
  | "readings"
  | "real-media";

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

export interface SharedDeckSummaryData {
  decks: DeckSummary[];
  weakCount: number;
  cefrDecks: DeckSummary[];
  phraseDecks: DeckSummary[];
  totalKnown: number;
}

export interface DeckListProps {
  bundle: LexiconBundle;
  progress: Record<string, ProgressRecord>;
  customWeakWords?: Record<string, CustomWeakWord>;
  deckCursor: DeckCursorMap;
  lastActiveDeck: DeckId | null;
  grammarSnapshot: GrammarStoreSnapshot;
  grammarLabSnapshot: GrammarLabSnapshot;
  homeMode: HomeStudyMode;
  audioSubTab: AudioQuizWorkspaceTab;
  audioQuizDifficulty: AudioQuizDifficulty;
  audioQuizLength: AudioQuizLength;
  direction: CardDirection;
  order: DeckOrder;
  resolvedTheme: ResolvedTheme;
  settings: EnglishSettings;
  settingsOpen: boolean;
  isTabActive?: boolean;
  /** Optional precomputed summaries shared across Home and Audio tabs */
  sharedDeckData?: SharedDeckSummaryData;
  /** Optional precomputed resume suggestion shared from parent */
  sharedResumeSuggestion?: ResumeDeckSuggestion;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onChangeHomeMode: (mode: HomeStudyMode) => void;
  onChangeAudioSubTab: (tab: AudioQuizWorkspaceTab) => void;
  onChangeAudioQuizDifficulty: (difficulty: AudioQuizDifficulty) => void;
  onChangeAudioQuizLength: (length: AudioQuizLength) => void;
  onStartAudioQuizQuick: () => void;
  onToggleTheme: () => void;
  onChangeDirection: (direction: CardDirection) => void;
  onChangeOrder: (order: DeckOrder) => void;
  onSelectDeck: (deckId: DeckId) => void;
  onResumeDeck: (deckId: DeckId) => void;
  onOpenFeature: (featureId: HomeFeatureId) => void;
  onOpenList: () => void;
  onOpenGrammar: () => void;
  onOpenSettings: () => void;
  onRealMediaFullscreenChange?: (fullscreen: boolean) => void;
}

export const DeckList = memo(function DeckList({
  bundle,
  progress,
  customWeakWords,
  deckCursor,
  lastActiveDeck,
  grammarSnapshot,
  grammarLabSnapshot,
  homeMode,
  audioSubTab,
  audioQuizDifficulty,
  audioQuizLength,
  direction,
  order,
  resolvedTheme,
  settings,
  settingsOpen,
  isTabActive = true,
  sharedDeckData,
  sharedResumeSuggestion,
  onUpdateSettings,
  onChangeHomeMode,
  onChangeAudioSubTab,
  onChangeAudioQuizDifficulty,
  onChangeAudioQuizLength,
  onStartAudioQuizQuick,
  onToggleTheme,
  onChangeDirection,
  onChangeOrder,
  onSelectDeck,
  onResumeDeck,
  onOpenFeature,
  onOpenList,
  onOpenGrammar,
  onOpenSettings,
  onRealMediaFullscreenChange,
}: DeckListProps) {
  const localComputed = useMemo(() => {
    if (sharedDeckData) return null;
    const { decks, weakCount } = computeDeckSummaries(
      bundle,
      progress,
      customWeakWords
    );
    const totalKnown = decks.reduce(
      (sum, d) => (d.id === "WEAK" ? sum : sum + d.knownCount),
      0
    );
    const cefrDecks = decks.filter(
      (d) => d.id !== "WEAK" && TRACK_META[d.id].group === "CEFR"
    );
    const phraseDecks = decks.filter(
      (d) => d.id !== "WEAK" && TRACK_META[d.id].group === "PHRASES"
    );
    return { decks, weakCount, cefrDecks, phraseDecks, totalKnown };
  }, [bundle, customWeakWords, progress, sharedDeckData]);

  const deckData = sharedDeckData ?? localComputed!;
  const { weakCount, cefrDecks, phraseDecks, totalKnown } = deckData;

  const localResumeSuggestion = useMemo(() => {
    if (sharedResumeSuggestion || homeMode === "audio-quiz") return null;
    return resolveResumeDeckSuggestion(
      bundle,
      progress,
      deckCursor,
      lastActiveDeck,
      customWeakWords
    );
  }, [
    bundle,
    customWeakWords,
    deckCursor,
    homeMode,
    lastActiveDeck,
    progress,
    sharedResumeSuggestion,
  ]);

  const resumeSuggestion = sharedResumeSuggestion ?? localResumeSuggestion;

  const [audioStatsTick, setAudioStatsTick] = useState(0);
  const [listeningTick, setListeningTick] = useState(0);
  const [dialogueTick, setDialogueTick] = useState(0);
  const [realMediaPlayerOpen, setRealMediaPlayerOpen] = useState(false);
  const [realMediaFullscreen, setRealMediaFullscreen] = useState(false);

  const handleRealMediaFullscreenChange = useCallback(
    (fullscreen: boolean) => {
      setRealMediaFullscreen(fullscreen);
      onRealMediaFullscreenChange?.(fullscreen);
    },
    [onRealMediaFullscreenChange]
  );

  useEffect(() => {
    if (homeMode !== "audio-quiz" || audioSubTab !== "real-media") {
      setRealMediaPlayerOpen(false);
      setRealMediaFullscreen(false);
      onRealMediaFullscreenChange?.(false);
    }
  }, [audioSubTab, homeMode, onRealMediaFullscreenChange]);

  useEffect(() => {
    if (homeMode !== "audio-quiz") return;
    const unsubQuiz = subscribeAudioQuizStats(() => {
      setAudioStatsTick((t) => t + 1);
    });
    const unsubComp = subscribeListeningComprehensionProgress(() => {
      setListeningTick((t) => t + 1);
    });
    const unsubDlg = subscribeDialogueProgress(() => {
      setDialogueTick((t) => t + 1);
    });
    return () => {
      unsubQuiz();
      unsubComp();
      unsubDlg();
    };
  }, [homeMode]);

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

  const dialogueStats = useMemo(
    () =>
      homeMode === "audio-quiz"
        ? computeDialogueStats(loadDialogueProgress(), DIALOGUE_SCENARIOS)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [homeMode, dialogueTick]
  );

  const handleChangeAudioSubTab = useCallback(
    (next: AudioQuizWorkspaceTab) => {
      if (next === audioSubTab) return;
      stopSpeech();
      onChangeAudioSubTab(next);
    },
    [audioSubTab, onChangeAudioSubTab]
  );

  const isAudioQuizMode = homeMode === "audio-quiz";
  const isFocusedListening = isAudioQuizMode && audioSubTab !== "words";
  const isRealMediaPlayerLocked =
    isAudioQuizMode && audioSubTab === "real-media" && realMediaPlayerOpen;
  const isRealMediaFullscreenActive =
    isRealMediaPlayerLocked && realMediaFullscreen;
  const audioSubTabIdx =
    audioSubTab === "words" ? 0 : audioSubTab === "comprehension" ? 1 : 2;
  const handleOpenWeak = useCallback(
    () => onSelectDeck("WEAK"),
    [onSelectDeck]
  );

  const accuracyPct =
    audioStats && audioStats.totalAnswered > 0
      ? Math.round((audioStats.totalCorrect / audioStats.totalAnswered) * 100)
      : null;

  const lengthIndex =
    audioQuizLength === 10 ? 0 : audioQuizLength === 20 ? 1 : 2;

  const renderAudioDeckGroup = (items: DeckSummary[]) => (
    <div className="glass-card overflow-hidden rounded-2xl">
      <ul className="divide-y divide-border">
        {items.map((deck) => {
          const code = getDeckShortCode(deck.id);

          return (
            <li key={deck.id}>
              <button
                type="button"
                data-testid={`audio-deck-row-${deck.id}`}
                onClick={() => onSelectDeck(deck.id)}
                className="group relative flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 text-left transition-[transform,background-color] duration-150 hover:bg-foreground/[0.03] active:scale-[0.992] active:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05] focus-visible:outline-none touch-manipulation"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary font-mono text-[12px] font-semibold tracking-tight text-foreground/85 transition-[background-color] duration-150 group-hover:bg-foreground/10 group-hover:text-foreground"
                >
                  {code}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-[15px] font-medium tracking-[-0.01em] text-foreground">
                      {deck.label}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 font-mono text-[12.5px] tabular-nums text-muted-foreground">
                      <span>{numberFmt.format(deck.totalCount)}</span>
                      <ChevronRight
                        className="ml-0.5 h-4 w-4 text-muted-foreground/55 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                    {getDeckSubtitle(deck.id)}
                  </p>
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
      data-testid={isAudioQuizMode ? "audio-decks-screen" : "decks-screen"}
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Clean single-row Top Bar (hidden on mobile when focused inside Dinle ve Anla) */}
      <header
        className={cn(
          "pt-safe mx-auto flex min-h-14 w-full max-w-[560px] shrink-0 items-center justify-between gap-6 px-4 lg:min-h-16 lg:max-w-[1040px] lg:px-8",
          isFocusedListening && "hidden lg:flex",
          isRealMediaFullscreenActive && "hidden lg:hidden"
        )}
      >
        {/* Zone 1: Brand wordmark */}
        <h1 className="shrink-0 text-[19px] font-semibold tracking-[-0.025em] text-foreground whitespace-nowrap">
          {isAudioQuizMode ? (
            <button
              type="button"
              onClick={() => onChangeHomeMode("cards")}
              className="rounded-lg text-left transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              İngilizce
            </button>
          ) : (
            "İngilizce"
          )}
        </h1>

        {/* Zone 2 (Desktop only): Clean text navigation links */}
        <nav
          role="tablist"
          aria-label="Çalışma modu"
          data-testid={isAudioQuizMode ? undefined : "home-mode-switcher"}
          className="relative isolate hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            role="tab"
            aria-selected={homeMode === "cards"}
            data-testid={isAudioQuizMode ? undefined : "home-mode-cards"}
            onClick={() => onChangeHomeMode("cards")}
            className={cn(
              "relative inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              homeMode === "cards"
                ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Anasayfa</span>
          </button>

          <button
            type="button"
            data-testid={isAudioQuizMode ? undefined : "open-grammar-btn-desktop"}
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
            data-testid={isAudioQuizMode ? undefined : "home-mode-audio-quiz"}
            onClick={() => onChangeHomeMode("audio-quiz")}
            className={cn(
              "relative inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              homeMode === "audio-quiz"
                ? "bg-card text-foreground shadow-xs ring-1 ring-border"
                : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
            )}
          >
            <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Duy ve Seç</span>
          </button>

          <button
            type="button"
            data-testid={isAudioQuizMode ? undefined : "open-word-list-btn-desktop"}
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
          <button
            type="button"
            data-testid={isAudioQuizMode ? undefined : "theme-toggle-btn"}
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Açık temaya geç"
                : "Koyu temaya geç"
            }
            title={resolvedTheme === "dark" ? "Açık tema" : "Koyu tema"}
            className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 transition-[transform,color,background-color] duration-150 ease-out hover:text-foreground active:scale-[0.92] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            data-testid={isAudioQuizMode ? undefined : "settings-open-btn"}
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            title="Ayarlar"
            className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 transition-[transform,color,background-color] duration-150 ease-out hover:text-foreground active:scale-[0.92] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:inline-flex"
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Content — Viewport-locked with zero page scroll inside Real Media player */}
      <div
        className={cn(
          isRealMediaFullscreenActive
            ? "flex min-h-0 flex-1 flex-col overflow-hidden p-0"
            : isRealMediaPlayerLocked
              ? "flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-safe pt-1.5 pb-[calc(4.15rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pt-2.5 lg:pb-4"
              : "app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-10",
          !isRealMediaPlayerLocked &&
            (isFocusedListening ? "pt-safe pt-1 lg:pt-2" : "pt-1 lg:pt-3")
        )}
      >
        <div
          className={cn(
            isRealMediaFullscreenActive
              ? "flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
              : isRealMediaPlayerLocked
                ? "mx-auto flex h-full min-h-0 w-full max-w-[1180px] flex-1 flex-col overflow-hidden"
                : "mx-auto w-full max-w-[560px] space-y-5 lg:max-w-[1040px]"
          )}
        >
          {!isAudioQuizMode && resumeSuggestion ? (
            <HomeHubView
              resumeSuggestion={resumeSuggestion}
              cefrDecks={cefrDecks}
              phraseDecks={phraseDecks}
              totalKnown={totalKnown}
              weakCount={weakCount}
              totalLexiconCount={bundle.total}
              direction={direction}
              order={order}
              grammarSnapshot={grammarSnapshot}
              grammarLabSnapshot={grammarLabSnapshot}
              onResumeDeck={onResumeDeck}
              onSelectDeck={onSelectDeck}
              onOpenWeak={handleOpenWeak}
              onOpenFeature={onOpenFeature}
              onChangeDirection={onChangeDirection}
              onChangeOrder={onChangeOrder}
            />
          ) : (
            <>
              {!isFocusedListening ? (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div
                    role="tablist"
                    aria-label="Duy ve Seç çalışma modu"
                    className="relative isolate inline-grid w-full grid-cols-3 rounded-2xl border border-border/80 bg-background/60 p-1 sm:w-auto sm:min-w-[440px]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-1 right-1 left-1 z-0"
                    >
                      <span
                        style={{
                          transform: `translate3d(${audioSubTabIdx * 100}%, 0, 0)`,
                        }}
                        className="block h-full w-1/3 rounded-xl bg-card shadow-xs ring-1 ring-border/70 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                    </span>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={audioSubTab === "words"}
                      data-testid="audio-tab-words"
                      onClick={() => handleChangeAudioSubTab("words")}
                      className={cn(
                        "relative z-10 min-h-[40px] rounded-xl px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors sm:px-3.5 sm:text-[13.5px] focus-visible:outline-2 focus-visible:outline-ring",
                        audioSubTab === "words"
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Kelime Tanıma
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={audioSubTab === "comprehension"}
                      data-testid="audio-tab-comprehension"
                      onClick={() => handleChangeAudioSubTab("comprehension")}
                      className={cn(
                        "relative z-10 inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors sm:px-3.5 sm:text-[13.5px] focus-visible:outline-2 focus-visible:outline-ring",
                        audioSubTab === "comprehension"
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>Dinle ve Anla</span>
                      <span className="hidden font-mono text-[11px] font-semibold text-teal-700 tabular-nums sm:inline dark:text-teal-300">
                        {listeningStats && listeningStats.masteredCount > 0
                          ? `${listeningStats.masteredCount}/${LISTENING_PASSAGES.length}`
                          : LISTENING_PASSAGES.length}
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={audioSubTab === "dialogues"}
                      data-testid="audio-tab-dialogues"
                      onClick={() => handleChangeAudioSubTab("dialogues")}
                      className={cn(
                        "relative z-10 inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors sm:px-3.5 sm:text-[13.5px] focus-visible:outline-2 focus-visible:outline-ring",
                        audioSubTab === "dialogues"
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>Diyaloglar</span>
                      <span className="hidden font-mono text-[11px] font-semibold text-teal-700 tabular-nums sm:inline dark:text-teal-300">
                        {dialogueStats && dialogueStats.completedCount > 0
                          ? `${dialogueStats.completedCount}/${DIALOGUE_SCENARIOS.length}`
                          : DIALOGUE_SCENARIOS.length}
                      </span>
                    </button>
                  </div>

                  <p className="hidden text-[12.5px] text-muted-foreground lg:block">
                    Tek kelime telaffuzunu dinle · kulağa yakın 4 seçenekten doğruyu bul
                  </p>
                </div>
              ) : null}

              {audioSubTab === "comprehension" ? (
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
                    isTabActive={isTabActive}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onSwitchToWordQuiz={() => handleChangeAudioSubTab("words")}
                    onUpdateSettings={onUpdateSettings}
                    onOpenSettings={onOpenSettings}
                  />
                </Suspense>
              ) : audioSubTab === "dialogues" ? (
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
                  <DialogueStudioView
                    settings={settings}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onSwitchToWordQuiz={() => handleChangeAudioSubTab("words")}
                    onSwitchToComprehension={() =>
                      handleChangeAudioSubTab("comprehension")
                    }
                    onOpenSettings={onOpenSettings}
                  />
                </Suspense>
              ) : audioSubTab === "connected-speech" ? (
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
                  <ConnectedSpeechView
                    settings={settings}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onOpenSettings={onOpenSettings}
                  />
                </Suspense>
              ) : audioSubTab === "minimal-pairs" ? (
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
                  <MinimalPairsView
                    settings={settings}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onOpenSettings={onOpenSettings}
                  />
                </Suspense>
              ) : audioSubTab === "quick-response" ? (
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
                  <QuickResponseView
                    settings={settings}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onOpenSettings={onOpenSettings}
                  />
                </Suspense>
              ) : audioSubTab === "readings" ? (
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
                  <GradedReadingsView
                    settings={settings}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onOpenSettings={onOpenSettings}
                  />
                </Suspense>
              ) : audioSubTab === "real-media" ? (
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
                  <RealMediaStudioView
                    settings={settings}
                    settingsOpen={settingsOpen}
                    isTabActive={isTabActive}
                    resolvedTheme={resolvedTheme}
                    onToggleTheme={onToggleTheme}
                    onBackToHome={() => {
                      stopSpeech();
                      onChangeHomeMode("cards");
                    }}
                    onOpenSettings={onOpenSettings}
                    onPlayerViewChange={setRealMediaPlayerOpen}
                    onFullscreenChange={handleRealMediaFullscreenChange}
                  />
                </Suspense>
              ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-[360px_1fr] lg:items-start lg:gap-8">
                  {/* Left / Top Column: Audio Quiz Setup */}
                  <div className="space-y-3 lg:sticky lg:top-2">
                    <div
                      data-testid="audio-quiz-setup-card"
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
                          className="glass-track relative grid grid-cols-2 rounded-xl p-1 text-xs"
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-1 right-1 left-1"
                          >
                            <span
                              style={{
                                transform: `translate3d(${audioQuizDifficulty === "mixed" ? 100 : 0}%, 0, 0)`,
                              }}
                              className="block h-full w-1/2 rounded-lg bg-card shadow-xs ring-1 ring-border transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                            />
                          </span>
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
                          className="glass-track relative grid grid-cols-3 rounded-xl p-1 font-mono text-xs tabular-nums"
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-1 right-1 left-1"
                          >
                            <span
                              style={{
                                transform: `translate3d(${lengthIndex * 100}%, 0, 0)`,
                              }}
                              className="block h-full w-1/3 rounded-lg bg-card shadow-xs ring-1 ring-border transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                            />
                          </span>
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
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid="audio-quiz-quick-start"
                        onClick={onStartAudioQuizQuick}
                        className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-xs transition-[transform,opacity] duration-150 ease-out hover:opacity-90 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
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
                      </button>

                      <p className="text-[12px] text-muted-foreground">
                        Tek bir seviye için listeden istediğin desteye dokun.
                      </p>

                      <div className="space-y-2.5 border-t border-border/70 pt-3">
                        <button
                          type="button"
                          data-testid="audio-quiz-switch-real-media"
                          onClick={() => handleChangeAudioSubTab("real-media")}
                          className="group flex w-full items-center justify-between gap-2 text-left text-[12.5px] font-medium text-teal-700 transition-colors hover:text-teal-600 dark:text-teal-300 dark:hover:text-teal-200"
                        >
                          <span>
                            Gerçek Medya · YouTube (Haber, Film, Dizi & Konuşma)
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          data-testid="audio-quiz-switch-dialogues"
                          onClick={() => handleChangeAudioSubTab("dialogues")}
                          className="group flex w-full items-center justify-between gap-2 text-left text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <span>
                            Çift sesli Diyalog & Rol Yapma ({DIALOGUE_SCENARIOS.length} senaryo · A1–C2)
                          </span>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          data-testid="audio-quiz-switch-comprehension"
                          onClick={() => handleChangeAudioSubTab("comprehension")}
                          className="group flex w-full items-center justify-between gap-2 text-left text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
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
                    </div>
                  </div>

                  {/* Right / Main Column: Audio Quiz Deck Groups */}
                  <div className="space-y-5">
                    <section aria-label="Seviye desteleri" className="space-y-2">
                      <div className="flex items-baseline justify-between px-1">
                        <h2 className="text-[13px] font-medium text-muted-foreground">
                          Seviye seç · Duy ve Seç
                        </h2>
                        <span className="font-mono text-[11.5px] text-muted-foreground/75 tabular-nums">
                          A1–C2
                        </span>
                      </div>
                      {renderAudioDeckGroup(cefrDecks)}
                    </section>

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
                      {renderAudioDeckGroup(phraseDecks)}
                    </section>

                    <section aria-label="Tekrar destesi" className="cv-auto space-y-2">
                      <div className="glass-card overflow-hidden rounded-2xl">
                        <button
                          type="button"
                          data-testid="audio-deck-row-WEAK"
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
            </>
          )}
        </div>
      </div>
    </div>
  );
});
