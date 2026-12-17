# Anasayfa Mobil Performans — Kök Neden Analizi ve Uygulama Planı

> **Hedef okuyucu:** Bu planı uygulayacak yapay zekâ ajanı (Gemini 4 Hydrogen High).
> **Kapsam:** Yalnızca `/` (anasayfa) ve onu etkileyen global katmanlar (root layout, global CSS, fontlar, root service worker).
> **Hazırlanma tarihi:** 2026-12-18 · **Depo:** `C:\Users\hsyn\Desktop\muhendis-mimar-portali` · **Canlı:** https://muhendislik-site.vercel.app

---

## 0. Ajan için çalışma protokolü (önce bunu oku)

1. **Önce depo kurallarını oku:** `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `PROJECT.md`. Bu plan ile çelişen bir depo kuralı görürsen depo kuralı geçerlidir; çelişkiyi `docs/anasayfa-performans/ILERLEME.md` içine yaz.
2. **Dal:** Canlıya giden dalın (`main` olması beklenir) güncel halinden `perf/anasayfa-mobil` dalı aç. Hangi dalın canlıya gittiğinden emin değilsen kullanıcıya sor. `push`/deploy **yapma**; kullanıcı onaylar.
3. **Faz faz ilerle.** Her faz = ayrı commit(ler). Bir fazın doğrulama adımları geçmeden sonraki faza geçme.
4. **Her faz sonunda** `docs/anasayfa-performans/ILERLEME.md` dosyasına şunları yaz: yapılanlar, ölçüm (önce/sonra), açık riskler.
5. **Kodlama:** Dosyalar UTF-8 Türkçe içeriyor. PowerShell konsolunda `Ã¼` gibi bozuk görünmesi yalnızca konsol kodlamasıdır; **dosyaları asla yeniden kodlama**, BOM ekleme, satır sonlarını topluca değiştirme.
6. **Tasarım niyetini koru.** Hologram (filozof büstü, yapı, Sultanahmet; Obsidyen/Kızıl Kil/Beyaz atmosferleri) bilinçli bir marka öğesidir. Amaç onu kaldırmak değil, **kritik yoldan çıkarıp verimli hale getirmektir.** Masaüstü görsel kalitesi düşmemeli; mobilde görsel olarak ayırt edilemeyecek kadar küçük kalite ödünleri kabul edilir.
7. **Varsayım yapma, ölç.** Aşağıdaki sayılar kod okumasından ve canlı sitenin ölçümünden gelir; her fazda kendi ölçümünü al.

### Doğrulama komutları (her fazda en az bunlar)

```powershell
npm run lint
npx tsc -p tsconfig.next.json --noEmit
npm run build
# ayrı terminalde: npx next start -p 3005
npm run check:homepage
$env:SITE_PERF_URL="http://127.0.0.1:3005"; npm run check:performance
```

Faz 8'de eklenecek yeni test (`check:home-mobile-perf`) mevcut olduktan sonra her fazda o da çalıştırılır.

---

## 1. Yönetici özeti

Anasayfa mobilde yavaş ve hantal çünkü **ilk ekranın tamamı, sürekli çalışan ağır bir WebGL + CPU fizik motoruna bağlı** ve bu motor **sayfanın kritik yükleme yolunda** duruyor. Bunun üstüne her sayfada render'ı bloklayan devasa bir global CSS ve gereksiz font önyüklemeleri var.

| # | Kök neden | Mobil etkisi | Önem |
|---|---|---|---|
| K1 | Hologram boşta bile ~24 fps sürekli çiziliyor (51.984 nokta, nokta başına 5 doku okuması) | Pil/ısı, GPU meşgul, kaydırma takılması, `backdrop-filter` her karede yeniden hesaplanıyor | Kritik |
| K2 | Dokunmatikte **her kaydırma başlangıcı** (`pointerdown`) bir şok dalgası tetikliyor → 51.984 parçacıklı CPU fizik döngüsü + kare başına ~812 KB GPU yüklemesi | Kaydırmaya başlarken jank, uzun görevler, INP kötüleşir | Kritik |
| K3 | three.js (~690 KB ham) ve tüm hologram kodu **ilk yükleme paketinde, statik import** | JS indirme + parse + compile mobilde 1–2 sn ana iş parçacığı | Kritik |
| K4 | Büst dokusu her açılışta **ana iş parçacığında** işleniyor (768×768 `getImageData` + BFS + 2 bulanıklaştırma) | Tek seferlik 150–400 ms uzun görev (orta segment Android) | Yüksek |
| K5 | Render'ı bloklayan global CSS **641.756 bayt** (KaTeX, belge/dok/hsyncad stilleri dahil, `@source "../"` tüm `src`'yi tarıyor) | FCP/LCP gecikmesi, CSS parse maliyeti | Yüksek |
| K6 | Tüm anasayfa tek bir `"use client"` ağacı (`HomeStudioClient`) | Tüm bölümler hydrate oluyor; atmosfer değişince tüm sayfa yeniden render | Orta |
| K7 | 11 font önyüklemesi (IBM Plex Sans 4 + Mono 3 + Bricolage + Jakarta, latin-ext) | LCP kaynaklarıyla bant genişliği yarışı | Orta |
| K8 | Animasyonlu tuvalin üstünde 4 adet `backdrop-blur` (navbar, alt nav, dock düğmesi, yukarı düğmesi) + tuvalin altında 6 tam ekran gradyan katmanı + `mask-image` | Her karede pahalı kompozisyon, düşük segment GPU'larda kare düşmesi | Orta |
| K9 | Root service worker anasayfa navigasyonunu `fetch` ile yakalıyor ama **navigation preload yok** | Her anasayfa açılışında SW açılış gecikmesi (mobilde 50–300 ms TTFB eklenir) | Orta |
| K10 | WebGL için ikinci bir "test" bağlamı açılıyor, shader derleme senkron, `webglcontextlost` sonrası geri yükleme yok | Ek başlangıç maliyeti; sekme dönüşünde boş hero riski | Düşük–Orta |

**Çözümün özü (kökten):**

1. **Hero'yu önce statik bir poster görseliyle anında göster** (SSR, LCP adayı), WebGL'i ancak sayfa yüklenip boşa çıktıktan sonra ve cihaz kapasitesine göre **tembel** yükle.
2. **Fiziği CPU'dan GPU'ya taşı** (kapalı form sönümlü yay — impuls halkası), kare başına buffer yüklemesini sıfırla.
3. **İsteğe bağlı render:** hiçbir şey hareket etmiyorsa **0 kare**. Kaydırma sırasında render yok.
4. **Doku verisini derleme zamanında ön-işle** ve kanallara paketle → nokta başına 5 doku okuması yerine 1.
5. **three.js'i kaldır**, ~300 satırlık minimal WebGL2 çizici yaz (sahne tek bir `Points` + tek bir `LineSegments`).
6. **CSS ve fontları diyet:** KaTeX ve özellik-özel CSS'yi ilgili rotalara taşı; anasayfa font önyüklemelerini ≤ 4'e indir.
7. **React mimarisi:** Statik bölümleri Server Component'e çevir, yalnızca etkileşimli adacıklar istemci olsun.

---

## 2. Ölçülen mevcut durum (kanıt)

### 2.1 Canlı sitede anasayfa (2026-12-18 ölçümü)

- HTML: 48.274 bayt, Vercel önbelleği `HIT` (statik prerender — TTFB sorunu yok, SW hariç).
- **27 adet `<script>`**, **11 adet font `preload`**, **4 adet render-bloklayan CSS**.
- CSS dosyaları:
  - `199e7cb4c8fbe16c.css` → **641.756 bayt** (Tailwind v4 + KaTeX + typography + tüm global özellik stilleri). İçerikte `.katex` seçicisi 391 kez, `.prose` 119 kez, `belge|dok-|hsyncad|cad-` 394 kez geçiyor.
  - `7b2bd408b947aa1b.css` 8.866 (Bricolage/Jakarta @font-face) · `92680e9197beaecd.css` 8.579 (`home.css`) · `87aaa58df12ce07a.css` 1.637 (Plex @font-face).
- three.js parçaları ilk yüklemede: `bd904a5c-*.js` **357.311** + `b536a0f1-*.js` **333.497** = **~690 KB ham** (~170 KB br).
- Anasayfa sayfa parçası `app/page-*.js` 45.437 bayt.
- Yerel build manifestine göre anasayfanın istemci parçaları toplamı **~1,19 MB ham JS**.

### 2.2 Koddan tespitler (dosya/satır referanslı)

**`src/components/home/hologram-canvas.tsx`**
- Satır 4: `import * as THREE from "three";` — statik import; `home-hero-section.tsx` satır 5'te statik import ediliyor → ilk paket.
- Satır 307–320 `detectSoftwareWebGL()`: ayrı bir canvas üzerinde **ikinci bir WebGL bağlamı** açıp kapatıyor.
- Satır 457: `pixelRatio = Math.min(devicePixelRatio, 1.75)` — mobilde 1.75× çözünürlük.
- Satır 474: `createEnhancedBustTexture(...)` → ana iş parçacığında görüntü işleme (bkz. K4).
- Satır 519: `HOLOGRAM_GRID_SIZE` = 228 → **51.984 nokta**, mobilde de aynı.
- Satır 542–544: `aDynOffset` 4×float × 51.984 = **831.744 bayt**, `DynamicDrawUsage`; enerji varken her karede tamamı yükleniyor (satır 985–988).
- Satır 738–757 `onPointerDown`: dokunmatikte de her `pointerdown`'da `triggerSpringShockwave` (51.984 elemanlık döngü) çalışıyor. Kullanıcı hero üzerinde **kaydırmaya başladığında** bu tetikleniyor; ardından ~1–2 sn boyunca her karede tam CPU fizik döngüsü + 812 KB yükleme.
- Satır 859–883 `scheduleTick`: hareket yokken bile `idleThrottle` ile `setTimeout(42ms)` + `rAF` → **~24 fps kesintisiz render** (satır 1004–1006: `prefersReducedMotion` değilse döngü hiç durmuyor). Sebep: `uTime` ile çalışan "holografik tarama bandı" (`vScan`).
- Satır 784–787: `webglcontextlost` yalnızca `preventDefault`; `webglcontextrestored` işlenmiyor.
- Satır 1015: `renderer.compile(scene, camera)` senkron shader derleme.

**Vertex shader (satır 24–201)**
- `sampleSubject` her çağrıda **5 doku okuması** (merkez + 4 komşu, kenar tespiti için). Morph sırasında iki kez → **10 okuma**. 51.984 × 5 = ~260 bin okuma/kare (morph'ta ~520 bin). Kenar ve siluet kenarı aslında **statik** veridir; çalışma anında hesaplanmasına gerek yok.

**`src/lib/home/hologram-engine.ts`**
- `stepHalftoneSpringField`: AABB budaması olsa da **her karede 51.984 elemanın tamamı** üzerinde döngü var (budama yalnızca matematik yükünü azaltıyor, bellek taramasını değil).

**`src/lib/home/bust-halftone-texture.ts`**
- `createEnhancedBustTexture`: 768×768 = 589.824 piksel; `getImageData` (senkron GPU geri okuma), BFS flood-fill, yarıçap 1 ve 2 ayrılabilir bulanıklaştırma (piksel başına ~16 okuma), ton eğrisi — tamamı ana iş parçacığında. Sonuç **her kullanıcıda aynı** → derleme zamanında bir kez yapılmalı.

**`src/components/home/home-hero-section.tsx`**
- Satır 85–130 civarı: tuvalin arkasında 6 tam ekran katman (radial, grid + `mask-image`, beam, rim, floor, vignette) + 2 halka. Tuval `alpha: true` olduğu için GPU her karede bunların üstüne harmanlıyor.
- Dock düğmeleri `backdrop-blur-md`.

**`src/components/home/home-studio-client.tsx`**
- `"use client"` ve tüm bölümleri (Navbar, Hero, Calculate, Learn, Apply, Footer) import ediyor → tüm sayfa istemci bileşeni; `atmosphere` state'i en üstte → değişince tüm ağaç yeniden render.

**Global katman**
- `src/app/layout.tsx`: `globals.css` ve `home.css` root'ta (home.css tüm sayfalara gidiyor). IBM Plex Sans (4 ağırlık) + Mono (3 ağırlık) her sayfada önyükleniyor.
- `src/app/page.tsx`: Bricolage (3 ağırlık) + Plus Jakarta Sans (4 ağırlık), `latin` + `latin-ext`.
- `src/app/globals.css` satır 2: `@import "katex/dist/katex.min.css";` (yalnızca `dokumantasyon/preview/markdown-viewer.tsx` ve `regulations/TbdyMarkdown.tsx` kullanıyor). Satır 7: `@source "../";` tüm `src`'yi tarıyor. 2.511 satırın büyük kısmı belge/dok/hsyncad özel stilleri.
- `src/components/home/home-navbar.tsx` satır 38: `sticky` + `backdrop-blur-md`. `src/components/bottom-nav.tsx` satır 43: `fixed` + `backdrop-blur-xl` (mobilde anasayfada görünür).
- `public/belgeler-home-sw.js`: `fetch` dinleyicisi `/` navigasyonunu `respondWith(fetch(req))` ile sarıyor; `navigationPreload` etkin değil.

---

## 3. Hedefler ve bütçeler (kabul kriterleri)

Ölçüm koşulu: `next build` + `next start` (prod), Lighthouse mobil (varsayılan Moto G Power emülasyonu, 4× CPU yavaşlatma, yavaş 4G), 3 koşunun medyanı. Ek olarak gerçek bir orta segment Android'de (varsa) Chrome DevTools uzaktan hata ayıklama.

| Metrik | Hedef | Kabul edilebilir |
|---|---|---|
| Lighthouse Performans (mobil) | ≥ 95 | ≥ 90 |
| LCP (lab, mobil) | ≤ 1,8 sn | ≤ 2,5 sn |
| TBT (lab, mobil) | ≤ 100 ms | ≤ 200 ms |
| CLS | ≤ 0,02 | ≤ 0,05 |
| INP (sahada / Playwright yaklaşık) | ≤ 150 ms | ≤ 200 ms |
| Load öncesi indirilen JS (anasayfa, br) | ≤ 130 KB | ≤ 170 KB |
| three.js / hologram parçası | `load` olayından **önce hiç istenmez** | — |
| Render-bloklayan CSS (anasayfa, ham) | ≤ 200 KB | ≤ 300 KB |
| Font önyüklemesi (anasayfa) | ≤ 3 | ≤ 4 |
| Boştayken hologram kare sayısı (mobil, 3 sn) | **0** | ≤ 2 |
| Boştayken hologram kare hızı (masaüstü, parıltı açıkken) | ≤ 30 fps | ≤ 30 fps |
| Hero üzerinde dokunmatik kaydırma sırasında > 50 ms uzun görev | 0 | 0 |
| Hologram etkinleşmesi sırasında tek uzun görev | ≤ 50 ms | ≤ 100 ms |
| Masaüstü görsel eşdeğerlik (önce/sonra ekran görüntüsü farkı) | göze fark edilmez | piksel farkı ≤ %2 |

---

## 4. Uygulama fazları

Sıralama kazanç/risk oranına göredir. **Faz 1–2 tek başına sorunun büyük kısmını çözer.** Faz 3 (three.js'i kaldırmak) en büyük ikinci kazançtır ve önerilir.

```mermaid
flowchart LR
  F0["Faz 0: Ölçüm tabanı"] --> F1["Faz 1: Hologramı kritik yoldan çıkar"]
  F1 --> F2["Faz 2: Render motoru verimliliği"]
  F2 --> F3["Faz 3: three.js yerine minimal WebGL2"]
  F1 --> F4["Faz 4: CSS ve font diyeti"]
  F4 --> F5["Faz 5: Server Component mimarisi"]
  F2 --> F6["Faz 6: Kompozisyon ve boyama"]
  F5 --> F7["Faz 7: Service worker ve ağ"]
  F3 --> F8["Faz 8: Performans testleri ve bütçe kilidi"]
  F6 --> F8
  F7 --> F8
```

---

### Faz 0 — Ölçüm tabanı (kod değişikliği yok)

1. `npm run build` → `npx next start -p 3005`.
2. Lighthouse mobil ×3 (lighthouse yerel olarak kurulu değil; `npx lighthouse` geçici kullanılabilir):
   ```powershell
   npx --yes lighthouse http://127.0.0.1:3005/ --form-factor=mobile --screenEmulation.mobile --throttling-method=simulate --output=json --output-path=./.data/lh-home-baseline-1.json --chrome-flags="--headless=new"
   ```
3. Chrome DevTools → Performance, CPU 6× yavaşlatma, mobil emülasyon (390×844, DPR 3): sayfa yükleme izi + hero üzerinde dokunmatik kaydırma izi + 5 sn boşta bekleme izi. İzleri `.data/` altına kaydet (git'e ekleme).
4. Paket ölçümü için `scripts/perf/measure-home-bundle.mjs` yaz: `.next/server/app/page_client-reference-manifest.js` ve `.next/build-manifest.json` içinden anasayfanın ilk yükleme parçalarını çıkarıp her birinin ham ve brotli (`zlib.brotliCompressSync`) boyutunu, toplamı ve CSS dosyalarının boyutunu yazsın. JSON çıktısı `.data/home-bundle.json`.
5. CSS bileşimi için `scripts/perf/css-breakdown.mjs`: en büyük CSS dosyasını kural kural ayrıştırıp (basit bir `}` sayacı veya `postcss` — zaten bağımlılıkta `@tailwindcss/postcss` aracılığıyla `postcss` var) seçici önekine göre (`.katex`, `.prose`, `.belge`, `.dok-`, `.hsyncad`, Tailwind yardımcıları, `@font-face`, `@keyframes` …) bayt dağılımını raporlasın.
6. Sonuçları `docs/anasayfa-performans/BASELINE.md` dosyasına tablo halinde yaz.

**Çıkış kriteri:** BASELINE.md içinde Bölüm 3'teki her metriğin mevcut değeri var.

---

### Faz 1 — Hologramı kritik yoldan çıkar (en büyük kazanç)

#### 1.1 Statik hero posterleri (SSR, LCP adayı)

Amaç: Kullanıcı ilk karede büstü **görsel olarak** görsün; WebGL hazır olduğunda üstüne yumuşakça geçilsin.

- `scripts/home/generate-hologram-posters.mjs` yaz (Playwright zaten kurulu):
  - Yerel prod sunucusunu (`3005`) açar, `/?subject=<s>&atmosphere=<a>` ile her kombinasyonu yükler (3 konu × 3 atmosfer = 9).
  - `[data-testid="hologram-canvas"]` üzerinde `data-bust-ready` / `data-building-ready` / `data-mosque-ready` = `"true"` olmasını ve `data-dispersion="0.0000"` olmasını bekler, 600 ms daha bekler (renk geçişi bitsin).
  - Hero görsel alanının ekran görüntüsünü `omitBackground: true` ile **saydam** alır (hero arka plan katmanları ayrı CSS olarak kalacak). Masaüstü (1440×900) ve mobil (390×844, DPR 2) iki varyant.
  - `sharp` (kurulu) ile AVIF (q≈55) ve WebP (q≈72) üretir: `public/home/posters/<subject>-<atmosphere>-<mobile|desktop>.{avif,webp}`. Hedef boyut: mobil ≤ 35 KB, masaüstü ≤ 80 KB.
  - Script bir manifest (`src/lib/home/hologram-posters.generated.ts`) üretir: genişlik/yükseklik ve yollar.
  - **Not:** Posterler hologram görseli değiştiğinde yeniden üretilmeli; `package.json`'a `"gen:home-posters"` script'i ekle, `prebuild`'e **ekleme** (build sunucu gerektirmesin). Üretilen dosyalar git'e commit edilir.
- `HomeHeroSection` içinde, tuval kabının içinde, tuvalin altında bir `<picture>`:
  - Varsayılan konu/atmosfer (`bust` + `crimson`) için `<source media="(max-width: 767px)" type="image/avif" srcset=...>` vb.
  - `<img fetchpriority="high" decoding="async" width height alt="">` — `alt=""` ve `aria-hidden` (dekoratif; `h1` zaten var).
  - Konum ve ölçek, WebGL çıktısıyla **piksel hizalı** olmalı: tuval ile aynı kutuyu (`absolute inset-0`) doldurur, `object-fit: contain`, `object-position: bottom center` (büst alta oturuyor; `resize()` içindeki `bustFlushY` mantığına bak). Hizalamayı masaüstü ve mobilde ekran görüntüsü karşılaştırmasıyla doğrula.
  - Kullanıcı WebGL yüklenmeden atmosfer/konu değiştirirse poster de değişir (yalnızca `src` değişimi; ek JS yok).
- WebGL ilk kareyi çizdiğinde (`data-ready="true"`) tuval `opacity: 0 → 1` (250 ms) ve poster `opacity: 1 → 0` geçişi; geçiş bitince poster `visibility: hidden` (DOM'da kalsın; bağlam kaybında geri gösterilecek).
- `next/image` kullanma (AVIF/WebP varyantlarını zaten ürettik ve `<picture>` ile media query gerekli); ya da `getImageProps` ile art direction yapılabilir — ajan hangisi daha temizse onu seçsin, ama LCP için `priority`/`fetchpriority="high"` şart.

#### 1.2 Cihaz kapasite katmanları

`src/lib/home/hologram-tier.ts`:

```ts
export type HologramTier = "off" | "lite" | "full";

export function detectHologramTier(): HologramTier {
  if (typeof window === "undefined") return "off";
  const mq = (q: string) => window.matchMedia(q).matches;
  if (mq("(prefers-reduced-motion: reduce)")) return "off"; // poster yeterli
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return "off";
  if (/(^|-)2g$|^3g$/.test(nav.connection?.effectiveType ?? "")) return "off";
  const mem = nav.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (mem <= 2 || cores <= 2) return "off";
  const coarse = mq("(pointer: coarse)");
  if (coarse || mem <= 4 || cores <= 4 || window.innerWidth < 768) return "lite";
  return "full";
}
```

- `"off"`: Yalnızca poster. Hero'da küçük, zarif bir "Etkileşimli görünümü aç" düğmesi (dock içinde) → tıklanırsa `"lite"` ile yüklenir. (Azaltılmış hareket tercihinde `data-dispersion` daima `0.0000` kalmalı — `scripts/check-homepage.mjs` bunu test ediyor.)
- `"lite"`: Izgara 160 (25.600 nokta), DPR üst sınırı 1,25, parıltı (`vScan`) kapalı, boşta 0 kare, `powerPreference: "low-power"`.
- `"full"`: Izgara 228, DPR üst sınırı 1,5, parıltı açık ama ≤ 30 fps.
- WebGL bağlamı oluşturulduktan sonra yazılım GL tespit edilirse (`SwiftShader|llvmpipe|softpipe|Software|Basic Render`) → bağlamı kapat, `"off"` davranışına düş (poster kalır). **Ayrı test bağlamı açma** (K10).
- Izgara 160'ın mobilde görsel olarak ayırt edilemez olduğunun gerekçesi: 390 CSS px genişlikte 228 hücre ≈ 1,7 CSS px/hücre (algı sınırının altında); 160 hücre ≈ 2,4 CSS px. Yine de ekran görüntüsü karşılaştırmasıyla doğrula; gerekirse 180 kullan.

#### 1.3 Tembel etkinleştirme

- `HologramCanvas` → `next/dynamic(() => import(...), { ssr: false, loading: () => null })`. three.js ve hologram kodu ayrı parçaya düşmeli; Faz 0 script'iyle ilk yükleme parçalarında **olmadığını** doğrula.
- `src/components/home/use-hologram-activation.ts`:
  - Tier `"off"` → asla otomatik yükleme.
  - Diğerleri → `window` `load` olayından sonra `requestIdleCallback(cb, { timeout: 2500 })` (Safari'de yoksa `setTimeout(cb, 1200)`).
  - Hero görünür değilse (kullanıcı hızlıca aşağı kaydırmışsa) yükleme, hero tekrar görünür olunca yükle (`IntersectionObserver`).
  - Kullanıcı hero ile etkileşirse (dock'u açma, konu değiştirme, hero'ya dokunma/tıklama) → beklemeden hemen yükle.
- Modül yüklendikten sonra **ilk kare çizilene kadar** poster görünür kalır.

#### 1.4 Doku ön-işleme: derleme zamanına taşı ve kanallara paketle

`scripts/home/bake-hologram-textures.ts` (tsx ile çalışır, `sharp` kullanır):

- Girdi: `public/home/philosopher-bust-extended.webp`, `holo-concrete-building.webp`, `holo-sultanahmet-mosque.webp`.
- Büst için mevcut `computeBustPlacementRect` + `processBustImageBuffer` (bunları `src/lib/home/bust-halftone-texture.ts`'den saf fonksiyon olarak yeniden kullan; DOM'a bağlı `createEnhancedBustTexture` çalışma anından kaldırılacak) ile 768×768 işlenmiş görüntüyü üret. **Yerleştirme için `sharp.resize` + `extend` kullan**; tarayıcı `drawImage` ile aynı sonucu üretmesi için `kernel: "lanczos3"` yeterli; görsel eşdeğerliği karşılaştır.
- Ardından **tek bir RGBA dokuya paketle** (vertex shader'daki hesapları birebir ön-hesapla):
  - **R = lum** (bust için shader'daki `res.lum` formülünün girdi değeri = işlenmiş luma; mimari modeller için ham luma)
  - **G = edge** = `clamp(length(vec2(lR − lL, lD − lU)) * 2.8, 0, 1)`; komşu ofseti shader'daki `eps = 0.0028` UV'ye karşılık gelen piksel mesafesi (768 px için ≈ 2,15 px → bilinear örnekleme ile hesapla).
  - **B = silEdge** = aynı formül alfa kanalı üzerinden, katsayı 1,75.
  - **A = mask kaynağı** (bust: işlenmiş alfa; mimari: 255 — mimaride maske R'den türetiliyor).
- Çıktı: `public/home/holo-<subject>-packed.png` (kayıpsız; kayıplı sıkıştırma kanalları bozar). Boyut hedefi: her biri ≤ 250 KB. Daha küçük gerekiyorsa mimari modelleri 512×512'ye indirmeyi dene ve görsel farkı ölç.
- **Önemli — alfa ön-çarpımı tuzağı:** Kanallarda veri sakladığımız için tarayıcının alfa ön-çarpımı yapmaması gerekir. Yüklemede:
  ```ts
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  ```
  ve WebGL'de `UNPACK_PREMULTIPLY_ALPHA_WEBGL = false`, `UNPACK_COLORSPACE_CONVERSION_WEBGL = NONE`, `UNPACK_FLIP_Y_WEBGL` mevcut UV yönelimiyle tutarlı olacak şekilde. Safari'de kenar piksellerde bozulma görülürse yedek plan: maskeyi ayrı tek kanallı (`LUMINANCE`/`R8`) ikinci bir dokuya koy (okuma sayısı 1 → 2; yine 5'ten çok iyi).
- Vertex shader'da `sampleSubject` tek okuma yapacak şekilde sadeleşir:
  ```glsl
  vec4 c = texture2D(tex, uv);
  float rawLum = c.r; float edge = c.g; float silEdge = c.b; float alphaSrc = c.a;
  // bust:   res.mask = smoothstep(0.08, 0.32, alphaSrc); res.lum = clamp(pow(max(0.0,(rawLum-0.03)/0.97),0.92),0.0,1.0);
  // mimari: res.mask = smoothstep(0.032, 0.12, rawLum); ... (mevcut formüller aynen)
  ```
- Dikkat: Eski kod büst dokusunun RGB'sini gri (R=G=B) ve `getLuma(c.rgb)` ile okuyordu; yeni R kanalı = o luma olmalı. Mimari webp'ler renkli olabilir; R kanalına `0.299R + 0.587G + 0.114B` yaz (shader'daki `getLuma` ile aynı katsayılar).

**Faz 1 çıkış kriterleri:**
- three.js ve hologram parçaları `load` olayından önce istenmiyor (Playwright ağ kaydıyla doğrula).
- LCP öğesi poster `<img>` (Lighthouse "LCP element").
- Ana iş parçacığında büst işleme uzun görevi yok.
- Masaüstünde poster → WebGL geçişi sırasında hizalama kayması yok, CLS ≤ 0,02.
- `npm run check:homepage` geçiyor (gerekirse test, hologramın tembel yüklenmesini bekleyecek şekilde güncellenir — beklenen davranışı değiştirme, yalnızca bekleme koşulunu ekle).

---

### Faz 2 — Render motoru verimliliği

#### 2.1 İsteğe bağlı render (boşta 0 kare)

- Mevcut `scheduleTick(idleThrottle)` mantığını sadeleştir: Döngü yalnızca şu durumlardan biri **aktifken** çalışır: impuls var (Faz 2.3), morph sürüyor, renk geçişi sürüyor, parıltı açık (yalnız `"full"`), yeniden boyutlandırma sonrası tek kare.
- Hiçbiri yoksa son kareyi çiz ve döngüyü **tamamen durdur** (`setTimeout` + `rAF` zinciri kalmasın).
- `"full"` katmanda parıltı açıkken kare hızını 30 fps ile sınırla (`now − lastFrame < 33ms` ise kareyi atla ama `rAF` iste — `setTimeout` kullanma, `rAF` ekran yenilemesiyle hizalı kalsın).
- `prefersReducedMotion` → tier zaten `"off"`; kullanıcı yine de açarsa parıltı ve impuls kapalı, yalnızca morph/renk geçişi (anlık).

#### 2.2 Kaydırma ve görünürlük duraklatması

- `IntersectionObserver` eşikleri `[0, 0.15]`: hero görünürlüğü < %15 ise döngüyü durdur.
- **Kaydırma sırasında render yok:** pasif `scroll` dinleyicisi `isScrolling = true` yapar, 150 ms sessizlikten sonra `false` + gerekiyorsa tek `scheduleTick`. Kaydırma sırasında impuls/morph zamanı akmaya devam etsin (`uTime` duvar saatinden hesaplanır), böylece kaydırma bitince animasyon doğru yerden devam eder.
- `visibilitychange` mevcut mantık korunur.

#### 2.3 Fiziği GPU'ya taşı (impuls halkası, kapalı form sönümlü yay)

**Neden:** CPU'da 51.984 parçacık + kare başına 812 KB yükleme mobilde sürdürülemez. Mevcut model zaten doğrusal bir sönümlü yay (`k = 24·kMul`, sönüm `5.4·dMul`); bir impulsa verilen yanıtın kapalı formu vardır, dolayısıyla her parçacığın yer değiştirmesi vertex shader'da **durumsuz** hesaplanabilir.

- `aDynOffset` niteliğini ve `stepHalftoneSpringField`/`triggerSpringShockwave` çalışma anı kullanımını kaldır.
- JS tarafında sabit boyutlu bir **impuls halkası** tut (`MAX_IMPULSES = 24`):
  - `uImp[i] = vec4(x, y, t0, güç)` (yerel hologram koordinatı, başlangıç zamanı sn, güç; 0 = boş yuva)
  - `uImpV[i] = vec4(vx, vy, yarıçap, tür)` (tür 0 = şok dalgası/tıklama, 1 = sürükleme izi)
- Tıklama / dokunma-tap → şok dalgası: güç 0,72, yarıçap 2,35 (mevcut değerler).
- Masaüstü fare hareketi ve dokunmatik **yatay** sürükleme → en fazla her 70–80 ms'de bir iz impulsu: yarıçap `0.78 + boost·0.44`, güç `clamp(hız/5.5, 0, 1.8)` tabanlı, hız vektörü `uImpV.xy`.
- Vertex shader başlangıç kalıbı (katsayılar **başlangıç değeridir**; mevcut davranışla yan yana video kaydı alarak kalibre et):

```glsl
#define MAX_IMPULSES 24
uniform vec4 uImp[MAX_IMPULSES];
uniform vec4 uImpV[MAX_IMPULSES];
uniform float uNow;      // sn, duvar saati tabanlı
uniform float uGrid;     // 228.0 veya 160.0

float hash12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// xyz: yer değiştirme, w: kinetik enerji (0..1)
vec4 impulseField(vec2 basePos, vec2 gridUv) {
  vec2 cell = floor(gridUv * uGrid);
  float r1 = hash12(cell);
  float r2 = hash12(cell + 17.31);
  float angle = r1 * 6.2831853;
  float kMul = 0.72 + r2 * 0.62;
  float buoy = 0.35 + r1 * 0.65;
  float omega0 = sqrt(24.0 * kMul);          // doğal frekans
  float decay = 2.7;                          // = 5.4 / 2  (sönüm zarfı)
  float omegaD = sqrt(max(omega0 * omega0 - decay * decay, 1.0));
  vec3 disp = vec3(0.0);
  float energy = 0.0;
  for (int i = 0; i < MAX_IMPULSES; i++) {
    vec4 imp = uImp[i];
    if (imp.w <= 0.0) continue;
    float tau = uNow - imp.z;
    if (tau < 0.0 || tau > 1.9) continue;
    vec2 d = basePos - imp.xy;
    float radius = uImpV[i].z;
    float dist = length(d);
    if (dist >= radius) continue;
    float fall = 1.0 - dist / radius; fall *= fall;
    vec2 radial = d / max(dist, 1e-3);
    vec2 swirl = vec2(-radial.y, radial.x) * (angle > 3.14159265 ? 1.0 : -1.0);
    vec2 dir = radial * 0.72 + swirl * 0.40 + vec2(cos(angle), sin(angle)) * 0.42
             + uImpV[i].xy * 0.06;
    float env = exp(-decay * tau);
    float resp = env * sin(omegaD * tau) / omegaD;   // birim impuls yanıtı
    float amp = imp.w * fall * (3.1 + buoy * 1.9);
    disp.xy += dir * amp * resp;
    disp.z  += (0.55 + buoy * 0.85) * amp * resp * 0.85;
    energy = max(energy, clamp(fall * imp.w * env * 1.2, 0.0, 1.0));
  }
  return vec4(disp, energy);
}
```

- `main()` içinde `aDynOffset` yerine `vec4 dyn = impulseField(position.xy, aGridUv);` kullan. Maske < 0,04 erken çıkışı **impuls hesabından önce** kalsın (boş hücrelerde döngü çalışmasın).
- JS tarafında `data-dispersion` için analitik tepe enerji: `max_i (güç_i · exp(−2.7·τ_i))` (τ ≤ 1,9). Azaltılmış harekette impuls eklenmez → `0.0000`. Mevcut test sözleşmesi korunur.
- Döngü durdurma koşulu: en yeni impulsun `τ > 1.9` olması.
- **Yedek plan (B)** — görsel eşdeğerlik kabul edilemezse: CPU fiziğini koru ama (a) aktif parçacık indeks listesi tut (yalnız enerjisi > 0 olanları döngüle), (b) yalnızca kirli aralığı yükle (`BufferAttribute.addUpdateRange` / `bufferSubData`), (c) Izgara mobilde 160. Bu planı seçersen gerekçesini ILERLEME.md'ye yaz.

#### 2.4 Dokunmatik etkileşim politikası

- Dokunmatikte `pointerdown` **hiçbir şey tetiklemez.**
- **Tap:** `pointerup` ≤ 250 ms ve toplam hareket ≤ 10 px → şok dalgası.
- **Yatay sürükleme:** hareket > 10 px ve `|dx| > |dy| · 1.5` → iz impulsları. Dikey hareket tarayıcının kaydırmasıdır (`touch-pan-y` korunur); tarayıcı `pointercancel` gönderdiğinde tüm işaretçi durumu sıfırlanır.
- `button, a, input, label, [role="region"]` hedeflerini yok sayma mantığı korunur.
- Bu politika, son commit'teki ("enable touch drag scatter on mobile hologram") kullanıcı deneyimi niyetini korur ama kaydırmayı asla etkilemez.

#### 2.5 Çözünürlük ve uyarlanabilir kalite

- DPR üst sınırı: `"full"` 1,5, `"lite"` 1,25.
- Uyarlanabilir düşürme: aktif animasyon sırasında son 30 karenin ortalama kare süresi > 22 ms ise DPR'yi 0,25 düşür (alt sınır 1,0); bir kez düşürülen değer oturum boyunca geri yükseltilmez (titreşim olmasın). `uCellPx` ve `uPixelRatio` `resize()` ile güncellenir.
- `"lite"` için `powerPreference: "low-power"`.

#### 2.6 Shader derleme ve başlangıç

- three.js Faz 3'e kadar kalıyorsa: `renderer.compile` yerine `await renderer.compileAsync(scene, camera)` (KHR_parallel_shader_compile kullanır), ardından ilk kare.
- Faz 3'te: `KHR_parallel_shader_compile` uzantısı varsa `COMPLETION_STATUS_KHR` ile rAF içinde yokla; yoksa derle + bağla.

#### 2.7 Bağlam kaybı / geri yükleme

- `webglcontextlost` → `preventDefault`, döngüyü durdur, posteri yeniden görünür yap.
- `webglcontextrestored` → program/doku/buffer'ları yeniden oluştur (bu yüzden başlatma kodunu `initGpuResources()` fonksiyonuna ayır), ilk kareden sonra posteri tekrar gizle.

#### 2.8 Morph ve renk geçişleri

- Konu değişiminde mimari doku henüz yüklenmemişse yer tutucu doku ile morph başlatma; **doku hazır olunca** morph'u başlat (bekleme ≤ 1 sn, sonra yine de başlat). Mevcut kod yer tutucu ile morph yapıp sonra dokuyu değiştiriyor → çift geçiş görünüyor.
- Mimari dokuları (`building`, `mosque`) WebGL ilk kareden sonra boşta (`requestIdleCallback`) **önceden getir** (yalnız `"full"`; `"lite"`'ta kullanıcı seçince).

**Faz 2 çıkış kriterleri:**
- Mobil emülasyonda 3 sn boşta: 0 render (Faz 8 testindeki rAF/çizim sayacı).
- Hero üzerinde dokunmatik dikey kaydırma: hiç şok dalgası yok, > 50 ms uzun görev yok.
- Etkileşim sırasında kare başına buffer yüklemesi yok (GPU fizik) — `bufferSubData`/`needsUpdate` çağrısı sayacıyla doğrula.
- Masaüstü etkileşim hissi (tıklama dalgası, fare izi) yan yana videoda mevcut davranışa yakın.

---

### Faz 3 — three.js yerine minimal WebGL2 çizici (önerilir)

**Neden:** Faz 1 sonrası three.js kritik yoldan çıkar ama etkinleşme anında ~690 KB ham JS'in indirilip parse edilmesi mobilde 300–600 ms'lik ana iş parçacığı bloğu ve ~170 KB br veri demektir. Sahnenin three.js'ten kullandığı şey çok az: bir `Points` + `ShaderMaterial`, bir `LineSegments`, perspektif kamera, iki doku, `Color.lerp`, düzlem-ışın kesişimi. Bunlar ~300 satırda yazılabilir; hedef hologram parçası ≤ 25 KB br.

Yapı önerisi:

- `src/lib/home/gl/mat4.ts` — `perspective(fovY, aspect, near, far)`, `translation`, `rotationX/Y`, `multiply`, `invert` (yalnızca gerekenler; `Float32Array(16)`, sütun-öncelikli).
- `src/lib/home/gl/program.ts` — shader derleme/bağlama, uniform konum önbelleği, hata günlüğü (yalnız geliştirmede).
- `src/lib/home/gl/hologram-renderer.ts` — `init`, `resize`, `setTextures`, `setPalette`, `pushImpulse`, `render`, `dispose`, `onContextRestored`.
- `HologramCanvas` bileşeni bu sınıfı kullanır; React tarafı ince kalır.

**Eşdeğerlik için kritik ayrıntılar (atlanırsa görüntü farklı çıkar):**

1. **Renk uzayı:** Mevcut kodda `new THREE.Color("#hex")` değerleri three.js renk yönetimi nedeniyle **doğrusal (linear) uzaya** çevrilerek uniform'a gidiyor ve özel `ShaderMaterial` çıktıda sRGB'ye geri dönüştürme yapmıyor. Aynı görüntüyü elde etmek için palet hex değerlerini JS'te **sRGB → linear** dönüştür (`c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`) ve shader çıktısına dönüşüm **ekleme**. `lerp` de linear değerlerde yapılmalı. Shader içindeki sabit `vec3` renkler olduğu gibi kalır.
2. **Harmanlama:** three `NormalBlending` + `transparent: true` + bağlam `premultipliedAlpha: true` → `blendFuncSeparate(SRC_ALPHA, ONE_MINUS_SRC_ALPHA, ONE, ONE_MINUS_SRC_ALPHA)`, `blendEquation(FUNC_ADD)`. Bağlam: `{ alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }`. Temizleme rengi `(0,0,0,0)`.
3. **Kamera:** `PerspectiveCamera(38°, aspect, 0.1, 40)`, konum `(0, 0, z)` (z, `resize()` içindeki mevcut hesapla), bakış −Z (lookAt yok). `view = translation(0, −camY, −camZ)`.
4. **Model matrisi:** `holoGroup` yalnızca Y ötelemesi (`bustFlushY`/`archCenterY` arası yumuşak geçiş). Izgara `LineSegments` için ek dönüş: three Euler `XYZ` sırası → `R = Rx(0.34) · Ry(−0.68)`; model = `T(group) · R`.
5. **Shader dili:** Mevcut shader'lar GLSL ES 1.00 (`attribute`, `varying`, `texture2D`, `gl_FragColor`). WebGL2 bağlamı GLSL ES 1.00'ı kabul eder; dönüştürmeye gerek yok. three'nin otomatik eklediklerini sen ekle: `precision highp float;` (fragment'ta `mediump` dene; mobilde daha hızlı, görsel farkı kontrol et), `uniform mat4 modelViewMatrix, projectionMatrix; attribute vec3 position;`.
6. **`gl_PointSize` sınırı:** `ALIASED_POINT_SIZE_RANGE` sorgula; mevcut `clamp` değerleri bunun altında kalmalı.
7. **Işın–düzlem kesişimi:** NDC → `invProj` ile görünüm uzayı yönü → dünya; `z = 0` düzlemiyle kesiştir, grup ters matrisiyle yerele çevir (yalnız Y ötelemesi olduğundan `localY = worldY − groupY`).
8. **Doku parametreleri:** `LINEAR` min/mag, mipmap yok, `CLAMP_TO_EDGE`, `UNPACK_FLIP_Y` mevcut UV yönelimini koruyacak değerde (three `TextureLoader` için varsayılan `flipY = true`, `CanvasTexture` için de `true`).

**Faz 3 çıkış kriterleri:**
- `three` paketi anasayfa grafiğinden tamamen çıktı (Faz 0 script'i ile doğrula). Paket başka rotalarda kullanılıyorsa bağımlılıktan **silme**.
- 9 kombinasyonun (3 konu × 3 atmosfer) masaüstü ekran görüntüsü, Faz 0'da alınan referanslarla görsel olarak eşdeğer (piksel farkı ≤ %2; fark varsa önce renk uzayı ve harmanlamayı kontrol et).
- Etkinleşme anında tek uzun görev ≤ 50 ms (mobil 4× CPU).

---

### Faz 4 — CSS ve font diyeti

#### 4.1 KaTeX CSS'i global'den çıkar

- `src/app/globals.css` satır 2'deki `@import "katex/dist/katex.min.css";` satırını kaldır.
- `import "katex/dist/katex.min.css";` satırını yalnızca kullanan bileşenlere ekle: `src/components/dokumantasyon/preview/markdown-viewer.tsx`, `src/components/regulations/TbdyMarkdown.tsx` (Next.js App Router, istemci/sunucu bileşenden import edilen CSS'i o rotanın parçasına koyar). Başka `rehype-katex` kullanıcısı varsa `Select-String` ile tekrar ara.
- KaTeX fontlarının (`@font-face` × ~20) artık anasayfa CSS'inde olmadığını doğrula.

#### 4.2 Özellik-özel global stilleri rotalarına taşı

- `globals.css` (2.511 satır) içindeki bölümleri sınıflandır: **gerçekten global** (tema değişkenleri, temel tipografi, toast, erişilebilirlik, azaltılmış hareket) vs **özellik-özel** (`belge*`, `dok*`, `hsyncad*`, `cad*`, summary-sheet, tool-shimmer, irregularity vb.).
- Özellik-özel blokları ilgili rota segmentinin `layout.tsx`'inde import edilen ayrı CSS dosyalarına (ör. `src/app/belgeler/belgeler.css`) veya ilgili bileşenin CSS modülüne taşı. Seçici özgüllüğünü ve `@layer` sırasını koru (Tailwind v4 `@layer` kullanıyor; taşıdığın CSS'in hangi katmanda olduğu önemli — mevcut katmanı koru).
- Her taşımadan sonra o rotanın görsel regresyonunu Playwright ekran görüntüsüyle kontrol et (`check:site-e2e` içindeki `theme-consistency` ve `responsive-overflow` testleri yardımcı olur).
- `@source "../";` → yalnızca gerçekten Tailwind sınıfı içeren klasörlere daralt (`@source "../app"; @source "../components"; @source "../lib";` gibi) — `src` altında Tailwind sınıfı içermeyen büyük veri/üretilmiş dosyalar varsa (ör. `*.generated.ts`, içerik JSON'ları, `hsyncad` motoru) `@source not "..."` ile hariç tut. Hariç tuttuğun yerde sınıf adı **kullanılmadığından emin ol**, yoksa stil kaybolur.
- Hedef: anasayfanın render-bloklayan CSS'i ≤ 200 KB ham. Faz 0'daki `css-breakdown.mjs` ile önce/sonra raporla.

#### 4.3 `home.css`'i yalnızca anasayfaya yükle

- `src/app/layout.tsx`'ten `import "./home.css";` satırını kaldır, `src/app/page.tsx`'e ekle.
- `html[data-home-atmosphere=...]` kuralları (overscroll rengi) anasayfadan çıkınca `SiteShell` zaten veri niteliğini siliyor; sorun beklenmez ama istemci tarafı navigasyonda anasayfaya dönüşte stilin geldiğini test et.

#### 4.4 Fontlar

- Anasayfada gerçekten kullanılan ağırlıkları tespit et (`font-medium/semibold/bold`, `font-[...]` ve `hp-font-display` kullanımlarını `src/components/home` içinde ara). Kullanılmayan ağırlıkları `page.tsx` font tanımlarından çıkar.
- `latin-ext` gerekli (Türkçe ğ, ş, İ, ı) — **kaldırma**. Ama Google font alt kümelemesi ayrı dosyalar ürettiği için yalnızca ilk ekranda görünen aile/ağırlık önyüklensin: Bricolage (display) ve Jakarta için `preload: true` yalnızca en kritik bir ağırlıkta mümkün değil (next/font aile bazında) — bu yüzden gerekirse ikincil ağırlıkları ayrı bir `Plus_Jakarta_Sans({ weight: [...], preload: false })` tanımına ayır.
- Root layout'ta `plexMono` için `preload: false` (anasayfanın ilk ekranında mono metin yok; varsa yalnız `kbd` "Ctrl K" masaüstünde — `font-display: swap` yeterli). `plexSans` alt navigasyonda kullanılıyor; 4 ağırlıktan anasayfa ilk ekranında kullanılanlar dışında kalanları önyüklemeden çıkarmayı değerlendir (aile bazlı `preload` olduğundan, ağırlıkları ayrı `localFont` tanımlarına bölmek gerekebilir; bunu diğer sayfaları bozmadan yap).
- Hedef: anasayfada ≤ 3–4 font önyüklemesi; Lighthouse "font-display" ve "preload" uyarısı yok; CLS artmıyor (`adjustFontFallback` varsayılan açık kalsın).

**Faz 4 çıkış kriterleri:** CSS ve font hedefleri tutuyor; `npm run check:site-e2e` ve `check:site-a11y` geçiyor; dokümantasyon ve TBDY sayfalarında KaTeX formülleri doğru görünüyor.

---

### Faz 5 — Server Component mimarisi ve hydration diyeti

- `src/app/page.tsx` sunucu bileşeni olarak bölümleri doğrudan oluştursun. `HomeStudioClient` parçalanacak:
  - **`HomeAtmosphereProvider`** (istemci, küçük): atmosfer ve konu durumunu tutan bir dış depo (`useSyncExternalStore` ile minik bir store; yeni bağımlılık ekleme). `children` prop'u ile sunucu bileşenlerini sarar — böylece sarılan bölümler RSC olarak kalır.
  - Depo, `document.documentElement.dataset.homeAtmosphere` ve kök `div`'in `data-home-atmosphere` niteliğini **doğrudan DOM'a** yazar; renkler zaten CSS değişkenleriyle (`--hp-*`) atmosfere bağlı olduğundan bölümlerin yeniden render olması gerekmez. Yalnızca seçili durumu gösteren düğmeler (`aria-pressed`) depoya abone olur.
  - URL parametresi (`?subject`, `?atmosphere`) okuması: hydration sonrası tek seferlik kalabilir; ancak posterin doğru varyantı için ilk boyamadan önce uygulanması daha iyi — `page.tsx`'te `searchParams` kullanmak sayfayı dinamik yapar, **yapma** (statik prerender korunmalı). İstemcide hydration sonrası posteri değiştirmek yeterli.
  - Kısayollar (1/2/3/T), kaydırma sonrası "yukarı" düğmesi, dock → küçük istemci adacıkları.
- Bölüm bazlı:
  - `HomeLearnSection`, `HomeApplySection`, `HomeFooter`, `HomeNavbar`: `useState` yalnız sekme/menü/bülten formu için. Statik kısımları RSC'ye taşı, etkileşimli küçük parçayı ayrı istemci bileşenine ayır. `HomeApplySection`'daki `onInspectInHologram` → depo aksiyonu (`setSubject`) + `#hero`'ya kaydırma.
  - `HomeCalculateSection` gerçekten etkileşimli hesaplayıcı → istemci kalabilir ama `next/dynamic` ile görünür alana yaklaşınca yüklenen bir adacık olabilir (SSR açık kalsın ki içerik HTML'de olsun; yalnızca hydration'ı ertelemek için görünürlük tetikli sarmalayıcı kullan).
- Ekran dışı bölümler için CSS: `.hp-studio-section, .hp-studio-section-alt { content-visibility: auto; contain-intrinsic-size: auto 900px; }` — yalnız `@media (max-width: 1023px)` ile başla, çapa bağlantıları (`#hero`, bölüm id'leri) ve kaydırma çubuğu sıçramasını test et.
- `transition-colors duration-500` büyük kaplarda yalnızca atmosfer değişiminde çalışır, kalabilir.

**Faz 5 çıkış kriterleri:** Anasayfa `app/page-*.js` parçası ≥ %40 küçüldü; atmosfer değişiminde React Profiler'da yalnızca abone düğmeler render oluyor; işlevsellik (arama paleti, kısayollar, atmosfer, konu seçimi, hesaplayıcı, sekmeler, bülten formu) aynı.

---

### Faz 6 — Kompozisyon ve boyama

- **Hero arka plan katmanları:** 6 ayrı `absolute inset-0` katmanı (radial, grid+mask, beam, rim, floor, vignette) **tek bir elemanda** çoklu `background-image` olarak birleştir (sıra: üstteki katman listede önce). `mask-image`'lı grid katmanı ayrı kalmak zorundaysa, maskeyi grid gradyanına gömülü bir radial ile değiştirmeyi dene. "Sahne ışığı" anahtarı: birleşik katmanın `opacity`'si (tek katman) değişir. Görsel eşdeğerliği ekran görüntüsüyle doğrula (3 atmosfer × ışık açık/kapalı).
- **`backdrop-filter`:** `@media (pointer: coarse), (max-width: 1023px)` altında anasayfa navbar'ı, alt navigasyon (`bottom-nav.tsx`), dock düğmesi ve "başa dön" düğmesi için `backdrop-filter: none` ve arka plan opaklığını telafi için yükselt (ör. `--hp-bg-nav` %92 → %97). Masaüstünde blur kalabilir. (`globals.css` satır 97'de zaten bir `backdrop-filter: none !important` kuralı var; bağlamını incele ve tutarlı ol.)
- Tuval kabı: `contain: strict;` (boyut zaten ebeveynden geliyor) ve tuvale `transform` / `filter` uygulama.
- Halkalar (340/680/940 px yuvarlak kenarlıklar) birleşik arka plana radial gradyan olarak gömülebilir; gömülemezse kalsın (ucuz).

**Faz 6 çıkış kriterleri:** DevTools "Layers"/"Rendering → Paint flashing" ile etkileşim sırasında yalnızca tuval katmanı güncelleniyor; mobilde hero kompozisyon katmanı sayısı azaldı; görsel regresyon yok.

---

### Faz 7 — Service worker ve ağ

- `public/belgeler-home-sw.js` içine navigation preload ekle (mevcut "clients.claim yok" ve "yalnız tam `/` navigasyonu" kurallarını **koru**):

```js
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.enable(); } catch {}
    }
  })());
});

// fetch dinleyicisinde, mevcut filtrelerden sonra:
event.respondWith((async () => {
  try {
    const preloaded = await event.preloadResponse;
    if (preloaded) return preloaded;
    return await fetch(req);
  } catch {
    return (await (await caches.open(HOME_CACHE)).match(HOME_FALLBACK)) ||
      new Response("Çevrimdışı. Belgeler: /belgeler", { status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
})());
```

- SW sürümünü güncellemek için önbellek adını değiştirmeye gerek yok (fallback içeriği aynı) ama script içeriği değiştiği için tarayıcı yeni sürümü kuracaktır; `updateViaCache: "none"` zaten var.
- `SiteOfflineHomeRuntime` kaydı `load` sonrası — doğru, dokunma.
- Anasayfadaki 24 `<Link>`: Next.js görünür alandaki bağlantıları önceden getirir. Mobil ilk yüklemede bu istekler hologram/three yüklemesiyle yarışabilir. Faz 0 ağ şelalesinde önceden getirme isteklerini say; footer gibi ekran dışı ve düşük öncelikli bağlantılarda `prefetch={false}` değerlendirilmeli (ana CTA'larda kalsın).
- `home-learn-section.tsx` görselleri (`next/image`, `sizes` tanımlı): ekran dışında oldukları için `priority` verme; `quality` varsayılanı yeterli. Görsellerin kaynak dosyaları (`guide-site-rebar.webp` 272 KB) büyük — `next/image` yeniden boyutlandırdığı için sorun değil, ancak `minimumCacheTTL` ve AVIF zaten ayarlı.

**Faz 7 çıkış kriterleri:** SW kontrollü ikinci ziyarette anasayfa navigasyonunda DevTools "Network → Timing" içinde SW başlatma bekleme süresi ihmal edilebilir; çevrimdışı fallback hâlâ çalışıyor (`check:resilience`).

---

### Faz 8 — Performans testleri ve bütçe kilidi (regresyonu önle)

`tests/site-audit/home-mobile-performance.spec.ts` (Playwright, `playwright.site.config.ts` ile, `chromium-mobile-390` projesi):

1. **CPU yavaşlatma:** CDP `Emulation.setCPUThrottlingRate({ rate: 4 })`.
2. **Kritik yol:** Sayfa `load` olayına kadar yapılan isteklerde hologram/three/WebGL parçası yok (parça adını bilmediğin için: hologram modülünü `webpackChunkName` ile adlandır ya da modülün içinde benzersiz bir işaretçi dize ara).
3. **Poster:** JS devre dışıyken (`javaScriptEnabled: false` ayrı bağlam) hero posteri görünür.
4. **Boşta kare sayısı:** `page.addInitScript` ile `requestAnimationFrame`'i sararak hologram çizim çağrılarını say (daha güvenilir: hologram renderer'ı geliştirme/test için `window.__holoStats = { frames, uploads }` yayınlasın — yalnızca `process.env.NEXT_PUBLIC_PERF_PROBE === "1"` iken). Hologram hazır olduktan sonra 3 sn boşta → `frames` artışı ≤ 2 (mobil).
5. **Kaydırmada uzun görev yok:** `PerformanceObserver({ type: "longtask", buffered: true })` ile; hero üzerinde `page.touchscreen` veya CDP `Input.synthesizeScrollGesture` ile dikey kaydırma → > 50 ms görev sayısı 0, ve `__holoStats.impulses` artmadı.
6. **Tap şok dalgası çalışıyor:** hero'ya tap → `data-dispersion` > 0, ~2 sn sonra `0.0000` ve döngü durdu.
7. **Azaltılmış hareket:** `reducedMotion: "reduce"` → hologram otomatik yüklenmez, `data-dispersion` `0.0000`.
8. **Bütçe:** Faz 0 `measure-home-bundle.mjs` script'i `--assert` bayrağıyla Bölüm 3 bütçelerini kontrol etsin (JS br ≤ 170 KB, CSS ham ≤ 300 KB, font preload ≤ 4).

`package.json`'a ekle:

```json
"check:home-mobile-perf": "npx playwright test --config=playwright.site.config.ts tests/site-audit/home-mobile-performance.spec.ts --project=chromium-mobile-390 && node scripts/perf/measure-home-bundle.mjs --assert"
```

`scripts/check-homepage.mjs` mevcut sözleşmeleri (arama paleti, atmosfer geçişi, klavye odağı, azaltılmış harekette dağılım 0) korunacak şekilde, yalnızca tembel yükleme beklemesi eklenerek güncellenir.

**Faz 8 çıkış kriterleri:** Yeni test ve bütçe kontrolü geçiyor; Lighthouse mobil ×3 medyan Bölüm 3 hedeflerinde; sonuçlar `docs/anasayfa-performans/SONUC.md` içinde önce/sonra tablosuyla.

---

## 5. Yapma listesi (kırmızı çizgiler)

- Hologramı **kaldırma**, masaüstü kalitesini düşürme, atmosfer/konu seçeneklerini azaltma.
- Anasayfayı dinamik render'a çevirme (`searchParams`, `cookies()`, `headers()` kullanma) — statik prerender ve Vercel önbellek `HIT` korunmalı.
- Yeni ağır bağımlılık ekleme (react-three-fiber, GSAP, zustand vb.). `sharp` ve Playwright zaten var.
- `belgeler` service worker'ına veya `/belgeler` önbellek mantığına dokunma; root SW'de `clients.claim()` ekleme.
- `three` paketini `package.json`'dan, başka rotalarda kullanılıp kullanılmadığını (`Select-String -Pattern 'from "three"'`) kontrol etmeden silme.
- Global CSS taşırken `@layer` sırasını bozma; taşıdıktan sonra ilgili rotayı görsel olarak kontrol etmeden commit etme.
- Kayıplı formatta (WebP/AVIF kayıplı) **veri dokusu** saklama — yalnız PNG veya kayıpsız WebP.
- Dosyaları yeniden kodlama / satır sonlarını toplu değiştirme.
- Testleri geçmek için test beklentilerini gevşetme; davranış sözleşmesi değişiyorsa gerekçesini ILERLEME.md'ye yaz ve kullanıcıya bildir.
- `push` / deploy etme.

---

## 6. Risk kaydı

| Risk | Olasılık | Etki | Önlem |
|---|---|---|---|
| GPU impuls modeli mevcut "rüzgâr sürükleme" hissinden farklı | Orta | Orta | Katsayı kalibrasyonu + yan yana video; olmazsa Yedek Plan B (aktif küme CPU) |
| Paketlenmiş dokuda Safari alfa ön-çarpımı | Orta | Orta | `createImageBitmap({premultiplyAlpha:"none"})`; olmazsa maske ayrı doku |
| Poster ↔ WebGL hizalama kayması (özellikle mobilde `svh`) | Orta | Düşük | Poster ve tuval aynı kutu; geçiş yalnız opaklık; ekran görüntüsü testi |
| Faz 3'te renk uzayı farkı (daha açık/koyu renkler) | Yüksek (atlanırsa) | Orta | Bölüm Faz 3 madde 1: sRGB→linear uniform dönüşümü |
| Global CSS taşıma sonrası başka rotada stil kaybı | Orta | Yüksek | Rota bazlı Playwright ekran görüntüsü; küçük adımlarla commit |
| `@source` daraltmasıyla kaybolan Tailwind sınıfları | Orta | Yüksek | Daraltma öncesi/sonrası üretilen CSS'in sınıf listesini diff'le; yalnız gerçekten sınıf içermeyen yolları hariç tut |
| `content-visibility` ile çapa kaydırma sapması | Düşük | Düşük | `contain-intrinsic-size: auto ...` ve çapa testleri |
| `deviceMemory`/`connection` Safari'de yok | Kesin | Düşük | Varsayılanlar `"lite"`'a düşecek şekilde `pointer: coarse` ve genişlik kontrolü |

---

## 7. Önerilen commit sırası

1. `perf(home): faz0 ölçüm scriptleri ve baseline`
2. `perf(home): hologram tembel yükleme, kapasite katmanları ve statik posterler`
3. `perf(home): hologram dokularını derleme zamanında paketle (5→1 doku okuması)`
4. `perf(home): isteğe bağlı render, kaydırma duraklatması, dokunmatik tap politikası`
5. `perf(home): GPU impuls fiziği, CPU yay döngüsü ve buffer yüklemesi kaldırıldı`
6. `perf(home): three.js yerine minimal WebGL2 hologram çizici`
7. `perf(css): KaTeX ve özellik-özel stiller rotalarına taşındı, home.css yalnız anasayfada`
8. `perf(fonts): anasayfa font önyüklemeleri azaltıldı`
9. `perf(home): Server Component mimarisi ve atmosfer deposu`
10. `perf(home): hero katmanları birleştirildi, mobilde backdrop-filter kaldırıldı`
11. `perf(sw): root SW navigation preload`
12. `test(home): mobil performans testi ve bütçe kilidi`

---

## 8. Kısa teknik sözlük (ajan için bağlam)

- **LCP:** En büyük içerik boyaması — hero posteri bu öğe olmalı.
- **TBT/INP:** Ana iş parçacığı bloklanması / etkileşim gecikmesi — three.js parse'ı, CPU fiziği ve büst işleme bunları bozuyordu.
- **Render-on-demand:** Değişiklik yoksa kare çizmemek.
- **Impuls yanıtı (sönümlü yay):** `x(t) = A · e^(−ζω₀t) · sin(ω_d t) / ω_d`; mevcut sistemde `ζω₀ = 5.4/2 = 2.7`, `ω₀ = √(24·kMul)`.
- **Alfa ön-çarpımı:** Tarayıcının RGB'yi alfa ile çarpması; veri dokularında kanalları bozar.
