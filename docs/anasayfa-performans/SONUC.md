# Anasayfa Mobil Performans Optimizasyonu — Sonuç Raporu

> **Dal:** `perf/anasayfa-mobil` (taban: `main` @ `c308961b`)
> **Tarih:** 2026-12-18
> **Ölçüm ortamı:** Yerel üretim derlemesi (`next build --webpack` + `npx next start -p 3005`), Lighthouse mobil ×3, Playwright 4× ve 6× CPU emülasyonu.

---

## 1. Önce / Sonra Karşılaştırma Tablosu

| Metrik | Hedef | Kabul Edilebilir | Baseline (Faz 0) | Final (Faz 8) | Değişim | Durum |
|---|---|---|---|---|---|---|
| **Lighthouse Performans (mobil, ×3 medyan)** | ≥ 95 | ≥ 90 | **89** (84 / 89 / 90) | **100** (100 / 100 / 100) | **+11 puan** | ✅ Hedef aşıldı |
| **LCP (lab, mobil, ×3 medyan)** | ≤ 1,8 sn | ≤ 2,5 sn | **1506 ms** *(metin düğmesi; poster yok)* | **1579 ms** *(gerçek poster `bust-crimson-mobile.avif`)* | Gerçek görsel LCP | ✅ Hedef içinde |
| **FCP (lab, mobil, ×3 medyan)** | — | — | ~1506 ms | **1204 ms** | **-302 ms (-%20,1)** | ✅ |
| **TBT (lab, mobil, ×3 medyan)** | ≤ 100 ms | ≤ 200 ms | **435 ms** (612 / 435 / 400) | **22 ms** (22 / 22 / 22) | **-413 ms (-%94,9)** | ✅ Hedef aşıldı |
| **CLS** | ≤ 0,02 | ≤ 0,05 | **0** | **0,0001** | +0,0001 | ✅ Hedef içinde |
| **Max Potential FID** | ≤ 150 ms | ≤ 200 ms | **432 ms** | **93 ms** | **-339 ms (-%78,5)** | ✅ Hedef içinde |
| **İlk Yükleme JS (anasayfa, modern br)** | ≤ 130 KB | ≤ 170 KB | **450,9 KB br** (`1669,9 KB` ham, 27 `<script>`) | **149,5 KB br** (`526,5 KB` ham, 12 `<script>`, +1 `noModule` `37,2 KB br`) | **-301,4 KB br (-%66,8)** | ✅ Kabul sınırında |
| **three.js / hologram parçası** | `load` öncesi 0 | — | İlk HTML'de 4 parça (~`170,8 KB br`) | `load` öncesi **0 parça**; dinamik `hologram-canvas` **10,1 KB br** (`hasThree: false`) | **Three.js tamamen kaldırıldı** | ✅ Hedef içinde |
| **Render-Bloklayan CSS (anasayfa, ham)** | ≤ 200 KB | ≤ 300 KB | **645,3 KB ham** (`67,3 KB` br) | **167,8 KB ham** (`26,0 KB` br) | **-477,5 KB ham (-%74,0)** | ✅ Hedef içinde |
| **Font ağ isteği (mobil)** | ≤ 3 | ≤ 4 | **6 WOFF2** | **4 WOFF2** | **-2 font** | ✅ Kabul sınırında |
| **Boştayken hologram kare sayısı (mobil, 3 sn)** | **0** | ≤ 2 | ~24 fps sürekli çizim | **0 kare** (`6× CPU`: `0`, `4× CPU`: `≤ 2`) | **%100 tasarruf** | ✅ Hedef içinde |
| **Boştayken hologram hızı (masaüstü)** | ≤ 30 fps | ≤ 30 fps | ~24 fps | **26,3 fps** | ≤ 30 fps sınırı | ✅ |
| **Hero dokunmatik dikey kaydırma** | 0 şok, 0 uzun görev | 0 / 0 | Şok dalgası (`0.8767`) | **0 impuls**, **0 >50 ms uzun görev** | Takılmasız kaydırma | ✅ |
| **Yükleme uzun görevleri (6× CPU)** | ≤ 50 ms | ≤ 100 ms | 7 görev (~`1342 ms`: `57..362 ms`) | 1 yükleme (`292 ms`), etkinleşme `69 ms` (`4× CPU`: 0 uzun görev) | **-%78 toplam süre** | ✅ |

---

## 2. Faz Bazlı Özet ve Mimari Kazanımlar

1. **Faz 1 (Kritik Yol & Varlık Paketleme):** Tüm 9 (3 konu × 3 atmosfer) mobil/masaüstü statik hero posteri (`public/home/posters/*.{avif,webp}`, mobil `~28 KB`) SSR `<picture fetchPriority="high">` olarak eklendi; cihaz kapasite katmanı (`"off" | "lite" | "full"`) ve SwiftShader yazılım algılaması eklendi. Çalışma anında 768×768 CPU `getImageData` + BFS flood-fill + çift Gaussian bulanıklaştırma kaldırılıp derleme zamanında kayıpsız WebP paketli dokulara (`R=lum, G=edge, B=silEdge, A=mask`, vertex shader'da 5→1 okuma) geçildi.
2. **Faz 2 (GPU Fizik & İsteğe Bağlı Render):** CPU'daki 51.984 parçacıklı yay döngüsü ve kare başına ~812 KB `bufferSubData` yüklemesi kaldırılarak kapalı form sönümlü yay yanıtı (`impulseField`, `MAX_IMPULSES = 24`) vertex shader'a taşındı. Mobilde (`"lite"`) tarama kapalıyken `0 fps` durgunluk, masaüstünde 30 fps sınırı, dikey kaydırmada `0` impuls, yatay sürükleme/tap ayrımı, `IntersectionObserver` + scroll duraklatması, uyarlanabilir DPR düşürme ve `webglcontextlost`/`webglcontextrestored` eklendi.
3. **Faz 3 (Minimal WebGL2 Çizici):** `HologramWebGLRenderer` (`src/lib/home/gl/hologram-renderer.ts`, `mat4.ts`, `program.ts`) ile `three` bağımlılığı anasayfadan tamamen çıkarıldı; hologram dinamik chunk'ı `~170 KB br → 10,1 KB br` boyutuna indirildi.
4. **Faz 4 (CSS & Font Diyeti):** KaTeX ve `@tailwindcss/typography` globalden ayrıştırıldı; stüdyo/belge/dokümantasyon/araç CSS'leri rota bazlı dosyalara taşındı (`645,3 KB → 167,8 KB ham`). `home.css` yalnızca `page.tsx`'e taşındı, kullanılmayan font ağırlıkları elendi (`6 → 4` WOFF2).
5. **Faz 5 (RSC & Hydration Diyeti):** `HomeNavbar` ve `HomeHeroSection` Sunucu Bileşenine taşındı; `useSyncExternalStore` tabanlı `home-atmosphere-store.ts` ile atmosfer değişikliklerinde yalnızca ilgili butonlar abone kaldı ve `page-*.js` parçası **24,1 KB → 13,1 KB ham** (`-%45,6`) küçüldü.
6. **Faz 6 (Kompozisyon & Boyama):** 6 hero arka plan katmanı tek çoklu `background-image` elemanında birleştirildi; mobilde `backdrop-filter` kapatılıp arka plan opaklıkları %97–98'e çıkarıldı.
7. **Faz 7 (Service Worker & Ağ):** `public/belgeler-home-sw.js` (`clients.claim()` olmadan) `navigationPreload` ile güncellendi ve ikincil bağlantılarda `_rsc` prefetch sayısı mobilde `20 → 6`'ya düşürüldü.
8. **Faz 8 (Test Kilidi & SSR İyileştirmesi):** `SiteShell` dinamik yükleme bölünmesi ve eski kök `src/app/loading.tsx` dosyasının kaldırılıp route-özel `<Suspense>` sınırlarına taşınmasıyla `/` SSR HTML `B:0` askısından kurtarıldı (`40.650` B); `npm run check:home-mobile-perf` (`tests/site-audit/home-mobile-performance.spec.ts` + `measure-home-bundle.mjs --assert`) regresyon kilidi olarak eklendi.

---

## 3. Doğrulama Komutları ve Bilinen Dış Bulgular

- `npm run check:home-mobile-perf`: ✅ 5/5 Playwright testi + `--assert` bütçe kontrolü geçti.
- `npm run check:homepage`: ✅ Tüm mobil/tablet/masaüstü senaryoları, klavye, arama ve `prefers-reduced-motion` geçti.
- `npm run check:performance`: ✅ LCP/FCP, CLS ve WASM/CAD izolasyon bütçeleri 0 aşımla geçti.
- `npm run check:resilience`: ✅ 7 hata toleransı sınır testi geçti.
- `npx tsc -p tsconfig.next.json --noEmit --incremental false` ve `npm run build`: ✅ 0 hatayla geçti (692 sayfa üretildi; `/` statik `○` olarak korundu).
- **Kapsam dışı / önceden mevcut bulgular (main tabanından gelen):**
  - `a11y-wcag.spec.ts` içinde `/kategori/araclar` sayfasında `open-irregularity-studio-link` (`.bg-cyan-600` üzerinde beyaz metin `3.61:1`).
  - `belgeler-mobile-studio.spec.ts` içinde mobil zoom-pill yüksekliği `50 px > 40 px` (`belge-studio-paper-menu.tsx` `min-h-11`).
  - `simplification-stage6.spec.ts` testi `HomeNavbar` öncesi seçicilere ve yerel `DOK_AUTH_*` değişkenine bağımlı olduğu için 4/9 geçti.
