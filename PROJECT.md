# PROJECT.md — muhendislik-site

> Bu dosya projenin tek gerçek kaynağıdır. CLAUDE.md, AGENTS.md ve GEMINI.md bu dosyayı referans alır.
> Herhangi bir tool (Claude Code, Codex, Gemini CLI) bu dosyayı session başında otomatik yükler.

**Sohbet kimliğiyle devam:** Kullanıcı Codex/Antigravity konuşma kimliği veya `codex://threads/...` bağlantısı verirse, aramadan önce [AGENTS.md → Sohbet kimliği verilirse zorunlu kısa yol](AGENTS.md#sohbet-kimliği-verilirse-zorunlu-kısa-yol) bölümünü oku. Yerel transcript ve indeks konumları orada doğrulanmıştır; tüm diski tarama.

**ideCAD masaüstü:** [Güncel kontrol kılavuzu](docs/hsyncad/IDECAD_DESKTOP_WORKFLOW.md) ve [özel kural](.agents/rules/idecad-masaustu-kontrolu.md) esastır. 8 Kasım 2026'da yerleşik yakalama hatasına karşı kullanıcı onayıyla yerel `scripts/idecad/desktop.py` doğrulandı: ajanın aldığı görüntü, çift/sağ tıklama, ayar kontrolleri ve ayrı ideCAD sürecinde sayısal malzeme değeri kalıcılığı geçti. Bu, bütün komutların veya mühendislik hesabının kabulü değildir. ideCAD deneme dosyalarını (`.ide11trial`) ticari `.ide11` ve `.ide10` biçimlerine dönüştürme işi portalın yerleşik Hsyncad motoru üzerinden [.agents/rules/hsyncad-ide-donusturme.md](.agents/rules/hsyncad-ide-donusturme.md) kuralıyla yürütülür.

---

## Proje Kimliği

| Alan | Değer |
|------|-------|
| **Site** | muhendislik-site.vercel.app |
| **Repo** | github.com/smitelagwar/muhendislik-site |
| **Framework** | Next.js 16 App Router, React 19, TypeScript |
| **Stil** | Tailwind CSS 4 |
| **Görselleştirme** | D3.js |
| **Deployment** | Vercel; main branch doğrulanmış tek atomic push ile otomatik production deploy, uzaktan/ChatGPT çalışmaları branch/[skip ci] korumalı |
| **Production build** | `npm run build` → `next build --webpack`; CAD worker/WASM/font senkronu `prebuild` ile çalışır. Tailwind utility taraması `src/` ile, Next production typecheck'i `tsconfig.next.json` üzerinden runtime kaynaklarıyla sınırlıdır; genel `tsconfig.json` script/test kalite kapılarını kapsamaya devam eder. |
| **Hedef kitle** | Türk inşaat / yapı mühendisleri |

---

## Kullanılan Tool'lar ve Sistemler

Bu proje aşağıdaki AI araçlarıyla birlikte yönetilmektedir:

| Tool | Wrapper | Rol |
|------|---------|-----|
| **Claude Code** | `CLAUDE.md` | Planlama, analiz, kod yazımı |
| **OpenAI Codex** | `AGENTS.md` | Otonom kod yazımı |
| **Gemini CLI** | `GEMINI.md` | Alternatif model, multimodal görevler |
| **GSD (get-shit-done)** | `.claude/commands/gsd/` | Proje yönetimi, faz planlaması |
| **Antigravity Skills** | `~/.gemini/antigravity/skills/` | Skill tabanlı görevler |
| **ECC (Everything Claude Code)** | `ecc/` | 71 ajan, 311 skill, harness optimizasyonu ve güvenlik kontrol listesi (`GEMINI.md` okuma zorunlu & toggle destekli) |

### GSD Workflow

Bu projede [GSD](https://github.com/gsd-build/get-shit-done) sistemi aktif olarak kullanılmaktadır.
Faz bazlı çalışma: `discuss-phase` → `plan-phase` → `execute-phase` → `verify-work`
Planlama dosyaları `.planning/` klasöründe tutulur.

### Antigravity Skills Referansı

**Codex/ChatGPT CLI zorunlu okuma:** CLI üzerinden istem/görev gönderme, model/akıl yürütme düzeyi seçme veya sorun giderme öncesinde [Codex CLI kullanım kuralı](.agents/rules/codex-cli-kullanimi.md) ve bağlantı verdiği `C:\Users\hsyn\.codex\skills\codex-cli\SKILL.md` okunur. Kılavuz diğer AI ajanları tarafından da kullanılabilir.

**Antigravity CLI (`agy`) zorunlu okuma:** CLI'a bağlanma, modelle konuşma, görev gönderme, model seçme, kurulum veya sorun giderme öncesinde [kullanım kuralı](.agents/rules/antigravity-cli-kullanimi.md) ve bağlantı verdiği yerel **`antigravity-cli/SKILL.md`** okunur. Beceri `C:\Users\hsyn\.codex\skills\antigravity-cli\` altında kuruludur; diğer AI ajanları da aynı kılavuzu okuyabilir.

Global skill deposu: [github.com/sickn33/antigravity-awesome-skills](https://github.com/sickn33/antigravity-awesome-skills)
Kurulum yolu: `~/.gemini/antigravity/skills/`

**skiller ile ilgili bilmen gerekenler**

skillerin hepsi zaten githubtan alındı ve dosyalar arasında var. dolayısıyla internette aramana gerek yok.
skiller için muhendis-mimar-portali\.agent, muhendis-mimar-portali\get-shit-done ve muhendis-mimar-portali\ecc (ECC aktifken) kısımlarından yararlan. Bunları tara ve ihtiyacın olabilecek şeyleri al.
skilleri otomatik olarak verdiğim işin konusuna ve ihtiyacına göre sen belirle.

### ECC (Everything Claude Code) Entegrasyonu
- **Dizin:** `ecc/` (Yerel olarak klonlanmış ve hazır durumdadır)
- **Okuma Kuralı:** Gemini için `GEMINI.md` ve `.agents/rules/ecc-kurallari.md` içinde zorunlu kılınmıştır.
- **Açma / Kapama (Toggle):** Kullanıcı "ecc github reposunu kullanma" veya "deaktive et" dediğinde durum `PASİF`e geçer. Tekrar "ecc kullan" veya "aktive et" dediğinde `AKTİF`e geçer.
- **Hızlı Komutlar:** `npm run ecc:status` | `npm run ecc:disable` | `npm run ecc:enable` | `npm run ecc:toggle`
---

## Mimari

```
muhendislik-site/
├── src/
│   ├── app/                # Next.js App Router ve global stiller
│   ├── components/         # Paylaşılan React componentleri
│   └── lib/                # Veri, utility ve hesap modülleri
├── docs/                   # Teknik karar ve uygulama kayıtları
├── public/                 # Statik dosyalar
├── scripts/                # Smoke ve doğrulama scriptleri
└── PROJECT.md              # Proje özeti
```

---

## Tasarım Sistemi

### Tema: Dark Industrial

```css
--bg-primary:     #0a0a0a   /* Ana arka plan */
--bg-secondary:   #111111   /* Kart / panel */
--bg-tertiary:    #1a1a1a   /* Hover / aktif */
--accent-primary: #f59e0b   /* Amber — ana vurgu */
--accent-secondary: #3b82f6 /* Mavi — ikincil vurgu */
--text-primary:   #f5f5f5
--text-secondary: #a3a3a3
--border:         #262626
```

**Kritik:** Dark Industrial görsel kimliği korunur; uygulama mevcut light/dark tema desteğiyle birlikte çalışır. Tema eşliğini bozan tek taraflı renk kullanımı yapılmaz.

### Tipografi
- Başlıklar: `font-bold` / `font-extrabold`
- Teknik değerler / sonuçlar: `font-mono`
- Türkçe subset zorunlu: `latin-ext` (ğ, ş, ç, ı, ö, ü için)

### Global Navigasyon — Sadeleştirme Aşama 4
- Mobil alt bar kesin sıra: **Ana Sayfa / Ara / Araçlar / Belgeler / Dokümantasyon** (`/ingilizce` kendi özel 4 sekmeli mobil alt çubuğunu kullanır; global alt bar bu rotada gizlenir).
- Mobil hamburger sıra: **Ana Sayfa / Mevzuat / Hesaplamalar / Araçlar / Belgeler / İngilizce / Dokümantasyon / İletişim**.
- Masaüstü ana nav, hamburger ile aynı bilgi mimarisini kullanır (`İngilizce` doğrudan `Belgeler` yanında yer alır); **İletişim** yardımcı sayfa olarak drawer'da kalır.
- Masaüstü arama makale/rehber sayfalarında da header içinde erişilebilir kalır.
- Mobil alt bar `env(safe-area-inset-bottom)` kullanır; akış spacer'ı ve kayan kontrol ofseti içeriğin/barın üst üste binmesini önler.
- Navigasyon kaynakları `src/lib/navigation-config.ts` üzerinden türetilir; eski Konu Haritası, Kaydedilenler, Yapı/Şantiye/Bina Aşamaları ana yüzeyleri geri eklenmez.

### UX Sadeleştirme — Aşama 5
- Ana hero'daki hesaplama/araç/içerik sayaç rayı kaldırılmıştır; arama ve ana hesaplama CTA'sı korunur.
- Tekrarlayan `HomeWorkflowBand` kaldırılmıştır; aynı hedeflere hesap/araç alanı, ana navigasyon ve canonical rehber bağlantılarından erişilmeye devam edilir.
- Yalnız dekoratif geniş-ekran `HomeScrollLogo` runtime katmanı kaldırılmıştır; normal navbar logosu korunur.
- Hero ve ana bölüm dikey boşlukları azaltılmış, mobil hero görseli daha kısa oranla sunulmuştur.
- Geri navigasyonu bağlama göre tekilleştirilir: header güvenli geri hedefi sağlıyorsa içerik içi ikinci geri düğmesi gizlenir; düz makale URL'si doğrudan açıldığında sayfa içi geri yolu korunur.
- Breadcrumb desktop'ta tam yolu gösterir; mobilde parent + mevcut sayfa tutulur, daha eski atalar ellipsis ile sıkıştırılır.
- Makale etiketleri mobilde gizlenir; desktop'ta en fazla dört etiket gösterilir.

### UX Doğrulama — Aşama 6
- Gerçek görev kabul testi: hesaplama, Dokümantasyon, Belgeler, global arama ve Mevzuat akışları `tests/site-audit/simplification-stage6.spec.ts` içinde tanımlıdır.
- Responsive kabul matrisi: **320 / 390 / 430 / 768 / 1024 / 1366 / 1920 px**.
- Kaldırılmış Konu Haritası, Yapı/Şantiye/Bina Aşamaları ana yüzeyleri ve Kaydedilenler doğrudan 404; eski Bina çocuk URL'leri canonical `/rehber/...` yönlendirmesini korur.
- Aşama 6 runtime probu console error, React/hydration warning, pageerror, failed request ve HTTP >=400 cevaplarını gerçek görev akışlarında hata kabul eder.
- Dokümantasyon liste/kart seçim, yıldız ve işlem kontrolleri minimum 40 px dokunma alanı korur.
- Tema anahtarının sürekli RGB/gezegen animasyonları `prefers-reduced-motion: reduce` altında kapanır.
- Yerel kabul komutu: `npm run check:simplification-stage6`. Bu aşamada production veya preview deploy yapılmaz.
- Aşama 7 release gate komutu: `npm run check:simplification-stage7`; typecheck + lint + production build + site quality/navigation/homepage/smoke + genel a11y/e2e + Aşama 6 gerçek kullanıcı kabulü + 85/85 rehber ve final navigasyon statik gate zinciridir. Temiz kurulum doğrulaması için `npm run check:simplification-stage7:clean` önce `npm ci` çalıştırır.

### Ana Sayfa — Hero-Only Sadeleştirme (17 Aralık 2026)
- Ana sayfa artık yalnızca `HomeNavbar` + `HomeHeroSection` içerir. Hero altındaki "01. Hesapla", "02. Öğren", "03. Uygula" bölümleri ile `HomeFooter` kaldırılmıştır. Sayfa içeriği hero ile sınırlıdır ve **her viewport'ta tam olarak tek ekrandır**: kaydırma çubuğu çıkmaz, altta boş bant kalmaz, hero ekranı doldurur.
- Tek ekran düzeni esnek (flex) tabanlıdır: kök `min-h-[100dvh]` (100vh kullanılmaz; iOS'ta büyük viewport taşması yaratır), `main` `flex-1` + `pb-[calc(4rem+env(safe-area-inset-bottom))]` ile mobil alt menüye yer ayırır, hero `flex-1 min-h-0` ile kalan ekranı doldurur. Sabit alt menünün gerçek yüksekliği 65 px + `env(safe-area-inset-bottom)` olduğundan hero'nun alt kenarı menüye 1 px girer; ince kırmızı şerit oluşmaz.
- Mobil alt menü (sabit çubuk) **korunur**; yalnızca akış spacer'ı ana sayfada render edilmez (`isHomePage` kontrolü). Diğer rotalarda spacer ve kayan kontrol ofseti aynen çalışır.
- Ölçülen `scrollHeight == viewportHeight`: 320×720→720, 390×844→844, 430×932→932, 768×1024→1024, 1440×900→900, 1920×1080→1080, 844×390 (yatay telefon)→390.
- Silinen bileşenler: `src/components/home/home-calculate-section.tsx`, `home-learn-section.tsx`, `home-apply-section.tsx`, `home-footer.tsx` ve yalnızca bunlara ait `src/lib/home/engineering-calc.ts`.
- Mobil çekmecedeki `#hesapla` / `#ogren` / `#uygula` anchor çipleri kaldırıldı; silinen bölümlere giden ölü bağlantı kalmadı.
- Kaydırmaya bağlı sabit atmosfer dock'u ile `scrolledPastHero` durumu kaldırıldı; atmosfer seçimi hero içindeki tema paletinden yapılmaya devam eder. Hologram model/atmosfer kısayolları (1/2/3, T) ve `?subject` / `?atmosphere` parametreleri korunur.
- Kalite kapısı `scripts/check-homepage.mjs` hero-only beklentiye güncellendi: bölüm, footer ve ölü-anchor sayıları 0; sayfa viewport içinde kalmalı (kaydırılmamalı). Tolerans `+120 px` yerine `+1 px`'tir; buna ek olarak hero alt kenarı / viewport / alt menü ölçümüyle boş bant, dock–alt menü örtüşmesi ve ana sayfa spacer'ı (0 px) denetlenir. Senaryo matrisi 320 / 390 / 430 / 844×390 / 768 / 1440 / 1920 olmak üzere 9 senaryodur.
- Yan etki: ana sayfadaki footer kalktı ve bu footer sitenin tek gerçek alt bilgi alanıydı (`src/components/footer.tsx` `null` döndürür). Portal rotaları navbar, global alt menü, arama, `sitemap.ts` ve ana sayfa JSON-LD üzerinden erişilebilir kalır; `/iletisim` ve derin araç bağlantıları ise artık ilgili bölüm sayfaları, mobil çekmece ve sitemap üzerinden erişilir.

---

## V1 CAD inceleme/ölçüm hedefi (2 Kasım 2026)

Mevcut V1 DWG/DXF görüntüleme fidelitesi korunarak önce mevcut mesafe/zincir/alan, OSNAP, işaretleme, seçim, silgi, undo, katman, arama, kayıt/export tuşları gerçek web CAD kalitesinde çalıştırılacak; sonra yeni araçlar ve ayrı izinle gerçek CAD düzenleme değerlendirilecek. Review aşamasında ham DWG/DXF değişmez; `src/lib/cad-v2/**` ve `motor_v2/**` ayrı iş akışıdır. **Zorunlu talimat:** `.agents/rules/cad-v1-review-kurallari.md` + `.agents/rules/cad-dxf-engine-koruma.md`. İlgili kılavuz/ADR: `docs/cad-review-tools.md`, `docs/cad-review-architecture-decisions.md`. Bu hedef, kodun şimdiden değiştirilmiş veya kabul edilmiş olduğu anlamına gelmez.

## Aktif Workstream'ler

### 1. Yapım Rehberleri / Bina İçerik Ağı
- Değerli yapım rehberleri tek kaynak yapısıyla korunur; kullanıcıya açık canonical rehber rotası `/rehber/...` biçimindedir.
- Eski `/kategori/bina-asamalari/:path+` çocuk URL'leri kalıcı yönlendirmeyle yeni canonical rehber URL'lerine gider.
- Eski `/kategori/bina-asamalari` kök kullanıcı yüzeyi kaldırılmıştır ve 404 verir; Konu Haritası ile Kaydedilenler/Kaydetme kullanıcı yüzeyleri de kaldırılmıştır.
- Yapı Tasarımı ve Şantiye kategori veri tanımları ileride içerik eklenebilmesi için korunur ancak kullanıcıya açık navigasyon/route yüzeyi değildir.
- Rehberlerin veri, içerik ve `public/bina-asamalari/` görsel asset altyapısı korunur; eski D3 kök ekran bileşenleri runtime'dan çıkarılmıştır.
- Tarayıcıdaki eski `bookmarks` localStorage verisine migration uygulanmaz; artık tüketicisi olmadığı için kullanıcı deneyimine etkisi yoktur.
- Veri akışı: Temel → Kaba İnşaat → İnce İşler → Tesisat → Dış Cephe → Teslim
- Görsel Yenileme V3 Aşama 01–25 tamamlandı: 85 canonical konunun tamamı için 170 modern WebP PRIMARY/SECONDARY asseti publish edildi; bunların yeni üretilen 167 adedi 3840×2160, planda korunması istenen 3 PRIMARY ise 1920×1080 çözünürlüktedir. Tüm sayfalarda iki farklı görsel coverage değeri `true`, QC aralığı 92–95, hash duplicate ve kırık görsel sayısı 0'dır.

### 2. Hesap Araçları (Mevcut — Dokunmadan Güncelle)
Formülleri değiştirme. Sadece UI/UX iyileştirmesi kabul.

| Araç | Standart | Hesap Türü |
|------|----------|------------|
| Kolon Hesabı | TS 500 | Eksenel yük kapasitesi |
| Kiriş Hesabı | TS 500 | Eğilme momenti kapasitesi |
| Döşeme Hesabı | TS 500 | Tek/çift doğrultulu |
| Kalıp Söküm | TS 500 | Beton basınç dayanımına göre süre |
| Pas Payı | TS EN 1992-1-1 | Çevre koşuluna göre min. pas payı |

### 3. Teknik Blog
- Türkçe mühendislik makaleleri
- TBDY 2018 atıfları zorunlu
- Sayısal örnekler ve sık yapılan hatalar bölümü
- SEO: Türkçe başlık, kebab-case slug

### 4. Ruhsat Ön Fizibilite ve Daire Senaryoları
- Üretim rotası: `/hesaplamalar/tahmini-insaat-alani` (yerinde dönüşüm)
- Yeni domain sınırı: `src/lib/calculations/modules/ruhsat-on-fizibilite/`
- Aşama 5–8, `/hesaplamalar/tahmini-insaat-alani` rotasını yerinde Ruhsat Ön Fizibilite ürününe dönüştürür ve release denetimini tamamlar: progressive form, açık HEURISTIC varsayımlar, normalizasyon/motor bağlantısı, confidence/missing-data özeti, üç aday senaryo karşılaştırması, seçili darboğaz, isteğe bağlı teknik açıklanabilirlik, klavye erişimi, mobil sonuç önceliği, yerel PDF/print ve JSON dışa aktarımı sağlanır. PDF renderer kullanıcı eyleminde lazy yüklenir. URL veya `localStorage` ile proje verisi tutulmaz; otomatik taslak, backend ve JSON import V1 dışındadır.
- Domain doğrulaması: `npm run check:ruhsat-domain`
- Motor doğrulaması: `npm run check:ruhsat-engine`
- Test fortress: `npm run check:ruhsat-fortress` (tümü: `npm run check:ruhsat`)
- UI smoke: `npm run check:ruhsat-ui` (tümü: `npm run check:ruhsat-full`)
- Adversarial audit: `npm run check:ruhsat-audit`
- Tam release kapısı: `npm run check:ruhsat-release`
- Test matrisi: `docs/ruhsat-on-fizibilite/TEST_MATRIX.md`
- Uygulama durumu: `docs/ruhsat-on-fizibilite/IMPLEMENTATION_STATE.md`
- Release denetimi: `docs/ruhsat-on-fizibilite/RELEASE_AUDIT.md`

### 5. Dokümantasyon & CAD Preview V2 Modülü
- Rotalar: `/dokumantasyon`, `/dokumantasyon/dosya/[fileId]`, `/p/[token]`
- Mimari: MLightCAD doğrudan upstream motoru, LibreDWG WebWorker, akıllı fast-cache ve çok katmanlı fallback zinciri; full-viewport Document Studio entegrasyonu.
- CAD Preview V2 Hardening (Aşama 1–8 Tamamlandı — RELEASE READY):
  - **Aşama 1**: Test veri izolasyonu (`.data/dok_db.json` 1133 dosya sabit), SHA-256 fixture manifest doğrulaması.
  - **Aşama 2**: 60 FPS RAF throttle responsive büyüteç; global canvas monkeypatch kaldırıldı.
  - **Aşama 3**: Pan/zoom/fit salt-okunur UX sözleşmesi, `CadViewSettingsPanel` (renk modu, lineweight, arka plan) ve sıfır mutasyon.
  - **Aşama 4**: Telemetry loading fazları, saniye sayacı, güvenli iptal butonu, bozuk dosya sınıflandırması ve fast-cache.
  - **Aşama 5**: Hassas mesafe ölçümü (`CadPressHoldDistanceController`), 3-4-5 geometrisinde 5.000 fiziksel DOM oracle'ı, mobil tap/long-press.
  - **Aşama 6**: Türkçe Gauss çokgen alan ölçümü (`CadAreaMeasurementController`), 12.000.000,00 oracle'ı, SVG kılavuz ve mobil "Bitir" butonu.
  - **Aşama 7**: Mobil alt sheet katman çekmecesi, safe-area, 44×44 px touch target standardı, klavye focus trap & restore, screen reader etiketleri, bounded DOM (100'lük bloklar) ve CAD liste gezintisi.
  - **Aşama 8**: Birleşik gerçek release kapısı (`npm run check:cad-real-user-release`), browser matrisi doğrulaması ve yaşayan mimari hafıza.
- Dosya yöneticisi mobil sertleştirme (10 Eylül 2026, yerel): açık seçim modu bütün satır/kart/ad girişlerinde merkezi policy kullanır. Navbar ölçümlü viewport ve normal akış dock, 320px / Chromium / WebKit / yatay ekran regresyonlarıyla korunur. Ayrıntılar: `docs/DOK_MOBILE_HARDENING_2026-09-10.md`; hedefli typecheck: `npx tsc --noEmit --incremental false -p tsconfig.dok-mobile.json`.
- Telefon workspace güncellemesi (12 Eylül 2026): tek başlık, liste/iki sütunlu kart, ölçülen grup sanallaştırması, Radix paneller, geri/arama konumu ve layout içinde kalıcı yükleme kuyruğu. Yayın öncesi 214 Drive testi ve production bundle üzerinde 8 mobil kabul testi geçti. Fiziksel POCO kabulü ayrı ve beklemede; kapsam/kanıt: `docs/DOK_PHONE_WORKSPACE_2026-09-11.md`.
- Dokümantasyon UX V4 (21 Kasım 2026): `src/lib/dokumantasyon/file-categories.ts` ortak kategori/boyut sözleşmesi (`scope: "all"`, `order`, `sortBy: "type"`, `updated_at || created_at` ve Türkçe `İ/ı/I/i` normalizasyonu), masaüstü sağ tık bağlam menüsü (`context-menu.tsx`), `POST /api/dokumantasyon/bulk/copy` + pano çubuğu (`clipboard-bar.tsx`), 27 komutluk `command-registry.ts` (`copy`, `cut`, `paste`, `open-cad-v2` dahil), `?` kısayol rehberi (`shortcuts-modal.tsx`), katlanabilir gruplar/filtre çipleri/durum çubuğu (`filter-chips-bar.tsx`, `workspace-status-bar.tsx`, `explorer-skeleton.tsx`), 0-seçim/çoklu-seçim detay çekmecesi ve S1–S8 Playwright senaryo paketi (`tests/dok-drive-v3/ux-v4-*.spec.ts`). Ayrıntı: `docs/plans/dokumantasyon-ux-v4/05-UYGULAMA-DURUMU.md`.
- Dokümantasyon UX V5 (21 Kasım 2026): `file-manager.tsx` modüler ayrıştırması (`drive-checkbox.tsx`, `selection-dock.tsx`, `explorer-toolbar.tsx`, `explorer-row-card.tsx`, `quick-look-modal.tsx`, `command-palette.tsx`, `use-undo-toast.ts`); sol 3px accent seçili satır şeridi, 3-durumlu checkbox, `Tersine Çevir`, tek ekran cockpit header, `Belgeler & Tablolar` (`document`) kategorisi + katlanabilir Sidebar Klasör Ağacı + Yıldızlı/Çöp DnD hedefleri, `Space` Quick Look galeri önizleme (CAD altın motoruna 0 dokunuş), `F2` uzantı-korumalı satır içi adlandırma, `Ctrl+Z` Undo Toast, `Ctrl+K` Komut Paleti, Grid lazy image thumbnail, `Rahat/Sıkışık` yoğunluk + `dok_workspace_prefs_v5` + `?folderId=` deep-link, `Ctrl+V` pano upload, Warm Amber marquee ve `ux-v5-*.spec.ts` + 8 görsel kanıt karesi. Ayrıntı: `docs/plans/dokumantasyon-ux-v5/00-MASTER-PLAN.md`.
- Release Kapısı: `npm run check:cad-real-user-release`

### 6. Belgeler PDF Stüdyoları
- PDF alan profilleri 77 düzenlenebilir alan ve üç sabit etiketi kapsar. Stüdyo PDF verisiyle aynı revizyonda gerçek punto/glif ölçümleri taşır; boş form aynı motorla üretilir. Yerel kabul kapısı: `npm run check:belgeler-pdf`; ayrıntı: `docs/BELGELER_SISTEMI.md`.
- `/belgeler` belge önizlemeleri, `pdfjs-dist` 6.x self-hosted ESM core ve worker modüllerini `public/vendor/pdfjs/` altında kullanır; CMap, standart font, image decoder ve WASM varlıkları da aynı yerel ağaçtan yüklenir.
- Altı belge stüdyosu `src/lib/pdfjs-client.ts` ortak yükleyicisini kullanır. PDF.js loading task'leri yeni önizleme açılırken ve stüdyo kapanırken kapatılır. CDN fallback kullanılmaz.
- Vendor dağıtımında PDF.js Apache lisansı ve ilgili font/CMap/WASM lisans dosyaları korunur.
- Dokümantasyon PDF Stüdyosu v4 motoru (`src/lib/dokumantasyon/studio/pdf/engine/`) `setPageKeys` ile görünür backdrop/sharp tile anahtarlarını `Governor` tahliyesinden korur; sekme dönüşünde (`visibilitychange`) bütçeyi `%100`'e döndürüp `refresh` olayıyla sıfırlanmış tuvaller yeniden çizilir.
- Yüksek yakınlaştırmada (`tiles` modu) `view` olayı ve `viewTick` ile sayfa içi kaydırmada yeni görünür tile'lar dinamik seçilir; `maxScale` hesabı `sizesVersion` ile önbelleklenir ve düşük ölçekte mount edilen sayfa aralığı üst sınırla (`cap = 14 / 30`) tutulur.
- Sayfa döndürme (`setRotation`) ve mobil üst bar yüksekliği (`refreshPaddingTop`) motoru yeniden yaratmadan yerinde uygulanır; `getFitScale` v4'te etkin sayfanın gerçek boyutunu (`getPageSize`) kullanır ve `PdfPageHost` dinamik DPR değişimini (`useDpr`) izler.
- Klavye kısayolları (`Ctrl+Shift+-`, `PageUp/PageDown/Space/Home/End/Oklar`, `Space` basılı tutma el aracı, `F4` kenar çubuğu, imleç çıpalı `Ctrl+±` zoom) ve mobil dokunmatik ayrımı (`data-chrome-hidden`, kaydırma vs tek/çift dokunma, pinch lastik bant, jest sırasında 400 ms kalkan ve jest sonrası 250 ms programatik kaydırma koruması) `tests/pdf-v4/v5*` paketiyle doğrulanır.
- Mobilde (≤1023px) PDF üzerinde düzenleme alt sayfa editörüyle yapılır (dokunma toleransı, alanlar arası gezinme, klavyeye duyarlı konum, dondurulmuş fit ölçüsü); ayrıntı ve kabul komutları: `docs/BELGELER_SISTEMI.md` → "Mobil PDF Üzerinde Düzenleme".

### 7. 3B/2B İnteraktif Betonarme Donatı Detay Simülasyon Kütüphanesi
- Rotalar:
  - Simülasyon Kataloğu: `/kategori/araclar/simulasyonlar`
  - Kolon Detayı (C1): `/kategori/araclar/simulasyonlar/kolon-detayi`
  - Kiriş Detayı (K1): `/kategori/araclar/simulasyonlar/kiris-detayi`
  - Kolon–Kiriş Dış Birleşimi (D1): `/kategori/araclar/simulasyonlar/kolon-kiris-birlesimi`
  - Tekil Temel (T1): `/kategori/araclar/simulasyonlar/tekil-temel`
  - Perde Duvar (P1): `/kategori/araclar/simulasyonlar/perde-detayi`
  - Radye Temel (R1): `/kategori/araclar/simulasyonlar/radye-temel`
- Mimari & Sözleşme:
  - Domain `src/lib/simulations/` altında bağımsız tip ve model üreticileri (`core/types.ts`, `scenes/*`).
  - Tek veri kaynağından (`DetailModel`) hem Three.js `InstancedMesh` 3B sahnesi hem de ölçekli 2B SVG eşlemesi türetilir (`partId` bazlı kalıcı çift yönlü seçim).
  - Katman izolasyonu: Beton, Boyuna Donatı, Etriye, Filiz, Çiroz ve Ölçülendirme bağımsız olarak açılıp kapatılabilir.
  - Kesit düzlemi: Kolonda yatay `Z`, kirişte düşey `X` boyunca sonsuz ince `THREE.Plane` + kapalı beton kapak prizması.
  - Rehberli öğrenme & patlatma: 5 adımlı montaj anlatımı, açıklayıcı patlatma (`0–100%`, gerçek `mm` ölçülerini değiştirmez), `t=0..1` zaman animasyonu, `prefers-reduced-motion` uyumu.
  - Kontrollü deney & link paylaşımı: Kolon için doğrulanmış parametre aralıkları (`250–600 mm` kesit, `12–32 mm` çap, `75–200 mm` etriye aralığı); tüm sahnelerde sürümlü (`v=1`, `≤ 2 KB`) izin listeli URL kodlama/çözme.
  - Dayanıklılık: WebGL bağlam kaybında 1 kez otomatik re-instantiation, 2. kayıpta 2B yedek şema ve "3B'yi Yeniden Dene" butonu; durağan sahnede sıfır render; 12 ardışık route geçişinde sızıntısız temizlik.
  - Cihaz & Erişilebilirlik: 320/360/390/768/1366/1920 px'te 0 taşma; WebKit (Desktop/Mobile) ve Chromium tam uyumlu; iki tema (açık/koyu).
- 3B Sahne Öncelikli Stüdyo Mimarisi & TradingView Esinli Sabit UX Revizyonu (SIM-STUDIO-UX-2026-10-25):
  - Genişletilmiş stüdyo kabı: `max-w-[2400px]`; 1920px'de %75.9 dominant canvas genişliği, denetçi kapalıyken %96.6 tam ekran.
  - Tek Ekranlık Sabit Stüdyo & Bağımsız Kaydırma: Masaüstünde sayfa scroll'u kaldırılmıştır; sağ denetçi ve alt teknik dock bağımsız `overflow-y: auto; overscroll-behavior: contain;` ile kendi içinde kayar (wheel izolasyonu).
  - Azaltılmış Kamera Hassasiyeti: `rotateSpeed: 0.55` (%45 duyarlılık azaltıldı), `zoomSpeed/panSpeed: 0.65`, `0.90x / 1.10x` adımları; görünür katman sınırlarına göre akıllı sığdırma (`computeFitDistance`).
  - Kompakt Toolbar & Sol Dikey Araç Rayı: Üstte tek satır kompakt başlık ve sekme çubuğu, 36px parametre şeridi; canvas solunda 40px dikey araç rayı (`simulation-left-tool-rail`).
  - Sağ Denetçi ve Öğretim Entegrasyonu: 4. sekme olarak "Öğretim" paneli, ~95px kompakt alt dock.
  - Elastik Alt Teknik Dock: 22–48 dvh arasında tutamaç veya önayarlarla boyutlandırılabilen `simulation-bottom-dock`; 2B/3B modları arasında tek WebGL canvas korunur (`canvasCount = 1`).
  - Klavye & Mobil: `1/2/3` mod, `F` odaklan/sığdır, `?` kısayollar, hiyerarşik `ESC`; 1024–1279px'de overlay drawer; mobilde 44px touch hedefleri ve güvenli alan ofseti.
- Kalite Kapıları:
  - Model doğrulaması: `npm run check:simulations:model`
  - Arayüz ve e2e kabulü: `npm run check:simulations:ui`
  - Birleşik simülasyon testi: `npm run check:simulations`
  - Yeni stüdyo yerleşim kabul paketi: `npx playwright test --config=playwright.site.config.ts tests/site-audit/simulations-studio-layout.spec.ts`
  - Yeni stüdyo etkileşim kabul paketi: `npx playwright test --config=playwright.site.config.ts tests/site-audit/simulations-studio-interactions.spec.ts`
  - Plan ve durum takibi: `docs/simulasyonlar/studio-ux-2026-10-25/IMPLEMENTATION_STATE.md` (Aşama 01–09 tamamlandı).

### 8. İngilizce Stüdyosu
- Rota: `/ingilizce` (kilitli `h-[100dvh]` çalışma alanı kabuğu; mobilde portal üst menüsü ve global alt menü gizlenir, masaüstünde portal üst menüsü korunur).
- Sade V2 akışı: 3 ekran (Desteler, Çalışma, Kelime listesi) ve 1 ayarlar paneli (`⋯`). İki durumlu model (`biliyorum` / `bilmiyorum`; eski `emin-degilim` ve `aktif` IndexedDB/JSON kayıtları kayıpsız eşlenir), yatay kart kaydırma (`drag="x"`), son 20 işlem geri al (`↺`), deste bazlı kalıcı konum (`deckCursor`), harfe/bölüme atlama, JSON yedek dışa/içe aktarma ve "Bilmediklerimi kopyala".
- Veri kaynağı: `public/data/ingilizce-lexicon.v1.json` (9.452 kayıtlık CEFR A1–C2 kelime hazinesi, phrasal verbs, gündelik kalıplar ve doğal eşdizimler; `next.config.ts` üzerinden `public, max-age=31536000, immutable` önbellek başlığıyla sunulur).
- Kapsamlı PWA: `public/ingilizce-pwa.webmanifest` (`scope: "/ingilizce"`, `start_url: "/ingilizce"`, `max-age=3600`) ve `src/app/ingilizce-pwa-icon/[size]/route.tsx` (`180/192/512` dinamik PNG ikonları).
- Portal entegrasyonu: Tüm navigasyon yüzeylerinde (`PRIMARY_NAV_ITEMS`, `MOBILE_NAV_ITEMS`, `HomeNavbar`, `CommandPalette`) `Belgeler` hemen yanında konumlanır; `route-metadata.ts`, `search-index.ts` (`section:ingilizce`), `sitemap.ts` ve ana sayfa JSON-LD şemasına kayıtlıdır.

---

### 9. Sanal Tur

- /sanal-tur sayfası, Mustafa Selvi ikinci katındaki D10–D15 ve kat holünü Three.js ile gösterir. Ana menüden ve aramadan erişilir.
- Uygulama src/app/sanal-tur altında, statik varlıklar public/selvi altında tutulur. Model paketleri, aydınlatma atlası, yürüyüş haritası ve oda başlangıçları birbirine bağlıdır. Bunları aynı sahne sürümünden birlikte güncelleyin.
- Tıklama serbest fare bakışını başlatır. Esc imleci serbest bırakır, M kat planını açar. Mobilde sol kumanda ve sağ sürükleme eşzamanlı çalışır. map.bin yalnız mimari sınırları ve geçişleri esas alır, mobilyaları engel saymaz.
- Girişler yaklaşınca açılır. İç kapı geçişleri açıktır. Galeri güncel Three.js modelinden alınmış görüntüler içerir. 14 Aralık 2026 revizyonunda MimarKatalog 7f91e50 sürümünden tr-vitra-arkitekt-alaturka (MimarKatalog TR Mimari CAD) ve ph-wicker-basket-02 (Poly Haven CC0) kullanıldı. Clip-in tavanların 30 cm modül başlangıcı ışık verisinin RG kanallarındadır.
- Çocuk odalarında gardırop yerleşimini pencere ve perde açıklığıyla birlikte kontrol edin. Mutfak, çalışma köşesi ve aksesuar modellerinin kaynakları public/selvi/MODELS.txt dosyasındadır.
- 15 Aralık 2026 malzeme sürümünde 2 parke, 3 mobilya, 15 fırçalı metal, 16–21 cihaz paneli kanalıdır. Paneller aynı dokuya kendi UV koordinatlarıyla bağlanır. Oda ve gün ışığı değiştikçe ortam yansıması yenilenir. Dış panorama temsilidir. Model paketlerini, yüzey kodunu ve galeriyi birlikte yayımlayın.
- 18 Aralık 2026 · Normal turda alçıpan bantlar, gizli ışık yuvaları ve düz alçıpan tavanlar kaldırıldı. Kiriş, perde, duvar ve ıslak hacimlerin clip-in geometrisini koruyun. Spotlar ve antre armatürleri döşemeye bağlandı. Eski eşya aralıklarını korumak için kaldırılan yüzlerin indeksleri sıfır alanlıdır. Canlı Tur arşivinin selvi-8ee10db5 paketini değiştirmeyin.
- 18 Aralık 2026 · Sahne kataloğu /sanal-tur altında. Kaynak smitelagwar/sanal_tur 2d4bb78b. Eşyalı tur /sanal-tur/proje/mustafa-selvi, kiriş ve duvar incelemesi /sanal-tur/tasiyici, kaba inşaat yürüyüşü /sanal-tur/santiye?oda=10. Katalogdaki oda seçimi hem eşyalı hem şantiye turuna taşınır. Üyelik açıkken 014 geçişi düzen sürümlerini ekler.
- Şantiye geometrisi, bağımsız ışık atlası ve doku kaynakları public/selvi-santiye altında. kat.bin gzip sıkıştırmalı üçgenler içerir. Her köşe altı float32 değerden oluşur (x, y, z, u, v, yüzey kodu). Atlas ve geometri birlikte üretilir. beams.json içindeki 113 kimlikte K1/K2 ayrımını koruyun. Aynı kirişin parçaları aynı adı taşır. Mimari duvarlarda 20 cm bims ve 10 cm tuğla gösterilir.
- 19 Aralık 2026 · /sanal-tur/elektrik?oda=8, aynı şantiye modelinde ikinci katın elektrik planını açar. Kaynak Selvi 21 GES ve Araç Şarjı DWG, 1.2.3. kat planları, genel notlar ve pano cetvelleri. D10–D15 konumsal olarak T7–T12 ile eşleşir. D12 ve D15 için planda 25 priz, cetvelde 24 var. Bu farkı proje revizyonu olmadan kapatmayın.
- public/selvi-santiye/elektrik.json koordinatları cm. objects sırası daire, linye, tür, x, y, kot, duvar normali x ve y, oda, paftadaki x ve y, yüzey türü ve üst kot. paths daire, linye, iki uç ve isteğe bağlı uç dal bayrağı. 11 kodu zayıf akım grubudur. runs aynı yüzeydeki temsili yatay borulardır. Bağlantı şeması gerçek kanal konumu değildir. tests/sanal-tur/elektrik.test.ts içinde uçların tablo bağlantısı ve cihaz ayrımı doğrulanır. Şantiye geometrisi değişirse yüzey ve oda eşleşmelerini yenileyin.

## Mühendislik Standartları (Domain)

Tüm teknik içerik bu standartlara uymalıdır:

- **TS 500** — Betonarme yapı tasarım ve yapım kuralları
- **TBDY 2018** — Türkiye Bina Deprem Yönetmeliği
- **TS EN 1992-1-1 (Eurocode 2)** — Beton yapılar
- **TS EN 206** — Beton spesifikasyonu

Formül yazarken kaynak belirt: `// TS 500 Denklem 7.1`
Birimler: `kN`, `kNm`, `MPa`, `cm²`, `mm`

---

## Kod Kuralları

### Genel
- **UI metinleri Türkçe** — kullanıcıya İngilizce görünmemeli
- **Kod yorumları Türkçe** — `// Kolon kapasitesi hesaplanıyor`
- TypeScript strict — `any` yasak
- Component isimleri: `PascalCase` (İngilizce) → `ColumnCalculator`
- Dosya isimleri: `kebab-case` → `column-calculator.tsx`

### Next.js
- Server Component default — sadece gerektiğinde `"use client"`
- `next/image` kullan, `<img>` yasak
- `next/link` kullan, `<a>` yasak

### Calculator Kuralları
- Sıfıra bölme ve negatif değer kontrolü zorunlu
- Hata mesajları Türkçe: `"Enkesit alanı pozitif olmalıdır"`
- Formül yanına kaynak: `// TS 500 Denklem 7.1`

### D3.js
- `viewBox` responsive
- Touch event'leri dahil et
- Animasyon max 300ms
- Tooltip metinleri Türkçe

---

## Türkçe Karakter — Kritik Kontrol

```tsx
// src/app/layout.tsx
<html lang="tr">
```

```ts
// Font tanımı
const font = localFont({
  src: '...',
  subsets: ['latin', 'latin-ext'],  // latin-ext ZORUNLU
})
```

---

## Yasaklar

- ❌ Mevcut calculator formüllerini değiştirme
- ❌ Tailwind dışında CSS-in-JS
- ❌ `console.log` production'da
- ❌ Hardcoded secret / API key
- ❌ TypeScript `any`
- ❌ Mobile kıran tasarım
- ❌ Light/dark tema eşliğini bozan tek taraflı renk kullanımı
- ❌ `latin-ext` olmadan font tanımı (Türkçe karakter bozulur)

---

## Görev Tamamlama Kontrol Listesi

1. Hangi dosyalar değişti?
2. Yeni bağımlılık var mı? (`npm install xyz`)
3. `npm run build` hatasız tamamlandı mı?
4. Mobile görünüm test edildi mi?
5. Türkçe karakterler bozulmadı mı?
6. Calculator'lardan biri etkilendiyse 3 input seti test edildi mi?

---

*Son güncelleme 15 Aralık 2026 · Belgeler, İMO TS.01.01.00 tip sözleşmesi*
*Bu dosyayı güncel tutmak senin sorumluluğun — değişiklik yapınca ilgili bölümü güncelle.*


### Sadeleştirme Release Candidate CI
- Release branch: `internal-site-release-gate-20260925`.
- GitHub Actions: `.github/workflows/simplification-release-gate.yml`.
- Bu branch yalnız final clean install/build/test doğrulaması içindir; tüm gate'ler yeşil olmadan main/production'a taşınmaz.
