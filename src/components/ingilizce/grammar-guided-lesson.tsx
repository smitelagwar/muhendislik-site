"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PenLine,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  evaluateGrammarExercise,
  type GrammarEvaluationResult,
} from "@/lib/ingilizce/grammar-curriculum";
import {
  clampGuidedStepIndex,
  type GrammarGuidedLessonPlan,
} from "@/lib/ingilizce/grammar-lesson-steps";
import type { GrammarUnit } from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import { stopSpeech } from "@/lib/ingilizce/speech";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { RepeatSentenceButton } from "./grammar-speak-context";
import { SpeakButton } from "./speak-button";

export interface GrammarGuidedLessonProps {
  unit: GrammarUnit;
  plan: GrammarGuidedLessonPlan;
  settings: EnglishSettings;
  solvedCount: number;
  onRecordAttempt: (unitId: string, exerciseId: string, correct: boolean) => void;
  onStartPractice: () => void;
  renderHighlightedSentence: (sentence: string, highlight: string) => ReactNode;
}

export const GrammarGuidedLesson = memo(function GrammarGuidedLesson({
  unit,
  plan,
  settings,
  solvedCount,
  onRecordAttempt,
  onStartPractice,
  renderHighlightedSentence,
}: GrammarGuidedLessonProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [formulaIdx, setFormulaIdx] = useState(0);
  const [showExtraExamples, setShowExtraExamples] = useState(false);

  // Adım 6 (Hızlı Kontrol) durumu
  const [checkChoice, setCheckChoice] = useState<number | null>(null);
  const [checkResult, setCheckResult] = useState<GrammarEvaluationResult | null>(
    null
  );

  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Ünite değişince rehberli akışı en başa temizle
  useEffect(() => {
    setStepIndex(0);
    setDirection(1);
    setFormulaIdx(0);
    setShowExtraExamples(false);
    setCheckChoice(null);
    setCheckResult(null);
  }, [unit.id]);

  // Adım değişince metin alanını yukarı kaydır ve önceki sesi durdur
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    stopSpeech();
  }, [stepIndex]);

  const safeStepIndex = clampGuidedStepIndex(stepIndex, plan.steps.length);
  const currentStep = plan.steps[safeStepIndex];
  const isFirstStep = safeStepIndex === 0;
  const isLastStep = safeStepIndex >= plan.steps.length - 1;
  const activeFormula = unit.formulas[formulaIdx] ?? unit.formulas[0];

  const goToStep = useCallback(
    (targetIdx: number) => {
      const clamped = clampGuidedStepIndex(targetIdx, plan.steps.length);
      if (clamped === safeStepIndex) return;
      triggerHaptic("tap", settings.haptics);
      setDirection(clamped > safeStepIndex ? 1 : -1);
      setStepIndex(clamped);
    },
    [plan.steps.length, safeStepIndex, settings.haptics]
  );

  const handleNext = useCallback(() => {
    if (isLastStep) {
      triggerHaptic("tap", settings.haptics);
      stopSpeech();
      onStartPractice();
      return;
    }
    goToStep(safeStepIndex + 1);
  }, [goToStep, isLastStep, onStartPractice, safeStepIndex, settings.haptics]);

  const handlePrev = useCallback(() => {
    if (isFirstStep) return;
    goToStep(safeStepIndex - 1);
  }, [goToStep, isFirstStep, safeStepIndex]);

  // Klavye kısayolları: Sol/Sağ ok ile adımlar arasında geçiş
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight" && !isLastStep) {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft" && !isFirstStep) {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev, isFirstStep, isLastStep]);

  const handlePickWarmupOption = useCallback(
    (optionIdx: number) => {
      const ex = plan.warmupExercise;
      if (!ex || checkResult) return;
      if (ex.type !== "cloze" && ex.type !== "contrast") return;

      setCheckChoice(optionIdx);
      const evaluation = evaluateGrammarExercise(ex, {
        type: ex.type,
        selectedIndex: optionIdx,
      });
      setCheckResult(evaluation);
      triggerHaptic(evaluation.correct ? "success" : "error", settings.haptics);
      onRecordAttempt(unit.id, ex.id, evaluation.correct);
    },
    [checkResult, onRecordAttempt, plan.warmupExercise, settings.haptics, unit.id]
  );

  const handleRetryWarmup = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    setCheckChoice(null);
    setCheckResult(null);
  }, [settings.haptics]);

  if (!currentStep) return null;

  const extraTotalCount = plan.extraExamples.length + plan.corpusExamples.length;
  const warmupChoiceEx =
    plan.warmupExercise &&
    (plan.warmupExercise.type === "cloze" ||
      plan.warmupExercise.type === "contrast")
      ? plan.warmupExercise
      : null;

  return (
    <div
      data-testid="grammar-guided-lesson"
      data-step-id={currentStep.id}
      data-step-index={safeStepIndex}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Adım İlerleme Çubuğu (6 bölüm, tıklanabilir) */}
      <div className="mx-auto w-full max-w-[820px] shrink-0 px-4 pt-3.5 pb-2.5 sm:px-6">
        <div
          role="tablist"
          aria-label="Ders adımları"
          className="grid gap-2"
          style={{
            gridTemplateColumns: `repeat(${plan.steps.length}, minmax(0, 1fr))`,
          }}
        >
          {plan.steps.map((step) => {
            const isActive = step.index === safeStepIndex;
            const isDone = step.index < safeStepIndex;
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Adım ${step.index + 1}: ${step.shortLabel}`}
                data-testid={`grammar-step-dot-${step.id}`}
                onClick={() => goToStep(step.index)}
                className="group flex flex-col gap-1.5 py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span
                  className={cn(
                    "block h-1 w-full rounded-full transition-colors duration-200",
                    isActive
                      ? "bg-teal-600 dark:bg-teal-400"
                      : isDone
                        ? "bg-teal-600/50 dark:bg-teal-400/50"
                        : "bg-foreground/12 group-hover:bg-foreground/24"
                  )}
                />
                <span
                  className={cn(
                    "hidden truncate text-[12px] font-medium transition-colors sm:block",
                    isActive
                      ? "font-semibold text-foreground"
                      : isDone
                        ? "text-teal-700 dark:text-teal-400"
                        : "text-muted-foreground group-hover:text-foreground"
                  )}
                >
                  {step.index + 1}. {step.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kaydırılabilir Tek Adım Sahnesi */}
      <div
        ref={scrollRef}
        className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-3 pb-8 sm:px-6"
      >
        <div className="mx-auto w-full max-w-[820px]">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <m.div
              key={`${unit.id}-${currentStep.id}`}
              custom={direction}
              initial={{ opacity: 0, x: direction * 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -16 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className="space-y-6"
            >
              {/* Öğretmen Yönlendirme Başlığı */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 font-mono text-[12px] font-medium text-teal-700 tabular-nums dark:text-teal-400">
                  <span data-testid="grammar-guided-step-counter">
                    Adım {safeStepIndex + 1} / {plan.steps.length}
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground/50">
                    ·
                  </span>
                  <span className="font-sans text-muted-foreground">
                    {currentStep.shortLabel}
                  </span>
                </div>
                <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.025em] text-balance text-foreground sm:text-[28px]">
                  {currentStep.title}
                </h2>
                <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
                  {currentStep.teacherPrompt}
                </p>
              </div>

              {/* ADIM 1: MANTIK & TÜRKÇE KÖPRÜSÜ (Flattened, Zero Nested Cards) */}
              {currentStep.id === "logic" ? (
                <div className="space-y-4">
                  {/* Primary Öz Mantık Surface */}
                  <div className="glass-card rounded-3xl p-6 sm:p-7">
                    <h3 className="font-mono text-[11.5px] font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-300">
                      Öz Mantık
                    </h3>
                    <p className="mt-2.5 text-[16.5px] leading-relaxed text-foreground sm:text-[18px]">
                      {unit.coreRule}
                    </p>
                  </div>

                  {/* Flat 2-Column Zihin Köprüsü Surface */}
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

                  {/* Mantığı anında kulakta canlandıran tek örnek */}
                  {plan.logicExample ? (
                    <div className="glass-card flex items-start justify-between gap-3 rounded-3xl p-5 sm:p-6">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="font-mono text-[11.5px] font-medium text-muted-foreground">
                          Örnekte gör · {plan.logicExample.context}
                        </div>
                        <p className="text-[17.5px] leading-snug font-medium text-foreground">
                          {renderHighlightedSentence(
                            plan.logicExample.en,
                            plan.logicExample.highlight
                          )}
                        </p>
                        <p className="text-[14px] text-muted-foreground">
                          {plan.logicExample.tr}
                        </p>
                        {plan.logicExample.note ? (
                          <p className="pt-0.5 text-[13px] text-teal-700 dark:text-teal-300">
                            Not: {plan.logicExample.note}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <SpeakButton
                          text={plan.logicExample.en}
                          accent={settings.accent}
                          rate={settings.rate}
                          size="sm"
                          testId="grammar-guided-logic-speak"
                        />
                        <RepeatSentenceButton
                          text={plan.logicExample.en}
                          tr={plan.logicExample.tr}
                          highlight={plan.logicExample.highlight}
                          contextLabel={`${unit.level} · ${plan.logicExample.context}`}
                          size="sm"
                          testId="grammar-guided-logic-repeat"
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* ADIM 2: YAPI FORMÜLLERİ + 2 PEKİŞTİRME ÖRNEĞİ */}
              {currentStep.id === "formula" ? (
                <div className="space-y-5">
                  <div className="glass-card space-y-5 rounded-3xl p-6">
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
                              onClick={() => {
                                triggerHaptic("tap", settings.haptics);
                                setFormulaIdx(idx);
                              }}
                              className={cn(
                                "min-h-[38px] rounded-lg px-4 font-medium whitespace-nowrap transition-colors",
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

                    {activeFormula ? (
                      <>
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
                            <p className="text-[17px] font-medium text-foreground">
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
                      </>
                    ) : null}
                  </div>

                  {plan.formulaExamples.length > 0 ? (
                    <div className="space-y-3">
                      <div className="px-1 font-mono text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Kalıbı günlük cümlede gör
                      </div>
                      <div className="glass-card overflow-hidden rounded-3xl">
                        <ul className="divide-y divide-border/75">
                          {plan.formulaExamples.map((ex, idx) => (
                            <li
                              key={`${unit.id}-fex-${idx}`}
                              className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6"
                            >
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="text-xs text-muted-foreground">
                                  {ex.context}
                                </div>
                                <p className="text-[16.5px] leading-snug font-medium text-foreground">
                                  {renderHighlightedSentence(
                                    ex.en,
                                    ex.highlight
                                  )}
                                </p>
                                <p className="text-[14px] text-muted-foreground">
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
                                  testId={`grammar-guided-formula-ex-speak-${idx}`}
                                />
                                <RepeatSentenceButton
                                  text={ex.en}
                                  tr={ex.tr}
                                  highlight={ex.highlight}
                                  contextLabel={`${unit.level} · ${ex.context}`}
                                  size="sm"
                                  testId={`grammar-guided-formula-ex-repeat-${idx}`}
                                />
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* ADIM 3: 3 TEMEL ÖRNEK + İSTEĞE BAĞLI EK ÖRNEKLER */}
              {currentStep.id === "examples" ? (
                <div className="space-y-4">
                  <div
                    data-testid="grammar-guided-core-examples"
                    className="glass-card overflow-hidden rounded-3xl"
                  >
                    <ul className="divide-y divide-border/75">
                      {plan.coreExamples.map((ex, idx) => (
                        <li
                          key={`${unit.id}-core-ex-${idx}`}
                          className="flex items-start justify-between gap-3 px-5 py-4.5 sm:px-6 sm:py-5"
                        >
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span className="font-mono tabular-nums">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{ex.context}</span>
                            </div>
                            <p className="text-[17px] leading-snug font-medium text-foreground">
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
                              testId={`grammar-guided-core-speak-${idx}`}
                            />
                            <RepeatSentenceButton
                              text={ex.en}
                              tr={ex.tr}
                              highlight={ex.highlight}
                              contextLabel={`${unit.level} · ${ex.context}`}
                              size="sm"
                              testId={`grammar-guided-core-repeat-${idx}`}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {extraTotalCount > 0 ? (
                    <div className="space-y-3.5">
                      <button
                        type="button"
                        data-testid="grammar-guided-toggle-extra-examples"
                        aria-expanded={showExtraExamples}
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setShowExtraExamples((prev) => !prev);
                        }}
                        className="glass-control inline-flex min-h-[48px] w-full items-center justify-between rounded-2xl px-5 text-[14px] font-medium text-foreground transition-colors hover:border-foreground/30"
                      >
                        <span>
                          {showExtraExamples
                            ? "Ek örnekleri gizle"
                            : `Daha fazla örnek gör (+${extraTotalCount} cümle)`}
                        </span>
                        {showExtraExamples ? (
                          <ChevronUp
                            className="h-4 w-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      <AnimatePresence initial={false}>
                        {showExtraExamples ? (
                          <m.div
                            key="extra-examples-drawer"
                            data-testid="grammar-guided-extra-examples"
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                            className="space-y-3.5"
                          >
                            {plan.extraExamples.length > 0 ? (
                              <div className="glass-card overflow-hidden rounded-3xl">
                                <ul className="divide-y divide-border/75">
                                  {plan.extraExamples.map((ex, idx) => (
                                    <li
                                      key={`${unit.id}-extra-ex-${idx}`}
                                      className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6"
                                    >
                                      <div className="min-w-0 flex-1 space-y-1">
                                        <div className="text-xs text-muted-foreground">
                                          Ek örnek · {ex.context}
                                        </div>
                                        <p className="text-[16px] leading-snug font-medium text-foreground">
                                          {renderHighlightedSentence(
                                            ex.en,
                                            ex.highlight
                                          )}
                                        </p>
                                        <p className="text-[14px] text-muted-foreground">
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
                                        />
                                        <RepeatSentenceButton
                                          text={ex.en}
                                          tr={ex.tr}
                                          highlight={ex.highlight}
                                          contextLabel={`${unit.level} · ${ex.context}`}
                                          size="sm"
                                        />
                                      </div>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ) : null}

                            {plan.corpusExamples.length > 0 ? (
                              <div className="space-y-2.5">
                                <div className="px-1 font-mono text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                                  Sözlüğünden canlı cümleler
                                </div>
                                <div className="glass-card overflow-hidden rounded-3xl">
                                  <ul className="divide-y divide-border/75">
                                    {plan.corpusExamples.map((c, idx) => (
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
                                            {renderHighlightedSentence(
                                              c.en,
                                              c.matchedSpan
                                            )}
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
                              </div>
                            ) : null}
                          </m.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* ADIM 4: KARŞIT ÇİFTLER (ANLAM FARKI) */}
              {currentStep.id === "pairs" ? (
                <div className="space-y-4">
                  {unit.minimalPairs.map((pair, idx) => (
                    <div
                      key={`${unit.id}-gpair-${idx}`}
                      className="glass-card space-y-4 rounded-3xl p-5 sm:p-6"
                    >
                      <div className="text-[14.5px] font-semibold text-foreground">
                        {pair.title}
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="flex items-start justify-between gap-2 rounded-2xl bg-secondary/40 p-4">
                          <div className="min-w-0">
                            <p className="text-[16px] font-medium text-foreground">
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
                            <p className="text-[16px] font-medium text-foreground">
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
              ) : null}

              {/* ADIM 5: TÜRKÇE TUZAKLARI */}
              {currentStep.id === "traps" ? (
                <div className="glass-card overflow-hidden rounded-3xl">
                  <ul className="divide-y divide-border/75">
                    {unit.traps.map((trap, idx) => (
                      <li
                        key={`${unit.id}-gtrap-${idx}`}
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
                              <span className="text-[15.5px] text-muted-foreground line-through decoration-rose-500/70">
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
                              <span className="text-[16.5px] font-medium text-foreground">
                                {trap.right}
                              </span>
                            </div>

                            <p className="text-[13.5px] text-muted-foreground">
                              {trap.tr}
                            </p>
                          </div>

                          <SpeakButton
                            text={trap.right}
                            accent={settings.accent}
                            rate={settings.rate}
                            size="sm"
                          />
                        </div>

                        <p className="rounded-2xl bg-secondary/45 px-4 py-3 text-[14px] leading-relaxed text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            Neden?{" "}
                          </span>
                          {trap.why}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* ADIM 6: TEK SORULUK HIZLI KONTROL */}
              {currentStep.id === "check" && warmupChoiceEx ? (
                <div
                  data-testid="grammar-guided-warmup"
                  className="glass-card space-y-5 rounded-3xl p-6 sm:p-7"
                >
                  <p className="text-[14.5px] font-medium text-muted-foreground">
                    {warmupChoiceEx.type === "cloze"
                      ? warmupChoiceEx.promptTr
                      : warmupChoiceEx.situationTr}
                  </p>

                  {warmupChoiceEx.type === "cloze" ? (
                    <p className="text-[20px] leading-relaxed font-semibold tracking-[-0.015em] text-foreground sm:text-[22px]">
                      {warmupChoiceEx.sentence
                        .split("___")
                        .map((part, i, arr) => (
                          <span key={i}>
                            {part}
                            {i < arr.length - 1 ? (
                              <span
                                className={cn(
                                  "mx-1 inline-block min-w-[76px] border-b-2 px-2 pb-0.5 text-center font-mono text-[18px]",
                                  checkResult
                                    ? checkResult.correct
                                      ? "border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-300"
                                      : "border-rose-600 text-rose-700 dark:border-rose-400 dark:text-rose-300"
                                    : "border-foreground/40 text-muted-foreground"
                                )}
                              >
                                {checkChoice !== null
                                  ? warmupChoiceEx.options[checkChoice]
                                  : "___"}
                              </span>
                            ) : null}
                          </span>
                        ))}
                    </p>
                  ) : null}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {warmupChoiceEx.options.map((opt, idx) => {
                      const isPicked = checkChoice === idx;
                      const isRight = idx === warmupChoiceEx.answerIndex;
                      const showRight = Boolean(checkResult && isRight);
                      const showWrong = Boolean(
                        checkResult && isPicked && !isRight
                      );
                      return (
                        <button
                          key={`${warmupChoiceEx.id}-opt-${idx}`}
                          type="button"
                          disabled={Boolean(checkResult)}
                          data-testid={`grammar-guided-check-option-${idx}`}
                          data-correct={isRight ? "true" : "false"}
                          onClick={() => handlePickWarmupOption(idx)}
                          className={cn(
                            "flex min-h-[54px] items-center justify-between gap-2.5 rounded-2xl border px-4 py-3.5 text-left text-[15.5px] font-medium transition-colors",
                            !checkResult &&
                              "cursor-pointer border-border bg-secondary/35 text-foreground hover:border-foreground/35",
                            showRight &&
                              "border-teal-600/70 bg-teal-600/12 text-foreground dark:border-teal-400/70 dark:bg-teal-400/15",
                            showWrong &&
                              "border-rose-500/70 bg-rose-500/12 text-foreground",
                            checkResult &&
                              !showRight &&
                              !showWrong &&
                              "border-border/50 bg-background/40 text-muted-foreground opacity-65"
                          )}
                        >
                          <span className="flex items-center gap-3">
                            <span className="font-mono text-xs text-muted-foreground">
                              {idx + 1}
                            </span>
                            <span>{opt}</span>
                          </span>
                          {showRight ? (
                            <Check
                              className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300"
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  {checkResult ? (
                    <m.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      data-testid="grammar-guided-check-feedback"
                      className={cn(
                        "space-y-3 rounded-2xl border p-5",
                        checkResult.correct
                          ? "border-teal-600/30 bg-teal-600/[0.06] dark:border-teal-400/30 dark:bg-teal-400/[0.08]"
                          : "border-rose-500/35 bg-rose-500/[0.06]"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div
                            className={cn(
                              "text-xs font-semibold",
                              checkResult.correct
                                ? "text-teal-700 dark:text-teal-300"
                                : "text-rose-700 dark:text-rose-400"
                            )}
                          >
                            {checkResult.correct
                              ? "Harika! Kural oturdu."
                              : "Küçük bir ayrıntı kaçtı — doğrusuna bakalım"}
                          </div>
                          <p className="text-[16px] font-medium text-foreground">
                            {checkResult.correctSentence}
                          </p>
                        </div>
                        <SpeakButton
                          text={checkResult.correctSentence}
                          accent={settings.accent}
                          rate={settings.rate}
                          size="sm"
                        />
                      </div>
                      <p className="text-[14px] leading-relaxed text-muted-foreground">
                        {checkResult.explanation}
                      </p>
                      {!checkResult.correct ? (
                        <button
                          type="button"
                          onClick={handleRetryWarmup}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground underline-offset-4 hover:underline"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tekrar dene</span>
                        </button>
                      ) : null}
                    </m.div>
                  ) : null}
                </div>
              ) : null}
            </m.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Sabit Alt Rehber Çubuğu (Başparmak Erişiminde, Mobilde Sıfır Blur) */}
      <div className="shrink-0 border-t border-border/70 bg-background/95 px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] md:bg-background/85 md:backdrop-blur-md sm:px-6">
        <div className="mx-auto flex w-full max-w-[820px] items-center justify-between gap-3">
          {!isFirstStep ? (
            <m.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={SPRING_BUTTON}
              data-testid="grammar-guided-prev"
              onClick={handlePrev}
              className="glass-control inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-medium text-foreground"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Önceki</span>
            </m.button>
          ) : (
            <span className="hidden font-mono text-xs text-muted-foreground tabular-nums sm:inline">
              {unit.estimatedMinutes} dk · {plan.steps.length} adım
            </span>
          )}

          <m.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={SPRING_BUTTON}
            data-testid="grammar-guided-next"
            onClick={handleNext}
            className={cn(
              "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90",
              isFirstStep ? "w-full sm:w-auto sm:min-w-[260px]" : "flex-1 sm:flex-initial sm:min-w-[260px]"
            )}
          >
            {isLastStep ? (
              <>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                <span>
                  {checkResult
                    ? `Tüm alıştırmaları çöz (${solvedCount}/${unit.exercises.length})`
                    : currentStep.ctaLabel}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            ) : (
              <>
                <span>{currentStep.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </m.button>
        </div>
      </div>
    </div>
  );
});
