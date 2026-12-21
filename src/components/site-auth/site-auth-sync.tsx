"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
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

/**
 * Diğer açık sekmelere oturum kapandığını bildirir.
 */
export function broadcastSiteLogout(): void {
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(SITE_AUTH_BROADCAST_CHANNEL);
      channel.postMessage({ type: "logout", at: Date.now() });
      channel.close();
    }
  } catch {
    // Tarayıcı desteklemiyorsa sessizce localStorage yedeğine geç
  }
  try {
    window.localStorage.setItem(
      SITE_AUTH_STORAGE_EVENT_KEY,
      JSON.stringify({ type: "logout", at: Date.now() }),
    );
  } catch {
    // Depolama kapalıysa yoksay
  }
}

export async function performSiteLogout(): Promise<void> {
  try {
    await fetch("/api/site-auth/cikis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });
  } catch {
    // Ağ kesintisinde bile yerel yönlendirmeyi tamamla
  }
  broadcastSiteLogout();
  window.location.replace("/giris");
}

/**
 * Bir sekmede çıkış yapıldığında diğer açık portal sekmelerini de anında /giris'e yönlendirir.
 */
export function SiteAuthSync() {
  const pathname = usePathname();

  useEffect(() => {
    if (isGuestOrLoginRoute(pathname)) return;

    const redirectToLogin = () => {
      window.location.replace("/giris");
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(SITE_AUTH_BROADCAST_CHANNEL);
        channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
          if (event.data?.type === "logout") {
            redirectToLogin();
          }
        };
      }
    } catch {
      channel = null;
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== SITE_AUTH_STORAGE_EVENT_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as { type?: string };
        if (parsed.type === "logout") {
          redirectToLogin();
        }
      } catch {
        // Geçersiz payload yoksayılır
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [pathname]);

  return null;
}
