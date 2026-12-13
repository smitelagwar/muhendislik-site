import type { GrammarPatternExample } from "./grammar-lab-types";

export interface MinimalPairExampleSet {
  side0: GrammarPatternExample[];
  side1: GrammarPatternExample[];
}

/**
 * Minimal Çiftler (A1–B1 · 18 çift × 10 örnek = 180 hazır bağlamlı cümle).
 * Kullanıcı bir karta (ör. "a few" veya "few") tıkladığında bu örnekleri
 * sesli olarak hazır biçimde inceler.
 */
export const MINIMAL_PAIR_EXAMPLES_CORE: Record<string, MinimalPairExampleSet> = {
  // ================= A1 =================
  "mp-a1-01": {
    side0: [
      {
        en: "Few people understood the complex tax form on the first try.",
        tr: "İlk denemede karmaşık vergi formunu neredeyse hiç kimse anlamadı.",
        highlight: "Few people",
        contextTr: "Günlük",
        noteTr: "Olumsuz/yetersiz vurgu: beklenen kadar kişi anlamadı.",
      },
      {
        en: "She has few regrets about leaving that stressful job.",
        tr: "O stresli işten ayrıldığı için neredeyse hiç pişmanlığı yok.",
        highlight: "few regrets",
        contextTr: "İş",
      },
      {
        en: "Very few trains run after midnight in this small town.",
        tr: "Bu küçük kasabada gece yarısından sonra neredeyse hiç tren çalışmıyor.",
        highlight: "Very few trains",
        contextTr: "Seyahat",
      },
      {
        en: "There are few quiet cafés left near the main square.",
        tr: "Ana meydan yakınında neredeyse hiç sakin kafe kalmadı.",
        highlight: "few quiet cafés",
        contextTr: "Şehir",
      },
      {
        en: "Few students answered the bonus question correctly.",
        tr: "Bonus soruyu doğru yanıtlayan öğrenci sayısı yok denecek kadar azdı.",
        highlight: "Few students",
        contextTr: "Eğitim",
      },
    ],
    side1: [
      {
        en: "I still have a few minutes before my bus arrives, so let's chat.",
        tr: "Otobüsüm gelmeden önce birkaç dakikam daha var, hadi biraz sohbet edelim.",
        highlight: "a few minutes",
        contextTr: "Günlük",
        noteTr: "Olumlu ton: konuşmaya yetecek kadar zaman var.",
      },
      {
        en: "Could you lend me a few coins for the parking meter?",
        tr: "Parkmetre için bana birkaç bozuk para verebilir misin?",
        highlight: "a few coins",
        contextTr: "Günlük",
      },
      {
        en: "A few colleagues stayed late to help me finish the presentation.",
        tr: "Birkaç iş arkadaşım sunumu bitirmeme yardım etmek için geç saate kadar kaldı.",
        highlight: "A few colleagues",
        contextTr: "İş",
      },
      {
        en: "She packed a few warm sweaters in case the evenings get chilly.",
        tr: "Akşamlar serinlerse diye yanına birkaç sıcak kazak koydu.",
        highlight: "a few warm sweaters",
        contextTr: "Seyahat",
      },
      {
        en: "Only a few seats remain for Saturday's evening concert.",
        tr: "Cumartesi akşamki konser için sadece birkaç koltuk kaldı.",
        highlight: "a few seats",
        contextTr: "Kültür",
      },
    ],
  },

  "mp-a1-02": {
    side0: [
      {
        en: "The dentist always sees patients right on time.",
        tr: "Diş hekimi hastalarını her zaman tam randevu saatinde alır.",
        highlight: "on time",
        contextTr: "Günlük",
      },
      {
        en: "Please make sure the monthly rent is paid on time.",
        tr: "Lütfen aylık kiranın tam gününde ödendiğinden emin ol.",
        highlight: "on time",
        contextTr: "Finans",
      },
      {
        en: "Despite the rain, the morning ferry left on time at 07:30.",
        tr: "Yağmura rağmen sabah vapuru tam saatinde, 07:30'da kalktı.",
        highlight: "on time",
        contextTr: "Seyahat",
      },
      {
        en: "Our team prides itself on delivering every milestone on time.",
        tr: "Ekibimiz her aşamayı tam takviminde teslim etmekle gurur duyar.",
        highlight: "on time",
        contextTr: "İş",
      },
      {
        en: "The ceremony started on time, even though a few guests were still parking.",
        tr: "Birkaç davetli hâlâ park ediyor olsa da tören tam saatinde başladı.",
        highlight: "on time",
        contextTr: "Etkinlik",
      },
    ],
    side1: [
      {
        en: "We reached the pharmacy just in time before it closed.",
        tr: "Eczane kapanmadan hemen önce tam ucu ucuna yetiştik.",
        highlight: "in time",
        contextTr: "Günlük",
      },
      {
        en: "She braked just in time to avoid hitting the stray dog.",
        tr: "Sokak köpeğine çarpmamak için son anda fren yaptı.",
        highlight: "in time",
        contextTr: "Trafik",
      },
      {
        en: "Will the package arrive in time for her birthday dinner?",
        tr: "Paket onun doğum günü yemeğine yetişecek şekilde ulaşır mı?",
        highlight: "in time",
        contextTr: "Günlük",
      },
      {
        en: "We got to the hilltop in time to watch the sunrise.",
        tr: "Gün doğumunu izlemeye yetişecek şekilde tepeye vardık.",
        highlight: "in time",
        contextTr: "Seyahat",
      },
      {
        en: "Thankfully, the engineer spotted the leak in time to prevent damage.",
        tr: "Neyse ki mühendis hasarı önleyecek kadar erken bir anda sızıntıyı fark etti.",
        highlight: "in time",
        contextTr: "İş",
      },
    ],
  },

  "mp-a1-03": {
    side0: [
      {
        en: "I bought a notebook and two black pens on my way home.",
        tr: "Eve giderken bir defter ve iki siyah kalem aldım.",
        highlight: "a notebook",
        contextTr: "Günlük",
      },
      {
        en: "Is there a pharmacy open around here on Sunday evenings?",
        tr: "Pazar akşamları buralarda açık herhangi bir eczane var mı?",
        highlight: "a pharmacy",
        contextTr: "Şehir",
      },
      {
        en: "She wants to adopt a calm older dog from the shelter.",
        tr: "Barınaktan sakin, yaşça büyük bir köpek sahiplenmek istiyor.",
        highlight: "a calm older dog",
        contextTr: "Günlük",
      },
      {
        en: "He works as a graphic designer for a publishing house.",
        tr: "Bir yayınevinde grafik tasarımcı olarak çalışıyor.",
        highlight: "a graphic designer",
        contextTr: "İş",
      },
      {
        en: "We stopped at a small roadside bakery for fresh simit.",
        tr: "Taze simit için yol kenarında küçük bir fırında durduk.",
        highlight: "a small roadside bakery",
        contextTr: "Seyahat",
      },
    ],
    side1: [
      {
        en: "Could you pass me the salt next to your plate?",
        tr: "Tabağının yanındaki tuzu bana uzatabilir misin?",
        highlight: "the salt",
        contextTr: "Günlük",
      },
      {
        en: "The notebook I bought yesterday already fell apart.",
        tr: "Dün aldığım (o) defter şimdiden dağıldı.",
        highlight: "The notebook",
        contextTr: "Günlük",
      },
      {
        en: "Please turn off the kitchen light before leaving.",
        tr: "Çıkmadan önce lütfen mutfak ışığını kapat.",
        highlight: "the kitchen light",
        contextTr: "Ev",
      },
      {
        en: "The manager who interviewed me called this morning.",
        tr: "Benimle mülakat yapan müdür bu sabah aradı.",
        highlight: "The manager",
        contextTr: "İş",
      },
      {
        en: "We loved the hotel you recommended in Kaş.",
        tr: "Kaş'ta önerdiğin oteli çok sevdik.",
        highlight: "the hotel",
        contextTr: "Seyahat",
      },
    ],
  },

  "mp-a1-04": {
    side0: [
      {
        en: "I could hear the neighbor's piano through the thin wall.",
        tr: "İnce duvardan komşunun piyanosunu duyabiliyordum.",
        highlight: "hear",
        contextTr: "Ev",
      },
      {
        en: "Speak a bit louder — I can't hear you over the traffic.",
        tr: "Biraz daha yüksek konuş — trafik gürültüsünden seni duyamıyorum.",
        highlight: "hear",
        contextTr: "Günlük",
      },
      {
        en: "Did you hear that strange click when the heater turned on?",
        tr: "Isıtıcı açıldığında o garip tık sesini duydun mu?",
        highlight: "hear",
        contextTr: "Ev",
      },
      {
        en: "We heard sirens outside around three in the morning.",
        tr: "Sabah üçe doğru dışarıdan siren sesleri duyduk.",
        highlight: "heard",
        contextTr: "Şehir",
      },
      {
        en: "I was glad to hear that your surgery went smoothly.",
        tr: "Ameliyatının sorunsuz geçtiğini duyduğuma sevindim.",
        highlight: "hear",
        contextTr: "Sohbet",
      },
    ],
    side1: [
      {
        en: "She listens to classical violin recordings while reading.",
        tr: "Okurken klasik keman kayıtları dinler.",
        highlight: "listens to",
        contextTr: "Kültür",
      },
      {
        en: "Please listen to the safety instructions carefully before takeoff.",
        tr: "Kalkıştan önce lütfen güvenlik talimatlarını dikkatle dinleyin.",
        highlight: "listen to",
        contextTr: "Seyahat",
      },
      {
        en: "I listened to the entire interview on my commute home.",
        tr: "Eve dönüş yolunda röportajın tamamını dinledim.",
        highlight: "listened to",
        contextTr: "Günlük",
      },
      {
        en: "Good leaders listen to feedback before making big changes.",
        tr: "İyi liderler büyük değişiklikler yapmadan önce geri bildirimleri dinler.",
        highlight: "listen to",
        contextTr: "İş",
      },
      {
        en: "Are you listening to me, or are you still reading emails?",
        tr: "Beni dinliyor musun, yoksa hâlâ e-posta mı okuyorsun?",
        highlight: "listening to",
        contextTr: "Sohbet",
      },
    ],
  },

  "mp-a1-05": {
    side0: [
      {
        en: "May I borrow your pen for a second to sign this receipt?",
        tr: "Bu makbuzu imzalamak için bir saniyeliğine kalemini ödünç alabilir miyim?",
        highlight: "borrow",
        contextTr: "Günlük",
      },
      {
        en: "I borrowed three history books from the municipal library.",
        tr: "Belediye kütüphanesinden üç tarih kitabı ödünç aldım.",
        highlight: "borrowed",
        contextTr: "Eğitim",
      },
      {
        en: "She had to borrow an umbrella because the rain started suddenly.",
        tr: "Yağmur aniden başladığı için bir şemsiye ödünç almak zorunda kaldı.",
        highlight: "borrow",
        contextTr: "Günlük",
      },
      {
        en: "He rarely borrows money from friends unless it is an emergency.",
        tr: "Acil bir durum olmadıkça arkadaşlarından nadiren borç alır.",
        highlight: "borrows",
        contextTr: "Finans",
      },
      {
        en: "Can we borrow two folding chairs for the balcony tonight?",
        tr: "Bu akşam balkon için iki katlanır sandalye ödünç alabilir miyiz?",
        highlight: "borrow",
        contextTr: "Ev",
      },
    ],
    side1: [
      {
        en: "I can lend you my travel adapter if you're flying to London.",
        tr: "Londra'ya uçuyorsan sana seyahat adaptörümü ödünç verebilirim.",
        highlight: "lend",
        contextTr: "Seyahat",
      },
      {
        en: "My sister lent me her hiking boots for the weekend trip.",
        tr: "Kız kardeşim hafta sonu gezisi için yürüyüş botlarını bana ödünç verdi.",
        highlight: "lent",
        contextTr: "Günlük",
      },
      {
        en: "Banks are cautious about lending large sums without collateral.",
        tr: "Bankalar teminat olmadan büyük tutarlar ödünç verme konusunda temkinlidir.",
        highlight: "lending",
        contextTr: "Finans",
      },
      {
        en: "Would you mind lending me your notes from Tuesday's seminar?",
        tr: "Salı günkü seminerin notlarını bana ödünç vermenin sakıncası olur mu?",
        highlight: "lending",
        contextTr: "Eğitim",
      },
      {
        en: "She always lends a helping hand whenever a neighbor moves in.",
        tr: "Bir komşu taşındığında her zaman yardım elini uzatır.",
        highlight: "lends",
        contextTr: "Günlük",
      },
    ],
  },

  "mp-a1-06": {
    side0: [
      {
        en: "Everyone makes mistakes when learning a new programming language.",
        tr: "Yeni bir programlama dili öğrenirken herkes hata yapar.",
        highlight: "makes mistakes",
        contextTr: "Eğitim",
      },
      {
        en: "Let's make an appointment with the eye doctor for next week.",
        tr: "Gelecek hafta için göz doktorundan randevu alalım.",
        highlight: "make an appointment",
        contextTr: "Sağlık",
      },
      {
        en: "She made a huge effort to welcome every new team member.",
        tr: "Her yeni ekip üyesini karşılamak için büyük çaba gösterdi.",
        highlight: "made a huge effort",
        contextTr: "İş",
      },
      {
        en: "Could you please not make so much noise while the baby sleeps?",
        tr: "Bebek uyurken lütfen bu kadar gürültü yapmasan olur mu?",
        highlight: "make so much noise",
        contextTr: "Ev",
      },
      {
        en: "We have made steady progress on the mobile redesign this month.",
        tr: "Bu ay mobil yeniden tasarımda istikrarlı ilerleme kaydettik.",
        highlight: "made steady progress",
        contextTr: "İş",
      },
    ],
    side1: [
      {
        en: "I usually do the dishes right after dinner so the sink stays clear.",
        tr: "Lavabo temiz kalsın diye bulaşıkları genelde yemekten hemen sonra yıkarım.",
        highlight: "do the dishes",
        contextTr: "Ev",
      },
      {
        en: "Before buying a used car, do thorough research on its service history.",
        tr: "İkinci el araba almadan önce servis geçmişi hakkında kapsamlı araştırma yap.",
        highlight: "do thorough research",
        contextTr: "Günlük",
      },
      {
        en: "Could you do me a quick favor and check the lock downstairs?",
        tr: "Bana küçük bir iyilik yapıp aşağıdaki kilidi kontrol edebilir misin?",
        highlight: "do me a quick favor",
        contextTr: "Sohbet",
      },
      {
        en: "He does twenty minutes of stretching every morning.",
        tr: "Her sabah yirmi dakika esneme hareketi yapar.",
        highlight: "does twenty minutes of stretching",
        contextTr: "Sağlık",
      },
      {
        en: "She did her best to explain the billing rules patiently.",
        tr: "Faturalandırma kurallarını sabırla açıklamak için elinden geleni yaptı.",
        highlight: "did her best",
        contextTr: "İş",
      },
    ],
  },

  // ================= A2 =================
  "mp-a2-01": {
    side0: [
      {
        en: "The children got bored during the three-hour delay at the airport.",
        tr: "Çocuklar havaalanındaki üç saatlik gecikmede sıkıldılar.",
        highlight: "bored",
        contextTr: "Seyahat",
      },
      {
        en: "I was surprised to see how calm he stayed under pressure.",
        tr: "Baskı altında ne kadar sakin kaldığını görünce şaşırdım.",
        highlight: "surprised",
        contextTr: "İş",
      },
      {
        en: "She felt exhausted after hiking twelve kilometers uphill.",
        tr: "On iki kilometre yokuş yukarı yürüdükten sonra bitkin hissetti.",
        highlight: "exhausted",
        contextTr: "Spor",
      },
      {
        en: "Are you interested in joining our Sunday photography walk?",
        tr: "Pazar günkü fotoğraf yürüyüşümüze katılmakla ilgileniyor musun?",
        highlight: "interested",
        contextTr: "Sosyal",
      },
      {
        en: "We were genuinely excited when the parcel finally arrived.",
        tr: "Paket sonunda ulaştığında gerçekten heyecanlandık.",
        highlight: "excited",
        contextTr: "Günlük",
      },
    ],
    side1: [
      {
        en: "That documentary looked boring at first, but the ending was brilliant.",
        tr: "O belgesel başta sıkıcı görünüyordu ama sonu harikaydı.",
        highlight: "boring",
        contextTr: "Kültür",
      },
      {
        en: "Moving apartments in August heat is an exhausting experience.",
        tr: "Ağustos sıcağında ev taşımak yorucu bir deneyimdir.",
        highlight: "exhausting",
        contextTr: "Günlük",
      },
      {
        en: "She shared a fascinating article about ancient Roman concrete.",
        tr: "Antik Roma betonu hakkında büyüleyici bir makale paylaştı.",
        highlight: "fascinating",
        contextTr: "Bilim",
      },
      {
        en: "The error message was confusing because it gave no clue what failed.",
        tr: "Hata mesajı neyin bozulduğuna dair ipucu vermediği için kafa karıştırıcıydı.",
        highlight: "confusing",
        contextTr: "Teknoloji",
      },
      {
        en: "It was surprising how quickly the team adapted to the new workflow.",
        tr: "Ekibin yeni iş akışına bu kadar çabuk alışması şaşırtıcıydı.",
        highlight: "surprising",
        contextTr: "İş",
      },
    ],
  },

  "mp-a2-02": {
    side0: [
      {
        en: "She has worked at the maritime museum since September.",
        tr: "Eylül ayından beri deniz müzesinde çalışıyor.",
        highlight: "since September",
        contextTr: "İş",
      },
      {
        en: "It hasn't rained a single drop here since last Tuesday.",
        tr: "Geçen salıdan beri buraya tek damla yağmur yağmadı.",
        highlight: "since last Tuesday",
        contextTr: "Hava",
      },
      {
        en: "I've loved jazz music since I attended my first live concert.",
        tr: "İlk canlı konserime gittiğimden beri caz müziği seviyorum.",
        highlight: "since I attended",
        contextTr: "Kültür",
      },
      {
        en: "He has worn glasses since he was eight years old.",
        tr: "Sekiz yaşından beri gözlük takıyor.",
        highlight: "since he was eight",
        contextTr: "Günlük",
      },
      {
        en: "Prices in the coastal district have doubled since 2021.",
        tr: "Sahil bölgesindeki fiyatlar 2021'den beri iki katına çıktı.",
        highlight: "since 2021",
        contextTr: "Ekonomi",
      },
    ],
    side1: [
      {
        en: "She has worked at the maritime museum for four years.",
        tr: "Dört yıldır deniz müzesinde çalışıyor.",
        highlight: "for four years",
        contextTr: "İş",
      },
      {
        en: "We waited at the ferry terminal for nearly forty minutes.",
        tr: "Vapur iskelesinde neredeyse kırk dakika bekledik.",
        highlight: "for nearly forty minutes",
        contextTr: "Seyahat",
      },
      {
        en: "I haven't seen my university roommate for ages.",
        tr: "Üniversitedeki oda arkadaşımı yıllardır görmedim.",
        highlight: "for ages",
        contextTr: "Sohbet",
      },
      {
        en: "Keep the dough covered in a warm spot for two hours.",
        tr: "Hamuru iki saat boyunca ılık bir yerde üstü kapalı bekletin.",
        highlight: "for two hours",
        contextTr: "Mutfak",
      },
      {
        en: "They rented a stone house in Ayvalık for the whole summer.",
        tr: "Tüm yaz boyunca Ayvalık'ta bir taş ev kiraladılar.",
        highlight: "for the whole summer",
        contextTr: "Tatil",
      },
    ],
  },

  "mp-a2-03": {
    side0: [
      {
        en: "She said that the train might be delayed by ten minutes.",
        tr: "Trenin on dakika gecikebileceğini söyledi.",
        highlight: "said that",
        contextTr: "Seyahat",
      },
      {
        en: "What did the technician say about the noisy fan?",
        tr: "Teknisyen gürültülü fan hakkında ne söyledi?",
        highlight: "say about",
        contextTr: "Ev",
      },
      {
        en: "He said goodbye to everyone before heading to the airport.",
        tr: "Havaalanına gitmeden önce herkese hoşça kal dedi.",
        highlight: "said goodbye",
        contextTr: "Günlük",
      },
      {
        en: "The sign says that photography is prohibited inside the gallery.",
        tr: "Tabelada galeri içinde fotoğraf çekmenin yasak olduğu yazıyor.",
        highlight: "says that",
        contextTr: "Kültür",
      },
      {
        en: "She said to me that she needed another day to review the draft.",
        tr: "Bana taslağı incelemek için bir güne daha ihtiyacı olduğunu söyledi.",
        highlight: "said to me",
        contextTr: "İş",
      },
    ],
    side1: [
      {
        en: "Could you tell me where the nearest metro entrance is?",
        tr: "En yakın metro girişinin nerede olduğunu bana söyleyebilir misiniz?",
        highlight: "tell me",
        contextTr: "Şehir",
      },
      {
        en: "She told the whole class a funny story about her first flight.",
        tr: "Tüm sınıfa ilk uçuşuyla ilgili komik bir hikâye anlattı.",
        highlight: "told the whole class",
        contextTr: "Eğitim",
      },
      {
        en: "Always tell the truth, even when the update is inconvenient.",
        tr: "Gelişme hoş olmasa bile her zaman doğruyu söyle.",
        highlight: "tell the truth",
        contextTr: "İş",
      },
      {
        en: "I told him twice to back up his files before updating.",
        tr: "Güncellemeden önce dosyalarını yedeklemesini ona iki kez söyledim.",
        highlight: "told him",
        contextTr: "Teknoloji",
      },
      {
        en: "Nobody told us that the bridge was closed for maintenance.",
        tr: "Köprünün bakım için kapalı olduğunu bize kimse söylemedi.",
        highlight: "told us",
        contextTr: "Trafik",
      },
    ],
  },

  "mp-a2-04": {
    side0: [
      {
        en: "We have very little time left before the boarding gate closes.",
        tr: "Uçağa biniş kapısı kapanmadan önce neredeyse hiç zamanımız kalmadı.",
        highlight: "very little time",
        contextTr: "Seyahat",
      },
      {
        en: "There is little hope of finishing the bridge before winter.",
        tr: "Köprüyü kıştan önce bitirmek için neredeyse hiç umut yok.",
        highlight: "little hope",
        contextTr: "Haber",
      },
      {
        en: "He showed little interest in negotiating a compromise.",
        tr: "Bir uzlaşma müzakere etmeye neredeyse hiç ilgi göstermedi.",
        highlight: "little interest",
        contextTr: "İş",
      },
      {
        en: "Little progress was made until a dedicated lead took charge.",
        tr: "Özel bir lider sorumluluk alana kadar neredeyse hiç ilerleme sağlanmadı.",
        highlight: "Little progress",
        contextTr: "Proje",
      },
      {
        en: "She got little sleep last night because of the thunderstorm.",
        tr: "Fırtına yüzünden dün gece neredeyse hiç uyuyamadı.",
        highlight: "little sleep",
        contextTr: "Günlük",
      },
    ],
    side1: [
      {
        en: "Add a little lemon juice to brighten the lentil soup.",
        tr: "Mercimek çorbasına ferahlık katmak için biraz limon suyu ekle.",
        highlight: "a little lemon juice",
        contextTr: "Mutfak",
      },
      {
        en: "With a little patience, you'll master English rhythm naturally.",
        tr: "Biraz sabırla İngilizce ritmini doğal biçimde kavrayacaksın.",
        highlight: "a little patience",
        contextTr: "Eğitim",
      },
      {
        en: "I speak a little Italian — enough to order food and ask directions.",
        tr: "Biraz İtalyanca konuşuyorum — yemek sipariş etmeye ve yol sormaya yetecek kadar.",
        highlight: "a little Italian",
        contextTr: "Seyahat",
      },
      {
        en: "Could you turn the heating up a little? It's chilly in here.",
        tr: "Kaloriferi biraz açabilir misin? Burası serin.",
        highlight: "a little",
        contextTr: "Ev",
      },
      {
        en: "She saved a little money each month to fund her ceramics studio.",
        tr: "Seramik atölyesini kurmak için her ay biraz para biriktirdi.",
        highlight: "a little money",
        contextTr: "Finans",
      },
    ],
  },

  "mp-a2-05": {
    side0: [
      {
        en: "Don't cook dinner — I've already ordered soup and salad.",
        tr: "Akşam yemeği yapma — ben çoktan çorba ve salata sipariş ettim.",
        highlight: "already",
        contextTr: "Ev",
      },
      {
        en: "She is only twenty-four and has already published two novels.",
        tr: "Henüz yirmi dört yaşında ve şimdiden iki roman yayımladı.",
        highlight: "already",
        contextTr: "Kültür",
      },
      {
        en: "By the time we called, they had already fixed the server outage.",
        tr: "Biz aradığımızda sunucu kesintisini çoktan gidermişlerdi.",
        highlight: "already",
        contextTr: "Teknoloji",
      },
      {
        en: "Thanks for reminding me, but I already sent the invoice.",
        tr: "Hatırlattığın için sağ ol ama faturayı çoktan gönderdim.",
        highlight: "already",
        contextTr: "İş",
      },
      {
        en: "Have you already finished the entire book? You just bought it!",
        tr: "Kitabın tamamını şimdiden bitirdin mi? Daha yeni almıştın! (şaşkınlık).",
        highlight: "already",
        contextTr: "Sohbet",
      },
    ],
    side1: [
      {
        en: "I haven't decided which language course to enroll in yet.",
        tr: "Hangi dil kursuna kaydolacağıma henüz karar vermedim.",
        highlight: "yet",
        contextTr: "Eğitim",
      },
      {
        en: "Has the courier delivered the replacement battery yet?",
        tr: "Kurye yedek bataryayı henüz teslim etti mi?",
        highlight: "yet",
        contextTr: "Günlük",
      },
      {
        en: "The cherries aren't quite ripe yet; give them another week.",
        tr: "Kirazlar henüz tam olgunlaşmadı; bir hafta daha ver.",
        highlight: "yet",
        contextTr: "Doğa",
      },
      {
        en: "We haven't heard back from the architectural jury yet.",
        tr: "Mimari jüriden henüz geri dönüş almadık.",
        highlight: "yet",
        contextTr: "İş",
      },
      {
        en: "Are you ready to order, or do you need a few more minutes yet?",
        tr: "Sipariş vermeye hazır mısınız, yoksa hâlâ birkaç dakikaya mı ihtiyacınız var?",
        highlight: "yet",
        contextTr: "Restoran",
      },
    ],
  },

  "mp-a2-06": {
    side0: [
      {
        en: "He prefers studying alone in the library rather than in noisy groups.",
        tr: "Gürültülü gruplar yerine kütüphanede tek başına çalışmayı tercih eder.",
        highlight: "alone",
        contextTr: "Eğitim",
      },
      {
        en: "You can't lift that marble tabletop alone — let me help.",
        tr: "O mermer masa tablasını tek başına kaldıramazsın — yardım edeyim.",
        highlight: "alone",
        contextTr: "Ev",
      },
      {
        en: "She lived alone for three years after graduating from university.",
        tr: "Üniversiteden mezun olduktan sonra üç yıl tek başına yaşadı.",
        highlight: "alone",
        contextTr: "Günlük",
      },
      {
        en: "Leave the bread alone for twenty minutes so the crust cools evenly.",
        tr: "Kabuğu dengeli soğusun diye ekmeğe yirmi dakika dokunma.",
        highlight: "alone",
        contextTr: "Mutfak",
      },
      {
        en: "I was alone in the office at 7 a.m., enjoying the quiet.",
        tr: "Sabah 7'de ofiste tek başımaydım, sessizliğin tadını çıkarıyordum.",
        highlight: "alone",
        contextTr: "İş",
      },
    ],
    side1: [
      {
        en: "Even in a crowded metropolis, newcomers can sometimes feel lonely.",
        tr: "Kalabalık bir metropolde bile yeni gelenler bazen kendini yalnız hissedebilir.",
        highlight: "lonely",
        contextTr: "Psikoloji",
      },
      {
        en: "Calling her grandmother every evening kept her from feeling lonely.",
        tr: "Her akşam anneannesini aramak onun yalnız hissetmesini önledi.",
        highlight: "lonely",
        contextTr: "Aile",
      },
      {
        en: "Remote work can get lonely if you never meet teammates in person.",
        tr: "Ekip arkadaşlarınla hiç yüz yüze görüşmezsen uzaktan çalışma yalnızlaştırıcı olabilir.",
        highlight: "lonely",
        contextTr: "İş",
      },
      {
        en: "The stray puppy looked lonely sitting outside the closed shop.",
        tr: "Kapalı dükkânın önünde oturan yavru köpek yalnız görünüyordu.",
        highlight: "lonely",
        contextTr: "Günlük",
      },
      {
        en: "Joining a local running club helped him feel far less lonely.",
        tr: "Yerel bir koşu kulübüne katılmak kendini çok daha az yalnız hissetmesine yardımcı oldu.",
        highlight: "lonely",
        contextTr: "Sosyal",
      },
    ],
  },

  // ================= B1 =================
  "mp-b1-01": {
    side0: [
      {
        en: "I remember meeting your uncle at the book fair in Ankara.",
        tr: "Amcanla Ankara'daki kitap fuarında tanıştığımı hatırlıyorum.",
        highlight: "remember meeting",
        contextTr: "Anı",
      },
      {
        en: "She clearly remembers hearing that song on her grandfather's radio.",
        tr: "O şarkıyı dedesinin radyosunda dinlediğini net biçimde hatırlıyor.",
        highlight: "remembers hearing",
        contextTr: "Anı",
      },
      {
        en: "Do you remember putting the spare key inside the blue drawer?",
        tr: "Yedek anahtarı mavi çekmecenin içine koyduğunu hatırlıyor musun?",
        highlight: "remember putting",
        contextTr: "Ev",
      },
      {
        en: "I don't remember signing up for this weekly newsletter.",
        tr: "Bu haftalık bültene kaydolduğumu hatırlamıyorum.",
        highlight: "remember signing up",
        contextTr: "Teknoloji",
      },
      {
        en: "He vividly remembers swimming across the bay as a teenager.",
        tr: "Gençliğinde koyu boydan boya yüzdüğünü canlı biçimde hatırlıyor.",
        highlight: "remembers swimming",
        contextTr: "Anı",
      },
    ],
    side1: [
      {
        en: "Remember to take your passport before leaving for the airport.",
        tr: "Havaalanına çıkmadan önce pasaportunu almayı unutma.",
        highlight: "Remember to take",
        contextTr: "Seyahat",
      },
      {
        en: "Did you remember to water the basil on the balcony?",
        tr: "Balkondaki fesleğeni sulamayı hatırladın mı?",
        highlight: "remember to water",
        contextTr: "Ev",
      },
      {
        en: "Please remember to mute your microphone during the webinar.",
        tr: "Lütfen webinar sırasında mikrofonunuzu sessize almayı unutmayın.",
        highlight: "remember to mute",
        contextTr: "İş",
      },
      {
        en: "I remembered to send the birthday card just before the post office closed.",
        tr: "Postane kapanmadan hemen önce doğum günü kartını göndermeyi hatırladım.",
        highlight: "remembered to send",
        contextTr: "Günlük",
      },
      {
        en: "Always remember to stretch for five minutes after a long run.",
        tr: "Uzun bir koşudan sonra beş dakika esnemeyi her zaman hatırla.",
        highlight: "remember to stretch",
        contextTr: "Spor",
      },
    ],
  },

  "mp-b1-02": {
    side0: [
      {
        en: "If your shoulders ache, try raising your monitor to eye level.",
        tr: "Omuzların ağrıyorsa monitörünü göz hizasına yükseltmeyi bir dene.",
        highlight: "try raising",
        contextTr: "Sağlık",
      },
      {
        en: "Try adding a pinch of cinnamon to your morning oatmeal.",
        tr: "Sabah yulafına bir tutam tarçın eklemeyi dene.",
        highlight: "Try adding",
        contextTr: "Mutfak",
      },
      {
        en: "Have you tried clearing the browser cache to fix the login loop?",
        tr: "Giriş döngüsünü düzeltmek için tarayıcı önbelleğini temizlemeyi denedin mi?",
        highlight: "tried clearing",
        contextTr: "Teknoloji",
      },
      {
        en: "Try listening to short stories at slow speed before switching to podcasts.",
        tr: "Podcast'lere geçmeden önce kısa hikâyeleri yavaş hızda dinlemeyi dene.",
        highlight: "Try listening",
        contextTr: "Eğitim",
      },
      {
        en: "We tried calling both offices, yet nobody picked up.",
        tr: "İki ofisi de aramayı denedik ama kimse açmadı.",
        highlight: "tried calling",
        contextTr: "İş",
      },
    ],
    side1: [
      {
        en: "She tried to stay awake through the midnight flight, but fell asleep.",
        tr: "Gece yarısı uçuşunda uyanık kalmaya çabaladı ama uyuyakaldı.",
        highlight: "tried to stay",
        contextTr: "Seyahat",
      },
      {
        en: "I'm trying to cut down on refined sugar this month.",
        tr: "Bu ay rafine şekeri azaltmaya çalışıyorum.",
        highlight: "trying to cut down",
        contextTr: "Sağlık",
      },
      {
        en: "He tried to unscrew the rusted bolt for ten minutes without luck.",
        tr: "Paslı cıvatayı on dakika boyunca sökmeye uğraştı ama başaramadı.",
        highlight: "tried to unscrew",
        contextTr: "Tamir",
      },
      {
        en: "Please try to arrive ten minutes early so we can test the slides.",
        tr: "Slaytları deneyebilmemiz için lütfen on dakika erken gelmeye çalış.",
        highlight: "try to arrive",
        contextTr: "İş",
      },
      {
        en: "They tried to persuade the landlord to repair the roof before autumn.",
        tr: "Ev sahibini sonbahardan önce çatıyı onarmaya ikna etmeye çalıştılar.",
        highlight: "tried to persuade",
        contextTr: "Günlük",
      },
    ],
  },

  "mp-b1-03": {
    side0: [
      {
        en: "The bakery staff work hard from four in the morning.",
        tr: "Fırın çalışanları sabah dörtten itibaren sıkı çalışır.",
        highlight: "work hard",
        contextTr: "İş",
      },
      {
        en: "It rained hard all afternoon, flooding the side streets.",
        tr: "Tüm öğleden sonra şiddetli yağmur yağdı ve ara sokakları su bastı.",
        highlight: "rained hard",
        contextTr: "Hava",
      },
      {
        en: "Push hard on the handle — the wooden door swells in winter.",
        tr: "Kola sertçe bastır — ahşap kapı kışın şişiyor.",
        highlight: "Push hard",
        contextTr: "Ev",
      },
      {
        en: "She thought hard before turning down the London scholarship.",
        tr: "Londra bursunu reddetmeden önce iyice düşündü.",
        highlight: "thought hard",
        contextTr: "Karar",
      },
      {
        en: "You've trained hard for this half-marathon; trust your legs.",
        tr: "Bu yarı maraton için çok sıkı antrenman yaptın; bacaklarına güven.",
        highlight: "trained hard",
        contextTr: "Spor",
      },
    ],
    side1: [
      {
        en: "I hardly recognized him after he grew a beard.",
        tr: "Sakal bıraktıktan sonra onu neredeyse hiç tanıyamadım.",
        highlight: "hardly recognized",
        contextTr: "Sohbet",
      },
      {
        en: "There is hardly any traffic on Sunday mornings before eight.",
        tr: "Pazar sabahları sekizden önce neredeyse hiç trafik olmaz.",
        highlight: "hardly any",
        contextTr: "Şehir",
      },
      {
        en: "She had hardly sat down when the support phone rang again.",
        tr: "Daha yeni oturmuştu ki destek telefonu yeniden çaldı.",
        highlight: "hardly sat down",
        contextTr: "İş",
      },
      {
        en: "He spoke so softly that the back row could hardly hear him.",
        tr: "O kadar kısık sesle konuştu ki arka sıra onu neredeyse hiç duyamadı.",
        highlight: "hardly hear",
        contextTr: "Sunum",
      },
      {
        en: "We hardly ever eat fast food when we're at home.",
        tr: "Evdeyken neredeyse hiç fast food yemeyiz.",
        highlight: "hardly ever",
        contextTr: "Sağlık",
      },
    ],
  },

  "mp-b1-04": {
    side0: [
      {
        en: "The sea water was so clear that we saw shells on the bottom.",
        tr: "Deniz suyu o kadar berraktı ki dipteki kabukları gördük.",
        highlight: "so clear",
        contextTr: "Tatil",
      },
      {
        en: "She spoke so calmly that the nervous crowd relaxed immediately.",
        tr: "O kadar sakin konuştu ki gergin kalabalık anında rahatladı.",
        highlight: "so calmly",
        contextTr: "İletişim",
      },
      {
        en: "I'm so grateful for your detailed feedback on my portfolio.",
        tr: "Portfolyoma verdiğin ayrıntılı geri bildirim için çok minnettarım.",
        highlight: "so grateful",
        contextTr: "İş",
      },
      {
        en: "Why did it take so long to approve a two-page document?",
        tr: "İki sayfalık bir belgeyi onaylamak neden bu kadar uzun sürdü?",
        highlight: "so long",
        contextTr: "İş",
      },
      {
        en: "There were so many umbrellas on the street that you couldn't see the pavement.",
        tr: "Caddede o kadar çok şemsiye vardı ki kaldırım görünmüyordu.",
        highlight: "so many",
        contextTr: "Şehir",
      },
    ],
    side1: [
      {
        en: "It was such a relief to hear that everyone landed safely.",
        tr: "Herkesin sağ salim indiğini duymak öyle büyük bir rahatlamaydı ki.",
        highlight: "such a relief",
        contextTr: "Seyahat",
      },
      {
        en: "They are such generous hosts that guests always feel at home.",
        tr: "Öyle cömert ev sahipleri ki misafirler kendilerini hep evinde hisseder.",
        highlight: "such generous hosts",
        contextTr: "Sosyal",
      },
      {
        en: "We had such awful weather in March that the outdoor festival moved indoors.",
        tr: "Martta öyle berbat bir hava vardı ki açık hava festivali içeri alındı.",
        highlight: "such awful weather",
        contextTr: "Hava",
      },
      {
        en: "She gave such a clear explanation that nobody had a single question left.",
        tr: "Öyle net bir açıklama yaptı ki kimsenin aklında tek bir soru kalmadı.",
        highlight: "such a clear explanation",
        contextTr: "Eğitim",
      },
      {
        en: "Why would anyone make such a risky promise without checking the data?",
        tr: "Verileri kontrol etmeden kim böyle riskli bir söz verir ki?",
        highlight: "such a risky promise",
        contextTr: "İş",
      },
    ],
  },

  "mp-b1-05": {
    side0: [
      {
        en: "Please keep your mobile phone silent during the performance.",
        tr: "Lütfen gösteri sırasında cep telefonunuzu sessizde tutun.",
        highlight: "during the performance",
        contextTr: "Kültür",
      },
      {
        en: "We met two inspiring architects during our trip to Lisbon.",
        tr: "Lizbon gezimiz sırasında ilham verici iki mimarla tanıştık.",
        highlight: "during our trip",
        contextTr: "Seyahat",
      },
      {
        en: "Sales usually spike during the final week of November.",
        tr: "Satışlar genelde kasımın son haftasında sıçrama yapar.",
        highlight: "during the final week",
        contextTr: "İş",
      },
      {
        en: "He took careful notes during the two-hour cardiology seminar.",
        tr: "İki saatlik kardiyoloji semineri boyunca özenle not tuttu.",
        highlight: "during the two-hour",
        contextTr: "Akademik",
      },
      {
        en: "Nobody is allowed inside the lab during routine sterilization.",
        tr: "Rutin sterilizasyon sırasında laboratuvara kimse alınmaz.",
        highlight: "during routine sterilization",
        contextTr: "Bilim",
      },
    ],
    side1: [
      {
        en: "My phone rang twice while I was cooking dinner.",
        tr: "Akşam yemeğini pişirirken telefonum iki kez çaldı.",
        highlight: "while I was cooking",
        contextTr: "Ev",
      },
      {
        en: "She reviewed her speaking notes while waiting at the departure gate.",
        tr: "Kalkış kapısında beklerken konuşma notlarını gözden geçirdi.",
        highlight: "while waiting",
        contextTr: "Seyahat",
      },
      {
        en: "Could you watch my backpack while I buy two ferry tickets?",
        tr: "Ben iki vapur bileti alırken sırt çantama göz kulak olabilir misin?",
        highlight: "while I buy",
        contextTr: "Günlük",
      },
      {
        en: "The children drew pictures while their parents talked in the garden.",
        tr: "Anne babaları bahçede konuşurken çocuklar resim çizdi.",
        highlight: "while their parents talked",
        contextTr: "Aile",
      },
      {
        en: "While the first design looks sleek, the second one is far easier to read.",
        tr: "İlk tasarım şık görünse de ikincisi çok daha rahat okunuyor (zıtlık).",
        highlight: "While the first design",
        contextTr: "Tasarım",
      },
    ],
  },

  "mp-b1-06": {
    side0: [
      {
        en: "She will never forget winning her first regional chess tournament.",
        tr: "İlk bölgesel satranç turnuvasını kazandığı anı asla unutmayacak.",
        highlight: "forget winning",
        contextTr: "Anı",
      },
      {
        en: "He completely forgot meeting me at last year's design summit.",
        tr: "Geçen yılki tasarım zirvesinde benimle tanıştığını tamamen unutmuş.",
        highlight: "forgot meeting",
        contextTr: "İş",
      },
      {
        en: "I'll never forget smelling fresh pine trees after the mountain rain.",
        tr: "Dağ yağmurundan sonra taze çam kokusunu içime çektiğim o anı hiç unutmayacağım.",
        highlight: "forget smelling",
        contextTr: "Doğa",
      },
      {
        en: "Have you already forgotten lending him your camping tent?",
        tr: "Ona kamp çadırını ödünç verdiğini şimdiden unuttun mu?",
        highlight: "forgotten lending",
        contextTr: "Günlük",
      },
      {
        en: "Nobody in the stadium will ever forget watching that last-minute goal.",
        tr: "Stadyumdaki hiç kimse o son dakika golünü izlediğini unutmayacak.",
        highlight: "forget watching",
        contextTr: "Spor",
      },
    ],
    side1: [
      {
        en: "I forgot to turn off the oven timer before stepping outside.",
        tr: "Dışarı çıkmadan önce fırın zamanlayıcısını kapatmayı unuttum.",
        highlight: "forgot to turn off",
        contextTr: "Ev",
      },
      {
        en: "Don't forget to confirm your attendance by Thursday afternoon.",
        tr: "Perşembe öğleden sonraya kadar katılımını onaylamayı unutma.",
        highlight: "forget to confirm",
        contextTr: "İş",
      },
      {
        en: "She forgot to pack her reading glasses for the overnight train.",
        tr: "Gece treni için okuma gözlüğünü çantasına koymayı unuttu.",
        highlight: "forgot to pack",
        contextTr: "Seyahat",
      },
      {
        en: "He always forgets to save his document before closing the app.",
        tr: "Uygulamayı kapatmadan önce belgesini kaydetmeyi hep unutuyor.",
        highlight: "forgets to save",
        contextTr: "Teknoloji",
      },
      {
        en: "Don't forget to lock the garden gate when you come back.",
        tr: "Geri döndüğünde bahçe kapısını kilitlemeyi unutma.",
        highlight: "forget to lock",
        contextTr: "Ev",
      },
    ],
  },
};
