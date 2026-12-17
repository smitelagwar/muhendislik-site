"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  detectHologramTier,
  detectReducedMotion,
  type HologramTier,
} from "@/lib/home/hologram-tier";

export interface HologramActivationState {
  tier: HologramTier;
  effectiveTier: HologramTier;
  shouldMountCanvas: boolean;
  isCanvasReady: boolean;
  isFallbackOff: boolean;
  prefersReducedMotion: boolean;
  activateNow: () => void;
  markCanvasReady: () => void;
  markContextLost: () => void;
  markSoftwareFallback: () => void;
}

export function useHologramActivation(
  containerRef: React.RefObject<HTMLElement | null>,
): HologramActivationState {
  const [detectedTier, setDetectedTier] = useState<HologramTier>("off");
  const [manualTier, setManualTier] = useState<HologramTier | null>(null);
  const [shouldMountCanvas, setShouldMountCanvas] = useState(false);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isFallbackOff, setIsFallbackOff] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const isHeroVisibleRef = useRef(true);
  const wantsImmediateRef = useRef(false);

  const effectiveTier: HologramTier = isFallbackOff
    ? "off"
    : manualTier ?? detectedTier;

  // İlk istemci mount sonrasında cihaz kapasite katmanını tespit et
  useEffect(() => {
    const updateTier = () => {
      const reduced = detectReducedMotion();
      setPrefersReducedMotion(reduced);
      setDetectedTier(detectHologramTier());
    };
    updateTier();

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMqChange = () => updateTier();
    mq.addEventListener("change", onMqChange);
    return () => mq.removeEventListener("change", onMqChange);
  }, []);

  // Hero görünürlüğünü takip et: ekran dışındayken WebGL yükleme
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = entry ? entry.isIntersecting || entry.boundingClientRect.height === 0 : true;
        isHeroVisibleRef.current = visible;
        if (visible && !shouldMountCanvas && !isFallbackOff && (wantsImmediateRef.current || effectiveTier !== "off")) {
          if (wantsImmediateRef.current) {
            setShouldMountCanvas(true);
          }
        }
      },
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef, effectiveTier, isFallbackOff, shouldMountCanvas]);

  // Sayfa load olayından sonra boş zamanda tembel etkinleştirme
  useEffect(() => {
    if (shouldMountCanvas || isFallbackOff) return;
    if (effectiveTier === "off") return;

    let cancelled = false;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const tryMount = () => {
      if (cancelled) return;
      if (isHeroVisibleRef.current) {
        setShouldMountCanvas(true);
      } else {
        wantsImmediateRef.current = true;
      }
    };

    const scheduleIdleMount = () => {
      if (cancelled) return;
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === "function") {
        idleId = win.requestIdleCallback(tryMount, { timeout: 2500 });
      } else {
        timerId = window.setTimeout(tryMount, 1200);
      }
    };

    const onLoad = () => {
      scheduleIdleMount();
    };

    if (document.readyState === "complete") {
      scheduleIdleMount();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
      const win = window as Window & {
        cancelIdleCallback?: (id: number) => void;
      };
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [effectiveTier, isFallbackOff, shouldMountCanvas]);

  const activateNow = useCallback(() => {
    if (isFallbackOff) return;
    if (effectiveTier === "off") {
      setManualTier("lite");
    }
    wantsImmediateRef.current = true;
    setShouldMountCanvas(true);
  }, [effectiveTier, isFallbackOff]);

  const markCanvasReady = useCallback(() => {
    setIsCanvasReady(true);
  }, []);

  const markContextLost = useCallback(() => {
    setIsCanvasReady(false);
  }, []);

  const markSoftwareFallback = useCallback(() => {
    setIsFallbackOff(true);
    setShouldMountCanvas(false);
    setIsCanvasReady(false);
  }, []);

  return {
    tier: detectedTier,
    effectiveTier,
    shouldMountCanvas,
    isCanvasReady,
    isFallbackOff,
    prefersReducedMotion,
    activateNow,
    markCanvasReady,
    markContextLost,
    markSoftwareFallback,
  };
}
