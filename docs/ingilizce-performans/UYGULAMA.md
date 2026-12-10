# İngilizce performans uygulaması

10 Aralık 2026 · Portal tabanı `72cf5c5f` · English kaynak tabanı `5c82ed1`

## Değişiklikler

- Sessiz destede sıradaki karta Piper sesi üretilmiyor. Otomatik İngilizce okuma, dinleme ve quiz'de yalnız gerekli sıradaki ses planlanıyor. Sonraki kartı veya quiz sorusunu bekleyen iş ekran ayrıldığında iptal ediliyor.
- Piper fonemleştirme, ONNX çıkarımı ve WAV üretimi ayrı bir tarayıcı iş parçacığında. İş kuyruğu aynı anahtarı birleştiriyor, kullanıcı isteği arka plan isteğini geçiyor ve en fazla bir bekleyen tahmini iş tutuluyor. İptal edilen ses oynatılmıyor.
- Fonem veri paketi bir iş parçacığının ömrü boyunca bir kez okunuyor. Üretilmiş Emscripten modülünün `callMain` fonksiyonu yığın alanını her çağrıda ayırdığı için modülün kendisi tekrar kullanılmadı. ONNX oturumları tahliyede serbest bırakılıyor. Model dosyaları ve ilerleme depoları kendi anahtarlarını koruyor.
- İş parçacığı çevrimdışı Piper varlıklarını Cache Storage'dan doğrudan açabiliyor. İş parçacığı oluşturulamayan ortamda tarayıcıdaki mevcut Piper yolu yedek kalıyor. Kart ekranının çıkış animasyonu quiz'in yeni başlayan sesini kesmesin diye ses temizliği ekran ayrılırken yapılıyor.

## Önce ve sonra

390 × 844 Chromium, 4× CPU ve kurulu Lessac modeli. Her sessiz deneme 12 B2 kartı. Sentez kaydı üretim önbelleği ve sayfa kaynak zamanlamasıyla izlendi.

| Ölçüm | Önce | Yerel aday |
|---|---:|---:|
| 200 ms'yi aşan ana iş parçacığı görevleri | 11 / 11 / 11 kaydedilen üç denemede | 0 / 0 / 0 |
| Fonem veri dosyası için sayfa kaynak kaydı | 12 / 12 / 12 | 0 / 0 / 0 |
| WAV önbelleğine eklenen kayıt | İzli koşuda 12 | 174 kart denemesinde 0 |
| 174 kartta Event Timing p95 | Ayrı 174 kart tabanı çalıştırılmadı | İlk 72 ms, son 80 ms |
| 174 kartta zorlanmış GC sonrası sayfa JS heap | Ölçülmedi | İlk 34,0 MiB, son 34,6 MiB |
| 174 kartta DOM | Ölçülmedi | İlk ve son 279 |

Ayrı 30 dakikalık 174 kart koşusunda, ilk sessiz düzeltme adayında ilk pencerede 62 ms süren bir görev, son pencerede sıfır uzun görev ölçüldü. Fonem veri isteği bütün pencerelerde sıfırdı. DOM ilk ve son pencerede 274 öğe, zorlanmış GC sonrası sayfa JS heap 34,0 → 33,8 MiB oldu. Bu uzun koşuda Event Timing örneği kaydedilmedi. Tablo p95 değerlerini ayrı hızlandırılmış koşudan alıyor. İlk ve son kısa koşu yalnız ölçülen tıklama olaylarını kapsıyor. Sürekli telefon kullanımının ve gerçek cihaz INP'sinin yerine geçmez. Ayrı bir 4× Chromium mikro ölçümünde sentetik 9.000 ilerleme kaydının JSON serileştirmesi ve localStorage yazımı beş tekrarda 10,1–13,7 ms sürdü. Bu ölçüm IndexedDB'yi kapsamıyor. Depolama şeması, önbellek bayt bütçesi ve animasyonlar mevcut çalışma biçimini kullanıyor. Sentetik 600 ses kaydının ayar istatistiği 138 ms asenkron sürede tamamlandı. Panelin ilk boyamasını buna bağlayan kanıt elde edilmedi.

Kelime ağı ilk açılışında `retirement` kartı için ana iş parçacığı 923 ms boyunca bloklanıyordu. Dizini 6 ms civarında çalışma dilimlerine ayırınca karşılaştırmalı ölçümde panel DOM'a 871 ms yerine 15–22 ms'de geldi. Sonuçlar iki koşuda 856–1.141 ms'de hazırdı ve 50 ms üstü görev kaydedilmedi. Ölçüt panelin DOM'a eklenmesidir. Gözlenen animasyonlu boyama zamanı ayrı bir ölçüttür. Adayda aynı kelime ailesine geçiş ve geri dönüş doğrulandı.

## İşlev kontrolleri

- 43 İngilizce testi, ilgili ESLint, üretim TypeScript ve derleme, navigasyon ve site kalitesi geçti.
- Mobil Chromium ve masaüstü Firefox'ta indirilmiş sesle elle telaffuz, otomatik okuma, dinleme, quiz ve PWA'yı çevrimdışı yeniden açma geçti. Mobil Chromium'da üç model kurulup ilk modele dönüldü ve çevrimdışı ses üretildi. Worker devre dışı bırakılan Chromium koşusunda ana iş parçacığındaki Piper yolu da çevrimdışı çalıştı.
- Son mobil Chromium worker koşusunda elle ses isteğinden gerçek oynatmaya 429 ms, hızlı-yavaş değişiminde 322 ms ve sıcak ses isabetinde 35 ms ölçüldü. Worker devre dışı koşusunda aynı üç ölçüm 1.539 / 1.149 / 28 ms. Üçüncü model sonrası tahliye koşusunda ilk sese 1.405 ms’de ulaşıldı. Bunlar birer kısa tanı koşusu, ses p95’i olarak kullanılmamalı.
- Tablet boyutunda Chromium, sentetik 9.000 eski ilerleme kaydını korudu. Kart işaretlemesi, geri alma ve B2 kaldığı yerden devamı yeniden yükleme sonrasında doğrulandı.
- Tablet boyutunda Playwright WebKit, kelime listesi ve kelime ağı gezintisini çalıştırdı. Bu Windows WebKit ortamı yerel ses indirme düğmesini devre dışı gösterdi. Fiziksel Android, iPhone, Safari kurulu PWA ve ısınma ölçümü için bağlı cihaz bulunmadı.

## Yeniden üretme

```powershell
npm run build
node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3197
# İkinci terminal
node scripts/ingilizce/check-session-performance.mjs https://muhendislik-site.vercel.app --baseline
node scripts/ingilizce/check-session-performance.mjs http://127.0.0.1:3197 --flow
node scripts/ingilizce/check-session-performance.mjs http://127.0.0.1:3197 --flow --voice-cycle
node scripts/ingilizce/check-session-performance.mjs http://127.0.0.1:3197 --network
node scripts/ingilizce/check-session-performance.mjs http://127.0.0.1:3197 --stress
node scripts/ingilizce/check-session-performance.mjs http://127.0.0.1:3197 --long
```

`ENGLISH_PERF_TRACE` bir Chromium iz dosyası yolu, `ENGLISH_PERF_REPORT` JSON sonuç yolu alır. Önceki ve aday 12 kart kayıtları geçici klasörde `english-performance-before.trace.json` ve `english-performance-after.trace.json` dosyalarında. 174 kartlık hızlandırılmış oturum `english-perf-stress.json`, 30 dakikalık oturum `english-perf-long.json` dosyasında.

## Bir sonraki AI Studio aktarımı

Ortak düzeltmeleri `piper-queue.ts`, `piper-worker-client.ts`, `piper.worker.ts`, `local-neural-tts.ts`, `speech.ts`, `study-screen.tsx`, `audio-quiz-screen.tsx` `voice-manager.tsx`, `word-network.ts` ve `word-network-panel.tsx` üzerinde koru. `english-app.tsx` içindeki rota yaşam döngüsü temizliğini Next.js uyarlamasıyla birleştir. Kaynak uygulamada hareket içe aktarımı `motion/react`, portalda `framer-motion`. Kaynak projede Vite PWA çıktısını ve worker/chunk önbelleğini kendi üretim derlemesinde doğrula. GitHub English deposuna yazılmadı.
