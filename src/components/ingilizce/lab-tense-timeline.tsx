"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { Check, GitCompareArrows, X } from "lucide-react";
import {
  CHRONOLOGICAL_STOP_META,
  chronologicalIndexToTenseId,
  coordinateToChronologicalTenseId,
  makeTenseId,
  TENSE_ASPECTS,
  TENSE_COMPARE_PRESETS,
  TENSE_DEFINITIONS,
  TENSE_GUIDANCE,
  TENSE_SCENARIOS,
  tenseIdToChronologicalCoordinate,
  tenseIdToChronologicalIndex,
  TIME_ZONES,
  type BlueprintSlotRole,
  type TenseComplexity,
  type TenseId,
  type TensePolarity,
} from "@/lib/ingilizce/grammar-tense-timeline";
import { resolveTimelineSentenceView } from "@/lib/ingilizce/grammar-tense-timeline-advanced";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { GrammarInsightCallout } from "./grammar-insight-callout";
import { RepeatSentenceButton } from "./grammar-speak-context";
import {
  LabHeader,
  LabRevealBlock,
  LabSegmentedControl,
} from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";
import {
  ChronologicalScrubberBar,
  getZonePalette,
  TimelineDiagramSvg,
} from "./timeline-stage-visual";

export interface LabTenseTimelineProps {
  settings: EnglishSettings;
  onBack: () => void;
}

interface TextSpanRange {
  start: number;
  end: number;
  kind: "verb" | "anchor";
}

function DualHighlightedSentence({
  sentence,
  highlight,
  anchorClauseEn,
  verbTone = "teal",
}: {
  sentence: string;
  highlight: string;
  anchorClauseEn?: string;
  verbTone?: "sky" | "teal" | "amber";
}) {
  const ranges: TextSpanRange[] = [];
  const lowerSentence = sentence.toLowerCase();

  // 1. Find verb highlight parts (supports discontinuous "Did...write")
  const verbParts = highlight
    .split("...")
    .map((p) => p.trim())
    .filter(Boolean);

  let searchCursor = 0;
  for (const part of verbParts) {
    const idx = lowerSentence.indexOf(part.toLowerCase(), searchCursor);
    if (idx >= 0) {
      ranges.push({ start: idx, end: idx + part.length, kind: "verb" });
      searchCursor = idx + part.length;
    }
  }

  // 2. Find optional subordinate time-anchor clause (only if non-overlapping)
  if (anchorClauseEn && anchorClauseEn.trim().length > 0) {
    const cleanAnchor = anchorClauseEn.trim();
    const anchorIdx = lowerSentence.indexOf(cleanAnchor.toLowerCase());
    if (anchorIdx >= 0) {
      const anchorEnd = anchorIdx + cleanAnchor.length;
      const overlaps = ranges.some(
        (r) => !(anchorEnd <= r.start || anchorIdx >= r.end)
      );
      if (!overlaps) {
        ranges.push({ start: anchorIdx, end: anchorEnd, kind: "anchor" });
      }
    }
  }

  if (ranges.length === 0) {
    return <>{sentence}</>;
  }

  ranges.sort((a, b) => a.start - b.start);

  const verbClass =
    verbTone === "sky"
      ? "rounded-md bg-sky-500/14 px-1.5 py-0.5 font-semibold text-sky-900 dark:bg-sky-400/20 dark:text-sky-100"
      : verbTone === "amber"
        ? "rounded-md bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-900 dark:bg-amber-400/20 dark:text-amber-100"
        : "rounded-md bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-900 dark:bg-teal-400/20 dark:text-teal-100";

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  ranges.forEach((range, idx) => {
    if (range.start > cursor) {
      nodes.push(
        <span key={`plain-${idx}`}>{sentence.slice(cursor, range.start)}</span>
      );
    }
    const text = sentence.slice(range.start, range.end);
    if (range.kind === "verb") {
      nodes.push(
        <mark key={`verb-${idx}`} className={verbClass}>
          {text}
        </mark>
      );
    } else {
      nodes.push(
        <span
          key={`anchor-${idx}`}
          className="underline decoration-amber-500/75 decoration-2 underline-offset-4 dark:decoration-amber-400/75"
        >
          {text}
        </span>
      );
    }
    cursor = range.end;
  });

  if (cursor < sentence.length) {
    nodes.push(<span key="tail">{sentence.slice(cursor)}</span>);
  }

  return <>{nodes}</>;
}

const SLOT_ROLE_STYLE: Record<
  BlueprintSlotRole,
  { border: string; label: string }
> = {
  anchor: {
    border: "border-amber-600/35 bg-amber-500/6 dark:border-amber-400/35 dark:bg-amber-400/8",
    label: "text-amber-700 dark:text-amber-300",
  },
  subject: {
    border: "border-border/85 bg-background/75",
    label: "text-muted-foreground",
  },
  aux: {
    border: "border-sky-600/35 bg-sky-500/6 dark:border-sky-400/35 dark:bg-sky-400/8",
    label: "text-sky-700 dark:text-sky-300",
  },
  verb: {
    border: "border-teal-600/40 bg-teal-500/8 dark:border-teal-400/40 dark:bg-teal-400/10",
    label: "text-teal-700 dark:text-teal-300",
  },
  complement: {
    border: "border-border/75 bg-background/55",
    label: "text-muted-foreground",
  },
};

export const LabTenseTimeline = memo(function LabTenseTimeline({
  settings,
  onBack,
}: LabTenseTimelineProps) {
  const [activeTenseId, setActiveTenseId] = useState<TenseId>("present-perfect");
  const [scrubPercent, setScrubPercent] = useState<number>(() =>
    tenseIdToChronologicalCoordinate("present-perfect")
  );
  const [scenarioId, setScenarioId] = useState<string>(TENSE_SCENARIOS[0].id);
  const [complexity, setComplexity] = useState<TenseComplexity>("core");
  const [polarity, setPolarity] = useState<TensePolarity>("positive");
  const [comparePresetId, setComparePresetId] = useState<string | null>(null);
  const [isPlayingTour, setIsPlayingTour] = useState(false);

  const activeTense = TENSE_DEFINITIONS[activeTenseId];
  const activeStopIndex = tenseIdToChronologicalIndex(activeTenseId);
  const activeZonePalette = getZonePalette(activeTense.timeZone);
  const activeVerbTone =
    activeTense.timeZone === "past"
      ? "sky"
      : activeTense.timeZone === "future"
        ? "amber"
        : "teal";

  const activeScenario = useMemo(
    () =>
      TENSE_SCENARIOS.find((s) => s.id === scenarioId) ?? TENSE_SCENARIOS[0],
    [scenarioId]
  );

  const resolvedView = useMemo(
    () =>
      resolveTimelineSentenceView({
        scenarioId: activeScenario.id,
        tenseId: activeTenseId,
        complexity,
        polarity,
      }),
    [activeScenario.id, activeTenseId, complexity, polarity]
  );

  const activeGuidance = TENSE_GUIDANCE[activeTenseId];

  const activeCompare = useMemo(
    () =>
      comparePresetId
        ? (TENSE_COMPARE_PRESETS.find((c) => c.id === comparePresetId) ?? null)
        : null,
    [comparePresetId]
  );

  const compareViewA = useMemo(
    () =>
      activeCompare
        ? resolveTimelineSentenceView({
            scenarioId: activeScenario.id,
            tenseId: activeCompare.tenseA,
            complexity,
            polarity: "positive",
          })
        : null,
    [activeCompare, activeScenario.id, complexity]
  );

  const compareViewB = useMemo(
    () =>
      activeCompare
        ? resolveTimelineSentenceView({
            scenarioId: activeScenario.id,
            tenseId: activeCompare.tenseB,
            complexity,
            polarity: "positive",
          })
        : null,
    [activeCompare, activeScenario.id, complexity]
  );

  const compareTenseA = activeCompare
    ? TENSE_DEFINITIONS[activeCompare.tenseA]
    : null;
  const compareTenseB = activeCompare
    ? TENSE_DEFINITIONS[activeCompare.tenseB]
    : null;

  // Auto-tour progression across all 12 chronological stops
  useEffect(() => {
    if (!isPlayingTour || activeCompare) return;
    const timer = window.setInterval(() => {
      setActiveTenseId((prev) => {
        const nextIdx =
          (tenseIdToChronologicalIndex(prev) + 1) %
          CHRONOLOGICAL_STOP_META.length;
        const nextTenseId = chronologicalIndexToTenseId(nextIdx);
        setScrubPercent(tenseIdToChronologicalCoordinate(nextTenseId));
        return nextTenseId;
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [activeCompare, isPlayingTour]);

  const selectTenseId = useCallback(
    (nextId: TenseId) => {
      triggerHaptic("tap", settings.haptics);
      setIsPlayingTour(false);
      setComparePresetId(null);
      setActiveTenseId(nextId);
      setScrubPercent(tenseIdToChronologicalCoordinate(nextId));
    },
    [settings.haptics]
  );

  const handleSelectStop = useCallback(
    (index: number) => {
      selectTenseId(chronologicalIndexToTenseId(index));
    },
    [selectTenseId]
  );

  const handleStep = useCallback(
    (delta: -1 | 1) => {
      const nextIdx = Math.max(
        0,
        Math.min(CHRONOLOGICAL_STOP_META.length - 1, activeStopIndex + delta)
      );
      if (nextIdx !== activeStopIndex) {
        selectTenseId(chronologicalIndexToTenseId(nextIdx));
      }
    },
    [activeStopIndex, selectTenseId]
  );

  const handleScrub = useCallback(
    (rawPercent: number, commit = false) => {
      setIsPlayingTour(false);
      setComparePresetId(null);
      const nextTenseId = coordinateToChronologicalTenseId(rawPercent);
      if (nextTenseId !== activeTenseId) {
        triggerHaptic("tap", settings.haptics);
        setActiveTenseId(nextTenseId);
      }
      setScrubPercent(
        commit ? tenseIdToChronologicalCoordinate(nextTenseId) : rawPercent
      );
    },
    [activeTenseId, settings.haptics]
  );

  const hasVisibleAnchorInSentence = Boolean(
    resolvedView.anchorClauseEn &&
      resolvedView.en
        .toLowerCase()
        .includes(resolvedView.anchorClauseEn.toLowerCase())
  );

  return (
    <div
      data-testid="lab-tense-timeline"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="02"
        compactKicker="12 Zaman · Temel + İleri"
        fullKicker={`12 Zaman × ${TENSE_SCENARIOS.length} Senaryo · ${TENSE_SCENARIOS.length * 12 * 2} Örnek`}
        title="İnteraktif Zaman Çizelgesi"
        stackActionOnMobile
        onBack={onBack}
        rightSlot={
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_BUTTON}
            data-testid="timeline-compare-toggle"
            onClick={() => {
              triggerHaptic("tap", settings.haptics);
              setIsPlayingTour(false);
              setComparePresetId((prev) =>
                prev ? null : TENSE_COMPARE_PRESETS[0].id
              );
            }}
            className={cn(
              "inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors sm:w-auto",
              activeCompare
                ? "border-teal-600/45 bg-teal-600/12 text-teal-800 dark:border-teal-400/45 dark:bg-teal-400/14 dark:text-teal-200"
                : "border-border bg-card text-foreground hover:border-foreground/30"
            )}
          >
            {activeCompare ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Karşılaştırmayı Kapat</span>
              </>
            ) : (
              <>
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>2 Zaman Karşılaştır</span>
              </>
            )}
          </m.button>
        }
      />

      {/* Kaydırılabilir İçerik */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-12">
        <div className="mx-auto w-full max-w-[1060px] space-y-5">
          {/* Üst Araç Çubuğu: Senaryolar + Temel / İleri Seviye */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-start lg:justify-between">
            <div
              role="group"
              aria-label="Günlük senaryo seç"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none]"
            >
              {TENSE_SCENARIOS.map((sc) => {
                const active = sc.id === activeScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    data-testid={`timeline-scenario-${sc.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic("tap", settings.haptics);
                      setScenarioId(sc.id);
                    }}
                    className={cn(
                      "min-h-[38px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors",
                      active
                        ? "border-foreground bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {sc.labelTr}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
              <span className="font-mono text-[11px] text-muted-foreground sm:hidden">
                Cümle düzeyi
              </span>
              <LabSegmentedControl<TenseComplexity>
                value={complexity}
                layoutId="timeline-complexity-tab"
                ariaLabel="Cümle karmaşıklık düzeyi"
                size="sm"
                onChange={(next) => {
                  triggerHaptic("tap", settings.haptics);
                  setComplexity(next);
                }}
                options={[
                  {
                    value: "core",
                    label: "Temel (A1–B1)",
                    shortLabel: "Temel",
                    testId: "timeline-complexity-core",
                  },
                  {
                    value: "advanced",
                    label: "İleri · Karmaşık (B2–C2)",
                    shortLabel: "İleri (B2–C2)",
                    testId: "timeline-complexity-advanced",
                    tone: "teal",
                  },
                ]}
              />
            </div>
          </div>

          {/* 1. İNTERAKTİF 12-DURAKLI SVG ZAMAN ÇİZELGESİ SAHNESİ */}
          <div className="glass-card rounded-2xl p-4 sm:p-5">
            {activeCompare ? (
              <div className="mb-3">
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible">
                  {TENSE_COMPARE_PRESETS.map((preset) => {
                    const selected = preset.id === activeCompare.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`timeline-preset-${preset.id}`}
                        aria-pressed={selected}
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setComparePresetId(preset.id);
                        }}
                        className={cn(
                          "min-h-[34px] shrink-0 rounded-lg border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                          selected
                            ? "border-teal-600/45 bg-teal-600/12 text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                            : "border-border/75 bg-background/60 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {preset.titleTr}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <TimelineDiagramSvg
              activeTense={activeTense}
              scrubPercent={scrubPercent}
              anchorLabelOverride={resolvedView.anchorLabelTr}
              comparePair={
                activeCompare && compareTenseA && compareTenseB
                  ? {
                      tenseA: compareTenseA,
                      tenseB: compareTenseB,
                      anchorA: compareViewA?.anchorLabelTr,
                      anchorB: compareViewB?.anchorLabelTr,
                    }
                  : null
              }
              onScrubPercent={!activeCompare ? handleScrub : undefined}
            />

            {!activeCompare ? (
              <ChronologicalScrubberBar
                activeTenseId={activeTenseId}
                scrubPercent={scrubPercent}
                isPlayingTour={isPlayingTour}
                onScrub={handleScrub}
                onSelectStop={handleSelectStop}
                onStep={handleStep}
                onToggleTour={() => {
                  triggerHaptic("tap", settings.haptics);
                  setIsPlayingTour((prev) => !prev);
                }}
              />
            ) : null}
          </div>

          {/* 2. KARŞILAŞTIRMA MODU veya TEKLİ ZAMAN DETAYI */}
          <AnimatePresence mode="wait" initial={false}>
            {activeCompare &&
            compareTenseA &&
            compareTenseB &&
            compareViewA &&
            compareViewB ? (
              <LabRevealBlock
                key={`compare-${activeCompare.id}-${complexity}`}
                testId="timeline-compare-view"
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[
                    {
                      tense: compareTenseA,
                      view: compareViewA,
                      tone: "border-teal-600/35 dark:border-teal-400/35",
                      labelClass: "text-teal-700 dark:text-teal-300",
                      verbTone: "teal" as const,
                    },
                    {
                      tense: compareTenseB,
                      view: compareViewB,
                      tone: "border-amber-600/35 dark:border-amber-400/35",
                      labelClass: "text-amber-700 dark:text-amber-300",
                      verbTone: "amber" as const,
                    },
                  ].map(({ tense, view, tone, labelClass, verbTone }) => (
                    <div
                      key={tense.id}
                      className={cn(
                        "glass-card flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5",
                        tone
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div
                              className={cn(
                                "font-mono text-[11.5px] font-semibold",
                                labelClass
                              )}
                            >
                              {tense.nameEn} · {tense.cefr}
                            </div>
                            <div className="text-[13px] font-medium text-muted-foreground">
                              {tense.nameTr}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <SpeakButton
                              text={view.en}
                              accent={settings.accent}
                              rate={settings.rate}
                              size="sm"
                              ariaLabel={`${tense.nameEn} örneğini dinle`}
                            />
                            <RepeatSentenceButton
                              text={view.en}
                              tr={view.tr}
                              highlight={view.highlight}
                              contextLabel={tense.nameEn}
                            />
                          </div>
                        </div>
                        <p className="text-[17px] leading-snug font-semibold text-foreground">
                          <DualHighlightedSentence
                            sentence={view.en}
                            highlight={view.highlight}
                            anchorClauseEn={view.anchorClauseEn}
                            verbTone={verbTone}
                          />
                        </p>
                        <p className="text-[13.5px] text-muted-foreground">
                          {view.tr}
                        </p>
                      </div>
                      <div className="space-y-1.5 border-t border-border/70 pt-2.5">
                        <p className="font-mono text-[11.5px] text-foreground/85">
                          {view.formula}
                        </p>
                        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                          {view.timeContextTr}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <GrammarInsightCallout
                  variant="nuance"
                  label="Neden Farklılar?"
                  text={activeCompare.differenceTr}
                />
              </LabRevealBlock>
            ) : (
              <LabRevealBlock
                key="single-tense-view"
                className="grid grid-cols-1 gap-5 lg:grid-cols-[1.12fr_0.88fr] lg:items-start"
              >
                {/* Sol Kolon: Canlı Cümle + Nasıl Kurulur? + Nasıl Olmalı? */}
                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div
                          data-testid="timeline-active-tense"
                          className={cn(
                            "font-mono text-[11.5px] font-semibold tabular-nums",
                            activeZonePalette.badgeTextClass
                          )}
                        >
                          {String(activeStopIndex + 1).padStart(2, "0")}/12 ·{" "}
                          {activeTense.nameEn} · {activeTense.cefr}
                        </div>
                        <h2 className="text-[17px] font-semibold text-foreground">
                          {activeTense.nameTr}
                        </h2>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <SpeakButton
                          text={resolvedView.en}
                          accent={settings.accent}
                          rate={settings.rate}
                          size="md"
                          testId="timeline-speak-btn"
                          ariaLabel="Zaman örneğini dinle"
                        />
                        <RepeatSentenceButton
                          text={resolvedView.en}
                          tr={resolvedView.tr}
                          highlight={resolvedView.highlight}
                          contextLabel={activeTense.nameEn}
                          testId="timeline-repeat-btn"
                        />
                      </div>
                    </div>

                    {/* Canlı Cümle (Kaydırma + Seviye + Olumlu/Olumsuz/Soru ile anlık dönüşür) */}
                    <m.div
                      key={`${activeScenario.id}-${activeTenseId}-${complexity}-${polarity}`}
                      initial={{ opacity: 0.45, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                    >
                      <p
                        data-testid="timeline-sentence-en"
                        className="mt-3 text-[19.5px] leading-snug font-semibold tracking-[-0.015em] text-foreground sm:text-[20.5px]"
                      >
                        <DualHighlightedSentence
                          sentence={resolvedView.en}
                          highlight={resolvedView.highlight}
                          anchorClauseEn={resolvedView.anchorClauseEn}
                          verbTone={activeVerbTone}
                        />
                      </p>
                      <p
                        data-testid="timeline-sentence-tr"
                        className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground"
                      >
                        {resolvedView.tr}
                      </p>

                      {hasVisibleAnchorInSentence ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-xs",
                                activeZonePalette.railBgClass
                              )}
                            />
                            Ana zaman fiili
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-0.5 w-3.5 rounded-full bg-amber-500" />
                            Zaman çıpası (yan cümlecik)
                          </span>
                        </div>
                      ) : null}

                      <p className="mt-3 border-t border-border/70 pt-3 text-[13px] leading-relaxed text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          Bu anın hissi:{" "}
                        </span>
                        {resolvedView.timeContextTr}
                      </p>
                    </m.div>

                    {/* Olumlu / Olumsuz / Soru Canlı Dönüştürücü + Nasıl Kurulur? Mimarisi */}
                    <div className="mt-4 space-y-3 border-t border-border/70 pt-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <LabSegmentedControl<TensePolarity>
                          value={polarity}
                          layoutId="timeline-polarity-tab"
                          ariaLabel="Cümle biçimi"
                          size="sm"
                          onChange={(next) => {
                            triggerHaptic("tap", settings.haptics);
                            setPolarity(next);
                          }}
                          options={[
                            {
                              value: "positive",
                              label: "Olumlu",
                              testId: "timeline-polarity-positive",
                            },
                            {
                              value: "negative",
                              label: "Olumsuz",
                              testId: "timeline-polarity-negative",
                            },
                            {
                              value: "question",
                              label: "Soru",
                              testId: "timeline-polarity-question",
                            },
                          ]}
                        />
                        <span className="font-mono text-[11px] font-medium text-muted-foreground">
                          Nasıl Kurulur?
                        </span>
                      </div>

                      <m.div
                        key={`blueprint-${activeScenario.id}-${activeTenseId}-${complexity}-${polarity}`}
                        initial={{ opacity: 0.55, y: 2 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                      >
                        <div
                          data-testid="timeline-blueprint"
                          className="space-y-2.5 rounded-xl border border-border/75 bg-background/65 p-3.5"
                        >
                          <div className="font-mono text-[12.5px] font-semibold text-foreground">
                            {resolvedView.formula}
                          </div>
                          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                            {resolvedView.howToTr}
                          </p>

                          {/* Adım Adım Cümle Blokları */}
                          <div className="flex flex-wrap items-stretch gap-2 pt-1">
                            {resolvedView.slots.map((item, idx) => {
                              const style = SLOT_ROLE_STYLE[item.role];
                              return (
                                <div
                                  key={`${item.role}-${idx}`}
                                  className={cn(
                                    "flex min-w-0 flex-col justify-center rounded-lg border px-2.5 py-1.5",
                                    style.border
                                  )}
                                >
                                  <span
                                    className={cn(
                                      "font-mono text-[9.5px] font-semibold tracking-wide uppercase tabular-nums",
                                      style.label
                                    )}
                                  >
                                    {idx + 1} · {item.labelTr}
                                  </span>
                                  <span className="mt-0.5 text-[12.5px] font-semibold text-foreground">
                                    {item.token}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </m.div>
                    </div>

                    {/* Zaman İşaretleri (Unboxed metadata) */}
                    <div className="mt-3 text-[12.5px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        Zaman işaretleri:{" "}
                      </span>
                      {activeTense.signalWords.join(" · ")}
                    </div>
                  </div>

                  {/* Nasıl Olmalı? · Doğru vs. Yanlış */}
                  <div
                    data-testid="timeline-how-it-should-be"
                    className="glass-card rounded-2xl p-4 sm:p-5"
                  >
                    <div className="mb-2.5 flex items-baseline justify-between gap-2">
                      <h3 className="text-[14px] font-semibold text-foreground">
                        Nasıl Olmalı?
                      </h3>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        Doğru vs. Yanlış
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/20 bg-rose-500/5 px-3 py-2">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        >
                          <X className="h-3 w-3" />
                        </span>
                        <p className="text-[13px] leading-snug text-muted-foreground line-through decoration-rose-500/60">
                          {activeGuidance.correctVsWrong.wrongEn}
                        </p>
                      </div>

                      <div className="flex items-start gap-2.5 rounded-xl border border-teal-600/25 bg-teal-500/6 px-3 py-2 dark:border-teal-400/25 dark:bg-teal-400/8">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-teal-600/15 text-teal-800 dark:bg-teal-400/20 dark:text-teal-200"
                        >
                          <Check className="h-3 w-3" />
                        </span>
                        <p className="text-[13.5px] leading-snug font-semibold text-foreground">
                          {activeGuidance.correctVsWrong.rightEn}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                      {activeGuidance.correctVsWrong.whyTr}
                    </p>
                  </div>

                  <GrammarInsightCallout
                    variant="nuance"
                    label="Türkçe Zihin Köprüsü"
                    text={activeTense.turkishBridgeTr}
                  />
                </div>

                {/* Sağ Kolon: 3×4 İnteraktif 12 Zaman Matrisi + Tuzak */}
                <div className="space-y-4">
                  <div className="glass-card rounded-2xl p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-[14.5px] font-semibold text-foreground">
                        12 Zaman Matrisi
                      </h3>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        01–12 kronolojik sıra
                      </span>
                    </div>

                    <div className="space-y-3">
                      {TENSE_ASPECTS.map((asp) => (
                        <div key={asp.id} className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[12.5px] font-semibold text-foreground">
                              {asp.labelTr}
                            </span>
                            <span className="truncate text-[11px] text-muted-foreground">
                              {asp.feelTr}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {TIME_ZONES.map((tz) => {
                              const tid = makeTenseId(tz.id, asp.id);
                              const def = TENSE_DEFINITIONS[tid];
                              const stopNum =
                                tenseIdToChronologicalIndex(tid) + 1;
                              const selected = tid === activeTenseId;
                              const activePillTone =
                                tz.id === "past"
                                  ? "border-sky-600/50 bg-sky-600/12 dark:border-sky-400/50 dark:bg-sky-400/15"
                                  : tz.id === "future"
                                    ? "border-amber-600/50 bg-amber-600/12 dark:border-amber-400/50 dark:bg-amber-400/15"
                                    : "border-teal-600/55 bg-teal-600/12 dark:border-teal-400/55 dark:bg-teal-400/15";
                              const activeTitleTone =
                                tz.id === "past"
                                  ? "text-sky-800 dark:text-sky-200"
                                  : tz.id === "future"
                                    ? "text-amber-800 dark:text-amber-200"
                                    : "text-teal-800 dark:text-teal-200";
                              return (
                                <button
                                  key={tid}
                                  type="button"
                                  data-testid={`tense-cell-${tid}`}
                                  aria-label={`${stopNum}. ${def.nameEn} — ${def.nameTr} (${def.shortEn})`}
                                  aria-pressed={selected}
                                  onClick={() => selectTenseId(tid)}
                                  className={cn(
                                    "relative flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                    selected
                                      ? "border-transparent text-foreground"
                                      : "border-border/75 bg-background/55 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                                  )}
                                >
                                  {selected ? (
                                    <m.span
                                      layoutId="timeline-matrix-active"
                                      transition={SPRING_TAB}
                                      aria-hidden="true"
                                      className={cn(
                                        "absolute inset-0 -z-0 rounded-xl border",
                                        activePillTone
                                      )}
                                    />
                                  ) : null}
                                  <div className="relative z-10 flex w-full items-baseline justify-between gap-1">
                                    <span
                                      className={cn(
                                        "text-[12px] leading-tight font-semibold",
                                        selected
                                          ? activeTitleTone
                                          : "text-foreground"
                                      )}
                                    >
                                      {tz.labelTr}
                                    </span>
                                    <span className="font-mono text-[9.5px] opacity-55 tabular-nums">
                                      {String(stopNum).padStart(2, "0")}
                                    </span>
                                  </div>
                                  <span className="relative z-10 mt-0.5 max-w-full truncate font-mono text-[9.5px] tracking-tight opacity-80">
                                    {def.shortEn}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <GrammarInsightCallout
                    variant="trap"
                    label="Dikkat Edilecek Tuzak"
                    text={activeTense.trapTr}
                  />
                </div>
              </LabRevealBlock>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
});
