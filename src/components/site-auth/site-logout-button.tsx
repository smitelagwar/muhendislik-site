"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { performSiteLogout } from "./site-auth-sync";

interface SiteLogoutButtonProps {
  variant?: "navbar" | "home" | "menu";
  className?: string;
}

export function SiteLogoutButton({
  variant = "navbar",
  className = "",
}: SiteLogoutButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    await performSiteLogout();
  };

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        data-testid="site-logout-button"
        className={`flex min-h-[44px] w-full items-center justify-between rounded-md border border-border/80 bg-card/80 px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-60 cursor-pointer ${className}`}
      >
        <span className="inline-flex items-center gap-2.5">
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{busy ? "Çıkış yapılıyor…" : "Oturumu Kapat"}</span>
        </span>
      </button>
    );
  }

  if (variant === "home") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        data-testid="site-logout-button"
        aria-label="Oturumu kapat"
        title="Oturumu kapat"
        className={`h-10 items-center justify-center gap-1.5 rounded-md border border-[var(--arch-rule)] bg-transparent px-3 text-xs font-medium text-[var(--arch-ink-muted)] transition-all duration-200 hover:border-[var(--arch-ink)]/30 hover:bg-[var(--arch-surface)] hover:text-[var(--arch-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--arch-blueprint)] disabled:opacity-60 cursor-pointer ${className || "inline-flex"}`}
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Çıkış</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      data-testid="site-logout-button"
      aria-label="Oturumu kapat"
      title="Oturumu kapat"
      className={`h-10 w-10 items-center justify-center rounded-md border border-border bg-card/80 text-muted-foreground transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-60 cursor-pointer ${className || "inline-flex"}`}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <LogOut className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
