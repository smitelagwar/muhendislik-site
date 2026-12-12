import type { Transition } from "motion/react";

/**
 * Critically damped, ultra-responsive UI springs and physical card motion math
 * inspired by Runmo (60fps.design) and iOS / Emil Kowalski's motion craft.
 * Strictly compositor-only transforms and opacity for rock-solid 60fps.
 */

/** Smooth deceleration curve matching iOS / Runmo dissolve transitions */
export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_RUNMO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Weighted, readable card-throw curve:
 * Unlike EASE_OUT_EXPO (which jumps ~80% in the first 3 frames and looks like
 * teleportation), this curve accelerates with physical momentum and glides out
 * smoothly so the eye registers the directional tint, tilt, and arc.
 */
export const EASE_CARD_THROW: [number, number, number, number] = [
  0.22, 0.72, 0.28, 1,
];

/** Calm, unhurried glide curve for hands-free Listening Mode auto-advance */
export const EASE_GENTLE_GLIDE: [number, number, number, number] = [
  0.25, 0.88, 0.32, 1,
];

/** Critically damped spring for screens, cards, and modals (zero wobble) */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.9,
};

/** Silky promotion spring when the next card rises from depth slot to active */
export const SPRING_DECK_PROMOTE: Transition = {
  type: "spring",
  stiffness: 310,
  damping: 30,
  mass: 0.92,
};

/** Expressive reverse-return spring when an undone card swoops back onto the deck */
export const SPRING_CARD_UNDO: Transition = {
  type: "spring",
  stiffness: 290,
  damping: 27,
  mass: 0.95,
};

/** Fluid spring for Vaul-style bottom sheets */
export const SPRING_SHEET: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 34,
  mass: 0.95,
};

/** Crisp critically-damped spring for floating popovers and word lookup cards */
export const SPRING_POPOVER: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 36,
  mass: 0.8,
};

/** Shared-element segmented tab indicator spring */
export const SPRING_TAB: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 38,
  mass: 0.85,
};

/** Tactile micro-press detent for floating dock and circular icon controls */
export const SPRING_BUTTON: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 28,
  mass: 0.75,
};

/** Card spring-back when swipe is released below threshold */
export const SPRING_CARD_RETURN = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

/** Unified critically-damped spring for card header layout & back-panel reveal */
export const SPRING_CARD_REVEAL: Transition = {
  type: "spring",
  stiffness: 360,
  damping: 32,
  mass: 0.85,
};

/** Snappy compositor spring for horizontal sentence carousel slides */
export const SPRING_CAROUSEL_SLIDE = {
  type: "spring" as const,
  stiffness: 460,
  damping: 36,
  mass: 0.72,
};

/** Unified slide transition for horizontal sentence carousel */
export const CAROUSEL_SLIDE_TRANSITION: Transition = {
  x: SPRING_CAROUSEL_SLIDE,
  opacity: { duration: 0.14, ease: "easeOut" },
  scale: { duration: 0.16, ease: "easeOut" },
};

/** Spring config for useSpring(dragProgress) depth-card breathing inertia */
export const SPRING_STACK_BREATHE = {
  stiffness: 340,
  damping: 30,
  mass: 0.65,
};

/** Runmo dial arc drawing spring */
export const SPRING_DIAL_DRAW: Transition = {
  duration: 1.05,
  ease: EASE_OUT_EXPO,
};

/** Screen transition timing (simultaneous directional cross-glide, GPU-only) */
export const SCREEN_TRANSITION: Transition = {
  duration: 0.24,
  ease: EASE_OUT_EXPO,
};

export type CardExitMode = "button" | "drag" | "listening";

export interface CardExitTrajectoryInput {
  direction: 1 | -1;
  startX: number;
  startRotate?: number;
  releaseVelocityX?: number;
  cardWidth: number;
  mode: CardExitMode;
  reducedMotion?: boolean;
}

export interface CardExitTrajectory {
  targetX: number;
  peakY: number;
  endY: number;
  targetRotate: number;
  targetScale: number;
  duration: number;
  ease: [number, number, number, number];
  opacityKeyframes: [number, number, number];
  opacityTimes: [number, number, number];
}

/**
 * Computes a physically grounded exit arc for a dismissed flashcard.
 * - `button`: intentional parabolic toss (slight upward lift, then smooth drop
 *   and rotation) over ~380ms so clicking X / ✓ feels weighted, never teleported.
 * - `drag`: continues seamlessly from the finger's exact release position and
 *   velocity so fast flicks feel crisp while slow releases still arc gracefully.
 * - `listening`: calm editorial drift for hands-free auto-advance.
 */
export function computeCardExitTrajectory(
  input: CardExitTrajectoryInput
): CardExitTrajectory {
  const safeWidth = Math.max(260, Math.min(640, input.cardWidth || 360));
  const dir = input.direction;

  if (input.reducedMotion) {
    return {
      targetX: dir * 24,
      peakY: 0,
      endY: 0,
      targetRotate: 0,
      targetScale: 0.985,
      duration: 0.14,
      ease: EASE_OUT_EXPO,
      opacityKeyframes: [1, 0.5, 0],
      opacityTimes: [0, 0.5, 1],
    };
  }

  if (input.mode === "listening") {
    return {
      targetX: -Math.round(safeWidth * 0.36),
      peakY: -6,
      endY: -14,
      targetRotate: -3.2,
      targetScale: 0.96,
      duration: 0.34,
      ease: EASE_GENTLE_GLIDE,
      opacityKeyframes: [1, 0.72, 0],
      opacityTimes: [0, 0.55, 1],
    };
  }

  const exitDistance = Math.max(460, Math.round(safeWidth * 1.38));
  const targetX = dir * exitDistance;

  if (input.mode === "drag") {
    const remainingDistance = Math.max(
      120,
      Math.abs(targetX - input.startX)
    );
    const distanceFactor = Math.min(1, remainingDistance / exitDistance);
    const absVel = Math.abs(input.releaseVelocityX ?? 0);
    const velocityTrim = Math.min(0.11, absVel / 14000);
    const duration = Math.max(
      0.22,
      Math.min(0.36, 0.22 + distanceFactor * 0.14 - velocityTrim)
    );
    const targetRotate = dir * (13 + Math.min(5, absVel / 900));

    return {
      targetX,
      peakY: -10,
      endY: 28,
      targetRotate: Number(targetRotate.toFixed(1)),
      targetScale: 0.945,
      duration: Number(duration.toFixed(3)),
      ease: EASE_CARD_THROW,
      opacityKeyframes: [1, 0.92, 0],
      opacityTimes: [0, 0.55, 1],
    };
  }

  // mode === "button" (X / ✓ button click or ArrowLeft / ArrowRight)
  return {
    targetX,
    peakY: -15,
    endY: 36,
    targetRotate: dir * 15,
    targetScale: 0.94,
    duration: 0.38,
    ease: EASE_CARD_THROW,
    opacityKeyframes: [1, 0.95, 0],
    opacityTimes: [0, 0.58, 1],
  };
}

export type CardUndoEntryPose = {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
};

/**
 * Computes the starting off-screen pose when an undone card swoops back in
 * from the exact side it was dismissed to.
 */
export function computeCardUndoEntry(
  lastDirection: 1 | -1,
  cardWidth: number,
  reducedMotion = false
): CardUndoEntryPose {
  if (reducedMotion) {
    return {
      x: lastDirection * 18,
      y: 0,
      rotate: 0,
      scale: 0.985,
      opacity: 0,
    };
  }

  const safeWidth = Math.max(260, Math.min(640, cardWidth || 360));
  return {
    x: lastDirection * Math.min(360, Math.round(safeWidth * 0.85)),
    y: 22,
    rotate: lastDirection * 11,
    scale: 0.945,
    opacity: 0.82,
  };
}

export interface StackSlotPose {
  scale: number;
  y: number;
  opacity: number;
}

const STACK_BASE_POSES: readonly StackSlotPose[] = [
  { scale: 1, y: 0, opacity: 1 },
  { scale: 0.956, y: 10, opacity: 0.92 },
  { scale: 0.912, y: 19, opacity: 0.65 },
];

/**
 * Computes smoothly interpolated stack depth transforms for cards behind the
 * active card (`depth = 0, 1, 2`) as the top card is dragged (`dragProgress ∈ [0, 1]`).
 */
export function computeStackSlotPose(
  depth: 0 | 1 | 2,
  dragProgress: number
): StackSlotPose {
  const t = Math.max(0, Math.min(1, dragProgress));
  if (depth === 0) {
    return STACK_BASE_POSES[0];
  }
  const from = STACK_BASE_POSES[depth];
  const to = STACK_BASE_POSES[depth - 1];
  return {
    scale: Number((from.scale + (to.scale - from.scale) * t).toFixed(4)),
    y: Number((from.y + (to.y - from.y) * t).toFixed(2)),
    opacity: Number((from.opacity + (to.opacity - from.opacity) * t).toFixed(3)),
  };
}

/**
 * Directional screen navigation variants:
 * - `direction = 1` (deeper into study / quiz / word list): gentle forward glide
 * - `direction = -1` (returning to deck home): natural reverse pop-back
 */
export function computeScreenTransitionVariants(direction: 1 | -1) {
  return {
    initial: {
      opacity: 0,
      x: direction * 20,
      scale: direction === 1 ? 0.988 : 0.984,
    },
    animate: {
      opacity: 1,
      x: 0,
      scale: 1,
    },
    exit: {
      opacity: 0,
      x: direction * -16,
      scale: direction === 1 ? 0.986 : 0.99,
    },
  };
}

/**
 * Dynamic screen variants consumed via `<AnimatePresence mode="popLayout" custom={navDirection}>`
 * so exiting screens always glide out in the latest navigation direction with zero blank-frame gap.
 */
export const SCREEN_VARIANTS = {
  initial: (direction: 1 | -1) =>
    computeScreenTransitionVariants(direction).initial,
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (direction: 1 | -1) => computeScreenTransitionVariants(direction).exit,
};

/**
 * Shared physics threshold for mobile drag-to-dismiss bottom sheets and docks.
 * Requires intentional downward drag distance OR brisk downward flick velocity.
 */
export function shouldDismissSheetDrag(
  offsetY: number,
  velocityY: number,
  options?: {
    distanceThreshold?: number;
    velocityThreshold?: number;
  }
): boolean {
  const distanceThreshold = options?.distanceThreshold ?? 84;
  const velocityThreshold = options?.velocityThreshold ?? 400;
  if (offsetY > distanceThreshold) return true;
  if (velocityY > velocityThreshold && offsetY >= 16) return true;
  return false;
}

/** Smooth critically-damped spring for in-card overlays (Hint, Word Network, X-Ray) */
export const SPRING_OVERLAY: Transition = {
  type: "spring",
  stiffness: 430,
  damping: 36,
  mass: 0.82,
};

/** Snappy tactile pop for checkmarks, badges, and micro-confirmations */
export const SPRING_MICRO_POP: Transition = {
  type: "spring",
  stiffness: 560,
  damping: 30,
  mass: 0.65,
};

/**
 * Mobil tarayıcı adres çubuğu gizlenip açıldığında yaşanan küçük dikey
 * yükseklik oynamalarında kelime sözlüğü popover'ının yanlışlıkla kapanmasını önler.
 * Yalnızca yatay genişlik değiştiğinde veya 120px'ten büyük dikey boyut değişiminde kapatır.
 */
export function shouldCloseOnViewportResize(
  prev: { width: number; height: number },
  next: { width: number; height: number }
): boolean {
  if (Math.abs(next.width - prev.width) >= 12) return true;
  if (Math.abs(next.height - prev.height) >= 120) return true;
  return false;
}

/**
 * Önbellekten hızlı açılan sıcak başlatmalarda (elapsedMs <= 160ms) yapay bekleme
 * süresini dramatik biçimde kısaltır; soğuk açılışlarda akıcı geçişi korur.
 */
export function computeFreshLoaderDurations(
  elapsedSinceMountMs: number,
  reducedMotion = false
): { readyDelayMs: number; exitDelayMs: number } {
  if (reducedMotion) {
    return { readyDelayMs: 0, exitDelayMs: 90 };
  }
  if (elapsedSinceMountMs <= 160) {
    return { readyDelayMs: 55, exitDelayMs: 170 };
  }
  return { readyDelayMs: 120, exitDelayMs: 260 };
}

/**
 * Geri al (Undo) yığınındaki son kaydın gerçekten aktif kuyruktaki bir önceki kartla
 * eşleştiğini doğrular (bölüm filtresi değiştirildikten sonra yanlış kartı geri almayı önler).
 */
export function canUndoQueueEntry(params: {
  lastUndo: { id: string; deckId?: string } | undefined;
  deckId: string;
  queueIndex: number;
  previousQueueItemId: string | undefined;
}): boolean {
  if (!params.lastUndo) return false;
  if (params.queueIndex <= 0) return false;
  if (params.lastUndo.deckId !== params.deckId) return false;
  if (
    params.previousQueueItemId !== undefined &&
    params.lastUndo.id !== params.previousQueueItemId
  ) {
    return false;
  }
  return true;
}

/**
 * Critically damped push/pop spring for native-feeling categorized settings
 * drill-down transitions. Zero bounce, GPU-only (transform + opacity).
 */
export const SPRING_SETTINGS_DRILL: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 35,
  mass: 0.7,
  restDelta: 0.5,
  restSpeed: 10,
};

export interface SettingsDrillVariants {
  initial: { x: number; opacity: number };
  animate: { x: number; opacity: number };
  exit: { x: number; opacity: number };
}

/**
 * Pure directional push/pop variants for settings category drill-down.
 * Forward (+1): enters from right, exits subtly left.
 * Back (-1): enters from left, exits subtly right.
 */
export function computeSettingsDrillVariants(
  direction: 1 | -1,
  reducedMotion: boolean
): SettingsDrillVariants {
  if (reducedMotion) {
    return {
      initial: { x: 0, opacity: 0 },
      animate: { x: 0, opacity: 1 },
      exit: { x: 0, opacity: 0 },
    };
  }
  return {
    initial: { x: direction * 28, opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: direction * -20, opacity: 0 },
  };
}

export const SETTINGS_DRILL_VARIANTS = {
  initial: (direction: 1 | -1) => ({ x: direction * 28, opacity: 0 }),
  animate: { x: 0, opacity: 1 },
  exit: (direction: 1 | -1) => ({ x: direction * -20, opacity: 0 }),
};
