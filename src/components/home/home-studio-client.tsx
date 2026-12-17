"use client";

import { useCallback, useEffect, useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { HomeHeroSection } from "@/components/home/home-hero-section";
import type { HologramAtmosphere, HologramSubject } from "@/lib/home/hologram-engine";

const ATMOSPHERE_ORDER: HologramAtmosphere[] = ["obsidian", "crimson", "alabaster"];

export function HomeStudioClient() {
  // Sayfa açılışında varsayılan olarak Filozof ve Kızıl Kil atmosferi gösterilir
  const [subject, setSubject] = useState<HologramSubject>("bust");
  const [atmosphere, setAtmosphere] = useState<HologramAtmosphere>("crimson");

  // Opsiyonel URL parametre desteği (?subject=building|mosque|bust & ?atmosphere=obsidian|crimson|alabaster)
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const paramSub = params.get("subject");
      if (paramSub === "building" || paramSub === "mosque" || paramSub === "bust") {
        setSubject(paramSub);
      }
      const paramAtm = params.get("atmosphere");
      if (paramAtm === "obsidian" || paramAtm === "crimson" || paramAtm === "alabaster") {
        setAtmosphere(paramAtm);
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Aktif atmosferi yalnızca ana sayfadayken kök belgeye yansıt (overscroll uyumu için)
  useEffect(() => {
    document.documentElement.dataset.homeAtmosphere = atmosphere;
    return () => {
      delete document.documentElement.dataset.homeAtmosphere;
    };
  }, [atmosphere]);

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

      if (e.key === "1") setSubject("building");
      else if (e.key === "2") setSubject("bust");
      else if (e.key === "3") setSubject("mosque");
      else if (e.key.toLowerCase() === "t") {
        setAtmosphere((prev) => {
          const nextIdx = (ATMOSPHERE_ORDER.indexOf(prev) + 1) % ATMOSPHERE_ORDER.length;
          return ATMOSPHERE_ORDER[nextIdx];
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleOpenSearch = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-command-palette"));
  }, []);

  return (
    <div
      data-home-atmosphere={atmosphere}
      className="hp-root flex min-h-[100dvh] flex-col transition-colors duration-500"
    >
      <HomeNavbar onOpenSearch={handleOpenSearch} atmosphere={atmosphere} />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] focus:outline-none md:pb-0"
      >
        <HomeHeroSection
          subject={subject}
          atmosphere={atmosphere}
          onSubjectChange={setSubject}
          onAtmosphereChange={setAtmosphere}
          onOpenSearch={handleOpenSearch}
        />
      </main>
    </div>
  );
}
