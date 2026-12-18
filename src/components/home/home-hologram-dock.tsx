"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ChevronDown, ChevronUp } from "lucide-react";
import { requestHomeHologramActivation } from "@/lib/home/home-atmosphere-store";

const LazyDockPanel = dynamic(
  () => import("@/components/home/home-hologram-dock-panel").then((mod) => mod.HomeHologramDockPanel),
  { ssr: false, loading: () => null },
);

/** Alt-orta açılır/kapanır hologram ayar düğmesi; panel yalnızca açıldığında yüklenir. */
export function HomeHologramDock() {
  const [dockExpanded, setDockExpanded] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col items-center px-3 sm:bottom-4 sm:px-4">
      {dockExpanded && <LazyDockPanel />}

      <button
        type="button"
        onClick={() =>
          setDockExpanded((prev) => {
            if (!prev) requestHomeHologramActivation();
            return !prev;
          })
        }
        aria-expanded={dockExpanded}
        data-testid="hologram-dock-toggle"
        className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--hp-border-subtle)] bg-[var(--hp-bg-dock)] px-3.5 py-1.5 text-[11px] font-medium text-[var(--hp-ink-secondary)] shadow-lg lg:backdrop-blur-md transition-colors hover:border-[var(--hp-accent-border)] hover:text-[var(--hp-ink-primary)] cursor-pointer lg:min-h-0 lg:px-3 lg:py-1"
      >
        {dockExpanded ? (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hologram ayarlarını gizle</span>
          </>
        ) : (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hologram ayarlarını aç</span>
          </>
        )}
      </button>
    </div>
  );
}
