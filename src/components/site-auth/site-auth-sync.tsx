"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  EPHEMERAL_IDLE_TIMEOUT_MS,
  EPHEMERAL_LAST_ACTIVE_STORAGE,
  EPHEMERAL_TAB_KEY_STORAGE,
  SITE_AUTH_BROADCAST_CHANNEL,
  SITE_AUTH_STORAGE_EVENT_KEY,
} from "@/lib/site-auth/constants";

function isGuestOrLoginRoute(pathname: string): boolean {
  return (
    pathname === "/giris" ||
    pathname === "/kayit" ||
    pathname.startsWith("/p/") ||
    pathname.startsWith("/b/") ||
    pathname.startsWith("/sanal-tur/katil")
  );
}

export function clearEphemeralClientMarkers(): void {
  try {
    window.sessionStorage.removeItem(EPHEMERAL_TAB_KEY_STORAGE);
    window.sessionStorage.removeItem(EPHEMERAL_LAST_ACTIVE_STORAGE);
  } catch {
    // Depolama kapalıysa yoksay
  }
}

export function markEphemeralTabSession(tabKey: string): void {
  try {
    window.sessionStorage.setItem(EPHEMERAL_TAB_KEY_STORAGE, tabKey);
    window.sessionStorage.setItem(EPHEMERAL_LAST_ACTIVE_STORAGE, String(Date.now()));
  } catch {
    // Depolama kapalıysa yoksay
  }
}

/**
 * Diğer açık sekmelere oturum kapandığını bildirir.
 */
export function broadcastSiteLogout(reason?: "session_ended" | "idle"): void {
  const payload = { type: "logout", reason: reason ?? null, at: Date.now() };
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(SITE_AUTH_BROADCAST_CHANNEL);
      channel.postMessage(payload);
      channel.close();
    }
  } catch {
    // BroadcastChannel desteklenmiyorsa localStorage yedeğine geç
  }
  try {
    window.localStorage.setItem(SITE_AUTH_STORAGE_EVENT_KEY, JSON.stringify(payload));
  } catch {
    // Depolama kapalıysa yoksay
  }
}

export async function performSiteLogout(reason?: "session_ended" | "idle"): Promise<void> {
  clearEphemeralClientMarkers();
  try {
    await fetch("/api/site-auth/cikis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
  } catch {
    // Ağ kesintisinde bile yerel yönlendirmeyi tamamla
  }
  broadcastSiteLogout(reason);
  const target = reason ? `/giris?reason=${reason}` : "/giris";
  window.location.replace(target);
}

interface SessionStatusResponse {
  authenticated?: boolean;
  ephemeral?: boolean;
  tabKey?: string | null;
}

/**
 * 1) Sekmeler arası çıkış senkronizasyonu (BroadcastChannel + storage)
 * 2) Başkasının bilgisayarındaki geçici hesaplar (hsyn, hsyn1 vb.) için:
 *    - Tarayıcı/sekme kapatılıp Chrome çerezleri geri yüklese bile sessionStorage
 *      tabKey uyuşmazlığında anında oturumu kapatıp /giris'e döndürür.
 *    - 25 dakika hareketsizlikte otomatik çıkış yapar.
 */
export function SiteAuthSync() {
  const pathname = usePathname();

  useEffect(() => {
    if (isGuestOrLoginRoute(pathname)) return;

    const redirectToLogin = (reason?: string | null) => {
      clearEphemeralClientMarkers();
      window.location.replace(reason ? `/giris?reason=${encodeURIComponent(reason)}` : "/giris");
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(SITE_AUTH_BROADCAST_CHANNEL);
        channel.onmessage = (event: MessageEvent<{ type?: string; reason?: string | null }>) => {
          if (event.data?.type === "logout") {
            redirectToLogin(event.data.reason);
          }
        };
      }
    } catch {
      channel = null;
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== SITE_AUTH_STORAGE_EVENT_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as { type?: string; reason?: string | null };
        if (parsed.type === "logout") {
          redirectToLogin(parsed.reason);
        }
      } catch {
        // Geçersiz payload yoksayılır
      }
    };

    window.addEventListener("storage", onStorage);

    // Geçici oturum (ephemeral) koruması: tarayıcı kapanış/geri yükleme & hareketsizlik denetimi
    let cancelled = false;
    let isEphemeralSession = false;
    let expectedTabKey: string | null = null;
    let idleInterval: number | null = null;
    let lastTouchWrite = 0;

    const touchActivity = () => {
      if (!isEphemeralSession) return;
      const now = Date.now();
      if (now - lastTouchWrite < 15000) return;
      lastTouchWrite = now;
      try {
        window.sessionStorage.setItem(EPHEMERAL_LAST_ACTIVE_STORAGE, String(now));
      } catch {
        // yoksay
      }
    };

    const verifyEphemeralGuard = () => {
      if (!isEphemeralSession || !expectedTabKey) return;
      try {
        const storedKey = window.sessionStorage.getItem(EPHEMERAL_TAB_KEY_STORAGE);
        if (storedKey !== expectedTabKey) {
          void performSiteLogout("session_ended");
          return;
        }
        const lastActiveRaw = window.sessionStorage.getItem(EPHEMERAL_LAST_ACTIVE_STORAGE);
        const lastActive = lastActiveRaw ? Number(lastActiveRaw) : Date.now();
        if (Number.isFinite(lastActive) && Date.now() - lastActive >= EPHEMERAL_IDLE_TIMEOUT_MS) {
          void performSiteLogout("idle");
        }
      } catch {
        void performSiteLogout("session_ended");
      }
    };

    const checkSession = async () => {
      try {
        const res = await fetch("/api/site-auth/oturum", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as SessionStatusResponse;
        if (cancelled) return;

        if (!data.authenticated) {
          redirectToLogin();
          return;
        }

        if (data.ephemeral && data.tabKey) {
          isEphemeralSession = true;
          expectedTabKey = data.tabKey;
          verifyEphemeralGuard();
          if (idleInterval === null) {
            idleInterval = window.setInterval(verifyEphemeralGuard, 30000);
          }
        }
      } catch {
        // Ağ kesintisinde mevcut sayfayı bozma
      }
    };

    void checkSession();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        if (isEphemeralSession) {
          verifyEphemeralGuard();
        }
        void checkSession();
      }
    };

    window.addEventListener("pointerdown", touchActivity, { passive: true });
    window.addEventListener("keydown", touchActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pointerdown", touchActivity);
      window.removeEventListener("keydown", touchActivity);
      document.removeEventListener("visibilitychange", onVisibility);
      if (idleInterval !== null) window.clearInterval(idleInterval);
      channel?.close();
    };
  }, [pathname]);

  return null;
}
