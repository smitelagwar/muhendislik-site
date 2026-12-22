/**
 * Cümle içi kelime/öbek sürükleme seçimi ile yatay slayt kaydırma hareketi
 * arasındaki jest hakemliği (gesture arbitration).
 *
 * Kök neden:
 * Framer Motion'ın `drag="x"` özelliği doğrudan `<m.div>` üzerine yerel DOM
 * `pointerdown` dinleyicisi bağlar. React'in sentetik `onPointerDown` olayları
 * kök düğümde delegasyonla çalıştığından, çocuk kelime düğmelerindeki
 * `event.stopPropagation()` Motion'ın yerel dinleyicisini durduramaz ve kelime
 * sürüklerken slayt da yatay kaymaya başlar.
 *
 * Çözüm:
 * `SentenceCarousel` üzerinde `dragListener={false}` + `useDragControls()`
 * kullanılır ve sürükleme yalnızca hedef düğüm cümle metni / kelime tokenı
 * dışındaki boş slayt alanındaysa başlatılır.
 */

export const SLIDE_DRAG_BLOCKED_SELECTOR = [
  '[data-range-surface="true"]',
  '[data-sentence-text="true"]',
  '[data-word-token="true"]',
  '[data-tr-word-token="true"]',
  '[data-no-slide-drag="true"]',
  "button",
  "a",
  "input",
  "textarea",
].join(", ");

export interface SlideDragTargetLike {
  closest?: (selector: string) => unknown;
}

export function shouldStartSlideDragFromTarget(
  target: EventTarget | SlideDragTargetLike | null,
  options: {
    totalSlides: number;
    isRangeSelecting: boolean;
  }
): boolean {
  if (options.totalSlides <= 1 || options.isRangeSelecting) {
    return false;
  }
  if (!target || typeof target !== "object") {
    return true;
  }
  const maybeEl = target as SlideDragTargetLike;
  if (typeof maybeEl.closest === "function") {
    if (maybeEl.closest(SLIDE_DRAG_BLOCKED_SELECTOR)) {
      return false;
    }
  }
  return true;
}

export type TouchDragIntent = "pending" | "horizontal-range" | "vertical-scroll";

/**
 * Dokunmatik ekranda bir kelimeye basıldıktan sonra (henüz 220 ms basılı tutma
 * kilidi dolmadan) parmağın hareket yönünü sınıflandırır:
 * - Belirgin yatay hareket (`absDx >= 14 && absDx > absDy * 1.4`): doğrudan
 *   cümle içi aralık seçimini kilitle (sağa/sola kelime seçimi).
 * - Belirgin dikey hareket (`absDy >= 14 && absDy >= absDx`): seçimi iptal et,
 *   doğal dikey kart kaydırmasına izin ver.
 * - Küçük titreşim: beklemeye devam et (basılı tutma zamanlayıcısı çalışır).
 */
export function classifyTouchDragIntent(
  dx: number,
  dy: number,
  thresholds?: {
    horizontalPx?: number;
    verticalCancelPx?: number;
    horizontalDominance?: number;
  }
): TouchDragIntent {
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  const horizontalPx = thresholds?.horizontalPx ?? 14;
  const verticalCancelPx = thresholds?.verticalCancelPx ?? 14;
  const horizontalDominance = thresholds?.horizontalDominance ?? 1.4;

  if (absDx >= horizontalPx && absDx > absDy * horizontalDominance) {
    return "horizontal-range";
  }
  if (absDy >= verticalCancelPx && absDy >= absDx) {
    return "vertical-scroll";
  }
  if (Math.hypot(absDx, absDy) > verticalCancelPx * 1.5 && absDx <= absDy * horizontalDominance) {
    return "vertical-scroll";
  }
  return "pending";
}
