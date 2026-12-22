"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  deterministicShuffleChunks,
  evaluateGrammarExercise,
  type GrammarEvaluationResult,
} from "@/lib/ingilizce/grammar-curriculum";
import type { GrammarExercise, GrammarLevelId } from "@/lib/ingilizce/grammar-types";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";

export interface PracticeQueueItem {
  unitId: string;
  unitTitle?: string;
  unitLevel?: GrammarLevelId;
  exercise: GrammarExercise;
}

export interface GrammarPracticePanelProps {
  items: readonly PracticeQueueItem[];
  settings: EnglishSettings;
  modeLabel: string;
  nextUnitTitle?: string;
  onRecordAttempt: (unitId: string, exerciseId: string, correct: boolean) => void;
  onGoNextUnit?: () => void;
  onBackToLesson?: () => void;
}

function getExerciseTypeLabel(type: GrammarExercise["type"]): string {
  switch (type) {
    case "cloze":
      return "Boşluk doldurma";
    case "contrast":
      return "Anlam farkı";
    case "order":
      return "Cümle kurma";
    case "error-fix":
      return "Hata avı";
  }
}

export const GrammarPracticePanel = memo(function GrammarPracticePanel({
  items,
  settings,
  modeLabel,
  nextUnitTitle,
  onRecordAttempt,
  onGoNextUnit,
  onBackToLesson,
}: GrammarPracticePanelProps) {
  const [queue, setQueue] = useState<readonly PracticeQueueItem[]>(items);
  const [cursor, setCursor] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [missedItems, setMissedItems] = useState<PracticeQueueItem[]>([]);
  const [finished, setFinished] = useState(false);

  // Per-question interactive state
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [placedChunkIndices, setPlacedChunkIndices] = useState<number[]>([]);
  const [selectedErrorToken, setSelectedErrorToken] = useState<number | null>(null);
  const [selectedFix, setSelectedFix] = useState<number | null>(null);
  const [result, setResult] = useState<GrammarEvaluationResult | null>(null);

  // Reset session when source queue identity changes (e.g. switching units)
  const itemsSignature = useMemo(
    () => items.map((i) => i.exercise.id).join("|"),
    [items]
  );

  useEffect(() => {
    setQueue(items);
    setCursor(0);
    setSessionCorrect(0);
    setMissedItems([]);
    setFinished(false);
    setSelectedChoice(null);
    setPlacedChunkIndices([]);
    setSelectedErrorToken(null);
    setSelectedFix(null);
    setResult(null);
  }, [itemsSignature, items]);

  const currentItem = queue[cursor] ?? null;
  const exercise = currentItem?.exercise ?? null;

  const shuffledOrderChunks = useMemo(() => {
    if (!exercise || exercise.type !== "order") return [];
    return deterministicShuffleChunks(exercise.chunks, exercise.id);
  }, [exercise]);

  const resetQuestionState = useCallback(() => {
    setSelectedChoice(null);
    setPlacedChunkIndices([]);
    setSelectedErrorToken(null);
    setSelectedFix(null);
    setResult(null);
  }, []);

  const commitEvaluation = useCallback(
    (evalResult: GrammarEvaluationResult) => {
      if (!currentItem) return;
      setResult(evalResult);
      triggerHaptic(evalResult.correct ? "success" : "error", settings.haptics);
      onRecordAttempt(
        currentItem.unitId,
        currentItem.exercise.id,
        evalResult.correct
      );
      if (evalResult.correct) {
        setSessionCorrect((c) => c + 1);
      } else {
        setMissedItems((prev) =>
          prev.some((p) => p.exercise.id === currentItem.exercise.id)
            ? prev
            : [...prev, currentItem]
        );
      }
    },
    [currentItem, onRecordAttempt, settings.haptics]
  );

  const handleSelectClozeOrContrast = useCallback(
    (index: number) => {
      if (!exercise || result) return;
      if (exercise.type !== "cloze" && exercise.type !== "contrast") return;
      setSelectedChoice(index);
      const evalResult = evaluateGrammarExercise(exercise, {
        type: exercise.type,
        selectedIndex: index,
      });
      commitEvaluation(evalResult);
    },
    [commitEvaluation, exercise, result]
  );

  const handleToggleChunk = useCallback(
    (shuffledIdx: number) => {
      if (result) return;
      triggerHaptic("tap", settings.haptics);
      setPlacedChunkIndices((prev) =>
        prev.includes(shuffledIdx)
          ? prev.filter((x) => x !== shuffledIdx)
          : [...prev, shuffledIdx]
      );
    },
    [result, settings.haptics]
  );

  const handleSubmitOrder = useCallback(() => {
    if (!exercise || exercise.type !== "order" || result) return;
    if (placedChunkIndices.length !== shuffledOrderChunks.length) return;
    const selectedChunks = placedChunkIndices.map(
      (idx) => shuffledOrderChunks[idx].text
    );
    const evalResult = evaluateGrammarExercise(exercise, {
      type: "order",
      selectedChunks,
    });
    commitEvaluation(evalResult);
  }, [
    commitEvaluation,
    exercise,
    placedChunkIndices,
    result,
    shuffledOrderChunks,
  ]);

  const handleSelectErrorToken = useCallback(
    (tokenIdx: number) => {
      if (!exercise || exercise.type !== "error-fix" || result) return;
      triggerHaptic("tap", settings.haptics);
      setSelectedErrorToken(tokenIdx);
      setSelectedFix(null);
    },
    [exercise, result, settings.haptics]
  );

  const handleSelectErrorFix = useCallback(
    (fixIdx: number) => {
      if (
        !exercise ||
        exercise.type !== "error-fix" ||
        result ||
        selectedErrorToken === null
      ) {
        return;
      }
      setSelectedFix(fixIdx);
      const evalResult = evaluateGrammarExercise(exercise, {
        type: "error-fix",
        selectedTokenIndex: selectedErrorToken,
        selectedFixIndex: fixIdx,
      });
      commitEvaluation(evalResult);
    },
    [commitEvaluation, exercise, result, selectedErrorToken]
  );

  const handleNext = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    if (cursor + 1 >= queue.length) {
      setFinished(true);
      return;
    }
    setCursor((c) => c + 1);
    resetQuestionState();
  }, [cursor, queue.length, resetQuestionState, settings.haptics]);

  const handleRestartAll = useCallback(() => {
    setQueue(items);
    setCursor(0);
    setSessionCorrect(0);
    setMissedItems([]);
    setFinished(false);
    resetQuestionState();
  }, [items, resetQuestionState]);

  const handleRetryMissed = useCallback(() => {
    if (missedItems.length === 0) return;
    setQueue(missedItems);
    setCursor(0);
    setSessionCorrect(0);
    setMissedItems([]);
    setFinished(false);
    resetQuestionState();
  }, [missedItems, resetQuestionState]);

  // Keyboard shortcuts (1-4 options, Enter to submit/continue)
  useEffect(() => {
    if (finished || !exercise) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "Enter") {
        if (result) {
          e.preventDefault();
          handleNext();
        } else if (
          exercise.type === "order" &&
          placedChunkIndices.length === shuffledOrderChunks.length
        ) {
          e.preventDefault();
          handleSubmitOrder();
        }
        return;
      }
      if (result) return;
      const num = Number(e.key);
      if (Number.isInteger(num) && num >= 1) {
        if (exercise.type === "cloze" && num <= exercise.options.length) {
          e.preventDefault();
          handleSelectClozeOrContrast(num - 1);
        } else if (exercise.type === "contrast" && num <= 2) {
          e.preventDefault();
          handleSelectClozeOrContrast(num - 1);
        } else if (
          exercise.type === "error-fix" &&
          selectedErrorToken !== null &&
          num <= exercise.fixes.length
        ) {
          e.preventDefault();
          handleSelectErrorFix(num - 1);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    exercise,
    finished,
    handleNext,
    handleSelectClozeOrContrast,
    handleSelectErrorFix,
    handleSubmitOrder,
    placedChunkIndices.length,
    result,
    selectedErrorToken,
    shuffledOrderChunks.length,
  ]);

  if (items.length === 0) {
    return (
      <div className="glass-card mx-auto max-w-[720px] rounded-3xl p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Bu oturumda çözülecek soru bulunmuyor.
        </p>
      </div>
    );
  }

  if (finished) {
    const accuracy = Math.round((sessionCorrect / queue.length) * 100);
    return (
      <m.div
        data-testid="grammar-practice-summary"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
        className="glass-card mx-auto max-w-[720px] space-y-6 rounded-3xl p-6 sm:p-8"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-mono text-xs font-medium text-teal-700 dark:text-teal-300">
            <span>{modeLabel}</span>
            <span aria-hidden="true" className="text-muted-foreground/50">·</span>
            <span className="font-sans text-muted-foreground">Oturum tamamlandı</span>
          </div>
          <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-foreground sm:text-[26px]">
            {accuracy === 100
              ? "Kusursuz tamamladın"
              : accuracy >= 70
                ? "Güçlü ilerleme"
                : "Tekrarla çok daha sağlam oturacak"}
          </h2>
          <p className="text-[14.5px] leading-relaxed text-muted-foreground">
            {queue.length} soruda {sessionCorrect} doğru yanıt verdin. Yanlış
            yapılan sorular otomatik olarak zayıf sorular havuzuna kaydedildi.
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-secondary/40 py-4 text-center">
          <div>
            <div className="font-mono text-[24px] font-semibold tabular-nums text-foreground">
              %{accuracy}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              Doğruluk
            </div>
          </div>
          <div>
            <div className="font-mono text-[24px] font-semibold tabular-nums text-teal-700 dark:text-teal-400">
              {sessionCorrect}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              Doğru
            </div>
          </div>
          <div>
            <div className="font-mono text-[24px] font-semibold tabular-nums text-rose-700 dark:text-rose-400">
              {missedItems.length}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              Tekrar gereken
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          {missedItems.length > 0 ? (
            <m.button
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={SPRING_BUTTON}
              data-testid="grammar-retry-missed-btn"
              onClick={handleRetryMissed}
              className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Hataları hemen tekrar çöz ({missedItems.length})</span>
            </m.button>
          ) : onGoNextUnit ? (
            <m.button
              type="button"
              whileTap={{ scale: 0.985 }}
              transition={SPRING_BUTTON}
              data-testid="grammar-next-unit-btn"
              onClick={onGoNextUnit}
              className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <span>
                {nextUnitTitle
                  ? `Sonraki ünite: ${nextUnitTitle}`
                  : "Sonraki üniteye geç"}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </m.button>
          ) : null}

          <button
            type="button"
            onClick={handleRestartAll}
            className="glass-control inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl px-5 text-sm font-medium text-foreground"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Baştan çöz</span>
          </button>

          {onBackToLesson ? (
            <button
              type="button"
              onClick={onBackToLesson}
              className="glass-control inline-flex min-h-[50px] items-center justify-center rounded-2xl px-5 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              Anlatıma dön
            </button>
          ) : null}
        </div>
      </m.div>
    );
  }

  if (!exercise || !currentItem) return null;

  const progressRatio = (cursor + (result ? 1 : 0)) / queue.length;

  return (
    <div
      data-testid="grammar-practice-panel"
      className="mx-auto max-w-[820px] space-y-5"
    >
      {/* Clean unboxed question progress header */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <div className="flex min-w-0 items-center gap-2 truncate">
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {getExerciseTypeLabel(exercise.type)}
            </span>
            {currentItem.unitLevel && currentItem.unitTitle ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {currentItem.unitLevel} · {currentItem.unitTitle}
                </span>
              </>
            ) : null}
          </div>
          <span className="shrink-0 font-mono text-[12.5px] font-medium tabular-nums">
            {cursor + 1} / {queue.length}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-foreground/[0.08]">
          <div
            className="h-full rounded-full bg-teal-600 transition-[width] duration-300 dark:bg-teal-400"
            style={{ width: `${Math.max(4, Math.round(progressRatio * 100))}%` }}
          />
        </div>
      </div>

      {/* Main Question Surface */}
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={exercise.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="glass-card space-y-6 rounded-3xl p-6 sm:p-7"
        >
          {/* 1) CLOZE EXERCISE */}
          {exercise.type === "cloze" ? (
            <>
              <div className="space-y-3">
                <p className="text-[13.5px] font-medium text-muted-foreground">
                  {exercise.promptTr}
                </p>
                <p className="text-[20px] leading-snug font-medium tracking-[-0.015em] text-foreground sm:text-[23px]">
                  {exercise.sentence.split("___").map((part, i, arr) => (
                    <span key={i}>
                      {part}
                      {i < arr.length - 1 ? (
                        <span
                          className={cn(
                            "mx-1 inline-block min-w-[76px] border-b-2 px-2 pb-0.5 text-center font-semibold",
                            result
                              ? result.correct
                                ? "border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-300"
                                : "border-rose-600 text-rose-700 dark:border-rose-400 dark:text-rose-300"
                              : "border-foreground/40 text-muted-foreground"
                          )}
                        >
                          {selectedChoice !== null
                            ? exercise.options[selectedChoice]
                            : "___"}
                        </span>
                      ) : null}
                    </span>
                  ))}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {exercise.options.map((opt, idx) => {
                  const isPicked = selectedChoice === idx;
                  const isRight = idx === exercise.answerIndex;
                  const showRight = Boolean(result && isRight);
                  const showWrong = Boolean(result && isPicked && !isRight);

                  return (
                    <m.button
                      key={opt}
                      type="button"
                      disabled={Boolean(result)}
                      whileTap={result ? undefined : { scale: 0.985 }}
                      transition={SPRING_BUTTON}
                      data-testid={`grammar-cloze-opt-${idx}`}
                      onClick={() => handleSelectClozeOrContrast(idx)}
                      className={cn(
                        "flex min-h-[54px] items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        showRight
                          ? "border-teal-600/60 bg-teal-600/10 text-teal-900 dark:border-teal-400/60 dark:bg-teal-400/12 dark:text-teal-200"
                          : showWrong
                            ? "border-rose-600/60 bg-rose-600/10 text-rose-900 dark:border-rose-400/60 dark:bg-rose-400/12 dark:text-rose-200"
                            : result
                              ? "border-border bg-secondary/20 text-muted-foreground opacity-60"
                              : "border-border bg-card text-foreground hover:border-foreground/30 hover:bg-foreground/[0.025]"
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{opt}</span>
                      </span>
                      {showRight ? (
                        <Check
                          className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
                          aria-hidden="true"
                        />
                      ) : null}
                    </m.button>
                  );
                })}
              </div>
            </>
          ) : null}

          {/* 2) CONTRAST / MINIMAL PAIR EXERCISE */}
          {exercise.type === "contrast" ? (
            <>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Duruma en uygun cümleyi seç
                </p>
                <p className="text-[18px] leading-relaxed font-medium text-foreground sm:text-[19px]">
                  {exercise.situationTr}
                </p>
              </div>

              <div className="space-y-3">
                {exercise.options.map((sentence, idx) => {
                  const isPicked = selectedChoice === idx;
                  const isRight = idx === exercise.answerIndex;
                  const showRight = Boolean(result && isRight);
                  const showWrong = Boolean(result && isPicked && !isRight);

                  return (
                    <m.button
                      key={sentence}
                      type="button"
                      disabled={Boolean(result)}
                      whileTap={result ? undefined : { scale: 0.99 }}
                      transition={SPRING_BUTTON}
                      data-testid={`grammar-contrast-opt-${idx}`}
                      onClick={() => handleSelectClozeOrContrast(idx)}
                      className={cn(
                        "flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border px-5 py-4 text-left text-[16px] leading-snug font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        showRight
                          ? "border-teal-600/60 bg-teal-600/10 text-teal-900 dark:border-teal-400/60 dark:bg-teal-400/12 dark:text-teal-200"
                          : showWrong
                            ? "border-rose-600/60 bg-rose-600/10 text-rose-900 dark:border-rose-400/60 dark:bg-rose-400/12 dark:text-rose-200"
                            : result
                              ? "border-border bg-secondary/20 text-muted-foreground opacity-60"
                              : "border-border bg-card text-foreground hover:border-foreground/30 hover:bg-foreground/[0.025]"
                      )}
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {idx === 0 ? "A" : "B"}
                        </span>
                        <span>{sentence}</span>
                      </span>
                      {showRight ? (
                        <Check
                          className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
                          aria-hidden="true"
                        />
                      ) : null}
                    </m.button>
                  );
                })}
              </div>
            </>
          ) : null}

          {/* 3) SENTENCE BUILDER (ORDER) EXERCISE */}
          {exercise.type === "order" ? (
            <>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Öbeklere sırayla dokunarak İngilizce cümleyi kur
                </p>
                <p className="text-[18px] leading-relaxed font-medium text-foreground sm:text-[19px]">
                  {exercise.promptTr}
                </p>
              </div>

              {/* Construction Tray */}
              <div
                data-testid="grammar-order-tray"
                className="min-h-[76px] rounded-2xl border border-dashed border-border bg-secondary/35 p-3.5"
              >
                {placedChunkIndices.length === 0 ? (
                  <p className="py-2.5 text-center text-[13.5px] text-muted-foreground">
                    Aşağıdaki öbeklere dokunarak cümleyi burada oluştur
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {placedChunkIndices.map((shuffledIdx) => {
                      const chunk = shuffledOrderChunks[shuffledIdx];
                      return (
                        <button
                          key={`placed-${shuffledIdx}`}
                          type="button"
                          disabled={Boolean(result)}
                          onClick={() => handleToggleChunk(shuffledIdx)}
                          className="min-h-[42px] rounded-xl border border-foreground/20 bg-card px-3.5 py-2 text-[15px] font-medium text-foreground shadow-2xs transition-colors hover:border-foreground/40"
                        >
                          {chunk?.text}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Word / Chunk Bank (hidden once submitted so feedback stays clean) */}
              {!result ? (
                <div className="flex flex-wrap gap-2.5">
                  {shuffledOrderChunks.map((chunk, sIdx) => {
                    const used = placedChunkIndices.includes(sIdx);
                    return (
                      <button
                        key={`bank-${chunk.index}`}
                        type="button"
                        disabled={used}
                        data-testid={`grammar-order-chunk-${chunk.index}`}
                        onClick={() => handleToggleChunk(sIdx)}
                        className={cn(
                          "min-h-[46px] rounded-2xl border px-4 py-2 text-[15px] font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          used
                            ? "border-border/40 bg-secondary/25 select-none"
                            : "border-border bg-card text-foreground hover:border-foreground/35 active:scale-[0.97]"
                        )}
                      >
                        <span className={used ? "invisible" : undefined}>
                          {chunk.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {!result ? (
                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={
                      placedChunkIndices.length !== shuffledOrderChunks.length
                    }
                    data-testid="grammar-order-submit"
                    onClick={handleSubmitOrder}
                    className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity disabled:opacity-40"
                  >
                    Cümleyi kontrol et
                  </button>
                  {placedChunkIndices.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setPlacedChunkIndices([])}
                      className="glass-control inline-flex min-h-[50px] items-center justify-center rounded-2xl px-5 text-sm font-medium text-muted-foreground hover:text-foreground"
                    >
                      Temizle
                    </button>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          {/* 4) ERROR-FIX (SPOT & FIX) EXERCISE */}
          {exercise.type === "error-fix" ? (
            <>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  {selectedErrorToken === null
                    ? "1. Adım: Hatalı kelime veya öbeğe dokun"
                    : "2. Adım: Seçtiğin bölümün yerine doğrusunu seç"}
                </p>
                <p className="text-[16px] text-foreground">
                  {exercise.promptTr}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 rounded-2xl border border-border bg-secondary/30 p-4">
                {exercise.tokens.map((tok, idx) => {
                  const isPicked = selectedErrorToken === idx;
                  const isTrueError = idx === exercise.errorIndex;
                  const showMissedError = Boolean(result && isTrueError && !result.correct);
                  const showFixedError = Boolean(result && isTrueError && result.correct);

                  return (
                    <button
                      key={`${tok}-${idx}`}
                      type="button"
                      disabled={Boolean(result)}
                      data-testid={`grammar-err-token-${idx}`}
                      onClick={() => handleSelectErrorToken(idx)}
                      className={cn(
                        "min-h-[44px] rounded-xl border px-3 py-1.5 text-[16.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        showFixedError
                          ? "border-teal-600/60 bg-teal-600/12 text-teal-800 dark:border-teal-400/60 dark:text-teal-200"
                          : showMissedError
                            ? "border-rose-600/60 bg-rose-600/12 text-rose-800 underline decoration-rose-500 decoration-wavy dark:border-rose-400/60 dark:text-rose-200"
                            : isPicked
                              ? "border-foreground bg-primary text-primary-foreground"
                              : "border-transparent bg-card/85 text-foreground hover:border-foreground/25"
                      )}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>

              {selectedErrorToken !== null && !result ? (
                <div className="space-y-2.5 pt-1">
                  <div className="text-xs text-muted-foreground">
                    “{exercise.tokens[selectedErrorToken]}” yerine hangisi
                    gelmeli?
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {exercise.fixes.map((fix, fIdx) => (
                      <button
                        key={fix}
                        type="button"
                        data-testid={`grammar-err-fix-${fIdx}`}
                        onClick={() => handleSelectErrorFix(fIdx)}
                        className={cn(
                          "min-h-[48px] rounded-2xl border px-4 py-2.5 text-[15px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          selectedFix === fIdx
                            ? "border-foreground bg-secondary text-foreground"
                            : "border-border bg-card text-foreground hover:border-foreground/35"
                        )}
                      >
                        {fix}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </>
          ) : null}

          {/* Instant Feedback + Audio + Explanation */}
          {result ? (
            <m.div
              data-testid="grammar-feedback-box"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              className={cn(
                "space-y-3.5 rounded-2xl border p-5",
                result.correct
                  ? "border-teal-600/35 bg-teal-600/[0.06] dark:border-teal-400/35 dark:bg-teal-400/[0.08]"
                  : "border-rose-600/35 bg-rose-600/[0.06] dark:border-rose-400/35 dark:bg-rose-400/[0.08]"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div
                    className={cn(
                      "flex items-center gap-1.5 text-xs font-semibold",
                      result.correct
                        ? "text-teal-700 dark:text-teal-300"
                        : "text-rose-700 dark:text-rose-300"
                    )}
                  >
                    {result.correct ? (
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{result.correct ? "Doğru" : "Tekrar incele"}</span>
                  </div>
                  <p className="text-[16.5px] font-medium text-foreground">
                    {result.correctSentence}
                  </p>
                </div>

                <SpeakButton
                  text={result.correctSentence}
                  accent={settings.accent}
                  rate={settings.rate}
                  size="sm"
                  testId="grammar-feedback-speak"
                  ariaLabel="Doğru cümleyi dinle"
                />
              </div>

              <p className="text-[14px] leading-relaxed text-muted-foreground">
                {result.explanation}
              </p>

              <m.button
                type="button"
                whileTap={{ scale: 0.985 }}
                transition={SPRING_BUTTON}
                data-testid="grammar-next-question-btn"
                onClick={handleNext}
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <span>
                  {cursor + 1 >= queue.length
                    ? "Sonucu gör"
                    : "Sonraki soru"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </m.button>
            </m.div>
          ) : null}
        </m.div>
      </AnimatePresence>
    </div>
  );
});
