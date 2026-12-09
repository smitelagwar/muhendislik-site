import type { Transition } from "framer-motion";

/**
 * Critically damped, ultra-responsive UI springs inspired by
 * Runmo (60fps.design) and Emil Kowalski's Vaul / animations.dev motion tokens.
 * Compositor-only transforms and opacity for reliable 60fps on mobile devices.
 */

/** Smooth deceleration curve matching iOS / Runmo dissolve transitions */
export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_RUNMO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Critically damped spring for screens, cards, and modals (zero wobble) */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.9,
};

/** Fluid spring for Vaul-style bottom sheets and popovers */
export const SPRING_SHEET: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 34,
  mass: 0.95,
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

/** Runmo dial arc drawing spring */
export const SPRING_DIAL_DRAW: Transition = {
  duration: 1.05,
  ease: EASE_OUT_EXPO,
};

/** Screen transition variants (subtle scale + vertical float, GPU-only) */
export const SCREEN_TRANSITION: Transition = {
  duration: 0.22,
  ease: EASE_OUT_EXPO,
};
