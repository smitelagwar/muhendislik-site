"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import { SiteLogoutButton } from "./site-logout-button";

interface ClientSessionInfo {
  authenticated: boolean;
  username: string;
  role: "admin" | "user";
  ephemeral: boolean;
  singleUse: boolean;
}

let cachedSessionPromise: Promise<ClientSessionInfo | null> | null = null;

function fetchClientSession(): Promise<ClientSessionInfo | null> {
  if (!cachedSessionPromise) {
    cachedSessionPromise = fetch("/api/site-auth/oturum", { cache: "no-store" })
      .then(async (res): Promise<ClientSessionInfo | null> => {
        if (!res.ok) return null;
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: { username?: string; role?: "admin" | "user" };
          ephemeral?: boolean;
          singleUse?: boolean;
        };
        if (!data.authenticated || !data.user?.username) return null;
        return {
          authenticated: true,
          username: data.user.username,
          role: data.user.role === "admin" ? "admin" : "user",
          ephemeral: Boolean(data.ephemeral),
          singleUse: Boolean(data.singleUse),
        };
      })
      .catch((): null => null);
  }
  return cachedSessionPromise!;
}

interface SiteSessionControlsProps {
  variant?: "home" | "home-menu" | "navbar" | "menu";
  onNavigate?: () => void;
}

/**
 * Aktif kullanıcı rolüne göre üst bar / menü kontrolleri:
 * - admin: Ayarlar (/ayarlar) + Çıkış
 * - hsyn / hsyn1 / geçici hesaplar: "Geçici oturum" rozeti + Çıkış (Ayarlar gizli)
 */
export function SiteSessionControls({
  variant = "navbar",
  onNavigate,
}: SiteSessionControlsProps) {
  const [info, setInfo] = useState<ClientSessionInfo | null>(null);

  useEffect(() => {
    let active = true;
    void fetchClientSession().then((result) => {
      if (active) setInfo(result);
    });
    return () => {
      active = false;
    };
  }, []);

  if (variant === "home-menu") {
    return (
      <div className="space-y-2">
        {info?.role === "admin" ? (
          <Link
            href="/ayarlar"
            prefetch={false}
            onClick={onNavigate}
            data-testid="site-admin-settings-link"
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md border border-[var(--arch-rule)] bg-[var(--arch-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--arch-ink)] transition-colors hover:border-[var(--arch-blueprint)] hover:text-[var(--arch-blueprint)]"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>Yönetici Ayarları</span>
          </Link>
        ) : info?.ephemeral ? (
          <div
            data-testid="ephemeral-session-badge"
            className="flex items-center justify-between rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-800"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {info.singleUse ? `Tek Kullanımlık · ${info.username}` : `Geçici · ${info.username}`}
            </span>
            <span className="font-mono text-[10px] uppercase opacity-80">Çıkışta silinir</span>
          </div>
        ) : null}

        <SiteLogoutButton
          variant="menu"
          className="border-[var(--arch-rule)] bg-[var(--arch-surface)] text-[var(--arch-ink)]"
        />
      </div>
    );
  }

  if (variant === "menu") {
    return (
      <div className="space-y-2">
        {info?.role === "admin" ? (
          <Link
            href="/ayarlar"
            prefetch={false}
            onClick={onNavigate}
            data-testid="site-admin-settings-link"
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-md border border-border/80 bg-card/80 px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-amber-500/40 hover:text-amber-600 dark:hover:text-amber-400"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            <span>Yönetici Ayarları</span>
          </Link>
        ) : info?.ephemeral ? (
          <div
            data-testid="ephemeral-session-badge"
            className="flex items-center justify-between rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {info.singleUse ? `Tek Kullanımlık · ${info.username}` : `Geçici · ${info.username}`}
            </span>
            <span className="font-mono text-[10px] uppercase opacity-80">Çıkışta silinir</span>
          </div>
        ) : null}

        <SiteLogoutButton variant="menu" />
      </div>
    );
  }

  if (variant === "home") {
    return (
      <>
        {info?.role === "admin" ? (
          <Link
            href="/ayarlar"
            prefetch={false}
            data-testid="site-admin-settings-link"
            aria-label="Yönetici Ayarları"
            title="Yönetici Ayarları"
            className="hidden h-10 items-center gap-1.5 rounded-md border border-[var(--arch-rule)] bg-[var(--arch-surface)]/75 px-3 text-xs font-medium text-[var(--arch-ink)]/85 transition-all duration-200 hover:border-[var(--arch-blueprint)]/50 hover:bg-[var(--arch-surface)] hover:text-[var(--arch-blueprint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--arch-blueprint)] sm:inline-flex whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Ayarlar</span>
          </Link>
        ) : info?.ephemeral ? (
          <span
            data-testid="ephemeral-session-badge"
            title="Geçici oturum: Tarayıcı kapanınca otomatik çıkış yapılır"
            className="hidden h-10 items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 font-mono text-[11px] font-medium text-amber-800 sm:inline-flex whitespace-nowrap"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            <span>{info.singleUse ? `1× ${info.username}` : info.username}</span>
          </span>
        ) : null}

        <SiteLogoutButton variant="home" className="hidden sm:inline-flex" />
      </>
    );
  }

  // variant === "navbar" (iç sayfalar)
  return (
    <div className="hidden items-center gap-2 sm:flex">
      {info?.role === "admin" ? (
        <Link
          href="/ayarlar"
          prefetch={false}
          data-testid="site-admin-settings-link"
          aria-label="Yönetici Ayarları"
          title="Yönetici Ayarları"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card/80 text-muted-foreground transition-colors hover:border-amber-500/45 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : info?.ephemeral ? (
        <span
          data-testid="ephemeral-session-badge"
          title="Geçici oturum: Tarayıcı kapanınca otomatik çıkış yapılır"
          className="inline-flex h-10 items-center gap-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          <span>{info.username}</span>
        </span>
      ) : null}

      <SiteLogoutButton variant="navbar" className="inline-flex" />
    </div>
  );
}
