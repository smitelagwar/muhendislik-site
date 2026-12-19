# Selvi → Kara: yürüyüş ve kontrol sözleşmesi

Bu belge iki projenin geometrisinin aynı olduğunu söylemez. Kullanıcı alışkanlıklarını ve aynı hatanın sonraki üretim yayınında tekrarlanmaması için kabul örneklerini tanımlar. Referans: Selvi’nin çalışan `src/app/sanal-tur/tour.ts`, `interior.tsx`, `editor.ts` uygulaması ve yayımlanmış değişikliklerin farkları. Kara’nın kaynakları `src/lib/sanal-tur/suheyla-kara`, `src/app/sanal-tur/proje/suheyla-kara` ve kendi paftalı kat paketidir.

## Sürüm geçmişinde ayrılması gereken kararlar

* [Mobilyadan bağımsız yürüme, 61f3bcef](https://github.com/smitelagwar/muhendislik-site/commit/61f3bcef): Mobilyanın içinden geçilebilmesi **hâlâ geçerli**. Mimari duvar, perde, kolon, döşeme kenarı ve kapalı açıklıklardan geçilemez. Artık kullanılmayan özellik *dokunarak iki kez tıklama* yöntemidir; bu iki davranışı aynı “tarihsel” kalemle işaretlemeyin.
* [Çift başparmaklı hareket, 9a799c67](https://github.com/smitelagwar/muhendislik-site/commit/9a799c67): Sol yarıda dokunulan yerde başlayan çubuk ve sağda eşzamanlı bakış. Parmağı kaldırmak veya menüyü açmak hareketi durdurur. Çift dokunma geri getirilmez.
* [Düzenleme, 3ec9d1a9](https://github.com/smitelagwar/muhendislik-site/commit/3ec9d1a9) ve [sonraki açı/katalog davranışı, 8ee10db5](https://github.com/smitelagwar/muhendislik-site/commit/8ee10db5): Kişinin eşyadan geçebilmesi, eşyanın duvara, başka eşyaya veya kapı geçişine yerleştirilebileceği anlamına gelmez. İnceleme ışını da dolap arkasındaki elemana ulaşmamalıdır.
* [Hesaplı canlı tur, 0cd9efde](https://github.com/smitelagwar/muhendislik-site/commit/0cd9efde): Selvi’nin hesaplı tasarım kütüphanesi, bulut kayıt/sürüm ve paylaşımı Kara’nın tarayıcıya kaydedilen yerel editörüyle eşdeğer değildir. Kara’nın kullanıcı düzeni ve revizyon anahtarı korunur. Selvi koordinatlarını, oda indekslerini, montaj çizimlerini veya hareketli kapı menteşelerini diğer projeye kopyalamayın.

## Yayımdan önce

| Senaryo | Kabul |
| --- | --- |
| Yatak, koltuk, berjer, masa; taşınmış veya gizlenmiş eşya | Kişi aynı mimari yürüyüş ağı üzerinde ilerler. Duvara dik hareket eşikte durur, çapraz hareket duvar boyunca kayabilir. |
| D7 balkon kapısı | Paftadaki iki berjer **yerinde kalırken** gerçek girişten girilip çıkılır. İki berjeri 31 cm oynatan düğme yalnız mobilya önerisidir; geçiş izni değildir. |
| D6/D8/D9/D10 balkonları | Pencere bir kapı sayılmaz; bu özel bakış noktalarından dışarıya yürünmez. |
| Klavye | W/S ve ↑/↓ ileri/geri, A/D yan adım, ←/→ yerinde dönüş. Normal hız 2,25 m/s; Shift 4,1 m/s (hız ayarı 1×). M kat planını açar/kapatır, B Kara’nın yerel düzenini açar, E bağlama göre inceleme/al-bırak. |
| Fare | Normal tık imleci yakalar, Esc bırakır; Shift+tık hedefe duvar denetimli kısa yürüyüş yapar. Tekerlek hareket modunda 0,23 m adım, eşya eldeyken tutuş mesafesidir. |
| Düzenleme | Geçerli zemin gösterilirken eşyanın kendisi önden izlenir; Q ve R 90° ters yönlü dönüş, X kaydetmeden iptal, E bırakma. Duvar/kapı/diğer eşya ile çakışan veya duvar arkasında kalan bırakış reddedilir. Geri al/yinele ve eşyanın kaynak konumuna dönüş geçerli kalır. |
| Arayüz ve dokunmatik | Kat planı gerçek son konumu gösterir ve hareketi durdurur; galeride ←/→ görüntü değiştirir. Dokunmatik dik/yatay: sol çubuk ile sağ bakış bağımsızdır. |
| Değişmemesi gerekenler | Selvi’nin üç turu, Kara’nın pafta yerleri ve 27 bağlı render varlığı, elektrik evreleri, taşıyıcı incelemesi, kullanıcıların eski yerel düzenleri. |

## Tekrarlı doğrulama

1. `node --import tsx --test "tests/kara-unit/*.test.ts"` (gerçek D7 mimari berjerinde eski hata + yeni hareket; duvar ve editörün ayrı kuralları).
2. Yerelde üretim derlemesini başlatın. `KARA_TEST_URL` ile `playwright.kara.config.ts` üzerinden masaüstü ve mobil testleri çalıştırın. Geçen koşul sayısı ile platforma özgü atlananları ayırın.
3. Yayın adayında ve kanonik Vercel adresinde aynı gerçek bantları yürüyün: bir mobilya, bir duvar, gerçek iç kapı, D7 balkon iki yön, dört balkonun bakış kilidi, editör seç/taşı/iptal/yerleştir. Menü açıkken WASD konumu değiştirmemeli. Yalnız manifest, ekran görüntüsü ya da HTTP 200 bu yürüyüşün yerine geçmez.
