"use client";

import type { ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { ArrowLeft } from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import { cn } from "@/lib/utils";
import type { InteractiveLabId } from "./grammar-interactive-labs";

/**
 * Tactile horizontal micro-shake keyframes for wrong-token / wrong-clause taps.
 * Strictly GPU transform-only, settles cleanly under 280ms.
 */
export const LAB_WRONG_SHAKE = {
  x: [0, -5, 5, -3, 2, 0],
  transition: { duration: 0.28, ease: "easeOut" as const },
};

export interface LabHeaderProps {
  indexLabel: string;
  compactKicker: string;
  fullKicker: string;
  title: string;
  onBack: () => void;
  maxWidthClass?: string;
  stackActionOnMobile?: boolean;
  rightSlot?: ReactNode;
}

/**
 * Unified architectural header across all 5 interactive grammar labs.
 * Guarantees crisp alignment, >=44px back target, single-line controls, and
 * zero title truncation on narrow 390px viewports.
 */
export function LabHeader({
  indexLabel,
  compactKicker,
  fullKicker,
  title,
  onBack,
  maxWidthClass = "max-w-[1120px]",
  stackActionOnMobile = false,
  rightSlot,
}: LabHeaderProps) {
  return (
    <header
      className={cn(
        "pt-safe mx-auto flex w-full shrink-0 gap-3 border-b border-border/65 px-4 py-3 sm:min-h-[72px] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8",
        stackActionOnMobile ? "flex-col" : "items-center justify-between",
        maxWidthClass
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <m.button
          type="button"
          whileHover={{ x: -1.5 }}
          whileTap={{ scale: 0.92 }}
          transition={SPRING_BUTTON}
          data-testid="lab-back-btn"
          onClick={onBack}
          aria-label="İnteraktif araçlara dön"
          className="glass-control inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        </m.button>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 truncate font-mono text-[11.5px] font-medium text-muted-foreground tabular-nums">
            <span className="hidden text-muted-foreground/80 sm:inline">
              Araçlar
            </span>
            <span
              aria-hidden="true"
              className="hidden text-muted-foreground/45 sm:inline"
            >
              ›
            </span>
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {indexLabel}
            </span>
            <span aria-hidden="true" className="text-muted-foreground/45">
              ·
            </span>
            <span className="truncate sm:hidden">{compactKicker}</span>
            <span className="hidden truncate sm:inline">{fullKicker}</span>
          </div>
          <h1 className="truncate text-[16.5px] leading-tight font-semibold tracking-[-0.02em] text-foreground sm:text-[19px]">
            {title}
          </h1>
        </div>
      </div>

      {rightSlot ? (
        <div
          className={cn(
            "shrink-0",
            stackActionOnMobile ? "w-full sm:w-auto" : ""
          )}
        >
          {rightSlot}
        </div>
      ) : null}
    </header>
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  shortLabel?: string;
  icon?: ReactNode;
  testId?: string;
  tone?: "primary" | "teal";
}

export interface LabSegmentedControlProps<T extends string> {
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (next: T) => void;
  layoutId: string;
  ariaLabel: string;
  fullWidthOnMobile?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Shared-element spring segmented control (`layoutId` sliding thumb).
 * Uses compositor-only layout projection for silky tactile mode switches.
 */
export function LabSegmentedControl<T extends string>({
  value,
  options,
  onChange,
  layoutId,
  ariaLabel,
  fullWidthOnMobile = false,
  size = "md",
  className,
}: LabSegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "relative items-center rounded-xl border border-border/80 bg-background/92 p-1 md:bg-background/75 md:backdrop-blur-xs",
        fullWidthOnMobile
          ? "grid w-full sm:inline-flex sm:w-auto"
          : "inline-flex",
        className
      )}
      style={
        fullWidthOnMobile
          ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const isTeal = opt.tone === "teal";
        return (
          <button
            key={opt.value}
            type="button"
            data-testid={opt.testId}
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              size === "sm"
                ? "min-h-[32px] px-2.5 text-[12px]"
                : "min-h-[36px] px-3 text-[12.5px]",
              active
                ? isTeal
                  ? "font-semibold text-white dark:text-zinc-950"
                  : "font-semibold text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {active ? (
              <m.span
                layoutId={layoutId}
                transition={SPRING_TAB}
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 -z-10 rounded-lg shadow-xs",
                  isTeal
                    ? "bg-teal-600 dark:bg-teal-400"
                    : "bg-primary"
                )}
              />
            ) : null}
            {opt.icon}
            {opt.shortLabel ? (
              <>
                <span className="sm:hidden">{opt.shortLabel}</span>
                <span className="hidden sm:inline">{opt.label}</span>
              </>
            ) : (
              <span>{opt.label}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface LabStageTransitionProps {
  stageKey: string | number;
  direction?: 1 | -1 | 0;
  children: ReactNode;
  className?: string;
}

/**
 * Crisp directional crossfade for switching drills, sentences, or cases.
 * Settles in <=180ms using pure GPU transform + opacity.
 */
export function LabStageTransition({
  stageKey,
  direction = 0,
  children,
  className,
}: LabStageTransitionProps) {
  const offset = direction === 0 ? 0 : direction * 12;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={stageKey}
        initial={{ opacity: 0, x: offset, y: direction === 0 ? 5 : 0 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={{ opacity: 0, x: -offset * 0.65, y: direction === 0 ? -3 : 0 }}
        transition={{ duration: 0.17, ease: EASE_OUT_EXPO }}
        className={className}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}

export interface LabRevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  testId?: string;
}

/**
 * Calm editorial reveal for feedback panels, grammar breakdowns, and secondary cards.
 */
export function LabRevealBlock({
  children,
  className,
  delay = 0,
  testId,
}: LabRevealBlockProps) {
  return (
    <m.div
      data-testid={testId}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/**
 * Minimal architectural SVG signature diagrams for the 5 Hub cards.
 * Uses strictly neutral stroke + single teal focal accent (60-30-10 discipline).
 */
export function LabCardMicroVisual({ labId }: { labId: InteractiveLabId }) {
  if (labId === "voice-reflex") {
    const heights = [10, 18, 13, 28, 36, 22, 34, 24, 15, 20, 11];
    return (
      <svg
        viewBox="0 0 180 44"
        className="h-10 w-full text-foreground"
        aria-hidden="true"
      >
        <line
          x1={4}
          y1={22}
          x2={176}
          y2={22}
          stroke="currentColor"
          strokeOpacity={0.12}
          strokeWidth={1}
          strokeDasharray="2 3"
        />
        {heights.map((h, i) => {
          const isAccent = i >= 3 && i <= 7;
          const x = 18 + i * 14;
          return (
            <rect
              key={i}
              x={x}
              y={22 - h / 2}
              width={4}
              height={h}
              rx={2}
              fill={isAccent ? "var(--site-accent)" : "currentColor"}
              fillOpacity={isAccent ? 0.85 : 0.22}
              className="transition-transform duration-300 ease-out group-hover:scale-y-110"
              style={{ transformOrigin: `${x + 2}px 22px` }}
            />
          );
        })}
      </svg>
    );
  }

  if (labId === "tense-timeline") {
    return (
      <svg
        viewBox="0 0 180 44"
        className="h-10 w-full text-foreground"
        aria-hidden="true"
      >
        <line
          x1={8}
          y1={30}
          x2={172}
          y2={30}
          stroke="currentColor"
          strokeOpacity={0.18}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        {/* NOW marker */}
        <line
          x1={96}
          y1={8}
          x2={96}
          y2={38}
          stroke="var(--site-accent)"
          strokeOpacity={0.45}
          strokeWidth={1.25}
          strokeDasharray="2.5 2.5"
        />
        {/* Bridge arc from Past to Now */}
        <path
          d="M 38 30 Q 67 6 96 30"
          fill="none"
          stroke="var(--site-accent)"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <circle cx={38} cy={30} r={3.5} fill="var(--site-accent)" />
        <circle
          cx={96}
          cy={30}
          r={6.5}
          fill="var(--site-accent)"
          fillOpacity={0.16}
        />
        <circle cx={96} cy={30} r={3.5} fill="var(--site-accent)" />
        <circle
          cx={146}
          cy={30}
          r={3}
          fill="currentColor"
          fillOpacity={0.28}
        />
      </svg>
    );
  }

  if (labId === "sentence-mutator") {
    return (
      <svg
        viewBox="0 0 180 44"
        className="h-10 w-full text-foreground"
        aria-hidden="true"
      >
        {[
          { y: 11, on: true },
          { y: 22, on: false },
          { y: 33, on: true },
        ].map((row, idx) => (
          <g key={idx}>
            <line
              x1={10}
              y1={row.y}
              x2={86}
              y2={row.y}
              stroke="currentColor"
              strokeOpacity={row.on ? 0.35 : 0.14}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <rect
              x={108}
              y={row.y - 5}
              width={24}
              height={10}
              rx={5}
              fill={row.on ? "var(--site-accent)" : "currentColor"}
              fillOpacity={row.on ? 0.22 : 0.1}
              stroke={row.on ? "var(--site-accent)" : "currentColor"}
              strokeOpacity={row.on ? 0.75 : 0.2}
              strokeWidth={1}
            />
            <circle
              cx={row.on ? 127 : 113}
              cy={row.y}
              r={3}
              fill={row.on ? "var(--site-accent)" : "currentColor"}
              fillOpacity={row.on ? 1 : 0.45}
            />
          </g>
        ))}
        <rect
          x={144}
          y={13}
          width={26}
          height={18}
          rx={5}
          fill="var(--site-accent)"
          fillOpacity={0.14}
          stroke="var(--site-accent)"
          strokeOpacity={0.55}
          strokeWidth={1.2}
        />
        <line
          x1={150}
          y1={22}
          x2={164}
          y2={22}
          stroke="var(--site-accent)"
          strokeWidth={2}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (labId === "sentence-xray") {
    return (
      <svg
        viewBox="0 0 260 44"
        className="h-10 w-full text-foreground"
        aria-hidden="true"
      >
        {/* Outer complex clause */}
        <rect
          x={8}
          y={6}
          width={244}
          height={10}
          rx={4}
          fill="currentColor"
          fillOpacity={0.08}
        />
        {/* Core highlighted segment inside full sentence */}
        <rect
          x={68}
          y={6}
          width={86}
          height={10}
          rx={4}
          fill="var(--site-accent)"
          fillOpacity={0.28}
          stroke="var(--site-accent)"
          strokeOpacity={0.65}
          strokeWidth={1}
        />
        {/* Layer 2 */}
        <rect
          x={38}
          y={20}
          width={156}
          height={8}
          rx={4}
          fill="currentColor"
          fillOpacity={0.12}
        />
        <rect
          x={68}
          y={20}
          width={86}
          height={8}
          rx={4}
          fill="var(--site-accent)"
          fillOpacity={0.42}
        />
        {/* Layer 1: Pure Core */}
        <rect
          x={68}
          y={32}
          width={86}
          height={7}
          rx={3.5}
          fill="var(--site-accent)"
        />
      </svg>
    );
  }

  // turklish-hunter
  return (
    <svg
      viewBox="0 0 260 44"
      className="h-10 w-full text-foreground"
      aria-hidden="true"
    >
      {/* Broken segment with strike */}
      <rect
        x={10}
        y={13}
        width={92}
        height={18}
        rx={6}
        fill="#e11d48"
        fillOpacity={0.1}
        stroke="#e11d48"
        strokeOpacity={0.45}
        strokeWidth={1}
      />
      <line
        x1={22}
        y1={22}
        x2={90}
        y2={22}
        stroke="#e11d48"
        strokeOpacity={0.75}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      {/* Clean transition arrow */}
      <path
        d="M 114 22 L 138 22 M 133 17 L 139 22 L 133 27"
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Verified native segment */}
      <rect
        x={150}
        y={13}
        width={98}
        height={18}
        rx={6}
        fill="var(--site-accent)"
        fillOpacity={0.14}
        stroke="var(--site-accent)"
        strokeOpacity={0.65}
        strokeWidth={1}
      />
      <path
        d="M 164 22 L 169 26.5 L 178 17.5"
        fill="none"
        stroke="var(--site-accent)"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1={186}
        y1={22}
        x2={234}
        y2={22}
        stroke="var(--site-accent)"
        strokeOpacity={0.8}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}
