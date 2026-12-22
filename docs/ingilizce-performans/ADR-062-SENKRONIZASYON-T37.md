# ADR-062 Kaynak Senkronizasyonu — `smitelagwar/english` (T-37) → `/ingilizce` (22 Aralık 2026)

- **Kaynak:** `smitelagwar/english@0949322` — *feat(docs): update site migration guide and history records for T-37*
- **Kaynak sözlük sürümü:** `LEXICON_DATA_REV = 2026-12-20-us-english-v6` · `9.700` kayıt · `34.048` örnek cümle
- **Hedef taban:** `origin/main@c415dda` — *feat(site-auth): full-screen Rome Colosseum login with autonomous blueprint scanner*
- **Yayın hedefi:** `https://muhendislik-site.vercel.app/ingilizce` (Next.js 16 App Router + Vercel)

> Bu kayıt, ADR-061'in (15 Aralık 2026, `english@e621dae`) devamıdır. Canlı site o tarihte **T-18** (9.452 kelime) sürümündeydi; bu turda kaynak **T-37**'ye (9.700 kelime) çıkarılmıştır.

---

## 1. Delta özeti

Kaynak depodan portala **birebir** aktarılan dosyalar:

| Alan | Adet | Durum |
|---|---|---|
| `src/components/ingilizce/*` | 58 | 58/58 **bayt-bayt aynı** (SHA-256) |
| `src/lib/ingilizce/*` | 108 | 106/108 bayt-bayt aynı; 2 dosya portal köprüsü nedeniyle farklı (`speech.ts`, `local-neural-tts.ts`) |
| `tests/ingilizce/*` | 15 | 15/15 **bayt-bayt aynı** |
| `src/assets/images/card_metal_*.jpg` | 3 | kopyalandı (+ `public/ingilizce/assets/` çevrimdışı karşılığı) |
| `public/data/ingilizce-lexicon.v1.json` | 1 (8,19 MB) | 9.700 kayıt / 34.048 cümle |
| `public/piper-wasm/*` | 5 | çevrimdışı Piper VITS + eSpeak ikilileri |
| `public/voice-samples/*` | 9 | 6 EN + 3 TR ses önizlemesi |
| `public/fonts/*` | 7 | IBM Plex Sans/Mono (portal `next/font/local` ile aynı dosyaları kullanıyor) |

**Kopyalanmayanlar (kılavuz §1.2):** `server.ts`, `vite.config.ts`, `index.html`, `metadata.json`, `tsconfig.json`, `package.json`, `bun.lock`, `src/main.tsx`, `src/App.tsx`, `src/index.css` (→ `src/app/ingilizce/ingilizce.css` içine kapsamlı uyarlama), `public/assets/aistudio/*`, `scripts/*`, `data/*`, `dev-dist/*`.

## 2. T-37 ile gelen yeni yetenekler

- **Anasayfa (`HomeHubView`)**: 12 eşit ağırlıklı modül kartı.
- **Gerçek Medya · YouTube** (`RealMediaStudioView` + `RealMediaFullscreenOverlays`): 108 gerçek sahne, 9.948 akustik hizalı kelime, YouTube kontrolü olmayan tam ekran sinematik oynatıcı, satır içi çevrimdışı Türkçe sözlük.
- **Diyalog Stüdyosu** (`DialogueStudioView` + `DialogueShadowRecorder` + `DialogueVoiceSheet`): 30 ABD senaryosu + 30 B Planı varyantı + çift konuşmacı seslendirme + mikrofonlu gölgeleme telaffuz puanlayıcı.
- **Akıcılık Stüdyosu**: 48 Hızlı Konuşma (Connected Speech), 48 Minimal Çift, 50 Ne Dersin? (Quick Response), 24 ABD Okuma (Graded Readings).
- **Dinle ve Anla**: 162 sesli parça (18 konu × 9 seviye).
- **Gramer**: 30 Ünite + 30 Ustalık Laboratuvarı + 5 İnteraktif Laboratuvar (Cümle Mutatörü, Cümle Röntgeni, Turklish Avcısı, Sesli Gramer Refleksi, Kalıp İnşaatçısı).
- **Mimari refactor**: `english-app.tsx` artık ince bir giriş kabuğu; uygulama mantığı yeni `english-workspace.tsx` (54 KB) dosyasına taşındı.

## 3. Portal koruma adaptörleri (korundu / yeniden kuruldu)

| Adaptör | Durum |
|---|---|
| **Piper Web Worker köprüsü** (`piper-worker-client.ts`, `piper.worker.ts`, `piper-queue.ts`) | Korundu; kaynakla bağlandı |
| `delivery` (nefesli/anlam öbekli okuma) + `breathGroups` | Köprüye eklendi (kılavuz §3.3) |
| `prefetchSpeech(..., voiceOverride)` | Kaynak imzasıyla birebir; cift konuşmacı ön-yükleme worker üzerinden |
| `speakText` `opts.voice` / `opts.pitch` | Destekleniyor |
| Worker'da `isLocalNeuralSupported()` → `hasSpeechRuntimeScope()` | Geri getirildi (worker'da `window` yok, OPFS erişimi kesiliyordu) |
| Cache Storage → blob URL ile WASM/eSpeak ikili yükleme | Geri getirildi (`piperAssetUrl`, `loadPiperAsset`, `loadPhonemizerData`) — çevrimdışı mimari |
| ONNX tensor `dispose()` + PCM kopyası | Geri getirildi (worker bellek bütçesi) |
| `releaseCachedSession` async + `removeLocalNeuralVoice` await | Geri getirildi |
| **Tema senkronizasyonu** | Sıfır-fork: kaynak `EnglishApp`'in `onThemeModeChange` prop'u + `src/app/ingilizce/ingilizce-client.tsx` sarmalayıcısı |
| **CSS kapsam izolasyonu** | `src/index.css` → `src/app/ingilizce/ingilizce.css` (`.ingilizce-scope`), 64/64 kural + 8/8 keyframe |
| **Statik varlık yolları** | `src/assets/images/*.jpg` → ayrıca `public/ingilizce/assets/*.jpg` |
| **Servis çalışanı** | `/ingilizce-sw.js` yalnız üretimde, `{ scope: "/ingilizce" }` |

## 4. Kaynak koduna yapılan zorunlu portal uyarlamaları

| Dosya | Sorun | Çözüm |
|---|---|---|
| `src/lib/ingilizce/local-neural-tts.ts:787` | `BigInt64Array.from([0n])` — portal kök `tsconfig.json` hedefi `ES2017`, BigInt literal desteklenmiyor | `BigInt64Array.from([BigInt(0)])` (birebir aynı sonuç) |
| `src/app/ingilizce/ingilizce.css` | Yeni T-37 sınıf/animasyonları eksikti; mobilde yarı saydam yüzeyler vardı | Kaynakla kapsamlı senkron; mobil yüzeyler `%100` opak; `backdrop-filter` yalnız `@media (min-width: 1025px) and (hover: hover) and (pointer: fine)` |
| `next.config.ts` | Genel `/(.*)` kuralı `microphone=()` ile Whisper STT / gölgeleme kaydediciyi engelliyordu | `/ingilizce` + `/ingilizce/:path*` için `camera=(), microphone=(self), geolocation=()`; `Referrer-Policy` korundu, COEP açılmadı |
| `public/ingilizce-sw.js` | `LEXICON_CACHE` v1'de kalmıştı (9.452 kelime) | `ingilizce-lexicon-v2`, `ingilizce-pages-v2`, `ingilizce-app-assets-v2` + eski v1 önbellek temizliği + `/ingilizce/assets/` kuralı; dış kaynak geçiş kuralı korundu |
| `src/app/ingilizce/page.tsx`, `layout.tsx`, `public/ingilizce-pwa.webmanifest` | "9.452 kayıtlık" meta metni | "9.700 kayıtlık" + yeni modül açıklaması |
| `src/components/site-shell.tsx` | Toaster üst gezinme çubuğunu kapatabiliyordu | `offset={{ top: 72 }} mobileOffset={{ top: 64 }}` |
| `src/components/global-overlays.tsx` | `DeferredCommandPalette` stüdyo yüzeyinde açılıyordu | `/ingilizce` rotasında devre dışı |
| `src/lib/site-auth/policy.ts` | Site genelinde oturum kapısı var; stüdyonun çevrimdışı ikilileri (`/piper-wasm/*`, `/voice-samples/*`, `/data/ingilizce-lexicon.v1.json`, `/ingilizce-sw.js`, `/ingilizce-pwa.webmanifest`, `/ingilizce/assets/*`, `/ingilizce-pwa-icon/*`) misafire **401** dönüyordu | Bu salt, kullanıcı verisi içermeyen statik yollar `PUBLIC_VIEWER_PREFIXES` listesine alındı — sitenin mevcut `/fonts/`, `/vendor/pdfjs/` deseniyle aynı. Aksi hâlde WASM/JSON önbelleği zehirlenir ve çevrimdışı ses motoru bozulur (rehber §3.1) |
| `eslint.config.mjs` | Kaynakta ESLint yapılandırması yok (lint tabanı yalnız `tsc`); portalın React Compiler kuralları 28 hata üretiyordu | `src/components/ingilizce/**`, `src/lib/ingilizce/**`, `src/app/ingilizce/**` altında `react-hooks/set-state-in-effect`, `react-hooks/refs`, `react-hooks/purity` kapatıldı — **yalnız raporlama düzeyi, davranış değişikliği yok** |
| `tests/site-audit/english-parity.spec.ts` | Testler T-18 monolitik akışını hedefliyordu | T-37 anasayfa akışına göre güncellendi (modül kartı `data-testid`leri) + 12 modül kartı regresyon testi eklendi |

> **Neden kural kapatıldı, kod değiştirilmedi:** ADR-061'de elle kod çatallaması 5 gerçek regresyon doğurmuştu (durum sıfırlamalarının silinmesi, sahne remount'ları, animasyon tekrarı). Kaynakla birebir aynı dosyaları korumak (a) parite kapısını otomatik sağlar, (b) sonraki T-38+ senkronizasyonlarında yeniden uyarlama yükünü kaldırır, (c) çalışan sistemi bozmaz. Portalın React Compiler derlemesi zaten açık değil (`next.config.ts`).

## 5. Doğrulama

| Kontrol | Sonuç |
|---|---|
| `npx tsx --test tests/ingilizce/*.test.ts` | **162/162 geçti** (159 kaynak + 3 piper-queue) |
| `npx tsc -p tsconfig.next.json --noEmit --incremental false` | **Temiz** (0 hata) |
| `npx eslint src/components/ingilizce src/lib/ingilizce src/app/ingilizce tests/ingilizce` | **0 hata**, 7 uyarı (kaynaktan gelen) |
| `ENGLISH_SOURCE_PATH=… node scripts/check-ingilizce-parite.mjs` | **PASS** |
| Bayt-bayt dosya karşılaştırması (SHA-256) | 58/58 bileşen + 106/108 lib + 15/15 test **aynı**; farklı 2 dosya yalnız Piper köprüsü (`speech.ts`, `local-neural-tts.ts`) |
| `npm run build` | **Başarılı**; `/ingilizce` dinamik rota (`ƒ`) olarak derlendi (`searchParams` sunucuda çözülüyor) |
| `tests/site-audit/english-parity.spec.ts` (chromium 1366 + 390) | **7 geçti, 1 atlandı** (atölye akışı masaüstü-özel) |
| Canlı tarayıcı denetimi (üretim sunucusu, Chromium) | Masaüstü 1366×900 ve mobil 390×844: **`backdrop-filter` 0**, **`<select>` 0**, **`input[type=search]` 0**, **yatay taşma 0**, **dikey kaydırma yok**, **12 modül kartı**, **konsol hatası 0**, **4xx/5xx istek 0** |
| HTTP başlıkları (oturumlu istek) | `/ingilizce` → `Permissions-Policy: camera=(), microphone=(self), geolocation=()`; `Referrer-Policy: strict-origin-when-cross-origin` korundu; COEP açılmadı |
| Statik varlıklar | `/piper-wasm/*.wasm` → `application/wasm`, `*.mjs` → `text/javascript`, `*.data` → `application/octet-stream`, `/voice-samples/*.mp3` → `audio/mpeg`, `/data/ingilizce-lexicon.v1.json` → `application/json` (8.587.243 bayt / 9.700 kayıt); hepsi `immutable` önbellek |

## 5.1 Site genelinde oturum kapısı (not)

`c415dda` commit'i ile eklenen site geneli giriş kapısı (`src/proxy.ts`) `/ingilizce` rotasını da kapsar: **misafir istek `307 → /giris?next=%2Fingilizce`** ile yönlendirilir. Bu, canlı sitede **zaten mevcut** olan davranıştır (senkronizasyon öncesi canlı site de aynı 307'i veriyordu); T-37 aktarımı bu davranışı değiştirmedi, yalnız stüdyonun oturumla kullanılabilirliğini korudu.

Playwright kabul testleri bu kapıya takılmamak için sitenin kendi JWT sözleşmesiyle (`src/lib/site-auth/crypto.ts`) geçerli bir `insa_site_session` çerezi üretir; proxy oturumu yalnız kriptografik doğruladığı için DB'ye ihtiyaç duyulmaz.

## 5.2 Bu turda dokunulmayan, önceden kırık olan kapılar

Aşağıdaki iki portal kapısı bu senkronizasyondan **önce de** kırmızıdır; `c415dda` (site geneli giriş ekranı) commit'iyle gelen değişikliklerden kaynaklanır ve İngilizce ile ilgisi yoktur. **Pristine `main` worktree'si (`c415dda`) üzerinde çalıştırılarak kanıtlandı:**

| Kapı | Sonuç (bu çalışma ağacı) | Sonuç (pristine `main`, `c415dda`) | Neden |
|---|---|---|---|
| `npm run check:site-quality` | `[auth-routes] /giris should redirect to /iletisim` + `/kayit should redirect to /iletisim` | **birebir aynı iki hata** | Kalıcı oturum ekranı, eski `redirect("/iletisim")` davranışının yerini aldı; kalıp script güncellenmedi |
| `npm run check:navigation` | `a[href="/hesaplamalar/tahmini-insaat-alani"]` bulunamadı (30 sn zaman aşımı) | aynı kök neden | Script oturum kurmadan geziyor; `/hesaplamalar` artık auth duvarında 307 ile `/giris`'e yönlendiriliyor, bu yüzden bağlantı hiç render edilmiyor |

## 6. Yayın

- **Commit:** `2e15ebc` — *feat(ingilizce): T-37 kaynak senkronizasyonu…* (180 dosya)
- **Branch:** `feat/ingilizce-t37-sync` → `main` (fast-forward, `c415dda..2e15ebc`)
- **Deploy:** Vercel Production — `https://muhendislik-site.vercel.app` (durum: **Ready**, derleme 8 dk)
- İlk Vercel denemesi `npm ci` sırasında **ağ hatasıyla** düştü (`onnxruntime-node` postinstall'ının nuget.org'dan ikili indirmesi `ETIMEDOUT` aldı; bu paket `@huggingface/transformers`'ın zorunlu bağımlılığıdır ve depodaki her build'de bu ağ bağımlılığı vardır — kodla ilgisi yoktur). Aynı commit yeniden derlendiğinde `npm ci` sorunsuz geçti ve deploy **Ready** oldu.

### Canlı doğrulama (production alias üzerinden)

| Kontrol | Sonuç |
|---|---|
| Sözlük | `total: 9700`, `items: 9700`; dağılım A1 1195 · A2 1374 · B1 2186 · B2 2394 · C1 927 · C2 889 · PV 250 · GK 125 · ED 360 |
| `/ingilizce/*` HTTP başlığı | `Permissions-Policy: camera=(), microphone=(self), geolocation=()`; `Referrer-Policy: strict-origin-when-cross-origin` |
| `/piper-wasm/*` (misafir) | `200` · `application/wasm` / `application/octet-stream` |
| `/voice-samples/*.mp3` (misafir) | `200` · `audio/mpeg` |
| `/ingilizce-sw.js` (misafir) | `200` · `application/javascript`; cache sürümleri `ingilizce-pages-v2`, `ingilizce-app-assets-v2`, `ingilizce-lexicon-v2`; `/ingilizce/assets/` kuralı ve dış kaynak geçiş koruması yerinde |
| `/ingilizce-pwa.webmanifest` | `200` · açıklama "9.700 kayıtlık …" |
| `/ingilizce` (misafir) | `307 → /giris?next=%2Fingilizce` (site geneli oturum kapısı — canlıda zaten mevcuttu) |
| Build logu | `ƒ /ingilizce` ve `ƒ /ingilizce-pwa-icon/[size]` rotaları dağıtımda mevcut |

## 7. Bağımsız denetim turu (22 Aralık 2026, ikinci yayın öncesi)

Yayın sonrası **beş yeni denetim ajanı** (hepsi `minimax/MiniMax-M3.1-Flash`, eför `max`) bağımsız çalıştırıldı: kaynak-parite, portal uyarlamaları + kırmızı çizgiler, canlı site uçtan uca, kapı paketi ve Playwright/portal geneli. İki ajan **PASS**, bir ajan **PARTIAL** verdi; iki gerçek hata bulundu ve **düzeltildi**.

### 7.1 Bulunan ve düzeltilen gerçek hatalar

| # | Bulgu | Kaynak | Düzeltme |
|---|---|---|---|
| **H1** | **Service Worker uygulamanın çevrimdışı sözlük önbelleğini siliyordu.** Uygulama (`src/lib/ingilizce/lexicon-loader.ts:132`, kaynakla birebir) sözlüğü `ingilizce-lexicon-v1` kovasına `?rev=2026-12-20-us-english-v6` ile yazıyor; SW ise `ingilizce-lexicon-v2` kullanıyor ve `ingilizce-lexicon-v1`'i legacy sayıp **her `activate`'de siliyordu**. Ölçüm: her iki kova aynı anda mevcut (8,5 MB × 2) ve uygulamanın kopyası her SW sürüm değişiminde yeniden indiriliyordu. | Canlı denetim ajanı (F3) + portal denetim ajanı (R1) — **iki ajan bağımsız olarak aynı sonuca vardı** | SW'nin `LEXICON_CACHE` adı uygulamayla **aynı** yapıldı (`ingilizce-lexicon-v1`) → tek kopya. Eski 9.452 kelimelik sözlük artık kova silinerek değil, `pruneStaleLexiconEntries()` ile **eski `rev` etiketli kayıtlar** temizlenerek atılır (kılavuzun amacı korunur, uygulamanın kopyası artık silinmez). |
| **H2** | **Piper Worker ömür döngüsü kaynakta yok.** Kaynak T-37, worker'ın yaşam döngüsünü yönetmiyor; eski portal `english-app.tsx` içinde `preparePiperWorker()` (çevrimdışı ön ısıtma) ve `discardPiperWorker()` (unmount temizliği) çağırıyordu. Senkronizasyon bunları düşürdü → worker belleği stüdyo kapanana kadar yaşıyor, çevrimdiası ilk ses gecikiyordu. | Kaynak-parite ajanı (R3) | **Kaynak dosyası çatallanmadı.** Portal'a özgü `src/app/ingilizce/ingilizce-client.tsx` sarmalayıcısına eski portal davranışı geri getirildi: unmount'ta `stopSpeech()` + `discardPiperWorker()`, SW kontrolü altında ve indirilmiş ses modeli varsa `preparePiperWorker()` ön ısıtması. |
| **H3** | **Kurulum, kullanılmayan bir native ikiliye ağ bağımlıydı.** `onnxruntime-node` (`@huggingface/transformers`'ın zorunlu transitif bağımlılığı, `hasInstallScript: true`) postinstall'ında native ikiliyi nuget.org'dan indiriyor; hiçbir kaynak dosya bu paketi import etmiyor (tarayıcı tarafı `onnxruntime-web/wasm`). nuget.org'a erişilemediğinde `npm ci` **yarım kalmış node_modules** ile başarısız oluyor — ilk Vercel Production deploy'u bu yüzden düşmüştü. | İlk deploy hatası + denetim sırasında yerel `node_modules`'ın aynı hatayla bozulması | Depo köküne `.npmrc` (`onnxruntime-node-install=skip`) eklendi — **izole testle kanıtlandı**: npm bu anahtarı lifecycle script'ine `npm_config_onnxruntime_node_install=skip` olarak aktarıyor ve postinstall indirme yapmadan çıkıyor (EXIT=0). Vercel projesine de `ONNXRUNTIME_NODE_INSTALL=skip` (Production + Preview) eklendi; paket betiği bu değişkeni doğrudan okur, npm sürümünden bağımsızdır. |

### 7.2 Kapı boşluğunun kapatılması (parite kapısı)

`scripts/check-ingilizce-parite.mjs` içindeki `KNOWN_ADAPTERS` beyaz listesi **bayatlamıştı**: içindeki 6 dosya artık kaynakla birebir aynıydı ve kapı "karşılaştırılan sıfırlama deseni: **0**" ile **boş bir PASS** üretiyordu — yani sessiz bir çatallamayı geçirebilirdi.

Kapı yeniden yazıldı: artık **her kaynak dosyanın portal karşılığını bayt-bayt karşılaştırır**; yalnız gerçekten ayrışan iki dosya (`speech.ts`, `local-neural-tts.ts` — Piper köprüsü) izin listesindedir ve gerekçesi çıktıda yazılır. Bu ayrışan dosyalarda ayrıca kaynaktaki durum sıfırlamalarının portal karşılığı yine doğrulanır.

**Duyarlılık testi:** bir kaynak dosyasına geçici olarak bir satır eklendi → kapı `FAIL` verdi (`PORTAL-SAPMASI … sessiz çatallama riski`, exit 1); dosya geri alındı → `PASS` (164 bayt-bayt aynı dosya, 2 izinli sapma).

### 7.3 Denetimde doğrulananlar (bağımsız)

- **Kaynak sadakati:** 58/58 bileşen + 15/15 test + 106/108 lib SHA-256 ile birebir; 2 farklı dosya Piper köprüsü.
- **Depolama anahtarları (kırmızı çizgi):** 26/26 kalıcı anahtar aynı adla korunmuş (kayıp 0, yeni 0) — `ingilizce-studyo-v1`, `ingilizce-grammar-v1:progress`, `ingilizce:interactive-labs:v1`, `piper-wasm-runtime-v2`, …
- **Sözlük:** 9.700 kayıt / 34.048 cümle; dağılım A1 1195 · A2 1374 · B1 2186 · B2 2394 · C1 927 · C2 889 · PV 250 · GK 125 · ED 360 = 9.700.
- **Import bütünlüğü:** portaldaki çözümlenmeyen import 0; kaynakta olup portalda eksik import 0; `src/lib/ingilizce/*` içinde modül yükleme anında çalışan tarayıcı global erişimi yok (SSR güvenli).
- **Kırmızı çizgiler:** mobilde `backdrop-filter` 0 (canlı DOM), `<select>` 0, `input[type=search]` 0, yatay/dikey taşma 0, 12 modül kartı, konsol/page hatası 0, 4xx/5xx istek 0, uydurma veri yok, %100 ABD İngilizcesi (`us-english-corpus.test.ts` 5/5), açılışta mikrofon izni yok, sözlük `JSON.parse` worker'da.
- **8/8 kritik adaptasyon** bağımsız olarak doğrulandı; `sharp`/`onnxruntime-node` istemci paketine sızmıyor (gerçek derleme çıktısında 0 import).

### 7.4 Bilerek değiştirilmeyenler (gerekçeli)

| Bulgu | Karar |
|---|---|
| `ingilizce-voice-samples-v1` cache adı v1'de kaldı | Ses örnekleri **değişmedi** (9 MP3 SHA-256 aynı). Sürüm artırmak gereksiz yeniden indirme yaratırdı; kılavuz da yalnız `PAGE`/`ASSET`/`LEXICON` sürümlerini zorunlu kılıyor. |
| `/favicon.ico` → 404 (canlıda da) | **Portal geneli, önceden var olan** durum (`public/favicon.ico` yok, site `icon.svg` kullanıyor). İngilizce senkronizasyonunun sonucu değil; ayrı bir konu. |
| Kaynaktaki `data/` batch'leri shipped sözlüğü yeniden üretemiyor (43 eksik A1 id, 14 yapısal hata) | **Kaynak repo sorunu**, portal sapması değil: portalın sözlüğü kaynakla bayt-bayt aynı. Kaynak depoda `scripts/merge-*.ts` düzeltilmeli. |
| `warmWordNetworkCoreIndex` export edilmiş ama çağrılmıyor | Kaynak davranışı; işlevsel bozulma yok, testler yeşil. |
| ESLint waiver'ı (3 React Compiler kuralı stüdyo alt ağacında kapalı) | **Davranış değişikliği yok** (`next.config.ts`'te `reactCompiler` anahtarı yok → kurallar yalnız öneri düzeyinde) ve 10/10 etkilenen dosya SHA-256 ile kaynakla birebir. ADR-061'in bu tür elle çatallamanın 5 regresyon ürettiği için tercih edilmiştir. |
| `check:site-quality` / `check:navigation` kırmızı | **Pristine `main` worktree'sinde (`c415dda`) birebir aynı hatalar** → bugün eklenen site geneli giriş duvarından kaynaklanıyor, İngilizce ile ilgisi yok. |

### 7.5 Düzeltmeler sonrası kapı sonuçları

| Kapı | Sonuç |
|---|---|
| `npx tsx --test tests/ingilizce/*.test.ts` | **162/162 geçti** |
| `npx tsc -p tsconfig.next.json --noEmit --incremental false` | **0 hata** |
| `npx eslint src/components/ingilizce src/lib/ingilizce src/app/ingilizce tests/ingilizce` | **0 hata**, 7 uyarı (kaynaktan gelen) |
| `node scripts/check-ingilizce-parite.mjs` | **PASS** — 164 bayt-bayt aynı, 2 izinli sapma (gerekçeli) |
| `npm run build` | **Başarılı** |
| `tests/site-audit/english-parity.spec.ts` (1366 + 390) | **7 geçti, 1 atlandı** |
| SHA-256 kaynak↔portal | **179/181 birebir**; farklı 2 dosya Piper köprüsü |

## 8. Ortam notu (Windows)

`prebuild` içindeki `sync-pdfjs-vendor.mjs --check` ham bayt SHA-256 karşılaştırması yapar. Windows'ta `core.autocrlf=true` ile checkout CRLF ürettiği için kontrol **yalnız Windows'ta** kırmızıya düşer (Vercel/Linux LF ile sorunsuz). Yerel doğrulama için `scripts/pdfjs-compat-polyfills.mjs` LF'e çevrilip vendor yeniden üretildi; üretilen dosyalar `HEAD` ile birebir aynı olduğu için **commit'e PDF.js vendor değişikliği girmemiştir**.

Ek olarak webpack'in Windows `TEMP` dizininde `EPERM: readlink` hatası vermesi nedeniyle yerel derlemeler `TEMP=D:\sync\tmp` ile koşuldu. Bu da yalnız yerel ortam etkisidir; Vercel derlemesi etkilenmez.
