"use client";

import { memo, useCallback, useRef, useState } from "react";
import { m, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  CHRONOLOGICAL_STOP_META,
  TENSE_DEFINITIONS,
  tenseIdToChronologicalIndex,
  type TenseDefinition,
  type TenseId,
  type TenseTimeZone,
} from "@/lib/ingilizce/grammar-tense-timeline";
import { EASE_OUT_EXPO, SPRING_SNAPPY } from "@/lib/ingilizce/motion-presets";
import { cn } from "@/lib/utils";

const SVG_WIDTH = 560;
const SVG_LEFT = 24;
const SVG_RIGHT = 536;
const SVG_SPAN = SVG_RIGHT - SVG_LEFT; // 512
const SVG_NOW_X = SVG_LEFT + SVG_SPAN * 0.5; // 280

function mapPercentToSvgX(percent: number): number {
  const clamped = Math.max(0, Math.min(100, percent));
  return SVG_LEFT + (clamped / 100) * SVG_SPAN;
}

const ZONE_PALETTE: Record<
  TenseTimeZone,
  {
    stroke: string;
    fill: string;
    badgeTextClass: string;
    railBgClass: string;
    thumbRingClass: string;
    labelTr: string;
  }
> = {
  past: {
    stroke: "#0284c7",
    fill: "#38bdf8",
    badgeTextClass: "text-sky-700 dark:text-sky-300",
    railBgClass: "bg-sky-600 dark:bg-sky-400",
    thumbRingClass: "border-sky-600 dark:border-sky-400",
    labelTr: "Geçmiş · Past",
  },
  present: {
    stroke: "#0d9488",
    fill: "#14b8a6",
    badgeTextClass: "text-teal-700 dark:text-teal-300",
    railBgClass: "bg-teal-600 dark:bg-teal-400",
    thumbRingClass: "border-teal-600 dark:border-teal-400",
    labelTr: "Şimdi · Now",
  },
  future: {
    stroke: "#d97706",
    fill: "#f59e0b",
    badgeTextClass: "text-amber-700 dark:text-amber-300",
    railBgClass: "bg-amber-600 dark:bg-amber-400",
    thumbRingClass: "border-amber-600 dark:border-amber-400",
    labelTr: "Gelecek · Future",
  },
};

export function getZonePalette(zone: TenseTimeZone) {
  return ZONE_PALETTE[zone];
}

interface TimelineTrackGeometryProps {
  tense: TenseDefinition;
  y: number;
  strokeHex: string;
  fillHex: string;
  anchorLabelOverride?: string;
  reducedMotion: boolean;
}

function TimelineTrackGeometry({
  tense,
  y,
  strokeHex,
  fillHex,
  anchorLabelOverride,
  reducedMotion,
}: TimelineTrackGeometryProps) {
  const g = tense.geometry;
  const sx = mapPercentToSvgX(g.startX);
  const ex = mapPercentToSvgX(g.endX);
  const ax = g.anchorX !== undefined ? mapPercentToSvgX(g.anchorX) : null;
  const anchorText = anchorLabelOverride ?? g.anchorLabelTr;
  const spanWidth = Math.max(28, ex - sx);
  const isContinuousBridge =
    g.kind === "bridge-to-now" && tense.aspect === "perfect-continuous";

  return (
    <m.g
      key={`${tense.id}-${anchorText ?? "base"}`}
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
    >
      {/* Calibrated track baseline */}
      <line
        x1={SVG_LEFT}
        y1={y}
        x2={SVG_RIGHT}
        y2={y}
        stroke="currentColor"
        strokeOpacity={0.14}
        strokeWidth={1.75}
        strokeLinecap="round"
      />

      {/* Point event (Past Simple / Future Simple) */}
      {g.kind === "point" ? (
        <>
          <line
            x1={sx}
            y1={y - 18}
            x2={sx}
            y2={y + 18}
            stroke={strokeHex}
            strokeOpacity={0.28}
            strokeWidth={1.25}
          />
          <m.circle
            cx={sx}
            cy={y}
            r={16}
            fill={fillHex}
            fillOpacity={0.15}
            initial={reducedMotion ? false : { scale: 0.45, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          <m.circle
            cx={sx}
            cy={y}
            r={6.5}
            fill={strokeHex}
            initial={reducedMotion ? false : { scale: 0.55 }}
            animate={{ scale: 1 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          <circle cx={sx} cy={y} r={2.2} fill="#ffffff" fillOpacity={0.92} />
        </>
      ) : null}

      {/* Habit / Recurring rhythm (Present Simple) */}
      {g.kind === "habit" && g.habitPoints ? (
        <>
          <line
            x1={sx}
            y1={y}
            x2={ex}
            y2={y}
            stroke={strokeHex}
            strokeWidth={2}
            strokeDasharray="4 4"
            strokeOpacity={0.55}
          />
          {g.habitPoints.map((pt, idx) => {
            const px = mapPercentToSvgX(pt);
            const isNow = Math.abs(pt - 50) <= 2;
            return (
              <m.g
                key={idx}
                initial={reducedMotion ? false : { scale: 0.35, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  duration: 0.18,
                  delay: reducedMotion ? 0 : idx * 0.025,
                  ease: EASE_OUT_EXPO,
                }}
                style={{ transformOrigin: `${px}px ${y}px` }}
              >
                {isNow ? (
                  <circle
                    cx={px}
                    cy={y}
                    r={11.5}
                    fill={fillHex}
                    fillOpacity={0.16}
                  />
                ) : null}
                <circle
                  cx={px}
                  cy={y}
                  r={isNow ? 5.6 : 4.2}
                  fill={strokeHex}
                />
              </m.g>
            );
          })}
        </>
      ) : null}

      {/* Continuous Span (Past / Present / Future Continuous) */}
      {g.kind === "span" ? (
        <>
          <m.rect
            x={sx}
            y={y - 9}
            width={spanWidth}
            height={18}
            rx={9}
            fill={fillHex}
            fillOpacity={0.18}
            stroke={strokeHex}
            strokeWidth={2}
            initial={reducedMotion ? false : { scaleX: 0.72, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          {[0.28, 0.5, 0.72].map((ratio, idx) => {
            const cx = sx + spanWidth * ratio;
            if (ax !== null && Math.abs(cx - ax) < 14) return null;
            return (
              <path
                key={idx}
                d={`M ${cx - 2.5} ${y - 3.5} L ${cx + 2} ${y} L ${cx - 2.5} ${y + 3.5}`}
                fill="none"
                stroke={strokeHex}
                strokeWidth={1.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.74}
              />
            );
          })}
          {ax !== null ? (
            <>
              <line
                x1={ax}
                y1={y - 19}
                x2={ax}
                y2={y + 19}
                stroke="#d97706"
                strokeWidth={2}
                strokeDasharray="3 2.5"
              />
              <m.circle
                cx={ax}
                cy={y}
                r={5.5}
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth={1.5}
                initial={reducedMotion ? false : { scale: 0.45 }}
                animate={{ scale: 1 }}
                transition={SPRING_SNAPPY}
                style={{ transformOrigin: `${ax}px ${y}px` }}
              />
            </>
          ) : null}
        </>
      ) : null}

      {/* Bridge to NOW (Present Perfect & Present Perfect Continuous) */}
      {g.kind === "bridge-to-now" ? (
        <>
          {isContinuousBridge ? (
            <m.rect
              x={sx}
              y={y - 5}
              width={Math.max(24, ex - sx)}
              height={10}
              rx={5}
              fill={fillHex}
              fillOpacity={0.16}
              initial={reducedMotion ? false : { scaleX: 0.7, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.28, ease: EASE_OUT_EXPO }}
              style={{ transformOrigin: `${sx}px ${y}px` }}
            />
          ) : null}
          <m.path
            d={`M ${sx} ${y} Q ${(sx + ex) / 2} ${y - 30} ${ex} ${y}`}
            fill="none"
            stroke={strokeHex}
            strokeWidth={2.5}
            strokeDasharray={isContinuousBridge ? "5 3" : undefined}
            strokeLinecap="round"
            initial={reducedMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
          />
          <circle cx={sx} cy={y} r={5} fill={strokeHex} />
          <m.circle
            cx={ex}
            cy={y}
            r={14}
            fill={fillHex}
            fillOpacity={0.18}
            initial={reducedMotion ? false : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.24, delay: 0.1, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: `${ex}px ${y}px` }}
          />
          <circle cx={ex} cy={y} r={6.2} fill={strokeHex} />
          <circle cx={ex} cy={y} r={2.2} fill="#ffffff" fillOpacity={0.92} />
        </>
      ) : null}

      {/* Sequence 1 -> 2 before anchor (Past Perfect & Future Perfect) */}
      {g.kind === "before-anchor" ? (
        <>
          <m.line
            x1={sx + 8}
            y1={y}
            x2={ex - 8}
            y2={y}
            stroke={strokeHex}
            strokeWidth={2.25}
            strokeDasharray="5 3"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
          />
          <path
            d={`M ${ex - 13} ${y - 4.5} L ${ex - 7} ${y} L ${ex - 13} ${y + 4.5}`}
            fill="none"
            stroke={strokeHex}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <m.g
            initial={reducedMotion ? false : { scale: 0.5 }}
            animate={{ scale: 1 }}
            transition={SPRING_SNAPPY}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          >
            <circle cx={sx} cy={y} r={9.5} fill={strokeHex} />
            <text
              x={sx}
              y={y + 3.6}
              textAnchor="middle"
              fill="#ffffff"
              fontSize={10.5}
              fontWeight={700}
            >
              1
            </text>
          </m.g>
          {ax !== null ? (
            <g>
              <line
                x1={ax}
                y1={y - 19}
                x2={ax}
                y2={y + 19}
                stroke="currentColor"
                strokeOpacity={0.5}
                strokeWidth={1.75}
              />
              <circle
                cx={ax}
                cy={y}
                r={8.5}
                fill="var(--card)"
                stroke="currentColor"
                strokeOpacity={0.75}
                strokeWidth={1.75}
              />
              <text
                x={ax}
                y={y + 3.5}
                textAnchor="middle"
                fill="currentColor"
                fontSize={10}
                fontWeight={700}
                opacity={0.88}
              >
                2
              </text>
            </g>
          ) : null}
        </>
      ) : null}

      {/* Continuous duration up to anchor gate 2 (Past/Future Perfect Continuous) */}
      {g.kind === "span-before-anchor" ? (
        <>
          <m.rect
            x={sx}
            y={y - 8}
            width={Math.max(28, ex - sx)}
            height={16}
            rx={8}
            fill={fillHex}
            fillOpacity={0.2}
            stroke={strokeHex}
            strokeWidth={2}
            initial={reducedMotion ? false : { scaleX: 0.68, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            style={{ transformOrigin: `${sx}px ${y}px` }}
          />
          {[0.3, 0.55].map((ratio, idx) => {
            const cx = sx + Math.max(28, ex - sx) * ratio;
            return (
              <path
                key={idx}
                d={`M ${cx - 2.5} ${y - 3.2} L ${cx + 2} ${y} L ${cx - 2.5} ${y + 3.2}`}
                fill="none"
                stroke={strokeHex}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.78}
              />
            );
          })}
          {ax !== null ? (
            <g>
              <line
                x1={ax}
                y1={y - 19}
                x2={ax}
                y2={y + 19}
                stroke="currentColor"
                strokeOpacity={0.55}
                strokeWidth={1.75}
              />
              <circle
                cx={ax}
                cy={y}
                r={8.5}
                fill="var(--card)"
                stroke={strokeHex}
                strokeWidth={2}
              />
              <text
                x={ax}
                y={y + 3.5}
                textAnchor="middle"
                fill="currentColor"
                fontSize={10}
                fontWeight={700}
              >
                2
              </text>
            </g>
          ) : null}
        </>
      ) : null}

      {/* Track Title (crisp high-contrast, never crossed by playhead line) */}
      <text
        x={SVG_LEFT}
        y={y - 28}
        fill="currentColor"
        fontSize={13.5}
        fontWeight={600}
        opacity={0.94}
      >
        {tense.nameEn}
        <tspan fill="currentColor" opacity={0.58} fontWeight={500}>
          {" — "}
          {g.eventLabelTr}
        </tspan>
      </text>

      {/* Dynamic Anchor Pin Label */}
      {ax !== null && anchorText ? (
        <text
          x={Math.min(SVG_RIGHT - 64, Math.max(SVG_LEFT + 64, ax))}
          y={y + 35}
          textAnchor="middle"
          fill="currentColor"
          fontSize={12}
          fontWeight={500}
          opacity={0.78}
        >
          {anchorText}
        </text>
      ) : null}
    </m.g>
  );
}

export interface TimelineDiagramSvgProps {
  activeTense: TenseDefinition;
  scrubPercent: number;
  anchorLabelOverride?: string;
  comparePair?: {
    tenseA: TenseDefinition;
    tenseB: TenseDefinition;
    anchorA?: string;
    anchorB?: string;
  } | null;
  onScrubPercent?: (percent: number, commit?: boolean) => void;
}

export const TimelineDiagramSvg = memo(function TimelineDiagramSvg({
  activeTense,
  scrubPercent,
  anchorLabelOverride,
  comparePair,
  onScrubPercent,
}: TimelineDiagramSvgProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const isCompare = Boolean(comparePair);
  const viewHeight = isCompare ? 236 : 162;
  const activeZone = activeTense.timeZone;
  const palette = ZONE_PALETTE[activeZone];
  const playheadX = mapPercentToSvgX(scrubPercent);

  const clientXToPercent = useCallback((clientX: number): number => {
    const el = svgRef.current;
    if (!el) return 50;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 50;
    const svgX = ((clientX - rect.left) / rect.width) * SVG_WIDTH;
    const pct = ((svgX - SVG_LEFT) / SVG_SPAN) * 100;
    return Math.max(0, Math.min(100, pct));
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (isCompare || !onScrubPercent) return;
      e.preventDefault();
      draggingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      onScrubPercent(clientXToPercent(e.clientX), false);
    },
    [clientXToPercent, isCompare, onScrubPercent]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!draggingRef.current || isCompare || !onScrubPercent) return;
      onScrubPercent(clientXToPercent(e.clientX), false);
    },
    [clientXToPercent, isCompare, onScrubPercent]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!draggingRef.current || isCompare || !onScrubPercent) return;
      draggingRef.current = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      onScrubPercent(clientXToPercent(e.clientX), true);
    },
    [clientXToPercent, isCompare, onScrubPercent]
  );

  const pastDividerX = mapPercentToSvgX(38.5);
  const futureDividerX = mapPercentToSvgX(69.5);

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-border/70 bg-background/70 px-1.5 py-2 sm:px-3.5",
        !isCompare && onScrubPercent && "cursor-ew-resize touch-none select-none"
      )}
      onDragStart={(e) => e.preventDefault()}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_WIDTH} ${viewHeight}`}
        className="block h-auto w-full text-foreground select-none"
        role="img"
        aria-label={
          comparePair
            ? `${comparePair.tenseA.nameEn} ve ${comparePair.tenseB.nameEn} zaman çizelgesi karşılaştırması`
            : `${activeTense.nameEn} zaman çizelgesi diyagramı`
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Subtle active zone atmospheric column (single mode only) */}
        {!isCompare ? (
          <>
            <rect
              x={
                activeZone === "past"
                  ? SVG_LEFT
                  : activeZone === "present"
                    ? pastDividerX
                    : futureDividerX
              }
              y={4}
              width={
                activeZone === "past"
                  ? pastDividerX - SVG_LEFT
                  : activeZone === "present"
                    ? futureDividerX - pastDividerX
                    : SVG_RIGHT - futureDividerX
              }
              height={viewHeight - 10}
              rx={8}
              fill={palette.fill}
              fillOpacity={0.045}
            />
            <rect
              x={
                activeZone === "past"
                  ? SVG_LEFT + 8
                  : activeZone === "present"
                    ? pastDividerX + 8
                    : futureDividerX + 8
              }
              y={4}
              width={
                (activeZone === "past"
                  ? pastDividerX - SVG_LEFT
                  : activeZone === "present"
                    ? futureDividerX - pastDividerX
                    : SVG_RIGHT - futureDividerX) - 16
              }
              height={2.5}
              rx={1.25}
              fill={palette.stroke}
              fillOpacity={0.75}
            />
          </>
        ) : null}

        {/* Subtle zone dividers */}
        <line
          x1={pastDividerX}
          y1={14}
          x2={pastDividerX}
          y2={viewHeight - 12}
          stroke="currentColor"
          strokeOpacity={0.09}
          strokeDasharray="3 4"
        />
        <line
          x1={futureDividerX}
          y1={14}
          x2={futureDividerX}
          y2={viewHeight - 12}
          stroke="currentColor"
          strokeOpacity={0.09}
          strokeDasharray="3 4"
        />

        {/* Zone headers */}
        <text
          x={(SVG_LEFT + pastDividerX) / 2}
          y={22}
          textAnchor="middle"
          fill={!isCompare && activeZone === "past" ? ZONE_PALETTE.past.stroke : "currentColor"}
          fontSize={12.5}
          fontWeight={!isCompare && activeZone === "past" ? 700 : 600}
          opacity={!isCompare && activeZone === "past" ? 1 : 0.58}
        >
          Geçmiş · Past
        </text>
        <text
          x={SVG_NOW_X}
          y={22}
          textAnchor="middle"
          fill={ZONE_PALETTE.present.stroke}
          fontSize={12.5}
          fontWeight={700}
          opacity={!isCompare && activeZone !== "present" ? 0.72 : 1}
        >
          Şimdi · Now
        </text>
        <text
          x={(futureDividerX + SVG_RIGHT) / 2}
          y={22}
          textAnchor="middle"
          fill={!isCompare && activeZone === "future" ? ZONE_PALETTE.future.stroke : "currentColor"}
          fontSize={12.5}
          fontWeight={!isCompare && activeZone === "future" ? 700 : 600}
          opacity={!isCompare && activeZone === "future" ? 1 : 0.58}
        >
          Gelecek · Future
        </text>

        {/* NOW vertical meridian with diamond beacon */}
        <line
          x1={SVG_NOW_X}
          y1={32}
          x2={SVG_NOW_X}
          y2={viewHeight - 14}
          stroke={ZONE_PALETTE.present.stroke}
          strokeOpacity={0.42}
          strokeWidth={1.4}
          strokeDasharray="4 3"
        />
        <polygon
          points={`${SVG_NOW_X},27 ${SVG_NOW_X + 3.5},30.5 ${SVG_NOW_X},34 ${SVG_NOW_X - 3.5},30.5`}
          fill={ZONE_PALETTE.present.stroke}
          fillOpacity={0.88}
        />

        {/* Subtle 12-stop ruler ticks along bottom edge (single mode) */}
        {!isCompare ? (
          <g aria-hidden="true">
            {CHRONOLOGICAL_STOP_META.map((stop) => {
              const tx = mapPercentToSvgX(stop.axisX);
              const isSelected = stop.tenseId === activeTense.id;
              return (
                <line
                  key={stop.tenseId}
                  x1={tx}
                  y1={viewHeight - 10}
                  x2={tx}
                  y2={isSelected ? viewHeight - 3 : viewHeight - 6}
                  stroke={isSelected ? palette.stroke : "currentColor"}
                  strokeOpacity={isSelected ? 0.95 : 0.22}
                  strokeWidth={isSelected ? 2 : 1.2}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        ) : null}

        {/* Live Playhead Hairline (strictly below the track title so text is never crossed) */}
        {!isCompare ? (
          <g pointerEvents="none">
            <line
              x1={playheadX}
              y1={82}
              x2={playheadX}
              y2={viewHeight - 12}
              stroke={palette.stroke}
              strokeWidth={1.3}
              strokeOpacity={0.34}
              strokeDasharray="2.5 2.5"
            />
            <polygon
              points={`${playheadX},${viewHeight - 12} ${playheadX - 4.5},${viewHeight - 5} ${playheadX + 4.5},${viewHeight - 5}`}
              fill={palette.stroke}
              fillOpacity={0.9}
            />
          </g>
        ) : null}

        {/* Tracks */}
        {comparePair ? (
          <>
            <TimelineTrackGeometry
              tense={comparePair.tenseA}
              y={92}
              strokeHex="#0d9488"
              fillHex="#14b8a6"
              anchorLabelOverride={comparePair.anchorA}
              reducedMotion={reducedMotion}
            />
            <TimelineTrackGeometry
              tense={comparePair.tenseB}
              y={178}
              strokeHex="#d97706"
              fillHex="#f59e0b"
              anchorLabelOverride={comparePair.anchorB}
              reducedMotion={reducedMotion}
            />
          </>
        ) : (
          <TimelineTrackGeometry
            tense={activeTense}
            y={98}
            strokeHex={palette.stroke}
            fillHex={palette.fill}
            anchorLabelOverride={anchorLabelOverride}
            reducedMotion={reducedMotion}
          />
        )}
      </svg>
    </div>
  );
});

export interface ChronologicalScrubberBarProps {
  activeTenseId: TenseId;
  scrubPercent: number;
  isPlayingTour: boolean;
  onScrub: (percent: number, commit?: boolean) => void;
  onSelectStop: (index: number) => void;
  onStep: (delta: -1 | 1) => void;
  onToggleTour: () => void;
}

export const ChronologicalScrubberBar = memo(function ChronologicalScrubberBar({
  activeTenseId,
  scrubPercent,
  isPlayingTour,
  onScrub,
  onSelectStop,
  onStep,
  onToggleTour,
}: ChronologicalScrubberBarProps) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeIndex = tenseIdToChronologicalIndex(activeTenseId);
  const activeStop = CHRONOLOGICAL_STOP_META[activeIndex];
  const activeTense = TENSE_DEFINITIONS[activeTenseId];
  const palette = ZONE_PALETTE[activeStop.timeZone];

  const clampedThumbPct = Math.max(4, Math.min(96, scrubPercent));
  const clampedBubblePct = Math.max(23, Math.min(77, scrubPercent));

  const pointerToPercent = useCallback((clientX: number): number => {
    const rail = railRef.current;
    if (!rail) return 50;
    const rect = rail.getBoundingClientRect();
    if (rect.width <= 0) return 50;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    return Math.max(0, Math.min(100, pct));
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      onScrub(pointerToPercent(e.clientX), false);
    },
    [onScrub, pointerToPercent]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      onScrub(pointerToPercent(e.clientX), false);
    },
    [isDragging, onScrub, pointerToPercent]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      setIsDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      onScrub(pointerToPercent(e.clientX), true);
    },
    [isDragging, onScrub, pointerToPercent]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        onStep(-1);
      } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        onStep(1);
      } else if (e.key === "Home") {
        e.preventDefault();
        onSelectStop(0);
      } else if (e.key === "End") {
        e.preventDefault();
        onSelectStop(CHRONOLOGICAL_STOP_META.length - 1);
      }
    },
    [onSelectStop, onStep]
  );

  return (
    <div
      className="mt-3.5 select-none space-y-2"
      onDragStart={(e) => e.preventDefault()}
    >
      {/* Top Row: Live indicator + Transport Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2 text-[12px]">
          <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
            {String(activeIndex + 1).padStart(2, "0")}/12
          </span>
          <span
            className={cn(
              "truncate font-semibold",
              palette.badgeTextClass
            )}
          >
            {activeTense.nameEn}
          </span>
          <span className="hidden text-muted-foreground sm:inline">·</span>
          <span className="hidden truncate text-[12px] text-muted-foreground sm:inline">
            {activeStop.microTagTr}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="timeline-step-prev"
            aria-label="Önceki zaman durağı"
            disabled={activeIndex === 0}
            onClick={() => onStep(-1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-background/70 text-foreground transition-colors hover:border-foreground/30 disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="timeline-tour-toggle"
            aria-pressed={isPlayingTour}
            onClick={onToggleTour}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors",
              isPlayingTour
                ? "border-teal-600/50 bg-teal-600/12 text-teal-800 dark:border-teal-400/50 dark:bg-teal-400/15 dark:text-teal-200"
                : "border-border/80 bg-background/70 text-foreground hover:border-foreground/30"
            )}
          >
            {isPlayingTour ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Durdur</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Akış</span>
              </>
            )}
          </button>
          <button
            type="button"
            data-testid="timeline-step-next"
            aria-label="Sonraki zaman durağı"
            disabled={activeIndex === CHRONOLOGICAL_STOP_META.length - 1}
            onClick={() => onStep(1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/80 bg-background/70 text-foreground transition-colors hover:border-foreground/30 disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Tactile 12-Stop Precision Scrubber Rail */}
      <div className="relative pt-7 pb-0.5">
        {/* Floating Playhead Readout */}
        <div
          aria-hidden="true"
          style={{ left: `${clampedBubblePct}%` }}
          className={cn(
            "pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-md border border-border/85 bg-card px-2 py-0.5 font-mono text-[10.5px] font-semibold text-foreground shadow-xs",
            isDragging ? "transition-none" : "transition-[left] duration-200 ease-out"
          )}
        >
          <span className={palette.badgeTextClass}>{activeTense.cefr}</span>
          <span className="mx-1 text-muted-foreground/60">·</span>
          <span>{activeStop.shortLabelEn}</span>
        </div>

        {/* Interactive Slider Surface */}
        <div
          ref={railRef}
          role="slider"
          tabIndex={0}
          data-testid="timeline-scrubber"
          aria-label="12 İngilizce zaman kronolojik ekseni"
          aria-valuemin={0}
          aria-valuemax={CHRONOLOGICAL_STOP_META.length - 1}
          aria-valuenow={activeIndex}
          aria-valuetext={`${activeIndex + 1}/12: ${activeTense.nameEn} — ${activeTense.nameTr}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative flex h-10 w-full cursor-ew-resize touch-none items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {/* Base 3-Zone Segmented Track */}
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-border/65">
            <div
              className="absolute inset-y-0 left-0 bg-sky-500/18 dark:bg-sky-400/18"
              style={{ width: "38.5%" }}
            />
            <div
              className="absolute inset-y-0 bg-teal-500/20 dark:bg-teal-400/20"
              style={{ left: "38.5%", width: "31%" }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-amber-500/18 dark:bg-amber-400/18"
              style={{ width: "30.5%" }}
            />
            <div
              style={{ width: `${clampedThumbPct}%` }}
              className={cn(
                "absolute inset-y-0 left-0 rounded-full opacity-75",
                palette.railBgClass,
                isDragging
                  ? "transition-none"
                  : "transition-[width,background-color] duration-200 ease-out"
              )}
            />
          </div>

          {/* 12 Calibrated Detent Ticks */}
          {CHRONOLOGICAL_STOP_META.map((stop) => {
            const isCurrent = stop.index === activeIndex;
            const stopPalette = ZONE_PALETTE[stop.timeZone];
            return (
              <span
                key={stop.tenseId}
                aria-hidden="true"
                style={{ left: `${stop.axisX}%` }}
                className={cn(
                  "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform",
                  isCurrent
                    ? cn("h-3 w-1.5", stopPalette.railBgClass)
                    : "h-2 w-1 bg-foreground/28"
                )}
              />
            );
          })}

          {/* Precision Dial Thumb */}
          <div
            aria-hidden="true"
            style={{ left: `${clampedThumbPct}%` }}
            className={cn(
              "pointer-events-none absolute top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-card shadow-sm",
              palette.thumbRingClass,
              isDragging
                ? "scale-110 transition-transform duration-75"
                : "transition-[left,transform] duration-200 ease-out"
            )}
          >
            <span
              className={cn("h-2.5 w-0.5 rounded-full", palette.railBgClass)}
            />
          </div>
        </div>

        {/* Clickable 12-Stop Micro Detent Strip */}
        <div
          role="group"
          aria-label="12 kronolojik zaman durağı"
          className="relative mt-0.5 grid grid-cols-12 gap-0.5"
        >
          {CHRONOLOGICAL_STOP_META.map((stop) => {
            const isCurrent = stop.index === activeIndex;
            const stopPalette = ZONE_PALETTE[stop.timeZone];
            return (
              <button
                key={stop.tenseId}
                type="button"
                data-testid={`timeline-stop-${stop.tenseId}`}
                title={`${stop.index + 1}. ${TENSE_DEFINITIONS[stop.tenseId].nameEn} — ${stop.microTagTr}`}
                aria-label={`${stop.index + 1}. ${TENSE_DEFINITIONS[stop.tenseId].nameEn}`}
                aria-pressed={isCurrent}
                onClick={() => onSelectStop(stop.index)}
                className={cn(
                  "flex h-6 items-center justify-center rounded-md font-mono text-[10px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                  isCurrent
                    ? cn(
                        "bg-card font-bold shadow-2xs ring-1 ring-border",
                        stopPalette.badgeTextClass
                      )
                    : "text-muted-foreground/75 hover:bg-muted/60 hover:text-foreground"
                )}
              >
                {stop.index + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Zone Quick-Jump Legend */}
      <div className="flex items-center justify-between pt-0.5 font-mono text-[10.5px] text-muted-foreground">
        <button
          type="button"
          onClick={() => onSelectStop(3)}
          className={cn(
            "rounded px-1 py-0.5 transition-colors hover:text-foreground",
            activeStop.timeZone === "past" &&
              "font-semibold text-sky-700 dark:text-sky-300"
          )}
        >
          ← Geçmiş (1–4)
        </button>
        <button
          type="button"
          onClick={() => onSelectStop(5)}
          className={cn(
            "rounded px-1 py-0.5 transition-colors hover:text-foreground",
            activeStop.timeZone === "present" &&
              "font-semibold text-teal-700 dark:text-teal-300"
          )}
        >
          Şimdi (5–8)
        </button>
        <button
          type="button"
          onClick={() => onSelectStop(8)}
          className={cn(
            "rounded px-1 py-0.5 transition-colors hover:text-foreground",
            activeStop.timeZone === "future" &&
              "font-semibold text-amber-700 dark:text-amber-300"
          )}
        >
          Gelecek (9–12) →
        </button>
      </div>
    </div>
  );
});
