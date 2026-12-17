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
