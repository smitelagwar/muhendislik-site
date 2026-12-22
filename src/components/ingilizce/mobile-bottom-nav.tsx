"use client";

import { memo } from "react";
import {
  BookOpen,
  GraduationCap,
  Headphones,
  LayoutGrid,
  SlidersHorizontal,
} from "lucide-react";
import { getMobileBottomTabIndex } from "@/lib/ingilizce/navigation-motion";
import type { MobileBottomTabId } from "@/lib/ingilizce/resume-deck";
import { cn } from "@/lib/utils";

export interface MobileBottomNavProps {
  visible: boolean;
  activeTab: MobileBottomTabId;
  onSelectTab: (tab: MobileBottomTabId) => void;
}

const TABS: readonly {
  id: MobileBottomTabId;
  label: string;
  Icon: typeof LayoutGrid;
}[] = [
  { id: "cards", label: "Anasayfa", Icon: LayoutGrid },
  { id: "grammar", label: "Gramer", Icon: GraduationCap },
  { id: "audio-quiz", label: "Duy ve Seç", Icon: Headphones },
  { id: "list", label: "Sözlük", Icon: BookOpen },
  { id: "settings", label: "Ayarlar", Icon: SlidersHorizontal },
];

export const MobileBottomNav = memo(function MobileBottomNav({
  visible,
  activeTab,
  onSelectTab,
}: MobileBottomNavProps) {
  const activeIndex = getMobileBottomTabIndex(activeTab);

  return (
    <nav
      aria-label="Ana gezinme"
      aria-hidden={!visible || undefined}
      data-testid="mobile-bottom-nav"
      data-visible={visible ? "true" : "false"}
      className={cn(
        "mobile-tab-bar pb-safe fixed inset-x-0 bottom-0 z-40 transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden",
        visible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "translate-y-full opacity-0 pointer-events-none"
      )}
    >
      <div className="relative mx-auto grid h-[58px] max-w-[560px] grid-cols-5 items-stretch px-1.5">
        {/* Pure GPU-composited sliding active indicator (zero FLIP layout measurement) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-1.5 left-1.5 h-[2px] overflow-hidden"
        >
          <span
            style={{
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
            className="flex h-full w-1/5 justify-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <span className="h-full w-8 rounded-full bg-foreground" />
          </span>
        </span>

        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              tabIndex={visible ? 0 : -1}
              data-testid={`mobile-tab-${id}`}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              onClick={() => onSelectTab(id)}
              className={cn(
                "relative flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 transition-[transform,color] duration-150 ease-out active:scale-[0.94] touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon
                className="h-[19px] w-[19px]"
                strokeWidth={active ? 2.2 : 1.75}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "text-[10.5px] leading-none tracking-tight whitespace-nowrap",
                  active ? "font-semibold" : "font-medium"
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
