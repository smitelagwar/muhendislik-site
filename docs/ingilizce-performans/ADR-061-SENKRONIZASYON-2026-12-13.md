# ADR-061 — English kaynak senkronizasyonu (13 Aralık 2026)

- Kaynak: `smitelagwar/english@ef26267253a26ca3f25c7b68eebc1edae48942e0`
- Önceki kaynak: `6eeeeb4118ea87bc23819822755b306c1988e5eb`
- Hedef taban: `aecbaeea5d72759d63223977bbcf840f81be1858`
- Kaynak delta: 50 dosya. 48 uygulama/test/varlık dosyası aktarıldı; kaynak değişiklik günlüğü ve Vite dev-dist servis çalışanı portalın kendi belgeleri ve Next.js PWA altyapısı nedeniyle doğrudan taşınmadı.
- Yeni eklenen kaynak dosyaları ve görsellerin blob SHA'ları kaynakla eşleşiyor; değiştirilen dosyalarda kaynak delta'sı ve portal uyarlamaları üç yönlü satır karşılaştırmasıyla birleştirildi.
- Korunan uyarlamalar: Piper worker, iptal edilebilir prefetch, çıkışta ses durdurma, next-themes eşitleme, hydration uyumu, portal servis çalışanı, mevcut veri ve lexicon.
- Gramer yol haritası, dersler, atölye/laboratuvarlar, hata defteri/SRS, sesli quiz otomatik ilerleme ve ayarlar için kaynak testleri eklendi veya güncellendi.
- Doğrulama: dosya kapsamı ve yeni blob eşliği kontrol edildi. Typecheck, lint, üretim derlemesi, testler ve tarayıcı kabulü bu kayıt oluşturulurken henüz çalıştırılmadı; CI/deployment kayıtları gerçek sonuç için esas alınmalıdır.


### İlk CI bulguları ve uyarlama
İlk kontrolde 13 React lint hatası bulundu. Soru ve oturum kimliklerine göre key ile yeniden başlatma, kontrollü prop geçişleri, zamanlayıcı üzerinden saat ve depolama senkronizasyonu ile düzeltildi. Body portalındaki kelime modalına İngilizce tema kapsamı ve katman sırası eklendi. Tam repo informational typecheck CAD/Doküman testlerinde hatalar bildirdi; bu modüller değiştirilmedi. Yeni CI sonucu bekleniyor.
