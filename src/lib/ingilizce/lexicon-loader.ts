import type {
  LexiconBundle,
  LexiconItem,
  LexiconTrack,
  ListFilter,
  MasteryStatus,
  ProgressRecord,
} from "./types";

export interface TrackMeta {
  id: LexiconTrack;
  label: string;
  shortLabel: string;
  group: "CEFR" | "PHRASES";
}

export const TRACK_META: Record<LexiconTrack, TrackMeta> = {
  A1: { id: "A1", label: "A1 Temel", shortLabel: "A1", group: "CEFR" },
  A2: { id: "A2", label: "A2 Başlangıç", shortLabel: "A2", group: "CEFR" },
  B1: { id: "B1", label: "B1 Orta", shortLabel: "B1", group: "CEFR" },
  B2: { id: "B2", label: "B2 Orta-İleri", shortLabel: "B2", group: "CEFR" },
  C1: { id: "C1", label: "C1 İleri", shortLabel: "C1", group: "CEFR" },
  C2: { id: "C2", label: "C2 Ustalık", shortLabel: "C2", group: "CEFR" },
  PV: { id: "PV", label: "Phrasal Verbs", shortLabel: "PV", group: "PHRASES" },
  GK: {
    id: "GK",
    label: "Gündelik Kalıplar",
    shortLabel: "GK",
    group: "PHRASES",
  },
  ED: {
    id: "ED",
    label: "Doğal Eşdizimler",
    shortLabel: "ED",
    group: "PHRASES",
  },
};

const TURKISH_FOLD_MAP: Record<string, string> = {
  İ: "i",
  I: "i",
  ı: "i",
  Ş: "s",
  ş: "s",
  Ğ: "g",
  ğ: "g",
  Ç: "c",
  ç: "c",
  Ö: "o",
  ö: "o",
  Ü: "u",
  ü: "u",
  Â: "a",
  â: "a",
  Î: "i",
  î: "i",
  Û: "u",
  û: "u",
};

/**
 * Türkçe harf ve aksan uyumlu arama normalleştiricisi.
 */
export function normalizeSearchText(input: string): string {
  if (!input) return "";
  return input
    .replace(/[İIıŞşĞğÇçÖöÜüÂâÎîÛû]/g, (ch) => TURKISH_FOLD_MAP[ch] ?? ch)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

interface SearchIndexState {
  entries: string[];
  nextIndex: number;
  done: boolean;
  scheduled: boolean;
}

const searchIndexStateCache = new WeakMap<LexiconBundle, SearchIndexState>();

function indexLexiconItem(it: LexiconItem): string {
  const extraText = it.exs
    ? it.exs
        .map(
          (e) =>
            `${e.en} ${e.tr} ${e.l ?? ""} ${e.n ?? ""} ${e.bad ?? ""} ${e.good ?? ""}`
        )
        .join(" ")
    : "";
  const combined = `${it.id} ${it.c} ${it.w} ${it.tr} ${it.p ?? ""} ${it.s} ${it.ex ?? ""} ${it.ext ?? ""} ${it.tip ?? ""} ${extraText}`;
  return normalizeSearchText(combined);
}

function getOrCreateIndexState(bundle: LexiconBundle): SearchIndexState {
  const existing = searchIndexStateCache.get(bundle);
  if (existing && existing.entries.length === bundle.items.length) {
    return existing;
  }
  const fresh: SearchIndexState = {
    entries: new Array<string>(bundle.items.length),
    nextIndex: 0,
    done: false,
    scheduled: false,
  };
  searchIndexStateCache.set(bundle, fresh);
  return fresh;
}

export function buildSearchIndex(bundle: LexiconBundle): string[] {
  const state = getOrCreateIndexState(bundle);
  if (state.done) {
    return state.entries;
  }

  const items = bundle.items;
  for (let i = state.nextIndex; i < items.length; i += 1) {
    state.entries[i] = indexLexiconItem(items[i]);
  }
  state.nextIndex = items.length;
  state.done = true;
  state.scheduled = false;
  return state.entries;
}

export const LEXICON_DATA_REV = "2026-12-08-phrases-v1";
const LEXICON_BUNDLE_URL = `/data/ingilizce-lexicon.v1.json?rev=${LEXICON_DATA_REV}`;
const LEXICON_CACHE_NAME = "ingilizce-lexicon-v1";

let bundlePromise: Promise<LexiconBundle> | null = null;

interface IdleDeadlineLike {
  timeRemaining: () => number;
}

/**
 * 9.452 kayıtlık NFD arama dizinini <=5 ms'lik zaman dilimlerine bölerek
 * yalnızca tarayıcı gerçekten boştayken hazırlar; kart/ekran animasyonlarını
 * hiçbir zaman bloklamaz.
 */
function scheduleSearchIndexWarmup(bundle: LexiconBundle): void {
  if (typeof window === "undefined") return;
  const state = getOrCreateIndexState(bundle);
  if (state.done || state.scheduled) return;
  state.scheduled = true;

  const items = bundle.items;
  const w = window as unknown as {
    requestIdleCallback?: (
      cb: (deadline: IdleDeadlineLike) => void
    ) => number;
  };

  const SLICE_BUDGET_MS = 5;
  const BATCH_SIZE = 48;

  const scheduleNext = () => {
    if (state.done) {
      state.scheduled = false;
      return;
    }
    if (typeof w.requestIdleCallback === "function") {
      w.requestIdleCallback(runSlice);
    } else {
      window.setTimeout(() => runSlice(undefined), 80);
    }
  };

  const runSlice = (deadline?: IdleDeadlineLike) => {
    if (state.done) {
      state.scheduled = false;
      return;
    }
    const start =
      typeof performance !== "undefined" ? performance.now() : Date.now();

    while (state.nextIndex < items.length) {
      const end = Math.min(items.length, state.nextIndex + BATCH_SIZE);
      for (let i = state.nextIndex; i < end; i += 1) {
        state.entries[i] = indexLexiconItem(items[i]);
      }
      state.nextIndex = end;

      const elapsed =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        start;
      const remaining = deadline
        ? deadline.timeRemaining()
        : SLICE_BUDGET_MS - elapsed;
      if (elapsed >= SLICE_BUDGET_MS || remaining <= 2) {
        break;
      }
    }

    if (state.nextIndex >= items.length) {
      state.done = true;
      state.scheduled = false;
    } else {
      scheduleNext();
    }
  };

  // İlk açılış geçişinin tamamen bitmesini bekle, ardından sessizce dilimlere başla.
  window.setTimeout(scheduleNext, 1200);
}

function validateLexiconBundle(data: unknown): LexiconBundle {
  if (
    !data ||
    typeof data !== "object" ||
    (data as LexiconBundle).v !== 1 ||
    !Array.isArray((data as LexiconBundle).items)
  ) {
    throw new Error("Sözlük verisi beklenen v1 biçiminde değil.");
  }
  const bundle = data as LexiconBundle;
  // Açılış animasyonunu ve aktif etkileşimleri bloklamadan 9.452 kayıtlık NFD arama
  // dizinini küçük boşta (idle) dilimlerle hazırla; erken aramada filterLexicon kalanı anında tamamlar.
  scheduleSearchIndexWarmup(bundle);
  return bundle;
}

async function readLexiconFromCache(): Promise<LexiconBundle | null> {
  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(LEXICON_CACHE_NAME);
    const exact = await cache.match(LEXICON_BUNDLE_URL);
    if (exact && exact.ok) {
      return validateLexiconBundle(await exact.json());
    }
    // Çevrimdışıysa daha önceki revizyon önbelleği varsa onu kurtar.
    const fallback = await cache.match("/data/ingilizce-lexicon.v1.json", {
      ignoreSearch: true,
    });
    if (fallback && fallback.ok) {
      return validateLexiconBundle(await fallback.json());
    }
    return null;
  } catch {
    return null;
  }
}

async function writeLexiconToCache(response: Response): Promise<void> {
  if (typeof caches === "undefined") return;
  try {
    const cache = await caches.open(LEXICON_CACHE_NAME);
    await cache.put(LEXICON_BUNDLE_URL, response.clone());
  } catch {
    // Depolama kısıtında bellek içi sürümle devam edilir.
  }
}

export async function isLexiconCachedOffline(): Promise<boolean> {
  if (typeof caches === "undefined") return false;
  try {
    const cache = await caches.open(LEXICON_CACHE_NAME);
    const match = await cache.match("/data/ingilizce-lexicon.v1.json", {
      ignoreSearch: true,
    });
    return Boolean(match && match.ok);
  } catch {
    return false;
  }
}

/**
 * /data/ingilizce-lexicon.v1.json sözlüğünü çevrimdışı uyumlu önbellekle yükler
 * ve normalleştirilmiş arama dizinini hazırlar.
 */
export function loadLexiconBundle(): Promise<LexiconBundle> {
  if (bundlePromise) {
    return bundlePromise;
  }

  bundlePromise = (async () => {
    // Önce yerel Cache Storage'da güncel revizyon varsa anında aç (0 ms & çevrimdışı).
    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(LEXICON_CACHE_NAME);
        const exact = await cache.match(LEXICON_BUNDLE_URL);
        if (exact && exact.ok) {
          return validateLexiconBundle(await exact.json());
        }
      } catch {
        // Ağdan yüklemeye devam et.
      }
    }

    try {
      const res = await fetch(LEXICON_BUNDLE_URL);
      if (!res.ok) {
        throw new Error(
          `Sözlük verisi yüklenemedi (HTTP ${res.status}). Lütfen sayfayı yenileyin.`
        );
      }
      await writeLexiconToCache(res);
      return validateLexiconBundle(await res.json());
    } catch (networkErr: unknown) {
      const cached = await readLexiconFromCache();
      if (cached) {
        return cached;
      }
      throw networkErr;
    }
  })().catch((err: unknown) => {
    bundlePromise = null;
    throw err;
  });

  return bundlePromise;
}

export function resetLexiconBundleCache(): void {
  bundlePromise = null;
}

/**
 * 9.452 kaydı tek geçişte deste, durum ve arama sorgusuna göre süzer.
 */
export function filterLexicon(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  filter: ListFilter
): LexiconItem[] {
  const items = bundle.items;
  const normalizedQuery = normalizeSearchText(filter.query);
  const queryTokens = normalizedQuery ? normalizedQuery.split(" ") : [];
  const searchIndex =
    queryTokens.length > 0 ? buildSearchIndex(bundle) : undefined;

  const out: LexiconItem[] = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];

    if (filter.deck !== "ALL" && item.t !== filter.deck) continue;

    if (filter.status !== "ALL") {
      const itemStatus: MasteryStatus = progress[item.id]?.status ?? "none";
      if (itemStatus !== filter.status) continue;
    }

    if (searchIndex) {
      const haystack = searchIndex[i];
      let matched = true;
      for (let t = 0; t < queryTokens.length; t += 1) {
        if (!haystack.includes(queryTokens[t])) {
          matched = false;
          break;
        }
      }
      if (!matched) continue;
    }

    out.push(item);
  }

  return out;
}
