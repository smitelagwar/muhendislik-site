"use client";

import { memo, useEffect, useRef } from "react";
import { m } from "framer-motion";
import { ChevronRight, CornerUpLeft } from "lucide-react";
import { EASE_OUT_EXPO, SPRING_BUTTON } from "@/lib/ingilizce/motion-presets";
import type { NetworkTrailState } from "@/lib/ingilizce/word-network";
import { cn } from "@/lib/utils";

export interface NetworkBreadcrumbBarProps {
  trail: NetworkTrailState;
  /** Başlangıç kartının deste/sıra ipucu (ör. "B2 #148") */
  anchorBadge?: string;
  onJumpToAnchor: () => void;
  onJumpToIndex: (stackIndex: number) => void;
  className?: string;
}

/**
 * Kelime ağı keşif geçmişi şeridi:
 * En solda her zaman "kalınan yer" (anchor) durur; ara adımlara tek dokunuşla
 * geri sarılabilir veya en baştaki karta doğrudan dönülebilir.
 */
export const NetworkBreadcrumbBar = memo(function NetworkBreadcrumbBar({
  trail,
  anchorBadge,
  onJumpToAnchor,
  onJumpToIndex,
  className,
}: NetworkBreadcrumbBarProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const currentCrumbRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const node = currentCrumbRef.current;
    if (!node) return;
    if (typeof node.scrollIntoView === "function") {
      node.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "end",
      });
    }
  }, [trail.stack.length, trail.anchor.id]);

  return (
    <m.nav
      aria-label="Kelime ağı gezinme geçmişi"
      data-testid="network-breadcrumb-bar"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
      className={cn("w-full min-w-0", className)}
    >
      <div
        ref={scrollContainerRef}
        className="app-scroll flex items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none]"
      >
        <m.button
          type="button"
          whileTap={{ scale: 0.96 }}
          transition={SPRING_BUTTON}
          data-testid="network-crumb-anchor"
          onClick={onJumpToAnchor}
          title={`Kalınan karta dön: ${trail.anchor.w}`}
          className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/12 px-2.5 text-[12px] font-medium whitespace-nowrap text-amber-900 transition-colors hover:bg-amber-500/20 dark:border-amber-400/35 dark:bg-amber-400/14 dark:text-amber-200 dark:hover:bg-amber-400/22 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <CornerUpLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="max-w-[140px] truncate">{trail.anchor.w}</span>
          {anchorBadge ? (
            <span className="font-mono text-[10.5px] tabular-nums opacity-75">
              {anchorBadge}
            </span>
          ) : null}
        </m.button>

        {trail.stack.map((node, index) => {
          const isCurrent = index === trail.stack.length - 1;
          return (
            <div
              key={`${node.item.id}-${index}`}
              className="flex shrink-0 items-center gap-1"
            >
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground/55"
                aria-hidden="true"
              />
              {isCurrent ? (
                <span
                  ref={currentCrumbRef}
                  aria-current="step"
                  data-testid="network-crumb-current"
                  className="inline-flex min-h-[34px] max-w-[160px] shrink-0 items-center truncate rounded-xl bg-foreground/[0.06] px-2.5 text-[12px] font-semibold whitespace-nowrap text-foreground dark:bg-white/[0.1]"
                >
                  {node.item.w}
                </span>
              ) : (
                <button
                  type="button"
                  data-testid="network-crumb-step"
                  onClick={() => onJumpToIndex(index)}
                  className="inline-flex min-h-[34px] max-w-[140px] shrink-0 items-center truncate rounded-xl px-2 text-[12px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {node.item.w}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </m.nav>
  );
});
