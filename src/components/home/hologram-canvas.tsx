"use client";

import { useEffect, useRef, useState } from "react";
import {
  clearImpulseRing,
  computeImpulsePeakEnergy,
  createImpulseRing,
  DEFAULT_SCATTER_BOOST,
  hasActiveImpulse,
  type HologramAtmosphere,
  type HologramSubject,
  pushImpulse,
} from "@/lib/home/hologram-engine";
import { HOLOGRAM_IMAGE_URLS } from "@/lib/home/home-studio-data";
import {
  getHologramTierConfig,
  type HologramTier,
} from "@/lib/home/hologram-tier";
import {
  getLinearPalette,
  HologramWebGLRenderer,
  subjectToMode,
} from "@/lib/home/gl/hologram-renderer";

interface HologramCanvasProps {
  subject: HologramSubject;
  atmosphere: HologramAtmosphere;
  scatterBoost?: number;
  containerRef: React.RefObject<HTMLElement | null>;
  tier?: HologramTier;
  onReady?: () => void;
  onContextLost?: () => void;
  onSoftwareFallback?: () => void;
}

interface HoloProbeStats {
  frames: number;
  uploads: number;
  impulses: number;
}

declare global {
  interface Window {
    __holoStats?: HoloProbeStats;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

async function fetchPackedBitmap(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Hologram dokusu yüklenemedi: ${url} (${res.status})`);
  }
  const blob = await res.blob();
  return createImageBitmap(blob, {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
    imageOrientation: "flipY",
  });
}

export function HologramCanvas({
  subject,
  atmosphere,
  scatterBoost = DEFAULT_SCATTER_BOOST,
  containerRef,
  tier = "full",
  onReady,
  onContextLost,
  onSoftwareFallback,
}: HologramCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HologramSubject>(subject);
  const atmosphereRef = useRef<HologramAtmosphere>(atmosphere);
  const scatterBoostRef = useRef<number>(scatterBoost);
  const onReadyRef = useRef(onReady);
  const onContextLostRef = useRef(onContextLost);
  const onSoftwareFallbackRef = useRef(onSoftwareFallback);
  const wakeRef = useRef<(() => void) | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    subjectRef.current = subject;
    atmosphereRef.current = atmosphere;
    scatterBoostRef.current = scatterBoost;
    onReadyRef.current = onReady;
    onContextLostRef.current = onContextLost;
    onSoftwareFallbackRef.current = onSoftwareFallback;
    wakeRef.current?.();
  }, [subject, atmosphere, scatterBoost, onReady, onContextLost, onSoftwareFallback]);

  useEffect(() => {
    const mountNode = mountRef.current;
    if (!mountNode) return;
    const mount: HTMLDivElement = mountNode;

    const tierConfig = getHologramTierConfig(tier);
    const gridSize = tierConfig.gridSize;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scanEnabled = tierConfig.allowScan && !prefersReducedMotion;
    const probeEnabled =
      process.env.NEXT_PUBLIC_PERF_PROBE === "1" ||
      (typeof window !== "undefined" &&
        (window as Window & { __ENABLE_HOLO_PROBE__?: boolean }).__ENABLE_HOLO_PROBE__ === true);

    const stats: HoloProbeStats =
      probeEnabled && typeof window !== "undefined"
        ? (window.__holoStats = { frames: 0, uploads: 0, impulses: 0 })
        : { frames: 0, uploads: 0, impulses: 0 };

    const WORLD_SPAN = 4.1;
    let currentSubject: HologramSubject = subjectRef.current;
    let prevSubject: HologramSubject = currentSubject;
    let lastAtmosphere = atmosphereRef.current;
    let lastPaletteSubject = currentSubject;
    let targetPalette = getLinearPalette(lastAtmosphere, lastPaletteSubject);

    let renderer: HologramWebGLRenderer;
    try {
      renderer = new HologramWebGLRenderer(
        gridSize,
        WORLD_SPAN,
        tierConfig.powerPreference,
        targetPalette,
      );
    } catch {
      queueMicrotask(() => {
        setWebglUnavailable(true);
        onSoftwareFallbackRef.current?.();
      });
      return;
    }

    if (renderer.isSoftwareGl) {
      renderer.dispose();
      queueMicrotask(() => {
        onSoftwareFallbackRef.current?.();
      });
      return;
    }

    const canvas = renderer.canvas;
    mount.appendChild(canvas);

    let disposed = false;
    let contextIsLost = false;
    let compiledReady = false;
    let readySignaled = false;
    const abortController = new AbortController();

    const notifyReadyOnce = () => {
      if (readySignaled || disposed || contextIsLost) return;
      readySignaled = true;
      mount.setAttribute("data-ready", "true");
      onReadyRef.current?.();
    };

    const clockOriginMs = performance.now();
    const getNowSec = () => (performance.now() - clockOriginMs) / 1000;
    const impulseRing = createImpulseRing();

    let currentMaxDpr = Math.min(window.devicePixelRatio || 1, tierConfig.maxDpr);
    let morphProgress = 1.0;
    let colorTransitionTimer = 0.0;
    let pendingMorphTarget: HologramSubject | null = null;
    let pendingMorphWaitStartMs = 0;
    let forceSingleRender = true;

    let bustFlushY = -0.26;
    let archCenterY = -0.22;
    let currentGroupY = currentSubject === "bust" ? bustFlushY : archCenterY;
    let currentGridOpacity = currentSubject === "bust" ? 0.0 : 0.14;

    let placeholderTex!: WebGLTexture;
    let subjectMaps!: Record<HologramSubject, WebGLTexture>;
    const loadedBitmaps: ImageBitmap[] = [];
    const requestedTextures = new Set<HologramSubject>();
    const readyTextures = new Set<HologramSubject>();

    let prefetchIdleId: number | null = null;
    let prefetchTimerId: number | null = null;

    const scheduleIdlePrefetch = () => {
      if (tier !== "full" || disposed) return;
      if (prefetchIdleId !== null || prefetchTimerId !== null) return;
      const runPrefetch = () => {
        prefetchIdleId = null;
        prefetchTimerId = null;
        if (disposed) return;
        ensureSubjectTexture("building");
        ensureSubjectTexture("mosque");
      };
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (typeof win.requestIdleCallback === "function") {
        prefetchIdleId = win.requestIdleCallback(runPrefetch, { timeout: 3000 });
      } else {
        prefetchTimerId = window.setTimeout(runPrefetch, 800);
      }
    };

    const ensureSubjectTexture = (key: HologramSubject) => {
      if (requestedTextures.has(key)) return;
      requestedTextures.add(key);
      void fetchPackedBitmap(HOLOGRAM_IMAGE_URLS[key], abortController.signal)
        .then((bitmap) => {
          if (disposed || contextIsLost) {
            bitmap.close();
            return;
          }
          const tex = renderer.createTextureFromBitmap(bitmap);
          subjectMaps[key] = tex;
          loadedBitmaps.push(bitmap);
          readyTextures.add(key);
          mount.setAttribute(`data-${key}-ready`, "true");

          if (pendingMorphTarget === key) {
            pendingMorphTarget = null;
            startMorphTo(key);
            forceSingleRender = true;
            scheduleTick();
          } else if (currentSubject === key) {
            colorTransitionTimer = Math.max(colorTransitionTimer, 0.35);
            forceSingleRender = true;
            scheduleTick();
            window.requestAnimationFrame(() => {
              notifyReadyOnce();
              scheduleIdlePrefetch();
            });
          }
        })
        .catch(() => {
          // İptal veya ağ hatasında yer tutucuyla devam et
        });
    };

    const startMorphTo = (target: HologramSubject) => {
      prevSubject = currentSubject;
      currentSubject = target;
      morphProgress = 0.0;
      colorTransitionTimer = 0.9;
    };

    const triggerMorphTo = (target: HologramSubject) => {
      ensureSubjectTexture(target);
      if (!readyTextures.has(target)) {
        pendingMorphTarget = target;
        pendingMorphWaitStartMs = performance.now();
        return;
      }
      pendingMorphTarget = null;
      startMorphTo(target);
    };

    const applyResize = () => {
      if (disposed || contextIsLost) return;
      const metrics = renderer.resize(mount.clientWidth, mount.clientHeight, currentMaxDpr);
      bustFlushY = metrics.bustFlushY;
      archCenterY = metrics.archCenterY;
      currentGroupY = currentSubject === "bust" ? bustFlushY : archCenterY;
    };

    const initPipeline = async () => {
      compiledReady = false;
      requestedTextures.clear();
      readyTextures.clear();
      targetPalette = getLinearPalette(atmosphereRef.current, currentSubject);
      lastAtmosphere = atmosphereRef.current;
      lastPaletteSubject = currentSubject;
      renderer.setPaletteImmediate(targetPalette);

      placeholderTex = await renderer.initResources();
      if (disposed || contextIsLost) return;

      subjectMaps = {
        building: placeholderTex,
        bust: placeholderTex,
        mosque: placeholderTex,
      };
      applyResize();
      compiledReady = true;
      forceSingleRender = true;

      ensureSubjectTexture(currentSubject);
      if (currentSubject !== "bust") {
        ensureSubjectTexture("bust");
      }
      runTick();
    };

    let hasPrevLocal = false;
    let prevLocalX = 0;
    let prevLocalY = 0;
    let smoothPtrVx = 0;
    let smoothPtrVy = 0;
    let lastTrailImpulseMs = 0;
    let lastAttrUpdateMs = 0;

    type TouchGestureMode = "pending" | "drag" | "scroll";
    let touchState: {
      id: number;
      startX: number;
      startY: number;
      startMs: number;
      mode: TouchGestureMode;
    } | null = null;

    const projectClientToLocal = (clientX: number, clientY: number) => {
      return renderer.projectClientToLocal(
        clientX,
        clientY,
        mount.getBoundingClientRect(),
        currentGroupY,
      );
    };

    const emitShockwaveAt = (clientX: number, clientY: number) => {
      if (prefersReducedMotion || contextIsLost) return;
      const hit = projectClientToLocal(clientX, clientY);
      if (!hit) return;
      pushImpulse(impulseRing, hit.x, hit.y, getNowSec(), 0.72, 0, 0, 2.35, 0);
      stats.impulses += 1;
      lastAttrUpdateMs = 0;
      forceSingleRender = true;
      scheduleTick();
    };

    const emitTrailImpulseAt = (clientX: number, clientY: number, dtSec: number) => {
      if (prefersReducedMotion || contextIsLost) return;
      const nowMs = performance.now();
      if (nowMs - lastTrailImpulseMs < 72) return;
      const hit = projectClientToLocal(clientX, clientY);
      if (!hit) return;

      if (hasPrevLocal) {
        const safeDt = Math.max(dtSec, 0.016);
        const rawVx = (hit.x - prevLocalX) / safeDt;
        const rawVy = (hit.y - prevLocalY) / safeDt;
        const velBlend = 1 - Math.exp(-16 * safeDt);
        smoothPtrVx += (clamp(rawVx, -12, 12) - smoothPtrVx) * velBlend;
        smoothPtrVy += (clamp(rawVy, -12, 12) - smoothPtrVy) * velBlend;
      } else {
        smoothPtrVx = 0;
        smoothPtrVy = 0;
        hasPrevLocal = true;
      }
      prevLocalX = hit.x;
      prevLocalY = hit.y;

      const boost = clamp(scatterBoostRef.current, 0.4, 2.0);
      const speed = Math.hypot(smoothPtrVx, smoothPtrVy);
      const speedNorm = clamp(speed / 5.5, 0.12, 1.8);
      const radius = 0.78 + boost * 0.44;
      const strength = clamp(speedNorm * (0.48 + boost * 0.24), 0.14, 0.95);

      pushImpulse(
        impulseRing,
        hit.x,
        hit.y,
        getNowSec(),
        strength,
        smoothPtrVx,
        smoothPtrVy,
        radius,
        1,
      );
      lastTrailImpulseMs = nowMs;
      stats.impulses += 1;
      lastAttrUpdateMs = 0;
      forceSingleRender = true;
      scheduleTick();
    };

    const interactionTarget = containerRef.current ?? mount;

    const isIgnoredTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el && el.closest('button, a, input, label, [role="region"]'));
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (isIgnoredTarget(ev.target)) return;
      if (ev.pointerType === "touch") {
        touchState = {
          id: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          startMs: performance.now(),
          mode: "pending",
        };
        hasPrevLocal = false;
        return;
      }
      emitShockwaveAt(ev.clientX, ev.clientY);
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") {
        if (!touchState || ev.pointerId !== touchState.id) return;
        const dx = ev.clientX - touchState.startX;
        const dy = ev.clientY - touchState.startY;
        const dist = Math.hypot(dx, dy);

        if (touchState.mode === "pending" && dist > 10) {
          touchState.mode = Math.abs(dx) > Math.abs(dy) * 1.5 ? "drag" : "scroll";
        }
        if (touchState.mode === "drag") {
          emitTrailImpulseAt(ev.clientX, ev.clientY, 0.072);
        }
        return;
      }

      if (isIgnoredTarget(ev.target)) {
        hasPrevLocal = false;
        return;
      }
      emitTrailImpulseAt(ev.clientX, ev.clientY, 0.072);
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") {
        if (!touchState || ev.pointerId !== touchState.id) return;
        const elapsedMs = performance.now() - touchState.startMs;
        const dist = Math.hypot(ev.clientX - touchState.startX, ev.clientY - touchState.startY);
        if (touchState.mode === "pending" && elapsedMs <= 250 && dist <= 10) {
          emitShockwaveAt(ev.clientX, ev.clientY);
        }
        touchState = null;
        hasPrevLocal = false;
      }
    };

    const onPointerCancel = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") {
        if (touchState && ev.pointerId === touchState.id) {
          touchState = null;
        }
        hasPrevLocal = false;
      }
    };

    const onPointerLeave = (ev: PointerEvent) => {
      if (ev.pointerType !== "touch") {
        hasPrevLocal = false;
      }
    };

    interactionTarget.addEventListener("pointerdown", onPointerDown, { passive: true });
    interactionTarget.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    interactionTarget.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let isInViewport = true;
    let isTabVisible = typeof document !== "undefined" ? !document.hidden : true;
    let isScrolling = false;
    let scrollTimerId = 0;
    let rafId = 0;
    let isScheduled = false;
    let lastTimeMs = performance.now();
    let lastRenderMs = 0;

    const activeFrameDurations: number[] = [];
    let lastActiveFrameMs = 0;

    function clearPendingTimers() {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      isScheduled = false;
    }

    const onScroll = () => {
      isScrolling = true;
      window.clearTimeout(scrollTimerId);
      scrollTimerId = window.setTimeout(() => {
        isScrolling = false;
        if (!disposed && isInViewport && isTabVisible && !contextIsLost) {
          lastTimeMs = performance.now();
          scheduleTick();
        }
      }, 150);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const isZeroBox = entry.boundingClientRect.width === 0 && entry.boundingClientRect.height === 0;
        isInViewport = isZeroBox || (entry.isIntersecting && entry.intersectionRatio >= 0.15);
        if (isInViewport && isTabVisible && !isScrolling && !contextIsLost) {
          lastTimeMs = performance.now();
          scheduleTick();
        } else if (!isInViewport) {
          clearPendingTimers();
        }
      },
      { threshold: [0, 0.15] },
    );
    intersectionObserver.observe(interactionTarget);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isInViewport && isTabVisible && !isScrolling && !contextIsLost) {
        lastTimeMs = performance.now();
        scheduleTick();
      } else if (!isTabVisible) {
        clearPendingTimers();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextIsLost = true;
      compiledReady = false;
      readySignaled = false;
      clearPendingTimers();
      mount.removeAttribute("data-ready");
      onContextLostRef.current?.();
    };

    const onContextRestored = () => {
      if (disposed) return;
      contextIsLost = false;
      clearImpulseRing(impulseRing);
      for (const bmp of loadedBitmaps.splice(0)) {
        bmp.close();
      }
      renderer.disposeGpuResources();
      void initPipeline().catch(() => {
        if (!disposed) setWebglUnavailable(true);
      });
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      applyResize();
      forceSingleRender = true;
      scheduleTick();
    });
    resizeObserver.observe(mount);

    function checkAdaptiveQuality(nowMs: number, isActiveAnim: boolean) {
      if (!isActiveAnim || currentMaxDpr <= 1.0) {
        lastActiveFrameMs = 0;
        return;
      }
      if (lastActiveFrameMs > 0) {
        const frameSpan = nowMs - lastActiveFrameMs;
        if (frameSpan > 0 && frameSpan < 200) {
          activeFrameDurations.push(frameSpan);
          if (activeFrameDurations.length > 30) {
            activeFrameDurations.shift();
          }
          if (activeFrameDurations.length === 30) {
            const avg =
              activeFrameDurations.reduce((acc, v) => acc + v, 0) / activeFrameDurations.length;
            if (avg > 22) {
              currentMaxDpr = Math.max(1.0, Number((currentMaxDpr - 0.25).toFixed(2)));
              activeFrameDurations.length = 0;
              applyResize();
            }
          }
        }
      }
      lastActiveFrameMs = nowMs;
    }

    function runTick() {
      isScheduled = false;
      if (disposed || contextIsLost || !compiledReady || !isInViewport || !isTabVisible || isScrolling) {
        return;
      }

      const nowMs = performance.now();
      const nowSec = getNowSec();

      if (subjectRef.current !== currentSubject && pendingMorphTarget !== subjectRef.current) {
        triggerMorphTo(subjectRef.current);
      }
      if (pendingMorphTarget) {
        if (readyTextures.has(pendingMorphTarget) || nowMs - pendingMorphWaitStartMs >= 1000) {
          const target = pendingMorphTarget;
          pendingMorphTarget = null;
          startMorphTo(target);
        }
      }

      if (atmosphereRef.current !== lastAtmosphere || currentSubject !== lastPaletteSubject) {
        lastAtmosphere = atmosphereRef.current;
        lastPaletteSubject = currentSubject;
        targetPalette = getLinearPalette(lastAtmosphere, lastPaletteSubject);
        colorTransitionTimer = 0.85;
      }

      const activeImp = !prefersReducedMotion && hasActiveImpulse(impulseRing, nowSec);
      const activeMotion =
        activeImp || morphProgress < 1.0 || colorTransitionTimer > 0 || pendingMorphTarget !== null;

      if (!activeMotion && !forceSingleRender && scanEnabled && nowMs - lastRenderMs < 33) {
        scheduleTick();
        return;
      }

      const rawDt = Math.min((nowMs - lastTimeMs) / 1000, 0.25);
      lastTimeMs = nowMs;
      forceSingleRender = false;

      if (morphProgress < 1.0) {
        morphProgress = Math.min(1.0, morphProgress + Math.min(rawDt, 0.16) * 2.25);
      }

      if (colorTransitionTimer > 0) {
        colorTransitionTimer = Math.max(0, colorTransitionTimer - rawDt);
        const colorBlend = 1 - Math.exp(-8.5 * rawDt);
        renderer.blendPalette(targetPalette, colorBlend);

        const targetGridOpacity = currentSubject === "bust" ? 0.0 : 0.14;
        currentGridOpacity += (targetGridOpacity - currentGridOpacity) * colorBlend;

        const targetHoloY = currentSubject === "bust" ? bustFlushY : archCenterY;
        currentGroupY += (targetHoloY - currentGroupY) * colorBlend;
      } else {
        currentGroupY = currentSubject === "bust" ? bustFlushY : archCenterY;
      }

      const peakEnergy = prefersReducedMotion ? 0 : computeImpulsePeakEnergy(impulseRing, nowSec);

      if (nowMs - lastAttrUpdateMs > 180 || !activeImp) {
        lastAttrUpdateMs = nowMs;
        mount.setAttribute("data-subject", currentSubject);
        mount.setAttribute("data-atmosphere", atmosphereRef.current);
        mount.setAttribute("data-dispersion", peakEnergy.toFixed(4));
        mount.setAttribute("data-rotation", "static");
      }

      renderer.render({
        mapA: subjectMaps[prevSubject] ?? placeholderTex,
        mapB: subjectMaps[currentSubject] ?? placeholderTex,
        modeA: subjectToMode(prevSubject),
        modeB: subjectToMode(currentSubject),
        morph: morphProgress,
        timeSec: prefersReducedMotion ? 0 : nowSec,
        nowSec,
        scanEnabled,
        groupY: currentGroupY,
        gridOpacity: currentGridOpacity,
        impulseRing,
      });

      lastRenderMs = nowMs;
      stats.frames += 1;

      if (readyTextures.has(currentSubject)) {
        notifyReadyOnce();
      }

      checkAdaptiveQuality(nowMs, activeImp || morphProgress < 1.0);

      const stillNeedsLoop =
        activeImp ||
        morphProgress < 1.0 ||
        colorTransitionTimer > 0 ||
        pendingMorphTarget !== null ||
        scanEnabled;

      if (stillNeedsLoop) {
        scheduleTick();
      }
    }

    function scheduleTick() {
      if (disposed || contextIsLost || !compiledReady || !isInViewport || !isTabVisible || isScrolling) {
        return;
      }
      if (isScheduled) return;
      isScheduled = true;
      rafId = window.requestAnimationFrame(runTick);
    }

    wakeRef.current = () => {
      colorTransitionTimer = Math.max(colorTransitionTimer, 0.85);
      forceSingleRender = true;
      scheduleTick();
    };

    void initPipeline().catch(() => {
      if (!disposed) {
        setWebglUnavailable(true);
        onSoftwareFallbackRef.current?.();
      }
    });

    return () => {
      disposed = true;
      abortController.abort();
      wakeRef.current = null;
      clearPendingTimers();
      window.clearTimeout(scrollTimerId);
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (prefetchIdleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(prefetchIdleId);
      }
      if (prefetchTimerId !== null) {
        window.clearTimeout(prefetchTimerId);
      }
      window.removeEventListener("scroll", onScroll);
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();
      interactionTarget.removeEventListener("pointerdown", onPointerDown);
      interactionTarget.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      interactionTarget.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      for (const bmp of loadedBitmaps.splice(0)) {
        bmp.close();
      }
      renderer.dispose();
      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, [containerRef, tier]);

  if (webglUnavailable) {
    return (
      <div
        data-testid="hologram-fallback"
        className="flex h-full w-full items-center justify-center bg-[var(--hp-bg-page)]"
      >
        <div className="max-w-sm px-4 text-center text-sm text-[var(--hp-ink-secondary)]">
          Hologram görünümü için tarayıcınızda WebGL desteği gereklidir.
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="hologram-canvas"
      data-subject={subject}
      data-atmosphere={atmosphere}
      data-dispersion="0.0000"
      data-rotation="static"
      className="h-full w-full touch-pan-y select-none"
    />
  );
}
