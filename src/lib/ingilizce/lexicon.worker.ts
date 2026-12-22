import type { LexiconBundle, LexiconItem } from "./types";
import { serializeWordNetworkCoreIndex } from "./word-network";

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

function normalizeSearchTextWorker(input: string): string {
  if (!input) return "";
  return input
    .replace(/[İIıŞşĞğÇçÖöÜüÂâÎîÛû]/g, (ch) => TURKISH_FOLD_MAP[ch] ?? ch)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function indexLexiconItemWorker(it: LexiconItem): string {
  let extraText = "";
  if (it.exs && it.exs.length > 0) {
    const parts = new Array<string>(it.exs.length);
    for (let j = 0; j < it.exs.length; j += 1) {
      const e = it.exs[j];
      parts[j] = `${e.en} ${e.tr} ${e.l ?? ""} ${e.n ?? ""} ${e.bad ?? ""} ${e.good ?? ""}`;
    }
    extraText = parts.join(" ");
  }
  const combined = `${it.id} ${it.c} ${it.w} ${it.tr} ${it.p ?? ""} ${it.s} ${it.ex ?? ""} ${it.ext ?? ""} ${it.tip ?? ""} ${extraText}`;
  return normalizeSearchTextWorker(combined);
}

function isValidLexiconBundle(data: unknown): data is LexiconBundle {
  return Boolean(
    data &&
      typeof data === "object" &&
      (data as LexiconBundle).v === 1 &&
      Array.isArray((data as LexiconBundle).items)
  );
}

interface WorkerLoadRequest {
  type: "load";
  url: string;
  fallbackPath: string;
  cacheName: string;
  deferDelivery?: boolean;
}

async function readCachedBundle(
  cacheName: string,
  url: string,
  fallbackPath: string
): Promise<LexiconBundle | null> {
  if (typeof caches === "undefined") return null;
  try {
    const cache = await caches.open(cacheName);
    const exact = await cache.match(url);
    if (exact && exact.ok) {
      const parsed = await exact.json();
      if (isValidLexiconBundle(parsed)) return parsed;
    }
    const fallback = await cache.match(fallbackPath, { ignoreSearch: true });
    if (fallback && fallback.ok) {
      const parsed = await fallback.json();
      if (isValidLexiconBundle(parsed)) return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

async function loadBundleInWorker(req: WorkerLoadRequest): Promise<LexiconBundle> {
  // 1. Try exact version in Cache Storage off the main thread
  if (typeof caches !== "undefined") {
    try {
      const cache = await caches.open(req.cacheName);
      const exact = await cache.match(req.url);
      if (exact && exact.ok) {
        const parsed = await exact.json();
        if (isValidLexiconBundle(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Fall through to network fetch
    }
  }

  // 2. Fetch and parse 7.9MB JSON completely off the main thread
  try {
    const res = await fetch(req.url);
    if (!res.ok) {
      throw new Error(
        `Sözlük verisi yüklenemedi (HTTP ${res.status}). Lütfen sayfayı yenileyin.`
      );
    }
    if (typeof caches !== "undefined") {
      try {
        const cache = await caches.open(req.cacheName);
        await cache.put(req.url, res.clone());
      } catch {
        // Ignore quota errors
      }
    }
    const parsed = await res.json();
    if (!isValidLexiconBundle(parsed)) {
      throw new Error("Sözlük verisi beklenen v1 biçiminde değil.");
    }
    return parsed;
  } catch (networkErr: unknown) {
    const cached = await readCachedBundle(
      req.cacheName,
      req.url,
      req.fallbackPath
    );
    if (cached) return cached;
    throw networkErr;
  }
}

type WorkerMessage =
  | WorkerLoadRequest
  | { type: "deliverBundle" }
  | { type: "warmIndices" };

let loadedBundle: LexiconBundle | null = null;
let bundleDelivered = false;
let deliveryRequested = false;
let warmIndicesStarted = false;
let fallbackWarmTimer: ReturnType<typeof setTimeout> | null = null;

function deliverLoadedBundleIfReady(): void {
  if (bundleDelivered || !loadedBundle) return;
  bundleDelivered = true;
  self.postMessage({ type: "bundle", bundle: loadedBundle });
}

function runDerivedIndicesBuild(): void {
  if (warmIndicesStarted || !loadedBundle) return;
  warmIndicesStarted = true;
  if (fallbackWarmTimer !== null) {
    clearTimeout(fallbackWarmTimer);
    fallbackWarmTimer = null;
  }
  const bundle = loadedBundle;

  // Stagger derived index builds in gentle slices after app entry
  setTimeout(() => {
    try {
      const core = serializeWordNetworkCoreIndex(bundle);
      self.postMessage({ type: "wordNetworkCore", core });
    } catch {
      // Main thread can fall back lazily on demand
    }

    setTimeout(() => {
      try {
        const items = bundle.items;
        const entries = new Array<string>(items.length);
        for (let i = 0; i < items.length; i += 1) {
          entries[i] = indexLexiconItemWorker(items[i]);
        }
        self.postMessage({ type: "searchIndex", entries });
      } catch {
        // Main thread can lazily compute on demand if worker indexing fails
      }
      self.postMessage({ type: "done" });
    }, 850);
  }, 450);
}

self.onmessage = async (event: MessageEvent<WorkerMessage>) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === "deliverBundle") {
    deliveryRequested = true;
    deliverLoadedBundleIfReady();
    if (loadedBundle) {
      runDerivedIndicesBuild();
    }
    return;
  }

  if (msg.type === "warmIndices") {
    deliveryRequested = true;
    deliverLoadedBundleIfReady();
    runDerivedIndicesBuild();
    return;
  }

  if (msg.type !== "load") return;

  if (!msg.deferDelivery) {
    deliveryRequested = true;
  }

  try {
    const bundle = await loadBundleInWorker(msg);
    loadedBundle = bundle;

    if (deliveryRequested) {
      deliverLoadedBundleIfReady();
      runDerivedIndicesBuild();
    } else {
      // Parsed & cached in Worker RAM; hold structured-clone delivery until user enters app
      // so welcome animations experience zero main-thread deserialization stalls.
      fallbackWarmTimer = setTimeout(() => {
        deliveryRequested = true;
        deliverLoadedBundleIfReady();
        runDerivedIndicesBuild();
      }, 30000);
    }
  } catch (err: unknown) {
    self.postMessage({
      type: "error",
      message:
        err instanceof Error ? err.message : "Sözlük verisi yüklenemedi.",
    });
  }
};
