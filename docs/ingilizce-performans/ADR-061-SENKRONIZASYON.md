# ADR-061 Kaynak Senkronizasyonu — `smitelagwar/english` → `/ingilizce`

Bu belge, İkinci Beyin'deki **ADR-061** kurallarına göre `smitelagwar/english`
deposundaki AI Studio sürümünün portalın `/ingilizce` rotasına nasıl taşındığını
kayda geçirir.

## Kaynak ve kapsam

- **Kaynak depo:** `https://github.com/smitelagwar/english` (AI Studio kaynak deposu)
- **Hedef:** `https://muhendislik-site.vercel.app/ingilizce` (`smitelagwar/muhendislik-site`, `main`)
- **Önceki senkronizasyon:** `5c82ed1` — *feat(ingilizce): add live word network and breadcrumb navigation*
- **Bu senkronizasyon:** `6eeeeb4` — *feat(ingilizce): add touch-origin point based portal transition*

Aktarılan kaynak commit'leri (aradaki iki commit de dâhil):

| Kaynak commit | İçerik |
|---|---|
| `625938e` | `feat(settings): add categorical settings architecture and PWA support` |
| `9bfee65` | `feat(ingilizce): enhance audio quiz UI and card interactivity` |
| `6eeeeb4` | `feat(ingilizce): add touch-origin point based portal transition` |

Toplam delta: **59 dosya** (16 yeni kaynak dosyası, 3 yeni varlık grubu, ~13.7k satır).

## Portal adaptörü (ADR-061 madde 2)

| Kaynak yapı | Portal karşılığı |
|---|---|
| `src/index.css` (token + sınıflar) | `src/app/ingilizce/ingilizce.css` içinde `.ingilizce-scope` ve `.dark .ingilizce-scope` kapsamına izole edildi; `@import "tailwindcss"`, `@custom-variant`, `@font-face`, `@theme inline` ve `@layer base` düşürüldü |
| `src/assets/images/card_metal_*.jpg` (Vite içe aktarımı) | `public/ingilizce/assets/*.jpg` olarak taşındı; bileşenler statik yol kullanır (Next.js build hattı ve `tsc` uyumu) |
| `vite.config.ts` PWA `navigateFallbackDenylist` + `piper-wasm-runtime-v2` | `public/ingilizce-sw.js` içinde `piper-wasm-runtime-v2` önbelleği + `piper-wasm-runtime-v1` temizliği |
| `index.html` tema renkleri (`#09090b` / `#f7f7f5`) | `src/app/ingilizce/layout.tsx` `viewport.themeColor` ve `english-app.tsx` `theme-color` meta güncellemesi |
| Vite `motion/react` | Portal zaten `motion@12.43.0` kullanıyor; kaynakla aynı motor |

## Korunan portal uyarlamaları

Portalın kanıtlanmış performans ve bütünleşme uyarlamaları kaynak delta'sı
üzerine yeniden uygulandı:

- **Piper worker hattı** (`piper-worker-client`, `piper-queue`, `piper.worker`): ses üretimi
  ana iş parçacığından Web Worker'a taşınır; `speech.ts` kuyruk üzerinden sentezler.
- **`next-themes` çift yönlü tema eşitlemesi** (`setNextThemeRef`): portal üst çubuğu ile
  `/ingilizce` ayarı birbirini yansıtır.
- **`/ingilizce-sw.js` kaydı** yalnız üretim ortamında, `/ingilizce` kapsamıyla.
- **Sessiz kartta gereksiz Piper işi yok**: kaynak delta'sındaki "TR anlamı + örnek cümle"
  ön-yükleme çağrıları, ölçülmüş performans planı gereği (bkz. `PLAN.md`) korunmadı;
  ön-yükleme yalnız gerçekten okunacak adımı hedefler ve `AbortSignal` ile iptal edilir.
- **Depo kapsamı**: metin dosyaları `src/lib/ingilizce`, `src/components/ingilizce`,
  `src/app/ingilizce` ve `tests/ingilizce` ile sınırlıdır; ana portal rotaları değişmedi.

## Portal uyarlaması olarak yapılan kaynak düzeltmeleri

Kaynak kod React Compiler lint kurallarına uymuyordu; davranış değiştirmeden şu
düzeltmeler yapıldı:

- `shopify-portal-transition.tsx`, `use-sentence-range-drag.ts`,
  `welcome-stack-reveal.tsx`, `word-lookup-popover.tsx`: "en son değer" ref'leri
  render sırasında değil, etki sonrası yazılır.
- `welcome-stack-reveal.tsx`: kart genişliği ref yerine state'e taşındı (render içinde
  ref okuması kaldırıldı).
- `fresh-start-loader.tsx`: montaj zaman damgası render yerine etki içinde alınır.
- `settings-sheet.tsx`: sıfırlama onayı route değişiminden etkiye değil, gezinme
  çağrısına taşındı.
- `audio-quiz-screen.tsx` / `speech.ts`: `prefetchSpeech(text, accent, partOfSpeech, rate, signal)`
  imzası; çağrı yerlerinde hız ve iptak sinyali birlikte geçirilir.

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| `npx tsx --test tests/ingilizce/engine.test.ts` | **51/51 geçti** (kaynak 50 + portal "cooperative context indexing" testi) |
| `npx tsc -p tsconfig.next.json --noEmit` | Temiz |
| `npx eslint src/components/ingilizce src/lib/ingilizce src/app/ingilizce tests/ingilizce/engine.test.ts` | 0 hata, 1 bilinçli uyarı (yerel `<img>` dokusu) |
| `npm run build` | Üretim derlemesi |

## Canlı doğrulama

Yayın sonrası `https://muhendislik-site.vercel.app/ingilizce` üzerinde:

1. Giriş ekranı: 3B metalik kart yelpazesi, sağa/sola kaydırma, `↓` ile giriş.
2. Portal geçişi: basılan noktadan açılan organik genişleme (WebGL + Canvas yedeği).
3. Ayarlar: kategorik gezinme (`Ayarlar → Çalışma / Ses / Dinleme / Veri`).
4. Duy ve Seç: sesli quiz, 4 seçenek, tek dokunuşla "Bilmediklerime ekle".
5. Çevrimdışı: Piper sesi kurulu profilde kart sesleri ve quiz üretir.
