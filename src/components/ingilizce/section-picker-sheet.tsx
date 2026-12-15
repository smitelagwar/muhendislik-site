"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, m, useDragControls } from "motion/react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_SHEET,
} from "@/lib/ingilizce/motion-presets";

export interface SectionPickerOption {
  value: string;
  label: string;
  subtitle?: string;
  count?: number;
}

interface SectionPickerSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  options: readonly SectionPickerOption[];
  selectedValue: string;
  layout?: "list" | "grid";
  hapticsEnabled?: boolean;
  onSelect: (value: string) => void;
  onClose: () => void;
  testId?: string;
}

const numberFmt = new Intl.NumberFormat("tr-TR");

export function SectionPickerSheet({
  open,
  title,
  subtitle,
  options,
  selectedValue,
  layout = "list",
  hapticsEnabled = true,
  onSelect,
  onClose,
  testId = "section-picker-sheet",
}: SectionPickerSheetProps) {
  const dragControls = useDragControls();
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      activeItemRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant" as ScrollBehavior,
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <m.div
          key="section-picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 sm:items-center sm:p-4 md:bg-black/55 md:backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <m.div
            key="section-picker-panel"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            data-testid={testId}
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.48 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 460) {
                onClose();
              }
            }}
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: 18,
              scale: 0.985,
              transition: { duration: 0.16, ease: EASE_OUT_EXPO },
            }}
            transition={SPRING_SHEET}
            className="glass-sheet pb-safe flex max-h-[82dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[28px] sm:max-h-[76dvh] sm:rounded-[28px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag pill */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex touch-none justify-center pt-2.5 pb-1 sm:hidden"
            >
              <div className="h-1 w-10 rounded-full bg-foreground/20" />
            </div>

            {/* Header */}
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 px-4 py-3 sm:px-5"
            >
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {subtitle}
                  </p>
                ) : null}
              </div>
              <m.button
                type="button"
                whileTap={{ scale: 0.9 }}
                transition={SPRING_BUTTON}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onClose}
                aria-label="Seçiciyi kapat"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </m.button>
            </div>

            {/* Options body */}
            <div className="app-scroll flex-1 overflow-y-auto px-4 py-3 sm:px-5">
              {layout === "grid" ? (
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
                  {options.map((option) => {
                    const isSelected = option.value === selectedValue;
                    return (
                      <button
                        key={option.value}
                        ref={isSelected ? activeItemRef : undefined}
                        type="button"
                        data-testid={`section-picker-option-${option.value}`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          triggerHaptic("tap", hapticsEnabled);
                          onSelect(option.value);
                          onClose();
                        }}
                        className={cn(
                          "flex min-h-[46px] items-center justify-center rounded-xl border text-sm font-semibold transition-colors active:scale-[0.96] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          isSelected
                            ? "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:border-amber-400/55 dark:bg-amber-400/16 dark:text-amber-200"
                            : "border-border/75 bg-background/60 text-foreground hover:bg-foreground/[0.05]"
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {options.map((option) => {
                    const isSelected = option.value === selectedValue;
                    return (
                      <button
                        key={option.value}
                        ref={isSelected ? activeItemRef : undefined}
                        type="button"
                        data-testid={`section-picker-option-${option.value}`}
                        aria-pressed={isSelected}
                        onClick={() => {
                          triggerHaptic("tap", hapticsEnabled);
                          onSelect(option.value);
                          onClose();
                        }}
                        className={cn(
                          "flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.99] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          isSelected
                            ? "border-amber-500/55 bg-amber-500/12 text-foreground dark:border-amber-400/50 dark:bg-amber-400/14"
                            : "border-border/70 bg-background/55 text-foreground hover:bg-foreground/[0.04]"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-foreground">
                            {option.label}
                          </div>
                          {option.subtitle ? (
                            <div className="mt-0.5 truncate text-xs text-muted-foreground">
                              {option.subtitle}
                            </div>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {typeof option.count === "number" ? (
                            <span className="font-mono text-xs text-muted-foreground tabular-nums">
                              {numberFmt.format(option.count)}
                            </span>
                          ) : null}
                          {isSelected ? (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/18 text-amber-700 dark:text-amber-300">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}

