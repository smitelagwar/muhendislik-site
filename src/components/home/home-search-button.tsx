"use client";

import type { ReactNode } from "react";

interface HomeSearchButtonProps {
  ariaLabel: string;
  className: string;
  children: ReactNode;
}

/** Sunucu bileşeni içinden komut arama paletini açan minimal istemci düğmesi. */
export function HomeSearchButton({ ariaLabel, className, children }: HomeSearchButtonProps) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
      aria-label={ariaLabel}
      aria-haspopup="dialog"
      aria-controls="command-palette-dialog"
      className={className}
    >
      {children}
    </button>
  );
}
