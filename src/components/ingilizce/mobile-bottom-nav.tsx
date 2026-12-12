"use client";

import { memo } from "react";
import { AnimatePresence, m } from "motion/react";
import { BookOpen, Headphones, Layers, SlidersHorizontal } from "lucide-react";
import {
  EASE_OUT_EXPO,
  SPRING_BUTTON,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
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
  Icon: typeof Layers;
}[] = [
  { id: "cards", label: "Kartlar", Icon: Layers },
  { id: "audio-quiz", label: "Duy ve Seç", Icon: Headphones },
  { id: "list", label: "Sözlük", Icon: BookOpen },
  { id: "settings", label: "Ayarlar", Icon: SlidersHorizontal },
];

export const MobileBottomNav = memo(function MobileBottomNav({
  visible,
  activeTab,
  onSelectTab,
}: MobileBottomNavProps) {
  return (
    <AnimatePresence initial={false}>
      {visible ? (
        <m.nav
          key="mobile-bottom-nav"
          aria-label="Ana gezinme"
          data-testid="mobile-bottom-nav"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="mobile-tab-bar pb-safe fixed inset-x-0 bottom-0 z-40 lg:hidden"
        >
          <div className="mx-auto grid h-[58px] max-w-[560px] grid-cols-4 items-stretch px-2">
            {TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <m.button
                  key={id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING_BUTTON}
                  data-testid={`mobile-tab-${id}`}
                  aria-current={active ? "page" : undefined}
                  aria-label={label}
                  onClick={() => onSelectTab(id)}
                  className={cn(
                    "relative flex min-h-[48px] flex-col items-center justify-center gap-1 px-1 transition-colors touch-manipulation select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {active ? (
                    <m.span
                      layoutId="mobile-bottom-nav-indicator"
                      transition={SPRING_TAB}
                      className="absolute top-0 left-1/2 h-[2px] w-8 -translate-x-1/2 rounded-full bg-foreground"
                    />
                  ) : null}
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
                </m.button>
              );
            })}
          </div>
        </m.nav>
      ) : null}
    </AnimatePresence>
  );
});
