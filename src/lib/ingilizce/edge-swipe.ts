"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Soldan kenar geri hareketinin başlayabileceği maksimum X piksel bölgesi */
export const EDGE_SWIPE_START_ZONE_PX = 24;
/** Geri dönüşün tetikleneceği yatay mesafe eşiği (px) */
export const EDGE_SWIPE_COMMIT_DX = 84;
/** Hızlı savurma ile geri dönüş için hız eşiği (px/ms) */
export const EDGE_SWIPE_COMMIT_VELOCITY = 0.45;
/** Yatay hareketin başlaması için minimum mesafe (px) */
const EDGE_SWIPE_ACTIVATION_DX = 10;

const GESTURE_HINT_STORAGE_KEY = "ingilizce-studyo-v1:gesture-hint-seen";

export function canStartEdgeSwipe(startX: number, enabled: boolean): boolean {
  if (!enabled) return false;
  return Number.isFinite(startX) && startX >= 0 && startX <= EDGE_SWIPE_START_ZONE_PX;
}

export interface EdgeSwipeEvaluation {
  /** Kenar geri hareketi aktif olarak izleniyor */
  active: boolean;
  /** Dikey kaydırma veya ters yön nedeniyle iptal edildi */
  cancelled: boolean;
  /** 0..1 arası görsel ilerleme oranı */
  progress: number;
  /** Görsel gösterge için yatay ofset (px) */
  offsetX: number;
}

export function evaluateEdgeSwipeMove(params: {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}): EdgeSwipeEvaluation {
  const dx = params.currentX - params.startX;
  const dy = params.currentY - params.startY;
  const absDy = Math.abs(dy);

  // Sola çekme veya baskın dikey kaydırma varsa iptal et
  if (dx < -6 || (absDy > 14 && absDy > dx * 1.15)) {
    return { active: false, cancelled: true, progress: 0, offsetX: 0 };
  }

  if (dx < EDGE_SWIPE_ACTIVATION_DX) {
    return { active: false, cancelled: false, progress: 0, offsetX: 0 };
  }

  const progress = Math.min(1, Math.max(0, dx / EDGE_SWIPE_COMMIT_DX));
  const offsetX = Math.min(44, dx * 0.42);
  return { active: true, cancelled: false, progress, offsetX };
}

export function shouldCommitEdgeSwipe(params: {
  dx: number;
  velocityX: number;
}): boolean {
  if (params.dx >= EDGE_SWIPE_COMMIT_DX) return true;
  return params.dx >= 44 && params.velocityX >= EDGE_SWIPE_COMMIT_VELOCITY;
}

/**
 * İlk açılış kaydırma ipucunun gösterilip gösterilmeyeceğini saf biçimde belirler.
 */
export function shouldShowStudyGestureHint(params: {
  hasSeen: boolean;
  isFinished: boolean;
  isExploring: boolean;
  listeningActive: boolean;
  revealed: boolean;
}): boolean {
  if (params.hasSeen) return false;
  if (params.isFinished || params.isExploring || params.listeningActive) {
    return false;
  }
  return !params.revealed;
}

export function readStudyGestureHintSeen(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(GESTURE_HINT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function persistStudyGestureHintSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GESTURE_HINT_STORAGE_KEY, "1");
  } catch {
    // Gizli modda sessizce geçilir.
  }
}

export interface EdgeSwipeVisualState {
  active: boolean;
  progress: number;
  offsetX: number;
  ready: boolean;
}

const IDLE_STATE: EdgeSwipeVisualState = {
  active: false,
  progress: 0,
  offsetX: 0,
  ready: false,
};

/**
 * Mobil dokunmatik ekranlarda sol kenardan (`x <= 24px`) sağa kaydırarak geri dönüş kancası.
 * Kart sürüklemesiyle çakışmaması için yalnızca ekranın sol 24px kenarından başlayan
 * dokunuşları dinler; dikey kaydırmada anında vazgeçer.
 */
export function useEdgeSwipeBack(params: {
  containerRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  onBack: () => void;
}): EdgeSwipeVisualState {
  const { containerRef, enabled, onBack } = params;
  const [visual, setVisual] = useState<EdgeSwipeVisualState>(IDLE_STATE);
  const onBackRef = useRef(onBack);

  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) {
      setVisual(IDLE_STATE);
      return;
    }

    let tracking = false;
    let locked = false;
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let lastDx = 0;

    const reset = () => {
      tracking = false;
      locked = false;
      lastDx = 0;
      setVisual(IDLE_STATE);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        reset();
        return;
      }
      const touch = event.touches[0];
      if (!canStartEdgeSwipe(touch.clientX, enabled)) {
        tracking = false;
        return;
      }
      tracking = true;
      locked = false;
      startX = touch.clientX;
      startY = touch.clientY;
      startTime = performance.now();
      lastDx = 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!tracking || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const evalResult = evaluateEdgeSwipeMove({
        startX,
        startY,
        currentX: touch.clientX,
        currentY: touch.clientY,
      });

      if (evalResult.cancelled) {
        reset();
        return;
      }

      if (evalResult.active) {
        locked = true;
        lastDx = touch.clientX - startX;
        setVisual({
          active: true,
          progress: evalResult.progress,
          offsetX: evalResult.offsetX,
          ready: evalResult.progress >= 1,
        });
      }
    };

    const onTouchEnd = () => {
      if (!tracking) return;
      const elapsed = Math.max(1, performance.now() - startTime);
      const velocityX = lastDx / elapsed;
      const shouldCommit =
        locked && shouldCommitEdgeSwipe({ dx: lastDx, velocityX });
      reset();
      if (shouldCommit) {
        onBackRef.current();
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", reset, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", reset);
    };
  }, [containerRef, enabled]);

  return visual;
}
