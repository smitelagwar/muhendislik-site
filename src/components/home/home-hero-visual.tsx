"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useHologramActivation } from "@/components/home/use-hologram-activation";
import {
  getHomePosterSources,
  syncHomeHologramStatus,
  useHomeActivationNonce,
  useHomeAtmosphere,
  useHomeSubject,
} from "@/lib/home/home-atmosphere-store";
import { DEFAULT_SCATTER_BOOST } from "@/lib/home/hologram-engine";

const LazyHologramCanvas = dynamic(
  () =>
    import(
      /* webpackChunkName: "hologram-canvas" */ "@/components/home/hologram-canvas"
    ).then((mod) => mod.HologramCanvas),
  { ssr: false, loading: () => null },
);

/**
 * Hero hologram sahnesi: SSR aşamasında uyumlu posteri (<picture>) çizer,
 * sayfa yüklendikten veya kullanıcı etkileşiminden sonra WebGL2 katmanını tembel yükler.
 */
export function HomeHeroVisual() {
  const subject = useHomeSubject();
  const atmosphere = useHomeAtmosphere();
  const activationNonce = useHomeActivationNonce();
  const visualWrapRef = useRef<HTMLDivElement | null>(null);
  const heroContainerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    heroContainerRef.current =
      visualWrapRef.current?.closest("section") ?? document.getElementById("hero");
  }, []);

  const {
    effectiveTier,
    shouldMountCanvas,
    isCanvasReady,
    isFallbackOff,
    activateNow,
    markCanvasReady,
    markContextLost,
    markSoftwareFallback,
  } = useHologramActivation(heroContainerRef);

  useEffect(() => {
    syncHomeHologramStatus(effectiveTier, isFallbackOff);
  }, [effectiveTier, isFallbackOff]);

  useEffect(() => {
    if (activationNonce > 0) {
      activateNow();
    }
  }, [activationNonce, activateNow]);

  const poster = getHomePosterSources(subject, atmosphere);

  return (
    <div
      ref={visualWrapRef}
      data-testid="home-hero-visual"
      onClick={() => activateNow()}
      className="relative -mx-4 mt-1 flex-1 w-[calc(100%+2rem)] sm:-mx-6 sm:w-[calc(100%+3rem)] lg:pointer-events-auto lg:absolute lg:inset-0 lg:z-10 lg:m-0 lg:h-full lg:w-full"
    >
      <picture
        data-testid="home-hero-poster"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-250 ${
          isCanvasReady ? "invisible opacity-0" : "visible opacity-100"
        }`}
      >
        <source media="(max-width: 767px)" type="image/avif" srcSet={poster.mobileAvif} />
        <source media="(max-width: 767px)" type="image/webp" srcSet={poster.mobileWebp} />
        <source type="image/avif" srcSet={poster.desktopAvif} />
        <img
          src={poster.desktopWebp}
          alt=""
          aria-hidden="true"
          width={poster.desktopWidth}
          height={poster.desktopHeight}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-contain object-bottom select-none"
        />
      </picture>
      {shouldMountCanvas && effectiveTier !== "off" && (
        <div
          className={`absolute inset-0 transition-opacity duration-250 ${
            isCanvasReady ? "opacity-100" : "opacity-0"
          }`}
          style={{ contain: "strict" }}
        >
          <LazyHologramCanvas
            subject={subject}
            atmosphere={atmosphere}
            scatterBoost={DEFAULT_SCATTER_BOOST}
            containerRef={heroContainerRef}
            tier={effectiveTier}
            onReady={markCanvasReady}
            onContextLost={markContextLost}
            onSoftwareFallback={markSoftwareFallback}
          />
        </div>
      )}
    </div>
  );
}
