# Mustafa Selvi · Bitmiş dış cephe

[Projeyi aç](https://muhendislik-site.vercel.app/sanal-tur/proje/mustafa-selvi/dis-cephe). Sahne tüm binayı kapsar: zeminde üç dükkân ve ayrı konut girişi, üstte altışar daireli üç konut katı ve kırma çatı. İç mekân turları bundan bağımsızdır.

## Gezinti
On bir hazır görüş: genel, dört cephe, çatı, vitrin, pencere, bina girişi, yaya göz hizası ve saçak detayı. Kamerayı çevirmek için sürükleyin; tekerlek veya iki parmakla yaklaşın. Klavyeyle sahneye odaklanıp okları ve +/− tuşlarını kullanın; Home genel görünüme döner. Seçili hazır bakışın adresi paylaşılabilir. Hazır bakışlar arasında geçerken kamera binanın dışından döner. Sahne gizlendiğinde veya görüntü kartı bağlamı geçici olarak kaybolduğunda kontrollerin görünmez bir modelde işlem yapmaması gerekir.

## Rapordan duvar kesitini okumak
Model bilgisi > Duvarın yalıtım kesiti. İki duvar tipi karşılaştırılabilir: DH-1 tuğla, DH-2 betonarme. Katman genişlikleri rapordaki kalınlıklarla orantılıdır. Isı yalıtım raporu her iki tip için 13 cm XPS verir. Mimari kesitte 20 cm nominal tuğla, raporda 19 cm görülür. Güncel tasarım isteği EPS üzerine dış sıva ve boya görünüşüdür; rapordaki XPS tarifi değişmemiştir. Model, EPS için bir kalınlık veya eşdeğerlik iddiasında bulunmaz. Bu tarif balkonun bütün yüzlerine genellenmez; sahada uygulanmışlığın veya ısıl performansın kanıtı değildir.

## Kaynak ve görsel tercih
Konut/dükkân ayrımı, doğramalar, çatı kırıkları, bacalar ve balkon dönüşleri mimari paftadan; GES modülleri elektrik planından türetilmiştir. İki panelin mimari bacayla küçük izdüşüm çakışması belgelerde de vardır: model iki kaydı korur. Kırık beyaz, grafit ve sıcak vurgu tonları, perde/teşhir malzemeleri, çevre zemini, ışık ve küçük donanım ayrıntıları temsildir. Yaya bakışı ticaret cephesinin tamamını, saçak bakışı kiremit bitimini ve baca eteklerini, geri çekilmiş vitrin bakışı doğrama başlığını ve giriş eşiğini birlikte gösterir. Vitrinler gerçek bir işletmeyi tasvir etmez. Işık kaynağı olarak kullanılan [Poly Haven gökyüzü](https://polyhaven.com/a/kloppenheim_06_puresky) CC0'dır; parselin fotoğrafı değildir.

## Yakın çevre
Mimari vaziyet planının çizili proje çevresi, iki yol cephesi, yaklaşım/otopark çizgileri ve ağaç simgeleri bina ile aynı yerel koordinatlara oturtuldu. Çatı izdüşümüyle 20 plan köşesi çakışır. Her bir 2,5 × 5 m'lik 44 park yeri ve 27 simgesel ağaç konumu korunur. Paftadaki 20 ve 25 m plan genişlikleri ölçülmüş asfalt genişlikleri değildir. Yol yüzeyi, bordür, bitki boy ve türü öneri/temsil; yakın sokak panoramaları anlık saha ölçümü veya parsel tespiti değildir. Bilinmeyen komşu yapı cepheleri eklenmedi. Üstteki ağaç düğmesi ile vaziyet katmanı kapatılıp binaya tek başına bakılabilir.

## Sürüm kabulü
- `node scripts/check-selvi-facade.mjs`: on bir bakış, izinli dört varlık, gerçek gömülü görüntüler, geçerli materyal ve AO örnekleyicileri, GLB bütünlüğü.
- `node scripts/check-selvi-exterior-camera.mjs`: kamera uçları kadar karşılıklı geçişin ara noktaları ve gezinme sınırları.
- `node scripts/probe-selvi-exterior.cjs <sunucu> <geçici-çıktı-klasörü>`: gerçek tarayıcıda dokunmadan seçili bakışın korunması, ışık/kamera ve kaynak kaybından dönüş.
- Geometride 12 kısa L-balkon yan dönüşünün alçak duvar ve korkuluk olarak okunması, yağmur oluğunun üstten açık olması, giriş rampası dikmelerinin ve kaldırım bordürünün zemine basması tekrar denetlenir. Eski turların girdileri değiştirilmez.
- Yalnızca kullanıma hazır türetilmiş GLB, HDR, kapak görseli ve gezinme bilgisi yayımlanır. Özel CAD, Blender ve kaynak raporları public dizine konmaz.
