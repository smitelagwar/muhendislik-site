"use client";

import { memo, useMemo, useRef, useState, type FormEvent } from "react";
import { m } from "motion/react";
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Lock,
  RotateCcw,
  Shuffle,
  Undo2,
  X,
} from "lucide-react";
import {
  DEFAULT_MUTATOR_STATE,
  diffMutatedSentence,
  evaluateMutatorPrediction,
  explainMutationDelta,
  mutateSentence,
  MUTATOR_CORE_SENTENCES,
  MUTATOR_CURATED_RECIPES,
  type MutatorCondition,
  type MutatorModal,
  type MutatorPolarity,
  type MutatorRegister,
  type MutatorSlotRole,
  type MutatorState,
  type MutatorTense,
  type MutatorVoice,
} from "@/lib/ingilizce/grammar-sentence-mutator";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_MICRO_POP,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { GrammarInsightCallout } from "./grammar-insight-callout";
import { RepeatSentenceButton } from "./grammar-speak-context";
import { LabHeader } from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";

export interface LabSentenceMutatorProps {
  settings: EnglishSettings;
  onBack: () => void;
}

interface HistoryEntry {
  state: MutatorState;
  en: string;
}

const MAX_UNDO_HISTORY = 12;

const TENSE_OPTIONS: {
  id: MutatorTense;
  labelTr: string;
  shortTag: string;
}[] = [
  { id: "present", labelTr: "Geniş", shortTag: "V1/V-s" },
  { id: "present-continuous", labelTr: "Şimdiki", shortTag: "am/is V-ing" },
  { id: "past", labelTr: "Geçmiş", shortTag: "V2" },
  { id: "past-continuous", labelTr: "Geçmiş Süren", shortTag: "was V-ing" },
  { id: "present-perfect", labelTr: "Pres. Perf.", shortTag: "has V3" },
  { id: "future", labelTr: "Gelecek", shortTag: "will V1" },
];

const VOICE_OPTIONS: { id: MutatorVoice; labelTr: string }[] = [
  { id: "active", labelTr: "Etken (Active)" },
  { id: "passive", labelTr: "Edilgen (Passive)" },
];

const POLARITY_OPTIONS: { id: MutatorPolarity; labelTr: string }[] = [
  { id: "positive", labelTr: "Olumlu (+)" },
  { id: "negative", labelTr: "Olumsuz (−)" },
  { id: "question", labelTr: "Soru (?)" },
];

const MODAL_OPTIONS: {
  id: MutatorModal;
  labelTr: string;
  hintTr: string;
}[] = [
  { id: "none", labelTr: "Düz", hintTr: "Zaman" },
  { id: "can", labelTr: "can", hintTr: "Yetenek" },
  { id: "should", labelTr: "should", hintTr: "Öneri" },
  { id: "must", labelTr: "must", hintTr: "Zorunlu" },
];

const CONDITION_OPTIONS: { id: MutatorCondition; labelTr: string }[] = [
  { id: "real", labelTr: "Gerçek" },
  { id: "second", labelTr: "Hayali (2nd)" },
  { id: "third", labelTr: "Pişmanlık (3rd)" },
];

const REGISTER_OPTIONS: { id: MutatorRegister; labelTr: string }[] = [
  { id: "casual", labelTr: "Günlük" },
  { id: "formal", labelTr: "Resmi / Akademik" },
];

const SLOT_STYLE: Record<
  MutatorSlotRole,
  { box: string; label: string }
> = {
  condition: {
    box: "border-amber-600/35 bg-amber-500/6 dark:border-amber-400/35 dark:bg-amber-400/8",
    label: "text-amber-700 dark:text-amber-300",
  },
  aux: {
    box: "border-sky-600/35 bg-sky-500/6 dark:border-sky-400/35 dark:bg-sky-400/8",
    label: "text-sky-700 dark:text-sky-300",
  },
  subject: {
    box: "border-border/85 bg-background/75",
    label: "text-muted-foreground",
  },
  verb: {
    box: "border-teal-600/40 bg-teal-500/8 dark:border-teal-400/40 dark:bg-teal-400/10",
    label: "text-teal-700 dark:text-teal-300",
  },
  object: {
    box: "border-border/75 bg-background/60",
    label: "text-muted-foreground",
  },
  agent: {
    box: "border-indigo-600/35 bg-indigo-500/6 dark:border-indigo-400/35 dark:bg-indigo-400/10",
    label: "text-indigo-700 dark:text-indigo-300",
  },
  tail: {
    box: "border-border/65 bg-background/45",
    label: "text-muted-foreground",
  },
};

function statesEqual(a: MutatorState, b: MutatorState): boolean {
  return (
    a.tense === b.tense &&
    a.voice === b.voice &&
    a.polarity === b.polarity &&
    (a.modal ?? "none") === (b.modal ?? "none") &&
    a.condition === b.condition &&
    a.register === b.register
  );
}

function buildActiveSummaryParts(state: MutatorState): string[] {
  const parts: string[] = [];
  if (state.condition === "second") {
    parts.push("Hayali (2nd)");
  } else if (state.condition === "third") {
    parts.push("Pişmanlık (3rd)");
  } else if (state.modal && state.modal !== "none") {
    parts.push(`Modal: ${state.modal}`);
  } else {
    const tenseOpt = TENSE_OPTIONS.find((t) => t.id === state.tense);
    parts.push(tenseOpt ? tenseOpt.labelTr : state.tense);
  }
  parts.push(state.voice === "passive" ? "Edilgen" : "Etken");
  parts.push(
    state.polarity === "question"
      ? "Soru"
      : state.polarity === "negative"
        ? "Olumsuz"
        : "Olumlu"
  );
  parts.push(state.register === "formal" ? "Resmi" : "Günlük");
  return parts;
}

export const LabSentenceMutator = memo(function LabSentenceMutator({
  settings,
  onBack,
}: LabSentenceMutatorProps) {
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [state, setState] = useState<MutatorState>(DEFAULT_MUTATOR_STATE);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [mutationTick, setMutationTick] = useState(0);
  const coreStripRef = useRef<HTMLDivElement | null>(null);

  const scrollCoreStrip = (direction: -1 | 1) => {
    const el = coreStripRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 260, behavior: "smooth" });
  };

  // "Kendin Tahmin Et" aktif yazma durumu
  const [predictMode, setPredictMode] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [predictInput, setPredictInput] = useState("");
  const [predictSubmitted, setPredictSubmitted] = useState<string | null>(null);
  const [showFormulaHint, setShowFormulaHint] = useState(false);

  const core = MUTATOR_CORE_SENTENCES[sentenceIdx] ?? MUTATOR_CORE_SENTENCES[0];
  const mutated = useMemo(() => mutateSentence(core, state), [core, state]);

  const previousEntry = history.length > 0 ? history[history.length - 1] : null;
  const previousEn = previousEntry?.en ?? null;
  const previousState = previousEntry?.state ?? null;

  const diffTokens = useMemo(
    () => diffMutatedSentence(previousEn, mutated.en),
    [previousEn, mutated.en]
  );

  const changedCount = useMemo(
    () => diffTokens.filter((t) => t.kind === "changed").length,
    [diffTokens]
  );

  const deltaExplanation = useMemo(
    () => explainMutationDelta(core, previousState, state),
    [core, previousState, state]
  );

  const activeSummaryParts = useMemo(
    () => buildActiveSummaryParts(state),
    [state]
  );

  const predictionEval = useMemo(() => {
    if (predictSubmitted === null) return null;
    return evaluateMutatorPrediction(predictSubmitted, mutated.en);
  }, [predictSubmitted, mutated.en]);

  const clearPredictionDraft = () => {
    setRevealed(false);
    setPredictInput("");
    setPredictSubmitted(null);
    setShowFormulaHint(false);
  };

  const commitStateChange = (nextState: MutatorState) => {
    if (statesEqual(state, nextState)) return;
    triggerHaptic("tap", settings.haptics);
    setHistory((prev) => [
      ...prev.slice(-(MAX_UNDO_HISTORY - 1)),
      { state, en: mutated.en },
    ]);
    setState(nextState);
    setMutationTick((t) => t + 1);
    if (predictMode) clearPredictionDraft();
  };

  const applyPatch = (patch: Partial<MutatorState>) => {
    commitStateChange({ ...state, ...patch });
  };

  const handleSelectSentence = (idx: number) => {
    if (idx === sentenceIdx) return;
    triggerHaptic("tap", settings.haptics);
    setHistory([]);
    setSentenceIdx(idx);
    setMutationTick((t) => t + 1);
    if (predictMode) clearPredictionDraft();
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    triggerHaptic("tap", settings.haptics);
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setState(last.state);
    setMutationTick((t) => t + 1);
    if (predictMode) clearPredictionDraft();
  };

  const handleReset = () => {
    commitStateChange(DEFAULT_MUTATOR_STATE);
  };

  const handleRandomCombo = () => {
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)];
    let next: MutatorState = state;
    for (let attempt = 0; attempt < 12; attempt++) {
      const condition = pick(CONDITION_OPTIONS).id;
      const modal: MutatorModal =
        condition === "real" ? pick(MODAL_OPTIONS).id : "none";
      const candidate: MutatorState = {
        tense: pick(TENSE_OPTIONS).id,
        voice: pick(VOICE_OPTIONS).id,
        polarity: pick(POLARITY_OPTIONS).id,
        modal,
        condition,
        register: pick(REGISTER_OPTIONS).id,
      };
      if (mutateSentence(core, candidate).en !== mutated.en) {
        next = candidate;
        break;
      }
    }
    commitStateChange(next);
  };

  const handlePredictionSubmit = (event: FormEvent) => {
    event.preventDefault();
    triggerHaptic("tap", settings.haptics);
    const trimmed = predictInput.trim();
    setPredictSubmitted(trimmed);
    const evaluated = evaluateMutatorPrediction(trimmed, mutated.en);
    if (evaluated.isExact) {
      setRevealed(true);
    }
  };

  const isDefault = statesEqual(state, DEFAULT_MUTATOR_STATE);
  const hiddenForPrediction = predictMode && !revealed;
  const activeModal: MutatorModal = state.modal ?? "none";
  const tenseLocked =
    mutated.tenseLockedByCondition || mutated.tenseLockedByModal;
  const modalLocked = mutated.tenseLockedByCondition;
  const showBeforeAfter =
    Boolean(previousEn) && previousEn !== mutated.en && !hiddenForPrediction;

  return (
    <div
      data-testid="lab-sentence-mutator"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="03"
        compactKicker={`${MUTATOR_CORE_SENTENCES.length} Cümle · 6 Eksen`}
        fullKicker={`${MUTATOR_CORE_SENTENCES.length} Çekirdek Cümle · 6 Canlı Dönüşüm Ekseni`}
        title="Canlı Cümle Mutasyon Makinesi"
        stackActionOnMobile
        onBack={onBack}
        rightSlot={
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={SPRING_BUTTON}
            data-testid="mutator-predict-toggle"
            aria-pressed={predictMode}
            onClick={() => {
              triggerHaptic("tap", settings.haptics);
              setPredictMode((v) => !v);
              clearPredictionDraft();
            }}
            className={cn(
              "inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors sm:w-auto",
              predictMode
                ? "border-teal-600/45 bg-teal-600/12 text-teal-800 dark:border-teal-400/45 dark:bg-teal-400/14 dark:text-teal-200"
                : "border-border bg-card text-foreground hover:border-foreground/30"
            )}
          >
            {predictMode ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tahmin Modu Açık</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kendin Tahmin Et</span>
              </>
            )}
          </m.button>
        }
      />

      {/* Kaydırılabilir İçerik */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-10">
        <div className="mx-auto w-full max-w-[1060px] space-y-4">
          {/* Üst Şerit: Tek Satır Çekirdek Cümle Seçici + Hızlı Tarifler */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Önceki cümleleri kaydır"
                onClick={() => scrollCoreStrip(-1)}
                className="hidden h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground sm:inline-flex"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div
                ref={coreStripRef}
                role="group"
                aria-label="Çekirdek cümle seç"
                className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]"
              >
                {MUTATOR_CORE_SENTENCES.map((item, idx) => {
                  const active = idx === sentenceIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`mutator-core-${item.id}`}
                      aria-pressed={active}
                      onClick={() => handleSelectSentence(idx)}
                      className={cn(
                        "min-h-[36px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors",
                        active
                          ? "border-foreground bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{item.labelTr}</span>
                      <span className="ml-1.5 font-mono text-[10px] opacity-75">
                        {item.level}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Sonraki cümleleri kaydır"
                onClick={() => scrollCoreStrip(1)}
                className="hidden h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground sm:inline-flex"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* 4 Hazır Yüksek Değerli Dönüşüm Tarifi */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:pr-0 sm:[mask-image:none]">
              <span className="shrink-0 pr-1 font-mono text-[11px] text-muted-foreground">
                Hızlı tarif:
              </span>
              {MUTATOR_CURATED_RECIPES.map((recipe) => {
                const isActive = statesEqual(state, recipe.state);
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    data-testid={`mutator-recipe-${recipe.id}`}
                    aria-pressed={isActive}
                    onClick={() => commitStateChange(recipe.state)}
                    className={cn(
                      "inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium whitespace-nowrap transition-colors",
                      isActive
                        ? "border-teal-600/50 bg-teal-600/12 text-teal-800 dark:border-teal-400/50 dark:bg-teal-400/14 dark:text-teal-200"
                        : "border-border/75 bg-background/60 text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                    )}
                  >
                    <span>{recipe.labelTr}</span>
                    <span className="font-mono text-[10px] opacity-70">
                      {recipe.patternEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            {/* 1. CANLI MUTASYON SAHNESİ (Masaüstü: Sol üst · Mobil: En üst) */}
            <div className="glass-card rounded-2xl p-5 lg:col-start-1 lg:row-start-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div
                      data-testid="mutator-formula"
                      className="font-mono text-[12px] font-semibold text-teal-700 dark:text-teal-300"
                    >
                      {hiddenForPrediction && !showFormulaHint
                        ? "Tahmin modu · Önce zihninde veya yazarak kur"
                        : mutated.formulaEn}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-muted-foreground">
                      {activeSummaryParts.map((part, idx) => (
                        <span key={`${part}-${idx}`}>
                          {idx > 0 ? "· " : ""}
                          {part}
                        </span>
                      ))}
                    </div>
                  </div>

                  {!hiddenForPrediction ? (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <SpeakButton
                        text={mutated.en}
                        accent={settings.accent}
                        rate={settings.rate}
                        size="md"
                        testId="mutator-speak-btn"
                        ariaLabel="Dönüştürülmüş cümleyi dinle"
                      />
                      <RepeatSentenceButton
                        text={mutated.en}
                        tr={mutated.tr}
                        highlight={mutated.highlightEn}
                        contextLabel={`Mutasyon · ${core.labelTr}`}
                        testId="mutator-repeat-btn"
                      />
                    </div>
                  ) : null}
                </div>

                {/* Önce → Şimdi Karşılaştırma Şeridi */}
                {showBeforeAfter ? (
                  <div
                    data-testid="mutator-before-after"
                    className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-xl border border-border/65 bg-background/55 px-3 py-2 text-[12.5px]"
                  >
                    <div className="min-w-0 flex-1 text-muted-foreground">
                      <span className="mr-1.5 font-mono text-[10.5px] font-semibold text-muted-foreground/80">
                        Önce:
                      </span>
                      <span className="line-through decoration-muted-foreground/45">
                        {previousEn}
                      </span>
                    </div>
                    {changedCount > 0 ? (
                      <span className="shrink-0 font-mono text-[10.5px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                        {changedCount} kelime değişti
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {/* Cümle Çıktısı (Diff Vurgulu) veya Aktif Tahmin Atölyesi */}
                {hiddenForPrediction ? (
                  <m.div
                    key={`predict-${core.id}-${mutationTick}`}
                    initial={{ opacity: 0.5, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    data-testid="mutator-predict-mask"
                    className="mt-4 space-y-3 rounded-xl border border-dashed border-border bg-background/60 p-4"
                  >
                    <div className="space-y-1">
                      <span className="font-mono text-[10.5px] text-muted-foreground">
                        Hedef Türkçe anlam
                      </span>
                      <p className="text-[15.5px] leading-snug font-semibold text-foreground">
                        {mutated.tr}
                      </p>
                    </div>

                    <form
                      onSubmit={handlePredictionSubmit}
                      className="space-y-2.5"
                    >
                      <label htmlFor="mutator-predict-input" className="sr-only">
                        İngilizce tahminini yaz
                      </label>
                      <input
                        id="mutator-predict-input"
                        data-testid="mutator-predict-input"
                        type="text"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        value={predictInput}
                        onChange={(e) => setPredictInput(e.target.value)}
                        placeholder="İngilizce cümleyi yazıp Enter'a bas..."
                        className="min-h-[42px] w-full rounded-xl border border-border bg-card px-3.5 text-[14px] text-foreground placeholder:text-muted-foreground/70 focus:border-teal-600/60 focus:outline-none dark:focus:border-teal-400/60"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <m.button
                          type="submit"
                          whileTap={{ scale: 0.96 }}
                          transition={SPRING_BUTTON}
                          data-testid="mutator-predict-submit"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Kontrol Et</span>
                        </m.button>

                        <button
                          type="button"
                          data-testid="mutator-hint-btn"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setShowFormulaHint((v) => !v);
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/30"
                        >
                          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{showFormulaHint ? "Formülü Gizle" : "Formül İpucu"}</span>
                        </button>

                        <button
                          type="button"
                          data-testid="mutator-reveal-btn"
                          onClick={() => {
                            triggerHaptic("tap", settings.haptics);
                            setRevealed(true);
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-secondary px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary/80"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>İngilizce Sonucu Aç</span>
                        </button>
                      </div>
                    </form>

                    {/* Kelime Kelime Geri Bildirim */}
                    {predictionEval ? (
                      <div
                        data-testid="mutator-predict-feedback"
                        className="space-y-2 rounded-xl border border-border/80 bg-card/85 p-3"
                      >
                        <p
                          className={cn(
                            "text-[12.5px] font-medium",
                            predictionEval.isExact
                              ? "text-teal-700 dark:text-teal-300"
                              : "text-foreground"
                          )}
                        >
                          {predictionEval.feedbackTr}
                        </p>
                        {predictSubmitted && predictSubmitted.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 font-mono text-[12px]">
                            {predictionEval.tokens.map((tok, idx) => (
                              <span
                                key={`${tok.word}-${idx}`}
                                className={cn(
                                  "rounded-md px-1.5 py-0.5",
                                  tok.status === "match"
                                    ? "bg-teal-600/14 text-teal-800 dark:bg-teal-400/18 dark:text-teal-200"
                                    : "bg-rose-500/12 text-rose-800 dark:bg-rose-400/18 dark:text-rose-200"
                                )}
                              >
                                {tok.status === "match" ? tok.word : "•••"}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </m.div>
                ) : (
                  <m.div
                    key={`out-${core.id}-${mutationTick}`}
                    initial={{ opacity: 0.55, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                  >
                    {predictMode && predictionEval?.isExact ? (
                      <div
                        data-testid="mutator-predict-success"
                        className="mt-3 inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-teal-700 dark:text-teal-300"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tahminin birebir doğru!</span>
                      </div>
                    ) : null}
                    <p
                      data-testid="mutator-output-en"
                      className="mt-3.5 text-[21px] leading-[1.55] font-semibold tracking-[-0.02em] text-foreground sm:text-[23px]"
                    >
                      {diffTokens.map((tok, idx) => (
                        <span key={`${idx}-${tok.word}`}>
                          {idx > 0 ? " " : null}
                          {tok.kind === "changed" ? (
                            <m.span
                              key={`m-${mutationTick}-${idx}-${tok.word}`}
                              initial={{ opacity: 0.45, y: -3, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={SPRING_MICRO_POP}
                              data-diff-kind={tok.kind}
                              className="inline-block rounded-md bg-teal-600/14 px-1.5 py-0.5 text-teal-800 dark:bg-teal-400/18 dark:text-teal-200"
                            >
                              {tok.word}
                            </m.span>
                          ) : (
                            <span
                              data-diff-kind={tok.kind}
                              className="inline-block rounded-md transition-colors duration-150"
                            >
                              {tok.word}
                            </span>
                          )}
                        </span>
                      ))}
                    </p>
                    <p
                      data-testid="mutator-output-tr"
                      className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground"
                    >
                      {mutated.tr}
                    </p>
                  </m.div>
                )}

                {/* Alt Aksiyon Şeridi: Rastgele + Geri Al + Sıfırla */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BUTTON}
                      data-testid="mutator-random-btn"
                      onClick={handleRandomCombo}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/30"
                    >
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rastgele</span>
                    </m.button>

                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BUTTON}
                      data-testid="mutator-undo-btn"
                      disabled={history.length === 0}
                      onClick={handleUndo}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">
                        {history.length > 0
                          ? `Geri Al (${history.length})`
                          : "Geri Al"}
                      </span>
                    </m.button>

                    {!isDefault ? (
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_BUTTON}
                        data-testid="mutator-reset-btn"
                        onClick={handleReset}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-secondary px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary/80"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sıfırla</span>
                      </m.button>
                    ) : null}
                  </div>
                </div>
              </div>

            {/* 2. KOMPAKT 6 EKSENLİ DÖNÜŞÜM PANELİ (Masaüstü: Sağ yapışkan · Mobil: Sahnenin hemen altı!) */}
            <div className="glass-card space-y-3 rounded-2xl p-4 lg:sticky lg:top-2 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              {/* 1. Zaman Ekseni (6 Zaman · 3×2 Grid) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    1. Zaman (Tense)
                  </span>
                  {mutated.tenseLockedByCondition ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-amber-700 dark:text-amber-300">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Koşul kipine bağlı</span>
                    </span>
                  ) : mutated.tenseLockedByModal ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-sky-700 dark:text-sky-300">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Modal kipine bağlı</span>
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {TENSE_OPTIONS.map((opt) => {
                    const active = !tenseLocked && state.tense === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-tense-${opt.id}`}
                        disabled={tenseLocked}
                        aria-pressed={active}
                        onClick={() => applyPatch({ tense: opt.id })}
                        className={cn(
                          "relative flex min-h-[42px] flex-col items-center justify-center rounded-xl border px-2 py-1 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                          active
                            ? "border-transparent text-teal-800 dark:text-teal-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-tense-active"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl border border-teal-600/55 bg-teal-600/12 dark:border-teal-400/55 dark:bg-teal-400/15"
                          />
                        ) : null}
                        <span className="relative z-10 text-[12px] leading-tight font-semibold whitespace-nowrap">
                          {opt.labelTr}
                        </span>
                        <span className="relative z-10 font-mono text-[9.5px] opacity-65 whitespace-nowrap">
                          {opt.shortTag}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Çatı Ekseni (Active / Passive) */}
              <div className="space-y-1.5 border-t border-border/65 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    2. Çatı (Voice)
                  </span>
                  <span className="font-mono text-[10.5px] text-muted-foreground">
                    Özne ↔ Nesne
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {VOICE_OPTIONS.map((opt) => {
                    const active = state.voice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-voice-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => applyPatch({ voice: opt.id })}
                        className={cn(
                          "relative min-h-[38px] rounded-xl border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                          active
                            ? "border-transparent font-semibold text-indigo-800 dark:text-indigo-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-voice-active"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl border border-indigo-600/50 bg-indigo-600/10 dark:border-indigo-400/50 dark:bg-indigo-400/14"
                          />
                        ) : null}
                        <span className="relative z-10">{opt.labelTr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Kip Ekseni (Olumlu / Olumsuz / Soru) */}
              <div className="space-y-1.5 border-t border-border/65 pt-3">
                <span className="block text-[12.5px] font-semibold text-foreground">
                  3. Kip (Olumlu · Olumsuz · Soru)
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {POLARITY_OPTIONS.map((opt) => {
                    const active = state.polarity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-polarity-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => applyPatch({ polarity: opt.id })}
                        className={cn(
                          "relative min-h-[38px] rounded-xl border px-2 text-[12px] font-medium whitespace-nowrap transition-colors",
                          active
                            ? "border-transparent font-semibold text-teal-800 dark:text-teal-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-polarity-active"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl border border-teal-600/55 bg-teal-600/12 dark:border-teal-400/55 dark:bg-teal-400/15"
                          />
                        ) : null}
                        <span className="relative z-10">{opt.labelTr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Modal Ekseni (Düz / can / should / must) */}
              <div className="space-y-1.5 border-t border-border/65 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    4. Modal (Kip Fiili)
                  </span>
                  {modalLocked ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-amber-700 dark:text-amber-300">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Koşul kipine bağlı</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[10.5px] text-muted-foreground">
                      + V1 / be V3
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {MODAL_OPTIONS.map((opt) => {
                    const active = !modalLocked && activeModal === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-modal-${opt.id}`}
                        disabled={modalLocked}
                        aria-pressed={active}
                        onClick={() => applyPatch({ modal: opt.id })}
                        className={cn(
                          "relative flex min-h-[42px] flex-col items-center justify-center rounded-xl border px-1.5 py-1 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                          active
                            ? "border-transparent text-sky-800 dark:text-sky-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-modal-active"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl border border-sky-600/50 bg-sky-600/12 dark:border-sky-400/50 dark:bg-sky-400/15"
                          />
                        ) : null}
                        <span className="relative z-10 text-[12px] leading-tight font-semibold whitespace-nowrap">
                          {opt.labelTr}
                        </span>
                        <span className="relative z-10 font-mono text-[9.5px] opacity-65 whitespace-nowrap">
                          {opt.hintTr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Koşul Ekseni (Real / 2nd / 3rd) */}
              <div className="space-y-1.5 border-t border-border/65 pt-3">
                <span className="block text-[12.5px] font-semibold text-foreground">
                  5. Koşul (Conditionals)
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {CONDITION_OPTIONS.map((opt) => {
                    const active = state.condition === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-condition-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => applyPatch({ condition: opt.id })}
                        className={cn(
                          "relative min-h-[38px] rounded-xl border px-2 text-[11.5px] font-medium whitespace-nowrap transition-colors sm:text-[12px]",
                          active
                            ? "border-transparent font-semibold text-amber-800 dark:text-amber-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-condition-active"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl border border-amber-600/50 bg-amber-600/12 dark:border-amber-400/50 dark:bg-amber-400/15"
                          />
                        ) : null}
                        <span className="relative z-10">{opt.labelTr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Üslup Ekseni (Günlük / Resmi) */}
              <div className="space-y-1.5 border-t border-border/65 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    6. Üslup (Register)
                  </span>
                  <span className="truncate font-mono text-[10.5px] text-muted-foreground">
                    {core.casualVerb.base} ↔ {core.formalVerb.base}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {REGISTER_OPTIONS.map((opt) => {
                    const active = state.register === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-register-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => applyPatch({ register: opt.id })}
                        className={cn(
                          "relative min-h-[38px] rounded-xl border px-2.5 text-[12px] font-medium whitespace-nowrap transition-colors",
                          active
                            ? "border-transparent font-semibold text-teal-800 dark:text-teal-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-register-active"
                            transition={SPRING_TAB}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-xl border border-teal-600/55 bg-teal-600/12 dark:border-teal-400/55 dark:bg-teal-400/15"
                          />
                        ) : null}
                        <span className="relative z-10">{opt.labelTr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 3. CÜMLE MİMARİSİ + DELTA AÇIKLAMA + DOĞRU/YANLIŞ (Masaüstü: Sol alt · Mobil: Switchboard altı · Tahmin modunda gizli!) */}
            {!hiddenForPrediction ? (
              <div className="space-y-4 lg:col-start-1 lg:row-start-2">
                {/* Cümle Mimarisi (Adım Adım Rol Blokları) */}
                <div
                  data-testid="mutator-blueprint"
                  className="glass-card rounded-2xl p-4 sm:p-5"
                >
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[14px] font-semibold text-foreground">
                      Cümle Mimarisi
                    </h3>
                    <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                      {state.voice === "passive" ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300">
                          <ArrowLeftRight
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                          <span>Özne ↔ Nesne yer değiştirdi</span>
                        </span>
                      ) : (
                        <span>Nasıl Kuruldu?</span>
                      )}
                    </div>
                  </div>

                  <m.div
                    key={`slots-${core.id}-${mutationTick}`}
                    initial={{ opacity: 0.55, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                    className="flex flex-wrap items-stretch gap-1.5"
                  >
                    {mutated.slots.map((slot, idx) => {
                      const style = SLOT_STYLE[slot.role];
                      return (
                        <div
                          key={`${slot.role}-${idx}-${slot.tokenEn}`}
                          data-slot-role={slot.role}
                          className={cn(
                            "flex min-w-0 flex-col justify-center rounded-xl border px-2.5 py-1.5",
                            slot.swapped && slot.role === "subject"
                              ? "border-indigo-600/40 bg-indigo-500/7 dark:border-indigo-400/40 dark:bg-indigo-400/10"
                              : style.box
                          )}
                        >
                          <span
                            className={cn(
                              "font-mono text-[9.5px] font-semibold tracking-wide uppercase tabular-nums",
                              slot.swapped && slot.role === "subject"
                                ? "text-indigo-700 dark:text-indigo-300"
                                : style.label
                            )}
                          >
                            {idx + 1} · {slot.labelTr}
                          </span>
                          <span className="mt-0.5 text-[12.5px] font-semibold text-foreground">
                            {slot.tokenEn}
                          </span>
                        </div>
                      );
                    })}
                  </m.div>
                </div>

                {/* Delta-Duyarlı "Az Önce Ne Değişti?" Açıklaması */}
                <m.div
                  key={deltaExplanation}
                  initial={{ opacity: 0.55, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                >
                  <GrammarInsightCallout
                    variant="rule"
                    label="Az Önce Ne Değişti?"
                    text={deltaExplanation}
                  />
                </m.div>

                {/* Bağlamsal "Nasıl Olmalı? · Doğru vs. Yanlış" */}
                <div
                  data-testid="mutator-common-mistake"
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
                        {mutated.commonMistake.wrongEn}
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
                        {mutated.commonMistake.rightEn}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                    {mutated.commonMistake.whyTr}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
});
