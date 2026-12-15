"use client";

import { memo, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  Shuffle,
} from "lucide-react";
import {
  DEFAULT_MUTATOR_STATE,
  diffMutatedSentence,
  mutateSentence,
  MUTATOR_CORE_SENTENCES,
  type MutatorCondition,
  type MutatorPolarity,
  type MutatorRegister,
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
import { LabHeader, LabStageTransition } from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";

export interface LabSentenceMutatorProps {
  settings: EnglishSettings;
  onBack: () => void;
}

const TENSE_OPTIONS: { id: MutatorTense; labelTr: string }[] = [
  { id: "present", labelTr: "Geniş (Present)" },
  { id: "past", labelTr: "Geçmiş (Past)" },
  { id: "present-perfect", labelTr: "Present Perfect" },
  { id: "future", labelTr: "Gelecek (Future)" },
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

const CONDITION_OPTIONS: { id: MutatorCondition; labelTr: string }[] = [
  { id: "real", labelTr: "Gerçek" },
  { id: "second", labelTr: "Hayali (2nd)" },
  { id: "third", labelTr: "Pişmanlık (3rd)" },
];

const REGISTER_OPTIONS: { id: MutatorRegister; labelTr: string }[] = [
  { id: "casual", labelTr: "Günlük" },
  { id: "formal", labelTr: "Resmi / Akademik" },
];

export const LabSentenceMutator = memo(function LabSentenceMutator({
  settings,
  onBack,
}: LabSentenceMutatorProps) {
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [state, setState] = useState<MutatorState>(DEFAULT_MUTATOR_STATE);
  const [previousEn, setPreviousEn] = useState<string | null>(null);
  const [mutationTick, setMutationTick] = useState(0);
  const [predictMode, setPredictMode] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const core = MUTATOR_CORE_SENTENCES[sentenceIdx] ?? MUTATOR_CORE_SENTENCES[0];

  const mutated = useMemo(() => mutateSentence(core, state), [core, state]);

  const diffTokens = useMemo(
    () => diffMutatedSentence(previousEn, mutated.en),
    [previousEn, mutated.en]
  );

  const changedCount = useMemo(
    () => diffTokens.filter((t) => t.kind === "changed").length,
    [diffTokens]
  );

  const applyPatch = (patch: Partial<MutatorState>) => {
    triggerHaptic("tap", settings.haptics);
    setPreviousEn(mutated.en);
    setState((prev) => ({ ...prev, ...patch }));
    setMutationTick((t) => t + 1);
    if (predictMode) setRevealed(false);
  };

  const handleSelectSentence = (idx: number) => {
    triggerHaptic("tap", settings.haptics);
    setPreviousEn(null);
    setSentenceIdx(idx);
    setMutationTick((t) => t + 1);
    if (predictMode) setRevealed(false);
  };

  const handleReset = () => {
    triggerHaptic("tap", settings.haptics);
    setPreviousEn(mutated.en);
    setState(DEFAULT_MUTATOR_STATE);
    setMutationTick((t) => t + 1);
    setRevealed(false);
  };

  const handleRandomCombo = () => {
    triggerHaptic("tap", settings.haptics);
    const pick = <T,>(arr: readonly T[]): T =>
      arr[Math.floor(Math.random() * arr.length)];
    let next: MutatorState = state;
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate: MutatorState = {
        tense: pick(TENSE_OPTIONS).id,
        voice: pick(VOICE_OPTIONS).id,
        polarity: pick(POLARITY_OPTIONS).id,
        condition: pick(CONDITION_OPTIONS).id,
        register: pick(REGISTER_OPTIONS).id,
      };
      if (mutateSentence(core, candidate).en !== mutated.en) {
        next = candidate;
        break;
      }
    }
    setPreviousEn(mutated.en);
    setState(next);
    setMutationTick((t) => t + 1);
    if (predictMode) setRevealed(false);
  };

  const isDefault =
    state.tense === DEFAULT_MUTATOR_STATE.tense &&
    state.voice === DEFAULT_MUTATOR_STATE.voice &&
    state.polarity === DEFAULT_MUTATOR_STATE.polarity &&
    state.condition === DEFAULT_MUTATOR_STATE.condition &&
    state.register === DEFAULT_MUTATOR_STATE.register;

  const hiddenForPrediction = predictMode && !revealed;

  return (
    <div
      data-testid="lab-sentence-mutator"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="03"
        compactKicker="10 Cümle · 8 Dönüşüm"
        fullKicker="10 Çekirdek Cümle · 8 Canlı Dönüşüm Anahtarı"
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
              setRevealed(false);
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
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-12">
        <div className="mx-auto w-full max-w-[1040px] space-y-5">
          {/* Çekirdek Cümle Seçici */}
          <div
            role="group"
            aria-label="Çekirdek cümle seç"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none]"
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
                    "min-h-[38px] shrink-0 rounded-xl border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors",
                    active
                      ? "border-foreground bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{item.labelTr}</span>
                  <span className="ml-1.5 font-mono text-[10.5px] opacity-75">
                    {item.level}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.1fr_1fr] lg:items-start">
            {/* Sol: Canlı Mutasyon Sahnesi + Açıklama */}
            <div className="space-y-4">
              <div className="glass-card rounded-2xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="font-mono text-[11.5px] text-teal-700 dark:text-teal-300">
                      {mutated.formulaEn}
                    </div>
                    <div className="text-[12px] text-muted-foreground">
                      {previousEn && changedCount > 0 && !hiddenForPrediction
                        ? `${changedCount} kelime son dokunuşta dönüştü`
                        : "Anahtarları çevirdikçe değişen kelimeler vurgulanır"}
                    </div>
                  </div>

                  {!hiddenForPrediction ? (
                    <div className="flex items-center gap-0.5">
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

                {/* Cümle Çıktısı (Diff Vurgulu veya Tahmin Maskeli) */}
                <AnimatePresence mode="wait" initial={false}>
                  {hiddenForPrediction ? (
                    <m.div
                      key="predict-mask"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      data-testid="mutator-predict-mask"
                      className="mt-4 space-y-3 rounded-xl border border-dashed border-border bg-background/60 p-4 text-center"
                    >
                      <p className="text-[14.5px] font-medium text-foreground">
                        {mutated.tr}
                      </p>
                      <p className="text-[12.5px] text-muted-foreground">
                        Bu Türkçe anlamı seçili anahtarlara göre önce aklında kur.
                      </p>
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_BUTTON}
                        data-testid="mutator-reveal-btn"
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setRevealed(true);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>İngilizce Sonucu Aç</span>
                      </m.button>
                    </m.div>
                  ) : (
                    <m.div
                      key="mutated-output"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                    >
                      <p
                        data-testid="mutator-output-en"
                        className="mt-4 text-[22px] leading-[1.58] font-semibold tracking-[-0.02em] text-foreground sm:text-[24px]"
                      >
                        {diffTokens.map((tok, idx) => (
                          <span key={`${idx}-${tok.word}`}>
                            {idx > 0 ? " " : null}
                            {tok.kind === "changed" ? (
                              <m.span
                                key={`m-${mutationTick}-${idx}-${tok.word}`}
                                initial={{ opacity: 0.4, y: -4, scale: 0.95 }}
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
                                className="inline-block rounded-md transition-colors duration-200"
                              >
                                {tok.word}
                              </span>
                            )}
                          </span>
                        ))}
                      </p>
                      <p
                        data-testid="mutator-output-tr"
                        className="mt-2.5 text-[14.5px] leading-relaxed text-muted-foreground"
                      >
                        {mutated.tr}
                      </p>
                    </m.div>
                  )}
                </AnimatePresence>

                {/* Hızlı Aksiyonlar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5">
                  <div className="flex items-center gap-2">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BUTTON}
                      data-testid="mutator-random-btn"
                      onClick={handleRandomCombo}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 text-[12.5px] font-medium text-foreground transition-colors hover:border-foreground/30"
                    >
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rastgele Kombinasyon</span>
                    </m.button>
                    {!isDefault ? (
                      <m.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={SPRING_BUTTON}
                        data-testid="mutator-reset-btn"
                        onClick={handleReset}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-secondary px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary/80"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sıfırla</span>
                      </m.button>
                    ) : null}
                  </div>
                </div>
              </div>

              <LabStageTransition stageKey={mutated.explanationTr}>
                <GrammarInsightCallout
                  variant="rule"
                  label="Az Önce Ne Değişti?"
                  text={mutated.explanationTr}
                />
              </LabStageTransition>
            </div>

            {/* Sağ: 5 Eksenli Dönüşüm Anahtar Paneli */}
            <div className="glass-card space-y-4 rounded-2xl p-4 sm:p-5">
              {/* 1. Zaman Ekseni */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-foreground">
                    1. Zaman (Tense)
                  </span>
                  {mutated.tenseLockedByCondition ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-700 dark:text-amber-300">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Koşul kipine bağlı</span>
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {TENSE_OPTIONS.map((opt) => {
                    const active =
                      !mutated.tenseLockedByCondition && state.tense === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`mut-tense-${opt.id}`}
                        disabled={mutated.tenseLockedByCondition}
                        aria-pressed={active}
                        onClick={() => applyPatch({ tense: opt.id })}
                        className={cn(
                          "relative min-h-[40px] rounded-xl border px-3 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45",
                          active
                            ? "border-transparent font-semibold text-teal-800 dark:text-teal-200"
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
                        <span className="relative z-10">{opt.labelTr}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Çatı Ekseni (Active / Passive) */}
              <div className="space-y-2 border-t border-border/65 pt-3.5">
                <span className="block text-[12.5px] font-semibold text-foreground">
                  2. Çatı (Voice)
                </span>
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
                          "relative min-h-[40px] rounded-xl border px-3 text-[12.5px] font-medium transition-colors",
                          active
                            ? "border-transparent font-semibold text-teal-800 dark:text-teal-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-voice-active"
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

              {/* 3. Kip Ekseni (Olumlu / Olumsuz / Soru) */}
              <div className="space-y-2 border-t border-border/65 pt-3.5">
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
                          "relative min-h-[40px] rounded-xl border px-2.5 text-[12.5px] font-medium transition-colors",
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

              {/* 4. Koşul Ekseni (Real / 2nd / 3rd) */}
              <div className="space-y-2 border-t border-border/65 pt-3.5">
                <span className="block text-[12.5px] font-semibold text-foreground">
                  4. Koşul (Conditionals)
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
                          "relative min-h-[40px] rounded-xl border px-2 text-[12px] font-medium transition-colors sm:text-[12.5px]",
                          active
                            ? "border-transparent font-semibold text-teal-800 dark:text-teal-200"
                            : "border-border/75 bg-background/55 text-foreground hover:border-foreground/30"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="mutator-condition-active"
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

              {/* 5. Üslup Ekseni (Günlük / Resmi) */}
              <div className="space-y-2 border-t border-border/65 pt-3.5">
                <span className="block text-[12.5px] font-semibold text-foreground">
                  5. Üslup (Register)
                </span>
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
                          "relative min-h-[40px] rounded-xl border px-3 text-[12.5px] font-medium transition-colors",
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
          </div>
        </div>
      </div>
    </div>
  );
});
