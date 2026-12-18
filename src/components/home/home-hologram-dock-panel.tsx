"use client";

import { Sparkles } from "lucide-react";
import {
  requestHomeHologramActivation,
  setHomeAtmosphere,
  setHomeSubject,
  toggleHomeStageLight,
  useHomeAtmosphere,
  useHomeHologramCanManualActivate,
  useHomeStageLight,
  useHomeSubject,
} from "@/lib/home/home-atmosphere-store";
import type { HologramAtmosphere, HologramSubject } from "@/lib/home/hologram-engine";

const SUBJECT_OPTIONS: Array<{ id: HologramSubject; label: string; shortLabel: string }> = [
  { id: "building", label: "Yapı", shortLabel: "Yapı" },
  { id: "bust", label: "Filozof", shortLabel: "Filozof" },
  { id: "mosque", label: "Sultanahmet Camii", shortLabel: "Sultanahmet" },
];

const THEME_SWATCHES: Array<{
  id: HologramAtmosphere;
  ariaLabel: string;
  swatchBg: string;
  swatchBorder: string;
}> = [
  {
    id: "obsidian",
    ariaLabel: "Koyu tema",
    swatchBg: "linear-gradient(135deg, #242830 0%, #0B0C0E 100%)",
    swatchBorder: "rgba(242, 239, 233, 0.38)",
  },
  {
    id: "crimson",
    ariaLabel: "Kızıl tema",
    swatchBg: "linear-gradient(135deg, #C83214 0%, #6B0F04 100%)",
    swatchBorder: "rgba(255, 230, 210, 0.45)",
  },
  {
    id: "alabaster",
    ariaLabel: "Açık tema",
    swatchBg: "linear-gradient(135deg, #FFFFFF 0%, #E7E3D9 100%)",
    swatchBorder: "rgba(15, 23, 42, 0.35)",
  },
];

/** Yalnızca kontrol çubuğu genişletildiğinde yüklenen model/tema/sahne ışığı paneli. */
export function HomeHologramDockPanel() {
  const subject = useHomeSubject();
  const atmosphere = useHomeAtmosphere();
  const stageLightEnabled = useHomeStageLight();
  const canManualActivate = useHomeHologramCanManualActivate();

  return (
    <div
      role="region"
      aria-label="Hologram kontrol çubuğu"
      data-testid="hologram-control-panel"
      className="pointer-events-auto mb-2 flex w-full max-w-[360px] flex-col gap-2.5 rounded-xl border border-[var(--hp-border-strong)] bg-[var(--hp-bg-dock)] p-2.5 shadow-2xl lg:mb-2 lg:w-auto lg:max-w-none lg:flex-row lg:flex-wrap lg:items-center lg:justify-center lg:gap-3 lg:rounded-lg lg:px-3.5 lg:py-2 lg:backdrop-blur-md"
    >
      {/* Model seçici: Yapı · Filozof · Sultanahmet Camii */}
      <div
        role="group"
        aria-label="Hologram modeli"
        className="flex items-center gap-1 rounded-md bg-[var(--hp-bg-dock-inner)] p-1"
      >
        {SUBJECT_OPTIONS.map((opt) => {
          const active = subject === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                requestHomeHologramActivation();
                setHomeSubject(opt.id);
              }}
              aria-pressed={active}
              className={`min-h-[38px] flex-1 rounded px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer lg:min-h-0 lg:flex-none lg:px-2.5 lg:py-1 lg:text-xs ${
                active
                  ? "bg-[var(--hp-accent)] text-[var(--hp-accent-ink)]"
                  : "text-[var(--hp-ink-secondary)] hover:text-[var(--hp-ink-primary)]"
              }`}
            >
              <span className="sm:hidden">{opt.shortLabel}</span>
              <span className="hidden sm:inline">{opt.label}</span>
            </button>
          );
        })}
      </div>

      <span aria-hidden="true" className="hidden h-4 w-px bg-[var(--hp-border-subtle)] lg:block" />

      <div className="flex items-center justify-between gap-2 lg:contents">
        {/* 3 renkli tema paleti */}
        <div
          role="group"
          aria-label="Tema renk paleti"
          className="flex items-center gap-1 rounded-md bg-[var(--hp-bg-dock-inner)] px-1.5 py-1 lg:gap-2 lg:px-2.5 lg:py-1.5"
        >
          {THEME_SWATCHES.map((swatch) => {
            const active = atmosphere === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => setHomeAtmosphere(swatch.id)}
                aria-label={swatch.ariaLabel}
                aria-pressed={active}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md cursor-pointer lg:h-auto lg:w-auto"
              >
                <span
                  className={`block h-5 w-5 rounded-full border transition-transform ${
                    active
                      ? "scale-110 ring-2 ring-[var(--hp-accent)] ring-offset-2 ring-offset-[var(--hp-bg-dock-inner)]"
                      : "opacity-80 hover:opacity-100 hover:scale-105"
                  }`}
                  style={{
                    background: swatch.swatchBg,
                    borderColor: swatch.swatchBorder,
                  }}
                />
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="hidden h-4 w-px bg-[var(--hp-border-subtle)] lg:block" />

        {/* Sahne ışığı anahtarı */}
        <button
          type="button"
          onClick={() => toggleHomeStageLight()}
          aria-pressed={stageLightEnabled}
          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer lg:min-h-0 lg:px-2.5 lg:py-1 lg:text-xs ${
            stageLightEnabled
              ? "border-[var(--hp-accent-border)] bg-[var(--hp-accent-soft)] text-[var(--hp-ink-primary)]"
              : "border-[var(--hp-border-subtle)] bg-[var(--hp-bg-dock-inner)] text-[var(--hp-ink-secondary)] hover:text-[var(--hp-ink-primary)]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--hp-accent)]" aria-hidden="true" />
          <span>Sahne ışığı</span>
          <span
            aria-hidden="true"
            className={`ml-0.5 inline-block h-1.5 w-1.5 rounded-full ${
              stageLightEnabled ? "bg-[var(--hp-accent)]" : "bg-[var(--hp-ink-muted)]/45"
            }`}
          />
        </button>

        {canManualActivate && (
          <button
            type="button"
            data-testid="hologram-activate-btn"
            onClick={() => requestHomeHologramActivation()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--hp-accent-border)] bg-[var(--hp-accent-soft)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--hp-ink-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:bg-[var(--hp-accent)] hover:text-[var(--hp-accent-ink)] lg:min-h-0 lg:py-1 lg:text-xs"
          >
            Etkileşimli görünümü aç
          </button>
        )}
      </div>
    </div>
  );
}
