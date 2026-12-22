"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  animate,
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { Check, X } from "lucide-react";
import cardMetalPlatinum from "@/assets/images/card_metal_platinum_1797077594412.jpg";
import cardMetalChampagne from "@/assets/images/card_metal_champagne_1797077594634.jpg";
import cardMetalObsidian from "@/assets/images/card_metal_obsidian_1797077591908.jpg";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_CARD_THROW,
  EASE_OUT_EXPO,
  SPRING_BUTTON,
} from "@/lib/ingilizce/motion-presets";
import {
  advanceWelcomeDeckIndex,
  computeNextAutoSwipeDirection,
  computeWelcomeCardDimensions,
  computeWelcomeHeroEntrance,
  computeWelcomePromotionStart,
  computeWelcomeSpiralCanvasSize,
  computeWelcomeSpiralPlates,
  computeWelcomeSwipeThrow,
  getVisibleWelcomeCards,
  shouldCommitWelcomeSwipe,
  shouldDismissWelcomeBySwipeUp,
  splitWelcomeSpiralThreeRings,
  WELCOME_SHOWCASE_CARDS,
  WELCOME_SPIRAL_PLATE_COUNT,
  type MetallicCardFinish,
  type WelcomePromotionStart,
  type WelcomeShowcaseCard,
  type WelcomeSpiralPlate,
} from "@/lib/ingilizce/welcome-stack";
import {
  resolvePortalOriginFromPoint,
  resolvePortalOriginFromRect,
  type PortalOrigin,
} from "@/lib/ingilizce/portal-transition";
import { cn } from "@/lib/utils";

interface WelcomeStackRevealProps {
  open: boolean;
  ready?: boolean;
  totalWords?: number;
  hapticsEnabled?: boolean;
  onPrepareEnter?: () => void;
  onEnter: (origin: PortalOrigin) => void;
}

interface FlyingWelcomeCard {
  uid: number;
  card: WelcomeShowcaseCard;
  direction: 1 | -1;
  startX: number;
  startY: number;
  startRotateZ: number;
  startRotateY: number;
}

function resolveStaticAssetSrc(asset: string | { src: string }): string {
  return typeof asset === "string" ? asset : asset.src;
}

/**
 * Curated anodized metallic finishes — ZERO mix-blend-mode inside 3D-rotated cards
 * so the GPU never allocates offscreen blend-readback surfaces on desktop or mobile.
 */
interface FinishStyleConfig {
  src: string;
  imgClass: string;
  imgOpacityClass: string;
  surfaceBg: string;
  studioLight: string;
  topSpecLine: string;
  leftSpecLine: string;
  innerFrameBorder: string;
  dividerBg: string;
  rimShadow: string;
  backShadow: string;
  ambientGlow: string;
}

const FINISH_STYLES: Record<MetallicCardFinish, FinishStyleConfig> = {
  revolut: {
    src: resolveStaticAssetSrc(cardMetalPlatinum),
    imgClass: "object-[52%_42%] scale-[1.82]",
    imgOpacityClass: "opacity-[0.12]",
    surfaceBg:
      "linear-gradient(146deg, #2158ff 0%, #5e35f7 28%, #a625e8 58%, #ec1f8a 86%, #fc3b68 100%)",
    studioLight:
      "radial-gradient(ellipse 92% 48% at 30% 24%, rgba(176,214,255,0.34) 0%, rgba(255,152,224,0.14) 48%, transparent 76%), linear-gradient(180deg, rgba(6,8,24,0.26) 0%, rgba(255,255,255,0.12) 18%, rgba(255,255,255,0.02) 40%, rgba(10,6,22,0.52) 64%, rgba(8,4,18,0.8) 100%)",
    topSpecLine:
      "linear-gradient(90deg, transparent 4%, rgba(232,242,255,0.92) 24%, rgba(255,216,244,0.65) 58%, transparent 94%)",
    leftSpecLine:
      "linear-gradient(180deg, rgba(224,238,255,0.84) 0%, rgba(236,200,255,0.32) 48%, transparent 88%)",
    innerFrameBorder: "rgba(255,255,255,0.22)",
    dividerBg:
      "linear-gradient(90deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.12) 64%, transparent 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(255,255,255,0.82), inset 1px 0 0.5px rgba(230,236,255,0.52), inset 0 -1px 1px rgba(0,0,0,0.68), 0 22px 42px -14px rgba(0,0,0,0.86)",
    backShadow:
      "inset 0 1px 0.5px rgba(255,255,255,0.44), inset 1px 0 0.5px rgba(255,255,255,0.24), 0 14px 26px -12px rgba(0,0,0,0.8)",
    ambientGlow:
      "radial-gradient(ellipse 62% 56% at 50% 42%, rgba(128,66,248,0.26) 0%, rgba(238,34,138,0.13) 44%, transparent 74%)",
  },
  emerald: {
    src: resolveStaticAssetSrc(cardMetalPlatinum),
    imgClass: "object-[46%_44%] scale-[1.82]",
    imgOpacityClass: "opacity-[0.13]",
    surfaceBg:
      "linear-gradient(148deg, #0d5d49 0%, #128468 32%, #0e6059 64%, #08242a 100%)",
    studioLight:
      "radial-gradient(ellipse 92% 44% at 36% 28%, rgba(167,243,208,0.28) 0%, rgba(52,211,153,0.08) 50%, transparent 78%), linear-gradient(180deg, rgba(4,14,12,0.34) 0%, rgba(214,255,240,0.12) 20%, rgba(255,255,255,0.02) 40%, rgba(5,12,12,0.66) 62%, rgba(4,8,9,0.9) 100%)",
    topSpecLine:
      "linear-gradient(90deg, transparent 4%, rgba(209,250,229,0.84) 26%, rgba(167,243,208,0.46) 56%, transparent 94%)",
    leftSpecLine:
      "linear-gradient(180deg, rgba(209,250,229,0.72) 0%, rgba(110,231,183,0.24) 46%, transparent 88%)",
    innerFrameBorder: "rgba(209,250,229,0.18)",
    dividerBg:
      "linear-gradient(90deg, rgba(209,250,229,0.34) 0%, rgba(209,250,229,0.1) 64%, transparent 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(220,252,238,0.72), inset 1px 0 0.5px rgba(167,243,208,0.42), inset 0 -1px 1px rgba(0,0,0,0.74), 0 22px 42px -14px rgba(0,0,0,0.86)",
    backShadow:
      "inset 0 1px 0.5px rgba(209,250,229,0.42), inset 1px 0 0.5px rgba(167,243,208,0.22), 0 14px 26px -12px rgba(0,0,0,0.8)",
    ambientGlow:
      "radial-gradient(ellipse 62% 56% at 50% 42%, rgba(16,185,129,0.2) 0%, rgba(15,118,110,0.08) 44%, transparent 74%)",
  },
  platinum: {
    src: resolveStaticAssetSrc(cardMetalPlatinum),
    imgClass: "object-[58%_40%] scale-[1.86]",
    imgOpacityClass: "opacity-100",
    surfaceBg:
      "linear-gradient(152deg, #dfd9cf 0%, #8f8a83 34%, #2b2a2c 68%, #0d0d10 100%)",
    studioLight:
      "radial-gradient(ellipse 96% 42% at 44% 34%, rgba(255,252,245,0.22) 0%, rgba(255,250,242,0.05) 48%, transparent 76%), linear-gradient(180deg, rgba(6,6,9,0.42) 0%, rgba(255,252,245,0.08) 20%, rgba(255,250,242,0.03) 38%, rgba(7,7,10,0.68) 57%, rgba(5,5,8,0.92) 100%)",
    topSpecLine:
      "linear-gradient(90deg, transparent 4%, rgba(255,255,255,0.78) 26%, rgba(255,252,244,0.44) 56%, transparent 94%)",
    leftSpecLine:
      "linear-gradient(180deg, rgba(255,255,255,0.66) 0%, rgba(255,255,255,0.18) 46%, transparent 88%)",
    innerFrameBorder: "rgba(255,255,255,0.16)",
    dividerBg:
      "linear-gradient(90deg, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.09) 62%, transparent 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(255,255,255,0.74), inset 1px 0 0.5px rgba(255,255,255,0.42), inset 0 -1px 1px rgba(0,0,0,0.74), 0 22px 42px -14px rgba(0,0,0,0.86)",
    backShadow:
      "inset 0 1px 0.5px rgba(255,255,255,0.48), inset 1px 0 0.5px rgba(255,255,255,0.28), 0 14px 26px -12px rgba(0,0,0,0.8)",
    ambientGlow:
      "radial-gradient(ellipse 62% 56% at 50% 42%, rgba(240,236,228,0.15) 0%, rgba(180,188,204,0.06) 44%, transparent 74%)",
  },
  champagne: {
    src: resolveStaticAssetSrc(cardMetalChampagne),
    imgClass: "object-[52%_48%] scale-[1.76]",
    imgOpacityClass: "opacity-100",
    surfaceBg:
      "linear-gradient(152deg, #dfc3a5 0%, #876f57 36%, #27201b 70%, #0d0b0a 100%)",
    studioLight:
      "radial-gradient(ellipse 96% 42% at 44% 34%, rgba(255,240,218,0.22) 0%, rgba(246,214,174,0.05) 48%, transparent 76%), linear-gradient(180deg, rgba(10,8,7,0.44) 0%, rgba(255,238,214,0.08) 21%, rgba(246,214,174,0.03) 39%, rgba(10,8,7,0.7) 57%, rgba(6,5,5,0.92) 100%)",
    topSpecLine:
      "linear-gradient(90deg, transparent 4%, rgba(255,238,212,0.78) 28%, rgba(245,212,172,0.44) 58%, transparent 94%)",
    leftSpecLine:
      "linear-gradient(180deg, rgba(255,235,204,0.62) 0%, rgba(245,212,172,0.16) 46%, transparent 88%)",
    innerFrameBorder: "rgba(255,232,200,0.17)",
    dividerBg:
      "linear-gradient(90deg, rgba(255,232,200,0.32) 0%, rgba(255,232,200,0.09) 62%, transparent 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(255,238,214,0.72), inset 1px 0 0.5px rgba(255,230,196,0.38), inset 0 -1px 1px rgba(0,0,0,0.74), 0 22px 42px -14px rgba(0,0,0,0.86)",
    backShadow:
      "inset 0 1px 0.5px rgba(255,236,208,0.44), inset 1px 0 0.5px rgba(255,228,194,0.25), 0 14px 26px -12px rgba(0,0,0,0.8)",
    ambientGlow:
      "radial-gradient(ellipse 62% 56% at 50% 42%, rgba(236,196,148,0.16) 0%, rgba(190,148,104,0.06) 44%, transparent 74%)",
  },
  sapphire: {
    src: resolveStaticAssetSrc(cardMetalPlatinum),
    imgClass: "object-[56%_38%] scale-[1.82]",
    imgOpacityClass: "opacity-[0.12]",
    surfaceBg:
      "linear-gradient(150deg, #2563eb 0%, #1e40af 34%, #172554 68%, #070b1a 100%)",
    studioLight:
      "radial-gradient(ellipse 92% 44% at 36% 28%, rgba(147,197,253,0.3) 0%, rgba(96,165,250,0.08) 50%, transparent 78%), linear-gradient(180deg, rgba(6,10,28,0.34) 0%, rgba(191,219,254,0.12) 20%, rgba(255,255,255,0.02) 40%, rgba(6,10,24,0.68) 60%, rgba(4,6,14,0.9) 100%)",
    topSpecLine:
      "linear-gradient(90deg, transparent 4%, rgba(219,234,254,0.84) 26%, rgba(147,197,253,0.48) 56%, transparent 94%)",
    leftSpecLine:
      "linear-gradient(180deg, rgba(219,234,254,0.72) 0%, rgba(147,197,253,0.24) 46%, transparent 88%)",
    innerFrameBorder: "rgba(191,219,254,0.18)",
    dividerBg:
      "linear-gradient(90deg, rgba(219,234,254,0.34) 0%, rgba(219,234,254,0.1) 64%, transparent 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(219,234,254,0.74), inset 1px 0 0.5px rgba(147,197,253,0.42), inset 0 -1px 1px rgba(0,0,0,0.74), 0 22px 42px -14px rgba(0,0,0,0.86)",
    backShadow:
      "inset 0 1px 0.5px rgba(219,234,254,0.42), inset 1px 0 0.5px rgba(147,197,253,0.24), 0 14px 26px -12px rgba(0,0,0,0.8)",
    ambientGlow:
      "radial-gradient(ellipse 62% 56% at 50% 42%, rgba(59,130,246,0.2) 0%, rgba(30,64,175,0.08) 44%, transparent 74%)",
  },
  obsidian: {
    src: resolveStaticAssetSrc(cardMetalObsidian),
    imgClass: "object-[64%_50%] scale-[1.86]",
    imgOpacityClass: "opacity-100",
    surfaceBg:
      "linear-gradient(152deg, #98a0ac 0%, #414651 35%, #17191f 69%, #08090c 100%)",
    studioLight:
      "radial-gradient(ellipse 96% 42% at 44% 34%, rgba(226,236,252,0.18) 0%, rgba(196,212,238,0.04) 48%, transparent 76%), linear-gradient(180deg, rgba(5,6,10,0.42) 0%, rgba(232,240,255,0.08) 21%, rgba(192,206,228,0.02) 39%, rgba(6,7,11,0.7) 58%, rgba(4,5,8,0.94) 100%)",
    topSpecLine:
      "linear-gradient(90deg, transparent 4%, rgba(236,244,255,0.7) 26%, rgba(196,212,238,0.38) 56%, transparent 94%)",
    leftSpecLine:
      "linear-gradient(180deg, rgba(232,240,255,0.56) 0%, rgba(196,212,238,0.16) 46%, transparent 88%)",
    innerFrameBorder: "rgba(220,232,252,0.15)",
    dividerBg:
      "linear-gradient(90deg, rgba(226,236,252,0.3) 0%, rgba(226,236,252,0.08) 62%, transparent 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(236,244,255,0.62), inset 1px 0 0.5px rgba(216,228,248,0.32), inset 0 -1px 1px rgba(0,0,0,0.78), 0 22px 42px -14px rgba(0,0,0,0.88)",
    backShadow:
      "inset 0 1px 0.5px rgba(232,240,255,0.4), inset 1px 0 0.5px rgba(212,224,244,0.22), 0 14px 26px -12px rgba(0,0,0,0.8)",
    ambientGlow:
      "radial-gradient(ellipse 62% 56% at 50% 42%, rgba(148,163,184,0.14) 0%, rgba(100,116,139,0.05) 44%, transparent 74%)",
  },
};

const STACK_PROMOTE_SPRING = {
  type: "spring" as const,
  stiffness: 248,
  damping: 29,
  mass: 0.9,
};

const HERO_LUXURY_EASE = [0.16, 1, 0.3, 1] as const;

const PREDECODE_METAL_TEXTURES = [
  resolveStaticAssetSrc(cardMetalPlatinum),
  resolveStaticAssetSrc(cardMetalChampagne),
  resolveStaticAssetSrc(cardMetalObsidian),
] as const;

/**
 * Custom machined geometric layered-arc emblem.
 */
function MetallicBrandEmblem({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("h-4 w-4", className)}
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeOpacity="0.44"
      />
      <path
        d="M6.4 13.8c1.6-4.2 5.2-6.8 9.8-6.4"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeOpacity="0.96"
      />
      <path
        d="M7.9 16.4c2.1-3.6 5.5-5.5 9.7-5.1"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <path
        d="M10.4 18.2c2.1-2.4 4.7-3.6 7.8-3.3"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.44"
      />
    </svg>
  );
}

function traceRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/**
 * One-shot studio-lit pre-baker for solid CNC-machined matte-obsidian plates.
 * Paints ALL plates ONCE into an offscreen/backing canvas with genuine soft cast shadows,
 * metallic diagonal gradients, and machined top-left silver-graphite specular bevels.
 * Runtime frame cost drops from 26 live vector SVG rects to a single flat GPU bitmap!
 */
function paintObsidianSpiralDisc(
  canvas: HTMLCanvasElement,
  plates: readonly WelcomeSpiralPlate[],
  pixelSize: number,
  options: { bakeVignette: boolean; worldExtent: number }
): void {
  if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
    canvas.width = pixelSize;
    canvas.height = pixelSize;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, pixelSize, pixelSize);

  const unitScale = pixelSize / options.worldExtent;
  const baseW = 154;
  const baseH = 224;
  const rx = 20;

  ctx.save();
  ctx.translate(pixelSize * 0.5, pixelSize * 0.5);
  ctx.scale(unitScale, unitScale);

  for (let i = 0; i < plates.length; i += 1) {
    const plate = plates[i];
    const progress = plate.index / Math.max(1, WELCOME_SPIRAL_PLATE_COUNT - 1);

    ctx.save();
    ctx.translate(plate.offsetX, plate.offsetY);
    ctx.rotate((plate.rotateDeg * Math.PI) / 180);
    ctx.scale(plate.scale, plate.scale);

    // Solid opaque matte-obsidian titanium gradient (crisp tonal lift so moving plates read cleanly!)
    const topLuma = Math.round(43 - progress * 24);
    const midLuma = Math.round(23 - progress * 13);
    const botLuma = Math.round(10 - progress * 5);

    const fillGrad = ctx.createLinearGradient(
      -baseW * 0.5,
      -baseH * 0.5,
      baseW * 0.45,
      baseH * 0.52
    );
    fillGrad.addColorStop(
      0,
      `rgb(${topLuma}, ${topLuma + 2}, ${topLuma + 8})`
    );
    fillGrad.addColorStop(
      0.46,
      `rgb(${midLuma}, ${midLuma + 1}, ${midLuma + 6})`
    );
    fillGrad.addColorStop(
      1,
      `rgb(${botLuma}, ${botLuma}, ${botLuma + 3})`
    );

    // Ultra-fast 3-pass architectural penumbra + umbra contact shadow (ZERO CPU Gaussian shadowBlur!)
    // Cuts canvas bake time from ~132ms (741ms 6x mobile) down to <2ms with crisper sculpted depth.
    const shadowLayers = [
      { ox: 4.5, oy: 11.5, pad: 7.5, alpha: 0.14 },
      { ox: 3.0, oy: 8.0, pad: 4.0, alpha: 0.24 },
      { ox: 1.5, oy: 4.5, pad: 1.5, alpha: 0.44 },
    ];
    for (let s = 0; s < shadowLayers.length; s += 1) {
      const sl = shadowLayers[s];
      traceRoundedRectPath(
        ctx,
        -baseW / 2 - sl.pad + sl.ox,
        -baseH / 2 - sl.pad + sl.oy,
        baseW + sl.pad * 2,
        baseH + sl.pad * 2,
        rx + sl.pad * 0.7
      );
      ctx.fillStyle = `rgba(0, 0, 0, ${sl.alpha})`;
      ctx.fill();
    }

    traceRoundedRectPath(ctx, -baseW / 2, -baseH / 2, baseW, baseH, rx);
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Subtle anisotropic brushed satin highlight across inner & mid plates
    if (progress < 0.65) {
      const sheenGrad = ctx.createLinearGradient(
        -baseW * 0.48,
        -baseH * 0.48,
        baseW * 0.36,
        baseH * 0.14
      );
      const sheenAlpha = Number((0.08 * (1 - progress * 1.25)).toFixed(3));
      sheenGrad.addColorStop(0, `rgba(232, 240, 255, ${sheenAlpha})`);
      sheenGrad.addColorStop(0.45, "rgba(255, 255, 255, 0)");
      sheenGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      traceRoundedRectPath(ctx, -baseW / 2, -baseH / 2, baseW, baseH, rx);
      ctx.fillStyle = sheenGrad;
      ctx.fill();
    }

    // Precision CNC top-left silver-graphite specular bevel stroke
    const rimAlpha = Math.min(0.68, plate.rimOpacity * 2.45);
    const rimGrad = ctx.createLinearGradient(
      -baseW * 0.5,
      -baseH * 0.5,
      baseW * 0.5,
      baseH * 0.5
    );
    rimGrad.addColorStop(0, `rgba(246, 250, 255, ${rimAlpha.toFixed(3)})`);
    rimGrad.addColorStop(
      0.34,
      `rgba(192, 204, 232, ${(rimAlpha * 0.52).toFixed(3)})`
    );
    rimGrad.addColorStop(
      0.7,
      `rgba(108, 120, 146, ${(rimAlpha * 0.16).toFixed(3)})`
    );
    rimGrad.addColorStop(1, "rgba(0, 0, 0, 0.38)");

    traceRoundedRectPath(ctx, -baseW / 2, -baseH / 2, baseW, baseH, rx);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = Math.max(0.85, 1.4 / Math.sqrt(plate.scale));
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();

  // Bake seamless circular obsidian vignette directly into the outer disc so zero extra full-screen vignette divs are needed
  if (options.bakeVignette) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-in";
    const maskGrad = ctx.createRadialGradient(
      pixelSize * 0.5,
      pixelSize * 0.5,
      pixelSize * 0.16,
      pixelSize * 0.5,
      pixelSize * 0.5,
      pixelSize * 0.495
    );
    maskGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
    maskGrad.addColorStop(0.62, "rgba(255, 255, 255, 0.88)");
    maskGrad.addColorStop(0.86, "rgba(255, 255, 255, 0.28)");
    maskGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, pixelSize, pixelSize);
    ctx.restore();
  }
}

/**
 * Three-ring pre-baked GPU-composited matte-obsidian architectural spiral stage.
 * - Outer (plates 8..12), mid (plates 4..7), and inner (plates 0..3) discs are baked ONCE
 *   on mount in <3ms (ZERO ctx.shadowBlur, ZERO live SVG rects), then continuously counter-swayed
 *   on the GPU compositor for unmistakable living architectural depth.
 * - Interactive card drag & swipe release transfer continuous counter-torqued angular momentum
 *   into the inner and mid rings with zero snap-back glitch.
 */
const ObsidianSpiralStage = memo(function ObsidianSpiralStage({
  reducedMotion,
  hasSettled,
  innerDragRotate,
  midDragRotate,
}: {
  reducedMotion: boolean;
  hasSettled: boolean;
  innerDragRotate: MotionValue<number>;
  midDragRotate: MotionValue<number>;
}) {
  const outerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const innerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [canvasSpec, setCanvasSpec] = useState(() =>
    typeof window !== "undefined"
      ? computeWelcomeSpiralCanvasSize(
          window.innerWidth,
          window.innerHeight,
          window.devicePixelRatio || 1
        )
      : computeWelcomeSpiralCanvasSize(390, 844, 1)
  );

  const { outerPlates, midPlates, innerPlates } = useMemo(
    () =>
      splitWelcomeSpiralThreeRings(
        computeWelcomeSpiralPlates(WELCOME_SPIRAL_PLATE_COUNT)
      ),
    []
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    let rafId = 0;
    const onResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const next = computeWelcomeSpiralCanvasSize(
          window.innerWidth,
          window.innerHeight,
          window.devicePixelRatio || 1
        );
        setCanvasSpec((prev) =>
          prev.pixelSize === next.pixelSize &&
          prev.displaySize === next.displaySize &&
          prev.midPixelSize === next.midPixelSize &&
          prev.innerPixelSize === next.innerPixelSize
            ? prev
            : next
        );
      });
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useLayoutEffect(() => {
    const outer = outerCanvasRef.current;
    const mid = midCanvasRef.current;
    const inner = innerCanvasRef.current;
    if (outer) {
      paintObsidianSpiralDisc(outer, outerPlates, canvasSpec.pixelSize, {
        bakeVignette: true,
        worldExtent: 1040,
      });
    }
    if (mid) {
      // Mid plates (4..7) fit strictly inside 76% of the world extent (790 units)
      paintObsidianSpiralDisc(mid, midPlates, canvasSpec.midPixelSize, {
        bakeVignette: false,
        worldExtent: 790,
      });
    }
    if (inner) {
      // Inner plates (0..3) fit strictly inside 54% of the world extent (560 units)
      paintObsidianSpiralDisc(inner, innerPlates, canvasSpec.innerPixelSize, {
        bakeVignette: false,
        worldExtent: 560,
      });
    }
  }, [
    canvasSpec.innerPixelSize,
    canvasSpec.midPixelSize,
    canvasSpec.pixelSize,
    innerPlates,
    midPlates,
    outerPlates,
  ]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
    >
      {/* Ring 1: Outer Obsidian Horizon Vortex (clockwise Act 1 bloom + continuous GPU sway) */}
      <m.div
        initial={
          reducedMotion
            ? { scale: 1, rotate: 0, opacity: 1 }
            : { scale: 0.72, rotate: -26, opacity: 0 }
        }
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{
          duration: reducedMotion ? 0.14 : 0.96,
          ease: HERO_LUXURY_EASE,
        }}
        className="absolute -translate-y-[8.5%] sm:-translate-y-[6.5%]"
        style={{
          width: canvasSpec.displaySize,
          height: canvasSpec.displaySize,
          contain: "layout paint",
          willChange: "transform, opacity",
        }}
      >
        <canvas
          ref={outerCanvasRef}
          data-spiral-ring="outer"
          className={cn(
            "block h-full w-full",
            !reducedMotion && hasSettled && "welcome-spiral-outer-drift"
          )}
        />
      </m.div>

      {/* Ring 2: Mid Architectural Ring (counter-blooms in Act 1 + counter-sways & counter-torques) */}
      <m.div
        initial={
          reducedMotion
            ? { scale: 1, rotate: 0, opacity: 1 }
            : { scale: 0.76, rotate: 18, opacity: 0 }
        }
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{
          duration: reducedMotion ? 0.14 : 0.92,
          ease: HERO_LUXURY_EASE,
        }}
        className="absolute -translate-y-[8.5%] sm:-translate-y-[6.5%]"
        style={{
          width: canvasSpec.midDisplaySize,
          height: canvasSpec.midDisplaySize,
          contain: "layout paint",
          willChange: "transform, opacity",
        }}
      >
        <m.div
          className="h-full w-full"
          style={{
            rotate: reducedMotion ? 0 : midDragRotate,
            willChange: "transform",
          }}
        >
          <canvas
            ref={midCanvasRef}
            data-spiral-ring="mid"
            className={cn(
              "block h-full w-full",
              !reducedMotion && hasSettled && "welcome-spiral-mid-drift"
            )}
          />
        </m.div>
      </m.div>

      {/* Ring 3: Inner Sculptural Cradle Disc (blooms in Act 1 + live GPU sway & 1:1 card drag torque) */}
      <m.div
        initial={
          reducedMotion
            ? { scale: 1, rotate: 0, opacity: 1 }
            : { scale: 0.8, rotate: -18, opacity: 0 }
        }
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{
          duration: reducedMotion ? 0.14 : 0.88,
          ease: HERO_LUXURY_EASE,
        }}
        className="absolute -translate-y-[8.5%] sm:-translate-y-[6.5%]"
        style={{
          width: canvasSpec.innerDisplaySize,
          height: canvasSpec.innerDisplaySize,
          contain: "layout paint",
          willChange: "transform, opacity",
        }}
      >
        <m.div
          className="h-full w-full"
          style={{
            rotate: reducedMotion ? 0 : innerDragRotate,
            willChange: "transform",
          }}
        >
          <canvas
            ref={innerCanvasRef}
            data-spiral-ring="inner"
            className={cn(
              "block h-full w-full",
              !reducedMotion && hasSettled && "welcome-spiral-inner-drift"
            )}
          />
        </m.div>
      </m.div>
    </div>
  );
});

interface MetallicCardFaceProps {
  card: WelcomeShowcaseCard;
  cardNumber: string;
  isFront: boolean;
  isShortViewport: boolean;
  /** Static swipe cue for flying cards */
  staticSwipeDir?: 1 | -1 | 0;
  /** Continuous GPU MotionValues for zero-re-render drag & auto-preview cues */
  knownOpacity?: MotionValue<number>;
  repeatOpacity?: MotionValue<number>;
  indexOpacity?: MotionValue<number>;
  liveSheenX?: MotionValue<string>;
  liveSheenOpacity?: MotionValue<number>;
  /** Static or continuous GPU depth-shading opacity for cradled next card */
  dimOpacity?: number | MotionValue<number>;
  /** Initial luminance scrim fading smoothly to 0 when a cradled card promotes to front */
  promoteDimFrom?: number;
  reducedMotion: boolean;
}

const MetallicCardFace = memo(function MetallicCardFace({
  card,
  cardNumber,
  isFront,
  isShortViewport,
  staticSwipeDir = 0,
  knownOpacity,
  repeatOpacity,
  indexOpacity,
  liveSheenX,
  liveSheenOpacity,
  dimOpacity = 0,
  promoteDimFrom = 0,
  reducedMotion,
}: MetallicCardFaceProps) {
  const style = FINISH_STYLES[card.finish];
  const hasLiveMotionCues = Boolean(isFront && knownOpacity && repeatOpacity);

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[24px] sm:rounded-[28px]"
      style={{
        background: style.surfaceBg,
        boxShadow: isFront ? style.rimShadow : style.backShadow,
        contain: "layout paint",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
      }}
    >
      {/* Brushed-metal anodized grain texture (ZERO mix-blend-mode, pure GPU normal compositing) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={style.src}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full select-none object-cover",
          style.imgClass,
          style.imgOpacityClass
        )}
      />

      {/* Combined portrait studio key light + specular bloom + lower readability scrim (1 single layer!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: style.studioLight }}
      />

      {/* Continuous GPU depth shading for cradled next card OR seamless luminance brighten on promotion */}
      {typeof dimOpacity === "object" && dimOpacity !== null ? (
        <m.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#050507]"
          style={{ opacity: dimOpacity }}
        />
      ) : dimOpacity > 0.01 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#050507]"
          style={{ opacity: dimOpacity }}
        />
      ) : null}

      {isFront && promoteDimFrom > 0.01 && !reducedMotion ? (
        <m.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#050507]"
          initial={{ opacity: promoteDimFrom }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.36, ease: HERO_LUXURY_EASE }}
        />
      ) : null}

      {/* Continuous zero-re-render directional emerald (Biliyorum) & rose (Tekrarla) metallic rim tint */}
      {hasLiveMotionCues ? (
        <>
          <m.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: knownOpacity,
              background:
                "radial-gradient(ellipse 90% 65% at 86% 16%, rgba(52,211,153,0.38) 0%, rgba(16,185,129,0.1) 52%, transparent 82%)",
              boxShadow: "inset 0 0 0 1.4px rgba(110,231,183,0.68)",
            }}
          />
          <m.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: repeatOpacity,
              background:
                "radial-gradient(ellipse 90% 65% at 14% 16%, rgba(251,113,133,0.38) 0%, rgba(244,63,94,0.1) 52%, transparent 82%)",
              boxShadow: "inset 0 0 0 1.4px rgba(253,164,175,0.66)",
            }}
          />
        </>
      ) : isFront && staticSwipeDir !== 0 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              staticSwipeDir === 1
                ? "radial-gradient(ellipse 90% 65% at 86% 16%, rgba(52,211,153,0.38) 0%, rgba(16,185,129,0.1) 52%, transparent 82%)"
                : "radial-gradient(ellipse 90% 65% at 14% 16%, rgba(251,113,133,0.38) 0%, rgba(244,63,94,0.1) 52%, transparent 82%)",
            boxShadow:
              staticSwipeDir === 1
                ? "inset 0 0 0 1.4px rgba(110,231,183,0.68)"
                : "inset 0 0 0 1.4px rgba(253,164,175,0.66)",
          }}
        />
      ) : null}

      {/* Living diagonal polished specular catch-light + live 1:1 drag light band */}
      {isFront && !reducedMotion ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="welcome-metallic-sheen absolute -inset-y-16 left-0 w-[52%]"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,250,245,0.06) 26%, rgba(255,255,255,0.34) 50%, rgba(255,250,245,0.06) 74%, transparent 100%)",
            }}
          />
          {liveSheenX && liveSheenOpacity ? (
            <m.div
              className="absolute -inset-y-14 left-1/4 w-[48%]"
              style={{
                x: liveSheenX,
                skewX: -18,
                opacity: liveSheenOpacity,
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.32) 50%, transparent 100%)",
                willChange: "transform, opacity",
              }}
            />
          ) : null}
        </div>
      ) : null}

      {/* CNC-machined outer chamfer rim + top & left specular catch-light edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[24px] sm:rounded-[28px]"
        style={{
          border: "1px solid rgba(255,255,255,0.2)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px"
        style={{ background: style.topSpecLine }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-4 left-0 w-px"
        style={{ background: style.leftSpecLine }}
      />

      {/* Precision laser-engraved inner hairline frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[9px] rounded-[16px] sm:inset-[11px] sm:rounded-[18px]"
        style={{
          border: `1px solid ${style.innerFrameBorder}`,
        }}
      />

      {/* Vertical sculpted flashcard content */}
      <div
        className={cn(
          "relative z-10 flex h-full flex-col justify-between",
          isShortViewport ? "p-4" : "p-5 sm:p-6"
        )}
      >
        {/* Top machined header row */}
        <div
          className="flex items-center justify-between gap-2"
          style={{
            textShadow:
              "0 1px 10px rgba(0,0,0,0.88), 0 0 18px rgba(0,0,0,0.52)",
          }}
        >
          <div className="flex min-w-0 items-center gap-1.5 text-white/95 sm:gap-2">
            <MetallicBrandEmblem
              className={cn(
                "shrink-0 text-white/95",
                isShortViewport
                  ? "h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]"
                  : "h-4 w-4 sm:h-[18px] sm:w-[18px]"
              )}
            />
            <span
              className={cn(
                "truncate font-mono font-medium tracking-[0.06em] text-white/94",
                isShortViewport
                  ? "text-[9.5px] sm:text-[11px]"
                  : "text-[10.5px] sm:text-[11.5px]"
              )}
            >
              {card.level} · {card.pos}
            </span>
          </div>

          <div className="relative flex shrink-0 items-center justify-end">
            {/* Quiet engraved card index at rest */}
            {hasLiveMotionCues && indexOpacity ? (
              <m.span
                aria-hidden="true"
                className="font-mono text-[10px] tracking-[0.14em] text-white/70 tabular-nums"
                style={{ opacity: indexOpacity }}
              >
                {cardNumber}
              </m.span>
            ) : (
              <span
                aria-hidden="true"
                className="font-mono text-[10px] tracking-[0.14em] text-white/70 tabular-nums"
                style={{ opacity: staticSwipeDir !== 0 ? 0 : 1 }}
              >
                {cardNumber}
              </span>
            )}

            {/* Continuous GPU-driven directional stamps (ZERO React re-render during drag!) */}
            {hasLiveMotionCues ? (
              <>
                <m.div
                  className={cn(
                    "pointer-events-none absolute right-0 inline-flex items-center gap-0.5 whitespace-nowrap font-semibold tracking-wide text-emerald-200 sm:gap-1",
                    isShortViewport
                      ? "text-[9.5px] sm:text-[11px]"
                      : "text-[10.5px] sm:text-[11.5px]"
                  )}
                  style={{ opacity: knownOpacity }}
                >
                  <Check
                    className={
                      isShortViewport
                        ? "h-3 w-3 sm:h-3.5 sm:w-3.5"
                        : "h-3.5 w-3.5"
                    }
                    strokeWidth={2.5}
                  />
                  <span>Biliyorum</span>
                </m.div>
                <m.div
                  className={cn(
                    "pointer-events-none absolute right-0 inline-flex items-center gap-0.5 whitespace-nowrap font-semibold tracking-wide text-rose-200 sm:gap-1",
                    isShortViewport
                      ? "text-[9.5px] sm:text-[11px]"
                      : "text-[10.5px] sm:text-[11.5px]"
                  )}
                  style={{ opacity: repeatOpacity }}
                >
                  <X
                    className={
                      isShortViewport
                        ? "h-3 w-3 sm:h-3.5 sm:w-3.5"
                        : "h-3.5 w-3.5"
                    }
                    strokeWidth={2.5}
                  />
                  <span>Tekrarla</span>
                </m.div>
              </>
            ) : isFront && staticSwipeDir !== 0 ? (
              <div
                className={cn(
                  "absolute right-0 inline-flex items-center gap-0.5 whitespace-nowrap font-semibold tracking-wide sm:gap-1",
                  isShortViewport
                    ? "text-[9.5px] sm:text-[11px]"
                    : "text-[10.5px] sm:text-[11.5px]",
                  staticSwipeDir === 1 ? "text-emerald-200" : "text-rose-200"
                )}
              >
                {staticSwipeDir === 1 ? (
                  <>
                    <Check
                      className={
                        isShortViewport
                          ? "h-3 w-3 sm:h-3.5 sm:w-3.5"
                          : "h-3.5 w-3.5"
                      }
                      strokeWidth={2.5}
                    />
                    <span>Biliyorum</span>
                  </>
                ) : (
                  <>
                    <X
                      className={
                        isShortViewport
                          ? "h-3 w-3 sm:h-3.5 sm:w-3.5"
                          : "h-3.5 w-3.5"
                      }
                      strokeWidth={2.5}
                    />
                    <span>Tekrarla</span>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Open satin-anodized breathing field + lower editorial vocabulary block */}
        <div className="mt-auto pt-4">
          <div
            aria-hidden="true"
            className="mb-2.5 h-[1.5px] w-6 rounded-full bg-white/52 sm:mb-3 sm:w-7"
          />

          <p
            className="font-mono text-[10.5px] tracking-[0.03em] text-white/78 sm:text-[11.5px]"
            style={{ textShadow: "0 1px 10px rgba(0,0,0,0.65)" }}
          >
            {card.ipa}
          </p>

          <p
            className={cn(
              "mt-1 font-semibold leading-[1.06] tracking-[-0.03em] text-white",
              isShortViewport
                ? "text-[23px] sm:text-[28px]"
                : "text-[26px] sm:text-[32px]"
            )}
            style={{
              textShadow: "0 2px 16px rgba(0,0,0,0.56)",
            }}
          >
            {card.word}
          </p>

          <p
            className={cn(
              "mt-1 font-normal leading-snug tracking-[0.004em] text-white/88",
              isShortViewport
                ? "text-[12.5px] sm:text-[14px]"
                : "text-[13px] sm:text-[14.5px]"
            )}
          >
            {card.tr}
          </p>

          <div
            aria-hidden="true"
            className={cn(
              "h-px w-full",
              isShortViewport ? "my-2.5" : "my-3 sm:my-3.5"
            )}
            style={{ background: style.dividerBg }}
          />
          <p
            className={cn(
              "line-clamp-2 leading-[1.42] text-white/68",
              isShortViewport
                ? "text-[10.5px] sm:text-[11.5px]"
                : "text-[11px] sm:text-[12px]"
            )}
          >
            {card.example}
          </p>
        </div>
      </div>
    </div>
  );
});

/**
 * Revolut Card Ready–inspired vertical luxury entry screen, engineered for locked 60–120 FPS:
 * - Zero live rotating SVG overdraw: 3 pre-baked matte-obsidian <canvas> architectural rings
 *   painted once in <3ms, continuously counter-swaying on the GPU compositor with zero snap recoil.
 * - Zero Motion dragConstraints bleed: native pointer-captured drag drives `dragX` 1:1 with
 *   ZERO React setState per frame, guaranteeing promoted cards rise strictly from dead center (x = 0)
 *   with exact scale/y/luminance continuity.
 */
export function WelcomeStackReveal({
  open,
  ready = true,
  totalWords,
  hapticsEnabled = true,
  onPrepareEnter,
  onEnter,
}: WelcomeStackRevealProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const [isCompact, setIsCompact] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : true
  );
  const [viewportHeight, setViewportHeight] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerHeight : 844
  );
  const [deckState, setDeckState] = useState<{
    headIndex: number;
    promo: WelcomePromotionStart | null;
  }>({ headIndex: 0, promo: null });
  const [flyingCards, setFlyingCards] = useState<FlyingWelcomeCard[]>([]);
  const [activeCueDir, setActiveCueDir] = useState<1 | -1 | 0>(0);
  const [hasEnteredMacro, setHasEnteredMacro] = useState(false);

  const flyUidRef = useRef(0);
  const autoStepRef = useRef(0);
  const userInteractedUntilRef = useRef(0);
  const isDraggingRef = useRef(false);
  const cueTimerRef = useRef<number | null>(null);
  const pullCommitTimerRef = useRef<number | null>(null);
  const autoDragAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const snapAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const spiralImpulseAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const cardWidthRef = useRef(222);
  const enterBtnRef = useRef<HTMLButtonElement | null>(null);
  const heroTiltRef = useRef<HTMLDivElement | null>(null);
  const onEnterRef = useRef(onEnter);
  const onPrepareEnterRef = useRef(onPrepareEnter);
  const pointerStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startOffset: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    lockedAxis: "x" | "y" | null;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startOffset: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0,
    lockedAxis: null,
  });

  useLayoutEffect(() => {
    onEnterRef.current = onEnter;
    onPrepareEnterRef.current = onPrepareEnter;
  }, [onEnter, onPrepareEnter]);

  // Pre-decode all 3 lightweight metallic card textures once so promoted cards never flash
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    for (const src of PREDECODE_METAL_TEXTURES) {
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
      if (typeof img.decode === "function") {
        img.decode().catch(() => {});
      }
    }
  }, [open]);

  const entrance = useMemo(
    () => computeWelcomeHeroEntrance(isCompact),
    [isCompact]
  );

  // Pure GPU-composited MotionValue chain: drives 1:1 drag, auto-preview & 3-ring spiral recoil
  const dragX = useMotionValue(0);
  const spiralImpulse = useMotionValue(0);
  const settledRotateZ = entrance.settled.rotateZ;
  const settledRotateY = entrance.settled.rotateY;

  const dragRotateZ = useTransform(
    dragX,
    [-220, 0, 220],
    [settledRotateZ - 16.5, settledRotateZ, settledRotateZ + 16.5]
  );
  const dragRotateY = useTransform(
    dragX,
    [-220, 0, 220],
    [settledRotateY - 15, settledRotateY, settledRotateY + 15]
  );
  const dragLiftY = useTransform(dragX, [-145, 0, 145], [-12, 0, -12]);
  const liveSheenX = useTransform(dragX, [-200, 0, 200], ["-68%", "0%", "68%"]);
  const liveSheenOpacity = useTransform(
    dragX,
    [-140, -16, 0, 16, 140],
    [0.95, 0.25, 0, 0.25, 0.95]
  );
  const knownOpacity = useTransform(dragX, [14, 86], [0, 1]);
  const repeatOpacity = useTransform(dragX, [-86, -14], [1, 0]);
  const indexOpacity = useTransform(dragX, [-56, -12, 0, 12, 56], [0, 1, 1, 1, 0]);

  // Cradled next card stays strictly at x = 0, opacity = 1 behind the opaque front card,
  // rising continuously in scale, y, and luminance so promotion has ZERO jump or flash!
  const nextCardScale = useTransform(dragX, [-145, 0, 145], [0.99, 0.935, 0.99]);
  const nextCardY = useTransform(
    dragX,
    [-145, 0, 145],
    [entrance.settled.y, entrance.settled.y + 10, entrance.settled.y]
  );
  const nextCardDim = useTransform(dragX, [-145, 0, 145], [0.06, 0.36, 0.06]);

  // Dual counter-torqued spiral coupling + seamless release angular-momentum impulse
  const innerSpiralRotate = useTransform(
    [dragX, spiralImpulse],
    ([dx, imp]: number[]) => Number(((dx / 220) * 6.8 + imp).toFixed(3))
  );
  const midSpiralRotate = useTransform(
    [dragX, spiralImpulse],
    ([dx, imp]: number[]) => Number(((-dx / 220) * 3.4 - imp * 0.55).toFixed(3))
  );

  const stopAutoDragAnim = useCallback(() => {
    if (autoDragAnimRef.current) {
      autoDragAnimRef.current.stop();
      autoDragAnimRef.current = null;
    }
    if (snapAnimRef.current) {
      snapAnimRef.current.stop();
      snapAnimRef.current = null;
    }
    if (pullCommitTimerRef.current !== null) {
      window.clearTimeout(pullCommitTimerRef.current);
      pullCommitTimerRef.current = null;
    }
  }, []);

  // Track responsive mobile vs desktop + viewport height geometry
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => {
      const compact = mq.matches;
      const vh = window.innerHeight;
      setIsCompact(compact);
      setViewportHeight(vh);
      cardWidthRef.current = computeWelcomeCardDimensions(compact, vh).width;
    };
    update();
    mq.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      mq.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Mark Act 1 macro zoom-out settled cleanly at 940ms so subsequent swipes use silky center-rise promotion
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(
      () => setHasEnteredMacro(true),
      prefersReduced ? 50 : 940
    );
    return () => window.clearTimeout(timer);
  }, [open, prefersReduced]);

  const commitSwipeCard = useCallback(
    (
      direction: 1 | -1,
      options?: {
        startX?: number;
        startY?: number;
        startRotateZ?: number;
        startRotateY?: number;
        fromUser?: boolean;
      }
    ) => {
      stopAutoDragAnim();
      setHasEnteredMacro(true);

      const currentX = options?.startX ?? dragX.get();
      const currentY = options?.startY ?? dragLiftY.get();
      const currentRZ = options?.startRotateZ ?? dragRotateZ.get();
      const currentRY = options?.startRotateY ?? dragRotateY.get();

      // Snapshot exact dead-center promotion start pose (x === 0 ALWAYS) before resetting dragX
      const promo = computeWelcomePromotionStart(currentX, entrance.settled.y);

      // Transfer current spiral drag torque into impulse BEFORE zeroing dragX so background plates
      // glide with physical follow-through instead of snapping back to 0° on card release
      if (!prefersReduced) {
        const currentSpiralAngle =
          (currentX / 220) * 6.8 + spiralImpulse.get();
        spiralImpulseAnimRef.current?.stop();
        spiralImpulse.set(currentSpiralAngle);
        spiralImpulseAnimRef.current = animate(spiralImpulse, 0, {
          type: "spring",
          stiffness: 112,
          damping: 17,
          velocity: direction * 24,
        });
      }

      // Hard-stop any active drag & MotionValue animation and reset dragX strictly to 0
      pointerStateRef.current.active = false;
      isDraggingRef.current = false;
      dragX.stop();
      dragX.set(0);

      if (heroTiltRef.current) {
        heroTiltRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
      }

      setDeckState((current) => {
        const activeCard =
          WELCOME_SHOWCASE_CARDS[
            current.headIndex % WELCOME_SHOWCASE_CARDS.length
          ];
        const uid = ++flyUidRef.current;

        setFlyingCards((prev) => [
          ...prev.slice(-4),
          {
            uid,
            card: activeCard,
            direction,
            startX: currentX,
            startY: currentY,
            startRotateZ: currentRZ,
            startRotateY: currentRY,
          },
        ]);

        setActiveCueDir(direction);
        if (cueTimerRef.current !== null) {
          window.clearTimeout(cueTimerRef.current);
        }
        cueTimerRef.current = window.setTimeout(() => {
          setActiveCueDir(0);
        }, 760);

        if (options?.fromUser) {
          triggerHaptic(
            direction === 1 ? "known" : "unknown",
            hapticsEnabled
          );
          userInteractedUntilRef.current = Date.now() + 5800;
        }

        return {
          headIndex: advanceWelcomeDeckIndex(
            current.headIndex,
            WELCOME_SHOWCASE_CARDS.length
          ),
          promo,
        };
      });
    },
    [
      dragLiftY,
      dragRotateY,
      dragRotateZ,
      dragX,
      entrance.settled.y,
      hapticsEnabled,
      prefersReduced,
      spiralImpulse,
      stopAutoDragAnim,
    ]
  );

  // Act 2: Silky GPU-driven two-stage auto-preview choreography (stable effect — never torn down by drag!)
  useEffect(() => {
    if (!open || prefersReduced) return;

    let cancelled = false;
    let nextTimerId: number | null = null;

    const scheduleNext = (delayMs: number) => {
      if (cancelled) return;
      nextTimerId = window.setTimeout(() => {
        if (cancelled) return;
        if (Date.now() < userInteractedUntilRef.current || isDraggingRef.current) {
          scheduleNext(1400);
          return;
        }
        const dir = computeNextAutoSwipeDirection(autoStepRef.current++);
        const pullOffset = dir * (isCompact ? 86 : 112);

        stopAutoDragAnim();
        setActiveCueDir(dir);

        autoDragAnimRef.current = animate(dragX, pullOffset, {
          duration: 0.58,
          ease: [0.22, 1, 0.36, 1],
        });

        pullCommitTimerRef.current = window.setTimeout(() => {
          if (cancelled) return;
          if (Date.now() < userInteractedUntilRef.current || isDraggingRef.current) {
            snapAnimRef.current?.stop();
            snapAnimRef.current = animate(dragX, 0, {
              type: "spring",
              stiffness: 340,
              damping: 29,
            });
            scheduleNext(1600);
            return;
          }
          commitSwipeCard(dir);
          scheduleNext(3600);
        }, 640);
      }, delayMs);
    };

    // Calm luxury poise after Act 1 settle before first choreographed swipe preview
    scheduleNext(2600);

    return () => {
      cancelled = true;
      if (nextTimerId !== null) {
        window.clearTimeout(nextTimerId);
      }
      stopAutoDragAnim();
    };
  }, [
    commitSwipeCard,
    dragX,
    isCompact,
    open,
    prefersReduced,
    stopAutoDragAnim,
  ]);

  // Cleanup timers & animations on unmount
  useEffect(() => {
    return () => {
      stopAutoDragAnim();
      spiralImpulseAnimRef.current?.stop();
      if (cueTimerRef.current !== null) {
        window.clearTimeout(cueTimerRef.current);
      }
    };
  }, [stopAutoDragAnim]);

  const handleEnterApp = useCallback(
    (point?: { clientX: number; clientY: number }) => {
      if (!ready) return;
      stopAutoDragAnim();
      triggerHaptic("tap", hapticsEnabled);
      const vw = typeof window !== "undefined" ? window.innerWidth : 0;
      const vh = typeof window !== "undefined" ? window.innerHeight : 0;
      const hasRealPoint =
        point !== undefined && (point.clientX > 0 || point.clientY > 0);
      const origin = hasRealPoint
        ? resolvePortalOriginFromPoint(point.clientX, point.clientY, vw, vh)
        : resolvePortalOriginFromRect(
            enterBtnRef.current?.getBoundingClientRect(),
            vw,
            vh
          );
      onEnterRef.current(origin);
    },
    [hapticsEnabled, ready, stopAutoDragAnim]
  );

  // Keyboard accessibility: Enter / Space / ArrowDown enters; ArrowLeft / ArrowRight swipes
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        handleEnterApp();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        commitSwipeCard(1, { fromUser: true });
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        commitSwipeCard(-1, { fromUser: true });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commitSwipeCard, handleEnterApp, open]);

  // Silky GPU-only desktop hover 3D tilt parallax via isolated inner DOM ref (ZERO conflict with breathe CSS!)
  const handleStagePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        isCompact ||
        prefersReduced ||
        isDraggingRef.current ||
        !hasEnteredMacro
      ) {
        return;
      }
      if (event.pointerType !== "mouse") return;
      const el = heroTiltRef.current;
      if (!el) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      const tiltY = Number((nx * 7.2).toFixed(2));
      const tiltX = Number((-ny * 5.8).toFixed(2));
      el.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    },
    [hasEnteredMacro, isCompact, prefersReduced]
  );

  const handleStagePointerLeave = useCallback(() => {
    const el = heroTiltRef.current;
    if (el) {
      el.style.transform = "rotateX(0deg) rotateY(0deg)";
    }
  }, []);

  // Native pointer-captured 1:1 horizontal drag engine (ZERO Motion dragConstraints bleed, ZERO React setState!)
  const handleFrontPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      stopAutoDragAnim();
      setHasEnteredMacro(true);
      isDraggingRef.current = true;
      userInteractedUntilRef.current = Date.now() + 5800;

      if (heroTiltRef.current) {
        heroTiltRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
      }

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic pointer events without active capture target safely continue
      }

      const now = performance.now();
      pointerStateRef.current = {
        active: true,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startOffset: dragX.get(),
        lastX: event.clientX,
        lastTime: now,
        velocityX: 0,
        lockedAxis: null,
      };
    },
    [dragX, stopAutoDragAnim]
  );

  const handleFrontPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const st = pointerStateRef.current;
      if (!st.active || st.pointerId !== event.pointerId) return;

      const dx = event.clientX - st.startX;
      const dy = event.clientY - st.startY;

      if (st.lockedAxis === null) {
        if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        st.lockedAxis = Math.abs(dx) >= Math.abs(dy) * 0.6 ? "x" : "y";
      }

      if (st.lockedAxis !== "x") return;

      const now = performance.now();
      const dt = now - st.lastTime;
      if (dt >= 2 && dt < 160) {
        const instVx = ((event.clientX - st.lastX) / dt) * 1000;
        st.velocityX = st.velocityX * 0.55 + instVx * 0.45;
      } else if (dt >= 160) {
        st.velocityX = 0;
      }
      st.lastX = event.clientX;
      st.lastTime = now;

      const clampedX = Math.max(-240, Math.min(240, st.startOffset + dx));
      dragX.set(clampedX);
    },
    [dragX]
  );

  const completeActivePointerDrag = useCallback(
    (pointerId: number, cancelled: boolean) => {
      const st = pointerStateRef.current;
      if (!st.active || st.pointerId !== pointerId) return;

      st.active = false;
      isDraggingRef.current = false;

      const finalX = dragX.get();
      const staleDrag = performance.now() - st.lastTime > 110;
      const releaseVx = staleDrag ? 0 : st.velocityX;
      const committed = cancelled
        ? 0
        : shouldCommitWelcomeSwipe(finalX, releaseVx);

      if (committed !== 0) {
        commitSwipeCard(committed, {
          fromUser: true,
          startX: finalX,
        });
      } else if (Math.abs(finalX) > 0.5) {
        snapAnimRef.current?.stop();
        snapAnimRef.current = animate(dragX, 0, {
          type: "spring",
          stiffness: 360,
          damping: 30,
          mass: 0.85,
        });
      } else {
        dragX.set(0);
      }
    },
    [commitSwipeCard, dragX]
  );

  // Window-level safety net so releasing a finger outside the card/viewport on mobile Safari
  // NEVER leaves a card stranded mid-drag
  useEffect(() => {
    if (!open) return;
    const onWinPointerUp = (event: PointerEvent) => {
      completeActivePointerDrag(event.pointerId, false);
    };
    const onWinPointerCancel = (event: PointerEvent) => {
      completeActivePointerDrag(event.pointerId, true);
    };
    window.addEventListener("pointerup", onWinPointerUp);
    window.addEventListener("pointercancel", onWinPointerCancel);
    return () => {
      window.removeEventListener("pointerup", onWinPointerUp);
      window.removeEventListener("pointercancel", onWinPointerCancel);
    };
  }, [completeActivePointerDrag, open]);

  const finishFrontPointerDrag = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore if already released
      }
      completeActivePointerDrag(event.pointerId, cancelled);
    },
    [completeActivePointerDrag]
  );

  const handleFrontPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishFrontPointerDrag(event, false);
    },
    [finishFrontPointerDrag]
  );

  const handleFrontPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      finishFrontPointerDrag(event, true);
    },
    [finishFrontPointerDrag]
  );

  const visibleCards = useMemo(
    () => getVisibleWelcomeCards(deckState.headIndex, WELCOME_SHOWCASE_CARDS),
    [deckState.headIndex]
  );
  const frontCard = visibleCards[0] ?? WELCOME_SHOWCASE_CARDS[0];
  const nextCard = visibleCards[1] ?? WELCOME_SHOWCASE_CARDS[1];
  const activeFinishStyle = FINISH_STYLES[frontCard.finish];
  const activePromo = deckState.promo;

  const handleBottomStageSwipeEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (
        Math.abs(info.offset.y) > Math.abs(info.offset.x) &&
        shouldDismissWelcomeBySwipeUp(info.offset.y, info.velocity.y)
      ) {
        handleEnterApp(
          info.point
            ? { clientX: info.point.x, clientY: info.point.y }
            : undefined
        );
      }
    },
    [handleEnterApp]
  );

  const dimensions = useMemo(
    () => computeWelcomeCardDimensions(isCompact, viewportHeight),
    [isCompact, viewportHeight]
  );
  const cardWidthPx = dimensions.width;
  const cardHeightPx = dimensions.height;

  const getCardNumber = (cardId: string): string => {
    const idx = WELCOME_SHOWCASE_CARDS.findIndex((item) => item.id === cardId);
    return String((idx >= 0 ? idx : 0) + 1).padStart(2, "0");
  };

  return (
    <AnimatePresence>
      {open ? (
        <m.section
          key="welcome-stack-reveal"
          data-testid="welcome-stack-screen"
          aria-label="İngilizce Kelime Kartları Giriş Ekranı"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReduced ? 0.08 : 0.12,
            ease: EASE_OUT_EXPO,
          }}
          className="fixed inset-0 z-[62] flex flex-col justify-between overflow-hidden bg-[#050507] text-white select-none pt-safe pb-safe"
        >
          {/* 3-ring pre-baked matte-obsidian architectural spiral (continuously counter-swaying on GPU!) */}
          <ObsidianSpiralStage
            reducedMotion={prefersReduced}
            hasSettled={hasEnteredMacro}
            innerDragRotate={innerSpiralRotate}
            midDragRotate={midSpiralRotate}
          />

          {/* Smoothly crossfading studio backglow harmonized with active card finish */}
          <AnimatePresence initial={false}>
            <m.div
              key={frontCard.finish}
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: prefersReduced ? 0.1 : 0.48,
                ease: HERO_LUXURY_EASE,
              }}
              className="pointer-events-none absolute inset-0"
              style={{ background: activeFinishStyle.ambientGlow }}
            />
          </AnimatePresence>

          {/* Compact lower legibility scrim dissolving spiral smoothly behind headline + CTA */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%]"
            style={{
              background:
                "linear-gradient(to top, #050507 0%, #050507 40%, rgba(5,5,7,0.82) 68%, rgba(5,5,7,0) 100%)",
            }}
          />

          {/* UPPER STAGE: Vertical Satin-Anodized Hero Card + Dead-Center Cradled Next Card */}
          <div
            onPointerMove={handleStagePointerMove}
            onPointerLeave={handleStagePointerLeave}
            className={cn(
              "relative z-20 flex min-h-0 flex-[1.24] w-full items-center justify-center",
              dimensions.isShortViewport ? "pt-2 sm:pt-5" : "pt-4 sm:pt-8"
            )}
          >
            <div
              className="relative flex items-center justify-center"
              style={{
                perspective: isCompact ? 1150 : 1450,
                width: "100%",
                maxWidth: isCompact ? 430 : 960,
                height: dimensions.stageHeight,
              }}
            >
              {/* Next vertical card tucked strictly dead-center (x = 0) behind hero, rising smoothly in 1:1 lockstep */}
              {hasEnteredMacro && !prefersReduced ? (
                <m.div
                  key={`next-${nextCard.id}`}
                  data-testid="welcome-stack-card-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.22, ease: HERO_LUXURY_EASE }}
                  style={{
                    position: "absolute",
                    width: cardWidthPx,
                    height: cardHeightPx,
                    zIndex: 2,
                    x: 0,
                    y: nextCardY,
                    rotateZ: entrance.settled.rotateZ,
                    rotateY: entrance.settled.rotateY,
                    rotateX: entrance.settled.rotateX,
                    scale: nextCardScale,
                    willChange: "transform, opacity",
                  }}
                  className="pointer-events-none"
                >
                  <MetallicCardFace
                    card={nextCard}
                    cardNumber={getCardNumber(nextCard.id)}
                    isFront={false}
                    isShortViewport={dimensions.isShortViewport}
                    dimOpacity={nextCardDim}
                    reducedMotion={prefersReduced}
                  />
                </m.div>
              ) : null}

              {/* Front centerpiece vertical card: outer rises strictly from dead center (x = 0); inner handles native pointer drag */}
              <m.div
                key={frontCard.id}
                data-testid="welcome-front-card"
                initial={
                  prefersReduced
                    ? {
                        x: 0,
                        y: entrance.settled.y,
                        scale: entrance.settled.scale,
                        rotateZ: 0,
                        rotateY: 0,
                        rotateX: entrance.settled.rotateX,
                        opacity: 1,
                      }
                    : hasEnteredMacro && activePromo
                      ? {
                          x: 0,
                          y: activePromo.y,
                          scale: activePromo.scale,
                          rotateZ: 0,
                          rotateY: 0,
                          rotateX: entrance.settled.rotateX,
                          opacity: 1,
                        }
                      : hasEnteredMacro
                        ? {
                            x: 0,
                            y: entrance.settled.y + 10,
                            scale: 0.935,
                            rotateZ: 0,
                            rotateY: 0,
                            rotateX: entrance.settled.rotateX,
                            opacity: 1,
                          }
                        : {
                            x: entrance.macro.x,
                            y: entrance.macro.y,
                            scale: entrance.macro.scale,
                            rotateZ:
                              entrance.macro.rotateZ -
                              entrance.settled.rotateZ,
                            rotateY:
                              entrance.macro.rotateY -
                              entrance.settled.rotateY,
                            rotateX: entrance.macro.rotateX,
                            opacity: entrance.macro.opacity,
                          }
                }
                animate={{
                  x: 0,
                  y: entrance.settled.y,
                  scale: entrance.settled.scale,
                  rotateZ: 0,
                  rotateY: 0,
                  rotateX: entrance.settled.rotateX,
                  opacity: 1,
                }}
                transition={
                  hasEnteredMacro
                    ? STACK_PROMOTE_SPRING
                    : {
                        duration: prefersReduced ? 0.14 : 0.94,
                        ease: HERO_LUXURY_EASE,
                      }
                }
                style={{
                  position: "absolute",
                  width: cardWidthPx,
                  height: cardHeightPx,
                  zIndex: 5,
                  willChange: "transform, opacity",
                }}
              >
                {/* Native pointer-captured 1:1 GPU drag wrapper (ZERO dragConstraints overshoot!) */}
                <m.div
                  onPointerDown={handleFrontPointerDown}
                  onPointerMove={handleFrontPointerMove}
                  onPointerUp={handleFrontPointerUp}
                  onPointerCancel={handleFrontPointerCancel}
                  style={{
                    x: dragX,
                    y: prefersReduced ? 0 : dragLiftY,
                    rotateZ: prefersReduced
                      ? entrance.settled.rotateZ
                      : dragRotateZ,
                    rotateY: prefersReduced
                      ? entrance.settled.rotateY
                      : dragRotateY,
                    willChange: "transform",
                  }}
                  className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
                >
                  {/* Uninterrupted idle breathe wrapper (never toggled on drag -> ZERO frame-0 vertical snap!) */}
                  <div
                    className={cn(
                      "h-full w-full",
                      !prefersReduced &&
                        hasEnteredMacro &&
                        "welcome-hero-breathe"
                    )}
                  >
                    {/* Inner desktop hover 3D tilt wrapper (zero React re-renders, zero CSS animation conflict) */}
                    <div
                      ref={heroTiltRef}
                      className="h-full w-full transition-transform duration-150 ease-out"
                      style={{ willChange: "transform" }}
                    >
                      <MetallicCardFace
                        card={frontCard}
                        cardNumber={getCardNumber(frontCard.id)}
                        isFront
                        isShortViewport={dimensions.isShortViewport}
                        knownOpacity={knownOpacity}
                        repeatOpacity={repeatOpacity}
                        indexOpacity={indexOpacity}
                        liveSheenX={liveSheenX}
                        liveSheenOpacity={liveSheenOpacity}
                        promoteDimFrom={
                          hasEnteredMacro && activePromo
                            ? activePromo.dimOpacity
                            : 0
                        }
                        reducedMotion={prefersReduced}
                      />
                    </div>
                  </div>
                </m.div>
              </m.div>

              {/* Flying exited vertical cards (parabolic weighted arc right/left, proportional release momentum) */}
              {flyingCards.map((flying) => {
                const arc = computeWelcomeSwipeThrow(
                  flying.direction,
                  cardWidthRef.current,
                  prefersReduced
                );
                const traveledRatio = Math.min(
                  0.55,
                  Math.abs(flying.startX) / Math.max(240, Math.abs(arc.targetX))
                );
                const throwDuration = prefersReduced
                  ? arc.duration
                  : Number((arc.duration * (1 - traveledRatio * 0.42)).toFixed(3));

                return (
                  <m.div
                    key={`fly-${flying.uid}`}
                    data-testid="welcome-flying-card"
                    data-direction={flying.direction === 1 ? "right" : "left"}
                    initial={{
                      x: entrance.settled.x + flying.startX,
                      y: entrance.settled.y + flying.startY,
                      rotateZ: flying.startRotateZ,
                      rotateY: flying.startRotateY,
                      rotateX: entrance.settled.rotateX,
                      scale: 1,
                      opacity: 1,
                    }}
                    animate={{
                      x: entrance.settled.x + arc.targetX,
                      y: [
                        entrance.settled.y + flying.startY,
                        entrance.settled.y + Math.min(flying.startY, arc.peakY),
                        entrance.settled.y + arc.endY,
                      ],
                      rotateZ: arc.targetRotateZ,
                      rotateY: arc.targetRotateY,
                      rotateX: 4,
                      scale: arc.targetScale,
                      opacity: [1, 1, 0],
                    }}
                    transition={{
                      duration: throwDuration,
                      ease: EASE_CARD_THROW,
                      times: [0, 0.54, 1],
                    }}
                    onAnimationComplete={() => {
                      setFlyingCards((prev) =>
                        prev.filter((item) => item.uid !== flying.uid)
                      );
                    }}
                    style={{
                      position: "absolute",
                      width: cardWidthPx,
                      height: cardHeightPx,
                      zIndex: 20,
                      willChange: "transform, opacity",
                    }}
                    className="pointer-events-none"
                  >
                    <MetallicCardFace
                      card={flying.card}
                      cardNumber={getCardNumber(flying.card.id)}
                      isFront
                      isShortViewport={dimensions.isShortViewport}
                      staticSwipeDir={flying.direction}
                      reducedMotion={prefersReduced}
                    />
                  </m.div>
                );
              })}
            </div>
          </div>

          {/* LOWER STAGE: Revolut-Clean Centered 2-Line Editorial Headline + High-Contrast White Pill CTA */}
          <m.div
            onPanEnd={handleBottomStageSwipeEnd}
            initial={prefersReduced ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: prefersReduced ? 0.14 : 0.64,
              delay: prefersReduced ? 0 : 0.24,
              ease: HERO_LUXURY_EASE,
            }}
            className={cn(
              "relative z-40 mx-auto flex w-full max-w-[440px] shrink-0 flex-col items-center px-6 text-center",
              dimensions.isShortViewport ? "pb-5 sm:pb-8" : "pb-7 sm:pb-10"
            )}
          >
            {/* Quiet brand mark */}
            <div className="inline-flex items-center gap-1.5 text-white/58">
              <MetallicBrandEmblem className="h-3.5 w-3.5 text-white/74" />
              <span className="text-[13px] font-medium tracking-[0.02em]">
                İngilizce
              </span>
            </div>

            {/* Bold 2-line white editorial headline */}
            <h1
              className={cn(
                "font-semibold leading-[1.07] tracking-[-0.032em] text-white",
                dimensions.isShortViewport
                  ? "mt-2 text-[26px] sm:text-[32px]"
                  : "mt-2 text-[30px] sm:text-[38px]"
              )}
            >
              Kartları kaydır,
              <br />
              kalıcı öğren
            </h1>

            {/* Quiet interactive left/right swipe cue */}
            <div
              data-testid="welcome-swipe-cue"
              className={cn(
                "flex items-center justify-center gap-3 text-[12.5px] font-medium tracking-[0.01em] sm:text-[13px]",
                dimensions.isShortViewport ? "mt-2.5" : "mt-3"
              )}
            >
              <button
                type="button"
                onClick={() => commitSwipeCard(-1, { fromUser: true })}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70",
                  activeCueDir === -1
                    ? "text-rose-300"
                    : "text-white/52 hover:text-white/86"
                )}
              >
                ← Sola · Tekrarla
              </button>
              <span aria-hidden="true" className="text-white/24">
                ·
              </span>
              <button
                type="button"
                onClick={() => commitSwipeCard(1, { fromUser: true })}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70",
                  activeCueDir === 1
                    ? "text-emerald-300"
                    : "text-white/52 hover:text-white/86"
                )}
              >
                Sağa · Biliyorum →
              </button>
            </div>

            {/* Quiet tabular metadata */}
            <p className="mt-1.5 font-mono text-[11px] tracking-[0.02em] text-white/38 tabular-nums sm:text-[11.5px]">
              {totalWords
                ? `${totalWords.toLocaleString("tr-TR")} kelime · A1–C2 · Çevrimdışı`
                : "9.700 kelime · A1–C2 · Çevrimdışı"}
            </p>

            {/* Revolut-inspired high-contrast solid pure-white full-width pill CTA */}
            <div
              className={cn(
                "flex w-full justify-center",
                dimensions.isShortViewport ? "mt-4 sm:mt-5" : "mt-5 sm:mt-6"
              )}
            >
              <m.button
                ref={enterBtnRef}
                type="button"
                data-testid="welcome-enter-btn"
                disabled={!ready}
                onPointerEnter={() => onPrepareEnterRef.current?.()}
                onFocus={() => onPrepareEnterRef.current?.()}
                onTouchStart={() => onPrepareEnterRef.current?.()}
                onClick={(event) =>
                  handleEnterApp({
                    clientX: event.clientX,
                    clientY: event.clientY,
                  })
                }
                whileHover={
                  prefersReduced || !ready ? undefined : { scale: 1.018 }
                }
                whileTap={
                  prefersReduced || !ready ? undefined : { scale: 0.975 }
                }
                transition={SPRING_BUTTON}
                aria-label={
                  ready ? "Uygulamaya giriş yap" : "Sözlük hazırlanıyor"
                }
                className={cn(
                  "relative inline-flex h-[52px] w-full max-w-[336px] cursor-pointer items-center justify-center gap-2 rounded-full text-[15.5px] font-semibold tracking-[-0.01em] transition-[background-color,box-shadow,opacity,color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white sm:h-[54px]",
                  ready
                    ? "bg-white text-[#09090b] shadow-[0_14px_30px_-12px_rgba(255,255,255,0.28)] hover:bg-white/92"
                    : "cursor-wait bg-white/82 text-[#09090b]/60"
                )}
              >
                {!ready ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-[#09090b]/20 border-t-[#09090b]/75"
                    />
                    <span>Hazırlanıyor…</span>
                  </>
                ) : (
                  <span>Başla</span>
                )}
              </m.button>
            </div>
          </m.div>
        </m.section>
      ) : null}
    </AnimatePresence>
  );
}
