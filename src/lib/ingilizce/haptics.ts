export type HapticKind =
  | "tap"
  | "known"
  | "unknown"
  | "undo"
  | "success"
  | "error";

export type HapticPattern = number | readonly number[];

/**
 * Kısa, zarif ve pil dostu titreşim kalıpları (ms).
 * Aşırı uzun titreşim yerine native mobil dokunsal tepki (Taptic / Haptic) hissi verir.
 */
export const HAPTIC_PATTERNS: Record<HapticKind, HapticPattern> = {
  tap: 6,
  known: 10,
  unknown: [12, 28, 12],
  undo: 8,
  success: [10, 38, 16],
  error: [16, 32, 16],
};

export interface VibrateNavigatorLike {
  vibrate?: (pattern: number | number[]) => boolean;
}

export function isHapticsSupported(
  nav: VibrateNavigatorLike | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined
): boolean {
  return Boolean(nav && typeof nav.vibrate === "function");
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/**
 * Kullanıcı ayarı açıksa ve cihaz destekliyorsa güvenli biçimde dokunsal titreşim tetikler.
 * Desteklemeyen cihazlarda (masaüstü, iOS Safari vb.) sessizce `false` döner.
 */
export function triggerHaptic(
  kind: HapticKind,
  enabled: boolean,
  options?: {
    nav?: VibrateNavigatorLike;
    ignoreReducedMotion?: boolean;
  }
): boolean {
  if (!enabled) return false;
  if (!options?.ignoreReducedMotion && prefersReducedMotion()) return false;
  if (
    typeof document !== "undefined" &&
    document.visibilityState === "hidden"
  ) {
    return false;
  }

  const nav =
    options?.nav ?? (typeof navigator !== "undefined" ? navigator : undefined);
  if (!isHapticsSupported(nav)) return false;

  const rawPattern = HAPTIC_PATTERNS[kind];
  const pattern: number | number[] =
    typeof rawPattern === "number" ? rawPattern : [...rawPattern];
  try {
    return Boolean(nav!.vibrate!(pattern));
  } catch {
    return false;
  }
}
