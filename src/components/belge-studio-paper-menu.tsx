"use client";

import { useSyncExternalStore } from "react";
import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PAPER_THEMES = {
  white: { label: "Beyaz", paper: "#fff", ink: "#27272a", filter: "none" },
  sepia: { label: "Sepya", paper: "#f0ead4", ink: "#302418", filter: "sepia(1) saturate(1.2) brightness(.94)" },
  black: { label: "Siyah", paper: "#121212", ink: "#ededed", filter: "invert(.93)" },
} as const;

type PaperTheme = keyof typeof PAPER_THEMES;
const PAPER_THEME_KEY = "belge-preview-paper:v1";
let memoryTheme: PaperTheme = "white";

function isPaperTheme(value: string | null): value is PaperTheme {
  return value === "white" || value === "sepia" || value === "black";
}

function readPaperTheme(): PaperTheme {
  try {
    const value = window.localStorage.getItem(PAPER_THEME_KEY);
    return isPaperTheme(value) ? value : "white";
  } catch {
    return memoryTheme;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === PAPER_THEME_KEY || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(PAPER_THEME_KEY, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(PAPER_THEME_KEY, onChange);
  };
}

function setPaperTheme(value: string) {
  if (!isPaperTheme(value)) return;
  memoryTheme = value;
  try {
    window.localStorage.setItem(PAPER_THEME_KEY, value);
  } catch {
    // Keep the choice available for this session when storage is blocked.
  }
  window.dispatchEvent(new Event(PAPER_THEME_KEY));
}

export function useBelgeStudioPaperTheme() {
  const theme = useSyncExternalStore(subscribe, readPaperTheme, (): PaperTheme => "white");
  return { theme, filter: PAPER_THEMES[theme].filter };
}

function PaperSwatch({ theme }: { theme: PaperTheme }) {
  const { paper, ink } = PAPER_THEMES[theme];
  return (
    <span
      aria-hidden="true"
      className="inline-grid h-5 w-4 shrink-0 place-items-center rounded-[4px] border border-black/15 text-[9px] font-bold shadow-sm ring-1 ring-white/20"
      style={{ backgroundColor: paper, color: ink }}
    >
      A
    </span>
  );
}

export function BelgeStudioPaperMenu({ theme, compact = false }: { theme: PaperTheme; compact?: boolean }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Kâğıt rengi: ${PAPER_THEMES[theme].label}`}
          title="Kâğıt rengini değiştir"
          data-testid="belge-preview-paper-trigger"
          className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 border border-border bg-background text-foreground transition-colors hover:border-amber-500/60 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 data-[state=open]:border-amber-500/70 ${compact ? "rounded-full" : "rounded-xl px-2.5"}`}
        >
          <PaperSwatch theme={theme} />
          {!compact && <span className="hidden text-xs font-semibold xl:inline">Kâğıt</span>}
          <ChevronDown aria-hidden="true" className="size-3 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-40 rounded-xl border-border p-1.5 shadow-xl">
        <DropdownMenuLabel className="px-2 py-1.5 text-xs text-muted-foreground">Kâğıt rengi</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={setPaperTheme}>
          {(Object.keys(PAPER_THEMES) as PaperTheme[]).map((option) => (
            <DropdownMenuRadioItem
              key={option}
              value={option}
              className="min-h-11 cursor-pointer rounded-lg text-xs font-medium data-[state=checked]:bg-amber-500/10"
            >
              <PaperSwatch theme={option} />
              {PAPER_THEMES[option].label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
