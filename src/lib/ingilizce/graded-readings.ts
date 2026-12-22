export type GradedReadingLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type GradedReadingFormat =
  | "story"
  | "guide"
  | "review"
  | "email"
  | "essay";

export interface GradedReadingParagraph {
  id: string;
  en: string;
  tr: string;
  breathGroups: readonly string[];
}

export interface GradedReadingQuestion {
  id: string;
  promptTr: string;
  options: readonly [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanationTr: string;
}

export interface GradedReadingItem {
  id: string;
  level: GradedReadingLevel;
  format: GradedReadingFormat;
  titleEn: string;
  titleTr: string;
  subtitleTr: string;
  paragraphs: readonly GradedReadingParagraph[];
  keyExpressions: readonly { en: string; tr: string }[];
  questions: readonly [GradedReadingQuestion, GradedReadingQuestion];
}

export const GRADED_READING_LEVEL_ORDER: readonly GradedReadingLevel[] = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
] as const;

export const GRADED_READING_FORMAT_LABELS: Record<GradedReadingFormat, string> = {
  story: "Kısa Hikâye",
  guide: "ABD Rehberi",
  review: "Yorum",
  email: "İş E-postası",
  essay: "Köşe Yazısı",
};

export const GRADED_READINGS: readonly GradedReadingItem[] = [
  // =========================================================================
  // A1 (3) — correctIndex targets: 1, 0, 2, 1, 0, 2
  // =========================================================================
  {
    id: "gr-a1-01",
    level: "A1",
    format: "story",
    titleEn: "My Sunday Run to Trader Joe's",
    titleTr: "Pazar Günü Trader Joe's Alışverişim",
    subtitleTr: "Seattle · Mahalle marketi ve haftalık hazırlık",
    paragraphs: [
      {
        id: "gr-a1-01-p1",
        en: "Every Sunday morning, I grab two cloth tote bags and walk five blocks to Trader Joe's. Going before nine o'clock is my favorite trick because the aisles are still quiet and the parking lot is almost empty.",
        tr: "Her pazar sabahı iki bez alışveriş çantamı kapıp Trader Joe's'a beş blok yürürüm. Saat dokuzdan önce gitmek en sevdiğim taktik çünkü reyonlar hâlâ sakin ve otopark neredeyse boş oluyor.",
        breathGroups: [
          "Every Sunday morning, I grab two cloth tote bags and walk five blocks to Trader Joe's.",
          "Going before nine o'clock is my favorite trick",
          "because the aisles are still quiet and the parking lot is almost empty.",
        ],
      },
      {
        id: "gr-a1-01-p2",
        en: "First, I pick up fresh bananas, baby spinach, and a carton of oat milk. Then I stop by the frozen section for orange chicken and garlic naan, which save me on busy weeknights.",
        tr: "Önce taze muz, körpe ıspanak ve bir kutu yulaf sütü alırım. Sonra yoğun hafta içi akşamlarında beni kurtaran portakallı tavuk ve sarımsaklı naan için dondurulmuş reyona uğrarım.",
        breathGroups: [
          "First, I pick up fresh bananas, baby spinach, and a carton of oat milk.",
          "Then I stop by the frozen section for orange chicken and garlic naan,",
          "which save me on busy weeknights.",
        ],
      },
      {
        id: "gr-a1-01-p3",
        en: "At checkout, the cashier always smiles and asks about my weekend plans. I tap my card, pack my groceries carefully, and walk home ready for the whole week.",
        tr: "Kasada kasiyer her zaman gülümseyip hafta sonu planlarımı sorar. Kartımı temassız okuturum, market ürünlerimi dikkatlice yerleştiririm ve bütün haftaya hazır şekilde eve yürürüm.",
        breathGroups: [
          "At checkout, the cashier always smiles and asks about my weekend plans.",
          "I tap my card, pack my groceries carefully,",
          "and walk home ready for the whole week.",
        ],
      },
    ],
    keyExpressions: [
      { en: "walk five blocks", tr: "beş blok (beş cadde aralığı) yürümek" },
      { en: "stop by the frozen section", tr: "dondurulmuş gıda reyonuna uğramak" },
      { en: "tap my card", tr: "kartı temassız okutmak" },
    ],
    questions: [
      {
        id: "gr-a1-01-q1",
        promptTr: "Yazar neden saat dokuzdan önce markete gitmeyi seviyor?",
        options: [
          "Çünkü sabah kahvesi ücretsiz veriliyor.",
          "Çünkü reyonlar sakin ve otopark neredeyse boş oluyor.",
          "Çünkü mağaza öğlen kapanıyor.",
        ],
        correctIndex: 1,
        explanationTr: "İlk paragrafta 'because the aisles are still quiet and the parking lot is almost empty' ifadesiyle nedeni net veriliyor.",
      },
      {
        id: "gr-a1-01-q2",
        promptTr: "Dondurulmuş reyondan aldığı ürünler yazarın ne işine yarıyor?",
        options: [
          "Yoğun hafta içi akşamlarında yemek kurtarıyor.",
          "Pazar kahvaltısı için kullanıyor.",
          "Komşularına hediye götürüyor.",
        ],
        correctIndex: 0,
        explanationTr: "İkinci paragrafta 'which save me on busy weeknights' (yoğun hafta içi akşamlarında beni kurtarır) deniyor.",
      },
    ],
  },
  {
    id: "gr-a1-02",
    level: "A1",
    format: "review",
    titleEn: "Five Stars for Oak Street Diner",
    titleTr: "Oak Street Diner İçin Beş Yıldız",
    subtitleTr: "New Jersey · Klasik Amerikan kahvaltı yorumu",
    paragraphs: [
      {
        id: "gr-a1-02-p1",
        en: "My sister and I stopped at Oak Street Diner last Saturday after a long drive. We only waited ten minutes for a corner booth, even though the place was packed with local families.",
        tr: "Geçen cumartesi uzun bir sürüşün ardından kız kardeşimle Oak Street Diner'a uğradık. Mekân mahalleli ailelerle tıklım tıklım olmasına rağmen köşe loca için sadece on dakika bekledik.",
        breathGroups: [
          "My sister and I stopped at Oak Street Diner last Saturday after a long drive.",
          "We only waited ten minutes for a corner booth,",
          "even though the place was packed with local families.",
        ],
      },
      {
        id: "gr-a1-02-p2",
        en: "I ordered blueberry pancakes with real maple syrup, and she got a classic cheeseburger with crispy fries. Our server kept our coffee mugs full the entire time without us even asking.",
        tr: "Ben gerçek akçaağaç şuruplu yaban mersinli pankek söyledim, o da çıtır patatesli klasik cheeseburger aldı. Garsonumuz biz sormadan bile bütün süre boyunca kahve kupalarımızı dolu tuttu.",
        breathGroups: [
          "I ordered blueberry pancakes with real maple syrup,",
          "and she got a classic cheeseburger with crispy fries.",
          "Our server kept our coffee mugs full the entire time without us even asking.",
        ],
      },
      {
        id: "gr-a1-02-p3",
        en: "The portions were huge, so we asked for a to-go box for the extra pancakes. Our total came to thirty-two dollars before tip, and we will definitely come back next month.",
        tr: "Porsiyonlar devasaydı, o yüzden kalan pankekler için paket kutusu istedik. Bahşiş öncesi toplam otuz iki dolar tuttu ve gelecek ay kesinlikle tekrar geleceğiz.",
        breathGroups: [
          "The portions were huge, so we asked for a to-go box for the extra pancakes.",
          "Our total came to thirty-two dollars before tip,",
          "and we will definitely come back next month.",
        ],
      },
    ],
    keyExpressions: [
      { en: "a corner booth", tr: "köşedeki yüksek sırtlı diner koltuğu" },
      { en: "packed with local families", tr: "yerel ailelerle tıklım tıklım dolu" },
      { en: "a to-go box", tr: "artan yemeği götürmek için paket kutusu" },
    ],
    questions: [
      {
        id: "gr-a1-02-q1",
        promptTr: "Garsonla ilgili yorumcunun özellikle övdüğü detay hangisi?",
        options: [
          "Hesapta indirim yapması.",
          "Masaya ücretsiz tatlı getirmesi.",
          "Onlar istemeden kahve kupalarını sürekli tazelemesi.",
        ],
        correctIndex: 2,
        explanationTr: "'kept our coffee mugs full the entire time without us even asking' ifadesi bunu doğrudan anlatıyor.",
      },
      {
        id: "gr-a1-02-q2",
        promptTr: "Neden 'to-go box' (paket kutusu) istediler?",
        options: [
          "Yemekler soğuk geldiği için.",
          "Porsiyonlar çok büyük olduğu ve pankek arttığı için.",
          "Aceleyle çıkmak zorunda kaldıkları için.",
        ],
        correctIndex: 1,
        explanationTr: "Üçüncü paragrafta porsiyonların çok büyük ('huge') olduğu ve artan pankekler için paket kutusu istendiği yazıyor.",
      },
    ],
  },
  {
    id: "gr-a1-03",
    level: "A1",
    format: "story",
    titleEn: "Lunch at the Austin Taco Truck",
    titleTr: "Austin Taco Arabasında Öğle Yemeği",
    subtitleTr: "Teksas · Açık hava yemek parkı ve hızlı sipariş",
    paragraphs: [
      {
        id: "gr-a1-03-p1",
        en: "Near my office in Austin, there is a sunny food truck park with wooden picnic tables under big oak trees. Every Friday at noon, my coworker Sam and I walk over to the red taco truck on the corner.",
        tr: "Austin'deki ofisimin yakınında büyük meşe ağaçlarının altında ahşap piknik masalarının bulunduğu güneşli bir yemek arabası parkı var. Her cuma öğlen iş arkadaşım Sam ve ben köşedeki kırmızı taco arabasına yürürüz.",
        breathGroups: [
          "Near my office in Austin, there is a sunny food truck park",
          "with wooden picnic tables under big oak trees.",
          "Every Friday at noon, my coworker Sam and I walk over to the red taco truck on the corner.",
        ],
      },
      {
        id: "gr-a1-03-p2",
        en: "The line moves fast because the menu is short and fresh. I always order two grilled chicken tacos on corn tortillas with mild green salsa and a cold lime soda.",
        tr: "Sıra hızlı ilerliyor çünkü menü kısa ve taze. Ben her zaman mısır tortillasında hafif yeşil soslu iki ızgara tavuklu taco ve soğuk misket limonlu gazoz söylerim.",
        breathGroups: [
          "The line moves fast because the menu is short and fresh.",
          "I always order two grilled chicken tacos on corn tortillas",
          "with mild green salsa and a cold lime soda.",
        ],
      },
      {
        id: "gr-a1-03-p3",
        en: "Five minutes later, the cook calls my name from the side window. Eating hot tacos outside in the breeze is the best way to start the weekend.",
        tr: "Beş dakika sonra aşçı yan pencereden adımı seslenir. Dışarıda esintide sıcak taco yemek hafta sonuna başlamanın en güzel yoludur.",
        breathGroups: [
          "Five minutes later, the cook calls my name from the side window.",
          "Eating hot tacos outside in the breeze",
          "is the best way to start the weekend.",
        ],
      },
    ],
    keyExpressions: [
      { en: "food truck park", tr: "birden fazla yemek karavanının durduğu açık alan" },
      { en: "the line moves fast", tr: "sıra hızlı ilerliyor" },
      { en: "calls my name", tr: "adımı seslenir / çağırır" },
    ],
    questions: [
      {
        id: "gr-a1-03-q1",
        promptTr: "Yazar ve iş arkadaşı taco arabasına ne zaman gidiyor?",
        options: [
          "Her cuma öğlen saat on ikide.",
          "Sadece pazar akşamları.",
          "Her sabah kahvaltıdan önce.",
        ],
        correctIndex: 0,
        explanationTr: "İlk paragrafta 'Every Friday at noon' (her cuma öğlen) ifadesi açıkça geçiyor.",
      },
      {
        id: "gr-a1-03-q2",
        promptTr: "Sıranın hızlı ilerlemesinin sebebi metinde nasıl açıklanıyor?",
        options: [
          "Sadece telefonla sipariş alındığı için.",
          "Çok az müşteri geldiği için.",
          "Menü kısa ve taze olduğu için.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta 'The line moves fast because the menu is short and fresh' deniyor.",
      },
    ],
  },
  {
    id: "gr-a1-04",
    level: "A1",
    format: "review",
    titleEn: "Saturday Morning at the Neighborhood Library",
    titleTr: "Mahalle Kütüphanesinde Cumartesi Sabahı",
    subtitleTr: "İnceleme · ABD halk kütüphanelerinin ücretsiz hizmetleri",
    paragraphs: [
      {
        id: "gr-a1-04-p1",
        en: "Every Saturday morning, I walk ten minutes to my neighborhood public library. My library card was free, and I only needed my photo ID and a piece of mail with my address.",
        tr: "Her cumartesi sabahı mahallemdeki halk kütüphanesine on dakika yürürüm. Kütüphane kartım ücretsizdi; sadece fotoğraflı kimliğim ve adresimi gösteren bir mektup gerekti.",
        breathGroups: [
          "Every Saturday morning, I walk ten minutes",
          "to my neighborhood public library.",
          "My library card was free,",
          "and I only needed my photo ID and a piece of mail with my address.",
        ],
      },
      {
        id: "gr-a1-04-p2",
        en: "People think libraries only lend paper books, but mine has much more. You can borrow audiobooks on your phone, reserve a quiet study room, and even check out free passes to local art museums.",
        tr: "İnsanlar kütüphanelerin yalnızca kâğıt kitap ödünç verdiğini sanıyor ama benimkinde çok daha fazlası var. Telefonundan sesli kitap ödünç alabilir, sessiz çalışma odası ayırtabilir ve hatta yerel sanat müzelerine ücretsiz giriş kartı bile alabilirsin.",
        breathGroups: [
          "People think libraries only lend paper books,",
          "but mine has much more.",
          "You can borrow audiobooks on your phone,",
          "reserve a quiet study room,",
          "and even check out free passes to local art museums.",
        ],
      },
      {
        id: "gr-a1-04-p3",
        en: "The front desk staff always greet visitors with a warm smile. If you live in the United States, getting a public library card on your first week is one of the smartest things you can do.",
        tr: "Giriş masasındaki görevliler ziyaretçileri her zaman sıcak bir gülümsemeyle karşılar. ABD'de yaşıyorsan ilk haftanda bir halk kütüphanesi kartı çıkarmak yapabileceğin en akıllıca şeylerden biridir.",
        breathGroups: [
          "The front desk staff always greet visitors with a warm smile.",
          "If you live in the United States,",
          "getting a public library card on your first week",
          "is one of the smartest things you can do.",
        ],
      },
    ],
    keyExpressions: [
      { en: "a piece of mail with my address", tr: "adresimi gösteren bir mektup / fatura" },
      { en: "check out free passes", tr: "ücretsiz giriş kartlarını ödünç almak" },
      { en: "reserve a quiet study room", tr: "sessiz bir çalışma odası ayırtmak" },
    ],
    questions: [
      {
        id: "gr-a1-04-q1",
        promptTr: "Yazar ücretsiz kütüphane kartını almak için hangi belgeleri gösterdi?",
        options: [
          "Fotoğraflı kimliğini ve adresini gösteren bir postayı.",
          "Kredi kartını ve yıllık üyelik makbuzunu.",
          "Okul diplomasını ve pasaport fotoğrafını.",
        ],
        correctIndex: 0,
        explanationTr: "İlk paragrafta 'my photo ID and a piece of mail with my address' ifadesi açıkça geçiyor.",
      },
      {
        id: "gr-a1-04-q2",
        promptTr: "Yazarın kütüphanesi kitaplardan başka hangi ücretsiz hizmeti sunuyor?",
        options: [
          "Ücretsiz kahvaltı ve akşam yemeği servisi.",
          "Sesli kitaplar, çalışma odaları ve yerel sanat müzesi giriş kartları.",
          "Sadece okul öğrencilerine özel bilgisayar satışı.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta sesli kitap, sessiz çalışma odası ve ücretsiz müze kartları listeleniyor.",
      },
    ],
  },

  // =========================================================================
  // A2 (4)
  // =========================================================================
  {
    id: "gr-a2-01",
    level: "A2",
    format: "guide",
    titleEn: "A Quick Guide to Tipping in the United States",
    titleTr: "Amerika'da Bahşiş Kültürüne Kısa Rehber",
    subtitleTr: "Günlük ABD · Restoran, kafe ve Uber'de ne zaman ne verilir?",
    paragraphs: [
      {
        id: "gr-a2-01-p1",
        en: "Tipping often surprises visitors during their first week in the United States. At a sit-down restaurant where a server takes your order and checks on your table, leaving eighteen to twenty percent of the pre-tax check is standard.",
        tr: "Amerika'daki ilk haftalarında bahşiş kültürü ziyaretçileri sık sık şaşırtır. Bir garsonun siparişinizi alıp masanızla ilgilendiği oturulan restoranlarda, vergi öncesi hesabın yüzde on sekiz ila yirmisini bırakmak standarttır.",
        breathGroups: [
          "Tipping often surprises visitors during their first week in the United States.",
          "At a sit-down restaurant where a server takes your order and checks on your table,",
          "leaving eighteen to twenty percent of the pre-tax check is standard.",
        ],
      },
      {
        id: "gr-a2-01-p2",
        en: "Counter-service spots like coffee shops and sandwich counters work a little differently. When the tablet screen flips around asking for a tip, leaving a dollar per drink is appreciated, but tapping no tip for grabbing a bottled water is completely normal.",
        tr: "Kahveciler ve sandviç tezgâhları gibi tezgâh servisi yapan yerler biraz daha farklı işler. Tablet ekranı size dönüp bahşiş sorduğunda içecek başına bir dolar bırakmak hoş karşılanır, ancak sadece şişe su alırken bahşişsiz geçmek tamamen normaldir.",
        breathGroups: [
          "Counter-service spots like coffee shops and sandwich counters work a little differently.",
          "When the tablet screen flips around asking for a tip, leaving a dollar per drink is appreciated,",
          "but tapping no tip for grabbing a bottled water is completely normal.",
        ],
      },
      {
        id: "gr-a2-01-p3",
        en: "For rideshare drivers and food delivery apps, tipping happens right inside the phone app after your ride or drop-off. Keeping these simple habits in mind helps you feel confident at almost every checkout screen.",
        tr: "Araç paylaşım şoförleri ve yemek teslimat uygulamaları için bahşiş, yolculuk veya teslimattan sonra doğrudan telefon uygulamasından verilir. Bu basit alışkanlıkları akılda tutmak neredeyse her ödeme ekranında kendinden emin hissetmeni sağlar.",
        breathGroups: [
          "For rideshare drivers and food delivery apps,",
          "tipping happens right inside the phone app after your ride or drop-off.",
          "Keeping these simple habits in mind helps you feel confident at almost every checkout screen.",
        ],
      },
    ],
    keyExpressions: [
      { en: "pre-tax check", tr: "satış vergisi eklenmeden önceki hesap tutarı" },
      { en: "counter-service spots", tr: "masaya servis yerine tezgâhtan alınan mekânlar" },
      { en: "tablet screen flips around", tr: "ödeme tabletinin müşteriye çevrilmesi" },
    ],
    questions: [
      {
        id: "gr-a2-01-q1",
        promptTr: "Oturulan bir ABD restoranında standart bahşiş hangi tutar üzerinden hesaplanır?",
        options: [
          "Vergi öncesi hesabın yüzde 18–20'si.",
          "Her zaman sabit beş dolar.",
          "Sadece içeceklerin yarısı.",
        ],
        correctIndex: 0,
        explanationTr: "İlk paragrafta 'eighteen to twenty percent of the pre-tax check' ifadesi açıkça belirtiliyor.",
      },
      {
        id: "gr-a2-01-q2",
        promptTr: "Tezgâhtan sadece şişe su alırken ekranda 'no tip' seçmek rehbere göre nasıldır?",
        options: [
          "Çok kaba karşılanır.",
          "Tamamen normaldir.",
          "Sadece nakit ödemede geçerlidir.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta 'tapping no tip for grabbing a bottled water is completely normal' yazıyor.",
      },
    ],
  },
  {
    id: "gr-a2-02",
    level: "A2",
    format: "story",
    titleEn: "A Weekend Road Trip Down Highway One",
    titleTr: "Highway One Boyunca Hafta Sonu Yolculuğu",
    subtitleTr: "Kaliforniya · Pasifik sahilinde 2 günlük araba turu",
    paragraphs: [
      {
        id: "gr-a2-02-p1",
        en: "Last Friday afternoon, we picked up a compact SUV at the San Francisco airport and headed south down Highway One. Before leaving the city, we stopped at a gas station to fill up the tank and grab road snacks.",
        tr: "Geçen cuma öğleden sonra San Francisco havalimanından kompakt bir SUV kiralayıp Highway One boyunca güneye yöneldik. Şehirden ayrılmadan önce depoyu doldurmak ve yol atıştırmalığı kapmak için bir benzin istasyonunda durduk.",
        breathGroups: [
          "Last Friday afternoon, we picked up a compact SUV at the San Francisco airport",
          "and headed south down Highway One.",
          "Before leaving the city, we stopped at a gas station to fill up the tank and grab road snacks.",
        ],
      },
      {
        id: "gr-a2-02-p2",
        en: "The drive along the cliffs took much longer than the map predicted because we kept pulling over at scenic overlooks to take photos. Cell service dropped out for nearly an hour, so downloading offline maps ahead of time really paid off.",
        tr: "Uçurumların kenarındaki sürüş haritanın tahmin ettiğinden çok daha uzun sürdü çünkü fotoğraf çekmek için sürekli manzara ceplerinde durduk. Telefon sinyali neredeyse bir saat kesildi, o yüzden çevrimdışı haritaları önceden indirmek gerçekten işe yaradı.",
        breathGroups: [
          "The drive along the cliffs took much longer than the map predicted",
          "because we kept pulling over at scenic overlooks to take photos.",
          "Cell service dropped out for nearly an hour, so downloading offline maps ahead of time really paid off.",
        ],
      },
      {
        id: "gr-a2-02-p3",
        en: "By sunset, we checked into a cozy motel near Monterey and walked to a seafood shack by the pier. Falling asleep to the sound of ocean waves made every mile worth it.",
        tr: "Gün batımında Monterey yakınlarında samimi bir motele giriş yaptık ve iskele yanındaki deniz ürünleri kulübesine yürüdük. Okyanus dalgalarının sesiyle uykuya dalmak her mile değdi.",
        breathGroups: [
          "By sunset, we checked into a cozy motel near Monterey",
          "and walked to a seafood shack by the pier.",
          "Falling asleep to the sound of ocean waves made every mile worth it.",
        ],
      },
    ],
    keyExpressions: [
      { en: "pulling over at scenic overlooks", tr: "manzara seyir ceplerinde kenara çekmek" },
      { en: "cell service dropped out", tr: "telefon şebekesinin çekmemesi / kesilmesi" },
      { en: "really paid off", tr: "gerçekten karşılığını verdi / çok işe yaradı" },
    ],
    questions: [
      {
        id: "gr-a2-02-q1",
        promptTr: "Yolculuk neden haritanın tahmin ettiğinden daha uzun sürdü?",
        options: [
          "Arabanın lastiği patladığı için.",
          "Yanlış otoyola girdikleri için.",
          "Fotoğraf çekmek için sık sık manzara noktalarında durdukları için.",
        ],
        correctIndex: 2,
        explanationTr: "'because we kept pulling over at scenic overlooks to take photos' ifadesi gecikmenin sebebini veriyor.",
      },
      {
        id: "gr-a2-02-q2",
        promptTr: "Telefon sinyali kesildiğinde onları ne kurtardı?",
        options: [
          "Çevrimdışı haritaları önceden indirmiş olmaları.",
          "Kağıt harita satın almaları.",
          "Otel resepsiyonunu aramaları.",
        ],
        correctIndex: 0,
        explanationTr: "'downloading offline maps ahead of time really paid off' cümlesi bunu net anlatıyor.",
      },
    ],
  },
  {
    id: "gr-a2-03",
    level: "A2",
    format: "guide",
    titleEn: "Urgent Care vs. the Emergency Room in America",
    titleTr: "Amerika'da Urgent Care ile Acil Servis (ER) Farkı",
    subtitleTr: "Sağlık · Doğru kliniği seçmek hem zaman hem bütçe kurtarır",
    paragraphs: [
      {
        id: "gr-a2-03-p1",
        en: "When you catch a bad sore throat or sprain your ankle in the United States, your first instinct might be to head straight to a hospital emergency room. However, hospital emergency rooms are built for life-threatening situations and often come with long waits and steep bills.",
        tr: "Amerika'da kötü bir boğaz ağrısı kaptığında veya bileğini burktuğunda ilk refleksin doğrudan hastane acil servisine gitmek olabilir. Ancak hastane acil servisleri hayati tehlike durumları için kurulmuştur ve çoğu zaman uzun beklemelerle yüksek faturalar getirir.",
        breathGroups: [
          "When you catch a bad sore throat or sprain your ankle in the United States,",
          "your first instinct might be to head straight to a hospital emergency room.",
          "However, hospital emergency rooms are built for life-threatening situations",
          "and often come with long waits and steep bills.",
        ],
      },
      {
        id: "gr-a2-03-p2",
        en: "For everyday medical issues that cannot wait a week for a regular doctor, Americans usually visit a neighborhood urgent care clinic. You can walk in without an appointment for earaches, mild fevers, quick tests, or minor cuts, and you are often seen within thirty minutes.",
        tr: "Normal bir doktor randevusu için bir hafta bekleyemeyecek günlük sağlık sorunlarında Amerikalılar genellikle mahalledeki urgent care kliniğine gider. Kulak ağrısı, hafif ateş, hızlı testler veya küçük kesikler için randevusuz girebilir ve çoğu zaman otuz dakika içinde muayene olabilirsin.",
        breathGroups: [
          "For everyday medical issues that cannot wait a week for a regular doctor,",
          "Americans usually visit a neighborhood urgent care clinic.",
          "You can walk in without an appointment for earaches, mild fevers, quick tests, or minor cuts,",
          "and you are often seen within thirty minutes.",
        ],
      },
      {
        id: "gr-a2-03-p3",
        en: "Before walking in, check your insurance app for an in-network clinic nearby and bring your photo ID and insurance card. Knowing the difference between the two saves hours in a waiting room and hundreds of dollars.",
        tr: "İçeri girmeden önce sigorta uygulamandan yakındaki anlaşmalı bir kliniğe bak ve kimliğinle sigorta kartını yanında götür. İkisi arasındaki farkı bilmek bekleme odasında saatler ve yüzlerce dolar kazandırır.",
        breathGroups: [
          "Before walking in, check your insurance app for an in-network clinic nearby",
          "and bring your photo ID and insurance card.",
          "Knowing the difference between the two saves hours in a waiting room and hundreds of dollars.",
        ],
      },
    ],
    keyExpressions: [
      { en: "walk in without an appointment", tr: "randevu almadan doğrudan içeri girip muayene olmak" },
      { en: "in-network clinic", tr: "sigorta planınla anlaşmalı klinik" },
      { en: "steep bills", tr: "çok yüksek / tuzlu faturalar" },
    ],
    questions: [
      {
        id: "gr-a2-03-q1",
        promptTr: "Kulak ağrısı veya hafif ateş gibi günlük durumlarda Amerikalılar genelde nereyi tercih eder?",
        options: [
          "Hastane ameliyathanesini.",
          "Mahalledeki randevusuz urgent care kliniğini.",
          "Sadece eczane danışmasını.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta 'Americans usually visit a neighborhood urgent care clinic' ifadesiyle açıkça belirtiliyor.",
      },
      {
        id: "gr-a2-03-q2",
        promptTr: "Rehbere göre kliniğe gitmeden önce sigorta uygulamasından neyi kontrol etmelisin?",
        options: [
          "Klinikte ücretsiz otopark olup olmadığını.",
          "Doktorun mezun olduğu okulu.",
          "Kliniğin sigorta ağınla anlaşmalı ('in-network') olup olmadığını.",
        ],
        correctIndex: 2,
        explanationTr: "Üçüncü paragrafta 'check your insurance app for an in-network clinic nearby' tavsiyesi veriliyor.",
      },
    ],
  },
  {
    id: "gr-a2-04",
    level: "A2",
    format: "guide",
    titleEn: "How American Laundromats and Dry Cleaners Work",
    titleTr: "ABD'de Çamaşırhane ve Kuru Temizleme Rehberi",
    subtitleTr: "Rehber · Jeton, kartlı makine ve 'wash and fold' servisi",
    paragraphs: [
      {
        id: "gr-a2-04-p1",
        en: "Many older apartment buildings in major American cities do not have a washer inside each unit. Instead, residents either use a shared basement laundry room or visit a corner laundromat down the street.",
        tr: "Büyük Amerikan şehirlerindeki pek çok eski apartmanda her dairenin içinde çamaşır makinesi bulunmaz. Bunun yerine apartman sakinleri ya ortak bodrum çamaşır odasını kullanır ya da caddedeki mahalle çamaşırhanesine gider.",
        breathGroups: [
          "Many older apartment buildings in major American cities",
          "do not have a washer inside each unit.",
          "Instead, residents either use a shared basement laundry room",
          "or visit a corner laundromat down the street.",
        ],
      },
      {
        id: "gr-a2-04-p2",
        en: "Modern laundromats usually let you tap a phone or reload a laundry card at a kiosk, though older spots still run on quarters. Most places also sell small single-load detergent packets if you forget yours at home.",
        tr: "Modern çamaşırhaneler genellikle telefonunu okutmana veya bir cihazdan çamaşır kartına bakiye yüklemene izin verir; ancak daha eski yerler hâlâ çeyreklikle çalışır. Çoğu yer, evden getirmeyi unutursan tek yıkamalık küçük deterjan paketleri de satar.",
        breathGroups: [
          "Modern laundromats usually let you tap a phone or reload a laundry card at a kiosk,",
          "though older spots still run on quarters.",
          "Most places also sell small single-load detergent packets",
          "if you forget yours at home.",
        ],
      },
      {
        id: "gr-a2-04-p3",
        en: "When your week gets crazy, you can ask for wash-and-fold service at the front counter. They weigh your laundry bag, wash and dry everything for you, and hand it back neatly folded the next afternoon.",
        tr: "Haftan aşırı yoğunlaştığında ön bankodan 'wash-and-fold' hizmeti isteyebilirsin. Çamaşır çantanı tartarlar, her şeyi senin yerine yıkayıp kuruturlar ve ertesi öğleden sonra tertemiz katlanmış olarak geri verirler.",
        breathGroups: [
          "When your week gets crazy,",
          "you can ask for wash-and-fold service at the front counter.",
          "They weigh your laundry bag, wash and dry everything for you,",
          "and hand it back neatly folded the next afternoon.",
        ],
      },
    ],
    keyExpressions: [
      { en: "run on quarters", tr: "25 sentlik bozuk parayla çalışmak" },
      { en: "single-load detergent packets", tr: "tek yıkamalık küçük deterjan paketleri" },
      { en: "wash-and-fold service", tr: "tartılıp yıkanan ve katlanıp teslim edilen çamaşır servisi" },
    ],
    questions: [
      {
        id: "gr-a2-04-q1",
        promptTr: "Deterjanını evde unutursan çoğu Amerikan çamaşırhanesinde ne yapabilirsin?",
        options: [
          "Çamaşırları deterjansız sadece sıcak suyla yıkamak zorunda kalırsın.",
          "Ertesi güne kadar bekleyip eve dönmen gerekir.",
          "İçeriden tek yıkamalık küçük deterjan paketleri satın alabilirsin.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta 'sell small single-load detergent packets if you forget yours at home' bilgisi veriliyor.",
      },
      {
        id: "gr-a2-04-q2",
        promptTr: "'Wash-and-fold' servisinde ücretlendirme nasıl yapılır ve çamaşırlar nasıl teslim edilir?",
        options: [
          "Çanta tartılarak fiyatlandırılır; yıkanıp kurutulup ertesi gün katlanmış olarak verilir.",
          "Parça başına ütü ücreti alınır ve aynı saat içinde askıda teslim edilir.",
          "Yalnızca yün ceketler kabul edilir ve bir hafta sonra teslim edilir.",
        ],
        correctIndex: 0,
        explanationTr: "Son paragrafta çantanın tartıldığı, yıkanıp kurutulup ertesi öğleden sonra katlanmış teslim edildiği anlatılıyor.",
      },
    ],
  },

  // =========================================================================
  // B1 (4)
  // =========================================================================
  {
    id: "gr-b1-01",
    level: "B1",
    format: "guide",
    titleEn: "What to Check Before Signing a US Apartment Lease",
    titleTr: "ABD'de Kira Kontratı İmzalamadan Önce Nelere Bakmalı?",
    subtitleTr: "Denver · Faturalar, depozito ve gizli bina ücretleri",
    paragraphs: [
      {
        id: "gr-b1-01-p1",
        en: "When you tour an apartment in the United States, the monthly rent listed online rarely tells the whole story. Before you fall in love with the floor plan, ask which utilities are rolled into the rent and which ones you have to open in your own name.",
        tr: "Amerika'da bir daireyi gezerken internette yazan aylık kira nadiren tüm tabloyu gösterir. Kat planına âşık olmadan önce hangi faturaların kiraya dahil olduğunu ve hangilerini kendi adına açtırman gerektiğini sor.",
        breathGroups: [
          "When you tour an apartment in the United States,",
          "the monthly rent listed online rarely tells the whole story.",
          "Before you fall in love with the floor plan, ask which utilities are rolled into the rent",
          "and which ones you have to open in your own name.",
        ],
      },
      {
        id: "gr-b1-01-p2",
        en: "Many modern apartment complexes also charge separate monthly fees for trash pickup, parking garages, or package lockers. On top of that, most landlords ask for a refundable security deposit equal to one month of rent plus renters insurance before handing over the keys.",
        tr: "Birçok modern site ayrıca çöp toplama, kapalı otopark veya kargo dolapları için ayrı aylık ücretler yazar. Bunun üstüne çoğu ev sahibi anahtarları teslim etmeden önce bir kira tutarında iade edilebilir depozito ve kiracı sigortası ister.",
        breathGroups: [
          "Many modern apartment complexes also charge separate monthly fees",
          "for trash pickup, parking garages, or package lockers.",
          "On top of that, most landlords ask for a refundable security deposit equal to one month of rent",
          "plus renters insurance before handing over the keys.",
        ],
      },
      {
        id: "gr-b1-01-p3",
        en: "Finally, take a five-minute walk-through video on move-in day to document any scuffed walls or loose cabinet hinges. Emailing that checklist to the leasing office right away protects your security deposit when it is time to move out.",
        tr: "Son olarak, taşınma gününde çizik duvarları veya gevşek dolap menteşelerini belgelemek için beş dakikalık bir tur videosu çek. O kontrol listesini hemen kiralama ofisine e-posta atmak, taşınma zamanı geldiğinde depozitonu korur.",
        breathGroups: [
          "Finally, take a five-minute walk-through video on move-in day",
          "to document any scuffed walls or loose cabinet hinges.",
          "Emailing that checklist to the leasing office right away",
          "protects your security deposit when it is time to move out.",
        ],
      },
    ],
    keyExpressions: [
      { en: "rolled into the rent", tr: "aylık kiraya dahil edilmiş olmak" },
      { en: "renters insurance", tr: "kiracı eşya ve sorumluluk sigortası" },
      { en: "walk-through video", tr: "taşınırken evin mevcut durumunu gösteren kayıt" },
    ],
    questions: [
      {
        id: "gr-b1-01-q1",
        promptTr: "Metne göre ilan fiyatına ek olarak sıkça karşımıza çıkan gizli aylık giderler neler olabilir?",
        options: [
          "Sadece emlak vergisi.",
          "Çöp toplama, otopark veya kargo dolabı gibi ek site ücretleri.",
          "Apartman boyama masrafı.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta 'separate monthly fees for trash pickup, parking garages, or package lockers' açıkça sayılıyor.",
      },
      {
        id: "gr-b1-01-q2",
        promptTr: "Taşınma günü 5 dakikalık video çekip ofise göndermek neyi sağlar?",
        options: [
          "İlk ayın kirasında indirim kazandırır.",
          "Ücretsiz internet kurulumu sağlar.",
          "Evden çıkarken depozitonu haksız kesintilere karşı korur.",
        ],
        correctIndex: 2,
        explanationTr: "Son cümlede 'protects your security deposit when it is time to move out' şeklinde özetleniyor.",
      },
    ],
  },
  {
    id: "gr-b1-02",
    level: "B1",
    format: "email",
    titleEn: "Quick Update: Moving Our Release to Tuesday",
    titleTr: "Kısa Güncelleme: Sürümü Salıya Alıyoruz",
    subtitleTr: "San Francisco · Ürün ekibinden şeffaf proje e-postası",
    paragraphs: [
      {
        id: "gr-b1-02-p1",
        en: "Hi team, I wanted to give everyone a quick heads-up before the weekend. After reviewing the test logs from this morning, engineering and QA agreed that pushing our mobile checkout release from Friday afternoon to Tuesday morning is the smartest call.",
        tr: "Selam ekip, hafta sonundan önce herkese hızlıca haber vermek istedim. Bu sabahki test kayıtlarını inceledikten sonra mühendislik ve QA ekipleri, mobil ödeme sürümümüzü cuma öğleden sonradan salı sabahına almanın en akıllıca karar olduğunda anlaştı.",
        breathGroups: [
          "Hi team, I wanted to give everyone a quick heads-up before the weekend.",
          "After reviewing the test logs from this morning,",
          "engineering and QA agreed that pushing our mobile checkout release from Friday afternoon to Tuesday morning is the smartest call.",
        ],
      },
      {
        id: "gr-b1-02-p2",
        en: "We caught a minor retry glitch on slower cellular connections, and nobody wants the support team scrambling over the weekend if a fix is needed. Taking Monday to run one more full test pass gives us complete peace of mind.",
        tr: "Yavaş mobil bağlantılarda küçük bir yeniden deneme aksaklığı yakaladık ve bir düzeltme gerekirse destek ekibinin hafta sonu koşturmasını kimse istemez. Pazartesi gününü bir tam test turu daha koşmaya ayırmak bize tam bir gönül rahatlığı verecek.",
        breathGroups: [
          "We caught a minor retry glitch on slower cellular connections,",
          "and nobody wants the support team scrambling over the weekend if a fix is needed.",
          "Taking Monday to run one more full test pass gives us complete peace of mind.",
        ],
      },
      {
        id: "gr-b1-02-p3",
        en: "Marketing has already paused the announcement emails, so nothing customer-facing is affected. Thanks a ton for staying flexible, and feel free to ping me on Slack if you have any questions.",
        tr: "Pazarlama ekibi duyuru e-postalarını şimdiden duraklattı, yani müşteriye yansıyan hiçbir şey etkilenmedi. Esnek kaldığınız için çok teşekkürler, sorunuz olursa Slack'ten bana rahatça yazabilirsiniz.",
        breathGroups: [
          "Marketing has already paused the announcement emails,",
          "so nothing customer-facing is affected.",
          "Thanks a ton for staying flexible, and feel free to ping me on Slack if you have any questions.",
        ],
      },
    ],
    keyExpressions: [
      { en: "give everyone a quick heads-up", tr: "herkese hızlıca önceden bilgi vermek" },
      { en: "scrambling over the weekend", tr: "hafta sonu panikle acil müdahale etmek" },
      { en: "ping me on Slack", tr: "Slack'ten bana kısa mesaj at" },
    ],
    questions: [
      {
        id: "gr-b1-02-q1",
        promptTr: "E-postaya göre müşteriler bu değişiklikten nasıl etkilendi?",
        options: [
          "Duyuru e-postaları durdurulduğu için müşteriye yansıyan bir etki olmadı.",
          "Müşterilere özür kuponu gönderildi.",
          "Uygulama pazartesiye kadar kapatıldı.",
        ],
        correctIndex: 0,
        explanationTr: "Üçüncü paragrafta 'nothing customer-facing is affected' net olarak belirtiliyor.",
      },
      {
        id: "gr-b1-02-q2",
        promptTr: "Sürümün cuma yerine salı sabahına ertelenmesinin ana sebebi nedir?",
        options: [
          "Pazarlama ekibi e-postaları henüz yazmadığı için.",
          "Yavaş mobil bağlantıda yakalanan hatayı test edip hafta sonu krizini önlemek için.",
          "Yönetici tatile çıktığı için.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta yavaş hücresel ağdaki aksaklık ve hafta sonu destek krizini önleme amacı açıklanıyor.",
      },
    ],
  },
  {
    id: "gr-b1-03",
    level: "B1",
    format: "story",
    titleEn: "Splitting Bills with a New Roommate in Chicago",
    titleTr: "Chicago'da Yeni Ev Arkadaşıyla Ev Düzeni Kurmak",
    subtitleTr: "Şehir Hayatı · Ortak giderler, nöbetleşe işler ve net iletişim",
    paragraphs: [
      {
        id: "gr-b1-03-p1",
        en: "When I moved to Chicago for my first full-time job, splitting a two-bedroom apartment near the train line cut my housing cost almost in half. My new roommate, Jordan, had already lived in the city for three years and knew every shortcut to making shared life smooth.",
        tr: "İlk tam zamanlı işim için Chicago'ya taşındığımda, tren hattına yakın iki odalı bir daireyi paylaşmak konut masrafımı neredeyse yarıya indirdi. Yeni ev arkadaşım Jordan şehirde zaten üç yıldır yaşıyordu ve ortak yaşamı sorunsuz kılmanın her püf noktasını biliyordu.",
        breathGroups: [
          "When I moved to Chicago for my first full-time job,",
          "splitting a two-bedroom apartment near the train line cut my housing cost almost in half.",
          "My new roommate, Jordan, had already lived in the city for three years",
          "and knew every shortcut to making shared life smooth.",
        ],
      },
      {
        id: "gr-b1-03-p2",
        en: "On our very first Sunday, we sat at the kitchen table over coffee and wrote down a few simple ground rules. We split electricity and internet fifty-fifty through a shared expense app, kept our own groceries on separate fridge shelves, and agreed never to leave dirty dishes in the sink overnight.",
        tr: "Daha ilk pazar günümüzde kahve eşliğinde mutfak masasına oturup birkaç basit temel kural yazdık. Elektrik ve interneti ortak gider uygulaması üzerinden yarı yarıya böldük, kendi market ürünlerimizi ayrı buzdolabı raflarında tuttuk ve gece boyunca lavaboda kirli bulaşık bırakmamaya söz verdik.",
        breathGroups: [
          "On our very first Sunday, we sat at the kitchen table over coffee",
          "and wrote down a few simple ground rules.",
          "We split electricity and internet fifty-fifty through a shared expense app,",
          "kept our own groceries on separate fridge shelves, and agreed never to leave dirty dishes in the sink overnight.",
        ],
      },
      {
        id: "gr-b1-03-p3",
        en: "Those ten minutes of honest conversation saved us from months of silent frustration. A year later, we renewed our lease together and even host a casual potluck dinner for friends once a month.",
        tr: "O on dakikalık dürüst sohbet bizi aylarca sürecek sessiz gerginlikten kurtardı. Bir yıl sonra kontratımızı birlikte yeniledik ve hatta ayda bir arkadaşlarımız için herkesin bir tabak getirdiği samimi akşam yemekleri düzenliyoruz.",
        breathGroups: [
          "Those ten minutes of honest conversation saved us from months of silent frustration.",
          "A year later, we renewed our lease together",
          "and even host a casual potluck dinner for friends once a month.",
        ],
      },
    ],
    keyExpressions: [
      { en: "simple ground rules", tr: "en baştan konulan temel ortak kurallar" },
      { en: "split fifty-fifty", tr: "tam yarı yarıya paylaşmak" },
      { en: "casual potluck dinner", tr: "her konuğun bir yemek getirdiği samimi davet" },
    ],
    questions: [
      {
        id: "gr-b1-03-q1",
        promptTr: "Ev arkadaşları mutfak ve buzdolabı konusunda nasıl bir kural belirledi?",
        options: [
          "Her akşam dışarıdan sipariş vermeye karar verdiler.",
          "Buzdolabını haftalık sırayla kullanmaya anlaştılar.",
          "Market ürünlerini ayrı raflarda tutup gece lavaboda kirli bulaşık bırakmamaya anlaştılar.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta ayrı raf ve gece lavaboda kirli bulaşık bırakmama anlaşması açıkça anlatılıyor.",
      },
      {
        id: "gr-b1-03-q2",
        promptTr: "İlk pazar günü yaptıkları on dakikalık konuşmanın uzun vadeli sonucu ne oldu?",
        options: [
          "Sessiz gerginlikleri önledi ve bir yıl sonra kontratı birlikte yenilediler.",
          "Altı ay sonra ayrı evlere çıktılar.",
          "Elektrik faturasını ev sahibine ödettiler.",
        ],
        correctIndex: 0,
        explanationTr: "Son paragrafta sessiz gerginlikten kurtuldukları ve kontratı yeniledikleri belirtiliyor.",
      },
    ],
  },
  {
    id: "gr-b1-04",
    level: "B1",
    format: "email",
    titleEn: "Following Up After a Great First Job Interview",
    titleTr: "İlk İş Görüşmesi Sonrası Etkili Teşekkür E-postası",
    subtitleTr: "E-posta · ABD işe alım kültüründe 24 saat kuralı ve somut geri dönüş",
    paragraphs: [
      {
        id: "gr-b1-04-p1",
        en: "Hi Maya, thank you so much for taking the time to speak with me this afternoon about the product analyst role. I really enjoyed learning how your team uses weekly customer interviews to shape the roadmap.",
        tr: "Merhaba Maya, bu öğleden sonra ürün analisti pozisyonu hakkında benimle konuşmaya vakit ayırdığınız için çok teşekkür ederim. Ekibinizin yol haritasını şekillendirmek için haftalık müşteri görüşmelerini nasıl kullandığını öğrenmekten gerçekten keyif aldım.",
        breathGroups: [
          "Hi Maya, thank you so much for taking the time to speak with me this afternoon",
          "about the product analyst role.",
          "I really enjoyed learning how your team uses weekly customer interviews",
          "to shape the roadmap.",
        ],
      },
      {
        id: "gr-b1-04-p2",
        en: "Our conversation about cutting onboarding drop-off stayed with me after the call. At my current company, rebuilding our welcome checklist lifted thirty-day retention by twelve points, and I would be excited to bring that same habit here.",
        tr: "Görüşmeden sonra kullanıcıların ilk kayıt aşamasında vazgeçmesini azaltma üzerine konuşmamız aklımda kaldı. Mevcut şirketimde karşılama kontrol listemizi yenilemek otuz günlük tutundurmayı on iki puan artırmıştı; aynı yaklaşımı buraya da taşımaktan heyecan duyarım.",
        breathGroups: [
          "Our conversation about cutting onboarding drop-off stayed with me after the call.",
          "At my current company, rebuilding our welcome checklist lifted thirty-day retention by twelve points,",
          "and I would be excited to bring that same habit here.",
        ],
      },
      {
        id: "gr-b1-04-p3",
        en: "Please let me know if I can send over any work samples or references as you review candidates. Thanks again for a thoughtful conversation, and I look forward to hearing about next steps.",
        tr: "Adayları değerlendirirken paylaşabileceğim çalışma örnekleri veya referanslar olursa lütfen haber verin. Düşünceli sohbetiniz için tekrar teşekkür ederim; sonraki adımlar hakkında haberlerinizi bekliyorum.",
        breathGroups: [
          "Please let me know if I can send over any work samples or references",
          "as you review candidates.",
          "Thanks again for a thoughtful conversation,",
          "and I look forward to hearing about next steps.",
        ],
      },
    ],
    keyExpressions: [
      { en: "shape the roadmap", tr: "ürün yol haritasını şekillendirmek" },
      { en: "stayed with me after the call", tr: "görüşmeden sonra aklımda kaldı / beni etkiledi" },
      { en: "send over any work samples", tr: "çalışma örnekleri göndermek" },
    ],
    questions: [
      {
        id: "gr-b1-04-q1",
        promptTr: "Aday ikinci paragrafta kendi geçmiş başarısını nasıl konuya bağlıyor?",
        options: [
          "Görüşmede hiç konuşulmamış tamamen farklı bir maaş beklentisini gündeme getirerek.",
          "Görüşmede geçen 'onboarding drop-off' sorununa benzer geçmiş bir başarısını somut veriyle paylaşarak.",
          "Mevcut şirketindeki yöneticisinden şikâyet ederek.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta 'cutting onboarding drop-off' konusuna doğrudan bağlanıp 12 puanlık tutundurma artışı örnek veriliyor.",
      },
      {
        id: "gr-b1-04-q2",
        promptTr: "Aday son paragrafta süreci kolaylaştırmak için ne teklif ediyor?",
        options: [
          "Ertesi sabah haber vermeden ofise uğramayı.",
          "Ücretli bir danışmanlık faturası kesmeyi.",
          "Gerekirse çalışma örnekleri veya referans göndermeyi.",
        ],
        correctIndex: 2,
        explanationTr: "'send over any work samples or references' cümlesi son paragrafta net biçimde yer alıyor.",
      },
    ],
  },

  // =========================================================================
  // B2 (4)
  // =========================================================================
  {
    id: "gr-b2-01",
    level: "B2",
    format: "guide",
    titleEn: "Why Your US Credit Score Opens So Many Doors",
    titleTr: "ABD Kredi Puanı Neden Bu Kadar Çok Kapıyı Açar?",
    subtitleTr: "Finans & Yaşam · Ev kiralama, araç finansmanı ve kart stratejisi",
    paragraphs: [
      {
        id: "gr-b2-01-p1",
        en: "Newcomers to the United States are often surprised to learn that having zero debt does not automatically give you a strong credit score. Lenders, landlords, and even cell phone carriers look at a three-digit history showing that you can borrow small amounts and pay them back on time.",
        tr: "Amerika'ya yeni gelenler genellikle hiç borcu olmamanın otomatik olarak yüksek kredi puanı getirmediğini öğrenince şaşırır. Bankalar, ev sahipleri ve hatta GSM operatörleri, küçük tutarlar borçlanıp zamanında ödeyebildiğini gösteren üç haneli geçmişe bakar.",
        breathGroups: [
          "Newcomers to the United States are often surprised to learn",
          "that having zero debt does not automatically give you a strong credit score.",
          "Lenders, landlords, and even cell phone carriers look at a three-digit history",
          "showing that you can borrow small amounts and pay them back on time.",
        ],
      },
      {
        id: "gr-b2-01-p2",
        en: "Two habits drive most of that score: never missing a due date and keeping your credit utilization low. Even if you pay your card off in full every month, maxing out your limit before the statement closes can temporarily pull your score down.",
        tr: "Bu puanın büyük kısmını iki alışkanlık belirler: son ödeme tarihini asla kaçırmamak ve kredi kullanım oranını düşük tutmak. Kartını her ay tamamen kapatsan bile ekstre kesilmeden limiti ağzına kadar doldurmak puanını geçici olarak aşağı çekebilir.",
        breathGroups: [
          "Two habits drive most of that score:",
          "never missing a due date and keeping your credit utilization low.",
          "Even if you pay your card off in full every month,",
          "maxing out your limit before the statement closes can temporarily pull your score down.",
        ],
      },
      {
        id: "gr-b2-01-p3",
        en: "Building a solid profile takes patience, not big spending. Putting one recurring bill like groceries or streaming on a starter card with autopay turned on steadily builds trust without costing a single cent in interest.",
        tr: "Sağlam bir profil kurmak büyük harcamalar değil sabır ister. Market veya abonelik gibi düzenli tek bir faturayı otomatik ödemesi açık bir başlangıç kartına bağlamak, tek sent faiz ödemeden istikrarlı biçimde güven inşa eder.",
        breathGroups: [
          "Building a solid profile takes patience, not big spending.",
          "Putting one recurring bill like groceries or streaming on a starter card with autopay turned on",
          "steadily builds trust without costing a single cent in interest.",
        ],
      },
    ],
    keyExpressions: [
      { en: "credit utilization", tr: "toplam kart limitinin kullanılan yüzdesi" },
      { en: "pay your card off in full", tr: "ekstre borcunun tamamını faizsiz kapatmak" },
      { en: "recurring bill", tr: "her ay düzenli tekrarlanan fatura" },
    ],
    questions: [
      {
        id: "gr-b2-01-q1",
        promptTr: "Metne göre borcunu her ay tamamen ödesen bile puanını geçici olarak ne düşürebilir?",
        options: [
          "Ekstre kesilmeden kart limitinin tamamına yakınını harcamak.",
          "Otomatik ödeme talimatı açmak.",
          "Kartı sadece market alışverişinde kullanmak.",
        ],
        correctIndex: 0,
        explanationTr: "İkinci paragrafta 'maxing out your limit before the statement closes can temporarily pull your score down' ifadesi bunu açıklar.",
      },
      {
        id: "gr-b2-01-q2",
        promptTr: "Faiz ödemeden kredi geçmişi kurmak için önerilen en güvenli yöntem hangisidir?",
        options: [
          "Kredi kartı kullanmaktan tamamen kaçınmak.",
          "Aynı ay içinde beş farklı kart açmak.",
          "Düzenli küçük bir faturayı otomatik ödemeli başlangıç kartına bağlamak.",
        ],
        correctIndex: 2,
        explanationTr: "Son paragrafta tek bir düzenli faturayı otomatik ödemesi açık başlangıç kartına bağlamak öneriliyor.",
      },
    ],
  },
  {
    id: "gr-b2-02",
    level: "B2",
    format: "essay",
    titleEn: "How Mobile Ordering Changed the American Morning",
    titleTr: "Mobil Sipariş Amerikan Sabahlarını Nasıl Değiştirdi?",
    subtitleTr: "Kültür · Kahve sırası, kişiselleştirme ve hız alışkanlığı",
    paragraphs: [
      {
        id: "gr-b2-02-p1",
        en: "Walk into almost any busy coffee shop in Chicago or Austin at eight in the morning, and you will notice an interesting split. While only three people stand at the register, twenty cups are already lined up on the mobile pickup shelf waiting for commuters.",
        tr: "Sabah sekizde Chicago veya Austin'de yoğun bir kahveciye girdiğinde ilginç bir ayrım fark edersin. Kasada sadece üç kişi beklerken, işe gidenler için mobil teslim rafında yirmi bardak şimdiden sıraya dizilmiştir.",
        breathGroups: [
          "Walk into almost any busy coffee shop in Chicago or Austin at eight in the morning,",
          "and you will notice an interesting split.",
          "While only three people stand at the register,",
          "twenty cups are already lined up on the mobile pickup shelf waiting for commuters.",
        ],
      },
      {
        id: "gr-b2-02-p2",
        en: "Apps did not just remove waiting in line; they quietly made custom orders much easier to place. Asking a busy barista out loud for light ice, two pumps of vanilla, and oat milk can feel awkward, whereas tapping four sliders on a phone feels effortless.",
        tr: "Uygulamalar yalnızca sırada beklemeyi kaldırmadı; kişiselleştirilmiş sipariş vermeyi de sessizce çok kolaylaştırdı. Yoğun bir baristaya sesli olarak az buz, iki pompa vanilya ve yulaf sütü sıralamak tuhaf hissettirebilirken, telefonda dört seçeneğe dokunmak zahmetsiz gelir.",
        breathGroups: [
          "Apps did not just remove waiting in line;",
          "they quietly made custom orders much easier to place.",
          "Asking a busy barista out loud for light ice, two pumps of vanilla, and oat milk can feel awkward,",
          "whereas tapping four sliders on a phone feels effortless.",
        ],
      },
      {
        id: "gr-b2-02-p3",
        en: "Of course, something small gets traded away in the rush. Fewer quick hellos happen across the counter, yet on a rainy Tuesday when your train arrives in four minutes, grabbing your cup by name and walking straight back out feels hard to beat.",
        tr: "Elbette bu telaşta küçük bir şeyden feragat ediliyor. Tezgâh arkasından daha az ayaküstü selamlaşma yaşanıyor, yine de yağmurlu bir salı sabahı trenin dört dakika sonra gelecekken isminin yazılı olduğu bardağı kapıp hemen çıkmanın yerini tutmak zor.",
        breathGroups: [
          "Of course, something small gets traded away in the rush.",
          "Fewer quick hellos happen across the counter,",
          "yet on a rainy Tuesday when your train arrives in four minutes,",
          "grabbing your cup by name and walking straight back out feels hard to beat.",
        ],
      },
    ],
    keyExpressions: [
      { en: "mobile pickup shelf", tr: "uygulamadan verilen siparişlerin bırakıldığı raf" },
      { en: "traded away in the rush", tr: "hız telaşı içinde gözden çıkarılan şey" },
      { en: "hard to beat", tr: "yerini tutması zor / rakipsiz" },
    ],
    questions: [
      {
        id: "gr-b2-02-q1",
        promptTr: "Yazar, mobil uygulamaların kahve siparişlerinde nasıl ikincil bir etki yarattığını savunuyor?",
        options: [
          "Kahve fiyatlarını yarıya indirdiğini.",
          "İnsanların uzun kişiselleştirmeleri çekinmeden eklemesini kolaylaştırdığını.",
          "Büyük boy kahve satışını bitirdiğini.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta uzun özelleştirmeleri sesli söylemenin çekingenlik yaratabildiği, telefonda dokunmanınsa zahmetsiz olduğu vurgulanıyor.",
      },
      {
        id: "gr-b2-02-q2",
        promptTr: "Bu hız karşılığında neyin azaldığı belirtiliyor?",
        options: [
          "Tezgâh başındaki kısa günlük selamlaşmaların.",
          "Kahve çeşitliliğinin.",
          "Çalışanların çalışma saatlerinin.",
        ],
        correctIndex: 0,
        explanationTr: "Üçüncü paragrafta 'Fewer quick hellos happen across the counter' ifadesi bunu anlatıyor.",
      },
    ],
  },
  {
    id: "gr-b2-03",
    level: "B2",
    format: "email",
    titleEn: "Proposing a Two-Week Remote Work Trial",
    titleTr: "Yöneticiye İki Haftalık Uzaktan Çalışma Önerisi",
    subtitleTr: "Kariyer · Verimlilik odaklı, güven veren ABD iş yazışması",
    paragraphs: [
      {
        id: "gr-b2-03-p1",
        en: "Hi Rachel, I wanted to run a quick idea by you ahead of next month. My family is hosting a reunion in Boston during the first two weeks of October, and I would love to work remotely from there rather than taking unpaid leave.",
        tr: "Selam Rachel, gelecek aydan önce sana hızlıca bir fikir danışmak istedim. Ailem ekimin ilk iki haftasında Boston'da bir araya geliyor ve ücretsiz izin almak yerine oradan uzaktan çalışmayı çok isterim.",
        breathGroups: [
          "Hi Rachel, I wanted to run a quick idea by you ahead of next month.",
          "My family is hosting a reunion in Boston during the first two weeks of October,",
          "and I would love to work remotely from there rather than taking unpaid leave.",
        ],
      },
      {
        id: "gr-b2-03-p2",
        en: "Because Boston is only one time zone ahead of our Chicago office, I will keep my exact core hours and join every standup and client call live. I have already tested the fiber internet at my parents' house and blocked out a quiet desk room so there will be zero disruption to our October product roadmap.",
        tr: "Boston, Chicago ofisimizden sadece bir saat ileride olduğu için tam çekirdek mesai saatlerimi koruyup tüm günlük toplantılara ve müşteri görüşmelerine canlı katılacağım. Ailemin evindeki fiber interneti şimdiden test ettim ve ekim ürün yol haritamızda sıfır aksama olması için sessiz bir çalışma odası ayırdım.",
        breathGroups: [
          "Because Boston is only one time zone ahead of our Chicago office,",
          "I will keep my exact core hours and join every standup and client call live.",
          "I have already tested the fiber internet at my parents' house and blocked out a quiet desk room",
          "so there will be zero disruption to our October product roadmap.",
        ],
      },
      {
        id: "gr-b2-03-p3",
        en: "Let me know if this works on your end, or if we should review my deliverables together during Thursday's check-in. Thanks for considering it!",
        tr: "Senin tarafında uygun olup olmadığını ya da perşembe görüşmemizde teslim kalemlerimi birlikte gözden geçirmemiz gerekip gerekmediğini haber ver. Değerlendirdiğin için teşekkürler!",
        breathGroups: [
          "Let me know if this works on your end,",
          "or if we should review my deliverables together during Thursday's check-in.",
          "Thanks for considering it!",
        ],
      },
    ],
    keyExpressions: [
      { en: "run a quick idea by you", tr: "sana hızlıca bir fikir danışmak / ön yoklama yapmak" },
      { en: "keep my exact core hours", tr: "çekirdek çalışma saatlerini birebir korumak" },
      { en: "review my deliverables", tr: "teslim edeceğim iş kalemlerini gözden geçirmek" },
    ],
    questions: [
      {
        id: "gr-b2-03-q1",
        promptTr: "Çalışan yöneticisinin olası endişelerini gidermek için şimdiden hangi hazırlıkları yapmış?",
        options: [
          "Yeni bir dizüstü bilgisayar satın almış.",
          "Müşteri toplantılarını Kasım ayına ertelemiş.",
          "Fiber interneti test etmiş ve sessiz bir çalışma odası ayarlamış.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta 'tested the fiber internet' ve 'blocked out a quiet desk room' detayları açıkça paylaşılıyor.",
      },
      {
        id: "gr-b2-03-q2",
        promptTr: "E-postadaki 'run a quick idea by you' ifadesi ne anlama gelir?",
        options: [
          "Onay almadan hemen uygulamaya geçmek.",
          "Bir fikri görüş ve onay almak için kısaca paylaşmak.",
          "Acil bir şikâyet iletmek.",
        ],
        correctIndex: 1,
        explanationTr: "Amerikan iş kültüründe 'run an idea by someone', bir öneriyi tartışmak ve görüş almak için sunmak demektir.",
      },
    ],
  },
  {
    id: "gr-b2-04",
    level: "B2",
    format: "guide",
    titleEn: "Decoding an American Medical Bill Without Panicking",
    titleTr: "Amerikan Hastane Faturasını Panik Yapmadan Okumak",
    subtitleTr: "Rehber · 'This is not a bill' yazısı, EOB ve ayrıntılı döküm hakkı",
    paragraphs: [
      {
        id: "gr-b2-04-p1",
        en: "The first time a newcomer opens an envelope from an American health insurer, the dollar figures can look terrifying. Look closely at the top corner before reaching for your wallet: most early statements are an Explanation of Benefits marked clearly with the words this is not a bill.",
        tr: "ABD'ye yeni gelen biri bir sağlık sigortası zarfını ilk açtığında dolar rakamları korkutucu görünebilir. Cüzdanına uzanmadan önce üst köşeye dikkatle bak: ilk gelen belgelerin çoğu, üzerinde açıkça 'bu bir fatura değildir' yazan bir Haklar Açıklamasıdır (EOB).",
        breathGroups: [
          "The first time a newcomer opens an envelope from an American health insurer,",
          "the dollar figures can look terrifying.",
          "Look closely at the top corner before reaching for your wallet:",
          "most early statements are an Explanation of Benefits marked clearly with the words this is not a bill.",
        ],
      },
      {
        id: "gr-b2-04-p2",
        en: "That document simply walks through the math between the clinic and your insurance plan. The hospital lists a steep retail charge, your insurer applies a steep in-network discount, and only the smaller remaining balance moves toward your deductible or copay.",
        tr: "Bu belge yalnızca klinik ile sigorta planın arasındaki hesabı adım adım gösterir. Hastane yüksek bir liste fiyatı yazar, sigortan anlaşmalı kurum indirimini uygular ve yalnızca geriye kalan daha küçük tutar muafiyetine veya katılım payına yansır.",
        breathGroups: [
          "That document simply walks through the math between the clinic and your insurance plan.",
          "The hospital lists a steep retail charge, your insurer applies a steep in-network discount,",
          "and only the smaller remaining balance moves toward your deductible or copay.",
        ],
      },
      {
        id: "gr-b2-04-p3",
        en: "When the real invoice finally arrives from the provider, compare every line against that insurance summary. If a number looks unfamiliar, call the billing office and ask for an itemized statement; duplicate lab codes get corrected far more often than most patients realize.",
        tr: "Sağlık kuruluşundan gerçek fatura sonunda geldiğinde her satırı o sigorta özetiyle karşılaştır. Bir rakam tanıdık gelmiyorsa faturalama birimini arayıp ayrıntılı kalem dökümü iste; mükerrer tahlil kodları çoğu hastanın fark ettiğinden çok daha sık düzeltilir.",
        breathGroups: [
          "When the real invoice finally arrives from the provider,",
          "compare every line against that insurance summary.",
          "If a number looks unfamiliar, call the billing office and ask for an itemized statement;",
          "duplicate lab codes get corrected far more often than most patients realize.",
        ],
      },
    ],
    keyExpressions: [
      { en: "Explanation of Benefits", tr: "sigorta ödeme dökümü / haklar açıklaması (EOB)" },
      { en: "in-network discount", tr: "anlaşmalı hastane / kurum indirimi" },
      { en: "ask for an itemized statement", tr: "kalem kalem ayrıntılı fatura dökümü istemek" },
    ],
    questions: [
      {
        id: "gr-b2-04-q1",
        promptTr: "Sigortadan gelen ilk belgede yüksek rakamlar gördüğünde hemen ödeme yapmamanın nedeni nedir?",
        options: [
          "Bu belge genellikle henüz fatura olmayan, sigortanın indirim hesabını gösteren bir EOB özetidir.",
          "ABD hastaneleri ilk gönderilen mektupları her zaman yanlışlıkla yollar.",
          "Tüm hastane ziyaretleri sigortasız bile tamamen ücretsizdir.",
        ],
        correctIndex: 0,
        explanationTr: "İlk paragrafta erken gelen belgenin 'Explanation of Benefits' olduğu ve üzerinde 'this is not a bill' yazdığı anlatılıyor.",
      },
      {
        id: "gr-b2-04-q2",
        promptTr: "Gerçek fatura geldiğinde tanıdık gelmeyen bir tutarla karşılaşırsan rehber ne yapmanı öneriyor?",
        options: [
          "Faturayı görmezden gelip hiç yanıt vermemeyi.",
          "Hemen yeni bir sigorta şirketine geçmeyi.",
          "Faturalama birimini arayıp kalem kalem ayrıntılı döküm (itemized statement) istemeyi.",
        ],
        correctIndex: 2,
        explanationTr: "Son paragrafta ayrıntılı döküm istemenin mükerrer tahlil kodlarını ortaya çıkarıp düzelttirebildiği vurgulanıyor.",
      },
    ],
  },

  // =========================================================================
  // C1 (4)
  // =========================================================================
  {
    id: "gr-c1-01",
    level: "C1",
    format: "essay",
    titleEn: "Finding the Real Balance in Hybrid Work",
    titleTr: "Hibrit Çalışmada Gerçek Dengeyi Bulmak",
    subtitleTr: "İş Dünyası · Odaklanma günleri ile yüz yüze yaratıcılık",
    paragraphs: [
      {
        id: "gr-c1-01-p1",
        en: "Over the past few years, the debate around office attendance has often sounded unnecessarily polarized. Critics of remote work warn about eroding mentorship, while advocates point out that commuting ninety minutes just to sit on video calls makes little sense.",
        tr: "Son birkaç yılda ofise devam tartışması çoğu zaman gereksiz yere kutuplaşmış duyuldu. Uzaktan çalışmayı eleştirenler mentorluğun aşınmasından endişe ederken, savunucular sırf görüntülü toplantılara girmek için doksan dakika yol çekmenin pek anlamı olmadığına dikkat çekiyor.",
        breathGroups: [
          "Over the past few years, the debate around office attendance has often sounded unnecessarily polarized.",
          "Critics of remote work warn about eroding mentorship,",
          "while advocates point out that commuting ninety minutes just to sit on video calls makes little sense.",
        ],
      },
      {
        id: "gr-c1-01-p2",
        en: "The teams thriving under hybrid schedules tend to treat office days and home days as fundamentally different tools. Rather than enforcing arbitrary headcounts, they cluster design reviews, onboarding sessions, and whiteboarding into two anchor days when everyone is actually in the same room.",
        tr: "Hibrit düzende başarıyla ilerleyen ekipler ofis günleriyle ev günlerini temelden farklı araçlar olarak ele alma eğiliminde. Keyfî yoklama sayıları dayatmak yerine, tasarım değerlendirmelerini, işe alıştırma oturumlarını ve beyin fırtınalarını herkesin gerçekten aynı odada olduğu iki ana günde topluyorlar.",
        breathGroups: [
          "The teams thriving under hybrid schedules tend to treat office days and home days as fundamentally different tools.",
          "Rather than enforcing arbitrary headcounts,",
          "they cluster design reviews, onboarding sessions, and whiteboarding into two anchor days",
          "when everyone is actually in the same room.",
        ],
      },
      {
        id: "gr-c1-01-p3",
        en: "That leaves the remaining days genuinely protected for deep, uninterrupted work. When people know why they are showing up, commuting feels purposeful instead of performative.",
        tr: "Bu da kalan günleri derin ve kesintisiz çalışma için gerçekten korunaklı hâle getiriyor. İnsanlar neden ofise geldiklerini bildiğinde, işe gidip gelmek göstermelik olmaktan çıkıp anlamlı hissettiriyor.",
        breathGroups: [
          "That leaves the remaining days genuinely protected for deep, uninterrupted work.",
          "When people know why they are showing up,",
          "commuting feels purposeful instead of performative.",
        ],
      },
    ],
    keyExpressions: [
      { en: "arbitrary headcounts", tr: "amacı belirsiz, salt sayı tutturmaya yönelik ofis yoklaması" },
      { en: "two anchor days", tr: "tüm ekibin ortaklaşa ofiste buluştuğu iki ana gün" },
      { en: "purposeful instead of performative", tr: "göstermelik olmak yerine anlamlı ve amaçlı" },
    ],
    questions: [
      {
        id: "gr-c1-01-q1",
        promptTr: "Başarılı hibrit ekipler ofis günlerini nasıl değerlendiriyor?",
        options: [
          "Herkesin bireysel olarak e-posta yanıtlaması için.",
          "Haftada beş gün zorunlu tutarak.",
          "Tasarım değerlendirmesi, işe alıştırma ve ortak beyin fırtınasını iki ana günde toplayarak.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta işbirliği gerektiren toplantıların iki ortak ana günde ('anchor days') toplandığı anlatılıyor.",
      },
      {
        id: "gr-c1-01-q2",
        promptTr: "Son cümledeki 'performative' kelimesi bağlamda neyi ifade ediyor?",
        options: [
          "Gerçek bir fayda üretmeden sırf görünmek için yapılan göstermelik hareketi.",
          "Yüksek performanslı çalışmayı.",
          "Sahne sunumu yapmayı.",
        ],
        correctIndex: 0,
        explanationTr: "'purposeful instead of performative' karşıtlığı, amaçlı gelmek ile sırf masada görünmek için gelmek arasındaki farkı vurgular.",
      },
    ],
  },
  {
    id: "gr-c1-02",
    level: "C1",
    format: "essay",
    titleEn: "Inside America's Drive-Thru Economy",
    titleTr: "Amerika'nın Arabadan Hizmet Ekonomisinin Perde Arkası",
    subtitleTr: "Şehir & İşletme · Çift şeritler, sesli hoparlörler ve hız mühendisliği",
    paragraphs: [
      {
        id: "gr-c1-02-p1",
        en: "To understand suburban American life, few structures are more revealing than the modern drive-thru lane. What began in the mid-twentieth century as a novelty for burger stands now accounts for well over half of sales at major fast-food chains and extends to pharmacies, banks, and even dry cleaners.",
        tr: "Amerikan banliyö yaşamını anlamak için modern drive-thru şeridinden daha açıklayıcı çok az yapı vardır. Yirminci yüzyılın ortasında burger büfeleri için bir yenilik olarak başlayan sistem, bugün büyük hızlı yemek zincirlerinde satışların yarısından fazlasını oluşturuyor ve eczanelere, bankalara hatta kuru temizlemecilere kadar uzanıyor.",
        breathGroups: [
          "To understand suburban American life, few structures are more revealing than the modern drive-thru lane.",
          "What began in the mid-twentieth century as a novelty for burger stands",
          "now accounts for well over half of sales at major fast-food chains",
          "and extends to pharmacies, banks, and even dry cleaners.",
        ],
      },
      {
        id: "gr-c1-02-p2",
        en: "Behind the casual speaker box lies intense operational engineering. Restaurant chains measure average wait times down to the second, splitting traffic into dual ordering lanes and dedicated mobile-pickup bypasses so one complicated family order never stalls six commuters behind it.",
        tr: "Sıradan görünen hoparlör kutusunun arkasında yoğun bir operasyon mühendisliği yatar. Restoran zincirleri ortalama bekleme sürelerini saniyesine kadar ölçer; karmaşık tek bir aile siparişi arkasındaki altı sürücüyü kilitlemesin diye trafiği çift sipariş şeridine ve özel mobil teslim geçişlerine ayırır.",
        breathGroups: [
          "Behind the casual speaker box lies intense operational engineering.",
          "Restaurant chains measure average wait times down to the second,",
          "splitting traffic into dual ordering lanes and dedicated mobile-pickup bypasses",
          "so one complicated family order never stalls six commuters behind it.",
        ],
      },
      {
        id: "gr-c1-02-p3",
        en: "That constant pursuit of throughput also explains why drive-thru English sounds so clipped and rhythmic. Every greeting, menu confirmation, and pull-forward instruction is trimmed to the shortest courteous phrase that keeps the line gliding smoothly.",
        tr: "Bu kesintisiz akış arayışı, drive-thru İngilizcesinin neden bu kadar kısa ve ritmik duyulduğunu da açıklar. Her selamlama, menü onayı ve ileri çekme talimatı, kuyruğu pürüzsüzce akıtacak en kısa kibar kalıba indirgenmiştir.",
        breathGroups: [
          "That constant pursuit of throughput also explains why drive-thru English sounds so clipped and rhythmic.",
          "Every greeting, menu confirmation, and pull-forward instruction is trimmed",
          "to the shortest courteous phrase that keeps the line gliding smoothly.",
        ],
      },
    ],
    keyExpressions: [
      { en: "accounts for well over half", tr: "yarısından çok daha fazlasını oluşturmak" },
      { en: "dedicated mobile-pickup bypasses", tr: "mobil siparişlere ayrılmış hızlı yan geçiş şeridi" },
      { en: "clipped and rhythmic", tr: "fazlalıkları atılmış, kısa ve ritmik" },
    ],
    questions: [
      {
        id: "gr-c1-02-q1",
        promptTr: "Çift şerit ve mobil teslim geçişi eklenmesinin temel operasyonel amacı nedir?",
        options: [
          "Menü fiyatlarını göstermek.",
          "Tek bir karmaşık siparişin arkadaki tüm sürücüleri kilitlemesini önlemek.",
          "İçerideki masa sayısını artırmak.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta 'so one complicated family order never stalls six commuters behind it' cümlesi bunu net verir.",
      },
      {
        id: "gr-c1-02-q2",
        promptTr: "Drive-thru İngilizcesinin kısa ve ritmik olmasının sebebi yazara göre nedir?",
        options: [
          "Hoparlörlerin sadece kısa kelimeleri desteklemesi.",
          "Çalışanların resmi kurallar kullanması.",
          "Sırayı akıcı tutmak için kibar ama en kısa kalıpların tercih edilmesi.",
        ],
        correctIndex: 2,
        explanationTr: "Son cümlede tüm kalıpların sırayı pürüzsüz akıtacak en kısa kibar ifadeye indirgendiği belirtiliyor.",
      },
    ],
  },
  {
    id: "gr-c1-03",
    level: "C1",
    format: "essay",
    titleEn: "Why American Pharmacies Look Like Mini Supermarkets",
    titleTr: "Amerikan Eczaneleri Neden Küçük Süpermarket Gibidir?",
    subtitleTr: "Perakende · CVS ve Walgreens'in mağaza yerleşim stratejisi",
    paragraphs: [
      {
        id: "gr-c1-03-p1",
        en: "Step inside a major American drugstore like CVS or Walgreens for the first time, and you might wonder if you walked into the wrong building. Before you ever spot a pharmacist, you pass bright aisles stocked with greeting cards, cold brew coffee, phone chargers, and seasonal candy.",
        tr: "CVS veya Walgreens gibi büyük bir Amerikan eczanesine ilk kez girdiğinde yanlış binaya mı girdim diye şaşırabilirsin. Bir eczacı görmeden çok önce tebrik kartları, soğuk demleme kahve, telefon şarjları ve mevsimlik şekerlemelerle dolu ışıl ışıl reyonlardan geçersin.",
        breathGroups: [
          "Step inside a major American drugstore like CVS or Walgreens for the first time,",
          "and you might wonder if you walked into the wrong building.",
          "Before you ever spot a pharmacist, you pass bright aisles stocked with greeting cards,",
          "cold brew coffee, phone chargers, and seasonal candy.",
        ],
      },
      {
        id: "gr-c1-03-p2",
        en: "That layout is no accident. Placing the prescription counter at the very back of the store guarantees that patients waiting fifteen minutes for a refill stroll past high-margin everyday essentials they did not plan to buy.",
        tr: "Bu yerleşim tesadüf değildir. Reçete bankosunu mağazanın en arkasına koymak, ilaç yenilemesi için on beş dakika bekleyen hastaların satın almayı planlamadıkları yüksek kâr marjlı günlük ürünlerin önünden gezmesini garantiler.",
        breathGroups: [
          "That layout is no accident.",
          "Placing the prescription counter at the very back of the store guarantees",
          "that patients waiting fifteen minutes for a refill stroll past high-margin everyday essentials",
          "they did not plan to buy.",
        ],
      },
      {
        id: "gr-c1-03-p3",
        en: "At the same time, those long hours and corner-lot locations fill a genuine gap in car-centered neighborhoods. When you run out of laundry detergent or Band-Aids at ten o'clock on a Sunday night, the corner drugstore becomes the unofficial general store of modern American suburbs.",
        tr: "Aynı zamanda bu uzun çalışma saatleri ve köşe başı konumlar, araba odaklı mahallelerde gerçek bir boşluğu doldurur. Pazar gecesi saat onda çamaşır deterjanın veya yara bandın bittiğinde, köşedeki eczane modern Amerikan banliyölerinin gayriresmî bakkalına dönüşür.",
        breathGroups: [
          "At the same time, those long hours and corner-lot locations",
          "fill a genuine gap in car-centered neighborhoods.",
          "When you run out of laundry detergent or Band-Aids at ten o'clock on a Sunday night,",
          "the corner drugstore becomes the unofficial general store of modern American suburbs.",
        ],
      },
    ],
    keyExpressions: [
      { en: "high-margin everyday essentials", tr: "yüksek kâr marjlı günlük temel ürünler" },
      { en: "fill a genuine gap", tr: "gerçek bir ihtiyacı / boşluğu doldurmak" },
      { en: "corner-lot locations", tr: "ulaşımı kolay köşe başı konumlar" },
    ],
    questions: [
      {
        id: "gr-c1-03-q1",
        promptTr: "Reçete bankosunun mağazanın en arkasına yerleştirilmesinin ticari mantığı nedir?",
        options: [
          "İlaç bekleyen müşterilerin kârlı günlük ürün reyonlarından geçmesini sağlamak.",
          "Eczacıların sokak gürültüsünden uzak kalmasını sağlamak.",
          "Yasal olarak kapıdan uzak olmak zorunda olması.",
        ],
        correctIndex: 0,
        explanationTr: "İkinci paragrafta bankonun arkada olmasının bekleyen hastaları yüksek marjlı ürünlerin önünden geçirdiği anlatılıyor.",
      },
      {
        id: "gr-c1-03-q2",
        promptTr: "Yazar son paragrafta bu eczanelerin banliyölerde hangi toplumsal ihtiyacı karşıladığını belirtiyor?",
        options: [
          "Sadece reçeteli ilaçları ücretsiz dağıtmak.",
          "Geç saatlerde bile acil ev ihtiyaçları için ulaşılabilir köşe marketi işlevi görmek.",
          "Kütüphane ve çalışma alanı sunmak.",
        ],
        correctIndex: 1,
        explanationTr: "Pazar gecesi saat onda bile deterjan veya yara bandı bulunabilen gayriresmî köşe bakkalı rolü vurgulanıyor.",
      },
    ],
  },
  {
    id: "gr-c1-04",
    level: "C1",
    format: "essay",
    titleEn: "Why American National Parks Run on Timed Reservations",
    titleTr: "Amerikan Ulusal Parkları Neden Saatli Rezervasyona Geçti?",
    subtitleTr: "Analiz · Kamusal erişim hakkı ile kırılgan doğayı koruma dengesi",
    paragraphs: [
      {
        id: "gr-c1-04-p1",
        en: "For generations, spontaneously driving through the gates of Yosemite or Arches felt like an American birthright. Over the past decade, however, social media visibility and domestic road-trip booms have funneled record summer crowds onto narrow mountain roads built in the nineteen-thirties.",
        tr: "Kuşaklar boyunca Yosemite veya Arches kapılarından canın istediğinde arabayla girmek doğuştan gelen bir Amerikan hakkı gibi hissettirirdi. Ancak son on yılda sosyal medya görünürlüğü ve yurt içi karayolu gezisi patlaması, rekor yaz kalabalıklarını bin dokuz yüz otuzlarda inşa edilmiş dar dağ yollarına akıttı.",
        breathGroups: [
          "For generations, spontaneously driving through the gates of Yosemite or Arches",
          "felt like an American birthright.",
          "Over the past decade, however, social media visibility and domestic road-trip booms",
          "have funneled record summer crowds onto narrow mountain roads built in the nineteen-thirties.",
        ],
      },
      {
        id: "gr-c1-04-p2",
        en: "When parking lots overflowed by eight in the morning, frustrated drivers began parking on fragile alpine meadows and idling for hours in bumper-to-bumper exhaust. Park managers turned to timed-entry permits not to make public lands exclusive, but to spread arrivals evenly across the day.",
        tr: "Otoparklar sabah sekizde taştığında öfkeli sürücüler kırılgan dağ çayırlarına park etmeye ve tampon tampona egzoz dumanı içinde saatlerce rölantide beklemeye başladı. Park yöneticileri saatli giriş izinlerine kamusal arazileri seçkinleştirmek için değil, girişleri gün içine dengeli yaymak için geçti.",
        breathGroups: [
          "When parking lots overflowed by eight in the morning,",
          "frustrated drivers began parking on fragile alpine meadows and idling for hours in bumper-to-bumper exhaust.",
          "Park managers turned to timed-entry permits not to make public lands exclusive,",
          "but to spread arrivals evenly across the day.",
        ],
      },
      {
        id: "gr-c1-04-p3",
        en: "Critics fairly note that online booking windows favor travelers who plan months ahead over working families taking a sudden weekend off. The cleanest compromise many parks now test is releasing a second batch of passes the evening before, preserving both ecology and spontaneity.",
        tr: "Eleştirmenler haklı olarak çevrimiçi rezervasyon pencerelerinin, anlık bir hafta sonu izni alan çalışan aileler yerine aylar öncesinden plan yapan gezginleri kayırdığını belirtiyor. Pek çok parkın şimdi test ettiği en temiz uzlaşma, hem ekolojiyi hem de doğaçlamayı korumak için bir akşam önceden ikinci bir bilet grubu açmak.",
        breathGroups: [
          "Critics fairly note that online booking windows favor travelers who plan months ahead",
          "over working families taking a sudden weekend off.",
          "The cleanest compromise many parks now test is releasing a second batch of passes the evening before,",
          "preserving both ecology and spontaneity.",
        ],
      },
    ],
    keyExpressions: [
      { en: "felt like an American birthright", tr: "doğuştan gelen doğal bir hak gibi hissettirmek" },
      { en: "bumper-to-bumper exhaust", tr: "tampon tampona trafik ve egzoz yoğunluğu" },
      { en: "preserving both ecology and spontaneity", tr: "hem doğayı hem de plansız gezme özgürlüğünü korumak" },
    ],
    questions: [
      {
        id: "gr-c1-04-q1",
        promptTr: "Park yöneticileri saatli giriş rezervasyonuna esasen neden başvurdu?",
        options: [
          "Ulusal parkları yalnızca yüksek gelirli ziyaretçilere açık hâle getirmek için.",
          "Kırılgan doğayı ve dar yolları koruyup ziyaretçi girişlerini gün içine dengeli dağıtmak için.",
          "Yaz aylarında tüm özel araçların parka girişini tamamen yasaklamak için.",
        ],
        correctIndex: 1,
        explanationTr: "İkinci paragrafta amacın seçkinleştirmek değil, girişleri gün içine yaymak ve kırılgan çayırları/yolları korumak olduğu açıklanıyor.",
      },
      {
        id: "gr-c1-04-q2",
        promptTr: "Aylar öncesinden plan yapamayan ailelere yönelik eleştiriye karşı hangi uzlaşma deneniyor?",
        options: [
          "Ziyaretin bir akşam öncesinde ikinci bir rezervasyon grubunu erişime açmak.",
          "Online sistemi tamamen kapatıp sadece kapıda kura çekmek.",
          "Hafta sonu giriş ücretlerini üç katına çıkarmak.",
        ],
        correctIndex: 0,
        explanationTr: "Son cümlede 'releasing a second batch of passes the evening before' çözümü en temiz uzlaşma olarak sunuluyor.",
      },
    ],
  },

  // =========================================================================
  // C2 (4)
  // =========================================================================
  {
    id: "gr-c2-01",
    level: "C2",
    format: "essay",
    titleEn: "What We Quietly Trade for a Frictionless Life",
    titleTr: "Sürtünmesiz Bir Hayat İçin Sessizce Nelerden Vazgeçiyoruz?",
    subtitleTr: "Düşünce · Tek tıkla kolaylık ile dikkatli karar verme arasındaki gerilim",
    paragraphs: [
      {
        id: "gr-c2-01-p1",
        en: "Modern consumer technology treats friction almost exclusively as a design flaw to be eradicated. One-tap checkouts, predictive playlists, and next-morning doorstep deliveries shave away hundreds of tiny pauses that used to sit between an impulse and a commitment.",
        tr: "Modern tüketici teknolojisi sürtünmeyi neredeyse tamamen ortadan kaldırılması gereken bir tasarım kusuru olarak görür. Tek dokunuşla ödemeler, öngörülü çalma listeleri ve ertesi sabah kapıda teslimatlar, eskiden bir dürtü ile kesin bir karar arasında duran yüzlerce küçük duraksamayı tıraşlayıp yok eder.",
        breathGroups: [
          "Modern consumer technology treats friction almost exclusively as a design flaw to be eradicated.",
          "One-tap checkouts, predictive playlists, and next-morning doorstep deliveries",
          "shave away hundreds of tiny pauses that used to sit between an impulse and a commitment.",
        ],
      },
      {
        id: "gr-c2-01-p2",
        en: "Yet not all friction is wasted energy. Walking down the block to a hardware store or waiting until payday to buy a new jacket once created a natural cooling-off period, giving judgment a chance to catch up with appetite.",
        tr: "Oysa her sürtünme boşa harcanan enerji değildir. Bir nalbura kadar caddeden aşağı yürümek ya da yeni bir ceket almak için maaş gününü beklemek eskiden doğal bir soğuma süresi yaratır, sağduyunun iştaha yetişmesine fırsat tanırdı.",
        breathGroups: [
          "Yet not all friction is wasted energy.",
          "Walking down the block to a hardware store or waiting until payday to buy a new jacket",
          "once created a natural cooling-off period,",
          "giving judgment a chance to catch up with appetite.",
        ],
      },
      {
        id: "gr-c2-01-p3",
        en: "The challenge ahead is not rejecting convenience wholesale, which few people genuinely want, but reintroducing deliberate speed bumps where reflection matters most, in how we spend, how we read, and how we converse.",
        tr: "Önümüzdeki mesele, pek az insanın gerçekten istediği biçimde kolaylığı toptan reddetmek değil; nasıl harcadığımızda, nasıl okuduğumuzda ve nasıl sohbet ettiğimizde düşünmenin en çok önem taşıdığı yerlere bilinçli hız kesiciler geri yerleştirmektir.",
        breathGroups: [
          "The challenge ahead is not rejecting convenience wholesale, which few people genuinely want,",
          "but reintroducing deliberate speed bumps where reflection matters most,",
          "in how we spend, how we read, and how we converse.",
        ],
      },
    ],
    keyExpressions: [
      { en: "between an impulse and a commitment", tr: "anlık bir dürtü ile kesin bir taahhüt arasında" },
      { en: "a natural cooling-off period", tr: "kararı yeniden tartmaya yarayan doğal soğuma süresi" },
      { en: "deliberate speed bumps", tr: "düşünmek için bilinçli konulan yavaşlatıcı duraklar" },
    ],
    questions: [
      {
        id: "gr-c2-01-q1",
        promptTr: "Yazar, 'friction' (sürtünme / küçük zahmet) kavramının hangi olumlu işlevini vurguluyor?",
        options: [
          "Ürün fiyatlarını düşürmesini.",
          "Teknoloji şirketlerinin maliyetini azaltmasını.",
          "Sağduyunun anlık dürtüye yetişmesine izin veren bir soğuma süresi sağlamasını.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta 'giving judgment a chance to catch up with appetite' cümlesi bunu açıkça ifade ediyor.",
      },
      {
        id: "gr-c2-01-q2",
        promptTr: "Yazarın son paragrafta önerdiği çözüm yaklaşımı hangisidir?",
        options: [
          "Dijital kolaylıkları tamamen terk etmek.",
          "Düşünmenin kritik olduğu alışkanlıklara bilinçli yavaşlatıcı duraklar eklemek.",
          "Sadece nakit alışverişe dönmek.",
        ],
        correctIndex: 1,
        explanationTr: "'reintroducing deliberate speed bumps where reflection matters most' yazarın temel önerisidir.",
      },
    ],
  },
  {
    id: "gr-c2-02",
    level: "C2",
    format: "essay",
    titleEn: "Why Plain English Outperforms Corporate Jargon",
    titleTr: "Sade İngilizce Neden Kurumsal Jargonu Her Zaman Yener?",
    subtitleTr: "İletişim · Amerikan liderlik yazımında netlik ve güven",
    paragraphs: [
      {
        id: "gr-c2-02-p1",
        en: "Inside many large organizations, anxious writers still equate density with authority. Simple verbs vanish behind bloated phrases like leverage cross-functional synergies or circle back on key deliverables, leaving readers to decode what the author actually wants decided.",
        tr: "Birçok büyük kurumda tedirgin yazarlar hâlâ yoğun ve ağır dili otoriteyle eş tutuyor. Yalın fiiller, 'çapraz fonksiyonel sinerjileri kaldıraçlamak' gibi şişkin kalıpların arkasında kayboluyor ve okuru yazarın aslında neye karar verilmesini istediğini çözmekle baş başa bırakıyor.",
        breathGroups: [
          "Inside many large organizations, anxious writers still equate density with authority.",
          "Simple verbs vanish behind bloated phrases like leverage cross-functional synergies",
          "or circle back on key deliverables,",
          "leaving readers to decode what the author actually wants decided.",
        ],
      },
      {
        id: "gr-c2-02-p2",
        en: "Ironically, the most seasoned American executives usually write in the opposite register. When stakes are high, concrete nouns and short active sentences signal confidence because they leave nowhere for weak reasoning to hide.",
        tr: "İronik biçimde, en deneyimli Amerikalı yöneticiler genellikle tam tersi bir tonda yazar. Riskler yüksekken somut isimler ve kısa etken cümleler özgüven sinyali verir; çünkü zayıf bir muhakemenin saklanabileceği hiçbir köşe bırakmazlar.",
        breathGroups: [
          "Ironically, the most seasoned American executives usually write in the opposite register.",
          "When stakes are high, concrete nouns and short active sentences signal confidence",
          "because they leave nowhere for weak reasoning to hide.",
        ],
      },
      {
        id: "gr-c2-02-p3",
        en: "Replacing vague filler with plain English is therefore less a stylistic quirk than an act of respect for your audience's time. If a memo takes half as long to read and prompts an immediate answer, clarity has already done the heavy lifting.",
        tr: "Dolayısıyla muğlak dolgu sözlerini sade İngilizceyle değiştirmek, üslup merakından çok okurunun vaktine duyulan bir saygı göstergesidir. Bir bilgi notu yarı sürede okunup anında yanıt alıyorsa, asıl ağır işi netlik zaten yapmıştır.",
        breathGroups: [
          "Replacing vague filler with plain English is therefore less a stylistic quirk",
          "than an act of respect for your audience's time.",
          "If a memo takes half as long to read and prompts an immediate answer,",
          "clarity has already done the heavy lifting.",
        ],
      },
    ],
    keyExpressions: [
      { en: "equate density with authority", tr: "ağır ve karmaşık dili otoriteyle bir tutmak" },
      { en: "leave nowhere for weak reasoning to hide", tr: "zayıf mantığın saklanacağı yer bırakmamak" },
      { en: "done the heavy lifting", tr: "asıl ağır işi / büyük yükü sırtlamak" },
    ],
    questions: [
      {
        id: "gr-c2-02-q1",
        promptTr: "Yazar sade İngilizce kullanmayı son paragrafta ne olarak tanımlıyor?",
        options: [
          "Okurun vaktine duyulan bir saygı göstergesi.",
          "Sadece kısa e-postalara özgü bir kural.",
          "Akademik dilin yasaklanması.",
        ],
        correctIndex: 0,
        explanationTr: "'an act of respect for your audience's time' cümlesi ana düşünceyi özetliyor.",
      },
      {
        id: "gr-c2-02-q2",
        promptTr: "Metne göre kısa ve etken cümleler neden yüksek özgüven işareti sayılır?",
        options: [
          "Çünkü daha az kelime yazıldığı için vakit kazandırır.",
          "Çünkü yeni mezunlar bu tarzı kullanamaz.",
          "Çünkü zayıf bir gerekçenin saklanabileceği belirsiz alan bırakmaz.",
        ],
        correctIndex: 2,
        explanationTr: "İkinci paragrafta 'because they leave nowhere for weak reasoning to hide' ifadesi bunu açıkça vurguluyor.",
      },
    ],
  },
  {
    id: "gr-c2-03",
    level: "C2",
    format: "essay",
    titleEn: "The Quiet Social Glue of American Small Talk",
    titleTr: "Amerikan Ayaküstü Sohbetinin Sessiz Toplumsal İşlevi",
    subtitleTr: "Dil & Kültür · Asansör ve kasa sohbeti neden yüzeysel değil stratejiktir?",
    paragraphs: [
      {
        id: "gr-c2-03-p1",
        en: "Visitors from more reserved cultures frequently misread American small talk as insincere. When a cashier asks about your weekend or a stranger compliments your sneakers in an elevator, the warmth can feel startlingly sudden if you assume every question demands an intimate confession.",
        tr: "Daha mesafeli kültürlerden gelen ziyaretçiler Amerikan ayaküstü sohbetini sıkça yapmacık olarak yanlış okur. Bir kasiyer hafta sonunu sorduğunda ya da asansörde bir yabancı spor ayakkabılarına iltifat ettiğinde, her sorunun derin bir itiraf istediğini varsayıyorsan bu sıcaklık şaşırtıcı derecede ani gelebilir.",
        breathGroups: [
          "Visitors from more reserved cultures frequently misread American small talk as insincere.",
          "When a cashier asks about your weekend or a stranger compliments your sneakers in an elevator,",
          "the warmth can feel startlingly sudden if you assume every question demands an intimate confession.",
        ],
      },
      {
        id: "gr-c2-03-p2",
        en: "In practice, small talk functions less as an interrogation and more as a low-stakes social signal. A brief remark about the weather or a baseball game quietly communicates goodwill, dissolves awkward silence, and lowers the barrier to asking for help when it actually matters.",
        tr: "Pratikte ayaküstü sohbet bir sorgulamadan çok, risksiz bir toplumsal sinyal görevi görür. Hava durumu ya da bir beyzbol maçı hakkındaki kısa bir yorum sessizce iyi niyet iletir, tuhaf sessizliği eritir ve gerçekten önemli bir anda yardım istemenin önündeki duvarı alçaltır.",
        breathGroups: [
          "In practice, small talk functions less as an interrogation and more as a low-stakes social signal.",
          "A brief remark about the weather or a baseball game quietly communicates goodwill,",
          "dissolves awkward silence, and lowers the barrier to asking for help when it actually matters.",
        ],
      },
      {
        id: "gr-c2-03-p3",
        en: "Once learners stop grading those exchanges for philosophical depth and start hearing them as brief musical chords of courtesy, everyday American life becomes remarkably easier to navigate.",
        tr: "Öğrenenler bu kısa diyalogları felsefi derinlik açısından notlamayı bırakıp onları nezaketin kısa müzikal akorları olarak duymaya başladığında, günlük Amerikan yaşamında yol almak şaşırtıcı derecede kolaylaşır.",
        breathGroups: [
          "Once learners stop grading those exchanges for philosophical depth",
          "and start hearing them as brief musical chords of courtesy,",
          "everyday American life becomes remarkably easier to navigate.",
        ],
      },
    ],
    keyExpressions: [
      { en: "a low-stakes social signal", tr: "riski düşük, rahat bir toplumsal güven sinyali" },
      { en: "dissolves awkward silence", tr: "tuhaf sessizliği yumuşatıp eritmek" },
      { en: "chords of courtesy", tr: "nezaket akorları / uyumlu günlük nezaket kalıpları" },
    ],
    questions: [
      {
        id: "gr-c2-03-q1",
        promptTr: "Yazar, Amerikan ayaküstü sohbetinin (small talk) asıl toplumsal işlevini nasıl özetliyor?",
        options: [
          "İyi niyet sinyali vermek, tuhaf sessizliği gidermek ve iletişim eşiğini düşürmek.",
          "Karşı tarafın özel hayatını ayrıntılı biçimde sorgulamak.",
          "Satış yapmak için zorunlu bir pazarlama tekniği uygulamak.",
        ],
        correctIndex: 0,
        explanationTr: "İkinci paragrafta 'quietly communicates goodwill, dissolves awkward silence, and lowers the barrier' ifadesiyle açıklanıyor.",
      },
      {
        id: "gr-c2-03-q2",
        promptTr: "Son paragrafa göre dil öğrenenler bakış açılarını nasıl değiştirdiğinde günlük iletişim kolaylaşır?",
        options: [
          "Yabancılarla konuşmaktan tamamen kaçındıklarında.",
          "Kısa sohbetlerde felsefi derinlik aramak yerine onları günlük nezaket ritmi olarak gördüklerinde.",
          "Her soruya uzun ve resmi yanıtlar hazırladıklarında.",
        ],
        correctIndex: 1,
        explanationTr: "Son cümlede derinlik ölçmek yerine 'brief musical chords of courtesy' olarak duymak öneriliyor.",
      },
    ],
  },
  {
    id: "gr-c2-04",
    level: "C2",
    format: "essay",
    titleEn: "The Hidden Cost of Always-On Availability",
    titleTr: "Her An Ulaşılabilir Olmanın Görünmez Bedeli",
    subtitleTr: "Deneme · Anlık yanıt hızı ile derin muhakeme arasındaki sessiz takas",
    paragraphs: [
      {
        id: "gr-c2-04-p1",
        en: "Workplace chat tools promised to rescue teams from sluggish email threads, yet they quietly introduced a subtler tax: the green status dot. In many offices, replying within ninety seconds became an unspoken proxy for dedication, even when the reply merely bought time instead of advancing the work.",
        tr: "İş yeri sohbet araçları ekipleri ağır işleyen e-posta zincirlerinden kurtarmayı vadetti, ancak sessizce daha ince bir vergi getirdi: yeşil çevrimiçi noktası. Pek çok ofiste doksan saniye içinde yanıt vermek, verilen yanıt işi ilerletmek yerine yalnızca zaman kazandırsa bile, adanmışlığın yazılı olmayan göstergesine dönüştü.",
        breathGroups: [
          "Workplace chat tools promised to rescue teams from sluggish email threads,",
          "yet they quietly introduced a subtler tax: the green status dot.",
          "In many offices, replying within ninety seconds became an unspoken proxy for dedication,",
          "even when the reply merely bought time instead of advancing the work.",
        ],
      },
      {
        id: "gr-c2-04-p2",
        en: "Constant partial attention is uniquely corrosive to complex judgment. Whenever an engineer, writer, or strategist fractures an afternoon into twelve-minute slivers to clear pings, the surface looks briskly productive while the deeper architecture quietly erodes.",
        tr: "Sürekli bölünmüş dikkat, karmaşık muhakemeyi benzersiz biçimde aşındırır. Bir mühendis, yazar veya stratejist bildirimleri temizlemek için bir öğleden sonrayı on iki dakikalık dilimlere parçaladığında, yüzey son derece üretken görünürken alttaki derin mimari sessizce çözülür.",
        breathGroups: [
          "Constant partial attention is uniquely corrosive to complex judgment.",
          "Whenever an engineer, writer, or strategist fractures an afternoon into twelve-minute slivers to clear pings,",
          "the surface looks briskly productive while the deeper architecture quietly erodes.",
        ],
      },
      {
        id: "gr-c2-04-p3",
        en: "High-trust teams break that cycle by separating true emergencies from routine coordination. Protecting two uninterrupted morning blocks does not make colleagues less responsive; it ensures that when they do answer, they bring considered judgment rather than reflexive noise.",
        tr: "Yüksek güvene dayalı ekipler, gerçek acil durumları rutin koordinasyondan ayırarak bu döngüyü kırar. Sabahları kesintisiz iki çalışma bloğunu korumak çalışma arkadaşlarını daha ilgisiz kılmaz; yanıt verdiklerinde refleksif gürültü yerine üzerinde düşünülmüş muhakeme getirmelerini sağlar.",
        breathGroups: [
          "High-trust teams break that cycle by separating true emergencies from routine coordination.",
          "Protecting two uninterrupted morning blocks does not make colleagues less responsive;",
          "it ensures that when they do answer, they bring considered judgment rather than reflexive noise.",
        ],
      },
    ],
    keyExpressions: [
      { en: "an unspoken proxy for dedication", tr: "adanmışlığın yazılı olmayan göstergesi" },
      { en: "fractures an afternoon into slivers", tr: "bir öğleden sonrayı küçük kırıntılara bölmek" },
      { en: "considered judgment rather than reflexive noise", tr: "refleksif gürültü yerine tartılmış muhakeme" },
    ],
    questions: [
      {
        id: "gr-c2-04-q1",
        promptTr: "Yazar ilk paragrafta doksan saniye içinde yanıt verme kültürünü neden eleştiriyor?",
        options: [
          "Çünkü mesajlaşma uygulamaları e-postalardan daha yavaş çalışıyor.",
          "Çünkü ekipler arasındaki acil durum iletişimini tamamen engelliyor.",
          "Çünkü işi gerçekten ilerletmese bile sırf hızı adanmışlık göstergesine dönüştürüyor.",
        ],
        correctIndex: 2,
        explanationTr: "'became an unspoken proxy for dedication, even when the reply merely bought time' cümlesi temel eleştiriyi ortaya koyuyor.",
      },
      {
        id: "gr-c2-04-q2",
        promptTr: "Son paragrafa göre sabahları kesintisiz çalışma bloklarını korumanın gerçek faydası nedir?",
        options: [
          "Çalışanların mesai saatlerini yarıya indirmesi.",
          "Yanıt verildiğinde refleksif gürültü yerine olgunlaşmış ve derinlikli bir değerlendirme sunulması.",
          "Tüm ekip toplantılarının kalıcı olarak iptal edilmesi.",
        ],
        correctIndex: 1,
        explanationTr: "Son cümlede 'they bring considered judgment rather than reflexive noise' vurgusu yapılıyor.",
      },
    ],
  },
] as const;

export type GradedReadingFilter = "ALL" | GradedReadingLevel;

export function filterGradedReadings(
  filter: GradedReadingFilter
): GradedReadingItem[] {
  if (filter === "ALL") return [...GRADED_READINGS];
  return GRADED_READINGS.filter((r) => r.level === filter);
}

export function computeReadingWordCount(item: GradedReadingItem): number {
  let count = 0;
  for (const p of item.paragraphs) {
    count += p.en
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
  }
  return count;
}

export function estimateReadingMinutes(item: GradedReadingItem): number {
  const words = computeReadingWordCount(item);
  return Math.max(1, Math.round(words / 110));
}

// ---------------------------------------------------------------------------
// Kalıcı İlerleme Depolaması (localStorage)
// ---------------------------------------------------------------------------

export const GRADED_READINGS_STORAGE_KEY = "ingilizce:graded-readings:v1";

export interface GradedReadingRecord {
  completed: boolean;
  bestQuizScore: number | null; // 0..100
  readCount: number;
  updatedAt: number;
}

export interface GradedReadingsProgressSnapshot {
  version: 1;
  records: Record<string, GradedReadingRecord>;
}

export interface GradedReadingsLevelSummary {
  level: GradedReadingLevel;
  total: number;
  completed: number;
}

export interface GradedReadingsStats {
  total: number;
  completedCount: number;
  avgQuizScore: number | null;
}

const listeners = new Set<() => void>();

function notifyGradedReadings(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Sessiz geç.
    }
  }
}

export function subscribeGradedReadingsProgress(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function createEmptyGradedReadingsProgress(): GradedReadingsProgressSnapshot {
  return { version: 1, records: {} };
}

export function sanitizeGradedReadingsProgress(
  raw: unknown
): GradedReadingsProgressSnapshot {
  if (!raw || typeof raw !== "object") return createEmptyGradedReadingsProgress();
  const obj = raw as Record<string, unknown>;
  const rawRecords =
    obj.records && typeof obj.records === "object"
      ? (obj.records as Record<string, unknown>)
      : {};
  const records: Record<string, GradedReadingRecord> = {};
  for (const [id, val] of Object.entries(rawRecords)) {
    if (!id || !val || typeof val !== "object") continue;
    const r = val as Record<string, unknown>;
    records[id] = {
      completed: Boolean(r.completed),
      bestQuizScore:
        typeof r.bestQuizScore === "number" && Number.isFinite(r.bestQuizScore)
          ? Math.max(0, Math.min(100, Math.round(r.bestQuizScore)))
          : null,
      readCount:
        typeof r.readCount === "number" && r.readCount > 0
          ? Math.floor(r.readCount)
          : 0,
      updatedAt:
        typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
          ? r.updatedAt
          : 0,
    };
  }
  return { version: 1, records };
}

export function loadGradedReadingsProgress(): GradedReadingsProgressSnapshot {
  if (typeof window === "undefined") return createEmptyGradedReadingsProgress();
  try {
    const raw = window.localStorage.getItem(GRADED_READINGS_STORAGE_KEY);
    if (!raw) return createEmptyGradedReadingsProgress();
    return sanitizeGradedReadingsProgress(JSON.parse(raw));
  } catch {
    return createEmptyGradedReadingsProgress();
  }
}

export function saveGradedReadingsProgress(
  snapshot: GradedReadingsProgressSnapshot
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      GRADED_READINGS_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Sessiz geç.
  }
  notifyGradedReadings();
}

export function recordGradedReadingCompletion(
  readingId: string,
  quizScorePercent: number | null = null,
  now = Date.now()
): GradedReadingsProgressSnapshot {
  const prev = loadGradedReadingsProgress();
  const existing = prev.records[readingId] ?? {
    completed: false,
    bestQuizScore: null,
    readCount: 0,
    updatedAt: 0,
  };
  const cleanScore =
    typeof quizScorePercent === "number" && Number.isFinite(quizScorePercent)
      ? Math.max(0, Math.min(100, Math.round(quizScorePercent)))
      : null;
  const bestQuizScore =
    cleanScore !== null
      ? existing.bestQuizScore !== null
        ? Math.max(existing.bestQuizScore, cleanScore)
        : cleanScore
      : existing.bestQuizScore;

  const next: GradedReadingsProgressSnapshot = {
    version: 1,
    records: {
      ...prev.records,
      [readingId]: {
        completed: true,
        bestQuizScore,
        readCount: existing.readCount + 1,
        updatedAt: now,
      },
    },
  };
  saveGradedReadingsProgress(next);
  return next;
}

export function resetGradedReadingsProgress(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(GRADED_READINGS_STORAGE_KEY);
    } catch {
      // Sessiz geç.
    }
  }
  notifyGradedReadings();
}

export function computeGradedReadingsStats(
  snapshot: GradedReadingsProgressSnapshot,
  items: readonly GradedReadingItem[] = GRADED_READINGS
): GradedReadingsStats {
  let completedCount = 0;
  let scoreSum = 0;
  let scoreCount = 0;
  for (const item of items) {
    const rec = snapshot.records[item.id];
    if (!rec) continue;
    if (rec.completed) completedCount += 1;
    if (rec.bestQuizScore !== null) {
      scoreSum += rec.bestQuizScore;
      scoreCount += 1;
    }
  }
  return {
    total: items.length,
    completedCount,
    avgQuizScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : null,
  };
}

export function computeGradedReadingsLevelSummaries(
  snapshot: GradedReadingsProgressSnapshot,
  items: readonly GradedReadingItem[] = GRADED_READINGS
): GradedReadingsLevelSummary[] {
  return GRADED_READING_LEVEL_ORDER.map((level) => {
    const list = items.filter((r) => r.level === level);
    let completed = 0;
    for (const r of list) {
      if (snapshot.records[r.id]?.completed) completed += 1;
    }
    return { level, total: list.length, completed };
  });
}
