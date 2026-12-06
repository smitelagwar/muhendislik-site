"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { getDeckMeta, getDeckSections } from "@/lib/ingilizce/deck";
import type {
  DeckId,
  EnglishSettings,
  LexiconBundle,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";

export interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  bundle: LexiconBundle | null;
  activeDeck: DeckId | null;
  settings: EnglishSettings;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onJumpToSection: (section: string) => void;
  onRestartDeck: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onCopyUnknown: () => void;
  onResetAll: () => void;
}

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  testId: string;
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  testId,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] w-full items-center justify-between gap-4 py-2 text-left"
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description ? (
          <div className="text-xs text-muted-foreground">{description}</div>
        ) : null}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
          checked ? "bg-amber-600 dark:bg-amber-500" : "bg-border"
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform",
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          )}
        />
      </span>
    </button>
  );
}

export function SettingsSheet(props: SettingsSheetProps) {
  if (!props.open) return null;
  return <SettingsSheetContent {...props} />;
}

function SettingsSheetContent({
  onClose,
  bundle,
  activeDeck,
  settings,
  onUpdateSettings,
  onJumpToSection,
  onRestartDeck,
  onExportJson,
  onImportJsonFile,
  onCopyUnknown,
  onResetAll,
}: SettingsSheetProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const deckSections =
    bundle && activeDeck && activeDeck !== "WEAK"
      ? getDeckSections(bundle, activeDeck)
      : [];
  const isCefrDeck =
    activeDeck !== null &&
    activeDeck !== "WEAK" &&
    activeDeck !== "PV" &&
    activeDeck !== "GK" &&
    activeDeck !== "ED";
  const deckMeta = activeDeck ? getDeckMeta(activeDeck) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 md:items-stretch md:justify-end"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ayarlar"
        data-testid="settings-sheet"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-border bg-card shadow-lg md:h-full md:max-h-none md:w-[380px] md:rounded-none md:border-t-0 md:border-l"
      >
        {/* Başlık */}
        <div className="flex h-13 shrink-0 items-center justify-between border-b border-border/70 px-4">
          <h2 className="text-base font-semibold text-foreground">Ayarlar</h2>
          <button
            type="button"
            data-testid="settings-close-btn"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* İçerik */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain px-5 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Ses */}
          <section className="space-y-3">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Ses
            </h3>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">Aksan</span>
              <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ accent: "en-US" })}
                  aria-pressed={settings.accent === "en-US"}
                  className={cn(
                    "min-h-[36px] min-w-[48px] rounded-lg px-3 font-medium transition-colors",
                    settings.accent === "en-US"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  US
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ accent: "en-GB" })}
                  aria-pressed={settings.accent === "en-GB"}
                  className={cn(
                    "min-h-[36px] min-w-[48px] rounded-lg px-3 font-medium transition-colors",
                    settings.accent === "en-GB"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  UK
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">Hız</span>
              <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ rate: 0.75 })}
                  aria-pressed={settings.rate === 0.75}
                  className={cn(
                    "min-h-[36px] min-w-[54px] rounded-lg px-3 font-medium transition-colors",
                    settings.rate === 0.75
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  0.75×
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ rate: 1 })}
                  aria-pressed={settings.rate === 1}
                  className={cn(
                    "min-h-[36px] min-w-[54px] rounded-lg px-3 font-medium transition-colors",
                    settings.rate === 1
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  1×
                </button>
              </div>
            </div>

            <ToggleRow
              label="Otomatik seslendir"
              description="Kart gelince kelimeyi okur"
              checked={settings.autoSpeak}
              onChange={(autoSpeak) => onUpdateSettings({ autoSpeak })}
              testId="setting-auto-speak"
            />
          </section>

          {/* Çalışma */}
          <section className="divide-y divide-border/60 border-t border-border/70 pt-4">
            <ToggleRow
              label="Anlamı hemen göster"
              description="Kart doğrudan açık gelir"
              checked={settings.revealImmediate}
              onChange={(revealImmediate) =>
                onUpdateSettings({ revealImmediate })
              }
              testId="setting-reveal-immediate"
            />
            <ToggleRow
              label="Bildiklerimi atla"
              description="Sırada biliyorum işaretli kartları gösterme"
              checked={settings.skipKnown}
              onChange={(skipKnown) => onUpdateSettings({ skipKnown })}
              testId="setting-skip-known"
            />
          </section>

          {/* Aktif deste işlemleri (yalnız bir deste açıkken görünür) */}
          {activeDeck && deckMeta ? (
            <section className="space-y-3 border-t border-border/70 pt-4">
              <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {deckMeta.label}
              </h3>

              {deckSections.length > 0 ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-section-jump"
                    className="block text-sm text-foreground"
                  >
                    {isCefrDeck ? "Harfe atla" : "Bölüme atla"}
                  </label>
                  <select
                    id="settings-section-jump"
                    data-testid="setting-section-jump"
                    defaultValue=""
                    onChange={(event) => {
                      const val = event.target.value;
                      if (!val) return;
                      onJumpToSection(val);
                      event.target.value = "";
                      onClose();
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-500"
                  >
                    <option value="">
                      {isCefrDeck ? "Harf seçin..." : "Bölüm seçin..."}
                    </option>
                    {deckSections.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <button
                type="button"
                data-testid="setting-restart-deck"
                onClick={() => {
                  onRestartDeck();
                  onClose();
                }}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/70"
              >
                Bu destede baştan başla
              </button>
            </section>
          ) : null}

          {/* Yedek */}
          <section className="space-y-2.5 border-t border-border/70 pt-4">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Yedek
            </h3>

            <button
              type="button"
              data-testid="setting-export-json"
              onClick={onExportJson}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/70"
            >
              JSON indir
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onImportJsonFile(file);
                }
                event.target.value = "";
              }}
            />
            <button
              type="button"
              data-testid="setting-import-json"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/70"
            >
              JSON yükle (birleştir)
            </button>

            <button
              type="button"
              data-testid="setting-copy-unknown"
              onClick={onCopyUnknown}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted/70"
            >
              Bilmediklerimi kopyala
            </button>
          </section>

          {/* Tüm ilerlemeyi sıfırla (iki adımlı onay) */}
          <section className="border-t border-border/70 pt-4">
            {!confirmReset ? (
              <button
                type="button"
                data-testid="setting-reset-all"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-rose-300/70 bg-background px-4 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-500/35 dark:text-rose-400 dark:hover:bg-rose-950/35"
              >
                Tüm ilerlemeyi sıfırla
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-rose-300/80 p-3 dark:border-rose-500/40">
                <p className="text-xs text-muted-foreground">
                  Tüm işaretlemeler ve deste konumları silinecek. Emin misiniz?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    data-testid="setting-reset-confirm"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-rose-600 px-3 text-sm font-medium text-white hover:bg-rose-700"
                  >
                    Evet, sıfırla
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted/70"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Kaynak bilgisi */}
          <p className="pt-2 text-center text-xs text-muted-foreground/80">
            CEFR-J v1.6 ve Octanove C1/C2 (CC BY-SA 4.0)
          </p>
        </div>
      </div>
    </div>
  );
}
