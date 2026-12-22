import type { MobileBottomTabId } from "./resume-deck";

export type PrimaryTabId = "home" | "grammar" | "audio" | "list";

export type AppScreenMode =
  | "decks"
  | "study"
  | "audio-quiz"
  | "list"
  | "grammar"
  | "grammar-lesson";

export type NavDirection = -1 | 0 | 1;

export type TabLayerMode = "active" | "entering" | "exiting" | "hidden";

/**
 * Canonical horizontal order matching BOTH mobile bottom nav and desktop top nav:
 * [0: Anasayfa, 1: Gramer, 2: Duy ve Seç, 3: Sözlük]
 */
export const PRIMARY_TAB_ORDER: readonly PrimaryTabId[] = [
  "home",
  "grammar",
  "audio",
  "list",
] as const;

export const MOBILE_BOTTOM_TAB_ORDER: readonly MobileBottomTabId[] = [
  "cards",
  "grammar",
  "audio-quiz",
  "list",
  "settings",
] as const;

/** Unified ease-out curve for crisp, zero-wobble GPU compositor transitions */
export const NAV_COMPOSITOR_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

export const TAB_ENTER_DURATION_MS = 190;
export const TAB_EXIT_DURATION_MS = 155;
export const OVERLAY_PUSH_DURATION_MS = 205;
export const OVERLAY_POP_DURATION_MS = 175;
export const REDUCED_MOTION_DURATION_MS = 90;

export function getPrimaryTabIndex(tab: PrimaryTabId): number {
  const idx = PRIMARY_TAB_ORDER.indexOf(tab);
  return idx >= 0 ? idx : 0;
}

export function getMobileBottomTabIndex(tab: MobileBottomTabId): number {
  const idx = MOBILE_BOTTOM_TAB_ORDER.indexOf(tab);
  return idx >= 0 ? idx : 0;
}

/**
 * Maps any top-level or drill-down screen to its owning primary tab slot.
 */
export function resolvePrimaryTabFromScreen(
  screen: AppScreenMode,
  homeMode: "cards" | "audio-quiz"
): PrimaryTabId {
  if (screen === "grammar" || screen === "grammar-lesson") {
    return "grammar";
  }
  if (screen === "list") {
    return "list";
  }
  if (screen === "audio-quiz") {
    return "audio";
  }
  if (screen === "decks" && homeMode === "audio-quiz") {
    return "audio";
  }
  return "home";
}

/**
 * Returns true when a hierarchical drill-down overlay sits above the keep-alive tab stage.
 */
export function isOverlayScreen(screen: AppScreenMode): boolean {
  return (
    screen === "study" ||
    screen === "audio-quiz" ||
    screen === "grammar-lesson"
  );
}

/**
 * Computes spatially truthful lateral direction between two primary tabs:
 * - Moving right along the nav rail (e.g. Anasayfa -> Gramer, Gramer -> Duy ve Seç) => +1
 * - Moving left along the nav rail (e.g. Sözlük -> Duy ve Seç, Duy ve Seç -> Anasayfa) => -1
 * - Same tab => 0
 */
export function resolveTabTransitionDirection(
  fromTab: PrimaryTabId,
  toTab: PrimaryTabId
): NavDirection {
  const delta = getPrimaryTabIndex(toTab) - getPrimaryTabIndex(fromTab);
  if (delta > 0) return 1;
  if (delta < 0) return -1;
  return 0;
}

/**
 * Pure keep-alive visibility state machine for each primary tab layer.
 * Guarantees that inactive tabs (and all tabs underneath a settled overlay)
 * stay hidden (`visibility: hidden`, `contain: strict`, `inert`) with zero GPU overdraw.
 */
export function resolveTabLayerMode(params: {
  tab: PrimaryTabId;
  activeTab: PrimaryTabId;
  exitingTab: PrimaryTabId | null;
  overlayActive: boolean;
  overlayTransitioning: boolean;
}): TabLayerMode {
  if (params.overlayActive && !params.overlayTransitioning) {
    return "hidden";
  }
  if (params.tab === params.activeTab) {
    return params.exitingTab !== null ? "entering" : "active";
  }
  if (params.tab === params.exitingTab) {
    return "exiting";
  }
  return "hidden";
}

export interface CompositorMotionSpec {
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
}

/**
 * Pure GPU-only (`transform: translate3d` + `opacity`) keyframes for lateral tab glides.
 * Zero `scale` on full-screen text layers so typography stays razor-sharp on mobile DPR screens.
 */
export function computeTabGlideSpec(
  role: "enter" | "exit",
  direction: 1 | -1,
  reducedMotion: boolean
): CompositorMotionSpec {
  if (reducedMotion) {
    return {
      keyframes:
        role === "enter"
          ? [
              { transform: "translate3d(0, 0, 0)", opacity: 0 },
              { transform: "translate3d(0, 0, 0)", opacity: 1 },
            ]
          : [
              { transform: "translate3d(0, 0, 0)", opacity: 1 },
              { transform: "translate3d(0, 0, 0)", opacity: 0 },
            ],
      options: {
        duration: REDUCED_MOTION_DURATION_MS,
        easing: "ease-out",
        fill: "both",
      },
    };
  }

  if (role === "enter") {
    const startX = direction * 24;
    return {
      keyframes: [
        { transform: `translate3d(${startX}px, 0, 0)`, opacity: 0 },
        { transform: "translate3d(0, 0, 0)", opacity: 1 },
      ],
      options: {
        duration: TAB_ENTER_DURATION_MS,
        easing: NAV_COMPOSITOR_EASING,
        fill: "both",
      },
    };
  }

  const endX = direction * -14;
  return {
    keyframes: [
      { transform: "translate3d(0, 0, 0)", opacity: 1 },
      { transform: `translate3d(${endX}px, 0, 0)`, opacity: 0 },
    ],
    options: {
      duration: TAB_EXIT_DURATION_MS,
      easing: NAV_COMPOSITOR_EASING,
      fill: "both",
    },
  };
}

export type OverlayMotionRole =
  | "push-enter"
  | "push-underlay"
  | "pop-exit"
  | "pop-underlay";

/**
 * Pure GPU-only (`transform: translate3d` + `opacity`) keyframes for hierarchical
 * push/pop drill-down screens (`StudyScreen`, `AudioQuizScreen`, `GrammarLessonScreen`)
 * layered cleanly above the keep-alive tab stage.
 */
export function computeOverlayGlideSpec(
  role: OverlayMotionRole,
  reducedMotion: boolean
): CompositorMotionSpec {
  if (reducedMotion) {
    const isEntering = role === "push-enter" || role === "pop-underlay";
    return {
      keyframes: isEntering
        ? [
            { transform: "translate3d(0, 0, 0)", opacity: 0 },
            { transform: "translate3d(0, 0, 0)", opacity: 1 },
          ]
        : [
            { transform: "translate3d(0, 0, 0)", opacity: 1 },
            { transform: "translate3d(0, 0, 0)", opacity: 0 },
          ],
      options: {
        duration: REDUCED_MOTION_DURATION_MS,
        easing: "ease-out",
        fill: "both",
      },
    };
  }

  switch (role) {
    case "push-enter":
      return {
        keyframes: [
          { transform: "translate3d(32px, 0, 0)", opacity: 0 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ],
        options: {
          duration: OVERLAY_PUSH_DURATION_MS,
          easing: NAV_COMPOSITOR_EASING,
          fill: "both",
        },
      };
    case "push-underlay":
      return {
        keyframes: [
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
          { transform: "translate3d(-14px, 0, 0)", opacity: 0.9 },
        ],
        options: {
          duration: OVERLAY_PUSH_DURATION_MS,
          easing: NAV_COMPOSITOR_EASING,
          fill: "both",
        },
      };
    case "pop-exit":
      return {
        keyframes: [
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
          { transform: "translate3d(32px, 0, 0)", opacity: 0 },
        ],
        options: {
          duration: OVERLAY_POP_DURATION_MS,
          easing: NAV_COMPOSITOR_EASING,
          fill: "both",
        },
      };
    case "pop-underlay":
      return {
        keyframes: [
          { transform: "translate3d(-14px, 0, 0)", opacity: 0.9 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ],
        options: {
          duration: OVERLAY_POP_DURATION_MS + 15,
          easing: NAV_COMPOSITOR_EASING,
          fill: "both",
        },
      };
  }
}

/**
 * Pure helper to mark a tab as mounted inside the keep-alive registry without
 * mutating previous state or re-creating the object if already mounted.
 */
export function markTabMounted(
  prev: Record<PrimaryTabId, boolean>,
  tab: PrimaryTabId
): Record<PrimaryTabId, boolean> {
  if (prev[tab]) return prev;
  return { ...prev, [tab]: true };
}
