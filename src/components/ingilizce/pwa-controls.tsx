"use client";

import { useState } from "react";
import { Download, Share, WifiOff } from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "@/lib/ingilizce/pwa";
import { cn } from "@/lib/utils";

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-banner"
      className="shrink-0 border-b border-amber-500/30 bg-amber-500/15 px-3 py-1.5 pt-[calc(0.375rem+env(safe-area-inset-top))] text-center text-xs font-medium text-amber-900 md:backdrop-blur-md dark:text-amber-200"
    >
      <div className="inline-flex items-center justify-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Çevrimdışı mod · Yerel sözlük ve sesler aktif</span>
      </div>
    </div>
  );
}

export interface PWAInstallButtonProps {
  variant?: "full" | "compact";
  className?: string;
}

export function PWAInstallButton({
  variant = "full",
  className,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => {
          void install();
        }}
        className={cn(
          variant === "compact"
            ? "glass-control inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-foreground hover:text-amber-700 dark:hover:text-amber-300"
            : "flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-amber-500/50 bg-amber-500/14 px-4 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-500/20 active:scale-[0.985] dark:text-amber-200",
          className
        )}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{variant === "compact" ? "Yükle" : "Uygulamayı cihaza yükle (Çevrimdışı)"}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-ios-install-btn"
          onClick={() => setShowIOSGuide(true)}
          className={cn(
            variant === "compact"
              ? "glass-control inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium text-foreground"
              : "glass-control flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-sm font-medium text-foreground active:scale-[0.985]",
            className
          )}
        >
          <Share className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{variant === "compact" ? "Ana Ekrana Ekle" : "iPhone / iPad Ana Ekrana Ekle"}</span>
        </button>

        {showIOSGuide ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="iPhone veya iPad kurulum rehberi"
            className="fixed inset-0 z-[140] flex items-center justify-center bg-black/55 p-4 md:bg-black/50 md:backdrop-blur-xs"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="glass-sheet w-full max-w-sm rounded-[26px] p-5 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h3 className="text-base font-semibold text-foreground">
                Ana Ekrana Ekle (iOS)
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                1. Safari alt çubuğundaki{" "}
                <strong className="text-foreground">Paylaş</strong> simgesine dokun.
                <br />
                2. Aşağı kaydırıp{" "}
                <strong className="text-foreground">Ana Ekrana Ekle</strong>{" "}
                seçeneğine dokun.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="glass-control mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-medium text-foreground"
              >
                Tamam
              </button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return null;
}

