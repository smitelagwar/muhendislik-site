# ADR-061 Kaynak Senkronizasyonu — `smitelagwar/english` → `/ingilizce` (15 Aralık 2026)

- **Kaynak:** `smitelagwar/english@e621dae` — *fix(ui): improve toast styling and optimize word network preview rendering*
- **Önceki kaynak:** `ef26267` — *feat(grammar): expand mastery workshop and grammar labs*
- **Hedef taban:** `origin/main@2ac8030e` (temiz main worktree; aktif `internal-*` dalına dokunulmadı)
- **Portal değişikliği:** 21 değişen + 28 yeni dosya
- **Yayın commit'leri:** `1e347b15` (ana senkronizasyon) → `588a3c88` (kaynak toast stili eşlemesi)

## Kaynak delta içeriği

Kaynakta iki yeni commit var (`a39727f` + `e621dae`); portal açısından gerçek delta
28 yeni dosya ve 21 değişen dosyadır.

| Alan | Değişiklik |
|---|---|
| Çevrimdışı ses tanıma | `whisper-stt.worker.ts`, `offline-stt.ts`, `pronunciation-evaluator.ts` — Transformers.js tabanlı Whisper (tiny/base.en), WebGPU→WASM düşüşü, 16 kHz DSP, telaffuz puanlama |
| İnteraktif gramer laboratuvarları | `grammar-interactive-labs.tsx`, `lab-sentence-mutator.tsx`, `lab-sentence-xray.tsx`, `lab-tense-timeline.tsx`, `lab-turkish-hunter.tsx`, `lab-voice-reflex.tsx`, `lab-ui-primitives.tsx` + 5 lib modülü |
| Dinleme anlama | `listening-comprehension-view.tsx`, `listening-comprehension.ts`, `listening-comprehension-data.ts` |
| Telaffuz stüdyosu | `grammar-speak-context.tsx`, `grammar-speak-modal.tsx` (mikrofon → çevrimdışı Whisper → kelime kelime analiz) |
| Sözlük işçisi | `lexicon.worker.ts` — sözlük indeksini Web Worker'da kurar |
| Kaynak düzeltmeleri | Toast stili (`bg-card/95`), kelime ağı önizleme optimizasyonu, mobilde `backdrop-filter` kaldırma (CSS), `warmPhraseIndex` ön ısıtma |

Kaynak `src/App.tsx` içindeki toast stili portalın karşılığı olan `src/components/site-shell.tsx`
`isEnglishStudio` dalına birebir taşındı: mobilde opak yüzey (`bg-card/95`), masaüstünde
`md:backdrop-blur-xl` (`588a3c88`).

## Portal koruma adaptörleri (korundu)

- **Satır sonu disiplini:** portal deposunda dosya başına CRLF/LF karışıktır; birleştirme LF
  uzayında yapıldı, sonuç her dosyanın kendi desenine geri çevrildi. Aksi hâlde 3-yönlü
  birleştirme tüm dosyayı çelişki olarak işaretlerdi.
- **Hydration güvenli URL okuması:** `useSyncExternalStore` tabanlı arama parametresi okuması korundu.
- **`entryPhaseOverride` deseni:** kaynak `setEntryPhase` state'ini kullandı; portalın türetilmiş
  faz mantığı korundu, kaynağın `welcomeSettled` davranışı buna eklendi.
- **Tema eşitlemesi:** `next-themes` çift yönlü senkronizasyon (`setNextThemeRef`) ve portal
  üst çubuğu teması ile `/ingilizce` ayarı senkron kaldı.
- **Servis çalışanı:** `/ingilizce-sw.js` yalnız üretimde, `/ingilizce` kapsamıyla kaydedilir.
- **Piper worker hattı:** `piper-queue` / `piper-worker-client` / `piper.worker` portala özeldir,
  kaynakta yoktur; korundu.
- **Statik varlık yolları:** `src/assets/images/*.jpg` → `public/ingilizce/assets/*.jpg`.
- **CSS kapsam izolasyonu:** `src/index.css` → `src/app/ingilizce/ingilizce.css`; dönüşüm
  `.ingilizce-scope` + `.dark .ingilizce-scope` kapsamında kalır, portal header/tail kuralları korunur.
- **z-index:** `/ingilizce` rotasında portal navbar'ı render edilmez (`{!isEnglishStudio && <Navbar />}`),
  bu yüzden kaynak z-index değerleri (modal `z-50`) navbar ile çakışmaz; değiştirilmedi.

## Kaynak koduna yapılan React lint uyarlamaları

Kaynak, React Compiler lint kurallarına uymayan 5 nokta içeriyordu; davranış değiştirmeden
portal desenine uyarlandı:

| Dosya | Sorun | Uygulanan çözüm |
|---|---|---|
| `grammar-speak-modal.tsx` | render sırasında ref yazımı | ref, hedef değişiminde `useEffect` ile eşitlenir |
| `grammar-speak-modal.tsx` | effect gövdesinde senkron `setState` (durum sıfırlama) | durum sıfırlaması ana bileşen tarafında `key` ile yeniden bağlanmaya çevrildi (`grammar-speak-context.tsx`), effect yalnızca donanım/önbellek yönetir |
| `grammar-speak-modal.tsx` | effect içinden önbellek yenileme | yenileme bir sonraki görev turuna (`setTimeout 0`) taşındı |
| `settings-sheet.tsx` | effect gövdesinde senkron depolama okuması | mevcut `audio-quiz` istatistik deseniyle aynı `setTimeout(0)` + abonelik kalıbı kullanıldı |
| `english-app.tsx` | welcome efektinde senkron `setState` | yalnız `entryPhase === "welcome"` iken zamanlayıcı çalışır; `handleEnterFromWelcome` erken çıkışı korur |

Ayrıca kaynaktaki `// eslint-disable-next-line react-hooks/incompatible-library` yönergesi
portal lint yapılandırmasında kullanılmadığı için kaldırıldı (unused-directive uyarısı).

## Yeni bağımlılık

`@huggingface/transformers@^4.3.2` (Transformers.js + onnxruntime-web) eklendi; `package.json`
ve `package-lock.json` birlikte güncellendi. Model dosyaları çalışma anında Hugging Face
CDN'sinden indirilir ve tarayıcı Cache API'sinde saklanır; portal servis çalışanı
çapraz köken istekleri geçirdiği için model trafiği SW tarafından engellenmez.

## Doğrulama

| Kontrol | Sonuç |
|---|---|
| `npx tsx --test tests/ingilizce/*.test.ts` | **94/94 geçti** (8 dosya: engine, grammar, grammar-lab, grammar-interactive-labs, listening-comprehension, pronunciation-evaluator, audio-quiz-auto-advance, piper-queue) |
| `npx tsc -p tsconfig.next.json --noEmit --incremental false` | Temiz (exit 0) |
| `npx eslint src/components/ingilizce src/lib/ingilizce src/app/ingilizce tests/ingilizce` | 0 hata, 1 bilinçli uyarı (yerel `<img>` dokusu — önceki kayıtla aynı) |
| `npm run build` (`next build --webpack`) | Üretim derlemesi başarılı; `/ingilizce` prerender edildi |
| Playwright kabulü (`chromium-desktop-1366`, `chromium-mobile-390`) | **2/2 geçti**: karşılama ekranı → uygulama → Gramer → Laboratuvar (5 laboratuvar) → Sözlü Refleks (Whisper paneli); konsol hatası yok, 4xx/5xx istek yok, yatay taşma yok |
| Elle tarayıcı kontrolü | Karşılama ekranı, deck listesi, Gramer yol haritası (30 ünite), Laboratuvar (5 atölye), Sözlü Refleks görevi, Ayarlar kategorileri (Genel/Çalışma/Ses/Dinleme/İlerleme) ve Whisper mikrofon modalı açılıp kapanıyor; konsol temiz |

Playwright kabul dosyası yayın doğrulaması sonrası silindi; commit'e test dosyası girmedi.

## Not

`docs/ingilizce-performans/PLAN.md` (performans planı) hâlâ aktif `internal-*` worktree'sinde
untracked olarak duruyor; bu senkronizasyon commit'ine dahil edilmedi.

---

# İkinci Tur — Kaynak Parite Regresyon Düzeltmeleri (15 Aralık 2026)

Yayın sonrası kullanıcı, "menü/tuşlar arasında geçişlerde hiç yapmadığım animasyonlar oluşuyor"
ve "bazı şeyleri sıkıntılı yapmışsın" şikâyetiyle döndü. Kaynak repo `a70fb05` (yalnız doküman)
ve kaynaktaki `ISTEMEDIKLERIM.md` + `docs/brain/MISTAKES_AND_GUARDRAILS.md` kırmızı çizgileri
birlikte denetlendi; **5 gerçek regresyon** bulundu. Hepsi bu turda düzeltildi.

## 1. Gramer atölyesinde düşen durum sıfırlamaları (en ağır bulgu)

Kaynakta "yeni soru/ekran değişince durumu sıfırla" `useEffect`'leri vardı
(`setSelected(null)`, `setExamplesModalTab(null)`, `setStepIdx(0)`, `setHintOpen(false)`,
`setPlayingSlot(null)`, `setListenedSlots(new Set())`, `setIndex(0)`, `setFinished(false)` …).
Önceki senkronizasyonlar bunları React lint düzeltmesi sırasında **sildi** (render-phase
desenine çevirmek yerine). Sonuç: atölyede **ilk soru cevaplandıktan sonra seçenekler
`disabled` kalıyor** ve kullanıcı sonraki soruları cevaplayamıyor; ayrıca önceki sorunun
seçim/animasyon durumu sonraki soruya taşınıyordu.

Düzeltme: 9 noktada kaynak davranışı **render-phase düzeltme deseniyle** geri getirildi
(`previousX !== X` karşılaştırması + durum sıfırlama). Yan etkisi olan `stopSpeech()` çağrıları
etki içinde bırakıldı.

## 2. Geçersiz `@keyframes` kapsamlaması

Portal CSS'inde `@keyframes audio-eq-bar` ve `@keyframes audio-ripple` kuralları
`.ingilizce-scope @keyframes ...` biçiminde kapsamlanmıştı. `@keyframes` bir seçici içinde
tanımlanamaz; tarayıcı bu kuralları ** sessizce düşürüyordu** → kaynaktaki ses eşitleştirici
ve akustik ripple animasyonları portalda hiç çalışmıyordu. Kaynakla aynı hâlde
(`@keyframes ...`) düzeltildi.

## 3. Portal genel CSS'inin İngilizce yüzeyine sızması

`src/app/globals.css` içindeki `.glass-card` ve `.glass-panel` kuralları **katmansız**
(unlayered) olduğu için Tailwind utility katmanını eziyordu. İngilizce yüzeyi bu sınıfları
79 + 9 yerde kullanıyor. Sonuç:

- Kaynağın bu delta'da **sildiği** mobil blur yasağı ihlal ediliyordu
  (kaynak veto listesi: "Mobilde `backdrop-filter` kesinlikle yasaktır", `blurredVisibleCount === 0`).
- Genel `transition: transform` kuralları Motion animasyonlarıyla çakışıyordu.
- Genel `border-radius: 1.5rem` kuralı, bileşenlerin `rounded-*` utility'sini eziyordu
  (kaynakta 20 px, portaldaki ölçümde 24 px).

Düzeltme **kökten** yapıldı: genel kurallar artık `.glass-card:not(:where(.ingilizce-scope *))`
biçiminde yalnızca **stüdyo dışındaki** öğeleri hedefler. `:not(:where(...))` kullanıldığı için
kuralların özgüllüğü değişmez ve portalın kendi sayfaları etkilenmez. Böylece kaynaktaki
Tailwind `rounded-*` / `transition` utility'leri de kaynakla aynı sonucu verir.

## 4. Giriş fazında hydration kaynaklı yeniden çizim

Portal, giriş kararını `useSyncExternalStore` ile **canlı** URL'den türetiyordu; sunucu
HTML'i ise karşılama ekranını basıyordu. Deep link'lerde (`?mode=grammar`, `?deck=…`)
hydration sonrası faz "welcome" → "ready" değişiyor, karşılama ekranı flaş yapıyor ve
giriş animasyonu yeniden oynatılıyordu.

Düzeltme: karar artık **sunucudan** geliyor — `src/app/ingilizce/page.tsx` `searchParams`'i
çözüp `initialSearch` olarak veriyor, `EnglishApp` bunu tek seferlik snapshot olarak
kullanıyor (kaynaktaki davranışın birebir karşılığı). Sunucu HTML'i ile ilk istemci render'ı
artık birebir aynı.

## 5. Ayarlar kategorisi değişiminde sıfır onayının düşmesi

`settings-sheet.tsx` içindeki "veri ekranı dışındaki kategorilerde sıfır onayını temizle"
etkisi kaybolmuştu; render-phase karşılığı geri getirildi.

Ayrıca kaynakta silinmiş olan bayat `767px` mobil blur bloğu portal CSS'inden kaldırıldı.

## 6. Kaynakta olmayan `key` prop'ları (animasyon tekrarının asıl nedeni)

Önceki senkronizasyonlar, silinen durum sıfırlamalarını telafi etmek için atölye
sahnelerine `key={...id}` prop'ları eklemişti; **kaynakta bu `key`'ler yok**. Sonuç:

- Her soru değişinde sahne bileşeni **unmount + mount** oluyordu → giriş animasyonu
  (AnimatePresence varyantları) **her soruda yeniden oynatılıyordu**. Bu, kullanıcının
  "menü/tuşlar arasında geçişlerde hiç yapmadığım animasyonlar oluşuyor" şikâyetinin
  doğrudan nedenidir.
- Durum sıfırlamaları hiç tetiklenmiyordu (mount zaten sıfır bir durumla başlıyordu).

Düzeltme: 9 portal-only `key` prop'u kaldırıldı (8 atölye sahnesi + `GrammarLabSession`).
Böylece kaynaktaki mekanizma (durum sıfırlama) devreye girer ve sahne yeniden mount
olmaz → animasyon kaynakla birebir aynıdır.

## 7. Portalanmış overlay'lerde kapsam kaybı

`sentence-xray-panel.tsx` `document.body`'ye portal açıyor ve portal kökünde
`ingilizce-scope` sınıfı **yoktu** → kaynağın `.glass-sheet` yüzey stilleri (zemin,
kenarlık, gölge) uygulanmıyordu. Diğer iki portal (`word-lookup-popover`,
`audio-quiz-word-modal`) kapsam sınıfını taşıyordu. Eksik olan eklendi.

## Doğrulama (ikinci tur)

| Kontrol | Sonuç |
|---|---|
| `npx tsx --test tests/ingilizce/*.test.ts` | **94/94 geçti** |
| `npx tsc -p tsconfig.next.json --noEmit --incremental false` | Temiz |
| `npx eslint src/components/ingilizce src/lib/ingilizce src/app/ingilizce tests/ingilizce` | 0 hata (1 bilinçli `<img>` uyarısı) |
| `npm run build` | Başarılı; `/ingilizce` artık `ƒ (Dynamic)` (sunucu URL'i çözdüğü için) |
| `npm run check:site-quality`, `check:navigation`, `check:site-seo` | Geçti |
| `tests/site-audit/english-parity.spec.ts` (1366 + 390) | **5/5 geçti**: deep-link flaşı yok, mobilde **0** görünür `backdrop-filter`, atölyede sonraki soruya geçince seçim sıfırlanıyor |
| Kaynak ↔ portal yan yana ölçümü (aynı makine, aynı akış) | `blurOnDecks 0=0`, `blurOnGrammar 0=0`, `optionDisabledAfterAnswer true=true`, `optionEnabledOnNextItem true=true`, konsol hatası `0=0` |
| Kaynak ↔ portal **hesaplanmış stil** ölçümü (`glass-card`, `glass-control`, `glass-track`, `mobile-tab-bar`) | `borderRadius 20px=20px`, `backdropFilter none=none`, `transitionProperty` ve `transitionDuration` birebir aynı |
| Kaynak ↔ portal **remount ölçümü** (soru değişince sahne DOM düğümü) | `remounted false = false`, `nextOptionEnabled true = true` → animasyon artık yeniden oynatılmıyor |

Genel CSS sızıntı taraması (İngilizce yüzeyinin kullandığı sınıflar ∩ `globals.css`
kuralları) yalnız `.glass-card` ve `.glass-panel` sızıntısını gösterdi; ikisi de kökten
engellendi. Diğer tüm sınıflarda çakışma yok.

Parite testi artık bir npm kapısı olarak bağlıdır: `npm run check:ingilizce-parite`
(i) `scripts/check-ingilizce-parite.mjs` — kaynaktaki durum sıfırlamalarının portal
karşılığını **bileşen kapsamı düzeyinde** karşılaştırır (67 desen); kaynak depo yoksa
SKIP döner, (ii) `tests/site-audit/english-parity.spec.ts` — Playwright kabulü
(masaüstü 1366 + mobil 390).

Kapının duyarlılığı doğrulandı: düzeltme öncesi sürümle (`8d2496c2`) çalıştırıldığında
8 eksik sıfırlamayı raporlayıp FAIL veriyor, düzeltmeli sürümde PASS veriyor.

Yan yana ölçüm ekran görüntüleri `_sync15/compare-out/` altındadır
(`kaynak-*` ve `portal-*` çiftleri aynı akışın kareleridir).

