/**
 * Pure choreography math, phase state transitions, and responsive press-origin
 * geometry for the tactile organic tear-open portal reveal transition.
 */

export type AppEntryPhase = "welcome" | "transitioning" | "ready";

/** Normalized viewport coordinates in [0, 1] x [0, 1] (top-left = 0,0; bottom-right = 1,1). */
export interface PortalOrigin {
  x: number;
  y: number;
}

export const DEFAULT_PORTAL_ORIGIN: PortalOrigin = {
  x: 0.5,
  y: 0.86,
};

export interface PortalRevealFrame {
  /** Normalized raw progress in [0, 1] */
  progress: number;
  /** Eased expansion progress driving the organic tear radius */
  expansion: number;
  /** Opacity of the delicate press-origin drafting/shockwave accent [0, 1] */
  draftingOpacity: number;
  /** Scale of the radial drafting/tension ring as the tear rips open */
  draftingScale: number;
  /** Luminous torn-fiber rim energy multiplier [0, 1] */
  rimIntensity: number;
  /** Subtle scale of the underlying live app as it settles into focus */
  appScale: number;
  /** Subtle opacity lift of the underlying live app */
  appOpacity: number;
  /** True once the tear has cleared enough viewport to allow immediate taps */
  interactivePassThrough: boolean;
}

/** Total duration of the tactile tear-open reveal (ms) — immediate ignition, crisp sweeping spread */
export const PORTAL_TRANSITION_DURATION_MS = 920;
/** Fast calm dissolve duration when prefers-reduced-motion is enabled */
export const PORTAL_REDUCED_DURATION_MS = 180;
/** Normalized progress threshold where clicks pass directly to the live app */
export const PORTAL_INTERACTIVE_THRESHOLD = 0.68;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, value));
}

/**
 * Normalizes a pointer/touch client coordinate into [0, 1] x [0, 1] viewport space.
 */
export function resolvePortalOriginFromPoint(
  clientX: number,
  clientY: number,
  viewportWidth: number,
  viewportHeight: number
): PortalOrigin {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    return { ...DEFAULT_PORTAL_ORIGIN };
  }
  return {
    x: Number(clamp01(clientX / viewportWidth).toFixed(4)),
    y: Number(clamp01(clientY / viewportHeight).toFixed(4)),
  };
}

/**
 * Computes the normalized center coordinate of an element's DOMRect (e.g. the "Başla" button)
 * for keyboard or gesture-triggered launches.
 */
export function resolvePortalOriginFromRect(
  rect: { left: number; top: number; width: number; height: number } | null | undefined,
  viewportWidth: number,
  viewportHeight: number
): PortalOrigin {
  if (!rect || viewportWidth <= 0 || viewportHeight <= 0) {
    return { ...DEFAULT_PORTAL_ORIGIN };
  }
  return resolvePortalOriginFromPoint(
    rect.left + rect.width * 0.5,
    rect.top + rect.height * 0.5,
    viewportWidth,
    viewportHeight
  );
}

/**
 * Resolves the initial entry phase from URL search params.
 * Clean root launch opens in "welcome"; deep links & autostart go directly to "ready".
 */
export function resolveInitialEntryPhase(
  shouldOpenWelcome: boolean
): AppEntryPhase {
  return shouldOpenWelcome ? "welcome" : "ready";
}

/**
 * Pure phase transition reducer for the launch choreography.
 */
export function advanceEntryPhase(
  current: AppEntryPhase,
  event: "ENTER_REQUESTED" | "PORTAL_COMPLETE" | "SKIP_IMMEDIATE"
): AppEntryPhase {
  if (event === "SKIP_IMMEDIATE") return "ready";
  if (event === "ENTER_REQUESTED") {
    return current === "welcome" ? "transitioning" : current;
  }
  if (event === "PORTAL_COMPLETE") {
    return current === "transitioning" ? "ready" : current;
  }
  return current;
}

/**
 * Tactile tear-open curve:
 * - Immediate fingertip puncture pop right on frame 1 (zero dead lag)
 * - Accelerating elastic rip sweeping outward across the viewport
 * - Silky deceleration as the last obsidian corners clear
 */
export function easePortalExpansion(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // Blend an energetic quintic-out puncture start with smooth cubic-in-out sweep
  const cubicInOut =
    x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const quadOut = 1 - (1 - x) * (1 - x);
  return Number((cubicInOut * 0.52 + quadOut * 0.48).toFixed(5));
}

/**
 * Computes all synchronized visual channels for a given elapsed timestamp.
 */
export function evaluatePortalRevealFrame(
  elapsedMs: number,
  durationMs: number = PORTAL_TRANSITION_DURATION_MS,
  reducedMotion = false
): PortalRevealFrame {
  const safeDuration = Math.max(1, durationMs);
  const progress = Math.max(0, Math.min(1, elapsedMs / safeDuration));

  if (reducedMotion) {
    return {
      progress,
      expansion: progress,
      draftingOpacity: 0,
      draftingScale: 1,
      rimIntensity: 0,
      appScale: 1,
      appOpacity: Number((0.4 + 0.6 * progress).toFixed(4)),
      interactivePassThrough: progress >= 0.5,
    };
  }

  // Zero artificial delay: tear punctures immediately where the finger pressed
  const expansion = easePortalExpansion(progress);

  // Brief tactile puncture shock-ring right at the press origin (0 -> 0.38)
  let draftingOpacity = 0;
  if (progress < 0.08) {
    draftingOpacity = progress / 0.08;
  } else if (progress < 0.42) {
    draftingOpacity = 1 - (progress - 0.08) / 0.34;
  }

  // Crisp torn-fiber luminous rim ignites immediately on press and fades cleanly past corners
  let rimIntensity = 0;
  if (progress < 0.06) {
    rimIntensity = Math.max(0.35, progress / 0.06);
  } else if (progress < 0.8) {
    rimIntensity = 1;
  } else {
    rimIntensity = Math.max(0, 1 - (progress - 0.8) / 0.2);
  }

  const appScale = Number((1.028 - 0.028 * expansion).toFixed(4));
  const appOpacity = Number(
    (0.9 + 0.1 * Math.min(1, expansion * 1.6)).toFixed(4)
  );

  return {
    progress: Number(progress.toFixed(4)),
    expansion,
    draftingOpacity: Number(Math.max(0, Math.min(1, draftingOpacity)).toFixed(4)),
    draftingScale: Number((0.85 + 0.9 * expansion).toFixed(4)),
    rimIntensity: Number(Math.max(0, Math.min(1, rimIntensity)).toFixed(4)),
    appScale,
    appOpacity,
    interactivePassThrough: progress >= PORTAL_INTERACTIVE_THRESHOLD,
  };
}

/**
 * Computes capped backing-buffer resolution for crisp 60/120fps WebGL rendering
 * across phones, tablets, and high-DPI desktops without GPU/SwiftShader bloat.
 */
export function computePortalBufferDimensions(
  viewportWidth: number,
  viewportHeight: number,
  devicePixelRatio: number,
  maxLongestSide = 960
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(viewportWidth));
  const safeH = Math.max(1, Math.round(viewportHeight));
  const clampedDpr = Math.max(1, Math.min(1.5, devicePixelRatio || 1));

  let targetW = Math.round(safeW * clampedDpr);
  let targetH = Math.round(safeH * clampedDpr);
  const longest = Math.max(targetW, targetH);

  if (longest > maxLongestSide) {
    const ratio = maxLongestSide / longest;
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  return { width: targetW, height: targetH };
}

/**
 * Computes the maximum normalized aspect-corrected radial distance from `origin`
 * to the farthest viewport corner, plus organic tear noise headroom so ALL 4 corners
 * clear completely at expansion = 1.0 even when pressed at the bottom edge of a tall phone.
 */
export function computePortalMaxRadius(
  viewportWidth: number,
  viewportHeight: number,
  noiseAmplitude = 0.28,
  origin: PortalOrigin = { x: 0.5, y: 0.5 }
): number {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const aspect = safeW / safeH;
  const ox = clamp01(origin.x);
  const oy = clamp01(origin.y);

  const corners: readonly [number, number][] = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];

  let maxCornerDist = 0;
  for (const [cx, cy] of corners) {
    let dx = cx - ox;
    let dy = cy - oy;
    if (aspect >= 1) {
      dx *= aspect;
    } else {
      dy /= aspect;
    }
    const dist = Math.hypot(dx, dy);
    if (dist > maxCornerDist) {
      maxCornerDist = dist;
    }
  }

  return Number((maxCornerDist + noiseAmplitude + 0.16).toFixed(4));
}
