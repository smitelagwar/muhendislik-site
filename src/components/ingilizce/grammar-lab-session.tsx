"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Ear,
  Keyboard,
  Layers,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { getGrammarUnitById } from "@/lib/ingilizce/grammar-curriculum";
import {
  PRODUCTION_ITEMS,
  TRANSFORMATION_CHAINS,
} from "@/lib/ingilizce/grammar-lab-data-active";
import {
  AUDIO_PATTERN_ITEMS,
  MEANING_FIRST_ITEMS,
  MINIMAL_PAIR_DRILLS,
} from "@/lib/ingilizce/grammar-lab-data-core";
import {
  getMeaningFirstExamples,
  getMinimalPairExamples,
} from "@/lib/ingilizce/grammar-lab-examples";
import {
  buildQuickDiagnosticQueue,
  computeWeakCategoryBreakdown,
  deterministicShuffle,
  evaluateSentenceProduction,
  formatSrsNextDueLabel,
  getAllActiveSrsEntries,
  getDueSrsEntries,
  getSrsBoxIntervalDays,
  GRAMMAR_ERROR_CATEGORIES,
  GRAMMAR_LAB_METHOD_BY_ID,
  pickFreshSrsVariant,
  type RecordLabMistakePayload,
  type SentenceEvaluationResult,
} from "@/lib/ingilizce/grammar-lab-srs";
import { getTopicLabById } from "@/lib/ingilizce/grammar-lab-topics";
import type {
  AudioPatternItem,
  GrammarLabMethodId,
  GrammarLabSnapshot,
  GrammarSrsEntry,
  GrammarTopicLab,
  GrammarTopicLabDrill,
  MeaningFirstItem,
  MinimalPairDrillItem,
  ProductionItem,
  SrsVariantQuestion,
  TransformationChain,
} from "@/lib/ingilizce/grammar-lab-types";
import type { GrammarLevelId } from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import {
  NORMAL_SPEAK_RATE,
  SLOW_SPEAK_RATE,
  speakText,
  stopSpeech,
  unlockAudioPlayback,
} from "@/lib/ingilizce/speech";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import {
  GrammarExamplesModal,
  type GrammarExampleModalTab,
} from "./grammar-examples-modal";
import {
  GrammarInsightCallout,
  HighlightedText,
} from "./grammar-insight-callout";
import type { GrammarLabSessionMode } from "./grammar-lab-hub";
import { RepeatSentenceButton } from "./grammar-speak-context";
import { SpeakButton } from "./speak-button";

export interface GrammarLabSessionProps {
  mode: GrammarLabSessionMode;
  levelFilter: GrammarLevelId | "ALL";
  snapshot: GrammarLabSnapshot;
  settings: EnglishSettings;
  onBack: () => void;
  onOpenUnit: (unitId: string) => void;
  onSwitchMode: (mode: GrammarLabSessionMode) => void;
  onMarkCompleted: (methodId: GrammarLabMethodId, itemId: string) => void;
  onMarkTopicDrillCompleted: (topicId: string, drillId: string) => void;
  onRecordMistake: (payload: RecordLabMistakePayload) => void;
  onRecordSrsReview: (entryId: string, correct: boolean) => void;
  onRemoveMistake: (entryId: string) => void;
}

function UnitLinkButton({
  unitId,
  onOpenUnit,
}: {
  unitId: string;
  onOpenUnit: (unitId: string) => void;
}) {
  const unit = getGrammarUnitById(unitId);
  if (!unit) return null;
  return (
    <button
      type="button"
      data-testid={`grammar-lab-unit-link-${unitId}`}
      onClick={() => onOpenUnit(unitId)}
      className="inline-flex min-h-[38px] items-center gap-1.5 text-[12.5px] font-medium text-foreground/80 underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/50"
    >
      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        İlgili ünite: {unit.level} · {unit.title}
      </span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    </button>
  );
}

function MistakeLoggedNotice() {
  return (
    <div
      data-testid="grammar-lab-mistake-logged"
      className="flex items-center gap-2 text-[12px] text-rose-700 dark:text-rose-300"
    >
      <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        Kişisel Hata Defterine eklendi · 1 gün sonra farklı bir cümleyle tekrar
        sorulacak.
      </span>
    </div>
  );
}

function filterByLevel<T extends { level: GrammarLevelId }>(
  items: readonly T[],
  levelFilter: GrammarLevelId | "ALL"
): T[] {
  if (levelFilter === "ALL") return [...items];
  const filtered = items.filter((item) => item.level === levelFilter);
  return filtered.length > 0 ? filtered : [...items];
}

/**
 * 1. ÖNCE ANLAM FARKI, SONRA ADI (Meaning-First Discovery)
 */
function MeaningFirstStage({
  item,
  settings,
  onComplete,
  onMistake,
  onNext,
  onOpenUnit,
  isLast,
}: {
  item: MeaningFirstItem;
  settings: EnglishSettings;
  onComplete: () => void;
  onMistake: () => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
  isLast: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [examplesModalTab, setExamplesModalTab] = useState<"A" | "B" | null>(
    null
  );
  const answered = selected !== null;
  const isCorrect = selected === item.correctIndex;
  const extraExamples = useMemo(
    () => getMeaningFirstExamples(item.id),
    [item.id]
  );

  const modalTabs = useMemo<GrammarExampleModalTab[]>(() => {
    if (!extraExamples) return [];
    return [
      {
        id: "A",
        label: `Cümle A · ${item.contrastTagA}`,
        subtitle: item.meaningATr,
        examples: extraExamples.sideA,
      },
      {
        id: "B",
        label: `Cümle B · ${item.contrastTagB}`,
        subtitle: item.meaningBTr,
        examples: extraExamples.sideB,
      },
    ];
  }, [extraExamples, item.contrastTagA, item.contrastTagB, item.meaningATr, item.meaningBTr]);

  // Portal adaptörü: kaynaktaki "yeni soruda seçimi sıfırla" etkisinin
  // React Compiler uyumlu render-phase karşılığı.
  const [previousItemId, setPreviousItemId] = useState(item.id);
  if (previousItemId !== item.id) {
    setPreviousItemId(item.id);
    setSelected(null);
    setExamplesModalTab(null);
  }

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    if (idx === item.correctIndex) {
      triggerHaptic("success", settings.haptics);
      onComplete();
    } else {
      triggerHaptic("error", settings.haptics);
      onMistake();
    }
  };

  return (
    <div data-testid="stage-meaning-first" className="space-y-5">
      {/* Side-by-side sentences — grammar jargon strictly hidden before answer */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(
          [
            {
              key: "A" as const,
              sentence: item.sentenceA,
              highlight: item.highlightA,
              tag: item.contrastTagA,
              meaning: item.meaningATr,
              extraCount: extraExamples?.sideA.length ?? 0,
            },
            {
              key: "B" as const,
              sentence: item.sentenceB,
              highlight: item.highlightB,
              tag: item.contrastTagB,
              meaning: item.meaningBTr,
              extraCount: extraExamples?.sideB.length ?? 0,
            },
          ] as const
        ).map((card) => {
          const canOpenExamples = answered && card.extraCount > 0;
          return (
            <div
              key={card.key}
              className={cn(
                "glass-card relative flex flex-col justify-between rounded-2xl transition-colors",
                canOpenExamples && "hover:border-teal-600/45 dark:hover:border-teal-400/40"
              )}
            >
              <div className="absolute top-2 right-2 z-10 flex items-center gap-0.5">
                <SpeakButton
                  text={card.sentence}
                  accent={settings.accent}
                  rate={settings.rate}
                  size="sm"
                  testId={`meaning-speak-${card.key}`}
                  ariaLabel={`Cümle ${card.key} sesini dinle`}
                />
                <RepeatSentenceButton
                  text={card.sentence}
                  tr={card.meaning}
                  highlight={card.highlight}
                  contextLabel={`Anlam Farkı · Cümle ${card.key}`}
                  testId={`meaning-repeat-${card.key}`}
                  ariaLabel={`Cümle ${card.key} cümlesini mikrofonla tekrar et`}
                />
              </div>

              {canOpenExamples ? (
                <button
                  type="button"
                  data-testid={`meaning-examples-card-${card.key}`}
                  aria-label={`Cümle ${card.key} (${card.tag}) için ${card.extraCount} hazır örneği gör`}
                  onClick={() => {
                    triggerHaptic("tap", settings.haptics);
                    setExamplesModalTab(card.key);
                  }}
                  className="group flex h-full w-full cursor-pointer flex-col justify-between gap-3 rounded-2xl p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5"
                >
                  <div className="pr-24">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                      CÜMLE {card.key}
                    </span>
                  </div>

                  <p className="text-[17px] leading-snug font-medium tracking-[-0.01em] text-foreground">
                    <HighlightedText
                      sentence={card.sentence}
                      highlight={card.highlight}
                    />
                  </p>

                  <div className="space-y-1.5 border-t border-border/70 pt-2.5">
                    <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                      {card.tag}
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                      {card.meaning}
                    </p>
                    <div className="inline-flex items-center gap-1 pt-0.5 text-[12px] font-medium text-teal-700 transition-transform group-hover:translate-x-0.5 dark:text-teal-300">
                      <span>+{card.extraCount} hazır örnek gör</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </div>
                </button>
              ) : (
                <div className="flex flex-col justify-between gap-3 p-4 sm:p-5">
                  <div className="pr-12">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground">
                      CÜMLE {card.key}
                    </span>
                  </div>

                  <p className="text-[17px] leading-snug font-medium tracking-[-0.01em] text-foreground">
                    <HighlightedText
                      sentence={card.sentence}
                      highlight={card.highlight}
                    />
                  </p>

                  {answered ? (
                    <div className="space-y-1 border-t border-border/70 pt-2.5">
                      <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                        {card.tag}
                      </div>
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        {card.meaning}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Meaning discovery question */}
      <div className="space-y-3">
        <div className="px-0.5">
          <div className="font-mono text-[11px] text-muted-foreground">
            {item.level} · ÖNCE ANLAMI SEZ
          </div>
          <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.015em] text-foreground">
            {item.questionTr}
          </h2>
        </div>

        <div className="space-y-2.5">
          {item.options.map((option, idx) => {
            const isChosen = selected === idx;
            const isRightOption = idx === item.correctIndex;
            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                data-testid={`meaning-option-${idx}`}
                onClick={() => handleSelect(idx)}
                className={cn(
                  "flex min-h-[54px] w-full items-start gap-3 rounded-2xl border px-4 py-3.5 text-left text-[14px] leading-snug transition-colors",
                  !answered
                    ? "border-border bg-card text-foreground hover:border-foreground/30 hover:bg-foreground/[0.02]"
                    : isRightOption
                      ? "border-teal-600/50 bg-teal-600/[0.08] text-foreground dark:border-teal-400/45 dark:bg-teal-400/[0.1]"
                      : isChosen
                        ? "border-rose-500/50 bg-rose-500/[0.08] text-foreground dark:border-rose-400/45"
                        : "border-border/60 bg-card/60 text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold",
                    answered && isRightOption
                      ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-zinc-950"
                      : answered && isChosen
                        ? "bg-rose-600 text-white"
                        : "bg-secondary text-foreground/80"
                  )}
                >
                  {answered && isRightOption ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : answered && isChosen ? (
                    <X className="h-3.5 w-3.5" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span className="flex-1">{option}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Post-answer "Aha!" Grammar Rule Name Reveal */}
      <AnimatePresence>
        {answered ? (
          <m.div
            key="meaning-reveal"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            data-testid="meaning-rule-reveal"
            className="glass-card space-y-4 rounded-2xl p-4 sm:p-5"
          >
            <div className="space-y-1">
              <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                ŞİMDİ ADINI KOYALIM
              </div>
              <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground">
                {item.revealedRuleName}
              </h3>
            </div>

            <GrammarInsightCallout
              variant="rule"
              label="Kural Özeti"
              text={item.ahaSummaryTr}
            />

            {!isCorrect ? <MistakeLoggedNotice /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <UnitLinkButton unitId={item.unitId} onOpenUnit={onOpenUnit} />
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="lab-next-btn"
                onClick={onNext}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
              >
                <span>{isLast ? "Oturumu Bitir" : "Sonraki Karşılaştırma"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </m.button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>

      <GrammarExamplesModal
        open={examplesModalTab !== null}
        onClose={() => setExamplesModalTab(null)}
        title={item.revealedRuleName}
        level={item.level}
        insightTr={item.ahaSummaryTr}
        tabs={modalTabs}
        initialTabId={examplesModalTab ?? "A"}
        accent={settings.accent}
        rate={settings.rate}
      />
    </div>
  );
}

/**
 * 2. MİNİMAL ÇİFTLER (Contrastive Micro-Shift)
 */
function MinimalPairStage({
  item,
  settings,
  onComplete,
  onMistake,
  onNext,
  onOpenUnit,
  isLast,
}: {
  item: MinimalPairDrillItem;
  settings: EnglishSettings;
  onComplete: () => void;
  onMistake: () => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
  isLast: boolean;
}) {
  const [selected, setSelected] = useState<0 | 1 | null>(null);
  const [examplesModalTab, setExamplesModalTab] = useState<
    "side0" | "side1" | null
  >(null);
  const answered = selected !== null;
  const isCorrect = selected === item.correctIndex;
  const extraExamples = useMemo(
    () => getMinimalPairExamples(item.id),
    [item.id]
  );

  const modalTabs = useMemo<GrammarExampleModalTab[]>(() => {
    if (!extraExamples) return [];
    return [
      {
        id: "side0",
        label: item.choices[0],
        subtitle: item.sentence0Tr,
        examples: extraExamples.side0,
      },
      {
        id: "side1",
        label: item.choices[1],
        subtitle: item.sentence1Tr,
        examples: extraExamples.side1,
      },
    ];
  }, [extraExamples, item.choices, item.sentence0Tr, item.sentence1Tr]);

  // Portal adaptörü: kaynaktaki "yeni soruda seçimi sıfırla" etkisinin
  // React Compiler uyumlu render-phase karşılığı.
  const [previousPairItemId, setPreviousPairItemId] = useState(item.id);
  if (previousPairItemId !== item.id) {
    setPreviousPairItemId(item.id);
    setSelected(null);
    setExamplesModalTab(null);
  }

  const handleChoose = (idx: 0 | 1) => {
    if (answered) return;
    setSelected(idx);
    if (idx === item.correctIndex) {
      triggerHaptic("success", settings.haptics);
      onComplete();
    } else {
      triggerHaptic("error", settings.haptics);
      onMistake();
    }
  };

  const segments = item.templateSentence.split("___");
  const displayBlank = answered
    ? item.choices[item.correctIndex]
    : "______";

  return (
    <div data-testid="stage-minimal-pairs" className="space-y-5">
      <div className="glass-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-muted-foreground">
          <span>{item.pairLabel}</span>
          <span>{item.level}</span>
        </div>

        <div className="space-y-1.5">
          <div className="text-[12px] font-medium text-muted-foreground">
            Anlatmak istediğin anlam
          </div>
          <p className="text-[15px] leading-snug font-medium text-foreground">
            {item.scenarioTr}
          </p>
        </div>

        <div className="border-t border-border/70 pt-4">
          <p className="text-[20px] leading-snug font-semibold tracking-[-0.02em] text-foreground sm:text-[22px]">
            {segments[0]}
            <span
              className={cn(
                "mx-1 inline-block rounded-lg border-b-2 px-2 py-0.5 transition-colors",
                !answered
                  ? "border-foreground/40 bg-secondary/70 font-mono text-[16px] text-muted-foreground"
                  : "border-teal-600 bg-teal-600/12 text-teal-800 dark:border-teal-400 dark:bg-teal-400/15 dark:text-teal-200"
              )}
            >
              {displayBlank}
            </span>
            {segments[1] ?? ""}
          </p>
        </div>
      </div>

      {/* Two micro-shift buttons */}
      <div className="grid grid-cols-2 gap-3">
        {item.choices.map((choice, rawIdx) => {
          const idx = rawIdx as 0 | 1;
          const isChosen = selected === idx;
          const isRight = idx === item.correctIndex;
          return (
            <m.button
              key={choice}
              type="button"
              disabled={answered}
              whileTap={answered ? undefined : { scale: 0.98 }}
              transition={SPRING_BUTTON}
              data-testid={`minimal-choice-${idx}`}
              onClick={() => handleChoose(idx)}
              className={cn(
                "flex min-h-[64px] items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-center text-[16px] font-semibold tracking-[-0.01em] transition-colors",
                !answered
                  ? "border-border bg-card text-foreground hover:border-foreground/35 hover:bg-foreground/[0.025]"
                  : isRight
                    ? "border-teal-600/55 bg-teal-600/[0.1] text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
                    : isChosen
                      ? "border-rose-500/55 bg-rose-500/[0.1] text-rose-800 dark:border-rose-400/50 dark:text-rose-200"
                      : "border-border/60 bg-card/60 text-muted-foreground"
              )}
            >
              <span>{choice}</span>
              {answered && isRight ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : null}
              {answered && isChosen && !isRight ? (
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : null}
            </m.button>
          );
        })}
      </div>

      {/* Full side-by-side pair comparison after answering — clickable cards open ready-made extra examples */}
      <AnimatePresence>
        {answered ? (
          <m.div
            key="minimal-reveal"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            data-testid="minimal-pair-reveal"
            className="glass-card space-y-4 rounded-2xl p-4 sm:p-5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    tabId: "side0" as const,
                    choice: item.choices[0],
                    en: item.sentence0En,
                    tr: item.sentence0Tr,
                    active: item.correctIndex === 0,
                    extraCount: extraExamples?.side0.length ?? 0,
                  },
                  {
                    tabId: "side1" as const,
                    choice: item.choices[1],
                    en: item.sentence1En,
                    tr: item.sentence1Tr,
                    active: item.correctIndex === 1,
                    extraCount: extraExamples?.side1.length ?? 0,
                  },
                ] as const
              ).map((side, i) => (
                <div
                  key={side.tabId}
                  className={cn(
                    "relative rounded-xl border transition-colors",
                    side.active
                      ? "border-teal-600/35 bg-teal-600/[0.05] hover:border-teal-600/55 dark:border-teal-400/30 dark:hover:border-teal-400/50"
                      : "border-border/75 bg-background/40 hover:border-foreground/30"
                  )}
                >
                  <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5">
                    <SpeakButton
                      text={side.en}
                      accent={settings.accent}
                      rate={settings.rate}
                      size="sm"
                      testId={`minimal-speak-${i}`}
                      ariaLabel={`${side.choice} örnek cümlesini dinle`}
                    />
                    <RepeatSentenceButton
                      text={side.en}
                      tr={side.tr}
                      highlight={side.choice}
                      contextLabel={`Minimal Çift · ${side.choice}`}
                      testId={`minimal-repeat-${i}`}
                      ariaLabel={`${side.choice} örnek cümlesini mikrofonla tekrar et`}
                    />
                  </div>

                  <button
                    type="button"
                    data-testid={`minimal-examples-card-${i}`}
                    aria-label={`${side.choice} için ${side.extraCount} hazır örneği gör`}
                    onClick={() => {
                      if (side.extraCount > 0) {
                        triggerHaptic("tap", settings.haptics);
                        setExamplesModalTab(side.tabId);
                      }
                    }}
                    className="group flex h-full w-full cursor-pointer flex-col justify-between gap-2.5 rounded-xl p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div>
                      <div className="pr-24">
                        <span className="font-mono text-[11.5px] font-semibold text-foreground/80">
                          {side.choice}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[14.5px] leading-snug font-medium text-foreground">
                        {side.en}
                      </p>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                        {side.tr}
                      </p>
                    </div>

                    {side.extraCount > 0 ? (
                      <div className="inline-flex items-center gap-1 border-t border-border/60 pt-2 text-[12px] font-medium text-teal-700 transition-transform group-hover:translate-x-0.5 dark:text-teal-300">
                        <span>+{side.extraCount} hazır örnek daha gör</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                    ) : null}
                  </button>
                </div>
              ))}
            </div>

            <GrammarInsightCallout
              variant="nuance"
              label="Anlam Nüansı"
              text={item.shiftExplanationTr}
            />

            {!isCorrect ? <MistakeLoggedNotice /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <UnitLinkButton unitId={item.unitId} onOpenUnit={onOpenUnit} />
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="lab-next-btn"
                onClick={onNext}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
              >
                <span>{isLast ? "Oturumu Bitir" : "Sonraki Çift"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </m.button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>

      <GrammarExamplesModal
        open={examplesModalTab !== null}
        onClose={() => setExamplesModalTab(null)}
        title={`${item.pairLabel} · Hazır Örnekler`}
        level={item.level}
        insightTr={item.shiftExplanationTr}
        tabs={modalTabs}
        initialTabId={examplesModalTab ?? "side0"}
        accent={settings.accent}
        rate={settings.rate}
      />
    </div>
  );
}

/**
 * Ortak Dual-Mode (Öbeklerle Kur | Klavyeyle Yaz) Cümle Üretim Çalışma Alanı
 * Hem Dönüştürme Laboratuvarı hem Cümle İnşası tarafından kullanılır.
 */
function DualProductionComposer({
  seedKey,
  bankChunks,
  acceptedAnswers,
  canonicalAnswer,
  hasTraps,
  hapticsEnabled,
  accent,
  rate,
  noteTr,
  unitId,
  nextLabel,
  onResult,
  onNext,
  onOpenUnit,
}: {
  seedKey: string;
  bankChunks: string[];
  acceptedAnswers: readonly string[];
  canonicalAnswer: string;
  hasTraps: boolean;
  hapticsEnabled: boolean;
  accent: "en-US" | "en-GB";
  rate: number;
  noteTr: string;
  unitId: string;
  nextLabel: string;
  onResult: (correct: boolean) => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
}) {
  const [inputMode, setInputMode] = useState<"chips" | "type">("chips");
  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [typedText, setTypedText] = useState("");
  const [evaluation, setEvaluation] = useState<SentenceEvaluationResult | null>(
    null
  );
  const reportedWrongRef = useRef(false);

  const shuffledBank = useMemo(
    () => deterministicShuffle(bankChunks, seedKey),
    [bankChunks, seedKey]
  );

  const [previousSeedKey, setPreviousSeedKey] = useState(seedKey);
  if (previousSeedKey !== seedKey) {
    setPreviousSeedKey(seedKey);
    setPickedIndices([]);
    setTypedText("");
    setEvaluation(null);
  }
  useEffect(() => {
    reportedWrongRef.current = false;
  }, [seedKey]);

  const currentAnswer =
    inputMode === "chips"
      ? pickedIndices.map((idx) => shuffledBank[idx]).join(" ")
      : typedText.trim();

  const canCheck = currentAnswer.length > 0;

  const handleToggleChip = (idx: number) => {
    if (evaluation?.correct) return;
    triggerHaptic("tap", hapticsEnabled);
    if (evaluation) setEvaluation(null);
    setPickedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleRemovePicked = (pos: number) => {
    if (evaluation?.correct) return;
    triggerHaptic("tap", hapticsEnabled);
    if (evaluation) setEvaluation(null);
    setPickedIndices((prev) => prev.filter((_, i) => i !== pos));
  };

  const handleCheck = () => {
    if (!canCheck) return;
    const res = evaluateSentenceProduction(
      currentAnswer,
      acceptedAnswers,
      canonicalAnswer
    );
    setEvaluation(res);
    if (res.correct) {
      triggerHaptic("success", hapticsEnabled);
      onResult(true);
    } else {
      triggerHaptic("error", hapticsEnabled);
      if (!reportedWrongRef.current) {
        reportedWrongRef.current = true;
        onResult(false);
      }
    }
  };

  const handleClear = () => {
    setPickedIndices([]);
    setTypedText("");
    setEvaluation(null);
  };

  return (
    <div className="space-y-4">
      {/* Mode switcher: Öbeklerle Kur | Klavyeyle Yaz */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Yanıt yöntemi"
          className="inline-flex rounded-xl border border-border bg-background/60 p-1"
        >
          <button
            type="button"
            data-testid="composer-mode-chips"
            aria-pressed={inputMode === "chips"}
            onClick={() => {
              setInputMode("chips");
              setEvaluation(null);
            }}
            className={cn(
              "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors",
              inputMode === "chips"
                ? "bg-card text-foreground shadow-xs ring-1 ring-border/70"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Öbeklerle Kur</span>
          </button>
          <button
            type="button"
            data-testid="composer-mode-type"
            aria-pressed={inputMode === "type"}
            onClick={() => {
              setInputMode("type");
              setEvaluation(null);
            }}
            className={cn(
              "inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors",
              inputMode === "type"
                ? "bg-card text-foreground shadow-xs ring-1 ring-border/70"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Klavyeyle Yaz</span>
          </button>
        </div>

        {canCheck && !evaluation?.correct ? (
          <button
            type="button"
            onClick={handleClear}
            className="text-[12px] font-medium text-muted-foreground hover:text-foreground"
          >
            Temizle
          </button>
        ) : null}
      </div>

      {inputMode === "chips" ? (
        <div className="space-y-3">
          {/* Assembled sentence drop zone */}
          <div
            data-testid="composer-answer-zone"
            className={cn(
              "min-h-[72px] rounded-2xl border p-3.5 transition-colors",
              evaluation?.correct
                ? "border-teal-600/50 bg-teal-600/[0.06] dark:border-teal-400/45"
                : evaluation && !evaluation.correct
                  ? "border-rose-500/45 bg-rose-500/[0.05]"
                  : "border-border bg-card/70"
            )}
          >
            {pickedIndices.length === 0 ? (
              <p className="py-2 text-[13.5px] text-muted-foreground/80">
                Aşağıdaki öbeklere sırayla dokunarak cümleyi kur…
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {pickedIndices.map((bankIdx, pos) => (
                  <button
                    key={`${bankIdx}-${pos}`}
                    type="button"
                    disabled={Boolean(evaluation?.correct)}
                    onClick={() => handleRemovePicked(pos)}
                    className="inline-flex min-h-[38px] items-center rounded-xl border border-foreground/20 bg-card px-3 text-[14px] font-medium text-foreground shadow-xs transition-colors hover:border-foreground/40"
                  >
                    {shuffledBank[bankIdx]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {hasTraps ? (
            <p className="px-0.5 text-[11.5px] text-muted-foreground">
              Dikkat: Havuzda elenmesi gereken tuzak öbekler bulunur.
            </p>
          ) : null}

          {/* Available chunk bank */}
          <div
            data-testid="composer-chunk-bank"
            className="flex flex-wrap gap-2"
          >
            {shuffledBank.map((chunk, idx) => {
              const used = pickedIndices.includes(idx);
              return (
                <button
                  key={`${seedKey}-c-${idx}`}
                  type="button"
                  disabled={used || Boolean(evaluation?.correct)}
                  data-testid={`composer-chip-${idx}`}
                  onClick={() => handleToggleChip(idx)}
                  className={cn(
                    "inline-flex min-h-[42px] items-center rounded-xl border px-3.5 text-[14px] font-medium transition-colors",
                    used
                      ? "border-dashed border-border/70 bg-transparent text-transparent select-none"
                      : "border-border bg-card text-foreground hover:border-foreground/35 hover:bg-foreground/[0.03]"
                  )}
                >
                  {chunk}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={typedText}
            disabled={Boolean(evaluation?.correct)}
            onChange={(e) => {
              setTypedText(e.target.value);
              if (evaluation) setEvaluation(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canCheck && !evaluation?.correct) {
                e.preventDefault();
                handleCheck();
              }
            }}
            data-testid="composer-type-input"
            aria-label="İngilizce cümleni yaz"
            placeholder="İngilizce cümleyi yaz (ör. kısaltmalı veya tam biçimde)…"
            className="glass-control min-h-[52px] w-full rounded-2xl px-4 text-[15px] text-foreground placeholder:text-muted-foreground/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <p className="px-0.5 text-[11.5px] text-muted-foreground">
            Kısaltmalar (don&apos;t / do not) ve noktalama işaretleri esnek
            değerlendirilir.
          </p>
        </div>
      )}

      {/* Primary check CTA when not yet solved */}
      {!evaluation?.correct ? (
        <div className="flex items-center gap-2.5">
          <m.button
            type="button"
            disabled={!canCheck}
            whileTap={canCheck ? { scale: 0.98 } : undefined}
            transition={SPRING_BUTTON}
            data-testid="composer-check-btn"
            onClick={handleCheck}
            className={cn(
              "inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl px-5 text-[14px] font-semibold transition-opacity",
              canCheck
                ? "bg-primary text-primary-foreground hover:opacity-92"
                : "cursor-not-allowed bg-secondary text-muted-foreground"
            )}
          >
            Kontrol Et
          </m.button>
        </div>
      ) : null}

      {/* Feedback panel */}
      <AnimatePresence>
        {evaluation ? (
          <m.div
            key={evaluation.correct ? "ok" : "err"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            data-testid="composer-feedback"
            className="glass-card space-y-3 rounded-2xl p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div
                  className={cn(
                    "font-mono text-[11px] font-semibold",
                    evaluation.correct
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-rose-700 dark:text-rose-300"
                  )}
                >
                  {evaluation.correct ? "DOĞRU YAPI" : "DÜZELTME VE HEDEF YAPI"}
                </div>
                <p className="text-[16px] font-semibold text-foreground">
                  {canonicalAnswer}
                </p>
              </div>
              <SpeakButton
                text={canonicalAnswer}
                accent={accent}
                rate={rate}
                size="sm"
                testId="composer-canonical-speak"
              />
            </div>

            {!evaluation.correct && evaluation.wordDiff.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border/70 bg-background/50 px-3 py-2 text-[13px]">
                <span className="mr-1 text-[11.5px] text-muted-foreground">
                  Senin cümlen:
                </span>
                {evaluation.wordDiff.map((w, i) => (
                  <span
                    key={i}
                    className={cn(
                      "rounded px-1 font-medium",
                      w.ok
                        ? "text-foreground"
                        : "bg-rose-500/15 text-rose-700 line-through dark:text-rose-300"
                    )}
                  >
                    {w.token}
                  </span>
                ))}
              </div>
            ) : null}

            <GrammarInsightCallout
              variant="transform"
              label="Yapı İpucu"
              text={noteTr}
            />

            {!evaluation.correct ? <MistakeLoggedNotice /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <UnitLinkButton unitId={unitId} onOpenUnit={onOpenUnit} />
              <div className="flex items-center gap-2">
                {!evaluation.correct ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="glass-control inline-flex min-h-[42px] items-center rounded-xl px-3.5 text-[13px] font-medium text-foreground"
                  >
                    Tekrar Dene
                  </button>
                ) : null}
                <m.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_BUTTON}
                  data-testid="lab-next-btn"
                  onClick={onNext}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
                >
                  <span>{nextLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </m.button>
              </div>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/**
 * 3. DÖNÜŞTÜRME LABORATUVARI (Multi-Form Transformation Chains)
 */
function TransformationStage({
  chain,
  settings,
  onChainComplete,
  onStepMistake,
  onNextChain,
  onOpenUnit,
  isLastChain,
}: {
  chain: TransformationChain;
  settings: EnglishSettings;
  onChainComplete: () => void;
  onStepMistake: (stepId: string, canonical: string, note: string) => void;
  onNextChain: () => void;
  onOpenUnit: (unitId: string) => void;
  isLastChain: boolean;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [solvedSteps, setSolvedSteps] = useState<Set<string>>(() => new Set());

  // Portal adaptörü: yeni zincir başlayınca adım ve çözülen adımlar sıfırlanır.
  const [previousChainId, setPreviousChainId] = useState(chain.id);
  if (previousChainId !== chain.id) {
    setPreviousChainId(chain.id);
    setStepIdx(0);
    setSolvedSteps(new Set());
  }

  const step = chain.steps[stepIdx] ?? chain.steps[0];
  const isLastStep = stepIdx >= chain.steps.length - 1;

  const bankChunks = useMemo(
    () => [...step.chunks, ...(step.distractors ?? [])],
    [step.chunks, step.distractors]
  );

  const handleResult = (correct: boolean) => {
    if (correct) {
      setSolvedSteps((prev) => {
        const next = new Set(prev);
        next.add(step.id);
        if (next.size >= chain.steps.length) {
          onChainComplete();
        }
        return next;
      });
    } else {
      onStepMistake(step.id, step.canonicalAnswer, step.transformNoteTr);
    }
  };

  const handleAdvance = () => {
    if (!isLastStep) {
      setStepIdx((i) => i + 1);
    } else {
      onChainComplete();
      onNextChain();
    }
  };

  return (
    <div data-testid="stage-transformation" className="space-y-5">
      {/* Pinned Anchor Base Sentence */}
      <div className="glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="font-mono text-[11px] text-muted-foreground">
              TEMEL CÜMLE · {chain.level} · {chain.title}
            </div>
            <p className="text-[18px] leading-snug font-semibold tracking-[-0.015em] text-foreground">
              {chain.baseSentenceEn}
            </p>
            <p className="text-[13px] text-muted-foreground">
              {chain.baseSentenceTr}
            </p>
          </div>
          <SpeakButton
            text={chain.baseSentenceEn}
            accent={settings.accent}
            rate={settings.rate}
            size="sm"
            testId="transform-base-speak"
          />
        </div>

        {/* Horizontal step chain indicator */}
        <div
          role="group"
          aria-label="Dönüştürme adımları"
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto border-t border-border/70 pt-3"
        >
          {chain.steps.map((s, idx) => {
            const done = solvedSteps.has(s.id);
            const active = idx === stepIdx;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`transform-step-tab-${idx}`}
                onClick={() => setStepIdx(idx)}
                className={cn(
                  "inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                  active
                    ? "border-foreground bg-primary text-primary-foreground"
                    : done
                      ? "border-teal-600/35 bg-teal-600/[0.08] text-teal-800 dark:border-teal-400/35 dark:text-teal-200"
                      : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                )}
              >
                {done ? (
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <span className="font-mono text-[10.5px]">{idx + 1}.</span>
                )}
                <span>{s.targetLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Transformation Step */}
      <div className="space-y-4">
        <div className="px-0.5">
          <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
            HEDEF BİÇİM: {step.targetLabel.toUpperCase()}
          </div>
          <h2 className="mt-1 text-[16px] font-semibold text-foreground">
            {step.instructionTr}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-muted-foreground">
            Hedef anlam: “{step.targetMeaningTr}”
          </p>
        </div>

        <DualProductionComposer
          seedKey={step.id}
          bankChunks={bankChunks}
          acceptedAnswers={step.acceptedAnswers}
          canonicalAnswer={step.canonicalAnswer}
          hasTraps={Boolean(step.distractors && step.distractors.length > 0)}
          hapticsEnabled={settings.haptics}
          accent={settings.accent}
          rate={settings.rate}
          noteTr={step.transformNoteTr}
          unitId={chain.unitId}
          nextLabel={
            !isLastStep
              ? `Sıradaki: ${chain.steps[stepIdx + 1].targetLabel}`
              : isLastChain
                ? "Oturumu Bitir"
                : "Sonraki Zincir"
          }
          onResult={handleResult}
          onNext={handleAdvance}
          onOpenUnit={onOpenUnit}
        />
      </div>
    </div>
  );
}

/**
 * 4. CÜMLE İNŞASI (Active Production from Turkish Intent)
 */
function ProductionStage({
  item,
  settings,
  onComplete,
  onMistake,
  onNext,
  onOpenUnit,
  isLast,
}: {
  item: ProductionItem;
  settings: EnglishSettings;
  onComplete: () => void;
  onMistake: () => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
  isLast: boolean;
}) {
  const [hintOpen, setHintOpen] = useState(false);

  // Portal adaptörü: yeni soruya geçince ipucu paneli kapanır.
  const [previousHintItemId, setPreviousHintItemId] = useState(item.id);
  if (previousHintItemId !== item.id) {
    setPreviousHintItemId(item.id);
    setHintOpen(false);
  }

  const bankChunks = useMemo(
    () => [...item.correctChunks, ...item.trapChunks],
    [item.correctChunks, item.trapChunks]
  );

  return (
    <div data-testid="stage-production" className="space-y-5">
      <div className="glass-card space-y-3 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-muted-foreground">
          <span>{item.register} · TÜRKÇE NİYETTEN ÜRET</span>
          <span>{item.level}</span>
        </div>

        <h2 className="text-[19px] leading-snug font-semibold tracking-[-0.02em] text-foreground sm:text-[21px]">
          “{item.intentTr}”
        </h2>

        <div className="pt-1">
          <button
            type="button"
            data-testid="production-hint-toggle"
            aria-expanded={hintOpen}
            onClick={() => setHintOpen((o) => !o)}
            className="inline-flex min-h-[34px] items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-150",
                hintOpen && "rotate-180"
              )}
              aria-hidden="true"
            />
            <span>{hintOpen ? "Yapı ipucunu gizle" : "Yapı ipucu göster"}</span>
          </button>

          {hintOpen ? (
            <p
              data-testid="production-hint-text"
              className="mt-1.5 rounded-xl border border-border/70 bg-background/50 px-3 py-2 text-[12.5px] text-muted-foreground"
            >
              {item.structureHintTr}
            </p>
          ) : null}
        </div>
      </div>

      <DualProductionComposer
        seedKey={item.id}
        bankChunks={bankChunks}
        acceptedAnswers={item.acceptedAnswers}
        canonicalAnswer={item.canonicalAnswer}
        hasTraps={item.trapChunks.length > 0}
        hapticsEnabled={settings.haptics}
        accent={settings.accent}
        rate={settings.rate}
        noteTr={item.whyTr}
        unitId={item.unitId}
        nextLabel={isLast ? "Oturumu Bitir" : "Sonraki Cümle"}
        onResult={(ok) => {
          if (ok) onComplete();
          else onMistake();
        }}
        onNext={onNext}
        onOpenUnit={onOpenUnit}
      />
    </div>
  );
}

/**
 * 5. KULAĞA YERLEŞTİRME (Audio Patterning — Ear-First Grammar)
 * Metin cevap verilene kadar kesinlikle GİZLİDİR.
 */
function AudioPatternStage({
  item,
  settings,
  onComplete,
  onMistake,
  onNext,
  onOpenUnit,
  isLast,
}: {
  item: AudioPatternItem;
  settings: EnglishSettings;
  onComplete: () => void;
  onMistake: () => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
  isLast: boolean;
}) {
  const [selected, setSelected] = useState<0 | 1 | null>(null);
  const [playingSlot, setPlayingSlot] = useState<"A" | "B" | "FIX" | null>(
    null
  );
  const [listenedSlots, setListenedSlots] = useState<Set<"A" | "B">>(
    () => new Set()
  );

  // Portal adaptörü: yeni soruya geçince ses durur ve ses/oynanmış durumları sıfırlanır.
  const [previousAudioItemId, setPreviousAudioItemId] = useState(item.id);
  if (previousAudioItemId !== item.id) {
    setPreviousAudioItemId(item.id);
    setSelected(null);
    setPlayingSlot(null);
    setListenedSlots(new Set());
  }
  useEffect(() => {
    stopSpeech();
  }, [item.id]);

  const mountedRef = useRef(true);

  const answered = selected !== null;
  const isCorrect = selected === item.correctIndex;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopSpeech();
    };
  }, []);


  const playClip = useCallback(
    (slot: "A" | "B" | "FIX", text: string, speed: "normal" | "slow") => {
      unlockAudioPlayback();
      triggerHaptic("tap", settings.haptics);
      if (slot === "A" || slot === "B") {
        setListenedSlots((prev) => new Set(prev).add(slot));
      }
      setPlayingSlot(slot);
      const started = speakText(text, {
        accent: settings.accent,
        rate: speed === "slow" ? SLOW_SPEAK_RATE : NORMAL_SPEAK_RATE,
        engine: settings.ttsEngine,
        voice: settings.ttsVoice,
        onStart: () => {
          if (mountedRef.current) setPlayingSlot(slot);
        },
        onEnd: () => {
          if (mountedRef.current) setPlayingSlot(null);
        },
        onCancel: () => {
          if (mountedRef.current) setPlayingSlot(null);
        },
        onError: () => {
          if (mountedRef.current) setPlayingSlot(null);
        },
      });
      if (!started && mountedRef.current) {
        setPlayingSlot(null);
      }
    },
    [settings.accent, settings.haptics, settings.ttsEngine, settings.ttsVoice]
  );

  const handleDecide = (choice: 0 | 1) => {
    if (answered) return;
    stopSpeech();
    setPlayingSlot(null);
    setSelected(choice);
    if (choice === item.correctIndex) {
      triggerHaptic("success", settings.haptics);
      onComplete();
    } else {
      triggerHaptic("error", settings.haptics);
      onMistake();
    }
  };

  const decisionLabels: [string, string] =
    item.mode === "judge"
      ? ["Kulağa Doğru", "Kulağa Yanlış"]
      : ["Ses A Doğru", "Ses B Doğru"];

  return (
    <div data-testid="stage-audio-pattern" className="space-y-5">
      <div className="glass-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-muted-foreground">
          <span>
            {item.mode === "judge"
              ? "KULAK YARGICI · METİN GİZLİ"
              : "İKİ SES KIYASLA · METİN GİZLİ"}
          </span>
          <span>{item.level}</span>
        </div>

        <h2 className="text-[16px] font-semibold text-foreground">
          {item.promptTr}
        </h2>

        {/* Acoustic Player(s) */}
        {item.mode === "judge" ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/75 bg-background/45 py-7 px-4 text-center">
            <m.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={SPRING_BUTTON}
              data-testid="audio-pattern-play-A"
              onClick={() => playClip("A", item.clipA, "normal")}
              className={cn(
                "flex h-16 w-16 items-center justify-center rounded-full transition-colors",
                playingSlot === "A"
                  ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-zinc-950"
                  : "bg-primary text-primary-foreground hover:opacity-92"
              )}
              aria-label="Cümleyi dinle"
            >
              {playingSlot === "A" ? (
                <span className="inline-flex h-5 items-end gap-[3px]">
                  <span className="audio-eq-bar audio-eq-bar-1 h-full w-[3px] rounded-full bg-current" />
                  <span className="audio-eq-bar audio-eq-bar-2 h-full w-[3px] rounded-full bg-current" />
                  <span className="audio-eq-bar audio-eq-bar-3 h-full w-[3px] rounded-full bg-current" />
                </span>
              ) : (
                <Volume2 className="h-7 w-7" aria-hidden="true" />
              )}
            </m.button>

            <div className="space-y-1">
              <div className="text-[14px] font-medium text-foreground">
                {playingSlot === "A"
                  ? "Dinleniyor…"
                  : listenedSlots.has("A")
                    ? "Tekrar dinle"
                    : "Cümleyi dinlemek için dokun"}
              </div>
              <button
                type="button"
                data-testid="audio-pattern-slow-A"
                onClick={() => playClip("A", item.clipA, "slow")}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 font-mono text-[12px] text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
              >
                <span>0.68× yavaş dinle</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                { slot: "A" as const, label: "Ses A", text: item.clipA },
                {
                  slot: "B" as const,
                  label: "Ses B",
                  text: item.clipB ?? "",
                },
              ] as const
            ).map((clip) => {
              const isPlaying = playingSlot === clip.slot;
              const heard = listenedSlots.has(clip.slot);
              return (
                <div
                  key={clip.slot}
                  className={cn(
                    "flex flex-col items-center gap-2.5 rounded-2xl border p-5 text-center transition-colors",
                    isPlaying
                      ? "border-teal-600/50 bg-teal-600/[0.06] dark:border-teal-400/45"
                      : "border-border/75 bg-background/45"
                  )}
                >
                  <div className="flex w-full items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span>{clip.label.toUpperCase()}</span>
                    <span>{heard ? "Dinlendi" : "Hazır"}</span>
                  </div>

                  <m.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    transition={SPRING_BUTTON}
                    data-testid={`audio-pattern-play-${clip.slot}`}
                    onClick={() => playClip(clip.slot, clip.text, "normal")}
                    className={cn(
                      "flex h-14 w-14 items-center justify-center rounded-full transition-colors",
                      isPlaying
                        ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-zinc-950"
                        : "bg-primary text-primary-foreground hover:opacity-92"
                    )}
                    aria-label={`${clip.label} dinle`}
                  >
                    <Volume2 className="h-6 w-6" aria-hidden="true" />
                  </m.button>

                  <button
                    type="button"
                    data-testid={`audio-pattern-slow-${clip.slot}`}
                    onClick={() => playClip(clip.slot, clip.text, "slow")}
                    className="font-mono text-[11.5px] text-muted-foreground hover:text-foreground"
                  >
                    0.68× yavaş
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Decision buttons */}
      <div className="grid grid-cols-2 gap-3">
        {decisionLabels.map((label, rawIdx) => {
          const idx = rawIdx as 0 | 1;
          const isChosen = selected === idx;
          const isRight = idx === item.correctIndex;
          return (
            <m.button
              key={label}
              type="button"
              disabled={answered}
              whileTap={answered ? undefined : { scale: 0.98 }}
              transition={SPRING_BUTTON}
              data-testid={`audio-decision-${idx}`}
              onClick={() => handleDecide(idx)}
              className={cn(
                "flex min-h-[58px] items-center justify-center gap-2 rounded-2xl border px-4 text-[14.5px] font-semibold transition-colors",
                !answered
                  ? "border-border bg-card text-foreground hover:border-foreground/35 hover:bg-foreground/[0.025]"
                  : isRight
                    ? "border-teal-600/55 bg-teal-600/[0.1] text-teal-800 dark:border-teal-400/50 dark:text-teal-200"
                    : isChosen
                      ? "border-rose-500/55 bg-rose-500/[0.1] text-rose-800 dark:border-rose-400/50 dark:text-rose-200"
                      : "border-border/60 bg-card/60 text-muted-foreground"
              )}
            >
              <span>{label}</span>
              {answered && isRight ? (
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : null}
              {answered && isChosen && !isRight ? (
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : null}
            </m.button>
          );
        })}
      </div>

      {/* Transcript + Ear Tip Reveal */}
      <AnimatePresence>
        {answered ? (
          <m.div
            key="audio-reveal"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            data-testid="audio-transcript-reveal"
            className="glass-card space-y-3.5 rounded-2xl p-4 sm:p-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                    DOĞAL RİTİM (DOĞRU)
                  </div>
                  <p className="text-[16px] font-semibold text-foreground">
                    <HighlightedText
                      sentence={item.correctSentence}
                      highlight={item.highlightFix}
                    />
                  </p>
                  <p className="text-[12.5px] text-muted-foreground">
                    {item.meaningTr}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    data-testid="audio-replay-correct"
                    onClick={() =>
                      playClip("FIX", item.correctSentence, "normal")
                    }
                    className="glass-control inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12px] font-medium whitespace-nowrap text-foreground"
                  >
                    <Ear className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Doğrusunu dinle</span>
                  </button>
                  <RepeatSentenceButton
                    text={item.correctSentence}
                    tr={item.meaningTr}
                    highlight={item.highlightFix}
                    contextLabel="Kulak Refleksi"
                    size="sm"
                    testId="audio-pattern-repeat-btn"
                  />
                </div>
              </div>

              {item.wrongSentence ? (
                <div className="rounded-xl border border-border/70 bg-background/45 px-3.5 py-2.5 text-[13.5px] text-muted-foreground">
                  <span className="mr-2 font-mono text-[11px] text-rose-600 dark:text-rose-400">
                    BOZUK:
                  </span>
                  <span className="line-through">{item.wrongSentence}</span>
                </div>
              ) : null}

              <GrammarInsightCallout
                variant="ear"
                label="Kulak İpucu"
                text={item.earTipTr}
              />
            </div>

            {!isCorrect ? <MistakeLoggedNotice /> : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <UnitLinkButton unitId={item.unitId} onOpenUnit={onOpenUnit} />
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="lab-next-btn"
                onClick={() => {
                  stopSpeech();
                  onNext();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
              >
                <span>{isLast ? "Oturumu Bitir" : "Sonraki Ses"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </m.button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/**
 * 6. SRS & HIZLI TARAMA SORU EKRANI (Her tekrarda yeni cümle varyantı)
 */
function SrsVariantStage({
  question,
  srsEntry,
  settings,
  onAnswered,
  onNext,
  onOpenUnit,
  isLast,
}: {
  question: SrsVariantQuestion;
  srsEntry?: GrammarSrsEntry;
  settings: EnglishSettings;
  onAnswered: (correct: boolean) => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
  isLast: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === question.correctIndex;

  // Portal adaptörü: yeni SRS sorusuna geçince seçim sıfırlanır.
  const srsIdentity = `${question.id}|${srsEntry?.id ?? ""}`;
  const [previousSrsIdentity, setPreviousSrsIdentity] = useState(srsIdentity);
  if (previousSrsIdentity !== srsIdentity) {
    setPreviousSrsIdentity(srsIdentity);
    setSelected(null);
  }

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    const ok = idx === question.correctIndex;
    triggerHaptic(ok ? "success" : "error", settings.haptics);
    onAnswered(ok);
  };

  const catMeta = GRAMMAR_ERROR_CATEGORIES[question.category];
  const nextBoxIfCorrect = srsEntry
    ? (Math.min(5, srsEntry.box + 1) as 1 | 2 | 3 | 4 | 5)
    : null;
  const nextDays = nextBoxIfCorrect
    ? getSrsBoxIntervalDays(nextBoxIfCorrect)
    : null;

  return (
    <div data-testid="stage-srs-variant" className="space-y-5">
      <div className="glass-card space-y-3.5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px] text-muted-foreground">
          <span>
            {srsEntry
              ? `FARKLI CÜMLEYLE TEKRAR · KUTU ${srsEntry.box}/5`
              : `ZAYIF NOKTA TARAMASI · ${catMeta.shortLabel.toUpperCase()}`}
          </span>
          <span>{question.level}</span>
        </div>

        <p className="text-[13.5px] font-medium text-muted-foreground">
          {question.promptTr}
        </p>

        <p className="text-[20px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
          {answered ? question.fullSentence : question.sentence}
        </p>
      </div>

      <div className="space-y-2.5">
        {question.options.map((opt, idx) => {
          const isChosen = selected === idx;
          const isRight = idx === question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={answered}
              data-testid={`srs-option-${idx}`}
              onClick={() => handleSelect(idx)}
              className={cn(
                "flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[15px] font-medium transition-colors",
                !answered
                  ? "border-border bg-card text-foreground hover:border-foreground/35 hover:bg-foreground/[0.025]"
                  : isRight
                    ? "border-teal-600/55 bg-teal-600/[0.09] text-foreground dark:border-teal-400/50"
                    : isChosen
                      ? "border-rose-500/55 bg-rose-500/[0.09] text-foreground dark:border-rose-400/50"
                      : "border-border/60 bg-card/60 text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold",
                  answered && isRight
                    ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-zinc-950"
                    : answered && isChosen
                      ? "bg-rose-600 text-white"
                      : "bg-secondary text-foreground/80"
                )}
              >
                {answered && isRight ? (
                  <Check className="h-3.5 w-3.5" />
                ) : answered && isChosen ? (
                  <X className="h-3.5 w-3.5" />
                ) : (
                  idx + 1
                )}
              </span>
              <span className="flex-1">{opt}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {answered ? (
          <m.div
            key="srs-feedback"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            data-testid="srs-variant-feedback"
            className="glass-card space-y-3 rounded-2xl p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div
                  className={cn(
                    "font-mono text-[11px] font-semibold",
                    isCorrect
                      ? "text-teal-700 dark:text-teal-300"
                      : "text-rose-700 dark:text-rose-300"
                  )}
                >
                  {srsEntry
                    ? isCorrect
                      ? `BİR SONRAKİ TEKRAR: ${nextDays} GÜN SONRA (KUTU ${nextBoxIfCorrect}/5)`
                      : "KUTU 1'E DÖNDÜ · 1 GÜN SONRA YENİ CÜMLEYLE SORULACAK"
                    : isCorrect
                      ? "SAĞLAM YAPI"
                      : "ZAYIF NOKTA TESPİT EDİLDİ · HATA DEFTERİNE EKLENDİ"}
                </div>
                <h3 className="text-[15.5px] font-semibold text-foreground">
                  {question.ruleTitleTr}
                </h3>
              </div>
              <SpeakButton
                text={question.fullSentence}
                accent={settings.accent}
                rate={settings.rate}
                size="sm"
                testId="srs-feedback-speak"
              />
            </div>

            <GrammarInsightCallout
              variant="rule"
              label="Kural Özeti"
              text={question.explanationTr}
            />

            {srsEntry?.originalSentence ? (
              <div className="rounded-xl border border-border/70 bg-background/45 px-3 py-2 text-[12px] text-muted-foreground">
                <span className="font-medium text-foreground/80">
                  İlk hata yaptığın cümle:{" "}
                </span>
                “{srsEntry.originalSentence}”
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <UnitLinkButton unitId={question.unitId} onOpenUnit={onOpenUnit} />
              <m.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={SPRING_BUTTON}
                data-testid="lab-next-btn"
                onClick={onNext}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
              >
                <span>{isLast ? "Tamamla" : "Sonraki Soru"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </m.button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/**
 * 7. ODAK KONU ATÖLYESİ SAHNESİ (24 Konu: 5 Karar Alıştırması + 6 Sesli Hazır Örnek)
 */
function TopicLabStage({
  lab,
  drill,
  activeView,
  onChangeView,
  settings,
  onAnswered,
  onNext,
  onOpenUnit,
  isLast,
}: {
  lab: GrammarTopicLab;
  drill: GrammarTopicLabDrill;
  activeView: "drills" | "examples";
  onChangeView: (view: "drills" | "examples") => void;
  settings: EnglishSettings;
  onAnswered: (correct: boolean) => void;
  onNext: () => void;
  onOpenUnit: (unitId: string) => void;
  isLast: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === drill.correctIndex;

  // Portal adaptörü: yeni drill değişince seçim sıfırlanır.
  const [previousDrillId, setPreviousDrillId] = useState(drill.id);
  if (previousDrillId !== drill.id) {
    setPreviousDrillId(drill.id);
    setSelected(null);
  }

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelected(idx);
    const ok = idx === drill.correctIndex;
    triggerHaptic(ok ? "success" : "error", settings.haptics);
    onAnswered(ok);
  };

  return (
    <div data-testid="stage-topic-lab" className="space-y-5">
      {/* Focused Sub-Tab Switcher: Alıştırmalar | Hazır Örnekler */}
      <div
        role="tablist"
        aria-label="Konu atölyesi görünümü"
        className="inline-grid w-full grid-cols-2 rounded-2xl border border-border/80 bg-background/60 p-1 sm:w-auto sm:min-w-[320px]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeView === "drills"}
          data-testid="topic-tab-drills"
          onClick={() => {
            triggerHaptic("tap", settings.haptics);
            onChangeView("drills");
          }}
          className={cn(
            "min-h-[38px] rounded-xl px-4 text-[13px] font-medium whitespace-nowrap transition-colors",
            activeView === "drills"
              ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-border/70"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Alıştırmalar ({lab.drills.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeView === "examples"}
          data-testid="topic-tab-examples"
          onClick={() => {
            triggerHaptic("tap", settings.haptics);
            onChangeView("examples");
          }}
          className={cn(
            "min-h-[38px] rounded-xl px-4 text-[13px] font-medium whitespace-nowrap transition-colors",
            activeView === "examples"
              ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-border/70"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Hazır Örnekler ({lab.examples.length})
        </button>
      </div>

      {activeView === "examples" ? (
        <div data-testid="topic-examples-panel" className="space-y-4">
          <GrammarInsightCallout
            variant="rule"
            label="Temel Mantık"
            text={lab.coreInsightTr}
          />

          <div className="space-y-3">
            {lab.examples.map((ex, idx) => (
              <div
                key={idx}
                data-testid={`topic-example-card-${idx}`}
                className="glass-card rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                      <span className="font-semibold">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-medium">
                        {ex.contextTr}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[16px] leading-snug font-semibold text-foreground">
                      <HighlightedText
                        sentence={ex.en}
                        highlight={ex.highlight}
                      />
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                      {ex.tr}
                    </p>
                    {ex.noteTr ? (
                      <p className="mt-1.5 text-[12px] leading-relaxed text-amber-800/90 dark:text-amber-300/90">
                        Not: {ex.noteTr}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <SpeakButton
                      text={ex.en}
                      accent={settings.accent}
                      rate={settings.rate}
                      size="sm"
                      testId={`topic-example-speak-${idx}`}
                      ariaLabel={`Örneği dinle: ${ex.en}`}
                    />
                    <RepeatSentenceButton
                      text={ex.en}
                      tr={ex.tr}
                      highlight={ex.highlight}
                      contextLabel={`${lab.title} · ${ex.contextTr}`}
                      size="sm"
                      testId={`topic-example-repeat-${idx}`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <UnitLinkButton unitId={lab.unitId} onOpenUnit={onOpenUnit} />
            <button
              type="button"
              onClick={() => onChangeView("drills")}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold text-primary-foreground"
            >
              <span>Alıştırmalara Dön</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="glass-card space-y-3.5 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] text-muted-foreground">
              <span>{lab.title}</span>
              <span>{drill.level}</span>
            </div>

            <p className="text-[13.5px] font-medium text-muted-foreground">
              {drill.promptTr}
            </p>

            <p className="text-[20px] leading-snug font-semibold tracking-[-0.02em] text-foreground">
              {answered ? (
                <HighlightedText
                  sentence={drill.fullSentence}
                  highlight={drill.highlight}
                />
              ) : (
                drill.sentence
              )}
            </p>
          </div>

          <div className="space-y-2.5">
            {drill.options.map((opt, idx) => {
              const isChosen = selected === idx;
              const isRight = idx === drill.correctIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  data-testid={`topic-option-${idx}`}
                  onClick={() => handleSelect(idx)}
                  className={cn(
                    "flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[15px] font-medium transition-colors",
                    !answered
                      ? "border-border bg-card text-foreground hover:border-foreground/35 hover:bg-foreground/[0.025]"
                      : isRight
                        ? "border-teal-600/55 bg-teal-600/[0.09] text-foreground dark:border-teal-400/50"
                        : isChosen
                          ? "border-rose-500/55 bg-rose-500/[0.09] text-foreground dark:border-rose-400/50"
                          : "border-border/60 bg-card/60 text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-semibold",
                      answered && isRight
                        ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-zinc-950"
                        : answered && isChosen
                          ? "bg-rose-600 text-white"
                          : "bg-secondary text-foreground/80"
                    )}
                  >
                    {answered && isRight ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : answered && isChosen ? (
                      <X className="h-3.5 w-3.5" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {answered ? (
              <m.div
                key="topic-feedback"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                data-testid="topic-drill-feedback"
                className="glass-card space-y-3.5 rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div
                      className={cn(
                        "font-mono text-[11px] font-semibold",
                        isCorrect
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {isCorrect ? "DOĞRU SEÇİM" : "DOĞRU YAPI"}
                    </div>
                    <p className="text-[15.5px] font-semibold text-foreground">
                      <HighlightedText
                        sentence={drill.fullSentence}
                        highlight={drill.highlight}
                      />
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <SpeakButton
                      text={drill.fullSentence}
                      accent={settings.accent}
                      rate={settings.rate}
                      size="sm"
                      testId="topic-feedback-speak"
                      ariaLabel="Doğru cümleyi dinle"
                    />
                    <RepeatSentenceButton
                      text={drill.fullSentence}
                      highlight={drill.highlight}
                      contextLabel={lab.title}
                      size="sm"
                      testId="topic-feedback-repeat"
                    />
                  </div>
                </div>

                <GrammarInsightCallout
                  variant="nuance"
                  label="Açıklama"
                  text={drill.explanationTr}
                />

                {!isCorrect ? <MistakeLoggedNotice /> : null}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onChangeView("examples")}
                      className="inline-flex min-h-[38px] items-center gap-1.5 text-[12.5px] font-medium text-teal-700 hover:underline dark:text-teal-300"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{lab.examples.length} hazır örneği gör</span>
                    </button>
                    <UnitLinkButton
                      unitId={lab.unitId}
                      onOpenUnit={onOpenUnit}
                    />
                  </div>
                  <m.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_BUTTON}
                    data-testid="lab-next-btn"
                    onClick={onNext}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
                  >
                    <span>
                      {isLast ? "Konuyu Tamamla" : "Sonraki Alıştırma"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </m.button>
                </div>
              </m.div>
            ) : null}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/**
 * ANA ATÖLYE OTURUM EKRANI
 */
export const GrammarLabSession = memo(function GrammarLabSession({
  mode,
  levelFilter,
  snapshot,
  settings,
  onBack,
  onOpenUnit,
  onSwitchMode,
  onMarkCompleted,
  onMarkTopicDrillCompleted,
  onRecordMistake,
  onRecordSrsReview,
  onRemoveMistake,
}: GrammarLabSessionProps) {
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [topicView, setTopicView] = useState<"drills" | "examples">("drills");
  const [sessionStats, setSessionStats] = useState({ correct: 0, wrong: 0 });
  const [srsReviewQueue, setSrsReviewQueue] = useState<
    { entry: GrammarSrsEntry; question: SrsVariantQuestion }[] | null
  >(null);

  // Portal adaptörü: mod veya seviye değişince oturum temiz başlar
  // (kaynaktaki useEffect sıfırlamasının render-phase karşılığı).
  const sessionScope = `${mode}|${levelFilter}`;
  const [previousSessionScope, setPreviousSessionScope] = useState(sessionScope);
  if (previousSessionScope !== sessionScope) {
    setPreviousSessionScope(sessionScope);
    setIndex(0);
    setFinished(false);
    setTopicView("drills");
    setSessionStats({ correct: 0, wrong: 0 });
    setSrsReviewQueue(null);
  }
  useEffect(() => {
    stopSpeech();
  }, [mode, levelFilter]);

  const activeTopicLab = useMemo(() => {
    if (typeof mode === "string" && mode.startsWith("topic:")) {
      return getTopicLabById(mode.slice("topic:".length));
    }
    return null;
  }, [mode]);

  // Mod/seviye değişiminde üst bileşenin key'i oturumu yeniden başlatır.
  useEffect(() => () => { stopSpeech(); }, []);

  const meaningItems = useMemo(
    () => filterByLevel(MEANING_FIRST_ITEMS, levelFilter),
    [levelFilter]
  );
  const minimalItems = useMemo(
    () => filterByLevel(MINIMAL_PAIR_DRILLS, levelFilter),
    [levelFilter]
  );
  const transformChains = useMemo(
    () => filterByLevel(TRANSFORMATION_CHAINS, levelFilter),
    [levelFilter]
  );
  const productionItems = useMemo(
    () => filterByLevel(PRODUCTION_ITEMS, levelFilter),
    [levelFilter]
  );
  const audioItems = useMemo(
    () => filterByLevel(AUDIO_PATTERN_ITEMS, levelFilter),
    [levelFilter]
  );
  const diagnosticItems = useMemo(() => buildQuickDiagnosticQueue(), []);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const dueSrsEntries = useMemo(
    () => getDueSrsEntries(snapshot, now),
    [snapshot, now]
  );
  const allSrsEntries = useMemo(
    () => getAllActiveSrsEntries(snapshot),
    [snapshot]
  );
  const weakCategories = useMemo(
    () => computeWeakCategoryBreakdown(snapshot, now),
    [snapshot, now]
  );

  const totalCount = activeTopicLab
    ? activeTopicLab.drills.length
    : mode === "meaning-first"
      ? meaningItems.length
      : mode === "minimal-pairs"
        ? minimalItems.length
        : mode === "transformation"
          ? transformChains.length
          : mode === "production"
            ? productionItems.length
            : mode === "audio-pattern"
              ? audioItems.length
              : mode === "diagnostic"
                ? diagnosticItems.length
                : srsReviewQueue
                  ? srsReviewQueue.length
                  : 0;

  const isNotebookDashboard = mode === "srs-notebook" && !srsReviewQueue;

  const headerTitle = activeTopicLab
    ? activeTopicLab.title
    : mode === "diagnostic"
      ? "Hızlı Zayıf Nokta Taraması"
      : GRAMMAR_LAB_METHOD_BY_ID[mode as GrammarLabMethodId].title;

  const headerSubtitle = activeTopicLab
    ? `Konu ${String(activeTopicLab.order).padStart(2, "0")} · ${activeTopicLab.levelRange}`
    : mode === "diagnostic"
      ? "6 farklı kategori · 60 saniye"
      : mode === "srs-notebook"
        ? srsReviewQueue
          ? "Aralıklı Tekrar Oturumu"
          : "1g · 3g · 7g · 14g · 30g SRS"
        : `Yöntem ${String(
            GRAMMAR_LAB_METHOD_BY_ID[mode as GrammarLabMethodId].order
          ).padStart(2, "0")}${
            levelFilter === "ALL" ? " · A1–C2" : ` · ${levelFilter}`
          }`;

  const progressRatio =
    totalCount > 0
      ? finished
        ? 1
        : Math.min(1, (index + 1) / totalCount)
      : 0;

  const advance = () => {
    if (index + 1 >= totalCount) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const startSrsReview = (entries: GrammarSrsEntry[]) => {
    if (entries.length === 0) return;
    triggerHaptic("tap", settings.haptics);
    const queue = entries.map((entry) => ({
      entry,
      question: pickFreshSrsVariant(entry),
    }));
    setSrsReviewQueue(queue);
    setIndex(0);
    setFinished(false);
    setSessionStats({ correct: 0, wrong: 0 });
  };

  const masteredCount = allSrsEntries.filter((e) => e.box >= 5).length;

  return (
    <div
      data-testid="grammar-lab-session"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      {/* Clean Sticky Session Header */}
      <header className="pt-safe mx-auto w-full max-w-[820px] shrink-0 border-b border-border/70 px-4 lg:px-6">
        <div className="flex min-h-14 items-center justify-between gap-3 lg:min-h-16">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              data-testid="grammar-lab-back-btn"
              onClick={() => {
                stopSpeech();
                if (srsReviewQueue) {
                  setSrsReviewQueue(null);
                  setFinished(false);
                  return;
                }
                onBack();
              }}
              aria-label="Atölyeye dön"
              className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                {headerSubtitle}
              </div>
              <h1 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-foreground">
                {headerTitle}
              </h1>
            </div>
          </div>

          {!isNotebookDashboard && totalCount > 0 ? (
            <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
              {Math.min(index + 1, totalCount)} / {totalCount}
            </span>
          ) : null}
        </div>

        {/* Hairline GPU Progress Bar */}
        {!isNotebookDashboard && totalCount > 0 ? (
          <div className="h-[2px] w-full overflow-hidden bg-foreground/[0.06]">
            <div
              className="h-full origin-left bg-teal-600 transition-transform duration-300 dark:bg-teal-400"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        ) : null}
      </header>

      {/* Main Session Body */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-5 pb-12 lg:px-6">
        <div className="mx-auto w-full max-w-[760px]">
          {/* ================= COMPLETION SUMMARY ================= */}
          {finished ? (
            <div
              data-testid="grammar-lab-session-complete"
              className="glass-card space-y-5 rounded-2xl p-6 text-center sm:p-8"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300">
                <Check className="h-6 w-6" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-foreground">
                  {mode === "diagnostic"
                    ? "Zayıf nokta taraması tamamlandı"
                    : "Oturum tamamlandı"}
                </h2>
                <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                  {sessionStats.wrong > 0
                    ? `${sessionStats.correct} doğru · ${sessionStats.wrong} hata. Hata yaptığın yapılar Kişisel Hata Defterine eklendi ve 1 gün sonra farklı cümlelerle tekrar sorulacak.`
                    : `${sessionStats.correct} doğru yanıtla kusursuz tamamladın.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {sessionStats.wrong > 0 && mode !== "srs-notebook" ? (
                  <button
                    type="button"
                    data-testid="complete-open-srs-btn"
                    onClick={() => onSwitchMode("srs-notebook")}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
                  >
                    <span>Hata Defterini Gör</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => {
                    setIndex(0);
                    setFinished(false);
                    setSessionStats({ correct: 0, wrong: 0 });
                    if (srsReviewQueue) {
                      setSrsReviewQueue(null);
                    }
                  }}
                  className="glass-control inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-[13.5px] font-medium text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {srsReviewQueue ? "Deftere Dön" : "Baştan Tekrar Et"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onBack}
                  className="glass-control inline-flex min-h-[44px] items-center rounded-xl px-4 text-[13.5px] font-medium text-foreground"
                >
                  Atölyeye Dön
                </button>
              </div>
            </div>
          ) : isNotebookDashboard ? (
            /* ================= METHOD 6: SRS MISTAKE NOTEBOOK DASHBOARD ================= */
            <div data-testid="srs-notebook-dashboard" className="space-y-5">
              {/* Top Stats + Primary Review CTA */}
              <div className="glass-card space-y-4 rounded-2xl p-5">
                <div className="grid grid-cols-3 divide-x divide-border text-center">
                  <div>
                    <div className="font-mono text-[20px] font-semibold tabular-nums text-foreground">
                      {dueSrsEntries.length}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground">
                      Bugün tekrar
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[20px] font-semibold tabular-nums text-foreground">
                      {allSrsEntries.length}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground">
                      Aktif kayıt
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[20px] font-semibold tabular-nums text-foreground">
                      {masteredCount}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground">
                      Ustalaşıldı
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 border-t border-border/70 pt-4">
                  {dueSrsEntries.length > 0 ? (
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_BUTTON}
                      data-testid="srs-start-due-btn"
                      onClick={() => startSrsReview(dueSrsEntries)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
                    >
                      <Play
                        className="h-3.5 w-3.5 fill-current"
                        aria-hidden="true"
                      />
                      <span>
                        Bugünkü Tekrarı Başlat ({dueSrsEntries.length})
                      </span>
                    </m.button>
                  ) : allSrsEntries.length > 0 ? (
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      transition={SPRING_BUTTON}
                      data-testid="srs-start-early-btn"
                      onClick={() => startSrsReview(allSrsEntries)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[13.5px] font-semibold whitespace-nowrap text-primary-foreground"
                    >
                      <Play
                        className="h-3.5 w-3.5 fill-current"
                        aria-hidden="true"
                      />
                      <span>
                        Tüm Hataları Şimdi Pekiştir ({allSrsEntries.length})
                      </span>
                    </m.button>
                  ) : null}

                  <button
                    type="button"
                    data-testid="srs-open-diagnostic-btn"
                    onClick={() => onSwitchMode("diagnostic")}
                    className={cn(
                      "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] font-medium whitespace-nowrap",
                      allSrsEntries.length === 0
                        ? "flex-1 bg-primary font-semibold text-primary-foreground"
                        : "glass-control text-foreground"
                    )}
                  >
                    <Compass className="h-4 w-4" aria-hidden="true" />
                    <span>6 Soruluk Zayıf Nokta Taraması</span>
                  </button>
                </div>
              </div>

              {/* Category Weakness Breakdown */}
              <section className="glass-card space-y-3 rounded-2xl p-5">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-foreground">
                    Kategori Bazlı Hata Dağılımı
                  </h2>
                  <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                    Zamanlar, edatlar, article ve kiplerde hangi yapılarda
                    takıldığın canlı izlenir.
                  </p>
                </div>

                <div className="divide-y divide-border/65">
                  {weakCategories.map((cat) => (
                    <div
                      key={cat.category}
                      className="flex items-center justify-between gap-3 py-2.5 text-[13px]"
                    >
                      <span className="truncate font-medium text-foreground">
                        {cat.label}
                      </span>
                      <span className="shrink-0 font-mono text-[12px] text-muted-foreground tabular-nums">
                        {cat.mistakeCount > 0
                          ? `${cat.mistakeCount} hata · ${cat.activeSrsCount} SRS`
                          : "Temiz"}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Personal SRS Mistake Entries */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-[14.5px] font-semibold text-foreground">
                    Kayıtlı Yapılar ve Tekrar Takvimi
                  </h2>
                  <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                    1g → 3g → 7g → 14g → 30g
                  </span>
                </div>

                {allSrsEntries.length === 0 ? (
                  <div className="glass-card rounded-2xl p-6 text-center">
                    <p className="text-[14px] font-medium text-foreground">
                      Hata defterin şu an temiz.
                    </p>
                    <p className="mt-1 text-[13px] text-muted-foreground">
                      Atölyedeki çalışmalarda veya 6 soruluk taramada yanlış
                      yaptığın yapılar buraya otomatik eklenir ve 1, 3, 7 gün
                      sonra yeni cümlelerle tekrar sorulur.
                    </p>
                  </div>
                ) : (
                  <div className="glass-card overflow-hidden rounded-2xl">
                    <ul className="divide-y divide-border">
                      {allSrsEntries.map((entry) => {
                        const catMeta =
                          GRAMMAR_ERROR_CATEGORIES[entry.category];
                        const dueLabel = formatSrsNextDueLabel(
                          entry.nextDueAt,
                          now
                        );
                        const isDue = entry.nextDueAt <= now;
                        return (
                          <li
                            key={entry.id}
                            data-testid={`srs-entry-${entry.id}`}
                            className="flex items-start justify-between gap-3 p-4"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                                <span className="font-semibold text-foreground">
                                  {entry.level}
                                </span>
                                <span>·</span>
                                <span>{catMeta.shortLabel}</span>
                                <span>·</span>
                                <span>Kutu {entry.box}/5</span>
                                <span>·</span>
                                <span
                                  className={
                                    isDue
                                      ? "font-semibold text-teal-700 dark:text-teal-300"
                                      : undefined
                                  }
                                >
                                  {dueLabel}
                                </span>
                              </div>
                              <div className="text-[14.5px] font-semibold text-foreground">
                                {entry.ruleTitleTr}
                              </div>
                              {entry.originalSentence ? (
                                <p className="text-[13px] text-muted-foreground">
                                  “{entry.originalSentence}”
                                </p>
                              ) : null}
                            </div>

                            <button
                              type="button"
                              aria-label={`${entry.ruleTitleTr} kaydını defterden kaldır`}
                              onClick={() => {
                                triggerHaptic("tap", settings.haptics);
                                onRemoveMistake(entry.id);
                              }}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </section>
            </div>
          ) : mode === "meaning-first" && meaningItems[index] ? (
            <MeaningFirstStage
              key={meaningItems[index].id}
              item={meaningItems[index]}
              settings={settings}
              isLast={index >= meaningItems.length - 1}
              onComplete={() => {
                setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                onMarkCompleted("meaning-first", meaningItems[index].id);
              }}
              onMistake={() => {
                const it = meaningItems[index];
                setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                onRecordMistake({
                  id: `mf:${it.id}`,
                  sourceMethod: "meaning-first",
                  category: it.category,
                  level: it.level,
                  unitId: it.unitId,
                  ruleTitleTr: it.revealedRuleName,
                  originalSentence: `${it.sentenceA} / ${it.sentenceB}`,
                  explanationTr: it.ahaSummaryTr,
                });
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : mode === "minimal-pairs" && minimalItems[index] ? (
            <MinimalPairStage
              key={minimalItems[index].id}
              item={minimalItems[index]}
              settings={settings}
              isLast={index >= minimalItems.length - 1}
              onComplete={() => {
                setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                onMarkCompleted("minimal-pairs", minimalItems[index].id);
              }}
              onMistake={() => {
                const it = minimalItems[index];
                setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                onRecordMistake({
                  id: `mp:${it.id}`,
                  sourceMethod: "minimal-pairs",
                  category: it.category,
                  level: it.level,
                  unitId: it.unitId,
                  ruleTitleTr: `Minimal Çift: ${it.pairLabel}`,
                  originalSentence:
                    it.correctIndex === 0 ? it.sentence0En : it.sentence1En,
                  explanationTr: it.shiftExplanationTr,
                });
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : mode === "transformation" && transformChains[index] ? (
            <TransformationStage
              key={transformChains[index].id}
              chain={transformChains[index]}
              settings={settings}
              isLastChain={index >= transformChains.length - 1}
              onChainComplete={() => {
                setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                onMarkCompleted("transformation", transformChains[index].id);
              }}
              onStepMistake={(stepId, canonical, note) => {
                const ch = transformChains[index];
                setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                onRecordMistake({
                  id: `tr:${stepId}`,
                  sourceMethod: "transformation",
                  category: ch.category,
                  level: ch.level,
                  unitId: ch.unitId,
                  ruleTitleTr: `Dönüştürme: ${ch.title}`,
                  originalSentence: canonical,
                  explanationTr: note,
                });
              }}
              onNextChain={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : mode === "production" && productionItems[index] ? (
            <ProductionStage
              key={productionItems[index].id}
              item={productionItems[index]}
              settings={settings}
              isLast={index >= productionItems.length - 1}
              onComplete={() => {
                setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                onMarkCompleted("production", productionItems[index].id);
              }}
              onMistake={() => {
                const it = productionItems[index];
                setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                onRecordMistake({
                  id: `pr:${it.id}`,
                  sourceMethod: "production",
                  category: it.category,
                  level: it.level,
                  unitId: it.unitId,
                  ruleTitleTr: `Cümle İnşası (${it.level})`,
                  originalSentence: it.canonicalAnswer,
                  explanationTr: it.whyTr,
                });
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : mode === "audio-pattern" && audioItems[index] ? (
            <AudioPatternStage
              key={audioItems[index].id}
              item={audioItems[index]}
              settings={settings}
              isLast={index >= audioItems.length - 1}
              onComplete={() => {
                setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                onMarkCompleted("audio-pattern", audioItems[index].id);
              }}
              onMistake={() => {
                const it = audioItems[index];
                setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                onRecordMistake({
                  id: `ap:${it.id}`,
                  sourceMethod: "audio-pattern",
                  category: it.category,
                  level: it.level,
                  unitId: it.unitId,
                  ruleTitleTr: `Kulak Refleksi: ${it.highlightFix}`,
                  originalSentence: it.correctSentence,
                  explanationTr: it.earTipTr,
                });
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : mode === "diagnostic" && diagnosticItems[index] ? (
            <SrsVariantStage
              key={diagnosticItems[index].id}
              question={diagnosticItems[index]}
              settings={settings}
              isLast={index >= diagnosticItems.length - 1}
              onAnswered={(ok) => {
                const q = diagnosticItems[index];
                if (ok) {
                  setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                } else {
                  setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                  onRecordMistake({
                    id: `diag:${q.id}`,
                    sourceMethod: "srs-notebook",
                    category: q.category,
                    level: q.level,
                    unitId: q.unitId,
                    ruleTitleTr: q.ruleTitleTr,
                    originalSentence: q.fullSentence,
                    explanationTr: q.explanationTr,
                  });
                }
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : mode === "srs-notebook" &&
            srsReviewQueue &&
            srsReviewQueue[index] ? (
            <SrsVariantStage
              key={`${srsReviewQueue[index].question.id}:${srsReviewQueue[index].entry.id}`}
              question={srsReviewQueue[index].question}
              srsEntry={srsReviewQueue[index].entry}
              settings={settings}
              isLast={index >= srsReviewQueue.length - 1}
              onAnswered={(ok) => {
                const item = srsReviewQueue[index];
                if (ok) {
                  setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                } else {
                  setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                }
                onRecordSrsReview(item.entry.id, ok);
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : activeTopicLab && activeTopicLab.drills[index] ? (
            <TopicLabStage
              key={activeTopicLab.drills[index].id}
              lab={activeTopicLab}
              drill={activeTopicLab.drills[index]}
              activeView={topicView}
              onChangeView={setTopicView}
              settings={settings}
              isLast={index >= activeTopicLab.drills.length - 1}
              onAnswered={(ok) => {
                const d = activeTopicLab.drills[index];
                if (ok) {
                  setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
                  onMarkTopicDrillCompleted(activeTopicLab.id, d.id);
                } else {
                  setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
                  onRecordMistake({
                    id: `tl:${d.id}`,
                    sourceMethod: "topic-lab",
                    category: activeTopicLab.category,
                    level: d.level,
                    unitId: activeTopicLab.unitId,
                    ruleTitleTr: activeTopicLab.title,
                    originalSentence: d.fullSentence,
                    explanationTr: d.explanationTr,
                  });
                }
              }}
              onNext={advance}
              onOpenUnit={onOpenUnit}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
});

