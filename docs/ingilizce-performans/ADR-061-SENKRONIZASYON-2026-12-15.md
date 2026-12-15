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
