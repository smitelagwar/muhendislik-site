import type {
  LexiconBundle,
  LexiconItem,
  LexiconTrack,
  ListFilter,
  MasteryStatus,
  ProgressRecord,
} from "./types";
import type { SerializedWordNetworkCoreIndex } from "./word-network";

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

export const LEXICON_DATA_REV = "2026-12-20-us-english-v6";
const LEXICON_BUNDLE_PATH = "/data/ingilizce-lexicon.v1.json";
const LEXICON_BUNDLE_URL = `${LEXICON_BUNDLE_PATH}?rev=${LEXICON_DATA_REV}`;
const LEXICON_CACHE_NAME = "ingilizce-lexicon-v1";

let bundlePromise: Promise<LexiconBundle> | null = null;
let activeLexiconWorker: Worker | null = null;
let appEnteredSignaled = false;

/**
 * Signals the background lexicon Worker that the user has exited the welcome screen,
 * immediately releasing the pre-parsed bundle from Worker RAM and warming derived indices.
 */
export function signalLexiconAppEntered(): void {
  appEnteredSignaled = true;
  if (activeLexiconWorker) {
    try {
      activeLexiconWorker.postMessage({ type: "deliverBundle" });
    } catch {
      // Ignore if worker already terminated
    }
  }
}

function hydrateSearchIndexFromWorker(
  bundle: LexiconBundle,
  entries: string[]
): void {
  if (!Array.isArray(entries) || entries.length !== bundle.items.length) {
    return;
  }
  searchIndexStateCache.set(bundle, {
    entries,
    nextIndex: entries.length,
    done: true,
    scheduled: false,
  });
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
  return data as LexiconBundle;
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
    const fallback = await cache.match(LEXICON_BUNDLE_PATH, {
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
    const match = await cache.match(LEXICON_BUNDLE_PATH, {
      ignoreSearch: true,
    });
    return Boolean(match && match.ok);
  } catch {
    return false;
  }
}

function loadLexiconViaWorker(
  deferDeliveryUntilEnter = false
): Promise<LexiconBundle> | null {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return null;
  }
  try {
    const worker = new Worker(
      new URL("./lexicon.worker.ts", import.meta.url),
      { type: "module" }
    );
    activeLexiconWorker = worker;
    const absoluteUrl = new URL(
      LEXICON_BUNDLE_URL,
      window.location.href
    ).toString();
    const absoluteFallbackPath = new URL(
      LEXICON_BUNDLE_PATH,
      window.location.href
    ).toString();

    return new Promise<LexiconBundle>((resolve, reject) => {
      let resolvedBundle: LexiconBundle | null = null;

      worker.onmessage = (event: MessageEvent) => {
        const payload = event.data as
          | { type: "bundle"; bundle: LexiconBundle }
          | { type: "wordNetworkCore"; core: SerializedWordNetworkCoreIndex }
          | { type: "searchIndex"; entries: string[] }
          | { type: "done" }
          | { type: "error"; message: string }
          | undefined;

        if (!payload) return;

        if (payload.type === "bundle") {
          try {
            resolvedBundle = validateLexiconBundle(payload.bundle);
            resolve(resolvedBundle);
            if (appEnteredSignaled) {
              worker.postMessage({ type: "warmIndices" });
            }
          } catch (err) {
            activeLexiconWorker = null;
            worker.terminate();
            reject(err);
          }
          return;
        }

        if (payload.type === "wordNetworkCore") {
          const targetBundle = resolvedBundle;
          if (targetBundle) {
            const corePayload = payload.core;
            void import("./word-network")
              .then((mod) => {
                mod.hydrateWordNetworkCoreIndex(targetBundle, corePayload);
              })
              .catch(() => {
                // Lazy fallback on demand
              });
          }
          return;
        }

        if (payload.type === "searchIndex") {
          if (resolvedBundle) {
            hydrateSearchIndexFromWorker(resolvedBundle, payload.entries);
          }
          return;
        }

        if (payload.type === "done") {
          activeLexiconWorker = null;
          worker.terminate();
          return;
        }

        if (payload.type === "error") {
          activeLexiconWorker = null;
          worker.terminate();
          if (!resolvedBundle) {
            reject(new Error(payload.message || "Sözlük verisi yüklenemedi."));
          }
        }
      };

      worker.onerror = () => {
        activeLexiconWorker = null;
        worker.terminate();
        if (!resolvedBundle) {
          reject(new Error("WORKER_FAILED"));
        }
      };

      worker.postMessage({
        type: "load",
        url: absoluteUrl,
        fallbackPath: absoluteFallbackPath,
        cacheName: LEXICON_CACHE_NAME,
        deferDelivery: deferDeliveryUntilEnter && !appEnteredSignaled,
      });
    });
  } catch {
    return null;
  }
}

async function loadLexiconOnMainThread(): Promise<LexiconBundle> {
  // Önce yerel Cache Storage'da güncel revizyon varsa anında aç.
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
}

export interface LoadLexiconOptions {
  /**
   * When true, the Web Worker fetches, caches, and JSON.parses the 7.9 MB lexicon
   * off-thread immediately, but holds main-thread structured-clone delivery until
   * `signalLexiconAppEntered()` is called so welcome animations face zero main-thread stalls.
   */
  deferDeliveryUntilEnter?: boolean;
}

/**
 * /data/ingilizce-lexicon.v1.json sözlüğünü Web Worker üzerinde ana iş parçacığını
 * hiç kilitlemeden yükler, ayrıştırır ve 9.528 kayıtlık arama dizinini arka planda hazırlar.
 */
export function loadLexiconBundle(
  options?: LoadLexiconOptions
): Promise<LexiconBundle> {
  if (bundlePromise) {
    return bundlePromise;
  }

  const deferDelivery = Boolean(options?.deferDeliveryUntilEnter);

  bundlePromise = (async () => {
    const workerAttempt = loadLexiconViaWorker(deferDelivery);
    if (workerAttempt) {
      try {
        return await workerAttempt;
      } catch (err: unknown) {
        if (!(err instanceof Error) || err.message !== "WORKER_FAILED") {
          // Worker ağ/doğrulama hatası döndürdüyse yine de ana iş parçacığı yedeğini dene
          try {
            return await loadLexiconOnMainThread();
          } catch {
            throw err;
          }
        }
      }
    }
    return await loadLexiconOnMainThread();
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
 * 9.528 kaydı tek geçişte deste, durum ve arama sorgusuna göre süzer.
 */
export function filterLexicon(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  filter: ListFilter
): LexiconItem[] {
  const items = bundle.items;
  const normalizedQuery = normalizeSearchText(filter.query);
  if (filter.deck === "ALL" && filter.status === "ALL" && !normalizedQuery) {
    return items;
  }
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
