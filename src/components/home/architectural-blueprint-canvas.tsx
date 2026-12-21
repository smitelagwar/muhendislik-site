"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const SKETCH_SRC = "/home/architectural-colonnade-sketch.webp";
const DESKTOP_LENS_W = 328;
const DESKTOP_LENS_H = 248;
const MOBILE_LENS_W = 196;
const MOBILE_LENS_H = 148;

/**
 * Etkileşimli mimari çizim ve imleç takipli mavi kopya (blueprint) merceği.
 * - İlk yüklemede alttan üste tarama çizgisiyle (scanline) çizimi ortaya çıkarır.
 * - İmleç veya dokunmatik hareketiyle akıcı sönümlü (spring lerp) mavi kopya merceği taşır.
 * - Canlı mimari koordinat (X / H metre) ve DETAY A, 1:200 CAD nişangâhını günceller.
 */
export function ArchitecturalBlueprintCanvas() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [lensReady, setLensReady] = useState(false);

  // Hedef ve güncel mercek konumları (60 FPS pürüzsüz sönümleme)
  const targetRef = useRef({ x: 0, y: 0, initialized: false });
  const currentRef = useRef({ x: 0, y: 0 });
  const sizeRef = useRef({ w: DESKTOP_LENS_W, h: DESKTOP_LENS_H });
  const rafRef = useRef<number | null>(null);

  const applyLensVars = useCallback((x: number, y: number, rectW: number, rectH: number) => {
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty("--lx", `${x.toFixed(1)}px`);
    el.style.setProperty("--ly", `${y.toFixed(1)}px`);
    el.style.setProperty("--lw", `${sizeRef.current.w}px`);
    el.style.setProperty("--lh", `${sizeRef.current.h}px`);

    if (coordRef.current && rectW > 0 && rectH > 0) {
      const metersX = Math.max(0, Math.min(188, (x / rectW) * 188));
      const metersH = Math.max(0, Math.min(48.5, (1 - y / rectH) * 48.5));
      coordRef.current.textContent = `X ${metersX.toFixed(1)} m  H ${metersH.toFixed(1)} m`;
    }
  }, []);

  const syncDefaultFocus = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const isCompact = window.innerWidth < 768;
    sizeRef.current = isCompact
      ? { w: MOBILE_LENS_W, h: MOBILE_LENS_H }
      : { w: DESKTOP_LENS_W, h: DESKTOP_LENS_H };

    if (!targetRef.current.initialized) {
      // Başlangıç odak noktası: kemerli anıtsal cephe ortası
      const initX = rect.width * 0.43;
      const initY = rect.height * 0.61;
      targetRef.current = { x: initX, y: initY, initialized: true };
      currentRef.current = { x: initX, y: initY };
    }
    applyLensVars(currentRef.current.x, currentRef.current.y, rect.width, rect.height);
  }, [applyLensVars]);

  // Tarama çizgisi bittiğinde merceği yumuşakça görünür yap
  useEffect(() => {
    if (!loaded) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delayMs = reduced ? 0 : 1950;
    const timer = window.setTimeout(() => {
      syncDefaultFocus();
      setLensReady(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [loaded, syncDefaultFocus]);

  // Pencere yeniden boyutlandırmada mercek boyutunu güncelle
  useEffect(() => {
    syncDefaultFocus();
    const onResize = () => syncDefaultFocus();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [syncDefaultFocus]);

  const scheduleTick = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      const el = stageRef.current;
      if (!el) {
        rafRef.current = null;
        return;
      }
      const rect = el.getBoundingClientRect();
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;

      currentRef.current.x += dx * 0.16;
      currentRef.current.y += dy * 0.16;

      applyLensVars(currentRef.current.x, currentRef.current.y, rect.width, rect.height);

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        applyLensVars(currentRef.current.x, currentRef.current.y, rect.width, rect.height);
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(step);
  }, [applyLensVars]);

  const updatePointerTarget = useCallback(
    (clientX: number, clientY: number) => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const halfW = sizeRef.current.w * 0.25;
      const halfH = sizeRef.current.h * 0.25;
      const clampedX = Math.max(halfW, Math.min(rect.width - halfW, clientX - rect.left));
      const clampedY = Math.max(halfH, Math.min(rect.height - halfH, clientY - rect.top));

      targetRef.current = { x: clampedX, y: clampedY, initialized: true };
      if (!lensReady && loaded) setLensReady(true);
      scheduleTick();
    },
    [lensReady, loaded, scheduleTick],
  );

  return (
    <div
      ref={stageRef}
      data-testid="home-blueprint-stage"
      data-loaded={loaded ? "true" : "false"}
      data-lens-ready={lensReady ? "true" : "false"}
      onPointerMove={(event) => {
        updatePointerTarget(event.clientX, event.clientY);
      }}
      onPointerDown={(event) => {
        if (event.pointerType === "touch") {
          updatePointerTarget(event.clientX, event.clientY);
        }
      }}
      className="arch-sketch-stage relative -ml-[8%] w-[162%] select-none sm:w-[132%] md:-ml-[6%] md:w-[116%] xl:-ml-[6%] xl:w-[109%] xl:pt-12"
    >
      {/* 1. Ana el çizimi katmanı (dış sarmalayıcıda mix-blend-multiply ile kâğıt nokta ızgarasına kesintisiz kaynaşır) */}
      <div className="arch-sketch-reveal relative w-full mix-blend-multiply">
        <Image
          src={SKETCH_SRC}
          alt="El çizimi klasik kemerli mimari yapı perspektifi"
          width={1344}
          height={756}
          priority
          unoptimized
          draggable={false}
          onLoad={() => setLoaded(true)}
          className="block h-auto w-full select-none"
        />

        {/* 2. İmleç takipli elektrik mavisi mavi kopya (blueprint) katmanı */}
        <div aria-hidden="true" className="arch-lens-layer">
          <div className="relative isolate h-full w-full bg-white">
            <Image
              src={SKETCH_SRC}
              alt=""
              width={1344}
              height={756}
              unoptimized
              draggable={false}
              className="block h-auto w-full select-none"
            />
            <div className="absolute inset-0 bg-[#4353ff] mix-blend-lighten" />
            <div className="arch-bg-dots-blue absolute inset-0 opacity-70" />
          </div>
        </div>
      </div>

      {/* 3. İlk açılışta alttan üste taranan mavi kopya ışık çizgisi */}
      <div aria-hidden="true" className="arch-sketch-scan" />

      {/* 4. CAD Nişangâh Çerçevesi (4 köşe + merkez artısı + DETAY A + canlı X/H koordinat) */}
      <div aria-hidden="true" className="arch-lens-frame">
        {/* 4 L-köşe */}
        <span className="absolute left-0 top-0 h-4 w-4 border-l-[1.5px] border-t-[1.5px] border-[#4353ff]" />
        <span className="absolute right-0 top-0 h-4 w-4 border-r-[1.5px] border-t-[1.5px] border-[#4353ff]" />
        <span className="absolute bottom-0 left-0 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-[#4353ff]" />
        <span className="absolute bottom-0 right-0 h-4 w-4 border-b-[1.5px] border-r-[1.5px] border-[#4353ff]" />

        {/* İnce çerçeve kılavuzu */}
        <span className="absolute inset-0 border border-[#4353ff]/20" />

        {/* Merkez odak artısı */}
        <span className="absolute left-1/2 top-1/2 h-px w-4 -translate-x-1/2 -translate-y-1/2 bg-[#4353ff]/80" />
        <span className="absolute left-1/2 top-1/2 h-4 w-px -translate-x-1/2 -translate-y-1/2 bg-[#4353ff]/80" />

        {/* Sol-üst pafta etiketi */}
        <span className="absolute left-2.5 top-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#4353ff]">
          DETAY A, 1:200
        </span>

        {/* Sağ-alt canlı koordinat etiketi */}
        <span
          ref={coordRef}
          data-testid="blueprint-coordinates"
          className="absolute bottom-2 right-2 rounded-[3px] bg-[#4353ff] px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.06em] text-white shadow-[0_6px_16px_-4px_rgba(67,83,255,0.55)]"
        >
          X 80.8 m  H 18.9 m
        </span>
      </div>
    </div>
  );
}
