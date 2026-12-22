"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { classifyTouchDragIntent } from "@/lib/ingilizce/sentence-drag-arbitration";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  findNearestWordIndexForStart,
  groupTokenRectsIntoLines,
  resolveWordIndexAtPoint,
  START_WORD_SNAP_PX,
  type TokenBox,
  type VisualTextLine,
} from "@/lib/ingilizce/range-selection-geometry";
import {
  normalizeTokenRange,
  RANGE_LONG_PRESS_CANCEL_PX,
  RANGE_LONG_PRESS_MS,
} from "@/lib/ingilizce/range-translation";

export interface LiveTokenRange {
  start: number;
  end: number;
}

export interface UseSentenceRangeDragOptions {
  scopeKey: string;
  /** Tokenların üzerinde bulunan 0-tabanlı kelime indeks özniteliği */
  tokenAttr: "data-en-word-index" | "data-tr-word-index";
  enabled: boolean;
  hapticsEnabled?: boolean;
  onLockChange?: (locked: boolean) => void;
  onCommitRange: (
    startWordIndex: number,
    endWordIndex: number,
    anchorEl: HTMLElement
  ) => void;
}

interface ActiveDragSession {
  pointerId: number;
  pointerType: string;
  touchIdentifier: number | null;
  startX: number;
  startY: number;
  anchorIndex: number;
  currentIndex: number;
  anchorEl: HTMLElement;
  locked: boolean;
  movedAcrossWords: boolean;
  longPressTimer: number | null;
  lastHapticAt: number;
  lines: VisualTextLine[];
}

function measureScopeTokenBoxes(
  scopeKey: string,
  tokenAttr: "data-en-word-index" | "data-tr-word-index"
): { boxes: TokenBox[]; elementsByIndex: Map<number, HTMLElement> } {
  const boxes: TokenBox[] = [];
  const elementsByIndex = new Map<number, HTMLElement>();
  if (typeof document === "undefined") {
    return { boxes, elementsByIndex };
  }

  const nodes = document.querySelectorAll(`[${tokenAttr}][data-range-scope]`);
  for (const node of nodes) {
    if (!(node instanceof HTMLElement) || !node.isConnected) continue;
    if (node.getAttribute("data-range-scope") !== scopeKey) continue;
    const parsed = Number.parseInt(node.getAttribute(tokenAttr) ?? "", 10);
    if (!Number.isFinite(parsed) || parsed < 0) continue;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    boxes.push({
      wordIndex: parsed,
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
    });
    elementsByIndex.set(parsed, node);
  }

  return { boxes, elementsByIndex };
}

function findLiveTokenElement(
  scopeKey: string,
  tokenAttr: "data-en-word-index" | "data-tr-word-index",
  wordIndex: number
): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const nodes = document.querySelectorAll(
    `[${tokenAttr}="${wordIndex}"][data-range-scope]`
  );
  for (const node of nodes) {
    if (
      node instanceof HTMLElement &&
      node.isConnected &&
      node.getAttribute("data-range-scope") === scopeKey
    ) {
      return node;
    }
  }
  return null;
}

/**
 * Cümle içi serbest kelime aralığı seçimi jest yöneticisi:
 * - Hem mobilde (touch) hem masaüstünde (mouse/pen) 220 ms basılı tutunca otomatik aktifleşir
 *   (dokunmatikte hafif titreşim + anında amber vurgu kilidi).
 * - Masaüstünde (mouse/pen) ayrıca 220 ms beklemeden ikinci kelimeye sürüklenince de anında başlar.
 * - Saf 2B satır geometrisiyle çalışır: sağa, sola, satırlar arası, ortalanmış kısa alt satıra,
 *   satır dışı sağ/sol boşluklara, ilk satırın üstüne veya komple cümleyi almak için son satırın
 *   altına doğru bastırarak sürüklerken asla takılmadan kusursuz seçim yapar.
 * - Boşluk/tırnak üstüne basılsa bile yakın kelimeye (18 px) otomatik yapışır; tek tıklama,
 *   kart kaydırma, slayt geçişi ve sayfa kaydırmasını asla bozmaz.
 */
export function useSentenceRangeDrag({
  scopeKey,
  tokenAttr,
  enabled,
  hapticsEnabled = true,
  onLockChange,
  onCommitRange,
}: UseSentenceRangeDragOptions) {
  const [liveRange, setLiveRange] = useState<LiveTokenRange | null>(null);
  const [isRangeLocked, setIsRangeLocked] = useState(false);

  const sessionRef = useRef<ActiveDragSession | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const optionsRef = useRef({
    scopeKey,
    tokenAttr,
    hapticsEnabled,
    onLockChange,
    onCommitRange,
  });
  optionsRef.current = {
    scopeKey,
    tokenAttr,
    hapticsEnabled,
    onLockChange,
    onCommitRange,
  };

  const resetSession = useCallback(() => {
    const s = sessionRef.current;
    if (s) {
      if (s.longPressTimer !== null) {
        window.clearTimeout(s.longPressTimer);
      }
      if (s.locked) {
        optionsRef.current.onLockChange?.(false);
      }
    }
    sessionRef.current = null;
    cleanupListenersRef.current?.();
    cleanupListenersRef.current = null;
    setIsRangeLocked(false);
    setLiveRange(null);
  }, []);

  useEffect(() => {
    return () => {
      resetSession();
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, [resetSession, scopeKey]);

  const armClickSuppression = useCallback(() => {
    suppressClickRef.current = true;
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 360);
  }, []);

  const shouldSuppressClick = useCallback((): boolean => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
      return true;
    }
    return false;
  }, []);

  const beginSessionOnWord = useCallback(
    (
      wordIndex: number,
      anchorEl: HTMLElement,
      event: ReactPointerEvent<HTMLElement>
    ) => {
      resetSession();

      const isTouch = event.pointerType === "touch";
      const { boxes } = measureScopeTokenBoxes(
        optionsRef.current.scopeKey,
        optionsRef.current.tokenAttr
      );
      const initialLines = groupTokenRectsIntoLines(boxes);

      const session: ActiveDragSession = {
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        touchIdentifier: null,
        startX: event.clientX,
        startY: event.clientY,
        anchorIndex: wordIndex,
        currentIndex: wordIndex,
        anchorEl,
        locked: false,
        movedAcrossWords: false,
        longPressTimer: null,
        lastHapticAt: 0,
        lines: initialLines,
      };
      sessionRef.current = session;

      const clearBrowserTextSelection = () => {
        try {
          window.getSelection()?.removeAllRanges();
        } catch {
          // Tarayıcı izin vermezse sessiz geç
        }
      };

      const ensureFreshLines = (s: ActiveDragSession): VisualTextLine[] => {
        if (s.lines.length > 0) return s.lines;
        const measured = measureScopeTokenBoxes(
          optionsRef.current.scopeKey,
          optionsRef.current.tokenAttr
        );
        s.lines = groupTokenRectsIntoLines(measured.boxes);
        return s.lines;
      };

      const activateLock = (
        s: ActiveDragSession,
        targetIndex: number,
        pulseHaptic: boolean
      ) => {
        if (s.longPressTimer !== null) {
          window.clearTimeout(s.longPressTimer);
          s.longPressTimer = null;
        }
        // Kilit anında güncel DOM konumlarını tazele (ör. önceki popover kapandıysa kayma olmasın)
        const measured = measureScopeTokenBoxes(
          optionsRef.current.scopeKey,
          optionsRef.current.tokenAttr
        );
        if (measured.boxes.length > 0) {
          s.lines = groupTokenRectsIntoLines(measured.boxes);
        }
        s.locked = true;
        s.currentIndex = targetIndex;
        if (targetIndex !== s.anchorIndex) {
          s.movedAcrossWords = true;
        }
        setIsRangeLocked(true);
        optionsRef.current.onLockChange?.(true);
        clearBrowserTextSelection();
        if (pulseHaptic && s.pointerType === "touch") {
          s.lastHapticAt = Date.now();
          triggerHaptic("tap", optionsRef.current.hapticsEnabled);
        }
        const range = normalizeTokenRange(s.anchorIndex, targetIndex);
        setLiveRange({ start: range.start, end: range.end });
      };

      const updateTargetAtPoint = (clientX: number, clientY: number) => {
        const s = sessionRef.current;
        if (!s) return;

        const lines = ensureFreshLines(s);
        const resolvedIndex = resolveWordIndexAtPoint(lines, clientX, clientY);
        if (resolvedIndex === null) return;

        if (!s.locked) {
          // Masaüstü / kalem: basılı tutma süresi dolmadan farklı kelimeye sürüklenirse anında aktifleş
          if (resolvedIndex !== s.anchorIndex) {
            activateLock(s, resolvedIndex, false);
          }
          return;
        }

        if (resolvedIndex !== s.currentIndex) {
          s.currentIndex = resolvedIndex;
          if (resolvedIndex !== s.anchorIndex) {
            s.movedAcrossWords = true;
          }
          clearBrowserTextSelection();
          const range = normalizeTokenRange(s.anchorIndex, resolvedIndex);
          setLiveRange({ start: range.start, end: range.end });
          if (s.pointerType === "touch") {
            const now = Date.now();
            if (now - s.lastHapticAt >= 32) {
              s.lastHapticAt = now;
              triggerHaptic("tap", optionsRef.current.hapticsEnabled);
            }
          }
        }
      };

      // Hem mobilde hem masaüstünde basılı tutunca 220 ms sonunda otomatik aktifleş
      session.longPressTimer = window.setTimeout(() => {
        const s = sessionRef.current;
        if (!s || s.pointerId !== event.pointerId || s.locked) return;
        activateLock(s, s.anchorIndex, true);
      }, RANGE_LONG_PRESS_MS);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const s = sessionRef.current;
        if (!s || moveEvent.pointerId !== s.pointerId) return;

        if (s.pointerType === "touch") {
          if (!s.locked) {
            const intent = classifyTouchDragIntent(
              moveEvent.clientX - s.startX,
              moveEvent.clientY - s.startY,
              { verticalCancelPx: RANGE_LONG_PRESS_CANCEL_PX }
            );
            if (intent === "horizontal-range") {
              const lines = ensureFreshLines(s);
              const resolvedIndex =
                resolveWordIndexAtPoint(
                  lines,
                  moveEvent.clientX,
                  moveEvent.clientY
                ) ?? s.anchorIndex;
              activateLock(s, resolvedIndex, true);
              return;
            }
            if (intent === "vertical-scroll") {
              // Belirgin dikey kaydırma: doğal kart/sayfa kaydırmasına bırak
              resetSession();
            }
            return;
          }
          updateTargetAtPoint(moveEvent.clientX, moveEvent.clientY);
          return;
        }

        // Masaüstü (mouse / pen)
        if (!s.locked) {
          // Hafif sürüklemede bile başka kelimeye veya cümle dışına çekildiyse anında kilitle
          if (
            Math.hypot(
              moveEvent.clientX - s.startX,
              moveEvent.clientY - s.startY
            ) >= 4
          ) {
            updateTargetAtPoint(moveEvent.clientX, moveEvent.clientY);
          }
          return;
        }

        moveEvent.preventDefault();
        updateTargetAtPoint(moveEvent.clientX, moveEvent.clientY);
      };

      const findMatchingTouch = (
        touches: TouchList,
        s: ActiveDragSession
      ): Touch | null => {
        if (touches.length === 0) return null;
        if (s.touchIdentifier !== null) {
          for (let i = 0; i < touches.length; i += 1) {
            if (touches[i].identifier === s.touchIdentifier) {
              return touches[i];
            }
          }
        }
        const first = touches[0];
        s.touchIdentifier = first.identifier;
        return first;
      };

      const touchTarget =
        isTouch && event.target instanceof EventTarget ? event.target : null;
      let lastProcessedTouchEvent: TouchEvent | null = null;

      const handleTouchMove = (touchEvent: TouchEvent) => {
        if (lastProcessedTouchEvent === touchEvent) return;
        lastProcessedTouchEvent = touchEvent;

        const s = sessionRef.current;
        if (!s || s.pointerType !== "touch") return;

        // İkinci parmak (çimdik/yakınlaştırma) dokunursa seçimi güvenle iptal et
        if (touchEvent.touches.length > 1) {
          resetSession();
          return;
        }

        const touch = findMatchingTouch(touchEvent.touches, s);
        if (!touch) return;

        if (!s.locked) {
          const intent = classifyTouchDragIntent(
            touch.clientX - s.startX,
            touch.clientY - s.startY,
            { verticalCancelPx: RANGE_LONG_PRESS_CANCEL_PX }
          );
          if (intent === "horizontal-range") {
            const lines = ensureFreshLines(s);
            const resolvedIndex =
              resolveWordIndexAtPoint(lines, touch.clientX, touch.clientY) ??
              s.anchorIndex;
            activateLock(s, resolvedIndex, true);
            if (touchEvent.cancelable) {
              touchEvent.preventDefault();
            }
            return;
          }
          if (intent === "vertical-scroll") {
            resetSession();
          }
          return;
        }

        // Kilitliyken tarayıcının dikey kaydırma, yenileme veya kopyalama menüsünü engelle
        if (touchEvent.cancelable) {
          touchEvent.preventDefault();
        }
        updateTargetAtPoint(touch.clientX, touch.clientY);
      };

      const finish = (commitAllowed: boolean) => {
        const s = sessionRef.current;
        if (!s) return;

        const wasLocked = s.locked;
        const movedAcross = s.movedAcrossWords;
        const range = normalizeTokenRange(s.anchorIndex, s.currentIndex);
        const midWordIndex = Math.floor((range.start + range.end) / 2);
        const liveMidEl = findLiveTokenElement(
          optionsRef.current.scopeKey,
          optionsRef.current.tokenAttr,
          midWordIndex
        );
        const liveStartEl = findLiveTokenElement(
          optionsRef.current.scopeKey,
          optionsRef.current.tokenAttr,
          range.start
        );
        const targetAnchor =
          liveMidEl ??
          liveStartEl ??
          (s.anchorEl.isConnected ? s.anchorEl : null);

        resetSession();

        if (commitAllowed && wasLocked && range.count >= 2 && targetAnchor) {
          armClickSuppression();
          clearBrowserTextSelection();
          optionsRef.current.onCommitRange(range.start, range.end, targetAnchor);
        } else if (wasLocked && movedAcross) {
          // Kullanıcı birden fazla kelimeye sürükleyip bilerek tek kelimeye geri döndü: temiz iptal
          armClickSuppression();
          clearBrowserTextSelection();
        }
      };

      const handlePointerUp = (upEvent: PointerEvent) => {
        const s = sessionRef.current;
        if (!s || upEvent.pointerId !== s.pointerId) return;
        finish(true);
      };

      const handlePointerCancel = (cancelEvent: PointerEvent) => {
        const s = sessionRef.current;
        if (!s || cancelEvent.pointerId !== s.pointerId) return;
        finish(false);
      };

      const handleTouchEnd = (endEvent: TouchEvent) => {
        if (lastProcessedTouchEvent === endEvent) return;
        lastProcessedTouchEvent = endEvent;
        const s = sessionRef.current;
        if (!s || s.pointerType !== "touch") return;
        if (endEvent.touches.length === 0) {
          finish(true);
        }
      };

      const handleTouchCancel = (cancelEvent: TouchEvent) => {
        if (lastProcessedTouchEvent === cancelEvent) return;
        lastProcessedTouchEvent = cancelEvent;
        const s = sessionRef.current;
        if (!s || s.pointerType !== "touch") return;
        finish(false);
      };

      const handleContextMenu = (ctxEvent: Event) => {
        const s = sessionRef.current;
        if (s && (s.locked || s.pointerType === "touch")) {
          ctxEvent.preventDefault();
        }
      };

      const handleKeyDown = (keyEvent: KeyboardEvent) => {
        if (keyEvent.key === "Escape" && sessionRef.current?.locked) {
          keyEvent.preventDefault();
          finish(false);
        }
      };

      const handleWindowBlur = () => {
        if (sessionRef.current) {
          finish(false);
        }
      };

      const handleScrollRefresh = () => {
        const s = sessionRef.current;
        if (!s || !s.locked) return;
        // Kilitliyken beklenmedik bir kayma olursa koordinat haritasını tazele
        const measured = measureScopeTokenBoxes(
          optionsRef.current.scopeKey,
          optionsRef.current.tokenAttr
        );
        if (measured.boxes.length > 0) {
          s.lines = groupTokenRectsIntoLines(measured.boxes);
        }
      };

      window.addEventListener("pointermove", handlePointerMove, {
        passive: false,
      });
      window.addEventListener("pointerup", handlePointerUp);
      window.addEventListener("pointercancel", handlePointerCancel);
      window.addEventListener("contextmenu", handleContextMenu, true);
      window.addEventListener("keydown", handleKeyDown, true);
      window.addEventListener("blur", handleWindowBlur);
      window.addEventListener("scroll", handleScrollRefresh, true);
      if (isTouch) {
        if (touchTarget && touchTarget !== window) {
          touchTarget.addEventListener(
            "touchmove",
            handleTouchMove as EventListener,
            { passive: false }
          );
          touchTarget.addEventListener(
            "touchend",
            handleTouchEnd as EventListener
          );
          touchTarget.addEventListener(
            "touchcancel",
            handleTouchCancel as EventListener
          );
        }
        window.addEventListener("touchmove", handleTouchMove, {
          passive: false,
        });
        window.addEventListener("touchend", handleTouchEnd);
        window.addEventListener("touchcancel", handleTouchCancel);
      }

      cleanupListenersRef.current = () => {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("pointercancel", handlePointerCancel);
        window.removeEventListener("contextmenu", handleContextMenu, true);
        window.removeEventListener("keydown", handleKeyDown, true);
        window.removeEventListener("blur", handleWindowBlur);
        window.removeEventListener("scroll", handleScrollRefresh, true);
        if (isTouch) {
          if (touchTarget && touchTarget !== window) {
            touchTarget.removeEventListener(
              "touchmove",
              handleTouchMove as EventListener
            );
            touchTarget.removeEventListener(
              "touchend",
              handleTouchEnd as EventListener
            );
            touchTarget.removeEventListener(
              "touchcancel",
              handleTouchCancel as EventListener
            );
          }
          window.removeEventListener("touchmove", handleTouchMove);
          window.removeEventListener("touchend", handleTouchEnd);
          window.removeEventListener("touchcancel", handleTouchCancel);
        }
      };
    },
    [armClickSuppression, resetSession]
  );

  const handleTokenPointerDown = useCallback(
    (wordIndex: number, event: ReactPointerEvent<HTMLElement>) => {
      event.stopPropagation();
      if (!enabled) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      beginSessionOnWord(wordIndex, event.currentTarget, event);
    },
    [beginSessionOnWord, enabled]
  );

  /**
   * Kullanıcı kelimeler arasındaki boşluğa, tırnak işaretine veya dar bir kelimenin ("I", "a")
   * hemen kenarına basarsa en yakın kelimeye (18 px içinde) yapışarak seçimi başlatır.
   */
  const handleSurfacePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const target = event.target as Element | null;
      if (target?.closest(`[${optionsRef.current.tokenAttr}]`)) {
        return;
      }
      const { boxes, elementsByIndex } = measureScopeTokenBoxes(
        optionsRef.current.scopeKey,
        optionsRef.current.tokenAttr
      );
      const nearestIndex = findNearestWordIndexForStart(
        boxes,
        event.clientX,
        event.clientY,
        START_WORD_SNAP_PX
      );
      if (nearestIndex === null) return;
      const anchorEl = elementsByIndex.get(nearestIndex);
      if (!anchorEl) return;
      event.stopPropagation();
      beginSessionOnWord(nearestIndex, anchorEl, event);
    },
    [beginSessionOnWord, enabled]
  );

  return {
    liveRange,
    isRangeLocked,
    handleTokenPointerDown,
    handleSurfacePointerDown,
    shouldSuppressClick,
  };
}
