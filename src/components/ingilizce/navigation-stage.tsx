"use client";

import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  computeOverlayGlideSpec,
  computeTabGlideSpec,
  type OverlayMotionRole,
  type PrimaryTabId,
  type TabLayerMode,
} from "@/lib/ingilizce/navigation-motion";

function prefersReducedMotionNow(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface KeepAliveTabLayerProps {
  tabId: PrimaryTabId;
  mode: TabLayerMode;
  direction: 1 | -1;
  transitionId: number;
  overlayUnderlayRole: "push-underlay" | "pop-underlay" | null;
  overlayTransitionId: number;
  disableContainment?: boolean;
  onEnterSettled?: (transitionId: number) => void;
  children: ReactNode;
}

/**
 * Persistent GPU-composited keep-alive layer for a top-level primary tab.
 * - Never unmounts once visited (0ms remount, preserved scroll position).
 * - Animates strictly `transform: translate3d` + `opacity` via Web Animations API
 *   on the browser compositor thread (zero Framer Motion FLIP / JS spring stalls).
 * - Immediately sets `visibility: hidden`, `contain: strict`, and `inert` once
 *   inactive so hidden tabs incur zero GPU overdraw and zero focus/pointer leakage.
 */
export const KeepAliveTabLayer = memo(function KeepAliveTabLayer({
  tabId,
  mode,
  direction,
  transitionId,
  overlayUnderlayRole,
  overlayTransitionId,
  disableContainment = false,
  onEnterSettled,
  children,
}: KeepAliveTabLayerProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Animation | null>(null);
  const settledCallbackRef = useRef(onEnterSettled);
  useLayoutEffect(() => {
    settledCallbackRef.current = onEnterSettled;
  }, [onEnterSettled]);

  // Keep `inert` synchronized so hidden/exiting tabs never trap keyboard focus
  useEffect(() => {
    const el = layerRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (!el) return;
    el.inert = mode === "hidden" || mode === "exiting";
  }, [mode]);

  // Lateral tab glide (entering / exiting)
  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    if (mode !== "entering" && mode !== "exiting") {
      if (animRef.current) {
        animRef.current.cancel();
        animRef.current = null;
      }
      // Guarantee zero orphaned WAAPI fill:forwards effects remain when active or hidden
      if (typeof el.getAnimations === "function") {
        for (const a of el.getAnimations()) {
          a.cancel();
        }
      }
      el.style.willChange = "";
      return;
    }

    if (animRef.current) {
      animRef.current.cancel();
      animRef.current = null;
    }

    const reduced = prefersReducedMotionNow();
    const spec = computeTabGlideSpec(
      mode === "entering" ? "enter" : "exit",
      direction,
      reduced
    );

    if (typeof el.animate !== "function") {
      if (mode === "entering") {
        settledCallbackRef.current?.(transitionId);
      }
      return;
    }

    el.style.willChange = "transform, opacity";
    const anim = el.animate(spec.keyframes, spec.options);
    animRef.current = anim;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      el.style.willChange = "";
      if (mode === "entering") {
        // Commit resting frame cleanly and notify stage to hide the exiting tab
        anim.cancel();
        if (animRef.current === anim) {
          animRef.current = null;
        }
        settledCallbackRef.current?.(transitionId);
      }
    };

    anim.onfinish = finish;
    const durationMs =
      typeof spec.options.duration === "number" ? spec.options.duration : 190;
    const fallbackTimer = window.setTimeout(finish, durationMs + 55);

    return () => {
      window.clearTimeout(fallbackTimer);
      anim.onfinish = null;
      // ALWAYS cancel `anim` unconditionally so fill:forwards exit opacity:0 NEVER leaks
      anim.cancel();
      if (animRef.current === anim) {
        animRef.current = null;
      }
      el.style.willChange = "";
    };
  }, [direction, mode, transitionId]);

  // Subtle underlay parallax when pushing/popping a drill-down overlay above this active tab
  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el || !overlayUnderlayRole || mode === "hidden") return;

    if (animRef.current) {
      animRef.current.cancel();
      animRef.current = null;
    }

    if (typeof el.animate !== "function") return;

    const spec = computeOverlayGlideSpec(
      overlayUnderlayRole,
      prefersReducedMotionNow()
    );
    el.style.willChange = "transform, opacity";
    const anim = el.animate(spec.keyframes, spec.options);
    animRef.current = anim;

    const cleanup = () => {
      anim.cancel();
      if (animRef.current === anim) {
        animRef.current = null;
      }
      el.style.willChange = "";
    };

    anim.onfinish = cleanup;
    const durationMs =
      typeof spec.options.duration === "number" ? spec.options.duration : 205;
    const timer = window.setTimeout(cleanup, durationMs + 55);

    return () => {
      window.clearTimeout(timer);
      anim.onfinish = null;
      anim.cancel();
      if (animRef.current === anim) {
        animRef.current = null;
      }
      el.style.willChange = "";
    };
  }, [mode, overlayTransitionId, overlayUnderlayRole]);

  const isHidden = mode === "hidden";
  const isExiting = mode === "exiting";

  return (
    <div
      ref={layerRef}
      data-tab-layer={tabId}
      data-tab-mode={mode}
      aria-hidden={isHidden || isExiting || undefined}
      style={{
        visibility: isHidden ? "hidden" : "visible",
        pointerEvents: isHidden || isExiting ? "none" : "auto",
        contain: disableContainment && !isHidden && !isExiting ? "none" : "strict",
        zIndex:
          disableContainment && mode === "active"
            ? 60
            : mode === "entering" || mode === "active"
              ? 2
              : isExiting
                ? 1
                : 0,
      }}
      className="absolute inset-0 h-full w-full bg-background"
    >
      {children}
    </div>
  );
});

export interface DrilldownOverlayLayerProps {
  role: Extract<OverlayMotionRole, "push-enter" | "pop-exit"> | "settled";
  transitionId: number;
  onAnimationComplete?: (transitionId: number) => void;
  children: ReactNode;
}

/**
 * GPU-composited push/pop overlay layer for focused drill-down screens
 * (`StudyScreen`, `AudioQuizScreen`, `GrammarLessonScreen`) sitting cleanly above
 * the persistent keep-alive tab stage.
 */
export const DrilldownOverlayLayer = memo(function DrilldownOverlayLayer({
  role,
  transitionId,
  onAnimationComplete,
  children,
}: DrilldownOverlayLayerProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const completeRef = useRef(onAnimationComplete);
  useLayoutEffect(() => {
    completeRef.current = onAnimationComplete;
  }, [onAnimationComplete]);

  useLayoutEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    if (role === "settled") {
      if (typeof el.getAnimations === "function") {
        for (const a of el.getAnimations()) {
          a.cancel();
        }
      }
      el.style.willChange = "";
      return;
    }

    const spec = computeOverlayGlideSpec(role, prefersReducedMotionNow());
    if (typeof el.animate !== "function") {
      completeRef.current?.(transitionId);
      return;
    }

    el.style.willChange = "transform, opacity";
    const anim = el.animate(spec.keyframes, spec.options);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.style.willChange = "";
      if (role === "push-enter") {
        anim.cancel();
      }
      completeRef.current?.(transitionId);
    };

    anim.onfinish = finish;
    const durationMs =
      typeof spec.options.duration === "number" ? spec.options.duration : 205;
    const fallbackTimer = window.setTimeout(finish, durationMs + 55);

    return () => {
      window.clearTimeout(fallbackTimer);
      anim.onfinish = null;
      anim.cancel();
      el.style.willChange = "";
    };
  }, [role, transitionId]);

  return (
    <div
      ref={layerRef}
      data-overlay-role={role}
      style={{
        pointerEvents: role === "pop-exit" ? "none" : "auto",
        contain: "strict",
        zIndex: 20,
      }}
      className="absolute inset-0 h-full w-full bg-background"
    >
      {children}
    </div>
  );
});
