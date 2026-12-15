/**
 * 5 İnteraktif Gramer Laboratuvarı için yerel ilerleme kalıcılığı (localStorage).
 * Sesli Gramer Refleksi, Cümle Röntgeni (Çekirdek Avı) ve Turklish Avcısı
 * tamamlanan görevlerini oturumlar arasında korur ve Ayarlar sıfırlamasıyla senkronize olur.
 */

export type InteractiveLabProgressBucket =
  | "voiceReflex"
  | "xray"
  | "turklish";

export interface InteractiveLabsProgressSnapshot {
  version: 1;
  voiceReflex: Record<string, true>;
  xray: Record<string, true>;
  turklish: Record<string, true>;
}

const STORAGE_KEY = "ingilizce:interactive-labs:v1";

type Listener = () => void;
const listeners = new Set<Listener>();

export function createEmptyInteractiveLabsProgress(): InteractiveLabsProgressSnapshot {
  return {
    version: 1,
    voiceReflex: {},
    xray: {},
    turklish: {},
  };
}

function sanitizeIdMap(raw: unknown): Record<string, true> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, true> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === "string" && k.trim().length > 0 && v === true) {
      out[k] = true;
    }
  }
  return out;
}

export function parseInteractiveLabsProgress(
  raw: string | null
): InteractiveLabsProgressSnapshot {
  if (!raw) return createEmptyInteractiveLabsProgress();
  try {
    const parsed = JSON.parse(raw) as Partial<InteractiveLabsProgressSnapshot>;
    return {
      version: 1,
      voiceReflex: sanitizeIdMap(parsed.voiceReflex),
      xray: sanitizeIdMap(parsed.xray),
      turklish: sanitizeIdMap(parsed.turklish),
    };
  } catch {
    return createEmptyInteractiveLabsProgress();
  }
}

export function loadInteractiveLabsProgress(): InteractiveLabsProgressSnapshot {
  if (typeof window === "undefined") {
    return createEmptyInteractiveLabsProgress();
  }
  try {
    return parseInteractiveLabsProgress(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return createEmptyInteractiveLabsProgress();
  }
}

function notifyListeners(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Dinleyici hatası diğer abonelikleri engellemesin
    }
  });
}

export function saveInteractiveLabsProgress(
  snapshot: InteractiveLabsProgressSnapshot
): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Depolama kotası veya gizli mod hatasını sessizce geç
    }
  }
  notifyListeners();
}

export function markInteractiveLabItemSolved(
  bucket: InteractiveLabProgressBucket,
  itemId: string
): InteractiveLabsProgressSnapshot {
  const current = loadInteractiveLabsProgress();
  if (current[bucket][itemId]) return current;
  const next: InteractiveLabsProgressSnapshot = {
    ...current,
    [bucket]: {
      ...current[bucket],
      [itemId]: true,
    },
  };
  saveInteractiveLabsProgress(next);
  return next;
}

export function resetInteractiveLabsProgress(): InteractiveLabsProgressSnapshot {
  const empty = createEmptyInteractiveLabsProgress();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  notifyListeners();
  return empty;
}

export function subscribeInteractiveLabsProgress(listener: Listener): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function countInteractiveLabsProgress(
  snapshot: InteractiveLabsProgressSnapshot
): {
  voiceReflex: number;
  xray: number;
  turklish: number;
  total: number;
} {
  const voiceReflex = Object.keys(snapshot.voiceReflex).length;
  const xray = Object.keys(snapshot.xray).length;
  const turklish = Object.keys(snapshot.turklish).length;
  return {
    voiceReflex,
    xray,
    turklish,
    total: voiceReflex + xray + turklish,
  };
}
