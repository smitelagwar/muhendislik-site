"use client";

import { memo } from "react";
import { ChevronLeft } from "lucide-react";
import type { EdgeSwipeVisualState } from "@/lib/ingilizce/edge-swipe";
import { cn } from "@/lib/utils";

/**
 * Sol kenardan sağa kaydırarak geri dönme sırasında görünen zarif native yön göstergesi.
 * GPU-only (`transform` + `opacity`), pointer-events kapalı.
 */
export const EdgeSwipeIndicator = memo(function EdgeSwipeIndicator({
  state,
}: {
  state: EdgeSwipeVisualState;
}) {
  if (!state.active) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="edge-swipe-indicator"
      className="pointer-events-none fixed top-1/2 left-0 z-50 -translate-y-1/2"
      style={{
        transform: `translate3d(${Math.round(state.offsetX - 18)}px, -50%, 0) scale(${(0.75 + state.progress * 0.25).toFixed(3)})`,
        opacity: Math.min(1, state.progress * 1.15),
      }}
    >
      <div
        className={cn(
          "flex h-11 w-11 items-center justify-center rounded-full border shadow-lg transition-colors duration-150",
          state.ready
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border/80 bg-background/90 text-foreground"
        )}
      >
        <ChevronLeft className="h-5 w-5" strokeWidth={2.3} />
      </div>
    </div>
  );
});
