"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  PenLine,
  XCircle,
} from "lucide-react";
import { findCorpusExamplesForUnit } from "@/lib/ingilizce/grammar-corpus";
import {
  getAdjacentGrammarUnits,
  getUnitSolvedCount,
  GRAMMAR_LEVELS,
  isUnitCompleted,
} from "@/lib/ingilizce/grammar-curriculum";
import {
  buildGuidedLessonPlan,
  type GrammarLessonViewMode,
} from "@/lib/ingilizce/grammar-lesson-steps";
import type {
  GrammarUnit,
  GrammarUnitProgress,
} from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
} from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings, LexiconBundle } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { GrammarGuidedLesson } from "./grammar-guided-lesson";
import {
  GrammarPracticePanel,
  type PracticeQueueItem,
} from "./grammar-practice-panel";
import { RepeatSentenceButton } from "./grammar-speak-context";
import { SpeakButton } from "./speak-button";

export interface GrammarLessonScreenProps {
  unit: GrammarUnit;
  progress?: GrammarUnitProgress;
  bundle: LexiconBundle | null;
  settings: EnglishSettings;
  initialTab?: "lesson" | "practice";
  onBackToRoadmap: () => void;
  onSelectUnit: (unitId: string) => void;
  onMarkLessonRead: (unitId: string) => void;
  onRecordAttempt: (unitId: string, exerciseId: string, correct: boolean) => void;
}

/**
 * Cümle içindeki hedef gramer parçasını (highlight) zarif vurguyla ayırır.
 */
function renderHighlightedSentence(sentence: string, highlight: string) {
  if (!highlight) return sentence;
  // "..." ile ayrılmış çoklu odak parçalarını destekle (ör. "a coat ... The coat")
  const partsToFind = highlight
    .split("...")
    .map((p) => p.trim())
    .filter(Boolean);

  if (partsToFind.length === 0) return sentence;

  const escaped = partsToFind
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  const regex = new RegExp(`(${escaped})`, "gi");
  const segments = sentence.split(regex);

  return segments.map((seg, i) => {
    const matched = partsToFind.some(
      (p) => p.toLowerCase() === seg.toLowerCase()
    );
    if (!matched) return <span key={i}>{seg}</span>;
    return (
      <mark
        key={i}
        className="rounded bg-teal-600/12 px-1 py-0.5 font-semibold text-teal-800 dark:bg-teal-400/15 dark:text-teal-200"
      >
        {seg}
      </mark>
    );
  });
}

export const GrammarLessonScreen = memo(function GrammarLessonScreen({
  unit,
  progress,
  bundle,
  settings,
  initialTab = "lesson",
  onBackToRoadmap,
  onSelectUnit,
  onMarkLessonRead,
  onRecordAttempt,
}: GrammarLessonScreenProps) {
  const [tab, setTab] = useState<"lesson" | "practice">(initialTab);
  const [viewMode, setViewMode] = useState<GrammarLessonViewMode>("guided");
  const [formulaIdx, setFormulaIdx] = useState(0);

  // Ünite değişince adım adım anlatım kipine ve ilk formüle dön; anlatımı okundu işaretle
  useEffect(() => {
    setFormulaIdx(0);
    setTab(initialTab);
    setViewMode("guided");
    onMarkLessonRead(unit.id);
  }, [initialTab, onMarkLessonRead, unit.id]);

  const { prev, next } = useMemo(
    () => getAdjacentGrammarUnits(unit.id),
    [unit.id]
  );

  const corpusExamples = useMemo(
    () => findCorpusExamplesForUnit(bundle, unit.id, unit.level, 6),
    [bundle, unit.id, unit.level]
  );

  const guidedPlan = useMemo(
    () => buildGuidedLessonPlan(unit, corpusExamples),
    [corpusExamples, unit]
  );

  const practiceItems = useMemo<PracticeQueueItem[]>(
    () =>
      unit.exercises.map((exercise) => ({
        unitId: unit.id,
        exercise,
      })),
    [unit.exercises, unit.id]
  );

  const solvedCount = getUnitSolvedCount(unit, progress);
  const completed = isUnitCompleted(unit, progress);
  const levelMeta = GRAMMAR_LEVELS[unit.level];
  const activeFormula = unit.formulas[formulaIdx] ?? unit.formulas[0];

  const handleSwitchTab = (nextTab: "lesson" | "practice") => {
    triggerHaptic("tap", settings.haptics);
    setTab(nextTab);
  };

  const handleSwitchViewMode = (nextMode: GrammarLessonViewMode) => {
    if (nextMode === viewMode) return;
    triggerHaptic("tap", settings.haptics);
    setViewMode(nextMode);
  };

  return (
    <div
      data-testid="grammar-lesson-screen"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Unified Architectural Header (Single-Chrome, Zero Stacked Bars) */}
      <header className="pt-safe mx-auto w-full max-w-[1120px] shrink-0 border-b border-border/65 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <m.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={SPRING_BUTTON}
              data-testid="grammar-lesson-back"
              onClick={onBackToRoadmap}
              aria-label="Gramer derslerine dön"
              className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            </m.button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 truncate font-mono text-[11.5px] text-muted-foreground tabular-nums">
                <span className="hidden text-muted-foreground/80 sm:inline">
                  Dersler
                </span>
                <span aria-hidden="true" className="hidden text-muted-foreground/45 sm:inline">
                  ›
                </span>
                <span className="font-semibold text-teal-700 dark:text-teal-300">
                  {unit.level}
                </span>
                <span aria-hidden="true" className="text-muted-foreground/45">
                  ›
                </span>
                <span>Ünite {String(unit.order).padStart(2, "0")}</span>
                {completed ? (
                  <>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="hidden items-center gap-1 text-teal-700 sm:inline-flex dark:text-teal-400">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      Tamamlandı
                    </span>
                  </>
                ) : null}
              </div>
              <h1 className="truncate text-[16px] font-semibold tracking-[-0.02em] text-foreground sm:text-[19px]">
                {unit.title}
              </h1>
            </div>
          </div>

          {/* Right Controls: Anlatım / Alıştırma + Inline Adım adım / Tümü */}
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
            {tab === "lesson" ? (
              <div
                role="group"
                aria-label="Anlatım düzeni"
                className="inline-flex shrink-0 items-center rounded-xl border border-border/80 bg-secondary/45 p-1 text-[12px]"
              >
                {(
                  [
                    { id: "guided" as const, label: "Adım adım", Icon: Layers },
                    { id: "all" as const, label: "Tümü", Icon: List },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = viewMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      data-testid={`grammar-lesson-mode-${id}`}
                      onClick={() => handleSwitchViewMode(id)}
                      className={cn(
                        "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        active
                          ? "bg-card text-foreground shadow-2xs ring-1 ring-border"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <div
              role="tablist"
              aria-label="Ders görünümü"
              className="inline-flex shrink-0 items-center rounded-xl border border-border/80 bg-secondary/45 p-1 text-[12.5px]"
            >
              {(
                [
                  { id: "lesson" as const, label: "Anlatım", Icon: BookOpen },
                  {
                    id: "practice" as const,
                    label: `Alıştırma (${unit.exercises.length})`,
                    Icon: PenLine,
                  },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`grammar-tab-${id}`}
                    onClick={() => handleSwitchTab(id)}
                    className={cn(
                      "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-[36px] sm:px-3.5",
                      active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Icon
                      className="hidden h-3.5 w-3.5 shrink-0 sm:block"
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {tab === "lesson" && viewMode === "guided" ? (
        <GrammarGuidedLesson
          unit={unit}
          plan={guidedPlan}
          settings={settings}
          solvedCount={solvedCount}
          onRecordAttempt={onRecordAttempt}
          onStartPractice={() => handleSwitchTab("practice")}
          renderHighlightedSentence={renderHighlightedSentence}
        />
      ) : (
        <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-6 pb-14 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1120px]">
            <AnimatePresence mode="wait" initial={false}>
              {tab === "lesson" ? (
                <m.div
                  key={`lesson-all-${unit.id}`}
                  data-testid="grammar-full-lesson"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_300px] lg:items-start"
                >
                  {/* Main Editorial Study Column */}
                  <div className="min-w-0 space-y-8">
                    {/* Hero Intro & Flattened Core Rule + Turkish Bridge */}
                    <section className="space-y-5">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground tabular-nums">
                          <span className="font-semibold text-teal-700 dark:text-teal-300">
                            {unit.level} · {levelMeta.title}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{unit.estimatedMinutes} dk okuma</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {unit.examples.length} örnek · {unit.exercises.length}{" "}
                            alıştırma
                          </span>
                        </div>
                        <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[32px]">
                          {unit.title}
                        </h2>
                        <p className="max-w-2xl text-[15.5px] leading-relaxed text-muted-foreground">
                          {unit.subtitle}
                        </p>
                      </div>

                      {/* Card 1: Öz Mantık (Flat, Spacious) */}
                      <div className="glass-card rounded-3xl p-6 sm:p-7">
                        <h3 className="font-mono text-[11.5px] font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-300">
                          Öz Mantık
                        </h3>
                        <p className="mt-2.5 text-[16.5px] leading-relaxed text-foreground sm:text-[17.5px]">
                          {unit.coreRule}
                        </p>
                      </div>

                      {/* Card 2: Türkçe → İngilizce Zihin Köprüsü (Flat 2-Column Split) */}
                      <div className="glass-card space-y-5 rounded-3xl p-6 sm:p-7">
                        <div className="space-y-1.5">
                          <h4 className="font-mono text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                            Türkçe → İngilizce Zihin Köprüsü
                          </h4>
                          <p className="text-[14.5px] leading-relaxed text-muted-foreground">
                            {unit.turkishBridge.summary}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4 border-t border-border/70 pt-5 sm:grid-cols-2 sm:gap-6">
                          <div className="space-y-1.5">
                            <div className="text-xs font-semibold text-muted-foreground">
                              Türkçe mantığı
                            </div>
                            <p className="text-[14.5px] leading-relaxed text-foreground">
                              {unit.turkishBridge.turkishLogic}
                            </p>
                          </div>
                          <div className="space-y-1.5 border-t border-border/60 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                            <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                              İngilizce mekanizması
                            </div>
                            <p className="text-[14.5px] leading-relaxed font-medium text-foreground">
                              {unit.turkishBridge.englishLogic}
                            </p>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-teal-600/[0.06] px-4 py-3.5 text-[14px] leading-relaxed text-foreground dark:bg-teal-400/[0.08]">
                          <span className="font-semibold text-teal-800 dark:text-teal-300">
                            Altın kural:{" "}
                          </span>
                          {unit.turkishBridge.keyTakeaway}
                        </div>
                      </div>
                    </section>

                    {/* Interactive Formula Builder */}
                    <section id="sec-formulas" className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-foreground">
                          Yapı Formülleri
                        </h3>
                        {unit.formulas.length > 1 ? (
                          <div
                            role="tablist"
                            aria-label="Formül biçimleri"
                            className="inline-flex rounded-xl border border-border/80 bg-secondary/45 p-1 text-xs"
                          >
                            {unit.formulas.map((f, idx) => {
                              const active = formulaIdx === idx;
                              return (
                                <button
                                  key={f.label}
                                  type="button"
                                  role="tab"
                                  aria-selected={active}
                                  data-testid={`grammar-formula-tab-${idx}`}
                                  onClick={() => setFormulaIdx(idx)}
                                  className={cn(
                                    "min-h-[36px] rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors",
                                    active
                                      ? "bg-primary text-primary-foreground shadow-2xs"
                                      : "text-muted-foreground hover:text-foreground"
                                  )}
                                >
                                  {f.label}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>

                      {activeFormula ? (
                        <div className="glass-card space-y-5 rounded-3xl p-6">
                          <div className="flex flex-wrap items-stretch gap-2.5">
                            {activeFormula.slots.map((slot, idx) => (
                              <div
                                key={`${slot.role}-${idx}`}
                                className={cn(
                                  "flex flex-col justify-center rounded-2xl border px-4 py-3",
                                  slot.emphasis
                                    ? "border-teal-600/35 bg-teal-600/[0.08] dark:border-teal-400/35 dark:bg-teal-400/[0.1]"
                                    : "border-border bg-secondary/40"
                                )}
                              >
                                <span className="text-[11px] font-medium text-muted-foreground">
                                  {slot.role}
                                </span>
                                <span
                                  className={cn(
                                    "mt-0.5 font-mono text-[14.5px] font-semibold",
                                    slot.emphasis
                                      ? "text-teal-800 dark:text-teal-200"
                                      : "text-foreground"
                                  )}
                                >
                                  {slot.text}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                            <div className="min-w-0">
                              <p className="text-[16.5px] font-medium text-foreground">
                                {activeFormula.exampleEn}
                              </p>
                              <p className="mt-1 text-[14px] text-muted-foreground">
                                {activeFormula.exampleTr}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <SpeakButton
                                text={activeFormula.exampleEn}
                                accent={settings.accent}
                                rate={settings.rate}
                                size="sm"
                                testId="grammar-formula-speak"
                              />
                              <RepeatSentenceButton
                                text={activeFormula.exampleEn}
                                tr={activeFormula.exampleTr}
                                contextLabel={`${unit.level} · ${activeFormula.label}`}
                                size="sm"
                                testId="grammar-formula-repeat"
                              />
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </section>

                    {/* Curated Level-Matched Examples */}
                    <section id="sec-examples" className="space-y-3.5">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-foreground">
                          Bağlamlı Örnek Cümleler
                        </h3>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {unit.examples.length} örnek · sesli
                        </span>
                      </div>

                      <div className="glass-card overflow-hidden rounded-3xl">
                        <ul className="divide-y divide-border/75">
                          {unit.examples.map((ex, idx) => (
                            <li
                              key={`${unit.id}-ex-${idx}`}
                              className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5"
                            >
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <span className="font-mono tabular-nums">
                                    {String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{ex.context}</span>
                                </div>
                                <p className="text-[16.5px] leading-snug font-medium text-foreground">
                                  {renderHighlightedSentence(ex.en, ex.highlight)}
                                </p>
                                <p className="text-[14px] leading-relaxed text-muted-foreground">
                                  {ex.tr}
                                </p>
                                {ex.note ? (
                                  <p className="pt-0.5 text-[13px] text-teal-700 dark:text-teal-300">
                                    Not: {ex.note}
                                  </p>
                                ) : null}
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5">
                                <SpeakButton
                                  text={ex.en}
                                  accent={settings.accent}
                                  rate={settings.rate}
                                  size="sm"
                                  testId={`grammar-example-speak-${idx}`}
                                />
                                <RepeatSentenceButton
                                  text={ex.en}
                                  tr={ex.tr}
                                  highlight={ex.highlight}
                                  contextLabel={`${unit.level} · ${ex.context}`}
                                  size="sm"
                                  testId={`grammar-example-repeat-${idx}`}
                                />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </section>

                    {/* Minimal Pairs (Contrastive Meaning) */}
                    <section id="sec-pairs" className="space-y-3.5">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-foreground">
                          Anlam Farkı (Karşıt Çiftler)
                        </h3>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {unit.minimalPairs.length} karşılaştırma
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        {unit.minimalPairs.map((pair, idx) => (
                          <div
                            key={`${unit.id}-pair-${idx}`}
                            className="glass-card space-y-4 rounded-3xl p-5 sm:p-6"
                          >
                            <div className="text-[14px] font-semibold text-foreground">
                              {pair.title}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="flex items-start justify-between gap-2 rounded-2xl bg-secondary/40 p-4">
                                <div className="min-w-0">
                                  <p className="text-[15.5px] font-medium text-foreground">
                                    {pair.leftEn}
                                  </p>
                                  <p className="mt-1 text-[13.5px] text-muted-foreground">
                                    {pair.leftTr}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-0.5">
                                  <SpeakButton
                                    text={pair.leftEn}
                                    accent={settings.accent}
                                    rate={settings.rate}
                                    size="sm"
                                    testId={`grammar-pair-left-${idx}`}
                                  />
                                  <RepeatSentenceButton
                                    text={pair.leftEn}
                                    tr={pair.leftTr}
                                    contextLabel={pair.title}
                                    size="sm"
                                  />
                                </div>
                              </div>

                              <div className="flex items-start justify-between gap-2 rounded-2xl bg-secondary/40 p-4">
                                <div className="min-w-0">
                                  <p className="text-[15.5px] font-medium text-foreground">
                                    {pair.rightEn}
                                  </p>
                                  <p className="mt-1 text-[13.5px] text-muted-foreground">
                                    {pair.rightTr}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-0.5">
                                  <SpeakButton
                                    text={pair.rightEn}
                                    accent={settings.accent}
                                    rate={settings.rate}
                                    size="sm"
                                    testId={`grammar-pair-right-${idx}`}
                                  />
                                  <RepeatSentenceButton
                                    text={pair.rightEn}
                                    tr={pair.rightTr}
                                    contextLabel={pair.title}
                                    size="sm"
                                  />
                                </div>
                              </div>
                            </div>

                            <p className="rounded-2xl bg-teal-600/[0.06] px-4 py-3 text-[14px] leading-relaxed text-foreground dark:bg-teal-400/[0.08]">
                              <span className="font-semibold text-teal-800 dark:text-teal-300">
                                Fark:{" "}
                              </span>
                              {pair.difference}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>

                    {/* Common Turkish-Learner Traps */}
                    <section id="sec-traps" className="space-y-3.5">
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-foreground">
                          Sık Yapılan Türkçe Tuzakları
                        </h3>
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {unit.traps.length} uyarı
                        </span>
                      </div>

                      <div className="glass-card overflow-hidden rounded-3xl">
                        <ul className="divide-y divide-border/75">
                          {unit.traps.map((trap, idx) => (
                            <li
                              key={`${unit.id}-trap-${idx}`}
                              className="space-y-3 p-5 sm:p-6"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1 space-y-2">
                                  <div className="flex items-baseline gap-2">
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
                                      <XCircle
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Yanlış
                                    </span>
                                    <span className="text-[15px] text-muted-foreground line-through decoration-rose-500/70">
                                      {trap.wrong}
                                    </span>
                                  </div>

                                  <div className="flex items-baseline gap-2">
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
                                      <CheckCircle2
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      Doğru
                                    </span>
                                    <span className="text-[16px] font-medium text-foreground">
                                      {trap.right}
                                    </span>
                                  </div>

                                  <p className="text-[13.5px] text-muted-foreground">
                                    {trap.tr}
                                  </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-0.5">
                                  <SpeakButton
                                    text={trap.right}
                                    accent={settings.accent}
                                    rate={settings.rate}
                                    size="sm"
                                    testId={`grammar-trap-speak-${idx}`}
                                  />
                                  <RepeatSentenceButton
                                    text={trap.right}
                                    tr={trap.tr}
                                    contextLabel={`${unit.level} · Doğru Kullanım`}
                                    size="sm"
                                  />
                                </div>
                              </div>

                              <p className="rounded-2xl bg-secondary/45 px-4 py-3 text-[13.5px] leading-relaxed text-muted-foreground">
                                {trap.why}
                              </p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </section>

                    {/* Live Lexicon Corpus Bridge */}
                    {corpusExamples.length > 0 ? (
                      <section id="sec-corpus" className="space-y-3.5">
                        <div className="flex items-baseline justify-between">
                          <h3 className="text-[19px] font-semibold tracking-[-0.015em] text-foreground">
                            Sözlüğünden Canlı Örnekler
                          </h3>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {corpusExamples.length} gerçek cümle
                          </span>
                        </div>

                        <div className="glass-card overflow-hidden rounded-3xl">
                          <ul className="divide-y divide-border/75">
                            {corpusExamples.map((c, idx) => (
                              <li
                                key={`${c.itemId}-${idx}`}
                                className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6"
                              >
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
                                    <span>{c.track}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{c.word}</span>
                                  </div>
                                  <p className="text-[15.5px] leading-snug font-medium text-foreground">
                                    {renderHighlightedSentence(c.en, c.matchedSpan)}
                                  </p>
                                  <p className="text-[13.5px] text-muted-foreground">
                                    {c.tr}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-0.5">
                                  <SpeakButton
                                    text={c.en}
                                    accent={settings.accent}
                                    rate={settings.rate}
                                    size="sm"
                                    testId={`grammar-corpus-speak-${idx}`}
                                  />
                                  <RepeatSentenceButton
                                    text={c.en}
                                    tr={c.tr}
                                    highlight={c.matchedSpan}
                                    contextLabel={`${c.track} · ${c.word}`}
                                    size="sm"
                                  />
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </section>
                    ) : null}

                    {/* Primary Action CTA + Prev/Next Unit Nav */}
                    <div className="space-y-3.5 pt-2">
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        transition={SPRING_BUTTON}
                        data-testid="grammar-start-practice-cta"
                        onClick={() => handleSwitchTab("practice")}
                        className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-[15.5px] font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
                      >
                        <PenLine className="h-4 w-4" aria-hidden="true" />
                        <span>
                          Alıştırmaya geç ({solvedCount}/{unit.exercises.length}{" "}
                          çözüldü)
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </m.button>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        {prev ? (
                          <button
                            type="button"
                            onClick={() => onSelectUnit(prev.id)}
                            className="glass-control inline-flex min-h-[46px] max-w-[48%] items-center gap-1.5 rounded-2xl px-4 text-left text-xs font-medium text-foreground"
                          >
                            <ChevronLeft
                              className="h-4 w-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {String(prev.order).padStart(2, "0")} · {prev.title}
                            </span>
                          </button>
                        ) : (
                          <span />
                        )}

                        {next ? (
                          <button
                            type="button"
                            onClick={() => onSelectUnit(next.id)}
                            className="glass-control inline-flex min-h-[46px] max-w-[48%] items-center gap-1.5 rounded-2xl px-4 text-right text-xs font-medium text-foreground"
                          >
                            <span className="truncate">
                              {String(next.order).padStart(2, "0")} · {next.title}
                            </span>
                            <ChevronRight
                              className="h-4 w-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </button>
                        ) : (
                          <span />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Desktop Right Sticky Summary & Quick Jump Rail */}
                  <aside className="hidden space-y-4 lg:sticky lg:top-2 lg:block">
                    <div className="glass-card space-y-4 rounded-3xl p-5">
                      <div className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Ünite Durumu
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-sm font-medium text-foreground">
                          Alıştırmalar
                        </span>
                        <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                          {solvedCount} / {unit.exercises.length}
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                        <div
                          className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
                          style={{
                            width: `${Math.round(
                              (solvedCount / Math.max(1, unit.exercises.length)) *
                                100
                            )}%`,
                          }}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSwitchTab("practice")}
                        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[14px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                      >
                        <PenLine className="h-4 w-4" aria-hidden="true" />
                        <span>Alıştırmayı başlat</span>
                      </button>
                    </div>

                    <nav
                      aria-label="Ders bölümleri"
                      className="glass-card space-y-1 rounded-3xl p-4 text-[13.5px]"
                    >
                      <div className="px-2.5 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Bu derste
                      </div>
                      {[
                        { href: "#sec-formulas", label: "Yapı formülleri" },
                        {
                          href: "#sec-examples",
                          label: `Bağlamlı örnekler (${unit.examples.length})`,
                        },
                        {
                          href: "#sec-pairs",
                          label: `Anlam farkı (${unit.minimalPairs.length})`,
                        },
                        {
                          href: "#sec-traps",
                          label: `Türkçe tuzakları (${unit.traps.length})`,
                        },
                        ...(corpusExamples.length > 0
                          ? [
                              {
                                href: "#sec-corpus",
                                label: `Sözlükten canlı (${corpusExamples.length})`,
                              },
                            ]
                          : []),
                      ].map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          className="block rounded-xl px-2.5 py-2 text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
                        >
                          {link.label}
                        </a>
                      ))}
                    </nav>
                  </aside>
                </m.div>
              ) : (
                <m.div
                  key={`practice-${unit.id}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                >
                  <GrammarPracticePanel
                    items={practiceItems}
                    settings={settings}
                    modeLabel={`${unit.level} · Ünite ${String(unit.order).padStart(2, "0")}`}
                    nextUnitTitle={next?.title}
                    onRecordAttempt={onRecordAttempt}
                    onGoNextUnit={
                      next ? () => onSelectUnit(next.id) : undefined
                    }
                    onBackToLesson={() => handleSwitchTab("lesson")}
                  />
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
});
