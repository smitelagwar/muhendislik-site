"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Layers,
  ScanSearch,
  X,
} from "lucide-react";
import {
  loadInteractiveLabsProgress,
  markInteractiveLabItemSolved,
  subscribeInteractiveLabsProgress,
} from "@/lib/ingilizce/grammar-interactive-storage";
import {
  evaluateXraySelection,
  filterXraySentences,
  reconstructXraySentence,
  XRAY_ROLE_META,
  type XrayLevel,
  type XrayQuizEvaluation,
} from "@/lib/ingilizce/grammar-sentence-xray";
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
  LAB_WRONG_SHAKE,
  LabHeader,
  LabRevealBlock,
  LabSegmentedControl,
  LabStageTransition,
} from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";

export interface LabSentenceXrayProps {
  settings: EnglishSettings;
  onBack: () => void;
}

type XrayMode = "inspect" | "quiz";

const LEVEL_FILTERS: readonly (XrayLevel | "ALL")[] = ["ALL", "B2", "C1", "C2"];

const LAYER_OPTIONS: readonly {
  level: 1 | 2 | 3;
  labelTr: string;
  shortTr: string;
  descTr: string;
}[] = [
  {
    level: 1,
    labelTr: "1. Saf Çekirdek",
    shortTr: "Çekirdek",
    descTr: "Yalnızca özne + ana yüklem iskeleti",
  },
  {
    level: 2,
    labelTr: "2. Temel Bağlam",
    shortTr: "Temel",
    descTr: "Zaman, amaç ve tamamlayıcı ekler",
  },
  {
    level: 3,
    labelTr: "3. Tam B2–C2",
    shortTr: "Tam Cümle",
    descTr: "Tüm yan cümlecikler ve ileri katmanlar",
  },
];

export const LabSentenceXray = memo(function LabSentenceXray({
  settings,
  onBack,
}: LabSentenceXrayProps) {
  const [selectedLevel, setSelectedLevel] = useState<XrayLevel | "ALL">("ALL");
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [navDir, setNavDir] = useState<1 | -1 | 0>(0);
  const [mode, setMode] = useState<XrayMode>("inspect");
  const [layer, setLayer] = useState<1 | 2 | 3>(3);
  const [activeSegmentId, setActiveSegmentId] = useState<string>("s1");
  const [quizResult, setQuizResult] = useState<XrayQuizEvaluation | null>(null);
  const [wrongShakeTick, setWrongShakeTick] = useState(0);
  const [solvedQuizIds, setSolvedQuizIds] = useState<Record<string, boolean>>(
    () => loadInteractiveLabsProgress().xray
  );

  useEffect(() => {
    setSolvedQuizIds(loadInteractiveLabsProgress().xray);
    return subscribeInteractiveLabsProgress(() => {
      setSolvedQuizIds(loadInteractiveLabsProgress().xray);
    });
  }, []);

  const items = useMemo(
    () => filterXraySentences(selectedLevel),
    [selectedLevel]
  );
  const safeIdx = items.length > 0 ? Math.min(sentenceIdx, items.length - 1) : 0;
  const activeItem = items[safeIdx] ?? items[0];

  const selectedSegment = useMemo(() => {
    if (!activeItem) return null;
    return (
      activeItem.segments.find((s) => s.id === activeSegmentId) ??
      activeItem.segments[0]
    );
  }, [activeItem, activeSegmentId]);

  const reconstructedEn = useMemo(
    () => (activeItem ? reconstructXraySentence(activeItem, layer) : ""),
    [activeItem, layer]
  );

  const uniqueRoles = useMemo(() => {
    if (!activeItem) return [];
    const seen = new Set<string>();
    return activeItem.segments
      .map((s) => s.role)
      .filter((r) => {
        if (seen.has(r)) return false;
        seen.add(r);
        return true;
      });
  }, [activeItem]);

  const solvedCount = useMemo(
    () => Object.values(solvedQuizIds).filter(Boolean).length,
    [solvedQuizIds]
  );

  function goToIndex(nextIdx: number, dir: 1 | -1 | 0 = 0) {
    if (items.length === 0) return;
    const bounded = (nextIdx + items.length) % items.length;
    const nextItem = items[bounded];
    setNavDir(dir);
    setSentenceIdx(bounded);
    setActiveSegmentId(nextItem?.segments[0]?.id ?? "s1");
    setQuizResult(null);
    setLayer(3);
  }

  function handleSelectSegment(segmentId: string) {
    if (!activeItem) return;
    triggerHaptic("tap", settings.haptics);
    if (mode === "quiz") {
      const res = evaluateXraySelection(activeItem, segmentId);
      setQuizResult(res);
      setActiveSegmentId(segmentId);
      if (res.correct) {
        triggerHaptic("success", settings.haptics);
        const nextSnap = markInteractiveLabItemSolved("xray", activeItem.id);
        setSolvedQuizIds(nextSnap.xray);
      } else {
        triggerHaptic("error", settings.haptics);
        setWrongShakeTick((t) => t + 1);
      }
      return;
    }
    setActiveSegmentId(segmentId);
  }

  return (
    <div
      data-testid="lab-sentence-xray"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="04"
        compactKicker="B2–C2 Parçalayıcı"
        fullKicker="Karmaşık B2–C2 Cümle Parçalayıcı"
        title="Cümle Röntgeni"
        stackActionOnMobile
        onBack={onBack}
        rightSlot={
          <LabSegmentedControl<XrayMode>
            value={mode}
            layoutId="xray-mode-tab"
            ariaLabel="Röntgen çalışma modu"
            fullWidthOnMobile
            size="sm"
            onChange={(next) => {
              triggerHaptic("tap", settings.haptics);
              setMode(next);
              if (next === "quiz") setLayer(3);
              setQuizResult(null);
            }}
            options={[
              {
                value: "inspect",
                label: "İncele",
                icon: <ScanSearch className="h-3.5 w-3.5" aria-hidden="true" />,
                testId: "xray-mode-inspect",
                tone: "primary",
              },
              {
                value: "quiz",
                label: "Çekirdek Avı",
                icon: <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />,
                testId: "xray-mode-quiz",
                tone: "teal",
              },
            ]}
          />
        }
      />

      {/* Kaydırılabilir Ana İçerik */}
      <div className="app-scroll min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-8 lg:pb-12">
        <div className="mx-auto w-full max-w-[1040px] space-y-4">
          {/* Seviye Filtresi + Cümle Sayacı */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Seviye filtresi"
              className="flex items-center gap-1.5"
            >
              {LEVEL_FILTERS.map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    data-testid={`xray-level-${lvl}`}
                    aria-pressed={active}
                    onClick={() => {
                      triggerHaptic("tap", settings.haptics);
                      setSelectedLevel(lvl);
                      setSentenceIdx(0);
                      setLayer(3);
                      setQuizResult(null);
                      const nextList = filterXraySentences(lvl);
                      setActiveSegmentId(nextList[0]?.segments[0]?.id ?? "s1");
                    }}
                    className={cn(
                      "min-h-[36px] rounded-xl border px-3 font-mono text-xs font-medium whitespace-nowrap transition-colors",
                      active
                        ? "border-foreground bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {lvl === "ALL" ? "Tümü (18)" : lvl}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[12px] text-muted-foreground tabular-nums">
                {safeIdx + 1} / {items.length} ·{" "}
                <span className="text-teal-700 dark:text-teal-300">
                  {solvedCount} avlandı
                </span>
              </span>
              <div className="inline-flex items-center gap-1">
                <m.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_BUTTON}
                  data-testid="xray-prev-btn"
                  onClick={() => {
                    triggerHaptic("tap", settings.haptics);
                    goToIndex(safeIdx - 1, -1);
                  }}
                  aria-label="Önceki cümle"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-foreground/30"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </m.button>
                <m.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  transition={SPRING_BUTTON}
                  data-testid="xray-next-btn"
                  onClick={() => {
                    triggerHaptic("tap", settings.haptics);
                    goToIndex(safeIdx + 1, 1);
                  }}
                  aria-label="Sonraki cümle"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-foreground/30"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </m.button>
              </div>
            </div>
          </div>

          {activeItem ? (
            <LabStageTransition stageKey={activeItem.id} direction={navDir}>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr] lg:items-start">
              {/* Sol Sütun: İnteraktif Röntgen Sahnesi + Katman Sürgüsü */}
              <div className="space-y-4">
                <div className="glass-card rounded-2xl p-5 sm:p-6">
                  {/* Üst Bilgi + Ses Kontrolleri */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11.5px] text-teal-700 dark:text-teal-300">
                        <span>
                          {activeItem.level} · {activeItem.domainTr}
                        </span>
                        {solvedQuizIds[activeItem.id] ? (
                          <span className="inline-flex items-center gap-1">
                            · <Check className="h-3 w-3" aria-hidden="true" />
                            Avlandı
                          </span>
                        ) : null}
                      </div>
                      <h2 className="text-[15.5px] font-semibold text-foreground">
                        {activeItem.structureLabelTr}
                      </h2>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <SpeakButton
                        text={reconstructedEn}
                        accent={settings.accent}
                        rate={settings.rate}
                        size="md"
                        testId="xray-speak-btn"
                        ariaLabel="Cümleyi dinle"
                      />
                      <RepeatSentenceButton
                        text={activeItem.fullEn}
                        tr={activeItem.fullTr}
                        contextLabel={`Röntgen · ${activeItem.level}`}
                        testId="xray-repeat-btn"
                      />
                    </div>
                  </div>

                  {/* Çekirdek Avı Görev Bandı */}
                  <AnimatePresence initial={false}>
                    {mode === "quiz" ? (
                      <LabRevealBlock
                        key="quiz-prompt"
                        testId="xray-quiz-prompt"
                        className="mt-3.5 rounded-xl border border-teal-600/35 bg-teal-600/[0.07] px-3.5 py-2.5 text-[13.5px] font-medium text-foreground dark:border-teal-400/35 dark:bg-teal-400/[0.08]"
                      >
                        <span className="mr-1.5 font-mono text-[11.5px] font-semibold text-teal-700 dark:text-teal-300">
                          Görev ·
                        </span>
                        {activeItem.quizPromptTr}
                      </LabRevealBlock>
                    ) : null}
                  </AnimatePresence>

                  {/* Etkileşimli Röntgen Cümlesi (gerçek boşluklu inline akış!) */}
                  <div
                    data-testid="xray-sentence-stage"
                    className="mt-4 rounded-xl border border-border/75 bg-background/60 p-4 sm:p-5"
                  >
                    <p
                      data-testid="xray-sentence-text"
                      className="text-[19px] leading-[1.78] font-medium tracking-[-0.015em] text-foreground sm:text-[21px]"
                    >
                      {activeItem.segments.map((seg, idx) => {
                        const meta = XRAY_ROLE_META[seg.role];
                        const visibleInLayer = mode === "quiz" || seg.layer <= layer;
                        const isSelected = activeSegmentId === seg.id;
                        const isQuizTarget =
                          mode === "quiz" &&
                          quizResult !== null &&
                          seg.id === activeItem.quizTargetSegmentId;
                        const isQuizWrongClick =
                          mode === "quiz" &&
                          quizResult !== null &&
                          !quizResult.correct &&
                          seg.id === quizResult.clickedSegment.id;

                        return (
                          <span key={seg.id}>
                            {idx > 0 ? " " : null}
                            <m.button
                              key={
                                isQuizWrongClick
                                  ? `${seg.id}-w-${wrongShakeTick}`
                                  : seg.id
                              }
                              type="button"
                              animate={
                                isQuizWrongClick ? LAB_WRONG_SHAKE : undefined
                              }
                              data-testid={`xray-seg-${seg.id}`}
                              data-xray-role={seg.role}
                              data-xray-visible={visibleInLayer ? "true" : "false"}
                              aria-pressed={isSelected}
                              onClick={() => handleSelectSegment(seg.id)}
                              className={cn(
                                "inline rounded-lg border px-1.5 py-0.5 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                                !visibleInLayer
                                  ? "border-transparent bg-transparent text-muted-foreground/42 line-through decoration-muted-foreground/40"
                                  : mode === "quiz"
                                    ? isQuizTarget
                                      ? "border-teal-600/60 bg-teal-600/18 font-semibold text-teal-900 dark:border-teal-400/60 dark:bg-teal-400/20 dark:text-teal-100"
                                      : isQuizWrongClick
                                        ? "border-rose-500/60 bg-rose-500/16 text-rose-900 dark:border-rose-400/60 dark:text-rose-200"
                                        : "border-border/70 bg-card/75 hover:border-teal-600/45 hover:bg-teal-600/[0.06]"
                                    : isSelected
                                      ? cn(meta.chipClass, "font-semibold shadow-xs")
                                      : "border-transparent bg-transparent underline decoration-2 underline-offset-[5px] hover:bg-foreground/[0.04]",
                                visibleInLayer &&
                                  mode === "inspect" &&
                                  !isSelected &&
                                  meta.underlineClass
                              )}
                            >
                              {seg.text}
                            </m.button>
                          </span>
                        );
                      })}
                    </p>

                    {/* Çeviri */}
                    <p className="mt-3.5 border-t border-border/60 pt-3 text-[13.5px] leading-relaxed text-muted-foreground">
                      {layer === 1 && mode === "inspect"
                        ? `${activeItem.simpleB1Tr} (Saf çekirdek görünümü)`
                        : activeItem.fullTr}
                    </p>
                  </div>

                  {/* 3 Katmanlı Basitleştirme Sürgüsü (İncele Modunda) */}
                  {mode === "inspect" ? (
                    <div className="mt-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
                          <Layers className="h-3.5 w-3.5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                          <span>Katman Soyucu (Karmaşıktan Çekirdeğe)</span>
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {LAYER_OPTIONS.find((l) => l.level === layer)?.descTr}
                        </span>
                      </div>

                      <div
                        role="group"
                        aria-label="Cümle basitleştirme katmanı"
                        className="grid grid-cols-3 gap-1.5"
                      >
                        {LAYER_OPTIONS.map((opt) => {
                          const active = layer === opt.level;
                          return (
                            <button
                              key={opt.level}
                              type="button"
                              data-testid={`xray-layer-${opt.level}`}
                              aria-pressed={active}
                              onClick={() => {
                                triggerHaptic("tap", settings.haptics);
                                setLayer(opt.level);
                                if (
                                  selectedSegment &&
                                  selectedSegment.layer > opt.level
                                ) {
                                  const firstVisible = activeItem.segments.find(
                                    (s) => s.layer <= opt.level
                                  );
                                  if (firstVisible) {
                                    setActiveSegmentId(firstVisible.id);
                                  }
                                }
                              }}
                              className={cn(
                                "relative min-h-[40px] rounded-xl border px-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors",
                                active
                                  ? "border-transparent font-semibold text-teal-900 dark:text-teal-200"
                                  : "border-border/80 bg-background/60 text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <m.span
                                  layoutId="xray-layer-active"
                                  transition={SPRING_TAB}
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-xl border border-teal-600/50 bg-teal-600/12 dark:border-teal-400/45 dark:bg-teal-400/15"
                                />
                              ) : null}
                              <span className="relative z-10 sm:hidden">
                                {opt.shortTr}
                              </span>
                              <span className="relative z-10 hidden sm:inline">
                                {opt.labelTr}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <AnimatePresence initial={false}>
                        {layer < 3 ? (
                          <m.div
                            key={`simplified-${layer}`}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                            data-testid="xray-simplified-preview"
                            className="rounded-xl border border-teal-600/25 bg-teal-600/[0.05] px-3.5 py-2.5 dark:border-teal-400/25"
                          >
                            <div className="font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                              {layer === 1
                                ? "Soyulmuş saf iskelet"
                                : "Temel bağlamlı iskelet"}
                            </div>
                            <p className="mt-0.5 text-[14px] font-semibold text-foreground">
                              {reconstructedEn}
                            </p>
                          </m.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  ) : null}

                  {/* Quiz Sonuç Geri Bildirimi */}
                  <AnimatePresence mode="wait">
                    {mode === "quiz" && quizResult ? (
                      <LabRevealBlock
                        key={`${activeItem.id}-${quizResult.clickedSegment.id}-${wrongShakeTick}`}
                        testId="xray-quiz-feedback"
                        className={cn(
                          "mt-4 rounded-xl border p-3.5",
                          quizResult.correct
                            ? "border-teal-600/35 bg-teal-600/[0.08] dark:border-teal-400/35"
                            : "border-rose-500/35 bg-rose-500/[0.07] dark:border-rose-400/35"
                        )}
                      >
                        <div
                          className={cn(
                            "inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold",
                            quizResult.correct
                              ? "text-teal-800 dark:text-teal-300"
                              : "text-rose-800 dark:text-rose-300"
                          )}
                        >
                          {quizResult.correct ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {quizResult.correct
                              ? "Doğru yapıyı yakaladın!"
                              : "Bu parça yan yapı — tekrar dene"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-foreground/90">
                          {quizResult.feedbackTr}
                        </p>
                      </LabRevealBlock>
                    ) : null}
                  </AnimatePresence>

                  {/* Renk Anahtarı (Yalnızca bu cümlede geçen roller) */}
                  {mode === "inspect" ? (
                    <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-border/70 pt-3">
                      {uniqueRoles.map((roleId) => {
                        const meta = XRAY_ROLE_META[roleId];
                        return (
                          <span
                            key={roleId}
                            className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground"
                          >
                            <span
                              className={cn(
                                "inline-block h-2 w-2 rounded-full border",
                                meta.chipClass
                              )}
                              aria-hidden="true"
                            />
                            <span>{meta.shortTr}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                {/* B1 Sadeleştirilmiş Eşdeğer + Okuma Stratejisi */}
                <GrammarInsightCallout
                  variant="rule"
                  label="Hızlı Okuma Stratejisi"
                  text={activeItem.readingStrategyTr}
                />
              </div>

              {/* Sağ Sütun: Seçili Parça Mikroskobu + B1 Karşılaştırması */}
              <div className="space-y-4">
                {selectedSegment ? (
                  <div
                    data-testid="xray-segment-inspector"
                    className="glass-card rounded-2xl p-5"
                  >
                    <LabStageTransition
                      stageKey={selectedSegment.id}
                      className="space-y-3.5"
                    >
                      <div className="space-y-1.5">
                        <div className="font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums">
                          Seçili parça analizi · Katman {selectedSegment.layer}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex rounded-lg border px-2 py-0.5 font-mono text-[11.5px] font-semibold",
                              XRAY_ROLE_META[selectedSegment.role].chipClass
                            )}
                          >
                            {selectedSegment.roleTitleTr}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl bg-background/65 px-3.5 py-2.5 text-[16px] font-semibold text-foreground ring-1 ring-border/60">
                        “{selectedSegment.text}”
                      </div>

                      <div className="space-y-2.5 text-[13.5px] leading-relaxed">
                        <div>
                          <div className="text-[12px] font-semibold text-foreground">
                            Görevi ve neden burada?
                          </div>
                          <p className="mt-1 text-foreground/90">
                            {selectedSegment.explanationTr}
                          </p>
                        </div>

                        <div className="border-t border-border/70 pt-2.5">
                          <div className="text-[12px] font-semibold text-muted-foreground">
                            Cümleden çıkarırsan ne olur?
                          </div>
                          <p className="mt-1 text-muted-foreground">
                            {selectedSegment.ifRemovedTr}
                          </p>
                        </div>
                      </div>
                    </LabStageTransition>
                  </div>
                ) : null}

                {/* B1 Sade Eşdeğer Kartı */}
                <div className="glass-card space-y-2 rounded-2xl p-5">
                  <div className="font-mono text-[11.5px] font-medium text-muted-foreground">
                    Aynı fikrin B1 sade hali
                  </div>
                  <p className="text-[15px] leading-snug font-semibold text-foreground">
                    {activeItem.simpleB1En}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {activeItem.simpleB1Tr}
                  </p>
                </div>
              </div>
            </div>
            </LabStageTransition>
          ) : null}
        </div>
      </div>
    </div>
  );
});
