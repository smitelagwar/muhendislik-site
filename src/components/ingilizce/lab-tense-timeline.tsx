"use client";

import { memo, useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { GitCompareArrows, X } from "lucide-react";
import {
  coordinateToTimeZone,
  makeTenseId,
  TENSE_ASPECTS,
  TENSE_COMPARE_PRESETS,
  TENSE_DEFINITIONS,
  TENSE_SCENARIOS,
  TIME_ZONES,
  timeZoneToCoordinate,
  type TenseAspect,
  type TenseDefinition,
  type TenseId,
  type TenseTimeZone,
} from "@/lib/ingilizce/grammar-tense-timeline";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_SNAPPY,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import {
  GrammarInsightCallout,
  HighlightedText,
} from "./grammar-insight-callout";
import { RepeatSentenceButton } from "./grammar-speak-context";
import {
  LabHeader,
  LabRevealBlock,
  LabSegmentedControl,
  LabStageTransition,
} from "./lab-ui-primitives";
import { SpeakButton } from "./speak-button";

export interface LabTenseTimelineProps {
  settings: EnglishSettings;
  onBack: () => void;
}

type FormulaTab = "positive" | "negative" | "question";

function TimelineTrackSvg({
  tense,
  y,
  accentClass,
  strokeHex,
  fillHex,
}: {
  tense: TenseDefinition;
  y: number;
  accentClass: string;
  strokeHex: string;
  fillHex: string;
}) {
  const g = tense.geometry;
  // Convert 0..100 coordinates into SVG 40..560 usable range (NOW = 300)
  const mapX = (x: number) => 40 + (x / 100) * 520;
  const sx = mapX(g.startX);
  const ex = mapX(g.endX);
  const ax = g.anchorX !== undefined ? mapX(g.anchorX) : null;

  return (
    <m.g
      key={tense.id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
      className={accentClass}
    >
      {/* Track baseline */}
      <line
        x1={40}
        y1={y}
        x2={560}
        y2={y}
        stroke="currentColor"
        strokeOpacity={0.15}
        strokeWidth={2}
        strokeLinecap="round"
      />

      {g.kind === "point" ? (
        <>
          <m.circle
            cx={sx}
            cy={y}
            r={13}
            fill={fillHex}
            fillOpacity={0.16}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          <m.circle
            cx={sx}
            cy={y}
            r={6}
            fill={strokeHex}
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
        </>
      ) : null}

      {g.kind === "habit" && g.habitPoints ? (
        <>
          <line
            x1={mapX(g.startX)}
            y1={y}
            x2={mapX(g.endX)}
            y2={y}
            stroke={strokeHex}
            strokeWidth={2}
            strokeDasharray="4 4"
            strokeOpacity={0.55}
          />
          {g.habitPoints.map((pt, idx) => {
            const px = mapX(pt);
            return (
              <m.circle
                key={idx}
                cx={px}
                cy={y}
                r={4.5}
                fill={strokeHex}
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  duration: 0.2,
                  delay: idx * 0.03,
                  ease: EASE_OUT_EXPO,
                }}
                style={{ transformOrigin: `${px}px ${y}px` }}
              />
            );
          })}
        </>
      ) : null}

      {g.kind === "span" ? (
        <>
          <m.rect
            x={sx}
            y={y - 7}
            width={Math.max(24, ex - sx)}
            height={14}
            rx={7}
            fill={fillHex}
            fillOpacity={0.22}
            stroke={strokeHex}
            strokeWidth={2}
            initial={{ scaleX: 0.65, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          {ax !== null ? (
            <>
              <line
                x1={ax}
                y1={y - 16}
                x2={ax}
                y2={y + 16}
                stroke={strokeHex}
                strokeWidth={2}
                strokeDasharray="3 2"
              />
              <m.circle
                cx={ax}
                cy={y}
                r={4.5}
                fill={strokeHex}
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={SPRING_SNAPPY}
                style={{ transformOrigin: `${ax}px ${y}px` }}
              />
            </>
          ) : null}
        </>
      ) : null}

      {g.kind === "bridge-to-now" ? (
        <>
          <m.path
            d={`M ${sx} ${y} Q ${(sx + ex) / 2} ${y - 26} ${ex} ${y}`}
            fill="none"
            stroke={strokeHex}
            strokeWidth={2.5}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
          />
          <circle cx={sx} cy={y} r={5} fill={strokeHex} />
          <m.circle
            cx={ex}
            cy={y}
            r={12}
            fill={fillHex}
            fillOpacity={0.18}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.26, delay: 0.14, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: `${ex}px ${y}px` }}
          />
          <circle cx={ex} cy={y} r={6} fill={strokeHex} />
        </>
      ) : null}

      {g.kind === "before-anchor" ? (
        <>
          <m.line
            x1={sx}
            y1={y}
            x2={ex}
            y2={y}
            stroke={strokeHex}
            strokeWidth={2.5}
            strokeDasharray="5 3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          />
          <m.circle
            cx={sx}
            cy={y}
            r={6}
            fill={strokeHex}
            initial={{ scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          {ax !== null ? (
            <>
              <line
                x1={ax}
                y1={y - 15}
                x2={ax}
                y2={y + 15}
                stroke="currentColor"
                strokeOpacity={0.65}
                strokeWidth={2}
              />
              <circle
                cx={ax}
                cy={y}
                r={4.5}
                fill="currentColor"
                fillOpacity={0.75}
              />
            </>
          ) : null}
        </>
      ) : null}

      {g.kind === "span-before-anchor" ? (
        <>
          <m.rect
            x={sx}
            y={y - 6}
            width={Math.max(24, ex - sx)}
            height={12}
            rx={6}
            fill={fillHex}
            fillOpacity={0.22}
            stroke={strokeHex}
            strokeWidth={2}
            initial={{ scaleX: 0.65, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          {ax !== null ? (
            <>
              <line
                x1={ax}
                y1={y - 16}
                x2={ax}
                y2={y + 16}
                stroke="currentColor"
                strokeOpacity={0.7}
                strokeWidth={2}
              />
              <circle cx={ax} cy={y} r={5} fill={strokeHex} />
            </>
          ) : null}
        </>
      ) : null}

      {/* Track Label */}
      <text
        x={40}
        y={y - 20}
        fill="currentColor"
        fontSize={12.5}
        fontWeight={600}
        opacity={0.88}
      >
        {tense.nameEn} — {g.eventLabelTr}
      </text>
      {ax !== null && g.anchorLabelTr ? (
        <text
          x={Math.min(545, Math.max(80, ax))}
          y={y + 29}
          textAnchor="middle"
          fill="currentColor"
          fontSize={11}
          opacity={0.7}
        >
          {g.anchorLabelTr}
        </text>
      ) : null}
    </m.g>
  );
}

export const LabTenseTimeline = memo(function LabTenseTimeline({
  settings,
  onBack,
}: LabTenseTimelineProps) {
  const [timeZone, setTimeZone] = useState<TenseTimeZone>("present");
  const [aspect, setAspect] = useState<TenseAspect>("perfect");
  const [sliderX, setSliderX] = useState<number>(() =>
    timeZoneToCoordinate("present")
  );
  const [scenarioId, setScenarioId] = useState<string>(TENSE_SCENARIOS[0].id);
  const [formulaTab, setFormulaTab] = useState<FormulaTab>("positive");
  const [comparePresetId, setComparePresetId] = useState<string | null>(null);

  const activeTenseId: TenseId = makeTenseId(timeZone, aspect);
  const activeTense = TENSE_DEFINITIONS[activeTenseId];

  const activeScenario = useMemo(
    () =>
      TENSE_SCENARIOS.find((s) => s.id === scenarioId) ?? TENSE_SCENARIOS[0],
    [scenarioId]
  );

  const activeExample = activeScenario.examples[activeTenseId];

  const activeCompare = useMemo(
    () =>
      comparePresetId
        ? (TENSE_COMPARE_PRESETS.find((c) => c.id === comparePresetId) ?? null)
        : null,
    [comparePresetId]
  );

  const selectTense = (tz: TenseTimeZone, asp: TenseAspect) => {
    triggerHaptic("tap", settings.haptics);
    setComparePresetId(null);
    setTimeZone(tz);
    setAspect(asp);
    setSliderX(timeZoneToCoordinate(tz));
  };

  const handleScrub = (rawX: number) => {
    setComparePresetId(null);
    setSliderX(rawX);
    const nextTz = coordinateToTimeZone(rawX);
    if (nextTz !== timeZone) {
      triggerHaptic("tap", settings.haptics);
      setTimeZone(nextTz);
    }
  };

  const compareTenseA = activeCompare
    ? TENSE_DEFINITIONS[activeCompare.tenseA]
    : null;
  const compareTenseB = activeCompare
    ? TENSE_DEFINITIONS[activeCompare.tenseB]
    : null;

  return (
    <div
      data-testid="lab-tense-timeline"
      className="flex h-full w-full flex-col overflow-hidden"
    >
      <LabHeader
        indexLabel="02"
        compactKicker="12 Zaman × 6 Senaryo"
        fullKicker="12 Zaman × 6 Senaryo · 72 Örnek"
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
        <div className="mx-auto w-full max-w-[1040px] space-y-5">
          {/* Senaryo Seçici */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Günlük senaryo seç"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:pr-0 sm:[mask-image:none]"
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

            <span className="hidden font-mono text-[11.5px] text-muted-foreground sm:inline">
              Tema: {activeScenario.verbThemeEn}
            </span>
          </div>

          {/* 1. İNTERAKTİF SVG ZAMAN ÇİZELGESİ SAHNESİ */}
          <div className="glass-card rounded-2xl p-4 sm:p-5">
            {activeCompare ? (
              <div className="mb-3 space-y-2">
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

            <div className="w-full overflow-hidden rounded-xl border border-border/70 bg-background/65 px-2 py-2 sm:px-4">
              <svg
                viewBox={activeCompare ? "0 0 600 188" : "0 0 600 120"}
                className="h-auto w-full text-foreground"
                role="img"
                aria-label={
                  activeCompare
                    ? `${compareTenseA?.nameEn} ve ${compareTenseB?.nameEn} zaman çizelgesi karşılaştırması`
                    : `${activeTense.nameEn} zaman çizelgesi diyagramı`
                }
              >
                {/* Zone dividers */}
                <line
                  x1={222}
                  y1={16}
                  x2={222}
                  y2={activeCompare ? 174 : 106}
                  stroke="currentColor"
                  strokeOpacity={0.08}
                  strokeDasharray="3 4"
                />
                <line
                  x1={378}
                  y1={16}
                  x2={378}
                  y2={activeCompare ? 174 : 106}
                  stroke="currentColor"
                  strokeOpacity={0.08}
                  strokeDasharray="3 4"
                />

                {/* NOW vertical axis (x = 300) */}
                <line
                  x1={300}
                  y1={22}
                  x2={300}
                  y2={activeCompare ? 172 : 104}
                  stroke="#0d9488"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
                <text
                  x={120}
                  y={17}
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize={12}
                  fontWeight={600}
                  opacity={0.62}
                >
                  Geçmiş · Past
                </text>
                <text
                  x={300}
                  y={17}
                  textAnchor="middle"
                  fill="#0d9488"
                  fontSize={12}
                  fontWeight={700}
                >
                  Şimdi · Now
                </text>
                <text
                  x={480}
                  y={17}
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize={12}
                  fontWeight={600}
                  opacity={0.62}
                >
                  Gelecek · Future
                </text>

                {!activeCompare ? (
                  <g opacity={0.45}>
                    <line
                      x1={40 + (sliderX / 100) * 520}
                      y1={26}
                      x2={40 + (sliderX / 100) * 520}
                      y2={106}
                      stroke="var(--site-accent)"
                      strokeWidth={1.25}
                      strokeOpacity={0.35}
                    />
                    <polygon
                      points={`${40 + (sliderX / 100) * 520},25 ${40 + (sliderX / 100) * 520 - 4},20 ${40 + (sliderX / 100) * 520 + 4},20`}
                      fill="var(--site-accent)"
                    />
                  </g>
                ) : null}

                {activeCompare && compareTenseA && compareTenseB ? (
                  <>
                    <TimelineTrackSvg
                      tense={compareTenseA}
                      y={72}
                      accentClass=""
                      strokeHex="#0d9488"
                      fillHex="#14b8a6"
                    />
                    <TimelineTrackSvg
                      tense={compareTenseB}
                      y={142}
                      accentClass=""
                      strokeHex="#d97706"
                      fillHex="#f59e0b"
                    />
                  </>
                ) : (
                  <TimelineTrackSvg
                    tense={activeTense}
                    y={70}
                    accentClass=""
                    strokeHex="#0d9488"
                    fillHex="#14b8a6"
                  />
                )}
              </svg>
            </div>

            {/* Zaman Ekseni Sürükleme Çubuğu (Tekli Modda) */}
            {!activeCompare ? (
              <div className="mt-3.5 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[12px]">
                  <label
                    htmlFor="tense-time-scrubber"
                    className="font-medium text-foreground"
                  >
                    Zaman eksenini kaydır:{" "}
                    <span className="whitespace-nowrap font-mono text-teal-700 dark:text-teal-300">
                      {TIME_ZONES.find((z) => z.id === timeZone)?.labelTr} (
                      {TIME_ZONES.find((z) => z.id === timeZone)?.rangeLabel})
                    </span>
                  </label>
                  <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-muted-foreground tabular-nums">
                    {activeTense.cefr} · {activeTense.shortEn}
                  </span>
                </div>
                <input
                  id="tense-time-scrubber"
                  data-testid="timeline-scrubber"
                  type="range"
                  min={5}
                  max={95}
                  step={1}
                  value={sliderX}
                  onChange={(e) => handleScrub(Number(e.target.value))}
                  aria-label="Geçmiş, Şimdi ve Gelecek zaman ekseni"
                  className="h-2 w-full cursor-pointer accent-teal-600"
                />
                <div className="flex justify-between font-mono text-[10.5px] text-muted-foreground">
                  <span>Geçmiş</span>
                  <span>Şimdi</span>
                  <span>Gelecek</span>
                </div>
              </div>
            ) : null}
          </div>

          {/* 2. KARŞILAŞTIRMA MODU veya TEKLİ ZAMAN DETAYI */}
          <AnimatePresence mode="wait" initial={false}>
          {activeCompare && compareTenseA && compareTenseB ? (
            <LabRevealBlock
              key={`compare-${activeCompare.id}`}
              testId="timeline-compare-view"
              className="space-y-4"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  {
                    tense: compareTenseA,
                    ex: activeScenario.examples[compareTenseA.id],
                    tone: "border-teal-600/35 dark:border-teal-400/35",
                    labelClass: "text-teal-700 dark:text-teal-300",
                    highlightTone: "teal" as const,
                  },
                  {
                    tense: compareTenseB,
                    ex: activeScenario.examples[compareTenseB.id],
                    tone: "border-amber-600/35 dark:border-amber-400/35",
                    labelClass: "text-amber-700 dark:text-amber-300",
                    highlightTone: "amber" as const,
                  },
                ].map(({ tense, ex, tone, labelClass, highlightTone }) => (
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
                            text={ex.en}
                            accent={settings.accent}
                            rate={settings.rate}
                            size="sm"
                            ariaLabel={`${tense.nameEn} örneğini dinle`}
                          />
                          <RepeatSentenceButton
                            text={ex.en}
                            tr={ex.tr}
                            highlight={ex.highlight}
                            contextLabel={tense.nameEn}
                          />
                        </div>
                      </div>
                      <p className="text-[17.5px] leading-snug font-semibold text-foreground">
                        <HighlightedText
                          sentence={ex.en}
                          highlight={ex.highlight}
                          tone={highlightTone}
                        />
                      </p>
                      <p className="text-[13.5px] text-muted-foreground">
                        {ex.tr}
                      </p>
                    </div>
                    <p className="border-t border-border/70 pt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
                      {ex.timeContextTr}
                    </p>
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
              className="grid grid-cols-1 gap-5 lg:grid-cols-[1.05fr_1fr] lg:items-start"
            >
              {/* Sol Kolon: Canlı Cümle Sahnesi + Formüller + Türkçe Köprü */}
              <div className="space-y-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div
                        data-testid="timeline-active-tense"
                        className="font-mono text-[11.5px] font-semibold text-teal-700 dark:text-teal-300"
                      >
                        {activeTense.nameEn} · {activeTense.cefr}
                      </div>
                      <h2 className="text-[17px] font-semibold text-foreground">
                        {activeTense.nameTr}
                      </h2>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <SpeakButton
                        text={activeExample.en}
                        accent={settings.accent}
                        rate={settings.rate}
                        size="md"
                        testId="timeline-speak-btn"
                        ariaLabel="Zaman örneğini dinle"
                      />
                      <RepeatSentenceButton
                        text={activeExample.en}
                        tr={activeExample.tr}
                        highlight={activeExample.highlight}
                        contextLabel={activeTense.nameEn}
                        testId="timeline-repeat-btn"
                      />
                    </div>
                  </div>

                  <LabStageTransition
                    stageKey={`${activeScenario.id}-${activeTenseId}`}
                  >
                    <p
                      data-testid="timeline-sentence-en"
                      className="mt-3 text-[20px] leading-snug font-semibold tracking-[-0.015em] text-foreground"
                    >
                      <HighlightedText
                        sentence={activeExample.en}
                        highlight={activeExample.highlight}
                      />
                    </p>
                    <p className="mt-1.5 text-[14px] text-muted-foreground">
                      {activeExample.tr}
                    </p>
                    <p className="mt-3 border-t border-border/70 pt-3 text-[13px] leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        Bu anın hissi:{" "}
                      </span>
                      {activeExample.timeContextTr}
                    </p>
                  </LabStageTransition>

                  {/* Formül Sekmeleri */}
                  <div className="mt-4 space-y-2.5 border-t border-border/70 pt-3.5">
                    <LabSegmentedControl<FormulaTab>
                      value={formulaTab}
                      layoutId="timeline-formula-tab"
                      ariaLabel="Formül türü"
                      size="sm"
                      onChange={(next) => {
                        triggerHaptic("tap", settings.haptics);
                        setFormulaTab(next);
                      }}
                      options={[
                        { value: "positive", label: "Olumlu" },
                        { value: "negative", label: "Olumsuz" },
                        { value: "question", label: "Soru" },
                      ]}
                    />
                    <LabStageTransition stageKey={`${activeTenseId}-${formulaTab}`}>
                      <div className="rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5 font-mono text-[13px] font-medium text-foreground">
                        {formulaTab === "positive"
                          ? activeTense.formulaPositive
                          : formulaTab === "negative"
                            ? activeTense.formulaNegative
                            : activeTense.formulaQuestion}
                      </div>
                    </LabStageTransition>
                  </div>

                  {/* İpucu Kelimeleri (Unboxed metadata) */}
                  <div className="mt-3 text-[12.5px] text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      Zaman işaretleri:{" "}
                    </span>
                    {activeTense.signalWords.join(" · ")}
                  </div>
                </div>

                <GrammarInsightCallout
                  variant="nuance"
                  label="Türkçe Zihin Köprüsü"
                  text={activeTense.turkishBridgeTr}
                />

                <GrammarInsightCallout
                  variant="trap"
                  label="Dikkat Edilecek Tuzak"
                  text={activeTense.trapTr}
                />
              </div>

              {/* Sağ Kolon: 3×4 İnteraktif 12 Zaman Matrisi */}
              <div className="glass-card rounded-2xl p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[14.5px] font-semibold text-foreground">
                    12 Zaman Matrisi
                  </h3>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    Dokun ve çizelgede gör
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
                          const selected = tid === activeTenseId;
                          return (
                            <button
                              key={tid}
                              type="button"
                              data-testid={`tense-cell-${tid}`}
                              aria-label={`${def.nameEn} — ${def.nameTr} (${def.shortEn})`}
                              aria-pressed={selected}
                              onClick={() => selectTense(tz.id, asp.id)}
                              className={cn(
                                "relative flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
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
                                  className="absolute inset-0 -z-0 rounded-xl border border-teal-600/55 bg-teal-600/12 dark:border-teal-400/55 dark:bg-teal-400/15"
                                />
                              ) : null}
                              <span
                                className={cn(
                                  "relative z-10 text-[12px] leading-tight font-semibold",
                                  selected
                                    ? "text-teal-800 dark:text-teal-200"
                                    : "text-foreground"
                                )}
                              >
                                {tz.labelTr}
                              </span>
                              <span className="relative z-10 mt-0.5 truncate font-mono text-[10px] opacity-80">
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
            </LabRevealBlock>
          )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
});
