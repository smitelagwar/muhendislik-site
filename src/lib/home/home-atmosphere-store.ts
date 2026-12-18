import { useSyncExternalStore } from "react";
import type { HologramAtmosphere, HologramSubject } from "@/lib/home/hologram-engine";
import type { HologramTier } from "@/lib/home/hologram-tier";

export const ATMOSPHERE_ORDER: readonly HologramAtmosphere[] = ["obsidian", "crimson", "alabaster"];

export interface HomePosterSources {
  mobileAvif: string;
  mobileWebp: string;
  desktopAvif: string;
  desktopWebp: string;
  desktopWidth: number;
  desktopHeight: number;
}

/**
 * Sabit poster deseninden istemci tarafında 18'li harita taşımadan URL'leri türetir.
 */
export function getHomePosterSources(
  subject: HologramSubject,
  atmosphere: HologramAtmosphere,
): HomePosterSources {
  const key = `${subject}-${atmosphere}`;
  return {
    mobileAvif: `/home/posters/${key}-mobile.avif`,
    mobileWebp: `/home/posters/${key}-mobile.webp`,
    desktopAvif: `/home/posters/${key}-desktop.avif`,
    desktopWebp: `/home/posters/${key}-desktop.webp`,
    desktopWidth: 1440,
    desktopHeight: 826,
  };
}

interface HomeStudioStoreState {
  subject: HologramSubject;
  atmosphere: HologramAtmosphere;
  stageLight: boolean;
  effectiveTier: HologramTier;
  isFallbackOff: boolean;
  activationNonce: number;
}

const state: HomeStudioStoreState = {
  subject: "bust",
  atmosphere: "crimson",
  stageLight: true,
  effectiveTier: "off",
  isFallbackOff: false,
  activationNonce: 0,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Aktif atmosfer niteliğini React ağacını yeniden render etmeden DOM köklerine yansıtır. */
export function syncHomeAtmosphereDom(atmosphere: HologramAtmosphere) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.homeAtmosphere = atmosphere;
  const targets = document.querySelectorAll<HTMLElement>(
    "[data-home-atmosphere-root], header[data-site-header]",
  );
  targets.forEach((el) => {
    el.dataset.homeAtmosphere = atmosphere;
  });
}

function syncStageLightDom(enabled: boolean) {
  if (typeof document === "undefined") return;
  const hero = document.getElementById("hero");
  if (hero) {
    hero.setAttribute("data-stage-light", enabled ? "on" : "off");
  }
}

export function setHomeAtmosphere(atmosphere: HologramAtmosphere) {
  if (state.atmosphere === atmosphere) {
    syncHomeAtmosphereDom(atmosphere);
    return;
  }
  state.atmosphere = atmosphere;
  syncHomeAtmosphereDom(atmosphere);
  emit();
}

export function cycleHomeAtmosphere() {
  const nextIdx = (ATMOSPHERE_ORDER.indexOf(state.atmosphere) + 1) % ATMOSPHERE_ORDER.length;
  setHomeAtmosphere(ATMOSPHERE_ORDER[nextIdx]);
}

export function setHomeSubject(subject: HologramSubject) {
  if (state.subject === subject) return;
  state.subject = subject;
  emit();
}

export function toggleHomeStageLight() {
  state.stageLight = !state.stageLight;
  syncStageLightDom(state.stageLight);
  emit();
}

export function requestHomeHologramActivation() {
  state.activationNonce += 1;
  emit();
}

export function syncHomeHologramStatus(effectiveTier: HologramTier, isFallbackOff: boolean) {
  if (state.effectiveTier === effectiveTier && state.isFallbackOff === isFallbackOff) return;
  state.effectiveTier = effectiveTier;
  state.isFallbackOff = isFallbackOff;
  emit();
}

/** Sunucu SSR sırasında ve ilk hydration'da varsayılan değerleri sabit tutar. */
export function resetHomeStudioStoreForNavigation() {
  state.subject = "bust";
  state.atmosphere = "crimson";
  state.stageLight = true;
  state.effectiveTier = "off";
  state.isFallbackOff = false;
  state.activationNonce = 0;
}

export function useHomeAtmosphere(): HologramAtmosphere {
  return useSyncExternalStore(
    subscribe,
    () => state.atmosphere,
    () => "crimson",
  );
}

export function useHomeSubject(): HologramSubject {
  return useSyncExternalStore(
    subscribe,
    () => state.subject,
    () => "bust",
  );
}

export function useHomeStageLight(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.stageLight,
    () => true,
  );
}

export function useHomeActivationNonce(): number {
  return useSyncExternalStore(
    subscribe,
    () => state.activationNonce,
    () => 0,
  );
}

export function useHomeHologramCanManualActivate(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.effectiveTier === "off" && !state.isFallbackOff,
    () => false,
  );
}
