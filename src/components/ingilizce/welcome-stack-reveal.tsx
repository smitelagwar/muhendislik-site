"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  m,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { ArrowDown, Check, X } from "lucide-react";
// Portal adaptörü: AI Studio/Vite `src/assets` içe aktarımı yerine doğrudan
// `/ingilizce` kapsamlı statik varlık yolu kullanılır (Next.js build hattı uyumlu).
const cardMetalPlatinum = "/ingilizce/assets/card_metal_platinum_1797077594412.jpg";
const cardMetalChampagne = "/ingilizce/assets/card_metal_champagne_1797077594634.jpg";
const cardMetalObsidian = "/ingilizce/assets/card_metal_obsidian_1797077591908.jpg";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  EASE_CARD_THROW,
  EASE_OUT_EXPO,
  SPRING_BUTTON,
} from "@/lib/ingilizce/motion-presets";
import {
  advanceWelcomeDeckIndex,
  computeNextAutoSwipeDirection,
  computeWelcomeFanSlot,
  computeWelcomeRevealOrigin,
  computeWelcomeSwipeThrow,
  getVisibleWelcomeCards,
  shouldCommitWelcomeSwipe,
  shouldDismissWelcomeBySwipeUp,
  WELCOME_SHOWCASE_CARDS,
  type MetallicCardFinish,
  type WelcomeShowcaseCard,
} from "@/lib/ingilizce/welcome-stack";
import {
  resolvePortalOriginFromPoint,
  resolvePortalOriginFromRect,
  type PortalOrigin,
} from "@/lib/ingilizce/portal-transition";
import { cn } from "@/lib/utils";

interface WelcomeStackRevealProps {
  open: boolean;
  ready: boolean;
  totalWords?: number;
  hapticsEnabled?: boolean;
  onEnter: (origin: PortalOrigin) => void;
}

interface FlyingWelcomeCard {
  uid: number;
  card: WelcomeShowcaseCard;
  direction: 1 | -1;
  startX: number;
  startRotateZ: number;
}

const FINISH_ASSETS: Record<
  MetallicCardFinish,
  {
    src: string;
    imgClass: string;
    fallbackBg: string;
    rimShadow: string;
    backShadow: string;
  }
> = {
  platinum: {
    src: cardMetalPlatinum,
    imgClass: "object-[60%_42%] scale-[2.25]",
    fallbackBg:
      "linear-gradient(132deg, #d7d2c8 0%, #86827c 36%, #2c2b2c 72%, #0e0e10 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(255,255,255,0.62), inset 1px 0 0.5px rgba(255,255,255,0.34), inset 0 -1px 1px rgba(0,0,0,0.72), 0 22px 44px -14px rgba(0,0,0,0.88)",
    backShadow:
      "inset 0 1px 0.5px rgba(255,255,255,0.42), 0 12px 24px -10px rgba(0,0,0,0.72)",
  },
  champagne: {
    src: cardMetalChampagne,
    imgClass: "object-[52%_50%] scale-[1.85]",
    fallbackBg:
      "linear-gradient(132deg, #d5bca1 0%, #7d6854 38%, #26201c 74%, #0d0c0b 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(255,238,215,0.58), inset 1px 0 0.5px rgba(255,232,202,0.3), inset 0 -1px 1px rgba(0,0,0,0.75), 0 22px 44px -14px rgba(0,0,0,0.88)",
    backShadow:
      "inset 0 1px 0.5px rgba(255,238,215,0.38), 0 12px 24px -10px rgba(0,0,0,0.72)",
  },
  obsidian: {
    src: cardMetalObsidian,
    imgClass: "object-[65%_52%] scale-[2.2]",
    fallbackBg:
      "linear-gradient(132deg, #8e949d 0%, #3d4047 36%, #18191d 74%, #09090b 100%)",
    rimShadow:
      "inset 0 1px 0.5px rgba(236,242,255,0.5), inset 1px 0 0.5px rgba(220,230,248,0.24), inset 0 -1px 1px rgba(0,0,0,0.78), 0 22px 44px -14px rgba(0,0,0,0.9)",
    backShadow:
      "inset 0 1px 0.5px rgba(236,242,255,0.34), 0 12px 24px -10px rgba(0,0,0,0.74)",
  },
};

const STACK_FAN_SPRING = {
  type: "spring" as const,
  stiffness: 185,
  damping: 26,
  mass: 1.04,
};

const STACK_PROMOTE_SPRING = {
  type: "spring" as const,
  stiffness: 220,
  damping: 27,
  mass: 0.96,
};

/**
 * Custom machined geometric layered-arc emblem inspired by luxury metal hardware.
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
        strokeOpacity="0.4"
      />
      <path
        d="M6.4 13.8c1.6-4.2 5.2-6.8 9.8-6.4"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeOpacity="0.95"
      />
      <path
        d="M7.9 16.4c2.1-3.6 5.5-5.5 9.7-5.1"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.68"
      />
      <path
        d="M10.4 18.2c2.1-2.4 4.7-3.6 7.8-3.3"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.42"
      />
    </svg>
  );
}

interface MetallicCardFaceProps {
  card: WelcomeShowcaseCard;
  isFront: boolean;
  swipeCueDirection: 1 | -1 | 0;
  swipeCueIntensity: number;
  sheenOffsetPercent?: number;
  dimOpacity?: number;
  reducedMotion: boolean;
}

const MetallicCardFace = memo(function MetallicCardFace({
  card,
  isFront,
  swipeCueDirection,
  swipeCueIntensity,
  sheenOffsetPercent = 0,
  dimOpacity = 0,
  reducedMotion,
}: MetallicCardFaceProps) {
  const asset = FINISH_ASSETS[card.finish];
  const clampedIntensity = Math.max(0, Math.min(1, swipeCueIntensity));

  return (
    <div
      className="relative h-full w-full overflow-hidden rounded-[22px] sm:rounded-[26px]"
      style={{
        background: asset.fallbackBg,
        boxShadow: isFront ? asset.rimShadow : asset.backShadow,
        contain: "layout paint",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
      }}
    >
      {/* Brushed-metal studio photography texture (zero CSS filter passes) */}
      <img
        src={asset.src}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        referrerPolicy="no-referrer"
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full select-none object-cover",
          asset.imgClass
        )}
      />

      {/* Sculpted directional light gradient + lower obsidian shadow falloff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(155deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.03) 34%, rgba(6,6,8,0.44) 70%, rgba(5,5,7,0.9) 100%)",
        }}
      />

      {/* Pure compositor depth shading for back cards (replaces expensive CSS filter: brightness) */}
      {dimOpacity > 0.01 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#050507]"
          style={{ opacity: dimOpacity }}
        />
      ) : null}

      {/* Directional interactive/auto-swipe metallic rim tint (emerald right / rose left) */}
      {isFront && swipeCueDirection !== 0 && clampedIntensity > 0.02 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-150"
          style={{
            opacity: clampedIntensity,
            background:
              swipeCueDirection === 1
                ? "radial-gradient(ellipse 85% 75% at 88% 18%, rgba(52,211,153,0.32) 0%, rgba(16,185,129,0.08) 52%, transparent 80%)"
                : "radial-gradient(ellipse 85% 75% at 14% 18%, rgba(251,113,133,0.32) 0%, rgba(244,63,94,0.08) 52%, transparent 80%)",
            boxShadow:
              swipeCueDirection === 1
                ? "inset 0 0 0 1.25px rgba(110,231,183,0.52)"
                : "inset 0 0 0 1.25px rgba(253,164,175,0.5)",
          }}
        />
      ) : null}

      {/* Living diagonal polished specular light sheen gliding across the front metal card */}
      {isFront && !reducedMotion ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="welcome-metallic-sheen absolute -inset-y-12 left-0 w-[46%]"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,250,240,0.08) 28%, rgba(255,252,245,0.38) 50%, rgba(255,250,240,0.08) 72%, transparent 100%)",
            }}
          />
          {Math.abs(sheenOffsetPercent) > 0.5 ? (
            <div
              className="absolute -inset-y-10 left-1/4 w-[48%]"
              style={{
                transform: `translate3d(${sheenOffsetPercent}%, 0, 0) skewX(-20deg)`,
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)",
              }}
            />
          ) : null}
        </div>
      ) : null}

      {/* Razor-thin top-left specular bevel edge highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[22px] sm:rounded-[26px]"
        style={{
          border: "1px solid rgba(255,255,255,0.16)",
        }}
      />

      {/* Laser-etched flashcard content */}
      <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-6">
        {/* Top machined header row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white/85">
            <MetallicBrandEmblem className="h-4 w-4 sm:h-[18px] sm:w-[18px] text-white/90" />
            <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-white/82 sm:text-[12px]">
              {card.level} · {card.pos}
            </span>
          </div>

          {/* Crisp directional stamp — illuminates only during right/left glide or drag */}
          <div
            className={cn(
              "inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide transition-opacity duration-150 sm:text-xs",
              swipeCueDirection === 1
                ? "text-emerald-200"
                : swipeCueDirection === -1
                  ? "text-rose-200"
                  : "text-transparent"
            )}
            style={{
              opacity: isFront && swipeCueDirection !== 0 ? clampedIntensity : 0,
            }}
          >
            {swipeCueDirection === 1 ? (
              <>
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>Biliyorum</span>
              </>
            ) : swipeCueDirection === -1 ? (
              <>
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>Tekrarla</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Center etched word & Turkish meaning (positioned cleanly above bottom fade) */}
        <div className="mb-3 sm:mb-4">
          <p
            className="text-[24px] font-semibold leading-[1.08] tracking-[-0.025em] text-white sm:text-[31px]"
            style={{
              textShadow: "0 1px 16px rgba(0,0,0,0.48)",
            }}
          >
            {card.word}
          </p>
          <p className="mt-1 text-[13px] font-normal tracking-[0.005em] text-white/80 sm:text-[15px]">
            {card.tr}
          </p>
          <p className="mt-2.5 truncate border-t border-white/12 pt-2 text-[11px] text-white/48 sm:text-[12px]">
            {card.example}
          </p>
        </div>
      </div>
    </div>
  );
});

/**
 * Plasma Platinum-inspired full-bleed luxury 3D brushed-metal card stack entry screen.
 * - Act 1: Dramatic angled 3D card fan reveal with gliding brushed-metal specular light sheen.
 * - Act 2: Living left ("Tekrarla") & right ("Biliyorum") card swipe choreography — plus
 *   direct 1:1 interactive finger/mouse swiping right on the front metallic card.
 * - Act 3: Seamless curtain lift into the app via the iconic bottom circular arrow button,
 *   upward swipe gesture, or Enter/Space/ArrowDown keyboard shortcut.
 */
export function WelcomeStackReveal({
  open,
  ready,
  totalWords,
  hapticsEnabled = true,
  onEnter,
}: WelcomeStackRevealProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const [isCompact, setIsCompact] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : true
  );
  const [headIndex, setHeadIndex] = useState(0);
  const [flyingCards, setFlyingCards] = useState<FlyingWelcomeCard[]>([]);
  const [activeCueDir, setActiveCueDir] = useState<1 | -1 | 0>(0);
  const [previewPullDir, setPreviewPullDir] = useState<1 | -1 | 0>(0);
  const [dragCueDir, setDragCueDir] = useState<1 | -1 | 0>(0);
  const [isDraggingCard, setIsDraggingCard] = useState(false);
  const [hasFannedIn, setHasFannedIn] = useState(false);

  const dragCueDirRef = useRef<1 | -1 | 0>(0);
  const flyUidRef = useRef(0);
  const autoStepRef = useRef(0);
  const userInteractedUntilRef = useRef(0);
  const cueTimerRef = useRef<number | null>(null);
  const pullCommitTimerRef = useRef<number | null>(null);
  const [cardWidth, setCardWidth] = useState(290);
  const enterBtnRef = useRef<HTMLButtonElement | null>(null);
  const onEnterRef = useRef(onEnter);

  // Portal adaptörü: en güncel geri çağrım etki sonrası ref'e yazılır.
  useEffect(() => {
    onEnterRef.current = onEnter;
  }, [onEnter]);

  // Track responsive mobile vs desktop geometry
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setIsCompact(mq.matches);
      setCardWidth(
        mq.matches
          ? Math.min(296, Math.round(window.innerWidth * 0.74))
          : 374
      );
    };
    update();
    mq.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      mq.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Mark fan-in completed after Act 1 spring settle
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(
      () => setHasFannedIn(true),
      prefersReduced ? 60 : 880
    );
    return () => window.clearTimeout(timer);
  }, [open, prefersReduced]);

  const commitSwipeCard = useCallback(
    (
      direction: 1 | -1,
      options?: { startX?: number; startRotateZ?: number; fromUser?: boolean }
    ) => {
      setPreviewPullDir(0);
      setHeadIndex((currentHead) => {
        const activeCard =
          WELCOME_SHOWCASE_CARDS[currentHead % WELCOME_SHOWCASE_CARDS.length];
        const uid = ++flyUidRef.current;

        setFlyingCards((prev) => [
          ...prev.slice(-2),
          {
            uid,
            card: activeCard,
            direction,
            startX: options?.startX ?? 0,
            startRotateZ: options?.startRotateZ ?? 19,
          },
        ]);

        setActiveCueDir(direction);
        if (cueTimerRef.current !== null) {
          window.clearTimeout(cueTimerRef.current);
        }
        cueTimerRef.current = window.setTimeout(() => {
          setActiveCueDir(0);
        }, 820);

        if (options?.fromUser) {
          triggerHaptic(
            direction === 1 ? "known" : "unknown",
            hapticsEnabled
          );
          userInteractedUntilRef.current = Date.now() + 4200;
        }

        return advanceWelcomeDeckIndex(
          currentHead,
          WELCOME_SHOWCASE_CARDS.length
        );
      });
    },
    [hapticsEnabled]
  );

  // Act 2: Two-stage readable human left/right choreography (gentle pull preview -> graceful throw)
  useEffect(() => {
    if (!open || prefersReduced) return;

    const triggerChoreographedSwipe = () => {
      if (Date.now() < userInteractedUntilRef.current || isDraggingCard) return;
      const dir = computeNextAutoSwipeDirection(autoStepRef.current++);
      setPreviewPullDir(dir);
      setActiveCueDir(dir);

      if (pullCommitTimerRef.current !== null) {
        window.clearTimeout(pullCommitTimerRef.current);
      }
      pullCommitTimerRef.current = window.setTimeout(() => {
        if (Date.now() < userInteractedUntilRef.current || isDraggingCard) {
          setPreviewPullDir(0);
          return;
        }
        const pullOffset = dir * (isCompact ? 78 : 108);
        const baseRot = computeWelcomeFanSlot(0, isCompact).rotateZ;
        commitSwipeCard(dir, {
          startX: pullOffset,
          startRotateZ: baseRot + dir * 7.5,
        });
      }, 620);
    };

    const firstDelay = window.setTimeout(triggerChoreographedSwipe, 1350);
    const interval = window.setInterval(triggerChoreographedSwipe, 3050);

    return () => {
      window.clearTimeout(firstDelay);
      window.clearInterval(interval);
      if (pullCommitTimerRef.current !== null) {
        window.clearTimeout(pullCommitTimerRef.current);
      }
    };
  }, [commitSwipeCard, isCompact, isDraggingCard, open, prefersReduced]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (cueTimerRef.current !== null) {
        window.clearTimeout(cueTimerRef.current);
      }
      if (pullCommitTimerRef.current !== null) {
        window.clearTimeout(pullCommitTimerRef.current);
      }
    };
  }, []);

  const handleEnterApp = useCallback(
    (point?: { clientX: number; clientY: number }) => {
      if (!ready) return;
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
    [hapticsEnabled, ready]
  );

  // Keyboard accessibility: Enter / Space / ArrowDown enters; ArrowLeft / ArrowRight previews a live swipe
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

  const visibleCards = useMemo(
    () => getVisibleWelcomeCards(headIndex, WELCOME_SHOWCASE_CARDS),
    [headIndex]
  );

  // Derived live directional cue (interactive drag > auto pull preview > active flight)
  const frontVisualDir: 1 | -1 | 0 = isDraggingCard
    ? dragCueDir
    : previewPullDir;
  const effectiveCueDir = isDraggingCard
    ? dragCueDir
    : previewPullDir !== 0
      ? previewPullDir
      : activeCueDir;
  const frontVisualIntensity = isDraggingCard
    ? dragCueDir !== 0
      ? 0.86
      : 0
    : previewPullDir !== 0
      ? 0.92
      : 0;
  const frontOffsetX = isDraggingCard
    ? 0
    : previewPullDir * (isCompact ? 78 : 108);

  const handleFrontDrag = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const nextDir: 1 | -1 | 0 =
        info.offset.x > 18 ? 1 : info.offset.x < -18 ? -1 : 0;
      if (nextDir !== dragCueDirRef.current) {
        dragCueDirRef.current = nextDir;
        setDragCueDir(nextDir);
      }
    },
    []
  );

  const handleFrontDragStart = useCallback(() => {
    setPreviewPullDir(0);
    setIsDraggingCard(true);
    userInteractedUntilRef.current = Date.now() + 5000;
  }, []);

  const handleFrontDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const committed = shouldCommitWelcomeSwipe(
        info.offset.x,
        info.velocity.x
      );
      setIsDraggingCard(false);
      dragCueDirRef.current = 0;
      setDragCueDir(0);

      if (committed !== 0) {
        const frontPose = computeWelcomeFanSlot(0, isCompact);
        commitSwipeCard(committed, {
          startX: info.offset.x,
          startRotateZ: frontPose.rotateZ + info.offset.x * 0.06,
          fromUser: true,
        });
      }
    },
    [commitSwipeCard, isCompact]
  );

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

  const cardWidthPx = isCompact ? 284 : 376;
  const cardHeightPx = isCompact ? 186 : 240;

  return (
    <AnimatePresence>
      {open ? (
        <m.section
          key="welcome-stack-reveal"
          data-testid="welcome-stack-screen"
          aria-label="İngilizce Kelime Kartları Giriş Ekranı"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.1 : 0.14, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-[62] flex flex-col justify-between overflow-hidden text-white select-none pt-safe pb-safe"
        >
          {/* Solid obsidian backdrop drops immediately on exit so ShopifyPortalTransition at z-[60] holds the exact #050507 seam */}
          <m.div
            aria-hidden="true"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.04 }}
            className="pointer-events-none absolute inset-0 bg-[#050507]"
          />

          {/* Ambient studio overhead rim illumination */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 76% 44% at 52% 24%, rgba(255,244,228,0.11) 0%, rgba(190,202,218,0.04) 48%, transparent 76%)",
            }}
          />

          {/* Subtle directional side aura synced with right/left card throws */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: effectiveCueDir === 1 ? 1 : 0,
              background:
                "radial-gradient(circle at 92% 36%, rgba(52,211,153,0.16) 0%, transparent 48%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: effectiveCueDir === -1 ? 1 : 0,
              background:
                "radial-gradient(circle at 8% 36%, rgba(251,113,133,0.15) 0%, transparent 48%)",
            }}
          />

          {/* UPPER STAGE: 3D Angled Metallic Card Stack */}
          <div className="relative flex min-h-0 flex-[1.22] w-full items-center justify-center overflow-hidden pt-6 sm:pt-10">
            <div
              className="relative flex items-center justify-center"
              style={{
                perspective: isCompact ? 1050 : 1350,
                width: "100%",
                maxWidth: isCompact ? 430 : 960,
                height: isCompact ? 320 : 400,
              }}
            >
              {/* Active fanned 3D stack (rendered back-to-front) */}
              {[...visibleCards].reverse().map((card, reversedIdx) => {
                const slotIndex = visibleCards.length - 1 - reversedIdx;
                const isFront = slotIndex === 0;
                const pose = computeWelcomeFanSlot(slotIndex, isCompact);
                const origin = computeWelcomeRevealOrigin(slotIndex, isCompact);

                // Subtle interactive breathing on cards behind while dragging or auto-pulling front card
                const dragProgress = Math.min(1, Math.abs(frontOffsetX) / 136);
                const nextPose =
                  slotIndex > 0
                    ? computeWelcomeFanSlot(slotIndex - 1, isCompact)
                    : pose;

                const targetX = isFront
                  ? pose.x + frontOffsetX
                  : pose.x + (nextPose.x - pose.x) * dragProgress * 0.42;
                const targetY = isFront
                  ? pose.y - Math.min(15, Math.abs(frontOffsetX) * 0.1)
                  : pose.y + (nextPose.y - pose.y) * dragProgress * 0.42;
                const targetRotateZ = isFront
                  ? pose.rotateZ + frontOffsetX * 0.078
                  : pose.rotateZ +
                    (nextPose.rotateZ - pose.rotateZ) * dragProgress * 0.42;
                const targetRotateY = isFront
                  ? pose.rotateY + frontOffsetX * 0.055
                  : pose.rotateY;
                const targetScale = isFront
                  ? pose.scale
                  : pose.scale +
                    (nextPose.scale - pose.scale) * dragProgress * 0.42;

                return (
                  <m.div
                    key={card.id}
                    data-testid={
                      isFront
                        ? "welcome-front-card"
                        : `welcome-stack-card-${slotIndex}`
                    }
                    initial={
                      prefersReduced
                        ? {
                            x: pose.x,
                            y: pose.y,
                            rotateZ: pose.rotateZ,
                            rotateY: pose.rotateY,
                            rotateX: pose.rotateX,
                            scale: pose.scale,
                            opacity: pose.opacity,
                          }
                        : {
                            x: origin.x,
                            y: origin.y,
                            rotateZ: origin.rotateZ,
                            rotateY: origin.rotateY,
                            rotateX: pose.rotateX,
                            scale: origin.scale,
                            opacity: origin.opacity,
                          }
                    }
                    animate={{
                      x: targetX,
                      y: targetY,
                      rotateZ: targetRotateZ,
                      rotateY: targetRotateY,
                      rotateX: pose.rotateX,
                      scale: targetScale,
                      opacity: pose.opacity,
                    }}
                    transition={
                      isFront && isDraggingCard
                        ? { type: "tween", duration: 0 }
                        : hasFannedIn
                          ? STACK_PROMOTE_SPRING
                          : {
                              ...STACK_FAN_SPRING,
                              delay: prefersReduced ? 0 : slotIndex * 0.065,
                            }
                    }
                    drag={isFront ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.85}
                    dragMomentum={false}
                    onDragStart={isFront ? handleFrontDragStart : undefined}
                    onDrag={isFront ? handleFrontDrag : undefined}
                    onDragEnd={isFront ? handleFrontDragEnd : undefined}
                    style={{
                      position: "absolute",
                      width: cardWidthPx,
                      height: cardHeightPx,
                      zIndex: pose.zIndex,
                      transformStyle: "preserve-3d",
                      willChange: isFront ? "transform, opacity" : undefined,
                    }}
                    className={cn(
                      isFront
                        ? "cursor-grab touch-none active:cursor-grabbing"
                        : "pointer-events-none"
                    )}
                  >
                    <MetallicCardFace
                      card={card}
                      isFront={isFront}
                      swipeCueDirection={isFront ? frontVisualDir : 0}
                      swipeCueIntensity={isFront ? frontVisualIntensity : 0}
                      sheenOffsetPercent={isFront ? frontOffsetX * 0.42 : 0}
                      dimOpacity={
                        slotIndex === 0
                          ? 0
                          : Number(
                              Math.max(0, Math.min(0.82, 1 - pose.brightness)).toFixed(
                                3
                              )
                            )
                      }
                      reducedMotion={prefersReduced}
                    />
                  </m.div>
                );
              })}

              {/* Flying exited cards (arcs cleanly right for Biliyorum or left for Tekrarla) */}
              {flyingCards.map((flying) => {
                const frontPose = computeWelcomeFanSlot(0, isCompact);
                const arc = computeWelcomeSwipeThrow(
                  flying.direction,
                  cardWidth,
                  prefersReduced
                );
                return (
                  <m.div
                    key={`fly-${flying.uid}`}
                    data-testid="welcome-flying-card"
                    data-direction={flying.direction === 1 ? "right" : "left"}
                    initial={{
                      x: frontPose.x + flying.startX,
                      y: frontPose.y,
                      rotateZ: flying.startRotateZ,
                      rotateY: frontPose.rotateY,
                      rotateX: frontPose.rotateX,
                      scale: 1,
                      opacity: 1,
                    }}
                    animate={{
                      x: frontPose.x + arc.targetX,
                      y: [frontPose.y, frontPose.y + arc.peakY, frontPose.y + arc.endY],
                      rotateZ: arc.targetRotateZ,
                      rotateY: arc.targetRotateY,
                      rotateX: 4,
                      scale: arc.targetScale,
                      opacity: [1, 0.96, 0],
                    }}
                    transition={{
                      duration: arc.duration,
                      ease: EASE_CARD_THROW,
                      times: [0, 0.42, 1],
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
                      transformStyle: "preserve-3d",
                      willChange: "transform, opacity",
                    }}
                    className="pointer-events-none"
                  >
                    <MetallicCardFace
                      card={flying.card}
                      isFront
                      swipeCueDirection={flying.direction}
                      swipeCueIntensity={0.95}
                      reducedMotion={prefersReduced}
                    />
                  </m.div>
                );
              })}
            </div>

            {/* Signature Plasma obsidian lower-edge vignette fade melting the card bases into black */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-32 sm:h-40"
              style={{
                background:
                  "linear-gradient(to top, #050507 0%, #050507 20%, rgba(5,5,7,0.82) 52%, rgba(5,5,7,0) 100%)",
              }}
            />
          </div>

          {/* LOWER STAGE: Restrained Luxury Copy + Live Swipe Cue + Circular Down Action */}
          <m.div
            onPanEnd={handleBottomStageSwipeEnd}
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: prefersReduced ? 0.14 : 0.65,
              delay: prefersReduced ? 0 : 0.24,
              ease: EASE_OUT_EXPO,
            }}
            className="relative z-40 mx-auto flex w-full max-w-[540px] shrink-0 flex-col items-center px-6 pb-8 text-center sm:pb-12"
          >
            {/* Brand emblem + wordmark */}
            <div className="inline-flex items-center gap-2 text-white/62">
              <MetallicBrandEmblem className="h-4 w-4 text-white/75" />
              <span className="text-[14px] font-medium tracking-[0.02em]">
                İngilizce
              </span>
            </div>

            {/* Headline */}
            <h1 className="mt-3 max-w-[340px] text-[26px] font-semibold leading-[1.16] tracking-[-0.028em] text-white [text-wrap:balance] sm:max-w-[460px] sm:text-[34px]">
              Kartları kaydır, kalıcı öğren
            </h1>

            {/* Clean unboxed left/right swipe direction indicator synced live to card throws */}
            <div
              data-testid="welcome-swipe-cue"
              className="mt-3.5 flex items-center justify-center gap-3 text-[12.5px] font-medium tracking-[0.01em] sm:text-[13px]"
            >
              <button
                type="button"
                onClick={() => commitSwipeCard(-1, { fromUser: true })}
                className={cn(
                  "cursor-pointer whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 rounded",
                  effectiveCueDir === -1
                    ? "text-rose-300"
                    : "text-white/46 hover:text-white/75"
                )}
              >
                ← Sola · Tekrarla
              </button>
              <span aria-hidden="true" className="text-white/22">
                ·
              </span>
              <button
                type="button"
                onClick={() => commitSwipeCard(1, { fromUser: true })}
                className={cn(
                  "cursor-pointer whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 rounded",
                  effectiveCueDir === 1
                    ? "text-emerald-300"
                    : "text-white/46 hover:text-white/75"
                )}
              >
                Sağa · Biliyorum →
              </button>
            </div>

            {/* Quiet tabular metadata */}
            <p className="mt-2 font-mono text-[11.5px] tracking-[0.02em] text-white/36 tabular-nums">
              {totalWords
                ? `${totalWords.toLocaleString("tr-TR")} kelime · A1–C2 · Çevrimdışı`
                : "9.452 kelime · A1–C2 · Çevrimdışı"}
            </p>

            {/* Iconic Plasma circular down-arrow entry CTA */}
            <div className="mt-7 flex flex-col items-center gap-2 sm:mt-8">
              <m.button
                ref={enterBtnRef}
                type="button"
                data-testid="welcome-enter-btn"
                disabled={!ready}
                onClick={(event) =>
                  handleEnterApp({
                    clientX: event.clientX,
                    clientY: event.clientY,
                  })
                }
                whileHover={prefersReduced || !ready ? undefined : { scale: 1.06 }}
                whileTap={prefersReduced || !ready ? undefined : { scale: 0.94 }}
                transition={SPRING_BUTTON}
                aria-label={ready ? "Uygulamaya giriş yap" : "Sözlük hazırlanıyor"}
                className={cn(
                  "relative inline-flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border transition-[background-color,border-color,box-shadow,opacity] duration-200 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white/75",
                  ready
                    ? "border-white/16 bg-white/[0.09] text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28),0_12px_32px_rgba(0,0,0,0.65)] hover:border-white/28 hover:bg-white/[0.15]"
                    : "cursor-wait border-white/10 bg-white/[0.05] text-white/45"
                )}
              >
                {/* Subtle circular loading indicator while lexicon finishes hydrating */}
                {!ready ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[-2px] animate-spin rounded-full border border-transparent border-t-white/60"
                  />
                ) : null}

                <m.span
                  animate={
                    prefersReduced || !ready
                      ? undefined
                      : { y: [0, 2.5, 0] }
                  }
                  transition={
                    prefersReduced || !ready
                      ? undefined
                      : {
                          duration: 2.2,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                >
                  <ArrowDown className="h-5 w-5" strokeWidth={1.85} />
                </m.span>
              </m.button>

              <span className="text-[11.5px] font-medium tracking-[0.04em] text-white/42">
                {ready ? "Başla" : "Hazırlanıyor"}
              </span>
            </div>
          </m.div>
        </m.section>
      ) : null}
    </AnimatePresence>
  );
}

