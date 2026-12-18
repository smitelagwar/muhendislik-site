"use client";

import { useEffect, type ReactNode } from "react";
import {
  cycleHomeAtmosphere,
  resetHomeStudioStoreForNavigation,
  setHomeAtmosphere,
  setHomeSubject,
  syncHomeAtmosphereDom,
  useHomeAtmosphere,
} from "@/lib/home/home-atmosphere-store";

/**
 * Sunucu bileşenlerini children olarak saran ince istemci sağlayıcısı.
 * URL parametrelerini (?subject, ?atmosphere), 1/2/3/T klavye kısayollarını
 * ve kök belge atmosfer veri niteliğini yönetir.
 */
export function HomeAtmosphereProvider({ children }: { children: ReactNode }) {
  const atmosphere = useHomeAtmosphere();

  // İstemci tarafı gezinmeden dönüşte veya ilk açılışta URL parametrelerini uygula
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const paramSub = params.get("subject");
      if (paramSub === "building" || paramSub === "mosque" || paramSub === "bust") {
        setHomeSubject(paramSub);
      }
      const paramAtm = params.get("atmosphere");
      if (paramAtm === "obsidian" || paramAtm === "crimson" || paramAtm === "alabaster") {
        setHomeAtmosphere(paramAtm);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Aktif atmosferi yalnızca ana sayfadayken kök belgeye yansıt (overscroll uyumu için)
  useEffect(() => {
    syncHomeAtmosphereDom(atmosphere);
  }, [atmosphere]);

  useEffect(() => {
    return () => {
      delete document.documentElement.dataset.homeAtmosphere;
      resetHomeStudioStoreForNavigation();
    };
  }, []);

  // Klavye kısayolları: 1/2/3 hologram modeli değiştirir, T atmosferi döndürür
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.getElementById("command-palette-dialog")) return;

      if (e.key === "1") setHomeSubject("building");
      else if (e.key === "2") setHomeSubject("bust");
      else if (e.key === "3") setHomeSubject("mosque");
      else if (e.key.toLowerCase() === "t") {
        cycleHomeAtmosphere();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      data-home-atmosphere-root="true"
      data-home-atmosphere="crimson"
      className="hp-root flex min-h-[100dvh] flex-col transition-colors duration-500"
    >
      {children}
    </div>
  );
}
