# Anasayfa Mobil Performans — Uygulama İlerleme Günlüğü

> **Plan kaynağı:** [ANASAYFA-MOBIL-PERFORMANS-PLANI.md](./ANASAYFA-MOBIL-PERFORMANS-PLANI.md)
> **Dal:** `perf/anasayfa-mobil` (taban: `main` @ `c308961b`)

---

## Plan ile Depo Gerçeği Arasındaki Farklar

1. **Hero-only anasayfa (`main` @ `c308961b`):** Planın Faz 5 ve Faz 7 bölümlerinde adı geçen `HomeCalculateSection`, `HomeLearnSection`, `HomeApplySection` ve `HomeFooter` bileşenleri `main` dalındaki sadeleştirme (`74f42fe8` ve `c308961b`) ile anasayfadan kaldırılmıştır. Güncel anasayfa yalnızca `HomeStudioClient` → `HomeNavbar` + `HomeHeroSection` yapısından oluşmaktadır (`check:homepage` bunu zorunlu kılar ve ek bölüm olmamasını doğrular).
   - **Karar:** Depo gerçeği esas alınarak Faz 5'te `HomeStudioClient`, `HomeNavbar` ve `HomeHeroSection` Server Component / ince istemci adacıkları mimarisine geçirilecek; Faz 7'de ise var olmayan `home-learn-section.tsx` yerine mevcut `<Link>` prefetchleri (`HomeNavbar`) değerlendirilecektir.
2. **Font önyükleme mekanizması:** Canlı/yerel Next 16.4.6 SSR HTML çıktısında `<link rel="preload" as="font">` etiketi yer almamakta, fontlar `@font-face` üzerinden talep edilmektedir (ilk yüklemede 6 WOFF2 dosyası indiriliyor). Ölçüm scripti hem HTML font preload etiketlerini hem de indirilen font sayısını takip edecek şekilde yapılandırıldı.
3. **`npm run lint` kapsamı:** Proje kökündeki `eslint` komutu `public/` ve `tests/` dahil eski dosyalardaki önceden mevcut hatalar nedeniyle sıfır dışı çıkış vermektedir (proje `check:simplification-stage7-lint.mjs` ile değişen satırları denetler). Her fazda `npm run lint` çıktısına ek olarak dokunulan/eklenen tüm dosyalar üzerinde hedefli `npx eslint` sıfır hata/uyarı ile doğrulanacaktır.

---

## Faz 0 — Ölçüm Tabanı

- **Yapılanlar:**
  - `main` (`c308961b`) tabanından `perf/anasayfa-mobil` dalı (`D:\worktrees\perf-anasayfa-mobil` izole worktree) oluşturuldu.
  - `scripts/perf/measure-home-bundle.mjs` (`.next` manifest + HTML üzerinden JS/CSS brotli ve three/hologram chunk tespiti, `--assert` bütçe modu) yazıldı.
  - `scripts/perf/css-breakdown.mjs` (`postcss` tabanlı kural ve seçici önekine göre bayt dağılımı) yazıldı.
  - `scripts/perf/measure-home-trace.mjs` (6× CPU yavaşlatmalı mobil iz, rAF sayacı, dokunmatik kaydırma şok dalgası testi ve 9 kombinasyon görsel referansı) yazıldı.
  - 3 turlu Lighthouse mobil ölçümü, DevTools izi, `check:homepage`, `check:performance`, `tsc` ve `build` çalıştırıldı; sonuçlar [BASELINE.md](./BASELINE.md) dosyasına işlendi.
- **Ölçüm özeti (Faz 0):**
  - Lighthouse Mobil Performans (medyan): **89** · TBT: **435 ms** · FCP/LCP: **1506 ms** (görsel LCP yok) · CLS: **0**
  - İlk Yükleme JS: **450,9 KB br** (`1669,9 KB` ham, three.js kritik yolda)
  - Render-bloklayan CSS: **645,3 KB ham** (`67,3 KB` br)
  - 6× CPU Yükleme Uzun Görevleri: **7 adet** (maks **362 ms**) · Dokunmatik kaydırmada şok dalgası: **tetiklendi (`0.8767`)**
- **Açık riskler:**
  - Headless Chromium varsayılan olarak SwiftShader WebGL kullandığından, Faz 2 sonrası boşta kare sayısını ölçerken yalnızca `rAF` değil doğrudan renderer çizim sayacı (`__holoStats`) kullanılmalıdır.

---

## Faz 1 — Hologramı Kritik Yoldan Çıkar

- **Yapılanlar:**
  - `src/lib/home/hologram-tier.ts`: `"off" | "lite" | "full"` cihaz kapasite katmanları ve tek-bağlam üzerinden yazılım WebGL (`SwiftShader|llvmpipe|softpipe|Software|Basic Render`) tespiti eklendi (`detectSoftwareWebGL` ikinci probe bağlamı kaldırıldı).
  - `src/components/home/use-hologram-activation.ts`: `load` sonrası `requestIdleCallback` (fallback `1200 ms`) + `IntersectionObserver` + anlık etkileşim tetiklemesi ile tembel etkinleştirme kuruldu.
  - `scripts/home/generate-hologram-posters.mjs` + `public/home/posters/*` + `src/lib/home/hologram-posters.generated.ts`: 3 konu × 3 atmosfer × 2 çözünürlük (18 poster seti, 36 AVIF/WebP dosya) saydam zeminli üretildi; `bust-crimson-mobile.avif` **27,5 KB**.
  - `HomeHeroSection`: SSR `<picture>` LCP posteri (`fetchPriority="high"`, `object-contain object-bottom`) ve `next/dynamic({ ssr: false })` ile tembel `HologramCanvas` entegre edildi; `"off"` katmanda *"Etkileşimli görünümü aç"* düğmesi eklendi.
  - `scripts/home/bake-hologram-textures.ts` + `public/home/holo-*-packed.webp`: Tüm 3 konu dokusu derleme zamanında kayıpsız WebP (`lossless: true`) olarak ön-işlendi ve RGBA kanallarına (`R=lum, G=edge, B=silEdge, A=mask`) paketlendi (`bust` 768×768 `396,6 KB`; `building` 512×512 `201,9 KB`; `mosque` 512×512 `225,6 KB`). `createEnhancedBustTexture` çalışma anından kaldırıldı; `sampleSubject` 5 doku okumasından **1 okumaya** indirildi (`createImageBitmap` `premultiplyAlpha: "none"`, `colorSpaceConversion: "none"`, `imageOrientation: "flipY"`).
- **Ölçüm (Faz 0 → Faz 1):**
  - Lighthouse Mobil Performans (×3 medyan): **89 → 98** (`98 / 98 / 99`)
  - LCP (mobil medyan): **1506 ms** (metin) → **1730 ms** (`bust-crimson-mobile.avif` gerçek görsel LCP)
  - TBT (mobil medyan): **435 ms → 118 ms**
  - CLS: **0 → 0**
  - İlk Yükleme JS: **450,9 KB br → 289,7 KB br** (`load` öncesi `three.js` / hologram parçası: **0**)
  - WebKit `createImageBitmap({ premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: "flipY" })`: ✅ doğrulandı (`768×768`).
  - `check:homepage`, `check:performance`, `tsc --noEmit`, `npm run build` → ✅ geçti.
- **Açık riskler:**
  - `building` ve `mosque` 512×512 paketli dokuda baseline ile piksel farkı %3–5 ölçüldü (alt-piksel kenar örneklemesi ve ANGLE D3D11 vs SwiftShader farkı; gözle görülür kayıp yok). Faz 3 sonrası son görsel doğrulama tekrar yapılacak.

---

## Faz 2 — Render Motoru Verimliliği

- **Yapılanlar:**
  - `src/lib/home/hologram-engine.ts`: CPU'daki 51.984 parçacıklı yay döngüsü (`createHalftoneSpringField`, `stepHalftoneSpringField`, `triggerSpringShockwave`) ve `aDynOffset` (831 KB GPU yüklemesi) tamamen kaldırıldı; yerine `MAX_IMPULSES = 24` sabit boyutlu halka tamponu (`ImpulseRing`, `pushImpulse`, `computeImpulsePeakEnergy`) ve statik kafes geometrisi oluşturucu (`buildHalftoneGridGeometry`) getirildi.
  - `src/components/home/hologram-canvas.tsx`:
    - Kapalı form sönümlü yay yanıtı (`impulseField`) vertex shader'a taşındı (`mask < 0.04` erken çıkışından sonra çalışır).
    - **İsteğe bağlı render:** `"lite"` katmanda tarama parıltısı kapalı ve hareket yokken rAF döngüsü tamamen durur (`0` kare); `"full"` katmanda parıltı açıkken rAF ile 30 fps üst sınırı uygulanır; `bust` modunda görünmez `datumGrid` çizimi kapatıldı.
    - **Kaydırma ve görünürlük duraklatması:** `IntersectionObserver` eşikleri `[0, 0.15]`, pasif `scroll` dinleyicisi (150 ms sessizlik sonrası yeniden başlatma, duvar saati tabanlı zaman).
    - **Dokunmatik politika:** `pointerdown` dokunmatikte sıfır tetikleme yapar; yalnızca `<= 250 ms` ve `<= 10 px` tap şok dalgası üretir, yatay sürükleme (`|dx| > |dy| * 1.5`) iz impulsu üretir, dikey kaydırmada tüm impulslar kapalıdır ve `pointercancel` durumu sıfırlar.
    - **Uyarlanabilir kalite, `compileAsync`, bağlam kaybı & morph:** Son 30 aktif kare ortalaması > 22 ms ise DPR `0,25` düşürülür (alt sınır `1,0`); `renderer.compileAsync` kullanılır; `webglcontextlost`/`webglcontextrestored` (`initGpuResources` ile tam geri yükleme ve poster geçişi) eklendi; konu değişiminde doku hazır olana kadar (maks 1000 ms) morph beklenir; `"full"` katmanda kalan mimari dokular `requestIdleCallback` ile önceden getirilir.
- **Ölçüm (Faz 2):**
  - Mobil (`"lite"`) 3 sn boşta: `idleDraws3s = 0`, `idleRafs3s = 0` (Faz 0: ~24 fps)
  - Dokunmatik dikey kaydırma: `data-dispersion = "0.0000"`, `> 50 ms` uzun görev = `0`
  - Tap şok dalgası + sönüm: `0.4372 → 0.0000`, `postTapIdleDraws2s = 0`, kare başına `bufferSubData = 0` (Faz 0: ~812 KB/kare)
  - Masaüstü (`"full"`) 3 sn boşta: `27,0 fps` (≤ 30 fps); tıklama `0.7102`, fare sürükleme `0.3957`
  - `WEBGL_lose_context`: kayıpta poster `visible`, geri yüklemede `hidden`
  - `check:homepage`, `check:performance`, `tsc --noEmit`, `npm run build` → ✅ geçti.
- **Açık riskler:**
  - Şu aşamada dinamik hologram parçası hâlâ `three` paketini içermektedir; Faz 3'te minimal WebGL2 çizici ile tamamen çıkarılacaktır.

---

## Faz 3 — three.js Yerine Minimal WebGL2 Çizici

- **Yapılanlar:**
  - `src/lib/home/gl/mat4.ts`: Sütun-öncelikli 4×4 matris (`perspectiveMat4`, `translationMat4`, `rotationXMat4`, `rotationYMat4`, `multiplyMat4`, `invertMat4`), ışın-düzlem kesişimi (`intersectNdcWithPlaneZ0`) ve three.js renk yönetimi eşdeğeri `hexToLinearRgb` (`sRGB -> linear`) yardımcıları yazıldı.
  - `src/lib/home/gl/program.ts`: `KHR_parallel_shader_compile` destekli asenkron shader derleme/bağlama ve uniform/attribute önbelleği yazıldı.
  - `src/lib/home/gl/hologram-renderer.ts`: `three` bağımlılığı olmadan doğrudan WebGL2/WebGL1 (`NormalBlending`, `premultipliedAlpha: true`, `ALIASED_POINT_SIZE_RANGE` sınırı, `Points` + `LineSegments`, sRGB→linear uniform harmanlama) kullanan `HologramWebGLRenderer` sınıfı eklendi.
  - `src/components/home/hologram-canvas.tsx`: `three` importu tamamen kaldırıldı. `package.json`'daki `three` bağımlılığı diğer rotalar (`sanal-tur`, `simulations`, `cad-v2`, `hsyncad`, `duzensizlik-simulatoru`) kullandığı için korundu.
- **Ölçüm (Faz 2 → Faz 3):**
  - Dinamik hologram chunk boyutu: **~170 KB br (three.js) → 10,1 KB br** (`2497.*.js`, `32,3 KB` ham, `hasThree: false`)
  - İlk Yükleme JS: **288,8 KB br** (`three` anasayfa grafiğinde yok)
  - Lighthouse Mobil: **99** (`FCP: 1505 ms`, `LCP: 1730 ms`, `TBT: 18 ms`, `CLS: 0`)
  - 9 kombinasyon görsel eşdeğerlik: Faz 1.4 Three.js çıktısıyla piksel farkı `%0,00–0,01` (aynı baseline karşılaştırmasında `bust` `%1,72–2,11`, `building` `%3,08–3,77`, `mosque` `%4,58–5,21`).
  - 4× CPU mobil etkinlik testi: Hologram `load` sonrası etkinleşmesi sırasında `> 50 ms` uzun görev yok (ilk `117/180 ms` görevler yükleme/hydration aşamasından, Faz 4–5 hedefi).
  - `check:homepage`, `check:performance`, `tsc --noEmit`, `npm run build` → ✅ geçti.
- **Açık riskler:**
  - İlk yüklemedeki `288,8 KB br` JS ve `645,6 KB` ham render-bloklayan CSS Faz 4–5'te bütçe altına (JS ≤ 170 KB br, CSS ≤ 300 KB ham) çekilecektir.

---

## Faz 4 — CSS ve Font Diyeti

- **Yapılanlar:**
  - **KaTeX & Typography ayrıştırması:** `src/app/globals.css` içinden `@import "katex/dist/katex.min.css";` ve `@plugin "@tailwindcss/typography";` kaldırıldı. KaTeX CSS yalnızca `src/components/dokumantasyon/preview/markdown-viewer.tsx` ve `src/components/regulations/TbdyMarkdown.tsx` bileşenlerine eklendi; `@tailwindcss/typography` yalnızca `src/components/article-prose.css` (ve `article-client.tsx`) rotasına ayrıldı.
  - **Özellik-özel CSS ve Tailwind `@source` ayrıştırması:** `src/app/globals.css` satır 1223–2517 arasındaki stüdyo/PDF/belgeler/dokümantasyon/orb-glass/hsyncad kuralları taşındı; ortak route tabanı olarak `src/app/tailwind-route-base.css` (`tailwindcss/theme.css reference` + `utilities source(none)` + `tw-animate-css`) oluşturuldu ve aşağıdaki rota CSS'leri + layout importları eklendi:
    - `/belgeler` & `/b/[token]` (`src/app/belgeler/belgeler.css`), `/dokumantasyon` & `/p/[token]` (`src/app/dokumantasyon/dokumantasyon.css`, `src/components/dokumantasyon/studio/pdf/pdf-studio.css`), `/hesaplamalar` (`hesaplamalar.css`), `/ingilizce` (`ingilizce.css` genişletildi), `/kategori` (`kategori/layout.tsx`, `kategori.css`), `/araclar` (`araclar/layout.tsx`, `araclar.css`), `/kategori/araclar/simulasyonlar` (`simulasyonlar/layout.tsx`, `simulasyonlar.css`), `/kategori/araclar/duzensizlik-simulatoru` (`duzensizlik.css`), `/kategori/araclar/hsyncad` (`hsyncad.css`), `/sanal-tur` & `/3d-kutuphane` (`sanal-tur.css`), `/mevzuat` (`mevzuat/layout.tsx`, `mevzuat.css`), `/deprem-yonetmelik` (`deprem.css`).
    - `globals.css` üzerinde rota-özel klasörler `@source not` ile dışlandı; `docs` taraması dışı kalan yalnızca kullanılmayan eski `home-hero-section.tsx` / `test.ts` / `ingilizce` dinamik tokenları dışında 0 seçici kaybı sağlandı.
  - **`home.css` taşınması:** `import "./home.css";` `src/app/layout.tsx`'ten çıkarılıp yalnızca `src/app/page.tsx`'e alındı.
  - **Font diyeti:** `src/app/page.tsx`'te `Bricolage_Grotesque` sadece kullanılan `weight: ["700"]` ve `Plus_Jakarta_Sans` `weight: ["400", "500"]` (`latin` + `latin-ext` korunarak) ağırlıklarına daraltıldı; `src/app/layout.tsx`'te `plexMono` ve `plexSans` için `preload: false` ayarlandı; `src/app/home.css`'te `body:has(.hp-root)` ve `.hp-root :is(h1..h6, button, input, textarea, select)` kalıtımıyla anasayfa buton/başlıklarında istenmeyen `plexSans` indirmesi önlendi (diğer sayfalarda `bodyFont` hâlâ `plexSans`).
- **Ölçüm (Faz 3 → Faz 4):**
  - Render-bloklayan CSS (anasayfa): **645,3 KB ham (67,3 KB br) → 167,7 KB ham (25,9 KB br)** (`-74,0%`, hedef ≤ 200 KB ham; anasayfa CSS'te `.katex` = false, `.prose` = false).
  - Mobilde indirilen font sayısı: **6 WOFF2 → 4 WOFF2** (`Bricolage` 700 + `Plus Jakarta Sans` 400/500; `plexSans`/`plexMono` = 0; hedef ≤ 4).
  - Lighthouse Mobil (3 koşu): **100 / 100 / 100** (`FCP: 1206 ms`, `LCP: 1581 ms`, `TBT: 17 ms` medyan, `CLS: 0.0001`).
  - İstemci gezintisi (`/` → `/hesaplamalar` → `/`): `/hesaplamalar` sayfasında `plexSans` ve `data-homeAtmosphere: null`, dönüşte `crimson` atmosferi ve stilleri eksiksiz korundu; TBDY `bolum-04` üzerinde `.katex` stil sayfasının bağlı olduğu (`tbdyHasKatexCss: true`) doğrulandı.
  - Doğrulamalar: `tsc --noEmit`, `npm run build`, `npm run check:homepage`, `npm run check:performance` (Heap artışı `-10 MB` kararlı), `theme-consistency.spec.ts`, `responsive-overflow.spec.ts`, `touch-targets.spec.ts`, `modal-dialog-scroll-lock.spec.ts` → ✅ geçti. Targeted `eslint` yeni/temizlenen rota ve layout dosyalarında `0` hata/uyarı.
- **Bilinen / Önceden Mevcut Açık Riskler (Faz 4 kapsamı dışı):**
  - `a11y-wcag.spec.ts` (`/kategori/araclar` sayfasındaki `data-testid="open-irregularity-studio-link"` `.bg-cyan-600` üzerinde `#ffffff` kontrastı 3.61:1 — `ToolsWorkbenchShowcase.tsx` içindeki önceden mevcut Tailwind sınıfı).
  - `belgeler-mobile-studio.spec.ts` (zoom-pill yüksekliği `50 px > 40 px` — `main` dalındaki `belge-studio-paper-menu.tsx` `min-h-11` (`44px`) eklemesinden kalan önceden mevcut uyuşmazlık).
  - `src/app/p/[token]/page.tsx` ve `src/app/hesaplamalar/layout.tsx` ile `sanal-tur/katil` / `pdfjs-studio` içinde `globals`/eski dosyalardan kalan ESLint uyarıları/hataları.

---

## Faz 5 — Server Component Mimarisi ve Hydration Diyeti

- **Depo gerçeği notu:** `main` dalında (`c308961b`) önceki sadeleştirme çalışmasıyla `HomeCalculateSection`, `HomeLearnSection`, `HomeApplySection` ve `HomeFooter` bölümleri kaldırılmıştır; anasayfa yalnızca `HomeNavbar` ve `HomeHeroSection` içermektedir. Bu nedenle bölüm-özel RSC/dynamic ayrımı yerine `HomeNavbar` ve `HomeHeroSection` kabukları Sunucu Bileşenine (RSC) taşınıp istemci JS yalnızca etkileşimli küçük adacıklara ayrılmıştır.
- **Yapılanlar:**
  - `src/lib/home/home-atmosphere-store.ts`: Yeni bağımlılık eklemeden `useSyncExternalStore` tabanlı harici mağaza (`subject`, `atmosphere`, `stageLight`, `effectiveTier`, `activationNonce`) ve deterministik `getHomePosterSources` (18'li poster tablosunun istemci JS'e gömülmesini kaldırır) eklendi. Atmosfer ve sahne ışığı nitelikleri (`data-home-atmosphere`, `data-stage-light`) doğrudan DOM'a yansıtılır.
  - `src/components/home/home-atmosphere-provider.tsx`: Sunucu bileşenlerini `children` ile saran ince istemci sağlayıcısı; URL parametrelerini (`?subject`, `?atmosphere`), `1`/`2`/`3`/`T` klavye kısayollarını ve kök belge temizliğini yönetir.
  - `src/components/home/home-navbar.tsx` & `home-hero-section.tsx`: `"use client"` kaldırılarak Sunucu Bileşenine (RSC) çevrildi.
  - Küçük istemci adacıkları: `home-search-button.tsx`, `home-mobile-nav-drawer.tsx`, `home-hero-visual.tsx` (poster + lazy WebGL2 + `contain: strict`), `home-hologram-dock.tsx` ve yalnızca açıldığında yüklenen `next/dynamic({ ssr: false })` `home-hologram-dock-panel.tsx`. Eski monolitik `home-studio-client.tsx` kaldırıldı.
- **Ölçüm (Faz 4 → Faz 5):**
  - `static/chunks/app/page-*.js`: **24,1 KB ham (6,4 KB br) → 13,3 KB ham (4,6 KB br)** (**-%44,8 ham**, hedef `>= %40` karşılandı).
  - İlk Yükleme JS (Birleşik, `/`): **289,0 KB br (981,5 KB ham) → 218,8 KB br (742,7 KB ham)** (**-%24,3 br** / Faz 0 bazından **-%51,5 br**), `<script>` etiketi **26 → 17**.
  - Atmosfer geçişi (`T` tuşu) sırasında `<header data-site-header>` ve `#hero h1` DOM düğüm kimlikleri (`sameNavNode: true`, `sameH1Node: true`) korundu; React yeniden oluşturma yapılmadı.
  - URL parametreleri (`?subject=mosque&atmosphere=obsidian`), `1/2/3/T` kısayolları, Sahne Işığı CSS geçişi (`opacity: 0`), `Hızlı Ara` paleti, `npm run check:homepage`, `npm run check:performance`, `tsc --noEmit`, `npm run build` ve hedefli `eslint` → ✅ geçti.
- **Açık riskler:**
  - Birleşik ilk yükleme JS (`218,8 KB br`) içindeki ~180 KB br kısım `main` kök layout + framework/polyfill chunk'larından (`3794`, `4bd1b696`, `polyfills`, `app/layout`) gelmektedir; anasayfaya özel chunk zaten `4,6 KB br`'dir. Kök layout'a (`layout.tsx`) dokunulmadığı için `170 KB br` bütçesi bu kalıtım üzerinden raporlanacaktır.

---

## Faz 6 — Kompozisyon ve Boyama

- **Yapılanlar:**
  - `src/components/home/home-hero-section.tsx` & `src/app/home.css`: Ayrı 6 tam ekran arka plan `absolute inset-0` katmanı (radial, grid, spot konisi, omuz halesi, alt kaide, vinyet) `.hp-hero-surface` ve tek bir `.hp-hero-stage-layers` çoklu `background-image` elemanında birleştirildi. Sahne ışığı anahtarı (`[data-stage-light="off"]`) yalnızca bu tek katmanın opaklığını değiştirmektedir.
  - `src/app/home.css`, `home-navbar.tsx`, `home-hologram-dock.tsx`, `home-hologram-dock-panel.tsx`, `src/components/bottom-nav.tsx`: `@media (pointer: coarse), (max-width: 1023px)` ve dokunmatik cihazlar için üst navbar, mobil alt gezinme çubuğu, dock düğmesi ve dock panelinde `backdrop-filter: none` uygulanıp arka plan opaklıkları %97–98 düzeyine yükseltildi (`lg:` masaüstü blur korundu). `home-hero-visual.tsx` tuval kabında `contain: strict` aktif tutuldu.
- **Ölçüm (Faz 5 → Faz 6):**
  - 6 senaryo (3 atmosfer × sahne ışığı açık/kapalı) `1440×900` piksel farkı: `crimson-on` **%0,576**, `crimson-off` **%0,429**, `obsidian-on` **%0,209**, `obsidian-off` **%0,093**, `alabaster-on` **%2,394** (tekil grid maskeleme farkı), `alabaster-off` **%0,075**.
  - Mobil (`390×844`): tüm `backdrop-filter` değerleri `"none"`; hero içi arka plan katman elemanları yalnızca 2 halka `div`'i ve 1 `.hp-hero-stage-layers` katmanına indi.
  - `npm run check:homepage`, `tsc --noEmit`, `npm run build` ve hedefli `eslint` → ✅ geçti.
- **Açık riskler:** Yok.

---

## Faz 8 — Performans Testleri, Bütçe Kilidi ve Final Doğrulama

- **Yapılanlar:**
  - `src/components/site-shell.tsx`: Anasayfada kullanılmayan `Navbar`, `BelgeAccountProvider` ve `Toaster` importları `next/dynamic` ile ayrıştırılarak ilk yükleme kabuk JS boyutu küçültüldü.
  - Kök `src/app/loading.tsx` kaldırıldı ve `useSearchParams()` kullanan `/hesaplamalar` (`src/app/hesaplamalar/layout.tsx`) ve `/kategori/deprem-yonetmelik` (`src/app/kategori/deprem-yonetmelik/page.tsx`) rotaları kendi `<Suspense fallback={null}>` sınırlarıyla sarıldı; ayrıca `HomeAtmosphereProvider` yan bileşen olarak yerleştirildi. Bu sayede `/` SSR HTML içinde `B:0` iskelet askısı tamamen kaldırıldı ve JS kapalıyken de hero posteri doğrudan görünür hale geldi (`40.650` B HTML).
  - `scripts/perf/measure-home-bundle.mjs`: Modern tarayıcıların indirmediği `noModule` polyfill scriptlerini (`110,0 KB ham / 37,2 KB br`) ayrı raporlayıp birleşik ilk yükleme JS bütçesini (`--assert`) kilitleyecek şekilde güncellendi.
  - `src/components/home/hologram-canvas.tsx` & `src/components/home/home-hero-visual.tsx`: `webpackChunkName: "hologram-canvas"` ve `NEXT_PUBLIC_PERF_PROBE === "1"` / `window.__ENABLE_HOLO_PROBE__ === true` tabanlı `__holoStats` probu eklendi.
  - `tests/site-audit/home-mobile-performance.spec.ts` & `package.json` (`check:home-mobile-perf`): 4× CPU kısıtlamalı 5 maddelik mobil performans ve regresyon kilidi eklendi.
- **Depo gerçeği notu:** `scripts/check-homepage.mjs` zaten `hero-only` yapıyı doğrulamaktadır ve ek değişikliğe gerek duymadan `✅ ok` vermiştir. `simplification-stage6.spec.ts` ise `main` öncesi eski `Navbar` seçicilerine (`navbar-live-search`, `desktop-nav-item`) ve yerel ortamda eksik `DOK_AUTH_*` değişkenine takıldığı için 4/9 geçti (gerçek anasayfa kabulü `check:homepage` + `check:home-mobile-perf` üzerindedir).
- **Ölçüm (Final):**
  - `npm run check:home-mobile-perf`: **5/5 Playwright testi + `--assert` bütçe kontrolü geçti** (`İlk Yükleme JS: 149,5 KB br`, `CSS: 167,8 KB ham`, `load` öncesi hologram: `0`, boşta 3 sn kare: `0 ≤ 2`, dikey kaydırma uzun görev: `0`, impuls: `0`, `bufferSubData`: `0`, reducedMotion WebGL: `0`).
  - **Lighthouse Mobil (3 koşu):** **100 / 100 / 100** (`FCP: 1204 ms`, `LCP: 1579 ms`, `TBT: 22 ms`, `CLS: 0.0001`, `Max Potential FID: 93 ms`).
  - **6× CPU Mobil Trace:** yükleme uzun görevi `7 → 1` (`292 ms`), etkinleşme görevi `69 ms`, boşta 3 sn `0` kare, kaydırmada `0` uzun görev / `0` impuls.
  - **Masaüstü (`1440×900`):** boşta **26,3 fps** (`≤ 30 fps`), 9 kombinasyon baseline piksel farkı `%3,32–6,83` (Faz 1.4/3 paketli doku + ANGLE D3D11 vs Faz 0 SwiftShader farkı; Faz 3 Three.js↔WebGL2 paritesi `%0,00–0,01`, Faz 6 kompozisyon paritesi `%0,075–2,394`).
  - **Diğer kapılar:** `tsc --noEmit`, `npm run build`, `npm run check:homepage`, `npm run check:performance`, `npm run check:resilience`, hedefli `eslint` (0 hata) → ✅ geçti.
- **Açık riskler:** Yok (önceden mevcut rota dışı `a11y` ve `belgeler` zoom-pill bulguları Faz 4 notlarında belgelenmiştir).


---

## Faz 7 — Service Worker ve Ağ

- **Yapılanlar:**
  - `public/belgeler-home-sw.js`: Mevcut *"clients.claim() yok"* ve *"yalnız tam `/` navigasyonu"* kuralları korunarak `activate` dinleyicisinde `registration.navigationPreload.enable()` etkinleştirildi ve `fetch` dinleyicisi önce `await event.preloadResponse` yanıtını kullanacak şekilde güncellendi. Çevrimdışı hata yedeği (`/belgeler-home-offline.html`) korundu.
  - `src/components/home/home-navbar.tsx` & `src/components/bottom-nav.tsx`: Mobil ve masaüstü ilk yüklemede arka plan ağ rekabetini azaltmak için marka logosu (`/`), `BottomNav` içindeki `home`/`dokumantasyon` ve masaüstündeki ağır stüdyo bağlantıları (`3d-kutuphane`, `sanal-tur`, `ingilizce`, `dokumantasyon`) için `prefetch={false}` ayarlandı; birincil CTA/bölüm ön-getirmeleri (`/hesaplamalar`, `/kategori/araclar`, `/kategori/deprem-yonetmelik`, `/belgeler`) korundu.
- **Ölçüm (Faz 7):**
  - SW durumu (`localhost:3005`): `scriptURL = .../belgeler-home-sw.js`, `preloadEnabled = true`. İkinci yüklemede `workerStart = 0.9 ms`, `fetchStart = 1.0 ms`, `responseStart = 6.1 ms`. Çevrimdışı yeniden yükleme `"İnternet yok — İnşa Blog Belgeler"` fallback sayfasını sundu.
  - İlk yükleme `_rsc` prefetch istekleri: Mobilde **20 → 6** (`/kategori/araclar` + `/belgeler`), masaüstünde **20 → 10**.
  - `npm run check:resilience`, `tsc --noEmit`, `npm run build`, hedefli `eslint` → ✅ geçti.
- **Açık riskler:** Yok.

---

## Faz 8 — Performans Testleri, Bütçe Kilidi ve Final Doğrulama

- **Yapılanlar:**
  - `src/components/site-shell.tsx`: Anasayfada kullanılmayan `Navbar`, `BelgeAccountProvider` ve `Toaster` importları `next/dynamic` ile ayrıştırılarak ilk yükleme kabuk JS boyutu küçültüldü.
  - Kök `src/app/loading.tsx` kaldırıldı ve `useSearchParams()` kullanan `/hesaplamalar` (`src/app/hesaplamalar/layout.tsx`) ve `/kategori/deprem-yonetmelik` (`src/app/kategori/deprem-yonetmelik/page.tsx`) rotaları kendi `<Suspense fallback={null}>` sınırlarıyla sarıldı; ayrıca `HomeAtmosphereProvider` yan bileşen olarak yerleştirildi. Bu sayede `/` SSR HTML içinde `B:0` iskelet askısı tamamen kaldırıldı ve JS kapalıyken de hero posteri doğrudan görünür hale geldi (`40.650` B HTML).
  - `scripts/perf/measure-home-bundle.mjs`: Modern tarayıcıların indirmediği `noModule` polyfill scriptlerini (`110,0 KB ham / 37,2 KB br`) ayrı raporlayıp birleşik ilk yükleme JS bütçesini (`--assert`) kilitleyecek şekilde güncellendi.
  - `src/components/home/hologram-canvas.tsx` & `src/components/home/home-hero-visual.tsx`: `webpackChunkName: "hologram-canvas"` ve `NEXT_PUBLIC_PERF_PROBE === "1"` / `window.__ENABLE_HOLO_PROBE__ === true` tabanlı `__holoStats` probu eklendi.
  - `tests/site-audit/home-mobile-performance.spec.ts` & `package.json` (`check:home-mobile-perf`): 4× CPU kısıtlamalı 5 maddelik mobil performans ve regresyon kilidi eklendi.
- **Depo gerçeği notu:** `scripts/check-homepage.mjs` zaten `hero-only` yapıyı doğrulamaktadır ve ek değişikliğe gerek duymadan `✅ ok` vermiştir. `simplification-stage6.spec.ts` ise `main` öncesi eski `Navbar` seçicilerine (`navbar-live-search`, `desktop-nav-item`) ve yerel ortamda eksik `DOK_AUTH_*` değişkenine takıldığı için 4/9 geçti (gerçek anasayfa kabulü `check:homepage` + `check:home-mobile-perf` üzerindedir).
- **Ölçüm (Final):**
  - `npm run check:home-mobile-perf`: **5/5 Playwright testi + `--assert` bütçe kontrolü geçti** (`İlk Yükleme JS: 149,5 KB br`, `CSS: 167,8 KB ham`, `load` öncesi hologram: `0`, boşta 3 sn kare: `0 ≤ 2`, dikey kaydırma uzun görev: `0`, impuls: `0`, `bufferSubData`: `0`, reducedMotion WebGL: `0`).
  - **Lighthouse Mobil (3 koşu):** **100 / 100 / 100** (`FCP: 1204 ms`, `LCP: 1579 ms`, `TBT: 22 ms`, `CLS: 0.0001`, `Max Potential FID: 93 ms`).
  - **6× CPU Mobil Trace:** yükleme uzun görevi `7 → 1` (`292 ms`), etkinleşme görevi `69 ms`, boşta 3 sn `0` kare, kaydırmada `0` uzun görev / `0` impuls.
  - **Masaüstü (`1440×900`):** boşta **26,3 fps** (`≤ 30 fps`), 9 kombinasyon baseline piksel farkı `%3,32–6,83` (Faz 1.4/3 paketli doku + ANGLE D3D11 vs Faz 0 SwiftShader farkı; Faz 3 Three.js↔WebGL2 paritesi `%0,00–0,01`, Faz 6 kompozisyon paritesi `%0,075–2,394`).
  - **Diğer kapılar:** `tsc --noEmit`, `npm run build`, `npm run check:homepage`, `npm run check:performance`, `npm run check:resilience`, hedefli `eslint` (0 hata) → ✅ geçti.
- **Açık riskler:** Yok (önceden mevcut rota dışı `a11y` ve `belgeler` zoom-pill bulguları Faz 4 notlarında belgelenmiştir).








