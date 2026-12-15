"use client";

import { lazy, memo, Suspense, useDeferredValue, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  GraduationCap,
  Headphones,
  Layers,
  Moon,
  Play,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react";
import {
  buildMistakeReviewQueue,
  computeGrammarStats,
  getNextRecommendedUnit,
  getUnitSolvedCount,
  GRAMMAR_LEVELS,
  isUnitCompleted,
  searchGrammarCurriculum,
} from "@/lib/ingilizce/grammar-curriculum";
import {
  GRAMMAR_LEVEL_IDS,
  type GrammarLevelId,
  type GrammarStoreSnapshot,
  type GrammarUnit,
} from "@/lib/ingilizce/grammar-types";
import {
  computeLabOverallStats,
  type RecordLabMistakePayload,
} from "@/lib/ingilizce/grammar-lab-srs";
import type {
  GrammarLabMethodId,
  GrammarLabSnapshot,
} from "@/lib/ingilizce/grammar-lab-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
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
      className="flex min-h-[240px] w-full items-center justify-center"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground/65" />
    </div>
  );
}

export type GrammarWorkspaceTab = "roadmap" | "studio" | "labs";

export interface GrammarRoadmapScreenProps {
  snapshot: GrammarStoreSnapshot;
  labSnapshot: GrammarLabSnapshot;
  settings: EnglishSettings;
  resolvedTheme: ResolvedTheme;
  initialWorkspace?: GrammarWorkspaceTab;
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

export const GrammarRoadmapScreen = memo(function GrammarRoadmapScreen({
  snapshot,
  labSnapshot,
  settings,
  resolvedTheme,
  initialWorkspace = "roadmap",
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
  const [selectedLevel, setSelectedLevel] = useState<GrammarLevelId | "ALL">(
    "ALL"
  );
  const [query, setQuery] = useState("");
  const [mistakeReviewOpen, setMistakeReviewOpen] = useState(false);

  const stats = useMemo(() => computeGrammarStats(snapshot), [snapshot]);
  const labStats = useMemo(
    () => computeLabOverallStats(labSnapshot),
    [labSnapshot]
  );
  const recommended = useMemo(
    () => getNextRecommendedUnit(snapshot),
    [snapshot]
  );
  const mistakeQueue = useMemo(
    () => buildMistakeReviewQueue(snapshot),
    [snapshot]
  );

  const deferredQuery = useDeferredValue(query);
  const filteredUnits = useMemo(
    () => searchGrammarCurriculum(deferredQuery, selectedLevel),
    [deferredQuery, selectedLevel]
  );

  const groupedUnits = useMemo(() => {
    const groups: { level: GrammarLevelId; units: GrammarUnit[] }[] = [];
    for (const level of GRAMMAR_LEVEL_IDS) {
      const units = filteredUnits.filter((u) => u.level === level);
      if (units.length > 0) {
        groups.push({ level, units });
      }
    }
    return groups;
  }, [filteredUnits]);

  const mistakePracticeItems = useMemo<PracticeQueueItem[]>(
    () =>
      mistakeQueue.map((item) => ({
        unitId: item.unitId,
        unitTitle: item.unitTitle,
        unitLevel: item.unitLevel,
        exercise: item.exercise,
      })),
    [mistakeQueue]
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
          key={`${activeLabMode}:${selectedLevel}`}
          mode={activeLabMode}
          levelFilter={selectedLevel}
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
        <header className="pt-safe mx-auto flex min-h-14 w-full max-w-[1040px] shrink-0 items-center justify-between gap-3 border-b border-border/70 px-4 lg:min-h-16 lg:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMistakeReviewOpen(false)}
              aria-label="Gramer yoluna dön"
              className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <div>
              <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                Zayıf yapılar tekrarı
              </div>
              <h1 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground">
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
      <header className="pt-safe mx-auto flex min-h-14 w-full max-w-[560px] shrink-0 items-center justify-between gap-6 px-4 lg:min-h-16 lg:max-w-[1040px] lg:px-8">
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
            <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kartlar</span>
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
          <m.button
            type="button"
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BUTTON}
            onClick={onToggleTheme}
            aria-label={
              resolvedTheme === "dark"
                ? "Açık temaya geç"
                : "Koyu temaya geç"
            }
            className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 hover:text-foreground"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {resolvedTheme === "dark" ? (
                <m.span
                  key="sun"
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
                  key="moon"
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
            onClick={onOpenSettings}
            aria-label="Ayarlar"
            className="glass-control hidden h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-foreground/80 hover:text-foreground lg:inline-flex"
          >
            <SlidersHorizontal className="h-[17px] w-[17px]" aria-hidden="true" />
          </m.button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-1 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:px-8 lg:pt-3 lg:pb-10">
        <div className="mx-auto w-full max-w-[560px] space-y-5 lg:max-w-[1040px]">
          {/* Workspace Switcher: Yol Haritası | Ustalık Atölyesi | Laboratuvar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="tablist"
              aria-label="Gramer çalışma modu"
              className="isolate inline-grid w-full grid-cols-3 rounded-2xl border border-border/80 bg-background/60 p-1 sm:w-auto sm:min-w-[440px]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === "roadmap"}
                data-testid="grammar-tab-roadmap"
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  setWorkspaceTab("roadmap");
                }}
                className={cn(
                  "relative min-h-[40px] rounded-xl px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 sm:text-[13.5px]",
                  workspaceTab === "roadmap"
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {workspaceTab === "roadmap" ? (
                  <m.span
                    layoutId="grammar-workspace-tab-pill"
                    transition={SPRING_TAB}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70"
                  />
                ) : null}
                <span className="relative z-10">Yol Haritası</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === "studio"}
                data-testid="grammar-tab-studio"
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  setWorkspaceTab("studio");
                }}
                className={cn(
                  "relative inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 sm:text-[13.5px]",
                  workspaceTab === "studio"
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {workspaceTab === "studio" ? (
                  <m.span
                    layoutId="grammar-workspace-tab-pill"
                    transition={SPRING_TAB}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70"
                  />
                ) : null}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <span className="sm:hidden">Atölye</span>
                  <span className="hidden sm:inline">Ustalık Atölyesi</span>
                  {labStats.dueSrsCount > 0 ? (
                    <span className="font-mono text-[11px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                      {labStats.dueSrsCount}
                    </span>
                  ) : null}
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceTab === "labs"}
                data-testid="grammar-tab-labs"
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  setWorkspaceTab("labs");
                }}
                className={cn(
                  "relative min-h-[40px] rounded-xl px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors sm:px-4 sm:text-[13.5px]",
                  workspaceTab === "labs"
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {workspaceTab === "labs" ? (
                  <m.span
                    layoutId="grammar-workspace-tab-pill"
                    transition={SPRING_TAB}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 rounded-xl bg-card shadow-xs ring-1 ring-border/70"
                  />
                ) : null}
                <span className="relative z-10">Laboratuvar</span>
              </button>
            </div>

            <p className="hidden text-[12.5px] text-muted-foreground lg:block">
              {workspaceTab === "roadmap"
                ? "A1’den C2’ye 30 adım adım gramer ünitesi"
                : workspaceTab === "studio"
                  ? "6 aktif yöntem + 24 odak konu atölyesi · yüzlerce sesli örnek"
                  : "5 etkileşimli laboratuvar: refleks, zaman, mutasyon, röntgen ve Turklish"}
            </p>
          </div>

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
                selectedLevel={selectedLevel}
                hapticsEnabled={settings.haptics}
                onChangeLevel={setSelectedLevel}
                onStartSession={(mode) => setActiveLabMode(mode)}
              />
            </Suspense>
          ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_1fr] lg:items-start lg:gap-8">
            {/* Left Sticky Rail: Next Step CTA + Overall Progress + CEFR Level Filter */}
            <div className="space-y-3 lg:sticky lg:top-2">
              {/* Primary Focus Action Card */}
              <m.button
                type="button"
                whileTap={{ scale: 0.988 }}
                transition={SPRING_BUTTON}
                data-testid="grammar-recommended-card"
                onClick={() => {
                  triggerHaptic("tap", settings.haptics);
                  onSelectUnit(recommended.unit.id, "lesson");
                }}
                className="glass-card group flex w-full flex-col gap-3 rounded-2xl p-4 text-left transition-colors hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                      <span>
                        {recommended.isResume
                          ? "Kaldığın yerden devam et"
                          : "Sıfırdan ilk adım"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-foreground">
                        {recommended.unit.level}
                      </span>
                    </div>
                    <div className="mt-1 text-[17px] leading-snug font-semibold tracking-[-0.015em] text-foreground">
                      {String(recommended.unit.order).padStart(2, "0")}.{" "}
                      {recommended.unit.title}
                    </div>
                    <div className="mt-1 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                      {recommended.unit.estimatedMinutes} dk ·{" "}
                      {recommended.unit.examples.length} örnek ·{" "}
                      {recommendedSolved}/{recommended.unit.exercises.length}{" "}
                      alıştırma
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-foreground/[0.08]">
                    <div
                      className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                      style={{
                        width: `${Math.max(
                          recommendedSolved > 0 ? 8 : 0,
                          Math.round(
                            (recommendedSolved /
                              Math.max(1, recommended.unit.exercises.length)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-semibold whitespace-nowrap text-primary-foreground transition-transform duration-150 group-hover:translate-x-0.5">
                    <Play
                      className="h-3.5 w-3.5 fill-current"
                      aria-hidden="true"
                    />
                    <span>{recommended.isResume ? "Devam et" : "Başla"}</span>
                  </span>
                </div>
              </m.button>

              {/* Compact Stats & Mistake Review Strip */}
              <div className="glass-card space-y-3 rounded-2xl p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-[12.5px] font-medium text-muted-foreground">
                    Genel gramer ilerlemesi
                  </span>
                  <span className="font-mono text-[12.5px] font-semibold tabular-nums text-foreground">
                    %{stats.overallPct}
                  </span>
                </div>

                <div className="h-[4px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                    style={{ width: `${stats.overallPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 divide-x divide-border pt-1 text-center">
                  <div>
                    <div className="font-mono text-[16px] font-semibold tabular-nums text-foreground">
                      {stats.completedUnits}/{stats.totalUnits}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Ünite
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[16px] font-semibold tabular-nums text-foreground">
                      {stats.solvedExercises}/{stats.totalExercises}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Alıştırma
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[16px] font-semibold tabular-nums text-foreground">
                      {stats.accuracyPct !== null
                        ? `%${stats.accuracyPct}`
                        : "—"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Doğruluk
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-2.5 text-center font-mono text-[11px] text-muted-foreground tabular-nums">
                  {stats.totalExamples} örnek · {stats.totalMinimalPairs} karşıt
                  çift · {stats.totalTraps} tuzak
                </div>

                {stats.mistakeCount > 0 ? (
                  <button
                    type="button"
                    data-testid="grammar-open-mistakes-btn"
                    onClick={() => setMistakeReviewOpen(true)}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/[0.07] px-3.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-500/[0.12] dark:border-rose-400/30 dark:text-rose-300"
                  >
                    <span className="inline-flex items-center gap-2">
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Zayıf soruları tekrar et</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {stats.mistakeCount}
                    </span>
                  </button>
                ) : null}
              </div>

              {/* Desktop Vertical Level Filter */}
              <div
                aria-label="Seviye filtresi"
                className="glass-card hidden overflow-hidden rounded-2xl lg:block"
              >
                <div className="divide-y divide-border">
                  <button
                    type="button"
                    data-testid="grammar-level-filter-ALL"
                    aria-pressed={selectedLevel === "ALL"}
                    onClick={() => setSelectedLevel("ALL")}
                    className={cn(
                      "flex min-h-[46px] w-full items-center justify-between px-4 text-left text-[13.5px] transition-colors",
                      selectedLevel === "ALL"
                        ? "bg-foreground/[0.05] font-semibold text-foreground"
                        : "text-muted-foreground hover:bg-foreground/[0.025] hover:text-foreground"
                    )}
                  >
                    <span>Tüm seviyeler (A1–C2)</span>
                    <span className="font-mono text-xs tabular-nums">
                      {stats.completedUnits}/{stats.totalUnits}
                    </span>
                  </button>

                  {GRAMMAR_LEVEL_IDS.map((lvl) => {
                    const meta = GRAMMAR_LEVELS[lvl];
                    const lStats = stats.byLevel[lvl];
                    const active = selectedLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        data-testid={`grammar-level-filter-${lvl}`}
                        aria-pressed={active}
                        onClick={() => setSelectedLevel(lvl)}
                        className={cn(
                          "flex min-h-[48px] w-full items-center justify-between gap-3 px-4 text-left transition-colors",
                          active
                            ? "bg-foreground/[0.05] text-foreground"
                            : "text-muted-foreground hover:bg-foreground/[0.025] hover:text-foreground"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold",
                              active
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-foreground/80"
                            )}
                          >
                            {lvl}
                          </span>
                          <span
                            className={cn(
                              "truncate text-[13px]",
                              active && "font-semibold"
                            )}
                          >
                            {meta.title}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[11.5px] tabular-nums">
                          {lStats.completedUnits}/{lStats.totalUnits}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Main Column: Search + Mobile Level Bar + Grouped Roadmap */}
            <div className="min-w-0 space-y-5">
              {/* Search & Mobile Level Controls */}
              <div className="space-y-2.5">
                <div className="relative">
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
                    placeholder="Konu, kural veya kalıp ara (ör. koşul, passive, since, devrik)…"
                    className="glass-control min-h-[46px] w-full rounded-xl pr-10 pl-10 text-[14px] text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                  {query ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Aramayı temizle"
                      className="absolute top-1/2 right-1.5 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                {/* Mobile horizontal CEFR filter buttons */}
                <div
                  role="group"
                  aria-label="Seviye seçimi"
                  className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden"
                >
                  {(["ALL", ...GRAMMAR_LEVEL_IDS] as const).map((lvl) => {
                    const active = selectedLevel === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        data-testid={`grammar-mobile-level-${lvl}`}
                        aria-pressed={active}
                        onClick={() => setSelectedLevel(lvl)}
                        className={cn(
                          "min-h-[38px] shrink-0 rounded-xl border px-3 font-mono text-xs font-medium whitespace-nowrap transition-colors",
                          active
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {lvl === "ALL" ? "Tümü" : lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grouped Roadmap Stages */}
              {groupedUnits.length === 0 ? (
                <div className="glass-card rounded-2xl p-8 text-center">
                  <p className="text-sm font-medium text-foreground">
                    “{query}” ile eşleşen bir gramer ünitesi bulunamadı.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSelectedLevel("ALL");
                    }}
                    className="glass-control mt-3 inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 text-xs font-medium text-foreground"
                  >
                    Filtreleri temizle
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {groupedUnits.map(({ level, units }) => {
                    const meta = GRAMMAR_LEVELS[level];
                    const lStats = stats.byLevel[level];

                    return (
                      <section
                        key={level}
                        aria-label={`${level} ${meta.title}`}
                        className="cv-auto space-y-2.5"
                      >
                        <div className="space-y-0.5 px-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-foreground">
                              {level} · {meta.title}
                            </h2>
                            <span className="shrink-0 font-mono text-[11.5px] text-muted-foreground tabular-nums">
                              {lStats.completedUnits}/{lStats.totalUnits} ünite
                            </span>
                          </div>
                          <p className="text-[12.5px] leading-snug text-muted-foreground">
                            {meta.goal}
                          </p>
                        </div>

                        <div className="glass-card overflow-hidden rounded-2xl">
                          <ul className="divide-y divide-border">
                            {units.map((unit) => {
                              const prog = snapshot.units[unit.id];
                              const solved = getUnitSolvedCount(unit, prog);
                              const done = isUnitCompleted(unit, prog);
                              const isNextTarget =
                                recommended.unit.id === unit.id && !done;
                              const ratio =
                                unit.exercises.length > 0
                                  ? solved / unit.exercises.length
                                  : 0;

                              return (
                                <li key={unit.id}>
                                  <button
                                    type="button"
                                    data-testid={`grammar-unit-row-${unit.id}`}
                                    onClick={() => {
                                      triggerHaptic("tap", settings.haptics);
                                      onSelectUnit(unit.id, "lesson");
                                    }}
                                    className="group flex min-h-[68px] w-full items-center gap-3.5 px-4 py-3.5 text-left transition-[transform,background-color] duration-150 hover:bg-foreground/[0.03] active:scale-[0.992] active:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05] focus-visible:outline-none touch-manipulation"
                                  >
                                    {/* Numbered Index Monogram / Mastered Check */}
                                    <span
                                      aria-hidden="true"
                                      className={cn(
                                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-[12px] font-semibold tabular-nums transition-colors",
                                        done
                                          ? "bg-teal-600/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                                          : isNextTarget
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-secondary text-foreground/85 group-hover:bg-foreground/10"
                                      )}
                                    >
                                      {done ? (
                                        <Check className="h-4 w-4" />
                                      ) : (
                                        String(unit.order).padStart(2, "0")
                                      )}
                                    </span>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-3">
                                        <span className="truncate text-[15px] font-medium tracking-[-0.01em] text-foreground">
                                          {unit.title}
                                        </span>
                                        <span className="flex shrink-0 items-center gap-1.5 font-mono text-[12px] tabular-nums text-muted-foreground">
                                          <span
                                            className={
                                              done
                                                ? "font-semibold text-teal-700 dark:text-teal-400"
                                                : solved > 0
                                                  ? "text-foreground/85"
                                                  : undefined
                                            }
                                          >
                                            {solved}/{unit.exercises.length}
                                          </span>
                                          <ChevronRight
                                            className="h-4 w-4 text-muted-foreground/55 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                                            aria-hidden="true"
                                          />
                                        </span>
                                      </div>

                                      <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
                                        {unit.subtitle}
                                      </p>

                                      <div className="mt-1.5 flex items-center gap-2.5">
                                        <div className="h-[2.5px] max-w-[140px] flex-1 overflow-hidden rounded-full bg-foreground/[0.07]">
                                          {ratio > 0 ? (
                                            <div
                                              className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                                              style={{
                                                width: `${Math.round(
                                                  ratio * 100
                                                )}%`,
                                              }}
                                            />
                                          ) : null}
                                        </div>
                                        <span className="text-[11px] text-muted-foreground/80">
                                          {unit.estimatedMinutes} dk ·{" "}
                                          {unit.examples.length} örnek
                                          {prog?.lessonRead && !done
                                            ? " · Okundu"
                                            : ""}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
});

