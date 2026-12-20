# İhsan Erbulut: tekrar edilebilir yayın kontrolleri

Bu kontrol listesi +5,80 m kotunda D11–D14 ve ortak alana ait sanal tur içindir. İnşa edilmiş durum veya saha uygunluk belgesi değildir.

- Elektrik panelinde tüm daireleri ve ortak holü ayrı ayrı dene. Paftadaki 207 işaret, numaralı bir devreye atanamayanlar da dahil, ulaşılabilir olmalı. 3B konumu doğrulanmayan öğede 3B montaj veya plakaya odaklanma sözü verme. Paftadaki çizili şema izi, döşeme içindeki fiili boru güzergâhı değildir.
- Mutfakta yürüyüp dön; görünümler arasında geçerken ve şantiye → taşıyıcı inceleme → şantiye dönüşünde aynı yer ve bakışı koru. Daire değiştirince görünmeyen eski dairenin eşyasını listeden alıp taşıma. Çarpışma yürüyen kişi için değil, duvar/taşıyıcı ve eşya yerleştirmesi için uygulanır: kişi eşyanın içinden geçebilir, duvardan geçemez.
- Tüm katmanlarda kiriş/kolon/perde kaydına klavyeden eriş. Bir daireden diğerine kadraj alınca eski elemanın bilgi kartı kalkmalı; kapatılan katmanın elemanları seçilememeli. 54 kiriş, 10 kolon ve 21 perde paftadan gelir.
- Yardım, kat planı ve elektrik penceresinde ileri ve geri sekme, Escape ve odak dönüşünü doğrula. Görüntü bağlamını yitirip yeniden açınca evre göstergesi ile gerçek sahne aynı evrede olmalı.
- Görsel sürüm ve kullanıcı yerleşimi farklı kimliklerdir. Eski düzenin kimliğini yalnız mobilya ankrajları, dönüşleri, yürüme ağı ve düzenleme çitleri aynı kalmışsa paylaş. Yeni kat, farklı pafta veya taşınmış ankraj eski yerleşimi doğrudan devralmamalı.
- Aynı masaüstünde önceki ve yeni sürümü aynı kamerayla gerçek çizim üzerinden kıyasla; dokunmatik emülasyonu gerçek telefon performansı olarak raporlama. Cihaz, çözünürlük, süre ve görsel ayarları not et.
- Yeni paket ve kaynak tespiti özel çalışma dosyalarından ayrı tutulur. 3B/2B teslim dosyalarının boyut ve içerik özetleri manifestle birebir eşleşmeli. Kullanımda olmayan arşivi veya ham paftayı halka açık dizine koyma.
- Üretim önizlemesinde yeni projeyi ve Selvi/Kara görünümlerini doğrula; dağıtımdan sonra kanonik alan adını aynı sürüm ve içerik özetleriyle, yeniden gerçek tarayıcıdan kontrol et.

Yerel üretim sunucusunda: `node --import tsx --test "tests/erbulut/*.test.ts" "tests/kara-unit/*.test.ts"`. Tarayıcı: `npx playwright test --config=playwright.erbulut.config.ts`; `ERBULUT_TEST_URL` ile kontrol adresini seçin.
