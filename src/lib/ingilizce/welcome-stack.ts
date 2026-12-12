export type MetallicCardFinish = "platinum" | "champagne" | "obsidian";

export interface WelcomeShowcaseCard {
  id: string;
  word: string;
  tr: string;
  level: string;
  pos: string;
  example: string;
  finish: MetallicCardFinish;
}

export interface WelcomeFanSlotPose {
  x: number;
  y: number;
  rotateZ: number;
  rotateY: number;
  rotateX: number;
  scale: number;
  opacity: number;
  brightness: number;
  zIndex: number;
}

export interface WelcomeSwipeThrow {
  targetX: number;
  peakY: number;
  endY: number;
  targetRotateZ: number;
  targetRotateY: number;
  targetScale: number;
  duration: number;
}

/**
 * Curated vocabulary showcase cards displayed on the brushed-metal entry stack.
 * Every entry reflects authentic high-value vocabulary in the app's lexicon.
 */
export const WELCOME_SHOWCASE_CARDS: readonly WelcomeShowcaseCard[] = [
  {
    id: "ephemeral",
    word: "ephemeral",
    tr: "kısa ömürlü, geçici",
    level: "C1",
    pos: "sıfat",
    example: "Autumn light feels beautifully ephemeral.",
    finish: "platinum",
  },
  {
    id: "resilient",
    word: "resilient",
    tr: "dirençli, çabuk toparlanan",
    level: "B2",
    pos: "sıfat",
    example: "Daily practice builds resilient fluency.",
    finish: "champagne",
  },
  {
    id: "eloquent",
    word: "eloquent",
    tr: "akıcı ve etkileyici",
    level: "C1",
    pos: "sıfat",
    example: "She gave an eloquent, calm answer.",
    finish: "obsidian",
  },
  {
    id: "serendipity",
    word: "serendipity",
    tr: "güzel tesadüf",
    level: "C2",
    pos: "isim",
    example: "Finding the right word feels like serendipity.",
    finish: "platinum",
  },
  {
    id: "luminous",
    word: "luminous",
    tr: "ışıl ışıl, berrak",
    level: "C1",
    pos: "sıfat",
    example: "A luminous sky stretched above the coast.",
    finish: "champagne",
  },
] as const;

export const WELCOME_VISIBLE_STACK_COUNT = 5;

/**
 * Computes the Plasma-inspired 3D angled fan coordinates for each slot (0 = front hero).
 * Cards fan cascading downward-left behind the front brushed-metal hero card,
 * keeping each top-left metallic corner crisp while receding smoothly into shadow.
 */
export function computeWelcomeFanSlot(
  slotIndex: number,
  isCompact: boolean
): WelcomeFanSlotPose {
  const clamped = Math.max(
    0,
    Math.min(WELCOME_VISIBLE_STACK_COUNT - 1, Math.round(slotIndex))
  );

  // Compact mobile (375-430px) vs expansive desktop stage
  const baseX = isCompact ? 38 : 54;
  const baseY = isCompact ? -10 : -8;
  const stepX = isCompact ? 32 : 44;
  const stepY = isCompact ? 14 : 16;

  // Non-linear slight compression for deeper cards creates authentic optical perspective
  const depthCurve = clamped === 0 ? 0 : clamped - 0.045 * clamped * (clamped - 1);

  return {
    x: Math.round(baseX - depthCurve * stepX),
    y: Math.round(baseY + depthCurve * stepY),
    rotateZ: Number((19 - clamped * 4.4).toFixed(2)),
    rotateY: Number((-16 - clamped * 2.2).toFixed(2)),
    rotateX: Number((8 - clamped * 0.8).toFixed(2)),
    scale: Number((1 - clamped * 0.056).toFixed(4)),
    opacity: Number(Math.max(0.28, 1 - clamped * 0.16).toFixed(3)),
    brightness: Number(Math.max(0.42, 1 - clamped * 0.145).toFixed(3)),
    zIndex: WELCOME_VISIBLE_STACK_COUNT - clamped,
  };
}

/**
 * Computes the compressed initial pose before the Act 1 dramatic fan reveal.
 */
export function computeWelcomeRevealOrigin(
  slotIndex: number,
  isCompact: boolean
): Pick<WelcomeFanSlotPose, "x" | "y" | "rotateZ" | "rotateY" | "scale" | "opacity"> {
  const clamped = Math.max(0, Math.min(WELCOME_VISIBLE_STACK_COUNT - 1, slotIndex));
  return {
    x: isCompact ? -12 - clamped * 4 : -18 - clamped * 6,
    y: (isCompact ? 56 : 74) + clamped * 6,
    rotateZ: 6 - clamped * 1.2,
    rotateY: -24,
    scale: Number((0.86 - clamped * 0.035).toFixed(3)),
    opacity: 0,
  };
}

/**
 * Computes the directional exit arc when the top card is swiped left (-1: Tekrarla)
 * or right (+1: Biliyorum), either via live auto-choreography or user drag.
 */
export function computeWelcomeSwipeThrow(
  direction: 1 | -1,
  cardWidth: number,
  reducedMotion = false
): WelcomeSwipeThrow {
  const safeWidth = Math.max(220, Math.min(440, cardWidth || 280));
  if (reducedMotion) {
    return {
      targetX: direction * 28,
      peakY: 0,
      endY: 0,
      targetRotateZ: 19,
      targetRotateY: -16,
      targetScale: 0.96,
      duration: 0.16,
    };
  }

  return {
    targetX: direction * Math.round(Math.max(320, safeWidth * 1.48)),
    peakY: -22,
    endY: direction === 1 ? 38 : 26,
    targetRotateZ: direction === 1 ? 35 : -19,
    targetRotateY: direction === 1 ? 10 : -28,
    targetScale: 0.93,
    duration: 0.68,
  };
}

/**
 * Determines whether an interactive drag on the intro card commits a left/right swipe.
 */
export function shouldCommitWelcomeSwipe(
  offsetX: number,
  velocityX: number
): 1 | -1 | 0 {
  if (offsetX >= 68 || (velocityX >= 360 && offsetX >= 20)) return 1;
  if (offsetX <= -68 || (velocityX <= -360 && offsetX <= -20)) return -1;
  return 0;
}

/**
 * Determines whether an upward swipe on the bottom entry area should dismiss the intro.
 */
export function shouldDismissWelcomeBySwipeUp(
  offsetY: number,
  velocityY: number
): boolean {
  if (offsetY <= -64) return true;
  if (velocityY <= -380 && offsetY <= -18) return true;
  return false;
}

/**
 * Alternates choreography directions cleanly:
 * Step 0 -> +1 (Sağa · Biliyorum), Step 1 -> -1 (Sola · Tekrarla), ...
 */
export function computeNextAutoSwipeDirection(stepCount: number): 1 | -1 {
  return stepCount % 2 === 0 ? 1 : -1;
}

/**
 * Advances the cyclic showcase deck index safely in [0, count - 1].
 */
export function advanceWelcomeDeckIndex(
  currentIndex: number,
  count: number = WELCOME_SHOWCASE_CARDS.length
): number {
  if (count <= 0) return 0;
  return (((currentIndex + 1) % count) + count) % count;
}

/**
 * Returns the ordered visible card slice starting from `headIndex` (slot 0 = front hero).
 */
export function getVisibleWelcomeCards(
  headIndex: number,
  cards: readonly WelcomeShowcaseCard[] = WELCOME_SHOWCASE_CARDS
): WelcomeShowcaseCard[] {
  const n = cards.length;
  if (n === 0) return [];
  const visible = Math.min(WELCOME_VISIBLE_STACK_COUNT, n);
  const out: WelcomeShowcaseCard[] = [];
  for (let i = 0; i < visible; i += 1) {
    const idx = (((headIndex + i) % n) + n) % n;
    out.push(cards[idx]);
  }
  return out;
}

/**
 * Decides whether the Plasma-style interactive welcome stack should open on app boot.
 * Deep links (`?deck=...`, `?mode=...`) and `?autostart=1` bypass directly into the app.
 */
export function shouldShowWelcomeIntro(search: string): boolean {
  if (!search) return true;
  try {
    const params = new URLSearchParams(search);
    if (params.get("autostart") === "1") return false;
    if (params.get("deck")) return false;
    if (params.get("mode")) return false;
    return true;
  } catch {
    return true;
  }
}
