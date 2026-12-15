"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Radar,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import {
  loadInteractiveLabsProgress,
  markInteractiveLabItemSolved,
  subscribeInteractiveLabsProgress,
} from "@/lib/ingilizce/grammar-interactive-storage";
import {
  filterTurklishCases,
  getOrderedFixChoices,
  scanTurklishText,
  TURKLISH_CASES,
  TURKLISH_CATEGORIES,
  TURKLISH_SCANNER_PRESETS,
  TURKLISH_SCANNER_RULE_COUNT,
  type TurklishCategoryId,
} from "@/lib/ingilizce/grammar-turklish-hunter";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { GrammarInsightCallout, HighlightedText } from "./grammar-insight-callout";
import { RepeatSentenceButton } from "./grammar-speak-context";
import {
  LAB_WRONG_SHAKE,
  LabHeader,
  LabRevealBlock,
  LabSegmentedControl,
  LabStageTransition,
} from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";

export interface LabTurklishHunterProps {
  settings: EnglishSettings;
  onBack: () => void;
}

type HunterTab = "hunt" | "scanner";

export const LabTurklishHunter = memo(function LabTurklishHunter({
  settings,
  onBack,
}: LabTurklishHunterProps) {
  const [tab, setTab] = useState<HunterTab>("hunt");
  const [category, setCategory] = useState<TurklishCategoryId | "ALL">("ALL");
  const [caseIdx, setCaseIdx] = useState(0);
  const [navDir, setNavDir] = useState<1 | -1 | 0>(0);

  // Av Modu 2 aşama: 1) Hatalı kelimeyi yakala -> 2) Doğru İngilizce düzeltmeyi seç
  const [wrongTokenAttempt, setWrongTokenAttempt] = useState<number | null>(
    null
  );
  const [wrongShakeTick, setWrongShakeTick] = useState(0);
  const [spottedCulprit, setSpottedCulprit] = useState(false);
  const [pickedFixIdx, setPickedFixIdx] = useState<number | null>(null);
  const [solvedIds, setSolvedIds] = useState<Record<string, boolean>>(
    () => loadInteractiveLabsProgress().turklish
  );

  useEffect(() => {
    setSolvedIds(loadInteractiveLabsProgress().turklish);
    return subscribeInteractiveLabsProgress(() => {
      setSolvedIds(loadInteractiveLabsProgress().turklish);
    });
  }, []);

  // Serbest Tarayıcı Modu
  const [scannerInput, setScannerInput] = useState<string>(
    TURKLISH_SCANNER_PRESETS[0].text
  );

  const cases = useMemo(() => filterTurklishCases(category), [category]);
  const safeIdx = cases.length > 0 ? Math.min(caseIdx, cases.length - 1) : 0;
  const activeCase = cases[safeIdx] ?? TURKLISH_CASES[0];

  const solvedCount = useMemo(
    () => Object.values(solvedIds).filter(Boolean).length,
    [solvedIds]
  );

  const scanReport = useMemo(
    () => scanTurklishText(scannerInput),
    [scannerInput]
  );

  const highlightedScanParts = useMemo(() => {
    const text = scanReport.originalText;
    if (!text || scanReport.hits.length === 0) return [];
    const parts: { text: string; isTrap: boolean; idx: number }[] = [];
    let cursor = 0;
    scanReport.hits.forEach((hit, i) => {
      if (hit.start > cursor) {
        parts.push({
          text: text.slice(cursor, hit.start),
          isTrap: false,
          idx: i,
        });
      }
      parts.push({
        text: text.slice(hit.start, hit.end),
        isTrap: true,
        idx: i,
      });
      cursor = hit.end;
    });
    if (cursor < text.length) {
      parts.push({
        text: text.slice(cursor),
        isTrap: false,
        idx: scanReport.hits.length,
      });
    }
    return parts;
  }, [scanReport]);

  function goToCase(nextIdx: number, dir: 1 | -1 | 0 = 0) {
    if (cases.length === 0) return;
    const bounded = (nextIdx + cases.length) % cases.length;
    setNavDir(dir);
    setCaseIdx(bounded);
    setWrongTokenAttempt(null);
    setSpottedCulprit(false);
    setPickedFixIdx(null);
  }

  function handleTokenClick(tokenIdx: number) {
    if (!activeCase || spottedCulprit) return;
    if (activeCase.culpritIndices.includes(tokenIdx)) {
      triggerHaptic("success", settings.haptics);
      setSpottedCulprit(true);
      setWrongTokenAttempt(null);
    } else {
      triggerHaptic("error", settings.haptics);
      setWrongTokenAttempt(tokenIdx);
      setWrongShakeTick((t) => t + 1);
    }
  }

  const orderedFixes = useMemo(
    () => (activeCase ? getOrderedFixChoices(activeCase) : { choices: [], correctIndex: 0 }),
    [activeCase]
  );

  function handlePickFix(idx: number) {
    if (!activeCase) return;
    setPickedFixIdx(idx);
    if (idx === orderedFixes.correctIndex) {
      triggerHaptic("success", settings.haptics);
      const nextSnap = markInteractiveLabItemSolved("turklish", activeCase.id);
      setSolvedIds(nextSnap.turklish);
    } else {
      triggerHaptic("error", settings.haptics);
    }
  }

  const fixSolved =
    pickedFixIdx !== null && pickedFixIdx === orderedFixes.correctIndex;

  return (
    <div
      data-testid="lab-turklish-hunter"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="05"
        compactKicker="Turklish Dedektörü"
        fullKicker={`Turklish Dedektörü · ${TURKLISH_CASES.length} Vaka · ${TURKLISH_SCANNER_RULE_COUNT} Kural`}
        title="“Türkçe Beyin” Tuzak Avcısı"
        stackActionOnMobile
        onBack={onBack}
        rightSlot={
          <LabSegmentedControl<HunterTab>
            value={tab}
            layoutId="turklish-mode-tab"
            ariaLabel="Turklish çalışma modu"
            fullWidthOnMobile
            size="sm"
            onChange={(next) => {
              triggerHaptic("tap", settings.haptics);
              setTab(next);
            }}
            options={[
              {
                value: "hunt",
                label: "Tuzak Avı",
                icon: <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />,
                testId: "turklish-tab-hunt",
                tone: "primary",
              },
              {
                value: "scanner",
                label: "Cümle Tarayıcı",
                icon: <Radar className="h-3.5 w-3.5" aria-hidden="true" />,
                testId: "turklish-tab-scanner",
                tone: "teal",
              },
            ]}
          />
        }
      />

      {/* Kaydırılabilir İçerik */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-12">
        <div className="mx-auto w-full max-w-[960px] space-y-4">
          {tab === "hunt" ? (
            <>
              {/* Kategori Filtresi + İlerleme */}
              <div className="space-y-2">
                <div
                  role="group"
                  aria-label="Turklish kategorisi"
                  className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none]"
                >
                  <button
                    type="button"
                    data-testid="turklish-cat-ALL"
                    aria-pressed={category === "ALL"}
                    onClick={() => {
                      triggerHaptic("tap", settings.haptics);
                      setCategory("ALL");
                      setCaseIdx(0);
                      setSpottedCulprit(false);
                      setPickedFixIdx(null);
                      setWrongTokenAttempt(null);
                    }}
                    className={cn(
                      "min-h-[34px] shrink-0 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-colors",
                      category === "ALL"
                        ? "border-foreground bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Tümü ({TURKLISH_CASES.length})
                  </button>
                  {TURKLISH_CATEGORIES.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        data-testid={`turklish-cat-${cat.id}`}
                        aria-pressed={active}
                        onClick={() => {
                          triggerHaptic("tap", settings.haptics);
                          setCategory(cat.id);
                          setCaseIdx(0);
                          setSpottedCulprit(false);
                          setPickedFixIdx(null);
                          setWrongTokenAttempt(null);
                        }}
                        className={cn(
                          "min-h-[34px] shrink-0 rounded-xl border px-3 text-[12px] font-medium whitespace-nowrap transition-colors",
                          active
                            ? "border-teal-600/50 bg-teal-600/12 text-teal-900 dark:border-teal-400/45 dark:bg-teal-400/15 dark:text-teal-200"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {cat.labelTr}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                    Vaka {safeIdx + 1} / {cases.length} ·{" "}
                    <span className="text-teal-700 dark:text-teal-300">
                      {solvedCount} tuzak temizlendi
                    </span>
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_BUTTON}
                      data-testid="turklish-prev-btn"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        goToCase(safeIdx - 1, -1);
                      }}
                      aria-label="Önceki vaka"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-foreground/30"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </m.button>
                    <m.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_BUTTON}
                      data-testid="turklish-next-btn"
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        goToCase(safeIdx + 1, 1);
                      }}
                      aria-label="Sonraki vaka"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-foreground/30"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </m.button>
                  </div>
                </div>
              </div>

              {/* Ana Av Kartı */}
              {activeCase ? (
                <LabStageTransition stageKey={activeCase.id} direction={navDir}>
                <div
                  data-testid="turklish-case-card"
                  className="glass-card space-y-4 rounded-2xl p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {activeCase.level}
                      </span>
                      <span>·</span>
                      <span>
                        {
                          TURKLISH_CATEGORIES.find(
                            (c) => c.id === activeCase.category
                          )?.labelTr
                        }
                      </span>
                      {solvedIds[activeCase.id] ? (
                        <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-300">
                          · <Check className="h-3 w-3" aria-hidden="true" />
                          Temizlendi
                        </span>
                      ) : null}
                    </div>
                    <span
                      className={cn(
                        "font-mono text-[11.5px]",
                        fixSolved
                          ? "font-semibold text-teal-700 dark:text-teal-300"
                          : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {fixSolved
                        ? "Tuzak temizlendi · 2 / 2"
                        : spottedCulprit
                          ? "Adım 2 / 2 · Doğal İngilizceyi seç"
                          : "Adım 1 / 2 · Hatalı kelimeye tıkla"}
                    </span>
                  </div>

                  {/* Türkçe Niyet */}
                  <div className="text-[13.5px] text-muted-foreground">
                    Anlatılmak istenen:{" "}
                    <span className="font-medium text-foreground">
                      “{activeCase.meaningTr}”
                    </span>
                  </div>

                  {/* Tıklanabilir Bozuk Turklish Cümlesi */}
                  <div
                    data-testid="turklish-broken-sentence"
                    className="rounded-xl border border-border/75 bg-background/65 p-4 sm:p-5"
                  >
                    <p className="text-[20px] leading-[1.78] font-semibold tracking-[-0.015em] text-foreground sm:text-[22px]">
                      {activeCase.brokenTokens.map((tok, idx) => {
                        const isCulprit =
                          activeCase.culpritIndices.includes(idx);
                        const isWrongClick = wrongTokenAttempt === idx;
                        return (
                          <span key={`${idx}-${tok}`}>
                            {idx > 0 ? " " : null}
                            <m.button
                              key={
                                isWrongClick
                                  ? `${idx}-w-${wrongShakeTick}`
                                  : `${idx}`
                              }
                              type="button"
                              animate={
                                isWrongClick ? LAB_WRONG_SHAKE : undefined
                              }
                              whileTap={
                                spottedCulprit ? undefined : { scale: 0.95 }
                              }
                              data-testid={`turklish-token-${idx}`}
                              disabled={spottedCulprit}
                              onClick={() => handleTokenClick(idx)}
                              className={cn(
                                "inline-block rounded-lg border px-1.5 py-0.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                spottedCulprit && isCulprit
                                  ? "border-rose-500/60 bg-rose-500/16 text-rose-800 line-through decoration-rose-500/80 dark:border-rose-400/55 dark:text-rose-200"
                                  : isWrongClick
                                    ? "border-amber-500/50 bg-amber-500/14 text-amber-900 dark:text-amber-200"
                                    : spottedCulprit
                                      ? "border-transparent text-foreground/85"
                                      : "border-border/60 bg-card/75 hover:border-rose-500/50 hover:bg-rose-500/[0.06]"
                              )}
                            >
                              {tok}
                            </m.button>
                          </span>
                        );
                      })}
                    </p>

                    <AnimatePresence initial={false}>
                      {wrongTokenAttempt !== null && !spottedCulprit ? (
                        <m.p
                          key={`hint-${wrongTokenAttempt}-${wrongShakeTick}`}
                          initial={{ opacity: 0, y: -3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                          data-testid="turklish-wrong-token-hint"
                          className="mt-2.5 text-[12.5px] text-amber-800 dark:text-amber-300"
                        >
                          “{activeCase.brokenTokens[wrongTokenAttempt]}” temiz —
                          Türkçe düşünce kalıbının bozduğu başka bir kelimeye
                          odaklan.
                        </m.p>
                      ) : null}
                    </AnimatePresence>
                  </div>

                  {/* Adım 2: Doğru İngilizce Düzeltmeyi Seç */}
                  <AnimatePresence initial={false}>
                    {spottedCulprit ? (
                      <LabRevealBlock
                        key="fix-panel"
                        testId="turklish-fix-panel"
                        className="space-y-2.5"
                      >
                        <div className="text-[13px] font-semibold text-foreground">
                          Tuzağı yakaladın! Peki doğal İngilizcesi hangisi?
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {orderedFixes.choices.map((choice, idx) => {
                            const picked = pickedFixIdx === idx;
                            const isCorrect = idx === orderedFixes.correctIndex;
                            return (
                              <m.button
                                key={choice}
                                type="button"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.18,
                                  delay: idx * 0.04,
                                  ease: EASE_OUT_EXPO,
                                }}
                                whileTap={{ scale: 0.97 }}
                                data-testid={`turklish-fix-${idx}`}
                                data-correct={isCorrect ? "true" : "false"}
                                onClick={() => handlePickFix(idx)}
                                className={cn(
                                  "min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-[13.5px] font-medium transition-colors",
                                  picked && isCorrect
                                    ? "border-teal-600/60 bg-teal-600/14 text-teal-900 dark:border-teal-400/55 dark:text-teal-200"
                                    : picked && !isCorrect
                                      ? "border-rose-500/55 bg-rose-500/12 text-rose-900 dark:text-rose-200"
                                      : fixSolved && isCorrect
                                        ? "border-teal-600/50 bg-teal-600/10 text-teal-900 dark:text-teal-200"
                                        : "border-border bg-card text-foreground hover:border-foreground/35"
                                )}
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  {picked && isCorrect ? (
                                    <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  ) : picked && !isCorrect ? (
                                    <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  ) : null}
                                  <span>{choice}</span>
                                </span>
                              </m.button>
                            );
                          })}
                        </div>
                      </LabRevealBlock>
                    ) : null}
                  </AnimatePresence>

                  {/* Çözüm, Türkçe Beyin Anatomisi & Bonus Örnekler */}
                  <AnimatePresence initial={false}>
                    {fixSolved ? (
                      <LabRevealBlock
                        key="solved-panel"
                        testId="turklish-solved-panel"
                        className="space-y-3.5 border-t border-border/70 pt-4"
                      >
                        <div className="flex items-start justify-between gap-3 rounded-xl border border-teal-600/35 bg-teal-600/[0.07] p-4 dark:border-teal-400/30">
                          <div className="min-w-0 space-y-1">
                            <div className="font-mono text-[11.5px] font-semibold text-teal-700 dark:text-teal-300">
                              Doğal İngilizce karşılık
                            </div>
                            <p
                              data-testid="turklish-correct-en"
                              className="text-[18px] leading-snug font-semibold text-foreground"
                            >
                              <HighlightedText
                                sentence={activeCase.correctEn}
                                highlight={activeCase.highlightCorrect}
                              />
                            </p>
                            <p className="text-[13px] text-muted-foreground">
                              {activeCase.meaningTr}
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <SpeakButton
                              text={activeCase.correctEn}
                              accent={settings.accent}
                              rate={settings.rate}
                              size="md"
                              ariaLabel="Doğru cümleyi dinle"
                            />
                            <RepeatSentenceButton
                              text={activeCase.correctEn}
                              tr={activeCase.meaningTr}
                              highlight={activeCase.highlightCorrect}
                              contextLabel="Turklish Düzeltme"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <GrammarInsightCallout
                            variant="trap"
                            label="Türkçe Beyin Neden Bunu Yaptı?"
                            text={activeCase.turkishBrainTr}
                          />
                          <GrammarInsightCallout
                            variant="rule"
                            label="İngilizce Altın Kural"
                            text={activeCase.nativeRuleTr}
                          />
                        </div>

                        {/* Aynı Aileden 2 Bonus Örnek */}
                        <div className="space-y-2 rounded-xl bg-background/55 p-4 ring-1 ring-border/65">
                          <div className="font-mono text-[11.5px] font-medium text-muted-foreground">
                            Aynı aileden doğal örnekler
                          </div>
                          <div className="space-y-2">
                            {activeCase.bonusExamples.map((ex) => (
                              <div
                                key={ex.en}
                                className="flex items-start justify-between gap-2 border-t border-border/50 pt-2 first:border-t-0 first:pt-0"
                              >
                                <div className="min-w-0">
                                  <p className="text-[14px] font-medium text-foreground">
                                    {ex.en}
                                  </p>
                                  <p className="text-[12.5px] text-muted-foreground">
                                    {ex.tr}
                                  </p>
                                </div>
                                <SpeakButton
                                  text={ex.en}
                                  accent={settings.accent}
                                  rate={settings.rate}
                                  size="sm"
                                  ariaLabel="Örneği dinle"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <m.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            transition={SPRING_BUTTON}
                            data-testid="turklish-next-case-cta"
                            onClick={() => {
                              triggerHaptic("tap", settings.haptics);
                              goToCase(safeIdx + 1, 1);
                            }}
                            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground"
                          >
                            <span>Sıradaki Tuzak</span>
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </m.button>
                        </div>
                      </LabRevealBlock>
                    ) : null}
                  </AnimatePresence>
                </div>
                </LabStageTransition>
              ) : null}
            </>
          ) : (
            /* BÖLÜM 2: ÇEVRİMDIŞI CANLI SERBEST CÜMLE TARAYICI */
            <LabRevealBlock
              key="scanner-view"
              testId="turklish-scanner-view"
              className="space-y-4"
            >
              <div className="glass-card space-y-4 rounded-2xl p-5 sm:p-6">
                <div className="space-y-1">
                  <div className="font-mono text-[11.5px] font-medium text-teal-700 dark:text-teal-300">
                    %100 çevrimdışı · {TURKLISH_SCANNER_RULE_COUNT} Türkçe aktarım kuralı
                  </div>
                  <h2 className="text-[17px] font-semibold text-foreground">
                    Kendi İngilizce Cümleni Tara
                  </h2>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    İngilizce bir cümle yaz ya da aşağıdaki gerçekçi örneklerden
                    birini dene — Türkçe beyinden sızan kalıplar anında
                    işaretlenir.
                  </p>
                </div>

                {/* Hızlı Test Örnekleri */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {TURKLISH_SCANNER_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`scanner-preset-${preset.id}`}
                      onClick={() => {
                        triggerHaptic("tap", settings.haptics);
                        setScannerInput(preset.text);
                      }}
                      className="min-h-[34px] rounded-xl border border-border bg-background/70 px-3 text-[12px] font-medium text-foreground transition-colors hover:border-teal-600/45"
                    >
                      {preset.labelTr}
                    </button>
                  ))}
                </div>

                {/* Metin Kutusu */}
                <div className="space-y-2">
                  <label htmlFor="turklish-scanner-textarea" className="sr-only">
                    Taranacak İngilizce cümle
                  </label>
                  <textarea
                    id="turklish-scanner-textarea"
                    data-testid="turklish-scanner-input"
                    rows={3}
                    value={scannerInput}
                    onChange={(e) => setScannerInput(e.target.value)}
                    placeholder="Örn: I am agree that we must to discuss about this informations..."
                    className="w-full resize-none rounded-xl border border-border bg-background/80 px-4 py-3 text-[15px] leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:border-teal-600 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span
                      data-testid="turklish-scan-count"
                      className={cn(
                        "inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold tabular-nums",
                        scanReport.clean
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {scanReport.clean ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {scanReport.originalText
                              ? "Bilinen Turklish tuzağı bulunmadı"
                              : "Taramak için bir cümle yaz"}
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {scanReport.hits.length} Turklish tuzağı yakalandı
                          </span>
                        </>
                      )}
                    </span>

                    {scannerInput ? (
                      <button
                        type="button"
                        onClick={() => setScannerInput("")}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Temizle</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Canlı İşaretli Cümle Önizlemesi + Doğal Düzeltme Önerisi */}
                <AnimatePresence initial={false} mode="wait">
                  {!scanReport.clean ? (
                    <m.div
                      key="scan-report-panel"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                      className="space-y-3"
                    >
                      {highlightedScanParts.length > 0 ? (
                        <div
                          data-testid="turklish-scanner-annotated"
                          className="rounded-xl bg-background/65 px-4 py-3 ring-1 ring-border/65"
                        >
                          <div className="font-mono text-[11px] font-medium text-muted-foreground">
                            İşaretlenen kalıplar
                          </div>
                          <p className="mt-1 text-[15px] leading-[1.7] text-foreground/90">
                            {highlightedScanParts.map((part, pIdx) =>
                              part.isTrap ? (
                                <mark
                                  key={`trap-${pIdx}`}
                                  className={cn(
                                    "rounded-md bg-rose-500/14 px-1.5 py-0.5 font-semibold text-rose-800 line-through decoration-rose-500/75 dark:bg-rose-400/18 dark:text-rose-200",
                                    part.text.length <= 28
                                      ? "inline-block whitespace-nowrap leading-[1.35]"
                                      : ""
                                  )}
                                >
                                  {part.text}
                                </mark>
                              ) : (
                                <span key={`plain-${pIdx}`}>{part.text}</span>
                              )
                            )}
                          </p>
                        </div>
                      ) : null}

                      <div
                        data-testid="turklish-scanner-rewrite"
                        className="flex items-start justify-between gap-3 rounded-xl border border-teal-600/35 bg-teal-600/[0.07] p-4 dark:border-teal-400/30"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="font-mono text-[11.5px] font-semibold text-teal-700 dark:text-teal-300">
                            Doğal İngilizce önerisi
                          </div>
                          <p className="text-[16.5px] leading-snug font-semibold text-foreground">
                            {scanReport.suggestedRewriteEn}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5">
                          <SpeakButton
                            text={scanReport.suggestedRewriteEn}
                            accent={settings.accent}
                            rate={settings.rate}
                            size="md"
                            ariaLabel="Düzeltilmiş cümleyi dinle"
                          />
                          <RepeatSentenceButton
                            text={scanReport.suggestedRewriteEn}
                            contextLabel="Turklish Tarayıcı"
                          />
                        </div>
                      </div>
                    </m.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Yakalanan Her Tuzağın Ayrıntılı Kartı */}
              {scanReport.hits.length > 0 ? (
                <div
                  data-testid="turklish-scanner-hits"
                  className="grid grid-cols-1 gap-3 md:grid-cols-2"
                >
                  {scanReport.hits.map((hit, i) => (
                    <m.div
                      key={`${hit.ruleId}-${hit.start}-${i}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.2,
                        delay: Math.min(0.24, i * 0.045),
                        ease: EASE_OUT_EXPO,
                      }}
                      data-testid={`scanner-hit-${i}`}
                      className="glass-card space-y-2.5 rounded-2xl p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11.5px] font-semibold text-rose-700 tabular-nums dark:text-rose-300">
                          Tuzak {i + 1} · {hit.labelTr}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">
                        <span className="rounded-md bg-rose-500/14 px-2 py-0.5 text-rose-800 line-through dark:text-rose-200">
                          {hit.matchedText}
                        </span>
                        <span className="text-muted-foreground">→</span>
                        <span className="rounded-md bg-teal-600/14 px-2 py-0.5 text-teal-800 dark:text-teal-200">
                          {hit.replacementEn}
                        </span>
                      </div>
                      <p className="text-[12.5px] leading-relaxed text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          Türkçe beyin:{" "}
                        </span>
                        {hit.turkishBrainTr}
                      </p>
                      <p className="text-[12.5px] leading-relaxed text-foreground/90">
                        <span className="font-semibold text-teal-800 dark:text-teal-300">
                          Doğrusu:{" "}
                        </span>
                        {hit.ruleTr}
                      </p>
                    </m.div>
                  ))}
                </div>
              ) : null}
            </LabRevealBlock>
          )}
        </div>
      </div>
    </div>
  );
});
