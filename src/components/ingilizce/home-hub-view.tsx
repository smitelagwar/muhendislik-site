"use client";

import { memo, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  BookOpenText,
  ChevronRight,
  Clapperboard,
  Ear,
  FlaskConical,
  GraduationCap,
  Headphones,
  MessageSquareQuote,
  MessagesSquare,
  Play,
  Target,
  Zap,
} from "lucide-react";
import {
  loadConnectedSpeechProgress,
  subscribeConnectedSpeechProgress,
} from "@/lib/ingilizce/connected-speech";
import {
  loadDialogueProgress,
  subscribeDialogueProgress,
} from "@/lib/ingilizce/dialogue-voices";
import {
  loadAudioQuizStats,
  subscribeAudioQuizStats,
} from "@/lib/ingilizce/audio-quiz";
import type { DeckSummary } from "@/lib/ingilizce/deck";
import {
  loadGradedReadingsProgress,
  subscribeGradedReadingsProgress,
} from "@/lib/ingilizce/graded-readings";
import {
  loadInteractiveLabsProgress,
  subscribeInteractiveLabsProgress,
} from "@/lib/ingilizce/grammar-interactive-storage";
import type { GrammarLabSnapshot } from "@/lib/ingilizce/grammar-lab-types";
import type { GrammarStoreSnapshot } from "@/lib/ingilizce/grammar-types";
import {
  buildHomeFeatureSummaries,
  getCompactDeckTitle,
  type HomeFeatureId,
} from "@/lib/ingilizce/home-hub";
import {
  loadListeningProgress,
  subscribeListeningComprehensionProgress,
} from "@/lib/ingilizce/listening-comprehension";
import {
  loadMinimalPairsProgress,
  subscribeMinimalPairsProgress,
} from "@/lib/ingilizce/minimal-pairs";
import {
  loadQuickResponseProgress,
  subscribeQuickResponseProgress,
} from "@/lib/ingilizce/quick-response";
import {
  loadRealMediaProgress,
  subscribeRealMediaProgress,
} from "@/lib/ingilizce/real-media-engine";
import type { ResumeDeckSuggestion } from "@/lib/ingilizce/resume-deck";
import type {
  CardDirection,
  DeckId,
  DeckOrder,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { MasteryDial } from "./mastery-dial";

const numberFmt = new Intl.NumberFormat("tr-TR");

function getDeckShortCode(id: DeckId): string {
  return id === "WEAK" ? "TR" : id;
}

function getFeatureIcon(id: HomeFeatureId) {
  switch (id) {
    case "real-media":
      return Clapperboard;
    case "dialogue-studio":
      return MessagesSquare;
    case "connected-speech":
      return Zap;
    case "minimal-pairs":
      return Ear;
    case "quick-response":
      return MessageSquareQuote;
    case "graded-readings":
      return BookOpenText;
    case "grammar-roadmap":
      return GraduationCap;
    case "grammar-studio":
      return Target;
    case "grammar-labs":
      return FlaskConical;
    case "listening-comprehension":
      return AudioLines;
    case "audio-quiz":
      return Headphones;
    case "dictionary":
      return BookOpen;
  }
}

export interface HomeHubViewProps {
  resumeSuggestion: ResumeDeckSuggestion;
  cefrDecks: DeckSummary[];
  phraseDecks: DeckSummary[];
  totalKnown: number;
  weakCount: number;
  totalLexiconCount: number;
  direction: CardDirection;
  order: DeckOrder;
  grammarSnapshot: GrammarStoreSnapshot;
  grammarLabSnapshot: GrammarLabSnapshot;
  onResumeDeck: (deckId: DeckId) => void;
  onSelectDeck: (deckId: DeckId) => void;
  onOpenWeak: () => void;
  onOpenFeature: (featureId: HomeFeatureId) => void;
  onChangeDirection: (direction: CardDirection) => void;
  onChangeOrder: (order: DeckOrder) => void;
}

export const HomeHubView = memo(function HomeHubView({
  resumeSuggestion,
  cefrDecks,
  phraseDecks,
  totalKnown,
  weakCount,
  totalLexiconCount,
  direction,
  order,
  grammarSnapshot,
  grammarLabSnapshot,
  onResumeDeck,
  onSelectDeck,
  onOpenWeak,
  onOpenFeature,
  onChangeDirection,
  onChangeOrder,
}: HomeHubViewProps) {
  const [liveTick, setLiveTick] = useState(0);

  useEffect(() => {
    const bump = () => setLiveTick((t) => t + 1);
    const unsubAudio = subscribeAudioQuizStats(bump);
    const unsubListening = subscribeListeningComprehensionProgress(bump);
    const unsubDialogues = subscribeDialogueProgress(bump);
    const unsubConnected = subscribeConnectedSpeechProgress(bump);
    const unsubMinimalPairs = subscribeMinimalPairsProgress(bump);
    const unsubQuickResponse = subscribeQuickResponseProgress(bump);
    const unsubReadings = subscribeGradedReadingsProgress(bump);
    const unsubRealMedia = subscribeRealMediaProgress(bump);
    const unsubLabs = subscribeInteractiveLabsProgress(bump);
    return () => {
      unsubAudio();
      unsubListening();
      unsubDialogues();
      unsubConnected();
      unsubMinimalPairs();
      unsubQuickResponse();
      unsubReadings();
      unsubRealMedia();
      unsubLabs();
    };
  }, []);

  const features = useMemo(() => {
    void liveTick;
    return buildHomeFeatureSummaries({
      grammarSnapshot,
      grammarLabSnapshot,
      interactiveLabsSnapshot: loadInteractiveLabsProgress(),
      listeningProgress: loadListeningProgress(),
      dialogueProgress: loadDialogueProgress(),
      connectedSpeechProgress: loadConnectedSpeechProgress(),
      minimalPairsProgress: loadMinimalPairsProgress(),
      quickResponseProgress: loadQuickResponseProgress(),
      gradedReadingsProgress: loadGradedReadingsProgress(),
      realMediaProgress: loadRealMediaProgress(),
      audioQuizStats: loadAudioQuizStats(),
      totalLexiconCount,
    });
  }, [grammarLabSnapshot, grammarSnapshot, liveTick, totalLexiconCount]);

  const resumeProgressRatio =
    resumeSuggestion.isResume &&
    resumeSuggestion.knownCount > 0 &&
    resumeSuggestion.totalCount > 0
      ? Math.max(
          0.02,
          Math.min(1, resumeSuggestion.knownCount / resumeSuggestion.totalCount)
        )
      : 0;

  return (
    <div
      data-testid="home-hub-view"
      className="space-y-5 lg:space-y-5"
    >
      {/* ZONE 1: Primary Focus Action + Compact Overall Mastery */}
      <section
        aria-label="Hızlı devam ve genel ilerleme"
        className="grid grid-cols-1 gap-3 lg:grid-cols-[1.32fr_1fr] lg:items-stretch lg:gap-4"
      >
        <div className="glass-card flex flex-col justify-between gap-3.5 rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                <span>
                  {resumeSuggestion.isResume
                    ? "Kaldığın yerden devam et"
                    : "Başlangıç destesi"}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-foreground/80">
                  {resumeSuggestion.shortLabel}
                </span>
              </div>

              <h2 className="truncate text-[22px] leading-tight font-semibold tracking-[-0.025em] text-foreground lg:text-[26px]">
                {resumeSuggestion.label}
              </h2>

              <p className="truncate font-mono text-[12px] text-muted-foreground tabular-nums">
                {resumeSuggestion.isResume ? (
                  <>
                    Kart {numberFmt.format(resumeSuggestion.currentPosition)} /{" "}
                    {numberFmt.format(resumeSuggestion.totalCount)}
                    {resumeSuggestion.knownCount > 0
                      ? resumeSuggestion.progressPct >= 1
                        ? ` · %${resumeSuggestion.progressPct} bilindi`
                        : ` · ${numberFmt.format(resumeSuggestion.knownCount)} bilindi`
                      : ""}
                  </>
                ) : (
                  <>
                    {numberFmt.format(resumeSuggestion.totalCount)} kelime ·{" "}
                    {direction === "en-tr" ? "EN → TR" : "TR → EN"} ·{" "}
                    {order === "sequential" ? "Sıralı" : "Karışık"}
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              data-testid="resume-deck-card"
              onClick={() => onResumeDeck(resumeSuggestion.deckId)}
              className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground shadow-xs transition-[transform,opacity] duration-150 ease-out hover:opacity-92 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation sm:px-5"
            >
              <Play
                className="h-3.5 w-3.5 fill-current"
                aria-hidden="true"
              />
              <span>{resumeSuggestion.isResume ? "Devam et" : "Başla"}</span>
              <ArrowRight
                className="hidden h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 sm:inline-block"
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="space-y-3">
            {resumeProgressRatio > 0 ? (
              <div
                aria-hidden="true"
                className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]"
              >
                <div
                  style={{ transform: `scaleX(${resumeProgressRatio})` }}
                  className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
                />
              </div>
            ) : null}

            {/* Desktop inline direction & order controls (pure GPU sliding pill) */}
            <div
              data-testid="deck-mode-bar"
              className="hidden items-center gap-2 pt-0.5 lg:flex"
            >
              <div
                role="group"
                aria-label="Kart yönü"
                className="glass-track relative grid grid-cols-2 rounded-xl p-1 font-mono text-[11.5px]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1 right-1 left-1"
                >
                  <span
                    style={{
                      transform: `translate3d(${direction === "tr-en" ? 100 : 0}%, 0, 0)`,
                    }}
                    className="block h-full w-1/2 rounded-lg bg-card shadow-xs ring-1 ring-border transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </span>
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
                        "relative z-10 min-h-[34px] rounded-lg px-3 font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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

              <div
                role="group"
                aria-label="Kart sırası"
                className="glass-track relative grid grid-cols-2 rounded-xl p-1 text-[11.5px]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-1 right-1 left-1"
                >
                  <span
                    style={{
                      transform: `translate3d(${order === "shuffle" ? 100 : 0}%, 0, 0)`,
                    }}
                    className="block h-full w-1/2 rounded-lg bg-card shadow-xs ring-1 ring-border transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </span>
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
                        "relative z-10 min-h-[34px] rounded-lg px-3 font-medium whitespace-nowrap transition-colors duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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
          </div>
        </div>

        <MasteryDial
          knownCount={totalKnown}
          unknownCount={weakCount}
          totalCount={totalLexiconCount}
          onOpenWeak={weakCount > 0 ? onOpenWeak : undefined}
          className="flex h-full flex-col justify-between"
        />
      </section>

      {/* ZONE 2: All 12 Learning Modules — Balanced Grid (3×4 desktop, 6×2 mobile), Zero Orphans */}
      <section aria-label="Çalışma alanları" className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-[13px] font-medium text-muted-foreground">
            Çalışma alanları
          </h2>
          <span className="font-mono text-[11.5px] text-muted-foreground/75 tabular-nums">
            {features.length} modül
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {features.map((item) => {
            const Icon = getFeatureIcon(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`home-feature-${item.id}`}
                onClick={() => onOpenFeature(item.id)}
                className="glass-card group flex min-h-[82px] flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:border-foreground/20 active:scale-[0.982] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation lg:min-h-[84px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors duration-150",
                      item.tone === "rose"
                        ? "bg-rose-500/10 text-rose-700 dark:bg-rose-400/12 dark:text-rose-400"
                        : item.tone === "teal"
                          ? "bg-teal-500/10 text-teal-700 dark:bg-teal-400/12 dark:text-teal-400"
                          : "bg-secondary text-foreground/85 group-hover:bg-foreground/10 group-hover:text-foreground"
                    )}
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} />
                  </span>
                  <ChevronRight
                    className="h-4 w-4 text-muted-foreground/45 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-3 min-w-0">
                  <div className="truncate text-[14px] font-semibold tracking-[-0.015em] text-foreground lg:text-[14.5px]">
                    {item.title}
                  </div>
                  <div
                    className={cn(
                      "mt-0.5 truncate font-mono text-[11.5px] tabular-nums",
                      item.tone === "rose"
                        ? "font-medium text-rose-700 dark:text-rose-400"
                        : item.tone === "teal"
                          ? "text-teal-700 dark:text-teal-400"
                          : "text-muted-foreground"
                    )}
                  >
                    {item.meta}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ZONE 3A: CEFR Card Decks Matrix (A1–C2) */}
      <section aria-label="Seviye desteleri" className="space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-[13px] font-medium text-muted-foreground">
            Seviye desteleri
          </h2>
          <span className="font-mono text-[11.5px] text-muted-foreground/75 tabular-nums">
            A1–C2
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:gap-3">
          {cefrDecks.map((deck) => {
            const ratio =
              deck.totalCount > 0 ? deck.knownCount / deck.totalCount : 0;
            const pct = Math.round(ratio * 100);
            const code = getDeckShortCode(deck.id);
            const isResumeTarget =
              resumeSuggestion.isResume && resumeSuggestion.deckId === deck.id;

            return (
              <button
                key={deck.id}
                type="button"
                data-testid={`deck-row-${deck.id}`}
                onClick={() => onSelectDeck(deck.id)}
                className="glass-card group flex min-h-[80px] flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:border-foreground/20 active:scale-[0.982] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-8 min-w-[34px] items-center justify-center rounded-xl px-2 font-mono text-[12px] font-semibold tracking-tight transition-colors duration-150",
                      isResumeTarget
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground/90 group-hover:bg-foreground/10 group-hover:text-foreground"
                    )}
                  >
                    {code}
                  </span>

                  <span className="flex shrink-0 items-center gap-1 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                    <span
                      className={
                        deck.knownCount > 0
                          ? "font-medium text-foreground/85"
                          : undefined
                      }
                    >
                      {numberFmt.format(deck.knownCount)}
                    </span>
                    <span className="opacity-45">/</span>
                    <span>{numberFmt.format(deck.totalCount)}</span>
                    <ChevronRight
                      className="ml-0.5 h-3.5 w-3.5 text-muted-foreground/45 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[14.5px] font-medium tracking-[-0.01em] text-foreground">
                      {getCompactDeckTitle(deck.id)}
                    </span>
                    {pct > 0 ? (
                      <span className="shrink-0 font-mono text-[10.5px] text-teal-700 tabular-nums dark:text-teal-400">
                        %{pct}
                      </span>
                    ) : null}
                  </div>

                  <div
                    aria-hidden="true"
                    className="h-[2.5px] w-full overflow-hidden rounded-full bg-foreground/[0.07]"
                  >
                    {ratio > 0 ? (
                      <div
                        style={{
                          transform: `scaleX(${Math.max(0.03, ratio)})`,
                        }}
                        className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
                      />
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ZONE 3B: Phrase & Review Decks (PV, GK, ED, Bilmediklerim) */}
      <section aria-label="Kalıp ve tekrar desteleri" className="cv-auto space-y-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-[13px] font-medium text-muted-foreground">
            Kalıp ve tekrar
          </h2>
          <span className="font-mono text-[11.5px] text-muted-foreground/75 tabular-nums">
            4 deste
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
          {phraseDecks.map((deck) => {
            const ratio =
              deck.totalCount > 0 ? deck.knownCount / deck.totalCount : 0;
            const pct = Math.round(ratio * 100);
            const code = getDeckShortCode(deck.id);
            const isResumeTarget =
              resumeSuggestion.isResume && resumeSuggestion.deckId === deck.id;

            return (
              <button
                key={deck.id}
                type="button"
                data-testid={`deck-row-${deck.id}`}
                onClick={() => onSelectDeck(deck.id)}
                className="glass-card group flex min-h-[80px] flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:border-foreground/20 active:scale-[0.982] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-8 min-w-[34px] items-center justify-center rounded-xl px-2 font-mono text-[11.5px] font-semibold tracking-tight transition-colors duration-150",
                      isResumeTarget
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground/90 group-hover:bg-foreground/10 group-hover:text-foreground"
                    )}
                  >
                    {code}
                  </span>

                  <span className="flex shrink-0 items-center gap-1 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                    <span
                      className={
                        deck.knownCount > 0
                          ? "font-medium text-foreground/85"
                          : undefined
                      }
                    >
                      {numberFmt.format(deck.knownCount)}
                    </span>
                    <span className="opacity-45">/</span>
                    <span>{numberFmt.format(deck.totalCount)}</span>
                    <ChevronRight
                      className="ml-0.5 h-3.5 w-3.5 text-muted-foreground/45 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                <div className="mt-3 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[14px] font-medium tracking-[-0.01em] text-foreground">
                      {getCompactDeckTitle(deck.id)}
                    </span>
                    {pct > 0 ? (
                      <span className="shrink-0 font-mono text-[10.5px] text-teal-700 tabular-nums dark:text-teal-400">
                        %{pct}
                      </span>
                    ) : null}
                  </div>
                  <div
                    aria-hidden="true"
                    className="h-[2.5px] w-full overflow-hidden rounded-full bg-foreground/[0.07]"
                  >
                    {ratio > 0 ? (
                      <div
                        style={{
                          transform: `scaleX(${Math.max(0.03, ratio)})`,
                        }}
                        className="h-full w-full origin-left rounded-full bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
                      />
                    ) : null}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Bilmediklerim (TR) */}
          <button
            type="button"
            data-testid="deck-row-WEAK"
            onClick={() => onSelectDeck("WEAK")}
            className="glass-card group flex min-h-[80px] flex-col justify-between rounded-2xl p-3.5 text-left transition-[transform,border-color,background-color] duration-150 ease-out hover:border-foreground/20 active:scale-[0.982] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-8 min-w-[34px] items-center justify-center rounded-xl px-2 font-mono text-[11.5px] font-semibold tracking-tight transition-colors duration-150",
                  weakCount > 0
                    ? "bg-rose-500/10 text-rose-700 dark:bg-rose-400/12 dark:text-rose-400"
                    : "bg-secondary text-muted-foreground group-hover:text-foreground"
                )}
              >
                TR
              </span>

              <span className="flex shrink-0 items-center gap-1 font-mono text-[11.5px] tabular-nums">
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
                  className="ml-0.5 h-3.5 w-3.5 text-muted-foreground/45 transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </span>
            </div>

            <div className="mt-3 space-y-1.5">
              <div className="truncate text-[14px] font-medium tracking-[-0.01em] text-foreground">
                Bilmediklerim
              </div>
              <div
                aria-hidden="true"
                className="h-[2.5px] w-full overflow-hidden rounded-full bg-foreground/[0.07]"
              >
                {weakCount > 0 ? (
                  <div className="h-full w-full origin-left rounded-full bg-rose-600/80 dark:bg-rose-400/80" />
                ) : null}
              </div>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
});
