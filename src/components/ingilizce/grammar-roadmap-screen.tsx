"use client";

import {
  lazy,
  memo,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";
import { m } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  FlaskConical,
  GraduationCap,
  Headphones,
  LayoutGrid,
  Moon,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  Target,
  X,
} from "lucide-react";
import {
  buildMistakeReviewQueue,
  computeGrammarStats,
  getGrammarUnitsByLevel,
  getNextRecommendedUnit,
  getUnitSolvedCount,
  GRAMMAR_LEVELS,
  isUnitCompleted,
  searchGrammarCurriculum,
} from "@/lib/ingilizce/grammar-curriculum";
import {
  buildCefrLevelCards,
  buildGrammarPillarSummaries,
  type GrammarPillarId,
} from "@/lib/ingilizce/grammar-hub-architecture";
import {
  loadInteractiveLabsProgress,
  subscribeInteractiveLabsProgress,
  type InteractiveLabsProgressSnapshot,
} from "@/lib/ingilizce/grammar-interactive-storage";
import { type RecordLabMistakePayload } from "@/lib/ingilizce/grammar-lab-srs";
import type {
  GrammarLabMethodId,
  GrammarLabSnapshot,
} from "@/lib/ingilizce/grammar-lab-types";
import {
  GRAMMAR_LEVEL_IDS,
  type GrammarLevelId,
  type GrammarStoreSnapshot,
  type GrammarUnit,
} from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import type { InteractiveLabId } from "./grammar-interactive-labs";
import type { GrammarLabSessionMode } from "./grammar-lab-hub";
import type { PracticeQueueItem } from "./grammar-practice-panel";
import { PWAInstallButton } from "./pwa-controls";

const GrammarInteractiveHub = lazy(() =>
  import("./grammar-interactive-labs").then((mod) => ({
    default: mod.GrammarInteractiveHub,
  }))
);
const GrammarInteractiveLabView = lazy(() =>
  import("./grammar-interactive-labs").then((mod) => ({
    default: mod.GrammarInteractiveLabView,
  }))
);
const GrammarLabHub = lazy(() =>
  import("./grammar-lab-hub").then((mod) => ({ default: mod.GrammarLabHub }))
);
const GrammarLabSession = lazy(() =>
  import("./grammar-lab-session").then((mod) => ({
    default: mod.GrammarLabSession,
  }))
);
const GrammarPracticePanel = lazy(() =>
  import("./grammar-practice-panel").then((mod) => ({
    default: mod.GrammarPracticePanel,
  }))
);

function GrammarSubviewFallback() {
  return (
    <div
      aria-busy="true"
      className="flex min-h-[260px] w-full items-center justify-center"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground/65" />
    </div>
  );
}

export type GrammarWorkspaceTab = GrammarPillarId;

export interface GrammarRoadmapScreenProps {
  snapshot: GrammarStoreSnapshot;
  labSnapshot: GrammarLabSnapshot;
  settings: EnglishSettings;
  resolvedTheme: ResolvedTheme;
  initialWorkspace?: GrammarWorkspaceTab;
  workspaceSyncKey?: number;
  onSelectUnit: (unitId: string, initialTab?: "lesson" | "practice") => void;
  onRecordAttempt: (unitId: string, exerciseId: string, correct: boolean) => void;
  onMarkLabCompleted: (methodId: GrammarLabMethodId, itemId: string) => void;
  onMarkLabTopicDrillCompleted: (topicId: string, drillId: string) => void;
  onRecordLabMistake: (payload: RecordLabMistakePayload) => void;
  onRecordLabSrsReview: (entryId: string, correct: boolean) => void;
  onRemoveLabMistake: (entryId: string) => void;
  onNavigateCards: () => void;
  onNavigateAudioQuiz: () => void;
  onNavigateList: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

function getPillarIcon(id: GrammarPillarId) {
  switch (id) {
    case "roadmap":
      return GraduationCap;
    case "studio":
      return Target;
    case "labs":
      return FlaskConical;
  }
}

function UnitArchitecturalCard({
  unit,
  snapshot,
  isRecommended,
  showLevelTag,
  hapticsEnabled,
  onOpen,
}: {
  unit: GrammarUnit;
  snapshot: GrammarStoreSnapshot;
  isRecommended: boolean;
  showLevelTag?: boolean;
  hapticsEnabled: boolean;
  onOpen: (unitId: string) => void;
}) {
  const prog = snapshot.units[unit.id];
  const solved = getUnitSolvedCount(unit, prog);
  const done = isUnitCompleted(unit, prog);
  const ratio =
    unit.exercises.length > 0 ? solved / unit.exercises.length : 0;

  return (
    <m.button
      type="button"
      whileHover={{ y: -2, transition: { duration: 0.16, ease: EASE_OUT_EXPO } }}
      whileTap={{ scale: 0.988, transition: SPRING_BUTTON }}
      data-testid={`grammar-unit-row-${unit.id}`}
      onClick={() => {
        triggerHaptic("tap", hapticsEnabled);
        onOpen(unit.id);
      }}
      className={cn(
        "glass-card group flex flex-col justify-between gap-5 rounded-3xl p-5 text-left transition-colors duration-200 hover:border-teal-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation sm:p-6 dark:hover:border-teal-400/35",
        isRecommended && !done && "border-teal-600/35 dark:border-teal-400/30"
      )}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-mono text-[13px] font-semibold tabular-nums transition-colors",
                done
                  ? "bg-teal-600/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                  : isRecommended
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-foreground/85 group-hover:bg-primary group-hover:text-primary-foreground"
              )}
            >
              {done ? (
                <Check className="h-4.5 w-4.5" />
              ) : (
                String(unit.order).padStart(2, "0")
              )}
            </span>
            <div className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground tabular-nums">
              {showLevelTag ? (
                <>
                  <span className="font-semibold text-teal-700 dark:text-teal-300">
                    {unit.level}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              ) : null}
              <span>{unit.estimatedMinutes} dk</span>
              <span aria-hidden="true">·</span>
              <span>{unit.examples.length} örnek</span>
            </div>
          </div>

          <span
            className={cn(
              "font-mono text-[12px] tabular-nums",
              done
                ? "font-semibold text-teal-700 dark:text-teal-300"
                : "text-muted-foreground"
            )}
          >
            {solved}/{unit.exercises.length} alıştırma
          </span>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[17.5px] leading-snug font-semibold tracking-[-0.02em] text-balance text-foreground sm:text-[18.5px]">
            {unit.title}
          </h3>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground sm:text-[14px]">
            {unit.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-3.5">
        <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
          {ratio > 0 ? (
            <div
              className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
              style={{ width: `${Math.max(10, Math.round(ratio * 100))}%` }}
            />
          ) : null}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-foreground/85 group-hover:text-teal-700 dark:group-hover:text-teal-300">
          <span>
            {done
              ? "Tekrar et"
              : solved > 0 || prog?.lessonRead
                ? "Devam et"
                : "Dersi aç"}
          </span>
          <ChevronRight
            className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-300"
            aria-hidden="true"
          />
        </span>
      </div>
    </m.button>
  );
}

export const GrammarRoadmapScreen = memo(function GrammarRoadmapScreen({
  snapshot,
  labSnapshot,
  settings,
  resolvedTheme,
  initialWorkspace = "roadmap",
  workspaceSyncKey = 0,
  onSelectUnit,
  onRecordAttempt,
  onMarkLabCompleted,
  onMarkLabTopicDrillCompleted,
  onRecordLabMistake,
  onRecordLabSrsReview,
  onRemoveLabMistake,
  onNavigateCards,
  onNavigateAudioQuiz,
  onNavigateList,
  onToggleTheme,
  onOpenSettings,
}: GrammarRoadmapScreenProps) {
  const [workspaceTab, setWorkspaceTab] =
    useState<GrammarWorkspaceTab>(initialWorkspace);
  const [activeLabMode, setActiveLabMode] =
    useState<GrammarLabSessionMode | null>(null);
  const [activeInteractiveLab, setActiveInteractiveLab] =
    useState<InteractiveLabId | null>(null);
  // Roadmap level drilldown: null = calm 6-card CEFR overview; A1..C2 = focused 5-unit level view
  const [focusedLevel, setFocusedLevel] = useState<GrammarLevelId | null>(null);
  // Studio level filter (separate from roadmap drilldown)
  const [studioLevel, setStudioLevel] = useState<GrammarLevelId | "ALL">("ALL");
  const [query, setQuery] = useState("");
  const [mistakeReviewOpen, setMistakeReviewOpen] = useState(false);
  const [interactiveProgress, setInteractiveProgress] =
    useState<InteractiveLabsProgressSnapshot>(() =>
      loadInteractiveLabsProgress()
    );

  useEffect(() => {
    return subscribeInteractiveLabsProgress(() => {
      setInteractiveProgress(loadInteractiveLabsProgress());
    });
  }, []);

  const [prevWorkspaceSync, setPrevWorkspaceSync] = useState({
    initialWorkspace,
    workspaceSyncKey,
  });
  if (
    prevWorkspaceSync.initialWorkspace !== initialWorkspace ||
    prevWorkspaceSync.workspaceSyncKey !== workspaceSyncKey
  ) {
    setPrevWorkspaceSync({ initialWorkspace, workspaceSyncKey });
    setWorkspaceTab(initialWorkspace);
    setActiveLabMode(null);
    setActiveInteractiveLab(null);
    setMistakeReviewOpen(false);
    setFocusedLevel(null);
  }

  const stats = useMemo(() => computeGrammarStats(snapshot), [snapshot]);
  const recommended = useMemo(
    () => getNextRecommendedUnit(snapshot),
    [snapshot]
  );
  const levelCards = useMemo(() => buildCefrLevelCards(snapshot), [snapshot]);
  const pillars = useMemo(
    () =>
      buildGrammarPillarSummaries({
        grammarSnapshot: snapshot,
        labSnapshot,
        interactiveLabsSnapshot: interactiveProgress,
      }),
    [interactiveProgress, labSnapshot, snapshot]
  );

  const mistakeQueue = useMemo(
    () => (mistakeReviewOpen ? buildMistakeReviewQueue(snapshot) : []),
    [mistakeReviewOpen, snapshot]
  );

  const deferredQuery = useDeferredValue(query);
  const hasSearchQuery = deferredQuery.trim().length > 0;
  const searchMatchedUnits = useMemo(
    () =>
      hasSearchQuery
        ? searchGrammarCurriculum(deferredQuery, focusedLevel ?? "ALL")
        : [],
    [deferredQuery, focusedLevel, hasSearchQuery]
  );

  const focusedLevelUnits = useMemo(
    () => (focusedLevel ? getGrammarUnitsByLevel(focusedLevel) : []),
    [focusedLevel]
  );

  const mistakePracticeItems = useMemo<PracticeQueueItem[]>(
    () =>
      mistakeReviewOpen
        ? mistakeQueue.map((item) => ({
            unitId: item.unitId,
            unitTitle: item.unitTitle,
            unitLevel: item.unitLevel,
            exercise: item.exercise,
          }))
        : [],
    [mistakeQueue, mistakeReviewOpen]
  );

  const recommendedSolved = getUnitSolvedCount(
    recommended.unit,
    snapshot.units[recommended.unit.id]
  );

  if (activeInteractiveLab) {
    return (
      <m.div
        key={`interactive-lab-${activeInteractiveLab}`}
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
        className="h-full w-full"
      >
        <Suspense fallback={<GrammarSubviewFallback />}>
          <GrammarInteractiveLabView
            labId={activeInteractiveLab}
            settings={settings}
            onBack={() => setActiveInteractiveLab(null)}
          />
        </Suspense>
      </m.div>
    );
  }

  if (activeLabMode) {
    return (
      <Suspense fallback={<GrammarSubviewFallback />}>
        <GrammarLabSession
          mode={activeLabMode}
          levelFilter={studioLevel}
          snapshot={labSnapshot}
          settings={settings}
          onBack={() => setActiveLabMode(null)}
          onOpenUnit={(unitId) => {
            setActiveLabMode(null);
            onSelectUnit(unitId, "lesson");
          }}
          onSwitchMode={(nextMode) => setActiveLabMode(nextMode)}
          onMarkCompleted={onMarkLabCompleted}
          onMarkTopicDrillCompleted={onMarkLabTopicDrillCompleted}
          onRecordMistake={onRecordLabMistake}
          onRecordSrsReview={onRecordLabSrsReview}
          onRemoveMistake={onRemoveLabMistake}
        />
      </Suspense>
    );
  }

  if (mistakeReviewOpen) {
    return (
      <div
        data-testid="grammar-mistake-review-screen"
        className="flex h-full w-full flex-col overflow-hidden"
      >
        <header className="pt-safe mx-auto flex min-h-[64px] w-full max-w-[1120px] shrink-0 items-center justify-between gap-3 border-b border-border/60 px-4 lg:min-h-[72px] lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMistakeReviewOpen(false)}
              aria-label="Gramer ekranına dön"
              className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <div>
              <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                <span className="font-semibold text-rose-700 dark:text-rose-400">
                  Dersler
                </span>
                <span aria-hidden="true">›</span>
                <span>Zayıf Yapılar Tekrarı</span>
              </div>
              <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-foreground sm:text-[18.5px]">
                Hatalı Soruları Pekiştir
              </h1>
            </div>
          </div>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {mistakePracticeItems.length} soru
          </span>
        </header>

        <div className="app-scroll min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-12 lg:px-8">
          <Suspense fallback={<GrammarSubviewFallback />}>
            <GrammarPracticePanel
              items={mistakePracticeItems}
              settings={settings}
              modeLabel="Zayıf Sorular Tekrarı"
              onRecordAttempt={onRecordAttempt}
              onBackToLesson={() => setMistakeReviewOpen(false)}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="grammar-roadmap-screen"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Clean single-row Top Bar matching DeckList */}
      <header className="pt-safe mx-auto flex min-h-14 w-full max-w-[600px] shrink-0 items-center justify-between gap-6 px-4 lg:min-h-16 lg:max-w-[1120px] lg:px-8">
        <h1 className="shrink-0 text-[19px] font-semibold tracking-[-0.025em] text-foreground whitespace-nowrap">
          <span className="lg:hidden">Gramer</span>
          <span className="hidden lg:inline">İngilizce</span>
        </h1>

        {/* Desktop 4-link primary navigation */}
        <nav
          aria-label="Ana bölümler"
          className="hidden items-center gap-1 lg:flex"
        >
          <button
            type="button"
            onClick={onNavigateCards}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Anasayfa</span>
          </button>

          <button
            type="button"
            aria-current="page"
            data-testid="desktop-nav-grammar-active"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-card px-3.5 text-[13.5px] font-medium whitespace-nowrap text-foreground shadow-xs ring-1 ring-border"
          >
            <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Gramer</span>
          </button>

          <button
            type="button"
            onClick={onNavigateAudioQuiz}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
          >
            <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Duy ve Seç</span>
          </button>

          <button
            type="button"
            onClick={onNavigateList}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13.5px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Sözlük</span>
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Açık temaya geç"
                : "Koyu temaya geç"
            }
            className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 transition-[transform,color,background-color] duration-150 ease-out hover:text-foreground active:scale-[0.92]"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 transition-[transform,color,background-color] duration-150 ease-out hover:text-foreground active:scale-[0.92] lg:inline-flex"
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:px-8 lg:pt-4 lg:pb-12">
        <div className="mx-auto w-full max-w-[600px] space-y-6 lg:max-w-[1120px] lg:space-y-8">
          {/* 3-PILLAR ARCHITECTURAL SELECTOR — Instant clarity of what belongs where */}
          <div
            role="tablist"
            aria-label="Gramer ana bölümleri"
            className="grid grid-cols-3 gap-2 sm:gap-3.5"
          >
            {pillars.map((pillar) => {
              const active = workspaceTab === pillar.id;
              const Icon = getPillarIcon(pillar.id);
              return (
                <button
                  key={pillar.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`grammar-tab-${pillar.id}`}
                  onClick={() => {
                    triggerHaptic("tap", settings.haptics);
                    setWorkspaceTab(pillar.id);
                    if (pillar.id === "roadmap") {
                      setFocusedLevel(null);
                    }
                  }}
                  className={cn(
                    "group relative flex flex-col justify-between gap-2.5 rounded-2xl border p-3 text-left transition-[transform,background-color,border-color] duration-150 ease-out active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation sm:rounded-3xl sm:p-5",
                    active
                      ? "border-teal-600/50 bg-card shadow-sm ring-1 ring-teal-600/12 dark:border-teal-400/45 dark:ring-teal-400/15"
                      : "border-border/80 bg-card/55 hover:border-foreground/20 hover:bg-card/90"
                  )}
                >
                  {/* Inset top accent bar (only mounted when active — zero corner clipping artifact) */}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-0 h-[3px] rounded-b-full bg-teal-600 sm:inset-x-6 dark:bg-teal-400"
                    />
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors sm:h-9 sm:w-9",
                          active
                            ? "bg-teal-600/14 text-teal-700 dark:bg-teal-400/16 dark:text-teal-300"
                            : "bg-secondary text-muted-foreground group-hover:text-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                      </span>
                      <span
                        className={cn(
                          "hidden font-mono text-[11.5px] font-semibold tabular-nums sm:inline",
                          active
                            ? "text-teal-700 dark:text-teal-300"
                            : "text-muted-foreground"
                        )}
                      >
                        {pillar.index}
                      </span>
                    </div>

                    <span
                      className={cn(
                        "hidden truncate font-mono text-[11.5px] tabular-nums md:inline",
                        pillar.hasAttention
                          ? "font-semibold text-teal-700 dark:text-teal-300"
                          : active
                            ? "text-foreground/80"
                            : "text-muted-foreground"
                      )}
                    >
                      {pillar.statusText}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="truncate text-[13.5px] font-semibold tracking-[-0.018em] text-foreground sm:text-[17px]">
                      <span className="sm:hidden">{pillar.mobileTitle}</span>
                      <span className="hidden sm:inline">{pillar.title}</span>
                    </div>
                    <p className="hidden line-clamp-1 text-[13px] text-muted-foreground sm:block">
                      {pillar.tagline}
                    </p>
                    <div
                      className={cn(
                        "truncate font-mono text-[11px] tabular-nums sm:hidden",
                        pillar.hasAttention
                          ? "font-semibold text-teal-700 dark:text-teal-300"
                          : "text-muted-foreground"
                      )}
                    >
                      {pillar.mobileStatusText}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* ACTIVE PILLAR WORKSPACE */}
          {workspaceTab === "labs" ? (
            <Suspense fallback={<GrammarSubviewFallback />}>
              <GrammarInteractiveHub
                hapticsEnabled={settings.haptics}
                onOpenLab={(id) => setActiveInteractiveLab(id)}
              />
            </Suspense>
          ) : workspaceTab === "studio" ? (
            <Suspense fallback={<GrammarSubviewFallback />}>
              <GrammarLabHub
                snapshot={labSnapshot}
                selectedLevel={studioLevel}
                hapticsEnabled={settings.haptics}
                onChangeLevel={setStudioLevel}
                onStartSession={(mode) => setActiveLabMode(mode)}
              />
            </Suspense>
          ) : focusedLevel && !hasSearchQuery ? (
            /* ================= FOCUSED LEVEL VIEW (ONLY 5 UNITS, ZERO OVERWHELM) ================= */
            <m.div
              key={`level-detail-${focusedLevel}`}
              data-testid={`grammar-level-detail-${focusedLevel}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="space-y-6"
            >
              {/* Breadcrumb + Instant Level Switcher */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  data-testid="grammar-level-back"
                  onClick={() => {
                    triggerHaptic("tap", settings.haptics);
                    setFocusedLevel(null);
                  }}
                  className="inline-flex min-h-[42px] w-fit items-center gap-2 rounded-xl px-2 text-[14px] font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Tüm Seviyeler (A1–C2)</span>
                </button>

                <div
                  role="group"
                  aria-label="Seviye değiştir"
                  className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
                >
                  {GRAMMAR_LEVEL_IDS.map((lvl) => {
                    const active = focusedLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        data-testid={`grammar-level-filter-${lvl}`}
                        aria-pressed={active}
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setFocusedLevel(lvl);
                        }}
                        className={cn(
                          "min-h-[38px] shrink-0 rounded-xl border px-3.5 font-mono text-[12.5px] font-semibold whitespace-nowrap transition-colors",
                          active
                            ? "border-teal-600/50 bg-primary text-primary-foreground dark:border-teal-400/50"
                            : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                        )}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Big Level Stage Header */}
              <div className="glass-card rounded-3xl p-6 sm:p-7">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 font-mono text-[12px] text-muted-foreground tabular-nums">
                      <span className="font-semibold text-teal-700 dark:text-teal-300">
                        Dersler › {focusedLevel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {stats.byLevel[focusedLevel].completedUnits}/
                        {stats.byLevel[focusedLevel].totalUnits} ünite tamamlandı
                      </span>
                    </div>
                    <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[28px]">
                      {focusedLevel} · {GRAMMAR_LEVELS[focusedLevel].title}
                    </h2>
                    <p className="max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground">
                      {GRAMMAR_LEVELS[focusedLevel].goal}
                    </p>
                  </div>

                  <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground tabular-nums">
                    {focusedLevelUnits.length} adım adım ders
                  </span>
                </div>
              </div>

              {/* 5 Large Spacious Unit Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {focusedLevelUnits.map((unit) => (
                  <UnitArchitecturalCard
                    key={unit.id}
                    unit={unit}
                    snapshot={snapshot}
                    isRecommended={recommended.unit.id === unit.id}
                    hapticsEnabled={settings.haptics}
                    onOpen={(id) => onSelectUnit(id, "lesson")}
                  />
                ))}
              </div>
            </m.div>
          ) : (
            /* ================= CALM LEVEL-FIRST OVERVIEW (1 HERO + 6 BIG LEVEL CARDS) ================= */
            <div className="space-y-7">
              {/* Dominant Focal Hero Card: Start / Resume Next Lesson */}
              <div className="glass-card rounded-3xl p-6 sm:p-7">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] font-medium text-muted-foreground">
                      <span className="font-semibold text-teal-700 dark:text-teal-300">
                        {recommended.isResume
                          ? "Kaldığın yerden devam et"
                          : "Sıfırdan ilk dersin"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-foreground/85 tabular-nums">
                        {recommended.unit.level} · Ünite{" "}
                        {String(recommended.unit.order).padStart(2, "0")}
                      </span>
                      <span aria-hidden="true" className="hidden sm:inline">·</span>
                      <span className="hidden font-mono tabular-nums sm:inline">
                        Genel ilerleme %{stats.overallPct} (
                        {stats.completedUnits}/{stats.totalUnits})
                      </span>
                    </div>

                    <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[26px]">
                      {recommended.unit.title}
                    </h2>

                    <p className="max-w-2xl text-[14.5px] leading-relaxed text-muted-foreground">
                      {recommended.unit.subtitle}
                    </p>

                    <div className="pt-0.5 font-mono text-[12px] text-muted-foreground tabular-nums">
                      {recommended.unit.estimatedMinutes} dk ·{" "}
                      {recommended.unit.examples.length} sesli örnek ·{" "}
                      {recommendedSolved}/{recommended.unit.exercises.length}{" "}
                      alıştırma
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                    {stats.mistakeCount > 0 ? (
                      <button
                        type="button"
                        data-testid="grammar-open-mistakes-btn"
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setMistakeReviewOpen(true);
                        }}
                        className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/[0.08] px-4 text-[13.5px] font-semibold whitespace-nowrap text-rose-700 transition-colors hover:bg-rose-500/[0.14] dark:border-rose-400/30 dark:text-rose-300"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        <span>Zayıf Sorular ({stats.mistakeCount})</span>
                      </button>
                    ) : null}

                    <m.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={SPRING_BUTTON}
                      data-testid="grammar-recommended-card"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        onSelectUnit(recommended.unit.id, "lesson");
                      }}
                      className="inline-flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-primary px-6 text-[14.5px] font-semibold whitespace-nowrap text-primary-foreground shadow-xs transition-opacity hover:opacity-92 touch-manipulation"
                    >
                      <Play
                        className="h-4 w-4 fill-current"
                        aria-hidden="true"
                      />
                      <span>
                        {recommended.isResume ? "Derse Devam Et" : "Derse Başla"}
                      </span>
                    </m.button>
                  </div>
                </div>

                {/* Hairline overall progress bar */}
                <div className="mt-5 h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                    style={{
                      width: `${Math.max(
                        stats.overallPct > 0 ? 3 : 0,
                        stats.overallPct
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Section Header + Clean Search */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-[20px] font-semibold tracking-[-0.025em] text-foreground sm:text-[22px]">
                    {hasSearchQuery
                      ? `Arama Sonuçları (${searchMatchedUnits.length})`
                      : "Seviyene Göre Seç (A1–C2)"}
                  </h2>
                  <p className="text-[14px] text-muted-foreground">
                    {hasSearchQuery
                      ? `“${deferredQuery.trim()}” ile eşleşen gramer üniteleri`
                      : "Her seviyede 5 kısa, adım adım ünite bulunur. Bir seviye seçip başlayabilirsin."}
                  </p>
                </div>

                <div className="relative w-full sm:w-[300px]">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    role="searchbox"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    data-testid="grammar-search-input"
                    aria-label="Gramer konusu veya kural ara"
                    placeholder="Konu veya kural ara (ör. passive, if)…"
                    className="glass-control min-h-[46px] w-full rounded-2xl pr-10 pl-10 text-[14px] text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Aramayı temizle"
                      className="absolute top-1/2 right-1.5 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Search Results OR 6 Big Calm CEFR Level Cards */}
              {hasSearchQuery ? (
                searchMatchedUnits.length === 0 ? (
                  <div className="glass-card rounded-3xl p-8 text-center">
                    <p className="text-[15px] font-medium text-foreground">
                      “{deferredQuery.trim()}” ile eşleşen bir gramer ünitesi
                      bulunamadı.
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="glass-control mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-[13.5px] font-medium text-foreground"
                    >
                      Aramayı temizle
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {searchMatchedUnits.map((unit) => (
                      <UnitArchitecturalCard
                        key={unit.id}
                        unit={unit}
                        snapshot={snapshot}
                        isRecommended={recommended.unit.id === unit.id}
                        showLevelTag
                        hapticsEnabled={settings.haptics}
                        onOpen={(id) => onSelectUnit(id, "lesson")}
                      />
                    ))}
                  </div>
                )
              ) : (
                <div
                  data-testid="grammar-level-grid"
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {levelCards.map((card, idx) => {
                    const allDone =
                      card.totalUnits > 0 &&
                      card.completedUnits >= card.totalUnits;
                    return (
                      <m.button
                        key={card.level}
                        type="button"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.22,
                          delay: idx * 0.03,
                          ease: EASE_OUT_EXPO,
                        }}
                        whileHover={{
                          y: -2,
                          transition: { duration: 0.16, ease: EASE_OUT_EXPO },
                        }}
                        whileTap={{ scale: 0.985, transition: SPRING_BUTTON }}
                        data-testid={`grammar-level-card-${card.level}`}
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setFocusedLevel(card.level);
                        }}
                        className={cn(
                          "glass-card group flex flex-col justify-between gap-5 rounded-3xl p-6 text-left transition-colors duration-200 hover:border-teal-600/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring touch-manipulation dark:hover:border-teal-400/35",
                          card.isRecommended &&
                            !allDone &&
                            "border-teal-600/35 dark:border-teal-400/30"
                        )}
                      >
                        <div className="space-y-4">
                          {/* Top Row: Large Architectural CEFR Code + Progress Count */}
                          <div className="flex items-baseline justify-between gap-3">
                            <div className="flex items-baseline gap-2.5">
                              <span
                                className={cn(
                                  "font-mono text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums",
                                  allDone || card.isRecommended
                                    ? "text-teal-700 dark:text-teal-300"
                                    : "text-foreground"
                                )}
                              >
                                {card.level}
                              </span>
                              {card.isRecommended && !allDone ? (
                                <span className="text-[12px] font-semibold text-teal-700 dark:text-teal-300">
                                  Sıradaki
                                </span>
                              ) : allDone ? (
                                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-teal-700 dark:text-teal-300">
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  Tamamlandı
                                </span>
                              ) : null}
                            </div>

                            <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                              {card.completedUnits}/{card.totalUnits} ünite
                            </span>
                          </div>

                          {/* Level Title + Goal */}
                          <div className="space-y-1.5">
                            <h3 className="text-[18.5px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
                              {card.title}
                            </h3>
                            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                              {card.goal}
                            </p>
                          </div>

                          {/* Quiet Preview of Topics Inside This Level */}
                          <p className="line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground/85">
                            {card.previewTitles.join(" · ")}
                          </p>
                        </div>

                        {/* Clean Footer Strip */}
                        <div className="space-y-3 border-t border-border/60 pt-4">
                          <div className="h-[3px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                            {card.pct > 0 ? (
                              <div
                                className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                                style={{ width: `${Math.max(8, card.pct)}%` }}
                              />
                            ) : null}
                          </div>

                          <div className="flex items-center justify-between gap-2 text-[13.5px] font-semibold text-foreground/85 group-hover:text-teal-700 dark:group-hover:text-teal-300">
                            <span>{card.totalUnits} dersi gör</span>
                            <ArrowRight
                              className="h-4 w-4 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-300"
                              aria-hidden="true"
                            />
                          </div>
                        </div>
                      </m.button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
