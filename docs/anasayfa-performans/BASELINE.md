# Anasayfa Mobil Performans — Ölçüm Tabanı (Faz 0 Baseline)

> **Tarih:** 2026-12-18
> **Taban commit:** `c308961b` (`main` — hero-only tek ekran anasayfa)
> **Çalışma dalı:** `perf/anasayfa-mobil`
> **Ölçüm ortamı:** Yerel üretim sunucusu (`next build --webpack` + `npx next start -p 3005`)

---

## 1. Bölüm 3 Kabul Kriterlerine Göre Baseline Değerleri

| Metrik | Hedef | Kabul edilebilir | Baseline (Mevcut) | Durum |
|---|---|---|---|---|
| Lighthouse Performans (mobil, ×3 medyan) | ≥ 95 | ≥ 90 | **89** (84 / 89 / 90) | ❌ Kaldı |
| LCP (lab, mobil, ×3 medyan) | ≤ 1,8 sn | ≤ 2,5 sn | **1506 ms** (metin arama düğmesi; poster yok, hologram ölçülmüyor) | ⚠️ Görsel LCP yok |
| TBT (lab, mobil, ×3 medyan) | ≤ 100 ms | ≤ 200 ms | **435 ms** (612 / 435 / 400 ms) | ❌ Kaldı |
| CLS | ≤ 0,02 | ≤ 0,05 | **0** | ✅ |
| INP / Max Potential FID (lab) | ≤ 150 ms | ≤ 200 ms | Max Potential FID: **432 ms**; kaydırmada şok dalgası (`0.8767`) | ❌ Riskli |
| İlk yükleme JS (anasayfa, br) | ≤ 130 KB | ≤ 170 KB | **450,9 KB br** (`1669,9 KB` ham, 27 `<script>`) | ❌ Kaldı (2,65×) |
| three.js / hologram parçası | `load` öncesi yok | — | **İlk HTML'de 4 parça** (`bd904a5c` 84,7 KB br + `b536a0f1` 71,5 KB br + `app/page` 14,6 KB br) | ❌ Kritik yolda |
| Render-bloklayan CSS (anasayfa, ham) | ≤ 200 KB | ≤ 300 KB | **645,3 KB ham** (`67,3 KB` br, 4 dosya) | ❌ Kaldı (2,15×) |
| Font ağ isteği / preload | ≤ 3 | ≤ 4 | HTML `<link rel="preload" as="font">`: **0**; ağda indirilen WOFF2: **6** | ⚠️ |
| Boştayken hologram kare sayısı (3 sn) | **0** | ≤ 2 | Kodda donanım WebGL'de **~24 fps** (`setTimeout(42)+rAF`); headless SwiftShader `afterDraw` `setTimeout(120)` ile sürekli döngü | ❌ Sürekli çizim |
| Hero dokunmatik kaydırmada şok dalgası / uzun görev | 0 | 0 | Kaydırma başlangıcında şok dalgası tetikleniyor (`data-dispersion="0.8767"`) | ❌ Kaldı |
| Yükleme uzun görevleri (6× CPU mobil) | ≤ 50 ms | ≤ 100 ms | 7 adet >50 ms uzun görev: `57, 85, 326, 77, 166, 269, 362 ms` (toplam ~1342 ms) | ❌ Kaldı |
| Lighthouse Accessibility | — | — | **100** | ✅ |

---

## 2. Paket Dağılımı (`.data/home-bundle.json`)

- **HTML boyutu:** `45.631` bayt (`27` `<script>` etiketi, `4` CSS dosyası)
- **İlk Yükleme JS Toplamı:** `1.669,9 KB` ham / `450,9 KB` brotli
  - `static/chunks/bd904a5c-40195d248da9774e.js` (three.js): `348,9 KB` ham / `84,7 KB` br
  - `static/chunks/b536a0f1-e06f7e033918bdfc.js` (three.js): `325,7 KB` ham / `71,5 KB` br
  - `static/chunks/3794-2b9927d1ac7b6f51.js`: `236,7 KB` ham / `58,2 KB` br
  - `static/chunks/4bd1b696-8cd12253b448cc13.js`: `199,0 KB` ham / `58,4 KB` br
  - `static/chunks/polyfills-42372ed130431b0a.js`: `110,0 KB` ham / `37,2 KB` br
  - `static/chunks/5780-f8ac976398134e88.js`: `106,1 KB` ham / `27,9 KB` br
  - `static/chunks/app/page-9013f440e5ddef82.js`: `44,4 KB` ham / `14,6 KB` br

---

## 3. CSS Bileşimi (`.data/css-breakdown.json`)

En büyük global CSS (`static/css/d2f94f3ef3c59151.css`, `641.753` bayt / `626,7 KB` ham, `64,3 KB` br; Lighthouse'da **904 ms** render-blocking):

| Kategori | Kural Sayısı | Ham Boyut (KB) | Pay (%) |
|---|---:|---:|---:|
| `tailwind-and-base` (tüm `src/` `@source` + belge/dok/hsyncad/cad içerikleri) | 6.373 | 512,8 | 81,83% |
| `katex` | 228 | 17,8 | 2,84% |
| `prose` (`@tailwindcss/typography`) | 101 | 16,9 | 2,70% |
| `katex-font-face` | 20 | 5,9 | 0,94% |
| `tailwind-property` | 93 | 5,9 | 0,93% |
| `belge` | 43 | 4,7 | 0,75% |
| `keyframes` | 30 | 4,2 | 0,67% |

Ek anasayfa CSS dosyaları:
- `6427272c614de0a5.css`: `8.866 B` (Bricolage / Plus Jakarta Sans `@font-face`)
- `b8662e105b52b032.css`: `8.579 B` (`home.css`)
- `f6b7a1488b9f00d9.css`: `1.637 B` (IBM Plex `@font-face`)

---

## 4. Lighthouse & DevTools İz Özeti

- **Lighthouse Ana İş Parçacığı Dağılımı:** `scriptEvaluation` **1479 ms**, `other` **387 ms**, `styleLayout` **176 ms**, `scriptParseCompile` **80 ms**, `parseHTML` **41 ms**.
- **Lighthouse En Ağır JS Çalıştırma:** `3794-*.js` (`791 ms`), `page-*.js` (`576 ms`), `webpack-*.js` (`134 ms`), `bd904a5c-*.js` (`79 ms`).
- **Ağ (`trace-home-summary.json`):** `58` toplam istek, `6` WOFF2 font dosyası, `10` Next.js prefetch isteği (`/?_rsc=...`, `/kategori/araclar`, `/belgeler`, `/dokumantasyon`).
- **Görsel referanslar:** `.data/baseline-screenshots/` altında 3 konu × 3 atmosfer (9 masaüstü 1440×900) ve `mobile-bust-crimson.png` (390×844) kaydedildi.

---

## 5. Faz 0 Doğrulama Kapıları

- `npm run build` → ✅ Geçti (692 statik sayfa, `/` `○ Static`)
- `npx tsc -p tsconfig.next.json --noEmit` → ✅ Geçti (`exit 0`)
- `npm run check:homepage` → ✅ Geçti (`11/11` senaryo ve etkileşim kontrolü)
- `SITE_PERF_URL=http://127.0.0.1:3005 npm run check:performance` → ✅ Geçti (tüm rotalar ve uzun oturum bellek kontrolü)
- `npm run lint` → ⚠️ Repo genelinde önceden var olan hatalar nedeniyle `exit 1` (`685 error`, `922 warning`; dokunulan dosyalarda 0 hata kuralı uygulanacak).
