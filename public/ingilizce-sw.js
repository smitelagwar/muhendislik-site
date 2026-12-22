/* İngilizce PWA Service Worker — scoped strictly to /ingilizce, never touching other portal routes. */
"use strict";

const PAGE_CACHE = "ingilizce-pages-v2";
const ASSET_CACHE = "ingilizce-app-assets-v2";
/**
 * Sözlük önbelleği ADI uygulamayla aynı olmalıdır: uygulama
 * (`src/lib/ingilizce/lexicon-loader.ts`) sözlüğü "ingilizce-lexicon-v1"
 * kovasına, `?rev=<LEXICON_DATA_REV>` sorgusuyla yazar. SW ayrı bir kova
 * kullanırsa 8,5 MB'lık sözlük iki kez saklanır ve her SW activate'inde
 * uygulamanın kopyası silinir. Bu yüzden aynı kova kullanılır; eski 9.452
 * kelimelik sözlük ise kova silinerek değil, aşağıdaki `pruneStaleLexicon`
 * ile ESKİ `rev` etiketli kayıtlar temizlenerek atılır.
 */
const LEXICON_CACHE = "ingilizce-lexicon-v1";
/** Uygulamanın kullandığı sözlük rev etiketi (src/lib/ingilizce/lexicon-loader.ts ile aynı). */
const LEXICON_DATA_REV = "2026-12-20-us-english-v6";
const VOICE_SAMPLES_CACHE = "ingilizce-voice-samples-v1";
const PIPER_WASM_CACHE = "piper-wasm-runtime-v2";
const LEGACY_PIPER_WASM_CACHES = ["piper-wasm-runtime-v1"];
// v1 -> v2 gecisinde eski uygulama varliklari temizlenir. Sözlük kovasi
// LEGACY_CACHES'e girmez: uygulama ile SW ayni kovayi paylasir (yukarida).
const LEGACY_CACHES = [
  "ingilizce-app-assets-v1",
  "ingilizce-pages-v1",
];

const KNOWN_CACHES = new Set([
  PAGE_CACHE,
  ASSET_CACHE,
  LEXICON_CACHE,
  VOICE_SAMPLES_CACHE,
  PIPER_WASM_CACHE,
]);

function isCacheable(response) {
  if (!response || !response.ok || response.status !== 200) return false;
  if (response.type === "opaque" || response.redirected) return false;
  if (response.headers.has("set-cookie")) return false;
  const cc = response.headers.get("cache-control") || "";
  if (/\b(?:private|no-store)\b/i.test(cc)) return false;
  return true;
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

/**
 * Sözlük kovasındaki bayat kayıtları (eski `rev` etiketli 9.452 kelimelik
 * sözlük) siler; güncel `?rev=` kaydına dokunmaz. Böylece kullanıcı eski
 * sözlükte takılı kalmaz ve uygulamanın çevrimdışı kopyası her activate'de
 * silinmez.
 */
async function pruneStaleLexiconEntries() {
  if (typeof caches === "undefined") return;
  const cache = await caches.open(LEXICON_CACHE);
  const requests = await cache.keys();
  await Promise.all(
    requests
      .filter((request) => !String(request.url).includes(LEXICON_DATA_REV))
      .map((request) => cache.delete(request))
  );
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("ingilizce-pages-") && !KNOWN_CACHES.has(key)
          )
          .map((key) => caches.delete(key))
      );
      // Eski Piper runtime onbellegi temizlenir (v1 -> v2 gecisi).
      await Promise.all(
        LEGACY_PIPER_WASM_CACHES.map((key) => caches.delete(key))
      );
      // Eski uygulama varligi onbellekleri temizlenir (v1 -> v2 gecisi).
      await Promise.all(
        LEGACY_CACHES.map((key) => caches.delete(key))
      );
      // Eski sozluk rev'i temizlenir; gecerli sozluk kopyasi korunur.
      await pruneStaleLexiconEntries();
      await self.clients.claim();
    })()
  );
});

async function cacheFirst(cacheName, request, options) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, options);
  if (cached) return cached;
  const response = await fetch(request);
  if (isCacheable(response)) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstPage(request) {
  const cache = await caches.open(PAGE_CACHE);
  const canonicalKey = new Request(self.location.origin + "/ingilizce");
  try {
    const response = await fetch(request);
    const ct = (response.headers.get("content-type") || "").toLowerCase();
    if (isCacheable(response) && ct.includes("text/html")) {
      await cache.put(canonicalKey, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(canonicalKey);
    if (cached) return cached;
    return new Response("Çevrimdışı. Lütfen bağlantıyı kontrol edip yeniden deneyin.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || req.headers.has("range")) return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/data/")) return;
  if (
    req.headers.has("rsc") ||
    req.headers.has("next-router-prefetch") ||
    req.headers.has("next-router-state-tree") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  // 1. /ingilizce navigations (NetworkFirst -> cached offline shell)
  if (
    req.mode === "navigate" &&
    (url.pathname === "/ingilizce" || url.pathname === "/ingilizce/")
  ) {
    event.respondWith(networkFirstPage(req));
    return;
  }

  // 2. Lexicon JSON (CacheFirst)
  if (url.pathname === "/data/ingilizce-lexicon.v1.json") {
    event.respondWith(cacheFirst(LEXICON_CACHE, req));
    return;
  }

  // 3. Piper voice sample MP3s (CacheFirst)
  if (url.pathname.startsWith("/voice-samples/") && url.pathname.endsWith(".mp3")) {
    event.respondWith(cacheFirst(VOICE_SAMPLES_CACHE, req));
    return;
  }

  // 4. Piper WASM runtime files (CacheFirst, ignore query)
  if (url.pathname.startsWith("/piper-wasm/")) {
    event.respondWith(cacheFirst(PIPER_WASM_CACHE, req, { ignoreSearch: true }));
    return;
  }

  // 5. Next.js static chunks, /ingilizce PWA icons/manifest ve stüdyo metalik kart
  //    dokuları (CacheFirst)
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/ingilizce-pwa.webmanifest" ||
    url.pathname.startsWith("/ingilizce-pwa-icon/") ||
    url.pathname.startsWith("/ingilizce/assets/")
  ) {
    event.respondWith(cacheFirst(ASSET_CACHE, req));
  }
});
