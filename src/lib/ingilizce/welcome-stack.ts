export type MetallicCardFinish =
  | "revolut"
  | "emerald"
  | "platinum"
  | "champagne"
  | "sapphire"
  | "obsidian";

export interface WelcomeShowcaseCard {
  id: string;
  word: string;
  ipa: string;
  tr: string;
  level: string;
  pos: string;
  example: string;
  finish: MetallicCardFinish;
}

export interface WelcomeCardDimensions {
  width: number;
  height: number;
  stageHeight: number;
  isShortViewport: boolean;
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

export interface WelcomeHeroPose {
  x: number;
  y: number;
  scale: number;
  rotateZ: number;
  rotateY: number;
  rotateX: number;
  opacity: number;
}

export interface WelcomeSpiralPlate {
  index: number;
  scale: number;
  rotateDeg: number;
  offsetX: number;
  offsetY: number;
  opacity: number;
  rimOpacity: number;
  fillTop: string;
  fillBottom: string;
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
 * Curated vocabulary showcase cards displayed on the vertical anodized metal entry stage.
 * Card 1 leads with the signature Revolut-inspired cobalt-to-magenta anodized satin finish,
 * followed by curated luxury metallic finishes as the user swipes through the deck.
 */
export const WELCOME_SHOWCASE_CARDS: readonly WelcomeShowcaseCard[] = [
  {
    id: "ephemeral",
    word: "ephemeral",
    ipa: "/ɪˈfem.ər.əl/",
    tr: "kısa ömürlü, geçici",
    level: "C1",
    pos: "sıfat",
    example: "Fall light feels beautifully ephemeral.",
    finish: "revolut",
  },
  {
    id: "resilient",
    word: "resilient",
    ipa: "/rɪˈzɪl.jənt/",
    tr: "dirençli, çabuk toparlanan",
    level: "B2",
    pos: "sıfat",
    example: "Daily practice builds resilient fluency.",
    finish: "emerald",
  },
  {
    id: "eloquent",
    word: "eloquent",
    ipa: "/ˈel.ə.kwənt/",
    tr: "akıcı ve etkileyici",
    level: "C1",
    pos: "sıfat",
    example: "She gave an eloquent, calm answer.",
    finish: "platinum",
  },
  {
    id: "serendipity",
    word: "serendipity",
    ipa: "/ˌser.ənˈdɪp.ə.ti/",
    tr: "güzel tesadüf",
    level: "C2",
    pos: "isim",
    example: "Finding the right word feels like serendipity.",
    finish: "champagne",
  },
  {
    id: "luminous",
    word: "luminous",
    ipa: "/ˈluː.mə.nəs/",
    tr: "ışıl ışıl, berrak",
    level: "C1",
    pos: "sıfat",
    example: "A luminous sky stretched above the coast.",
    finish: "sapphire",
  },
] as const;

export const WELCOME_VISIBLE_STACK_COUNT = 5;
export const WELCOME_SPIRAL_PLATE_COUNT = 13;

/**
 * Computes responsive vertical (portrait) card dimensions and stage height so the
 * sculpted vertical centerpiece card + architectural obsidian spiral + bold 2-line
 * headline + high-contrast pill CTA fit comfortably across desktop, standard mobile,
 * and compact mobile viewports without clipping.
 */
export function computeWelcomeCardDimensions(
  isCompact: boolean,
  viewportHeight = 844
): WelcomeCardDimensions {
  const safeHeight =
    Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 844;

  if (isCompact) {
    if (safeHeight < 740) {
      return {
        width: 192,
        height: 278,
        stageHeight: 330,
        isShortViewport: true,
      };
    }
    return {
      width: 222,
      height: 322,
      stageHeight: 396,
      isShortViewport: false,
    };
  }

  if (safeHeight < 780) {
    return {
      width: 224,
      height: 324,
      stageHeight: 386,
      isShortViewport: true,
    };
  }

  return {
    width: 256,
    height: 370,
    stageHeight: 454,
    isShortViewport: false,
  };
}

/**
 * Computes the dramatic Act 1 macro zoomed-in entrance pose and settled 3D vertical
 * centerpiece pose inspired by the Revolut Card Ready reveal:
 * - Macro pose: large rotated card corner sweeping downward from upper edge
 * - Settled pose: poised vertical perspective angled gracefully against the obsidian spiral
 */
export function computeWelcomeHeroEntrance(isCompact: boolean): {
  macro: WelcomeHeroPose;
  settled: WelcomeHeroPose;
  cradleNext: WelcomeHeroPose;
} {
  return {
    macro: {
      x: isCompact ? -12 : -20,
      y: isCompact ? -156 : -196,
      scale: isCompact ? 2.22 : 2.32,
      rotateZ: 34,
      rotateY: -18,
      rotateX: 16,
      opacity: 1,
    },
    settled: {
      x: 0,
      y: isCompact ? -4 : 2,
      scale: 1,
      rotateZ: -9.5,
      rotateY: -9.5,
      rotateX: 7.5,
      opacity: 1,
    },
    cradleNext: {
      x: isCompact ? -6 : -8,
      y: isCompact ? 4 : 10,
      scale: 0.935,
      rotateZ: -15.5,
      rotateY: -12,
      rotateX: 7,
      opacity: 0.72,
    },
  };
}

/**
 * Computes concentric sculpted matte-obsidian architectural spiral plates arranged
 * behind the vertical hero card. Outer plates expand logarithmically while stepping
 * cleanly in rotation so each plate's directional silver-graphite rim catches key light.
 */
export function computeWelcomeSpiralPlates(
  plateCount: number = WELCOME_SPIRAL_PLATE_COUNT
): WelcomeSpiralPlate[] {
  const safeCount = Math.max(5, Math.min(20, Math.round(plateCount)));
  const plates: WelcomeSpiralPlate[] = [];

  for (let i = 0; i < safeCount; i += 1) {
    const progress = i / Math.max(1, safeCount - 1);
    // Exponential scale expansion creates genuine deep architectural perspective
    const scale = Number((1.08 * Math.pow(1.132, i)).toFixed(4));
    // Smooth clockwise rotational cascade radiating outward from behind the hero card
    const rotateDeg = Number((-9.5 + (i + 1) * 11.4).toFixed(2));
    // Gentle spiral pivot drift adds organic architectural motion
    const rad = ((i + 1) * 14 * Math.PI) / 180;
    const drift = i * 2.2;
    const offsetX = Number((Math.cos(rad) * drift * 0.45).toFixed(2));
    const offsetY = Number((Math.sin(rad) * drift * 0.35 + i * 1.4).toFixed(2));

    // Inner plates are crisp obsidian graphite; outer plates recede smoothly into darkness
    const opacity = Number(Math.max(0.24, 1 - progress * 0.64).toFixed(3));
    const rimOpacity = Number(Math.max(0.055, 0.24 - progress * 0.165).toFixed(3));

    const topShade = Math.round(33 - progress * 15);
    const botShade = Math.round(10 - progress * 5);

    plates.push({
      index: i,
      scale,
      rotateDeg,
      offsetX,
      offsetY,
      opacity,
      rimOpacity,
      fillTop: `rgb(${topShade}, ${topShade + 1}, ${topShade + 4})`,
      fillBottom: `rgb(${botShade}, ${botShade}, ${botShade + 2})`,
    });
  }

  return plates;
}

export interface WelcomeSpiralCanvasSpec {
  /** Backing pixel size for outer vortex canvas */
  pixelSize: number;
  /** CSS display size in px for outer vortex canvas */
  displaySize: number;
  /** Backing pixel size for mid counter-swaying architectural ring canvas */
  midPixelSize: number;
  /** CSS display size in px for mid counter-swaying architectural ring canvas */
  midDisplaySize: number;
  /** Backing pixel size for tighter inner sculptural cradle canvas */
  innerPixelSize: number;
  /** CSS display size in px for inner sculptural cradle canvas */
  innerDisplaySize: number;
  /** Effective backing scale ratio (pixelSize / displaySize) */
  dpr: number;
}

/**
 * Computes optimal zero-waste backing resolution for the 3-ring pre-baked obsidian spiral.
 * Ratios (1.0 / 0.76 / 0.54) match the world extents (1040 / 790 / 560) so all 3 independently
 * animated rings share the exact same world-to-pixel scale with zero visual seam and minimal fill-rate.
 */
export function computeWelcomeSpiralCanvasSize(
  viewportWidth: number,
  viewportHeight: number,
  devicePixelRatio = 1
): WelcomeSpiralCanvasSpec {
  const safeW = Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 390;
  const safeH = Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : 844;
  const isCompact = safeW < 768;

  const displaySize = isCompact
    ? Math.round(Math.min(540, Math.max(440, safeW * 1.32)))
    : Math.round(Math.min(920, Math.max(660, Math.min(safeW, safeH) * 1.02)));

  const maxPixelSize = isCompact ? 420 : 680;
  const clampedDpr = Math.max(1, Math.min(1.4, devicePixelRatio || 1));
  const pixelSize = Math.min(maxPixelSize, Math.round(displaySize * clampedDpr));

  const midDisplaySize = Math.round(displaySize * 0.76);
  const midPixelSize = Math.min(
    isCompact ? 340 : 540,
    Math.round(midDisplaySize * clampedDpr)
  );

  const innerDisplaySize = Math.round(displaySize * 0.54);
  const innerPixelSize = Math.min(
    isCompact ? 260 : 410,
    Math.round(innerDisplaySize * clampedDpr)
  );

  return {
    pixelSize,
    displaySize,
    midPixelSize,
    midDisplaySize,
    innerPixelSize,
    innerDisplaySize,
    dpr: Number((pixelSize / displaySize).toFixed(3)),
  };
}

/**
 * Splits concentric spiral plates into two parallax layers (back-to-front draw order):
 * - outerPlates (indices splitIndex..n-1): wide architectural vortex blooming clockwise
 * - innerPlates (indices 0..splitIndex-1): sculptural inner cradle counter-rotating with card
 */
export function splitWelcomeSpiralLayers(
  plates: readonly WelcomeSpiralPlate[],
  innerCount = 5
): {
  outerPlates: WelcomeSpiralPlate[];
  innerPlates: WelcomeSpiralPlate[];
} {
  const safeSplit = Math.max(1, Math.min(plates.length - 1, Math.round(innerCount)));
  // Reverse each slice so painters algorithm draws outermost plate first, innermost on top
  const outerPlates = [...plates.slice(safeSplit)].reverse();
  const innerPlates = [...plates.slice(0, safeSplit)].reverse();
  return { outerPlates, innerPlates };
}

/**
 * Splits concentric spiral plates into 3 independent kinetic GPU rings (back-to-front painter's order):
 * - outerPlates (indices 8..n-1): deep horizon ring swaying gently clockwise
 * - midPlates (indices 4..7): middle architectural ring counter-swaying for organic depth ripple
 * - innerPlates (indices 0..3): inner sculptural cradle swaying + coupling 1:1 with card drag
 */
export function splitWelcomeSpiralThreeRings(
  plates: readonly WelcomeSpiralPlate[]
): {
  outerPlates: WelcomeSpiralPlate[];
  midPlates: WelcomeSpiralPlate[];
  innerPlates: WelcomeSpiralPlate[];
} {
  const n = plates.length;
  const innerEnd = Math.min(n - 2, 4);
  const midEnd = Math.min(n - 1, 8);
  return {
    outerPlates: [...plates.slice(midEnd)].reverse(),
    midPlates: [...plates.slice(innerEnd, midEnd)].reverse(),
    innerPlates: [...plates.slice(0, innerEnd)].reverse(),
  };
}

export interface WelcomeDragPhysics {
  rotateZ: number;
  rotateY: number;
  liftY: number;
  sheenOffsetPercent: number;
  knownIntensity: number;
  repeatIntensity: number;
  nextScale: number;
  nextOpacity: number;
  nextYOffset: number;
  nextDimOpacity: number;
  spiralCouplingDeg: number;
  midSpiralCouplingDeg: number;
}

/**
 * Pure 1:1 tactile drag physics mapping horizontal offset `dragX` into synchronized
 * 3D card tilt, specular light shift, continuous directional stamp opacity, dead-center
 * next-card rise (ALWAYS x = 0), and counter-torqued spiral mechanical coupling.
 */
export function computeWelcomeDragPhysics(
  dragX: number,
  settled: Pick<WelcomeHeroPose, "rotateZ" | "rotateY">
): WelcomeDragPhysics {
  const clamped = Math.max(-240, Math.min(240, Number.isFinite(dragX) ? dragX : 0));
  const norm = clamped / 220;
  const absNorm = Math.min(1, Math.abs(clamped) / 145);

  const knownIntensity =
    clamped > 14 ? Math.min(1, (clamped - 14) / 72) : 0;
  const repeatIntensity =
    clamped < -14 ? Math.min(1, (-clamped - 14) / 72) : 0;

  return {
    rotateZ: Number((settled.rotateZ + norm * 16.5).toFixed(2)),
    rotateY: Number((settled.rotateY + norm * 15).toFixed(2)),
    liftY: Number((-Math.min(12, absNorm * 12)).toFixed(2)),
    sheenOffsetPercent: Number((norm * 68).toFixed(2)),
    knownIntensity: Number(knownIntensity.toFixed(3)),
    repeatIntensity: Number(repeatIntensity.toFixed(3)),
    nextScale: Number((0.935 + absNorm * 0.055).toFixed(4)),
    nextOpacity: 1,
    nextYOffset: Number(((1 - absNorm) * 10).toFixed(2)),
    nextDimOpacity: Number((0.36 - absNorm * 0.3).toFixed(3)),
    spiralCouplingDeg: Number((norm * 6.8).toFixed(2)),
    midSpiralCouplingDeg: Number((-norm * 3.4).toFixed(2)),
  };
}

export interface WelcomePromotionStart {
  x: number;
  y: number;
  scale: number;
  dimOpacity: number;
}

/**
 * Computes the exact dead-center starting pose when the cradled next card promotes into
 * the front slot at commit time, eliminating any backward scale jump, brightness flash,
 * or horizontal side-entry artifact.
 */
export function computeWelcomePromotionStart(
  dragXAtCommit: number,
  settledY: number
): WelcomePromotionStart {
  const clamped = Math.max(-240, Math.min(240, Number.isFinite(dragXAtCommit) ? dragXAtCommit : 0));
  const absNorm = Math.min(1, Math.abs(clamped) / 145);
  return {
    x: 0,
    y: Number((settledY + (1 - absNorm) * 10).toFixed(2)),
    scale: Number((0.935 + absNorm * 0.055).toFixed(4)),
    dimOpacity: Number((0.36 - absNorm * 0.3).toFixed(3)),
  };
}

/**
 * Computes the sculpted 3D portrait fan coordinates for each slot (0 = front hero).
 * Preserved as a pure geometric helper for fanned deck inspection and unit test contracts.
 */
export function computeWelcomeFanSlot(
  slotIndex: number,
  isCompact: boolean
): WelcomeFanSlotPose {
  const clamped = Math.max(
    0,
    Math.min(WELCOME_VISIBLE_STACK_COUNT - 1, Math.round(slotIndex))
  );

  const baseX = isCompact ? 40 : 66;
  const baseY = isCompact ? -6 : 2;
  const stepX = isCompact ? 29 : 46;
  const stepY = isCompact ? 9 : 11;

  const depthCurve = clamped === 0 ? 0 : clamped - 0.04 * clamped * (clamped - 1);

  return {
    x: Math.round(baseX - depthCurve * stepX),
    y: Math.round(baseY + depthCurve * stepY),
    rotateZ: Number((9.5 - clamped * 6.0).toFixed(2)),
    rotateY: Number((-11.5 - clamped * 2.1).toFixed(2)),
    rotateX: Number((5.2 - clamped * 0.65).toFixed(2)),
    scale: Number((1 - clamped * 0.052).toFixed(4)),
    opacity: Number(Math.max(0.38, 1 - clamped * 0.145).toFixed(3)),
    brightness: Number(Math.max(0.46, 1 - clamped * 0.132).toFixed(3)),
    zIndex: WELCOME_VISIBLE_STACK_COUNT - clamped,
  };
}

/**
 * Computes the compressed initial pose before a deck reveal.
 */
export function computeWelcomeRevealOrigin(
  slotIndex: number,
  isCompact: boolean
): Pick<WelcomeFanSlotPose, "x" | "y" | "rotateZ" | "rotateY" | "scale" | "opacity"> {
  const clamped = Math.max(0, Math.min(WELCOME_VISIBLE_STACK_COUNT - 1, slotIndex));
  return {
    x: isCompact ? -10 - clamped * 4 : -16 - clamped * 6,
    y: (isCompact ? 52 : 68) + clamped * 6,
    rotateZ: 3 - clamped * 1.4,
    rotateY: -22,
    scale: Number((0.86 - clamped * 0.032).toFixed(3)),
    opacity: 0,
  };
}

/**
 * Computes the directional exit arc when the top vertical card is swiped left
 * (-1: Tekrarla) or right (+1: Biliyorum), either via auto-choreography or user drag.
 */
export function computeWelcomeSwipeThrow(
  direction: 1 | -1,
  cardWidth: number,
  reducedMotion = false
): WelcomeSwipeThrow {
  const safeWidth = Math.max(180, Math.min(440, cardWidth || 236));
  if (reducedMotion) {
    return {
      targetX: direction * 26,
      peakY: 0,
      endY: 0,
      targetRotateZ: -9.5,
      targetRotateY: -9.5,
      targetScale: 0.96,
      duration: 0.16,
    };
  }

  return {
    targetX: direction * Math.round(Math.max(320, safeWidth * 1.62)),
    peakY: -24,
    endY: direction === 1 ? 30 : 26,
    targetRotateZ: direction === 1 ? 24 : -28,
    targetRotateY: direction === 1 ? 14 : -24,
    targetScale: 0.91,
    duration: 0.64,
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
 * Decides whether the interactive welcome intro should open on app boot.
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
