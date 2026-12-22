import type { ListeningPassage } from "./listening-comprehension-types";

/**
 * A1 (20 yeni parça: lc-21 – lc-40) ve A2 ek parçaları (16 yeni parça: lc-41 – lc-56).
 * Tümü günlük Amerikan İngilizcesi ve elle tasarlanmış doğal Thought Groups ile hazırlanmıştır.
 */
export const LISTENING_PASSAGES_A1_A2: readonly ListeningPassage[] = [
  // ─────────────────────────── A1 (20 Parça) ───────────────────────────
  {
    id: "lc-21",
    level: "A1",
    topicTr: "Sabah Kahvesi Siparişi",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının başta istediği içeceği kasada neyle değiştirdiğine dikkat et.",
    sentences: [
      {
        en: "I usually order a large iced coffee before work.",
        breathGroups: ["I usually order", "a large iced coffee", "before work."],
        tr: "İşten önce genellikle büyük boy buzlu kahve sipariş ederim.",
      },
      {
        en: "Today it is cold and windy outside, so I changed my mind.",
        breathGroups: [
          "Today it is cold and windy outside,",
          "so I changed my mind.",
        ],
        tr: "Bugün dışarısı soğuk ve rüzgârlı, bu yüzden fikrimi değiştirdim.",
      },
      {
        en: "I asked the barista for a small hot green tea instead.",
        breathGroups: [
          "I asked the barista",
          "for a small hot green tea",
          "instead.",
        ],
        tr: "Bunun yerine baristadan küçük boy sıcak yeşil çay istedim.",
      },
    ],
    questionTr: "Konuşmacı bugün kafe kasasında ne sipariş etti?",
    options: [
      {
        textTr: "Küçük boy sıcak bir yeşil çay sipariş etti.",
        whyTr:
          "Doğru: “asked the barista for a small hot green tea instead” bugünkü kesin siparişi verir.",
      },
      {
        textTr: "Her zamanki gibi büyük boy buzlu kahve aldı.",
        whyTr:
          "Büyük boy buzlu kahve alışkanlığıydı (“usually”); bugün soğuk olduğu için fikrini değiştirdi.",
      },
      {
        textTr: "Büyük boy sıcak kahve ile bir kurabiye istedi.",
        whyTr:
          "Sıcak kahve ya da kurabiyeden bahsedilmedi; küçük boy sıcak yeşil çay seçti.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "asked the barista for a small hot green tea instead",
    teacherNoteTr:
      "“Usually” günlük alışkanlığı anlatır; “changed my mind” ve “instead” ise bugünkü gerçek seçimi gösterir.",
  },
  {
    id: "lc-22",
    level: "A1",
    topicTr: "Market Alışverişi",
    skill: "negation-scope",
    listeningLensTr:
      "Alışveriş listesinde neyin kalmadığına ve sepete neyin girdiğine kulak ver.",
    sentences: [
      {
        en: "I went to the grocery store to buy milk, eggs, and apples.",
        breathGroups: [
          "I went to the grocery store",
          "to buy milk, eggs, and apples.",
        ],
        tr: "Süt, yumurta ve elma almak için markete gittim.",
      },
      {
        en: "The store had plenty of fresh milk and brown eggs.",
        breathGroups: [
          "The store had plenty",
          "of fresh milk",
          "and brown eggs.",
        ],
        tr: "Markette bolca taze süt ve kahverengi yumurta vardı.",
      },
      {
        en: "They were out of apples, so I picked up a bag of oranges.",
        breathGroups: [
          "They were out of apples,",
          "so I picked up",
          "a bag of oranges.",
        ],
        tr: "Elma kalmamıştı, bu yüzden bir poşet portakal aldım.",
      },
    ],
    questionTr: "Konuşmacı marketten hangi ürünleri aldı?",
    options: [
      {
        textTr: "Sadece bir poşet portakal ve elma aldı.",
        whyTr:
          "Markette elma kalmamıştı (“out of apples”); ayrıca süt ve yumurta da vardı.",
      },
      {
        textTr: "Süt, yumurta ve elma yerine bir poşet portakal aldı.",
        whyTr:
          "Doğru: Süt ve yumurta boldu; elma bitince yerine portakal (“a bag of oranges”) aldı.",
      },
      {
        textTr: "Süt bulamadığı için yalnızca yumurta ve elma aldı.",
        whyTr:
          "Tam tersi: taze süt bolca vardı, eksik olan ürün elmaydı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "out of apples, so I picked up a bag of oranges",
    teacherNoteTr:
      "“Be out of something” bir ürünün tükendiğini anlatır; hemen ardından gelen “so” neyle telafi edildiğini söyler.",
  },
  {
    id: "lc-23",
    level: "A1",
    topicTr: "Otobüs Saati",
    skill: "precision-detail",
    listeningLensTr:
      "Konuşmacının durağa kaçta geldiğini ve otobüsün aslında kaçta kalkacağını ayırt et.",
    sentences: [
      {
        en: "I arrived at the bus stop at seven forty in the morning.",
        breathGroups: [
          "I arrived at the bus stop",
          "at seven forty",
          "in the morning.",
        ],
        tr: "Sabah yedi kırkta otobüs durağına vardım.",
      },
      {
        en: "My regular bus usually comes at seven forty-five.",
        breathGroups: [
          "My regular bus",
          "usually comes",
          "at seven forty-five.",
        ],
        tr: "Her zamanki otobüsüm genellikle yedi kırk beşte gelir.",
      },
      {
        en: "The sign says today's bus is ten minutes late, so it will arrive at seven fifty-five.",
        breathGroups: [
          "The sign says",
          "today's bus is ten minutes late,",
          "so it will arrive",
          "at seven fifty-five.",
        ],
        tr: "Tabela bugünkü otobüsün on dakika geciktiğini söylüyor, yani yedi elli beşte gelecek.",
      },
    ],
    questionTr: "Bugünkü otobüs durağa saat kaçta gelecek?",
    options: [
      {
        textTr: "Sabah tam yedi kırkta gelecek.",
        whyTr:
          "Yedi kırk, otobüsün geliş saati değil konuşmacının durağa vardığı saattir.",
      },
      {
        textTr: "Her zamanki gibi yedi kırk beşte gelecek.",
        whyTr:
          "Yedi kırk beş normal tarife saatidir; bugün on dakikalık gecikme vardır.",
      },
      {
        textTr: "On dakika gecikmeyle yedi elli beşte gelecek.",
        whyTr:
          "Doğru: “ten minutes late, so it will arrive at seven fifty-five” bugünkü kesin saati verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "ten minutes late, so it will arrive at seven fifty-five",
    teacherNoteTr:
      "Saat sorularında üç farklı sayı geçebilir: varış saati, normal tarife ve bugünkü güncel saat. Her sayıyı olayıyla eşleştir.",
  },
  {
    id: "lc-24",
    level: "A1",
    topicTr: "Daire Anahtarı",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının kapı önünde beklemesinin sebebini ve içeri nasıl girdiğini dinle.",
    sentences: [
      {
        en: "When I got home from work, my apartment key was not in my pocket.",
        breathGroups: [
          "When I got home from work,",
          "my apartment key",
          "was not in my pocket.",
        ],
        tr: "İşten eve döndüğümde daire anahtarım cebimde değildi.",
      },
      {
        en: "I checked my backpack twice, and then I remembered I left it on my office desk.",
        breathGroups: [
          "I checked my backpack twice,",
          "and then I remembered",
          "I left it on my office desk.",
        ],
        tr: "Sırt çantamı iki kez kontrol ettim, sonra onu ofisteki masamda bıraktığımı hatırladım.",
      },
      {
        en: "Luckily, my roommate was already home and opened the door for me.",
        breathGroups: [
          "Luckily,",
          "my roommate was already home",
          "and opened the door for me.",
        ],
        tr: "Neyse ki ev arkadaşım çoktan evdeydi ve kapıyı bana açtı.",
      },
    ],
    questionTr: "Konuşmacı evine nasıl girebildi?",
    options: [
      {
        textTr: "Evde bulunan ev arkadaşı kapıyı açtığı için içeri girdi.",
        whyTr:
          "Doğru: “my roommate was already home and opened the door for me” çözüm yolunu netçe söyler.",
      },
      {
        textTr: "Sırt çantasını kontrol edince anahtarı en dipte buldu.",
        whyTr:
          "Çantasını iki kez aradı ama anahtar orada değildi; ofis masasında kalmıştı.",
      },
      {
        textTr: "Ofise geri dönüp masada unuttuğu anahtarını aldı.",
        whyTr:
          "Anahtarı ofiste bıraktığını hatırladı ama geri dönmedi; ev arkadaşı kapıyı açtı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "my roommate was already home and opened the door for me",
    teacherNoteTr:
      "“Luckily” (neyse ki) genellikle günlük bir sorunun kolay çözümünü haber verir.",
  },
  {
    id: "lc-25",
    level: "A1",
    topicTr: "Akşam Yemeği Hazırlığı",
    skill: "contrast",
    listeningLensTr:
      "İki kişinin akşam yemeği tercihleri arasındaki farka ve sonunda ne pişirildiğine bak.",
    sentences: [
      {
        en: "My sister wanted to order pizza for dinner tonight.",
        breathGroups: [
          "My sister wanted",
          "to order pizza",
          "for dinner tonight.",
        ],
        tr: "Kız kardeşim bu akşam yemeği için pizza sipariş etmek istedi.",
      },
      {
        en: "I felt tired, but we already had fresh pasta and tomatoes in the kitchen.",
        breathGroups: [
          "I felt tired,",
          "but we already had",
          "fresh pasta and tomatoes",
          "in the kitchen.",
        ],
        tr: "Yorgun hissediyordum ama mutfakta zaten taze makarna ve domates vardı.",
      },
      {
        en: "We cooked dinner together in twenty minutes and saved some money.",
        breathGroups: [
          "We cooked dinner together",
          "in twenty minutes",
          "and saved some money.",
        ],
        tr: "Yirmi dakikada birlikte yemek pişirdik ve biraz para tasarruf ettik.",
      },
    ],
    questionTr: "İki kardeş bu akşam yemeğinde ne yaptı?",
    options: [
      {
        textTr: "Çok yorgun oldukları için dışarıdan pizza söylediler.",
        whyTr:
          "Pizza sadece kız kardeşin ilk isteğiydi; sonunda evde yemek yaptılar.",
      },
      {
        textTr: "Mutfaktaki malzemelerle birlikte makarna pişirdiler.",
        whyTr:
          "Doğru: Taze makarna ve domates vardı, yirmi dakikada birlikte yemek pişirdiler.",
      },
      {
        textTr: "Yakındaki bir restoranda hızlıca yemek yediler.",
        whyTr:
          "Restorana gitmekten bahsedilmedi; evde pişirip tasarruf ettiler.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "cooked dinner together in twenty minutes and saved some money",
    teacherNoteTr:
      "“Wanted to...” sadece başlangıçtaki isteği gösterir; gerçekte ne olduğunu son cümledeki geçmiş zaman fiilleri belirler.",
  },
  {
    id: "lc-26",
    level: "A1",
    topicTr: "Kütüphane Kartı",
    skill: "condition-time",
    listeningLensTr:
      "Ücretsiz kart çıkarmak için hangi belgenin istendiğini dinle.",
    sentences: [
      {
        en: "The neighborhood library lets you borrow books and audiobooks for free.",
        breathGroups: [
          "The neighborhood library",
          "lets you borrow",
          "books and audiobooks",
          "for free.",
        ],
        tr: "Mahalle kütüphanesi ücretsiz olarak kitap ve sesli kitap ödünç almanıza izin verir.",
      },
      {
        en: "To get a card, you just need to show a photo ID and a bill with your local address.",
        breathGroups: [
          "To get a card,",
          "you just need to show",
          "a photo ID",
          "and a bill with your local address.",
        ],
        tr: "Kart çıkarmak için yalnızca fotoğraflı kimlik ve yerel adresinizi gösteren bir fatura göstermeniz yeterli.",
      },
      {
        en: "You can keep each book for three weeks before returning it.",
        breathGroups: [
          "You can keep each book",
          "for three weeks",
          "before returning it.",
        ],
        tr: "Her kitabı geri vermeden önce üç hafta elinizde tutabilirsiniz.",
      },
    ],
    questionTr: "Kütüphane kartı çıkarmak için ne gerekiyor?",
    options: [
      {
        textTr: "Yıllık küçük bir üyelik ücreti ve iki adet kitap getirmek.",
        whyTr:
          "Kütüphane tamamen ücretsizdir (“for free”); ücret veya kitap getirmek gerekmiyor.",
      },
      {
        textTr: "Üç hafta önceden çevrimiçi form doldurup randevu almak.",
        whyTr:
          "Üç hafta kart bekleme süresi değil, ödünç alınan kitapları tutma süresidir.",
      },
      {
        textTr: "Fotoğraflı kimlik ve yerel adresi gösteren bir fatura sunmak.",
        whyTr:
          "Doğru: “show a photo ID and a bill with your local address” şartı tam olarak belirtildi.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "show a photo ID and a bill with your local address",
    teacherNoteTr:
      "“To get ..., you just need to ...” kalıbı gereken şartları doğrudan sıralar.",
  },
  {
    id: "lc-27",
    level: "A1",
    topicTr: "Hafta Sonu Park Yürüyüşü",
    skill: "precision-detail",
    listeningLensTr:
      "Konuşmacının parka kiminle ve günün hangi saatinde gittiğine dikkat et.",
    sentences: [
      {
        en: "Every Sunday morning, I walk my dog in Maple Park.",
        breathGroups: [
          "Every Sunday morning,",
          "I walk my dog",
          "in Maple Park.",
        ],
        tr: "Her pazar sabahı köpeğimi Maple Park'ta gezdiririm.",
      },
      {
        en: "We go early at eight o'clock because the paths are quiet and cool.",
        breathGroups: [
          "We go early",
          "at eight o'clock",
          "because the paths",
          "are quiet and cool.",
        ],
        tr: "Saat sekizde erkenden gideriz çünkü yürüyüş yolları sakin ve serin olur.",
      },
      {
        en: "After our walk, I stop by the bakery across the street for warm bread.",
        breathGroups: [
          "After our walk,",
          "I stop by the bakery",
          "across the street",
          "for warm bread.",
        ],
        tr: "Yürüyüşümüzden sonra sıcak ekmek almak için caddenin karşısındaki fırına uğrarım.",
      },
    ],
    questionTr: "Konuşmacı pazar sabahları saat sekizde neden parka gidiyor?",
    options: [
      {
        textTr: "Yolların o saatte sakin ve serin olması yüzünden.",
        whyTr:
          "Doğru: “because the paths are quiet and cool” erken gitmenin doğrudan nedenini verir.",
      },
      {
        textTr: "Fırının yalnızca saat sekize kadar açık kalması yüzünden.",
        whyTr:
          "Fırına yürüyüşten sonra uğruyor; kapanış saati sekiz diye bir bilgi geçmedi.",
      },
      {
        textTr: "Parktaki köpek eğitim dersinin sekizde başlaması yüzünden.",
        whyTr:
          "Köpek eğitim dersinden hiç bahsedilmedi; sadece yürüyüş yapıyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "because the paths are quiet and cool",
    teacherNoteTr:
      "“Because” bağlacı temel seviyede neden-sonuç sorularının en doğrudan anahtarıdır.",
  },
  {
    id: "lc-28",
    level: "A1",
    topicTr: "Telefon Şarjı",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının telefonu neden kapandığını ve mesajı ne zaman gördüğünü takip et.",
    sentences: [
      {
        en: "Sorry I missed your text message this afternoon.",
        breathGroups: ["Sorry", "I missed your text message", "this afternoon."],
        tr: "Bu öğleden sonra mesajını kaçırdığım için üzgünüm.",
      },
      {
        en: "My cell phone battery died on the train, and I forgot my charger at home.",
        breathGroups: [
          "My cell phone battery died",
          "on the train,",
          "and I forgot my charger at home.",
        ],
        tr: "Cep telefonumun şarjı trende bitti ve şarj aletimi evde unuttum.",
      },
      {
        en: "I just plugged it in five minutes ago and saw your note right away.",
        breathGroups: [
          "I just plugged it in",
          "five minutes ago",
          "and saw your note right away.",
        ],
        tr: "Onu henüz beş dakika önce şarja taktım ve notunu hemen gördüm.",
      },
    ],
    questionTr: "Konuşmacı öğleden sonraki mesaja neden hemen cevap veremedi?",
    options: [
      {
        textTr: "Telefonunu evde unuttuğu için dışarıda mesajları göremedi.",
        whyTr:
          "Evde unuttuğu şey telefonu değil, şarj aletiydi (“forgot my charger at home”).",
      },
      {
        textTr: "Trende telefonunun şarjı bitti ve yanında şarj aleti yoktu.",
        whyTr:
          "Doğru: “battery died on the train” ve “forgot my charger at home” asıl nedeni verir.",
      },
      {
        textTr: "Trende internet çekmediği için mesaj beş dakika geç ulaştı.",
        whyTr:
          "İnternet sorunundan bahsedilmedi; beş dakika önce telefonu şarja takınca mesajı gördü.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "battery died on the train, and I forgot my charger at home",
    teacherNoteTr:
      "A1 dinlemede “forgot my phone” ile “forgot my charger” gibi tek kelimelik farklara dikkat etmek gerekir.",
  },
  {
    id: "lc-29",
    level: "A1",
    topicTr: "Spor Salonu Saatleri",
    skill: "condition-time",
    listeningLensTr:
      "Hafta içi ve hafta sonu kapanış saatleri arasındaki farkı yakala.",
    sentences: [
      {
        en: "Our local gym opens at six every morning from Monday to Friday.",
        breathGroups: [
          "Our local gym opens",
          "at six every morning",
          "from Monday to Friday.",
        ],
        tr: "Semtimizdeki spor salonu pazartesiden cumaya her sabah altıda açılır.",
      },
      {
        en: "On weekdays, it stays open late until ten at night.",
        breathGroups: [
          "On weekdays,",
          "it stays open late",
          "until ten at night.",
        ],
        tr: "Hafta içi geceleri ona kadar açık kalır.",
      },
      {
        en: "On Saturday and Sunday, however, it closes much earlier at six in the evening.",
        breathGroups: [
          "On Saturday and Sunday, however,",
          "it closes much earlier",
          "at six in the evening.",
        ],
        tr: "Cumartesi ve pazar günleri ise çok daha erken, akşam altıda kapanır.",
      },
    ],
    questionTr: "Spor salonu pazar akşamı saat kaçta kapanıyor?",
    options: [
      {
        textTr: "Akşam saat onda kapanıyor.",
        whyTr:
          "Saat on hafta içi (“On weekdays”) kapanış saatidir, pazar günü değil.",
      },
      {
        textTr: "Pazar günleri tamamen kapalı oluyor.",
        whyTr:
          "Kapalı olduğu söylenmedi; yalnızca daha erken kapandığı belirtildi.",
      },
      {
        textTr: "Akşam saat altıda kapanıyor.",
        whyTr:
          "Doğru: “On Saturday and Sunday ... it closes much earlier at six in the evening” net cevabı verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "On Saturday and Sunday, however, it closes much earlier at six in the evening",
    teacherNoteTr:
      "“On weekdays” (hafta içi) ile “On Saturday and Sunday” (hafta sonu) ayrımı çalışma saatleri sorularında çok sık kullanılır.",
  },
  {
    id: "lc-30",
    level: "A1",
    topicTr: "Eczaneden İlaç Alma",
    skill: "precision-detail",
    listeningLensTr:
      "İlacın şimdi mi yoksa biraz sonra mı hazır olacağını dinle.",
    sentences: [
      {
        en: "I stopped by the pharmacy to pick up my allergy medicine.",
        breathGroups: [
          "I stopped by the pharmacy",
          "to pick up",
          "my allergy medicine.",
        ],
        tr: "Alerji ilacımı almak için eczaneye uğradım.",
      },
      {
        en: "The pharmacist said my prescription will be ready in fifteen minutes.",
        breathGroups: [
          "The pharmacist said",
          "my prescription will be ready",
          "in fifteen minutes.",
        ],
        tr: "Eczacı reçetemin on beş dakika içinde hazır olacağını söyledi.",
      },
      {
        en: "While I wait, I am going to grab a bottle of water at the corner store.",
        breathGroups: [
          "While I wait,",
          "I am going to grab",
          "a bottle of water",
          "at the corner store.",
        ],
        tr: "Beklerken köşedeki dükkândan bir şişe su alacağım.",
      },
    ],
    questionTr: "Konuşmacı ilacını beklerken ne yapacak?",
    options: [
      {
        textTr: "Köşedeki dükkâna gidip bir şişe su alacak.",
        whyTr:
          "Doğru: “While I wait, I am going to grab a bottle of water at the corner store” birebir bunu anlatır.",
      },
      {
        textTr: "İlaç yarına kaldığı için eve geri dönecek.",
        whyTr:
          "İlaç yarına kalmadı; on beş dakika içinde (“in fifteen minutes”) hazır olacak.",
      },
      {
        textTr: "Eczanede oturup yeni bir reçete yazdıracak.",
        whyTr:
          "Yeni reçete yazdırmaktan bahsedilmedi; hazır reçetesini bekliyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "While I wait, I am going to grab a bottle of water at the corner store",
    teacherNoteTr:
      "“While I wait” (beklerken) iki olayın aynı zaman diliminde gerçekleştiğini gösterir.",
  },
  {
    id: "lc-31",
    level: "A1",
    topicTr: "Doğum Günü Hediyesi",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının ilk düşündüğü hediyeyi neden almadığına bak.",
    sentences: [
      {
        en: "Next Tuesday is my dad's birthday, so I went shopping at the mall.",
        breathGroups: [
          "Next Tuesday is my dad's birthday,",
          "so I went shopping",
          "at the mall.",
        ],
        tr: "Önümüzdeki salı babamın doğum günü, bu yüzden alışveriş merkezine gittim.",
      },
      {
        en: "At first I wanted to buy him a blue shirt, but he already has many shirts.",
        breathGroups: [
          "At first I wanted",
          "to buy him a blue shirt,",
          "but he already has many shirts.",
        ],
        tr: "Başta ona mavi bir gömlek almak istedim ama zaten çok gömleği var.",
      },
      {
        en: "Instead, I bought a warm leather wallet in his favorite brown color.",
        breathGroups: [
          "Instead,",
          "I bought a warm leather wallet",
          "in his favorite brown color.",
        ],
        tr: "Bunun yerine en sevdiği kahverengi tonda şık bir deri cüzdan aldım.",
      },
    ],
    questionTr: "Konuşmacı babası için ne hediye aldı?",
    options: [
      {
        textTr: "En sevdiği renkte mavi bir gömlek aldı.",
        whyTr:
          "Mavi gömlek ilk fikirdi (“At first”); babasının çok gömleği olduğu için vazgeçti.",
      },
      {
        textTr: "Kahverengi bir deri cüzdan aldı.",
        whyTr:
          "Doğru: “Instead, I bought a warm leather wallet in his favorite brown color” kesin seçimi verir.",
      },
      {
        textTr: "Karar veremediği için salı günü tekrar gidecek.",
        whyTr:
          "Hediyeyi çoktan satın aldı (“I bought”); tekrar gitmekten söz edilmedi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "bought a warm leather wallet in his favorite brown color",
    teacherNoteTr:
      "“At first ... but ... Instead ...” üçlüsü konuşmacının fikrini nasıl değiştirdiğini adım adım gösterir.",
  },
  {
    id: "lc-32",
    level: "A1",
    topicTr: "Restoran Masası",
    skill: "contrast",
    listeningLensTr:
      "Veranda ve iç mekân arasındaki seçimin hangi sebeple yapıldığını yakala.",
    sentences: [
      {
        en: "We asked the host for a table for four at the Mexican restaurant.",
        breathGroups: [
          "We asked the host",
          "for a table for four",
          "at the Mexican restaurant.",
        ],
        tr: "Meksika restoranında görevliden dört kişilik bir masa istedik.",
      },
      {
        en: "A table outside on the patio was open right away, while indoor tables had a thirty-minute wait.",
        breathGroups: [
          "A table outside on the patio",
          "was open right away,",
          "while indoor tables",
          "had a thirty-minute wait.",
        ],
        tr: "Dışarıda verandadaki bir masa hemen boştu, içerideki masalar içinse otuz dakika bekleme vardı.",
      },
      {
        en: "The evening air felt pleasant, so we gladly sat outside.",
        breathGroups: [
          "The evening air felt pleasant,",
          "so we gladly sat outside.",
        ],
        tr: "Akşam havası güzeldi, bu yüzden memnuniyetle dışarı oturduk.",
      },
    ],
    questionTr: "Grup restoranda nereye oturdu?",
    options: [
      {
        textTr: "İçerideki masalar boşalana kadar otuz dakika beklediler.",
        whyTr:
          "Otuz dakika beklemediler; dışarıdaki masa hemen müsait olduğu için orayı seçtiler.",
      },
      {
        textTr: "Hava serin olduğu için başka bir restorana geçtiler.",
        whyTr:
          "Hava tam tersine güzeldi (“felt pleasant”) ve aynı restoranda kaldılar.",
      },
      {
        textTr: "Beklemeden hemen dışarıdaki veranda masasına oturdular.",
        whyTr:
          "Doğru: “open right away” ve “gladly sat outside” hemen dışarı oturduklarını gösterir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "The evening air felt pleasant, so we gladly sat outside",
    teacherNoteTr:
      "“Right away” (hemen) ve “gladly” (memnuniyetle) konuşmacının kararından memnun olduğunu gösterir.",
  },
  {
    id: "lc-33",
    level: "A1",
    topicTr: "Çamaşır Odası",
    skill: "negation-scope",
    listeningLensTr:
      "Bozuk olan makine ile çalışan makineleri birbirinden ayır.",
    sentences: [
      {
        en: "There are four washing machines in the basement of our apartment building.",
        breathGroups: [
          "There are four washing machines",
          "in the basement",
          "of our apartment building.",
        ],
        tr: "Apartmanımızın bodrum katında dört çamaşır makinesi var.",
      },
      {
        en: "The first machine has an out-of-order note on the front door.",
        breathGroups: [
          "The first machine",
          "has an out-of-order note",
          "on the front door.",
        ],
        tr: "Birinci makinenin ön kapağında arızalı notu var.",
      },
      {
        en: "The other three machines work fine and take either quarters or a laundry card.",
        breathGroups: [
          "The other three machines work fine",
          "and take either quarters",
          "or a laundry card.",
        ],
        tr: "Diğer üç makine sorunsuz çalışıyor ve ya bozuk para ya da çamaşır kartı kabul ediyor.",
      },
    ],
    questionTr: "Apartmandaki çamaşır makineleri hakkında hangisi doğrudur?",
    options: [
      {
        textTr: "Bir makine arızalı; diğer üçü çalışıyor ve bozuk para ya da kartla kullanılıyor.",
        whyTr:
          "Doğru: Birinci makine arızalı (“out-of-order”), diğer üçü sağlam ve iki ödeme yolu da geçerli.",
      },
      {
        textTr: "Bodrumdaki dört makinenin tamamı arızalı olduğu için kullanılamıyor.",
        whyTr:
          "Yalnızca birinci makine arızalı; “The other three machines work fine” bunu açıkça düzeltir.",
      },
      {
        textTr: "Çalışan makineler yalnızca apartman çamaşır kartıyla ödeme kabul ediyor.",
        whyTr:
          "“either quarters or a laundry card” hem 25 sentlik bozuk paranın hem de kartın geçtiğini söyler.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "The other three machines work fine and take either quarters or a laundry card",
    teacherNoteTr:
      "Amerikan İngilizcesinde “out of order” arızalı/çalışmıyor, “quarter” ise 25 sentlik madeni para demektir.",
  },
  {
    id: "lc-34",
    level: "A1",
    topicTr: "Hava Durumu ve Şemsiye",
    skill: "condition-time",
    listeningLensTr:
      "Yağmurun sabah mı yoksa akşamüstü mü başlayacağını yakala.",
    sentences: [
      {
        en: "The sky looks bright and sunny right now at nine in the morning.",
        breathGroups: [
          "The sky looks bright and sunny",
          "right now",
          "at nine in the morning.",
        ],
        tr: "Şu an sabah saat dokuzda gökyüzü parlak ve güneşli görünüyor.",
      },
      {
        en: "Still, the weather app shows rain clouds coming in around four o'clock.",
        breathGroups: [
          "Still,",
          "the weather app shows",
          "rain clouds coming in",
          "around four o'clock.",
        ],
        tr: "Yine de hava durumu uygulaması saat dört civarında yağmur bulutlarının geleceğini gösteriyor.",
      },
      {
        en: "Take a small umbrella in your bag so you stay dry on your walk home.",
        breathGroups: [
          "Take a small umbrella",
          "in your bag",
          "so you stay dry",
          "on your walk home.",
        ],
        tr: "Eve yürürken kuru kalman için çantana küçük bir şemsiye al.",
      },
    ],
    questionTr: "Konuşmacı neden çantaya şemsiye alınmasını öneriyor?",
    options: [
      {
        textTr: "Sabah saat dokuzda dışarıda sağanak yağmur yağdığı için.",
        whyTr:
          "Saat dokuzda hava güneşli ve parlak; yağmur henüz başlamadı.",
      },
      {
        textTr: "Saat dört civarında yağmur beklendiği ve eve dönüşte ıslanmamak için.",
        whyTr:
          "Doğru: “rain clouds coming in around four o'clock” ve “stay dry on your walk home” tam sebebi verir.",
      },
      {
        textTr: "Öğle güneşinden korunmak amacıyla gölge yapması için.",
        whyTr:
          "Güneşten korunmak değil, öğleden sonraki yağmurda kuru kalmak amaçlanıyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "rain clouds coming in around four o'clock",
    teacherNoteTr:
      "“Right now ... Still ...” yapısı şimdiki görüntü ile günün ilerleyen saatlerindeki değişimi karşılaştırır.",
  },
  {
    id: "lc-35",
    level: "A1",
    topicTr: "Yeni Çalışma Masası",
    skill: "precision-detail",
    listeningLensTr:
      "Masanın hangi gün teslim edildiğine ve kurulumun ne kadar sürdüğüne bak.",
    sentences: [
      {
        en: "I ordered a simple wooden desk online last Monday.",
        breathGroups: [
          "I ordered a simple wooden desk online",
          "last Monday.",
        ],
        tr: "Geçen pazartesi internetten sade bir ahşap çalışma masası sipariş ettim.",
      },
      {
        en: "The delivery driver dropped off the box on Wednesday afternoon.",
        breathGroups: [
          "The delivery driver",
          "dropped off the box",
          "on Wednesday afternoon.",
        ],
        tr: "Kargo görevlisi kutuyu çarşamba öğleden sonra bıraktı.",
      },
      {
        en: "The instructions were clear, so I built the whole desk myself in forty minutes.",
        breathGroups: [
          "The instructions were clear,",
          "so I built the whole desk myself",
          "in forty minutes.",
        ],
        tr: "Talimatlar anlaşılırdı, bu yüzden tüm masayı kırk dakikada kendim kurdum.",
      },
    ],
    questionTr: "Çalışma masasının kurulumu hakkında doğru bilgi hangisidir?",
    options: [
      {
        textTr: "Kargo görevlisi çarşamba günü masayı eve gelip kurdu.",
        whyTr:
          "Kargo görevlisi yalnızca kutuyu bıraktı (“dropped off the box”); kurulumu konuşmacı kendi yaptı.",
      },
      {
        textTr: "Talimatlar karmaşık olduğu için kurulum ertesi güne kaldı.",
        whyTr:
          "Talimatlar tam aksine açıktı (“clear”) ve aynı gün kırk dakikada bitti.",
      },
      {
        textTr: "Talimatlar anlaşılır olduğu için konuşmacı masayı kırk dakikada kendisi kurdu.",
        whyTr:
          "Doğru: “built the whole desk myself in forty minutes” ifadesi birebir bunu anlatır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "built the whole desk myself in forty minutes",
    teacherNoteTr:
      "“Drop off” (bırakıp gitmek) ile “build ... myself” (kendim kurmak) eylemlerini kimin yaptığını ayırmak önemlidir.",
  },
  {
    id: "lc-36",
    level: "A1",
    topicTr: "Sinema Bileti",
    skill: "contrast",
    listeningLensTr:
      "Salı günü ile hafta sonu bilet fiyatı arasındaki farka dikkat et.",
    sentences: [
      {
        en: "The movie theater downtown sells weekend tickets for sixteen dollars.",
        breathGroups: [
          "The movie theater downtown",
          "sells weekend tickets",
          "for sixteen dollars.",
        ],
        tr: "Şehir merkezindeki sinema hafta sonu biletlerini on altı dolara satıyor.",
      },
      {
        en: "On Tuesday evenings, every ticket costs only eight dollars.",
        breathGroups: [
          "On Tuesday evenings,",
          "every ticket costs",
          "only eight dollars.",
        ],
        tr: "Salı akşamları ise her bilet yalnızca sekiz dolar tutuyor.",
      },
      {
        en: "My friends and I usually wait for Tuesday so we can watch a movie for half the price.",
        breathGroups: [
          "My friends and I",
          "usually wait for Tuesday",
          "so we can watch a movie",
          "for half the price.",
        ],
        tr: "Arkadaşlarım ve ben filmi yarı fiyatına izleyebilmek için genellikle salı gününü bekleriz.",
      },
    ],
    questionTr: "Konuşmacı ve arkadaşları sinemaya neden genellikle salı akşamı gidiyor?",
    options: [
      {
        textTr: "Salı akşamları biletler hafta sonunun yarı fiyatına, sekiz dolara satıldığı için.",
        whyTr:
          "Doğru: Hafta sonu 16 dolar olan bilet salı akşamı 8 dolar (“for half the price”).",
      },
      {
        textTr: "Hafta sonu sinema salonunda yer bulmak imkânsız olduğu için.",
        whyTr:
          "Salonun doluluğundan bahsedilmedi; tercih sebebi tamamen bilet fiyatıdır.",
      },
      {
        textTr: "Yeni filmler şehir merkezinde yalnızca salı akşamı gösterime girdiği için.",
        whyTr:
          "Filmlerin sadece salı gösterildiği söylenmedi; indirim salı gününe özeldir.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "wait for Tuesday so we can watch a movie for half the price",
    teacherNoteTr:
      "“Half the price” (yarı fiyatına) ifadesi 16 dolar ile 8 dolar arasındaki karşılaştırmayı pekiştirir.",
  },
  {
    id: "lc-37",
    level: "A1",
    topicTr: "Köpeğin Yürüyüş Yemeği",
    skill: "precision-detail",
    listeningLensTr:
      "Köpeğe sabah ve akşam kaçar ölçek mama verildiğine odaklan.",
    sentences: [
      {
        en: "Thanks for watching our dog Buddy while we visit family this weekend.",
        breathGroups: [
          "Thanks for watching our dog Buddy",
          "while we visit family",
          "this weekend.",
        ],
        tr: "Bu hafta sonu ailemizi ziyaret ederken köpeğimiz Buddy'ye baktığın için teşekkürler.",
      },
      {
        en: "Please give him one cup of dry food in the morning and one cup at six in the evening.",
        breathGroups: [
          "Please give him",
          "one cup of dry food",
          "in the morning",
          "and one cup at six in the evening.",
        ],
        tr: "Lütfen ona sabah bir kap kuru mama ve akşam saat altıda bir kap mama ver.",
      },
      {
        en: "His leash hangs right by the front door, and his treats are on the top shelf.",
        breathGroups: [
          "His leash hangs",
          "right by the front door,",
          "and his treats are",
          "on the top shelf.",
        ],
        tr: "Tasması tam ön kapının yanında asılı, ödül mamaları ise en üst rafta.",
      },
    ],
    questionTr: "Buddy'ye günde toplam ne kadar kuru mama verilmeli?",
    options: [
      {
        textTr: "Sadece sabahları bir kap kuru mama verilmeli.",
        whyTr:
          "Akşam saat altıda bir kap daha verilmesi özellikle istendi.",
      },
      {
        textTr: "Sabah bir kap ve akşam saat altıda bir kap olmak üzere toplam iki kap.",
        whyTr:
          "Doğru: “one cup of dry food in the morning and one cup at six in the evening” iki öğünü açıkça belirtir.",
      },
      {
        textTr: "Akşam saat altıda en üst raftan iki kap ödül maması verilmeli.",
        whyTr:
          "İki kap kuru mama verilecek; üst raftakiler sadece ödül mamalarıdır.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "one cup of dry food in the morning and one cup at six in the evening",
    teacherNoteTr:
      "Günlük talimatlarda iki ayrı saatte tekrarlanan miktarları (“one cup ... and one cup ...”) birlikte toplamak gerekir.",
  },
  {
    id: "lc-38",
    level: "A1",
    topicTr: "İlk İngilizce Dersi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının dersten önceki hissiyle ders sonundaki hissinin nasıl değiştiğine bak.",
    sentences: [
      {
        en: "Before my first evening English class, I felt really nervous about speaking.",
        breathGroups: [
          "Before my first evening English class,",
          "I felt really nervous",
          "about speaking.",
        ],
        tr: "İlk akşam İngilizce dersimden önce konuşmak konusunda gerçekten gergindim.",
      },
      {
        en: "Our teacher smiled, spoke slowly, and let us practice in small pairs.",
        breathGroups: [
          "Our teacher smiled,",
          "spoke slowly,",
          "and let us practice",
          "in small pairs.",
        ],
        tr: "Öğretmenimiz gülümsedi, yavaş konuştu ve küçük ikili gruplarla pratik yapmamızı sağladı.",
      },
      {
        en: "By the end of the hour, I felt relaxed and looked forward to next week.",
        breathGroups: [
          "By the end of the hour,",
          "I felt relaxed",
          "and looked forward to next week.",
        ],
        tr: "Saatin sonunda rahatlamıştım ve gelecek haftayı dört gözle bekliyordum.",
      },
    ],
    questionTr: "Konuşmacı ilk dersin sonunda kendini nasıl hissetti?",
    options: [
      {
        textTr: "Öğretmen çok hızlı konuştuğu için dersten gergin ayrıldı.",
        whyTr:
          "Gerginlik dersten önceydi; öğretmen tam tersine yavaş konuştu (“spoke slowly”).",
      },
      {
        textTr: "Tek başına konuşmak zorunda kaldığı için gelecek hafta gitmek istemedi.",
        whyTr:
          "İkili gruplarla çalıştılar ve gelecek haftayı sabırsızlıkla bekliyor.",
      },
      {
        textTr: "Rahatlamış hissetti ve gelecek haftaki dersi hevesle beklemeye başladı.",
        whyTr:
          "Doğru: “felt relaxed and looked forward to next week” ders sonundaki olumlu duyguyu verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "felt relaxed and looked forward to next week",
    teacherNoteTr:
      "“Look forward to” (dört gözle beklemek) olumlu bir tutum ve heyecan ifade eder.",
  },
  {
    id: "lc-39",
    level: "A1",
    topicTr: "Yemek Odası Masası",
    skill: "real-cause",
    listeningLensTr:
      "Ailenin yemek odası yerine neden oturma odasında yemek yediğini dinle.",
    sentences: [
      {
        en: "We are painting the dining room walls light green this afternoon.",
        breathGroups: [
          "We are painting",
          "the dining room walls",
          "light green this afternoon.",
        ],
        tr: "Bu öğleden sonra yemek odasının duvarlarını açık yeşile boyuyoruz.",
      },
      {
        en: "All the chairs are covered with plastic sheets so paint will not drip on them.",
        breathGroups: [
          "All the chairs are covered",
          "with plastic sheets",
          "so paint will not drip on them.",
        ],
        tr: "Boya damlamasın diye tüm sandalyeler naylon örtülerle kaplı.",
      },
      {
        en: "Tonight we will eat sandwiches in the living room while the paint dries.",
        breathGroups: [
          "Tonight we will eat sandwiches",
          "in the living room",
          "while the paint dries.",
        ],
        tr: "Bu akşam boya kururken oturma odasında sandviç yiyeceğiz.",
      },
    ],
    questionTr: "Aile bu akşam yemeğini neden oturma odasında yiyecek?",
    options: [
      {
        textTr: "Yemek odası boyandığı ve boyanın kuruması beklendiği için.",
        whyTr:
          "Doğru: Yemek odasının duvarları boyanıyor, sandalyeler örtülü ve “while the paint dries” bunu netçe açıklıyor.",
      },
      {
        textTr: "Yemek masası kırıldığı için yeni sandalye beklediklerinden.",
        whyTr:
          "Masa veya sandalyelerin kırıldığı söylenmedi; sadece boya damlamasın diye örtüldüler.",
      },
      {
        textTr: "Oturma odasında televizyonda önemli bir maç izleyecekleri için.",
        whyTr:
          "Televizyon ya da maçtan hiç bahsedilmedi.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "eat sandwiches in the living room while the paint dries",
    teacherNoteTr:
      "“While” zaman bağlacı iki eşzamanlı durumu birleştirerek olayın gerekçesini açıkça ortaya koyar.",
  },
  {
    id: "lc-40",
    level: "A1",
    topicTr: "Havaalanına Gidiş",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının havaalanına taksiyle mi yoksa başka bir yolla mı gideceğine dikkat et.",
    sentences: [
      {
        en: "My flight to Denver leaves early tomorrow morning at seven.",
        breathGroups: [
          "My flight to Denver",
          "leaves early tomorrow morning",
          "at seven.",
        ],
        tr: "Denver uçuşum yarın sabah erkenden saat yedide kalkıyor.",
      },
      {
        en: "I planned to take a taxi to the airport, because the subway does not run that early.",
        breathGroups: [
          "I planned to take a taxi",
          "to the airport,",
          "because the subway",
          "does not run that early.",
        ],
        tr: "Havaalanına taksiyle gitmeyi planlıyordum çünkü metro o kadar erken çalışmıyor.",
      },
      {
        en: "Just now my neighbor offered to drive me at five thirty, which saves me forty dollars.",
        breathGroups: [
          "Just now my neighbor offered",
          "to drive me at five thirty,",
          "which saves me forty dollars.",
        ],
        tr: "Az önce komşum beni beş otuzda arabayla bırakmayı teklif etti; bu da bana kırk dolar kazandırıyor.",
      },
    ],
    questionTr: "Konuşmacı yarın sabah havaalanına nasıl gidecek?",
    options: [
      {
        textTr: "Sabah beş otuzda metroya binerek gidecek.",
        whyTr:
          "Metronun o kadar erken çalışmadığı (“does not run that early”) açıkça belirtildi.",
      },
      {
        textTr: "Komşusu onu sabah beş otuzda arabasıyla bırakacak.",
        whyTr:
          "Doğru: “my neighbor offered to drive me at five thirty” son planı verir.",
      },
      {
        textTr: "Kırk dolar ödeyip taksiyle havaalanına gidecek.",
        whyTr:
          "Taksi ilk plandı; komşunun teklifiyle kırk dolar tasarruf etmiş olacak.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "my neighbor offered to drive me at five thirty",
    teacherNoteTr:
      "“I planned to...” eski planı, “Just now...” (az önce) ise planı değiştiren yeni gelişmeyi tanıtır.",
  },

  // ─────────────────────────── A2 Ek Parçalar (16 Parça: lc-41 – lc-56) ───────────────────────────
  {
    id: "lc-41",
    level: "A2",
    topicTr: "Dişçi Randevusu Değişikliği",
    skill: "condition-time",
    listeningLensTr:
      "Randevunun hangi güne alındığına ve hastanın kaç dakika erken gelmesi gerektiğine bak.",
    sentences: [
      {
        en: "Hi, this is Maya calling from Pine Street Dental about your Thursday cleaning.",
        breathGroups: [
          "Hi, this is Maya calling",
          "from Pine Street Dental",
          "about your Thursday cleaning.",
        ],
        tr: "Merhaba, ben Pine Caddesi Diş Kliniği'nden Maya; perşembe günkü diş temizliği randevunuz için arıyorum.",
      },
      {
        en: "Doctor Patel has an urgent family matter on Thursday afternoon, so we moved your visit to Friday at two thirty.",
        breathGroups: [
          "Doctor Patel has an urgent family matter",
          "on Thursday afternoon,",
          "so we moved your visit",
          "to Friday at two thirty.",
        ],
        tr: "Doktor Patel'in perşembe öğleden sonra acil bir aile işi çıktı, bu yüzden randevunuzu cuma iki otuza aldık.",
      },
      {
        en: "Please call us back if that time does not work, or arrive ten minutes early to update your insurance form.",
        breathGroups: [
          "Please call us back",
          "if that time does not work,",
          "or arrive ten minutes early",
          "to update your insurance form.",
        ],
        tr: "Bu saat size uymazsa lütfen bizi geri arayın; uyuyorsa sigorta formunuzu güncellemek için on dakika erken gelin.",
      },
    ],
    questionTr: "Kliniğin bıraktığı sesli mesaja göre yeni randevu ne zaman?",
    options: [
      {
        textTr: "Perşembe öğleden sonra saat iki otuzda.",
        whyTr:
          "Perşembe eski gündü; doktorun acil işi nedeniyle randevu ertesi güne kaydırıldı.",
      },
      {
        textTr: "Cuma sabahı saat onda, yeni sigorta kartıyla birlikte.",
        whyTr:
          "Saat on değil, iki otuz; on sayısı sadece erken gelinmesi gereken dakikadır.",
      },
      {
        textTr: "Cuma günü iki otuzda; form için on dakika erken gelinmesi isteniyor.",
        whyTr:
          "Doğru: “moved your visit to Friday at two thirty” ve “arrive ten minutes early” bilgisini tam karşılar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "moved your visit to Friday at two thirty",
    teacherNoteTr:
      "Sesli mesajlarda eski günle yeni günü (“Thursday ... moved to Friday”) karıştırmamak için fiile (“moved”) odaklan.",
  },
  {
    id: "lc-42",
    level: "A2",
    topicTr: "Kargo Teslimatı",
    skill: "precision-detail",
    listeningLensTr:
      "Paketin kapıda mı kaldığına yoksa nereye bırakıldığına dikkat et.",
    sentences: [
      {
        en: "The delivery van came by while we were out at the grocery store.",
        breathGroups: [
          "The delivery van came by",
          "while we were out",
          "at the grocery store.",
        ],
        tr: "Biz marketteyken kargo aracı uğradı.",
      },
      {
        en: "Because it started pouring rain, the driver did not leave the box on the front porch.",
        breathGroups: [
          "Because it started pouring rain,",
          "the driver did not leave the box",
          "on the front porch.",
        ],
        tr: "Sağanak yağmur başladığı için sürücü kutuyu ön verandaya bırakmadı.",
      },
      {
        en: "Instead, she handed it to the building manager, who locked it in the mailroom until six.",
        breathGroups: [
          "Instead,",
          "she handed it to the building manager,",
          "who locked it in the mailroom",
          "until six.",
        ],
        tr: "Bunun yerine onu bina yöneticisine teslim etti; o da saat altıya kadar posta odasına kilitledi.",
      },
    ],
    questionTr: "Kargo paketi şu an nerede bulunuyor?",
    options: [
      {
        textTr: "Bina yöneticisinin kilitlediği posta odasında bekliyor.",
        whyTr:
          "Doğru: “handed it to the building manager, who locked it in the mailroom” paketin yerini netçe verir.",
      },
      {
        textTr: "Yağmur altında ön verandadaki kapının önünde duruyor.",
        whyTr:
          "Sürücü yağmur yüzünden kutuyu özellikle ön verandaya bırakmadı (“did not leave”).",
      },
      {
        textTr: "Evde kimse olmadığı için kargo merkezine geri götürüldü.",
        whyTr:
          "Merkeze geri gitmedi; bina yöneticisine güvenli şekilde teslim edildi.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "handed it to the building manager, who locked it in the mailroom",
    teacherNoteTr:
      "“Did not leave ... Instead, she handed it to ...” yapısı olumsuzluğu hemen gerçek konumla değiştirir.",
  },
  {
    id: "lc-43",
    level: "A2",
    topicTr: "Semt Pazarı Alışverişi",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının çilek alamamasının gerçek nedenini dinle.",
    sentences: [
      {
        en: "I love going to the Saturday farmers market for fresh peaches and local honey.",
        breathGroups: [
          "I love going",
          "to the Saturday farmers market",
          "for fresh peaches",
          "and local honey.",
        ],
        tr: "Taze şeftali ve yerel bal için cumartesi günkü üretici pazarına gitmeyi seviyorum.",
      },
      {
        en: "This morning I slept in and did not get there until almost eleven.",
        breathGroups: [
          "This morning I slept in",
          "and did not get there",
          "until almost eleven.",
        ],
        tr: "Bu sabah uyuyakaldım ve oraya neredeyse on bire kadar varamadım.",
      },
      {
        en: "I still found sweet peaches, though the berry stand had already sold out an hour earlier.",
        breathGroups: [
          "I still found sweet peaches,",
          "though the berry stand",
          "had already sold out",
          "an hour earlier.",
        ],
        tr: "Yine de tatlı şeftaliler buldum ama meyve tezgâhı bir saat önce çoktan tükenmişti.",
      },
    ],
    questionTr: "Konuşmacı bu sabah pazarda neyle karşılaştı?",
    options: [
      {
        textTr: "Geç kaldığı için pazar tamamen kapanmıştı ve hiçbir şey alamadı.",
        whyTr:
          "Pazar kapanmamıştı; tatlı şeftali bulabildi (“I still found sweet peaches”).",
      },
      {
        textTr: "Şeftali bulabildi ama geç gittiği için orman meyvesi tezgâhı çoktan tükenmişti.",
        whyTr:
          "Doğru: “still found sweet peaches” ile “berry stand had already sold out” durumunu eksiksiz özetler.",
      },
      {
        textTr: "Şeftali fiyatları çok arttığı için yalnızca yerel bal alıp döndü.",
        whyTr:
          "Fiyat artışından hiç söz edilmedi; sorun geç kalıp meyve tezgâhını kaçırmasıydı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "still found sweet peaches, though the berry stand had already sold out",
    teacherNoteTr:
      "“Sleep in” (geç uyanmak / uyuyakalmak) ve “sell out” (tamamen tükenmek) günlük Amerikan İngilizcesinin temel fiil öbekleridir.",
  },
  {
    id: "lc-44",
    level: "A2",
    topicTr: "Park Metre Kuralı",
    skill: "negation-scope",
    listeningLensTr:
      "Hangi saatlerde ücret ödendiğine ve hangi zamanda park etmenin ücretsiz olduğuna bak.",
    sentences: [
      {
        en: "Parking along Oak Avenue is metered from eight in the morning until six at night.",
        breathGroups: [
          "Parking along Oak Avenue",
          "is metered",
          "from eight in the morning",
          "until six at night.",
        ],
        tr: "Oak Bulvarı boyunca park etmek sabah sekizden akşam altıya kadar ücretlidir.",
      },
      {
        en: "During those hours, you can stay for at most two hours and pay with the city app.",
        breathGroups: [
          "During those hours,",
          "you can stay for at most two hours",
          "and pay with the city app.",
        ],
        tr: "O saatlerde en fazla iki saat kalabilir ve belediye uygulamasıyla ödeme yapabilirsiniz.",
      },
      {
        en: "After six and all day on Sunday, street parking is completely free as long as you avoid the bus lane.",
        breathGroups: [
          "After six",
          "and all day on Sunday,",
          "street parking is completely free",
          "as long as you avoid the bus lane.",
        ],
        tr: "Saat altıdan sonra ve pazar tüm gün, otobüs şeridinden uzak durduğunuz sürece caddeye park tamamen ücretsizdir.",
      },
    ],
    questionTr: "Oak Bulvarı'nda park kurallarıyla ilgili hangisi doğrudur?",
    options: [
      {
        textTr: "Saat altıdan sonra da belediye uygulamasıyla iki saatlik ücret ödenmelidir.",
        whyTr:
          "Ücretli saatler altıda biter; “After six ... street parking is completely free”.",
      },
      {
        textTr: "Pazar günleri otobüs şeridi dâhil caddenin her yerine ücretsiz park edilebilir.",
        whyTr:
          "Otobüs şeridi açıkça yasaklandı (“as long as you avoid the bus lane”).",
      },
      {
        textTr: "Saat altıdan sonra ve pazar günleri, otobüs şeridi dışında park etmek ücretsizdir.",
        whyTr:
          "Doğru: Ücretsiz zaman dilimini ve otobüs şeridi koşulunu birlikte tam olarak yansıtır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "street parking is completely free as long as you avoid the bus lane",
    teacherNoteTr:
      "“As long as” (-dığı sürece) koşul bağlacı serbestliğin sınırını çizer; bu sınırı yok sayan şıklar tuzaktır.",
  },
  {
    id: "lc-45",
    level: "A2",
    topicTr: "Fırın Özel Siparişi",
    skill: "self-correction",
    listeningLensTr:
      "Pastanın tadı ve teslim alınacak gün hakkındaki değişikliği takip et.",
    sentences: [
      {
        en: "Last week I ordered a chocolate cake for our office party on Friday.",
        breathGroups: [
          "Last week I ordered",
          "a chocolate cake",
          "for our office party on Friday.",
        ],
        tr: "Geçen hafta cuma günkü ofis partimiz için çikolatalı bir pasta sipariş ettim.",
      },
      {
        en: "Then two coworkers told me they prefer fruit desserts over heavy chocolate.",
        breathGroups: [
          "Then two coworkers told me",
          "they prefer fruit desserts",
          "over heavy chocolate.",
        ],
        tr: "Sonra iki iş arkadaşım ağır çikolata yerine meyveli tatlıları tercih ettiklerini söyledi.",
      },
      {
        en: "I called the bakery this morning, and they happily switched our order to lemon berry cake for the same Friday pickup.",
        breathGroups: [
          "I called the bakery this morning,",
          "and they happily switched our order",
          "to lemon berry cake",
          "for the same Friday pickup.",
        ],
        tr: "Bu sabah fırını aradım ve siparişimizi yine cuma teslim alınmak üzere memnuniyetle limonlu meyveli pastaya çevirdiler.",
      },
    ],
    questionTr: "Ofis partisi için fırından ne alınacak?",
    options: [
      {
        textTr: "Cuma günü teslim alınacak limonlu ve meyveli bir pasta.",
        whyTr:
          "Doğru: “switched our order to lemon berry cake for the same Friday pickup” yeni siparişi ve aynı günü verir.",
      },
      {
        textTr: "Hem çikolatalı hem de meyveli olmak üzere iki ayrı pasta.",
        whyTr:
          "İkinci pasta eklenmedi; mevcut sipariş tamamen değiştirildi (“switched”).",
      },
      {
        textTr: "Cumartesi gününe ertelenmiş çikolatalı bir pasta.",
        whyTr:
          "Ne gün değişti (“same Friday pickup”) ne de çikolatalı pasta kaldı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "switched our order to lemon berry cake for the same Friday pickup",
    teacherNoteTr:
      "“Switch X to Y” değişikliği, “same Friday” ise değişmeyen ayrıntıyı korur.",
  },
  {
    id: "lc-46",
    level: "A2",
    topicTr: "Kısa Yolculuk Hazırlığı",
    skill: "real-cause",
    listeningLensTr:
      "Yola çıkış saatini öne çekmelerinin asıl nedenini dinle.",
    sentences: [
      {
        en: "We are driving up to the lake cabin with two friends tomorrow.",
        breathGroups: [
          "We are driving up",
          "to the lake cabin",
          "with two friends tomorrow.",
        ],
        tr: "Yarın iki arkadaşla birlikte göl kenarındaki kulübeye arabayla çıkıyoruz.",
      },
      {
        en: "At first we wanted to leave around nine after a big breakfast.",
        breathGroups: [
          "At first we wanted",
          "to leave around nine",
          "after a big breakfast.",
        ],
        tr: "Başta büyük bir kahvaltıdan sonra dokuz civarında yola çıkmak istedik.",
      },
      {
        en: "Because road crews are closing two lanes on the interstate after eight, we decided to leave at six thirty and eat on the way.",
        breathGroups: [
          "Because road crews",
          "are closing two lanes",
          "on the interstate after eight,",
          "we decided to leave at six thirty",
          "and eat on the way.",
        ],
        tr: "Yol ekipleri saat sekizden sonra otoyolda iki şeridi kapatacağı için altı otuzda çıkıp yolda yemeye karar verdik.",
      },
    ],
    questionTr: "Grup neden sabah altı otuzda yola çıkmaya karar verdi?",
    options: [
      {
        textTr: "Göl kulübesine girip öğleden önce temizlik yapmaları gerektiği için.",
        whyTr:
          "Kulübe temizliğinden hiç bahsedilmedi.",
      },
      {
        textTr: "Saat sekizden sonra otoyolda iki şerit kapanacağı için trafiğe takılmamak adına.",
        whyTr:
          "Doğru: “road crews are closing two lanes on the interstate after eight” erken çıkışın gerçek nedenidir.",
      },
      {
        textTr: "Yoldaki lokantada sabah saat dokuzda kahvaltı servisi bittiği için.",
        whyTr:
          "Dokuz lokanta kapanışı değil, ilk başta planladıkları çıkış saatiydi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "closing two lanes on the interstate after eight, we decided to leave at six thirty",
    teacherNoteTr:
      "Amerikan İngilizcesinde “interstate” eyaletler arası otoyoldur; “on the way” ise yol üstünde anlamına gelir.",
  },
  {
    id: "lc-47",
    level: "A2",
    topicTr: "Kütüphane Çalışma Odası",
    skill: "condition-time",
    listeningLensTr:
      "Çalışma odasını ayırtmak ve zamanında gitmekle ilgili kuralı yakala.",
    sentences: [
      {
        en: "Students can reserve a quiet study room on the second floor for up to two hours a day.",
        breathGroups: [
          "Students can reserve",
          "a quiet study room",
          "on the second floor",
          "for up to two hours a day.",
        ],
        tr: "Öğrenciler ikinci katta günde en fazla iki saatliğine sessiz bir çalışma odası ayırtabilir.",
      },
      {
        en: "You have to check in at the front desk within fifteen minutes of your start time.",
        breathGroups: [
          "You have to check in",
          "at the front desk",
          "within fifteen minutes",
          "of your start time.",
        ],
        tr: "Başlangıç saatinizden itibaren on beş dakika içinde danışmada kayıt yaptırmanız gerekir.",
      },
      {
        en: "If nobody arrives by then, the staff gives the room to the next person waiting in line.",
        breathGroups: [
          "If nobody arrives by then,",
          "the staff gives the room",
          "to the next person",
          "waiting in line.",
        ],
        tr: "O zamana kadar kimse gelmezse görevliler odayı sırada bekleyen bir sonraki kişiye verir.",
      },
    ],
    questionTr: "Çalışma odası ayırtan bir öğrenci on beş dakika içinde gelmezse ne olur?",
    options: [
      {
        textTr: "Odası iki saat boyunca boş tutulur ama ertesi gün ceza alır.",
        whyTr:
          "Ceza uygulanmaz ve oda boş tutulmaz; başka bir öğrenciye devredilir.",
      },
      {
        textTr: "Süresi otomatik olarak bir saate indirilir.",
        whyTr:
          "Süre kısaltılmaz; rezervasyon tamamen kaybedilir.",
      },
      {
        textTr: "Görevliler odayı sırada bekleyen bir sonraki kişiye verir.",
        whyTr:
          "Doğru: “the staff gives the room to the next person waiting in line” sonucu açıkça anlatır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "gives the room to the next person waiting in line",
    teacherNoteTr:
      "“Within fifteen minutes” (on beş dakika içinde) ve “by then” (o zamana kadar) zaman sınırlarını birbirine bağlar.",
  },
  {
    id: "lc-48",
    level: "A2",
    topicTr: "Ev Arkadaşı Görev Paylaşımı",
    skill: "contrast",
    listeningLensTr:
      "İki ev arkadaşının hangi işleri bölüştüğünü ve hangi işi sırayla yaptıklarını ayır.",
    sentences: [
      {
        en: "Living with a roommate works smoothly when everyone knows their chores.",
        breathGroups: [
          "Living with a roommate",
          "works smoothly",
          "when everyone knows their chores.",
        ],
        tr: "Herkes kendi ev işlerini bildiğinde bir ev arkadaşıyla yaşamak sorunsuz yürür.",
      },
      {
        en: "Sam handles the kitchen dishes and takes out the trash, while I vacuum the floors and clean the bathroom.",
        breathGroups: [
          "Sam handles the kitchen dishes",
          "and takes out the trash,",
          "while I vacuum the floors",
          "and clean the bathroom.",
        ],
        tr: "Sam mutfak bulaşıklarını halleder ve çöpü çıkarır; ben ise yerleri süpürür ve banyoyu temizlerim.",
      },
      {
        en: "For grocery shopping, we trade off every Sunday so neither of us carries heavy bags alone every week.",
        breathGroups: [
          "For grocery shopping,",
          "we trade off every Sunday",
          "so neither of us",
          "carries heavy bags alone every week.",
        ],
        tr: "Market alışverişinde ise hiçbirimiz her hafta tek başına ağır poşet taşımasın diye her pazar dönüşümlü gideriz.",
      },
    ],
    questionTr: "Ev arkadaşları market alışverişini nasıl yapıyor?",
    options: [
      {
        textTr: "Her pazar sırayla dönüşümlü olarak biri gidiyor.",
        whyTr:
          "Doğru: “trade off every Sunday” (her pazar dönüşümlü yapmak) ifadesi bunu doğrudan verir.",
      },
      {
        textTr: "Yalnızca Sam mutfakla ilgilendiği için alışverişi hep o yapıyor.",
        whyTr:
          "Sam bulaşık ve çöp işini yapıyor; market alışverişinde dönüşümlü çalışıyorlar.",
      },
      {
        textTr: "Ağır poşetleri paylaşmak için her pazar mutlaka ikisi birlikte gidiyor.",
        whyTr:
          "Birlikte değil dönüşümlü (“trade off”) gidiyorlar; böylece aynı kişi her hafta taşımıyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "For grocery shopping, we trade off every Sunday",
    teacherNoteTr:
      "Amerikan İngilizcesinde “trade off” bir görevi sırayla/dönüşümlü olarak üstlenmek demektir.",
  },
  {
    id: "lc-49",
    level: "A2",
    topicTr: "Veteriner Kontrolü",
    skill: "negation-scope",
    listeningLensTr:
      "Kedinin sağlık durumuna ve veterinerin yalnızca ne önerdiğine odaklan.",
    sentences: [
      {
        en: "I took my cat Luna to the vet today because she was sneezing all week.",
        breathGroups: [
          "I took my cat Luna to the vet today",
          "because she was sneezing all week.",
        ],
        tr: "Kedim Luna bütün hafta hapşırdığı için onu bugün veterinere götürdüm.",
      },
      {
        en: "The doctor checked her lungs and said she does not have an infection and does not need antibiotics.",
        breathGroups: [
          "The doctor checked her lungs",
          "and said she does not have an infection",
          "and does not need antibiotics.",
        ],
        tr: "Doktor akciğerlerini kontrol etti ve enfeksiyonu olmadığını, antibiyotiğe gerek duymadığını söyledi.",
      },
      {
        en: "It is just mild spring pollen, so we only need to wipe her paws after she sits near the open window.",
        breathGroups: [
          "It is just mild spring pollen,",
          "so we only need to wipe her paws",
          "after she sits near the open window.",
        ],
        tr: "Yalnızca hafif bahar poleniymiş, bu yüzden açık pencere kenarında oturduktan sonra patilerini silmemiz yeterli.",
      },
    ],
    questionTr: "Veteriner Luna için nasıl bir değerlendirme yaptı?",
    options: [
      {
        textTr: "Akciğer enfeksiyonu tespit ettiği için bir haftalık antibiyotik başlattı.",
        whyTr:
          "Doktor enfeksiyon olmadığını ve antibiyotik gerekmediğini özellikle söyledi.",
      },
      {
        textTr: "Hafif polen alerjisi olduğunu söyledi; pencere kenarından sonra patilerini silmek yeterli.",
        whyTr:
          "Doğru: Enfeksiyon yok; “just mild spring pollen” ve “only need to wipe her paws” çözümü verir.",
      },
      {
        textTr: "Bahar bitene kadar evdeki tüm pencerelerin tamamen kapalı tutulmasını şart koştu.",
        whyTr:
          "Pencereyi tamamen kapatma şartı konmadı; yalnızca açık pencere sonrası patileri silinecek.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "just mild spring pollen, so we only need to wipe her paws",
    teacherNoteTr:
      "“Does not need ... only need to ...” zıtlığı, korkulan ağır tedaviyi eleyip basit çözümü netleştirir.",
  },
  {
    id: "lc-50",
    level: "A2",
    topicTr: "Spor Salonu Üyeliği",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının yeni spor salonunu beğenip beğenmediğini ve tek şikâyetini yakala.",
    sentences: [
      {
        en: "I joined the new fitness club near my office two months ago.",
        breathGroups: [
          "I joined the new fitness club",
          "near my office",
          "two months ago.",
        ],
        tr: "İki ay önce ofisimin yakınındaki yeni spor kulübüne üye oldum.",
      },
      {
        en: "The locker rooms are spotless, and the morning instructors bring great energy to every class.",
        breathGroups: [
          "The locker rooms are spotless,",
          "and the morning instructors",
          "bring great energy to every class.",
        ],
        tr: "Soyunma odaları tertemiz ve sabah eğitmenleri her derse harika bir enerji katıyor.",
      },
      {
        en: "My only complaint is that the treadmills fill up fast right after five o'clock, so I always work out before work now.",
        breathGroups: [
          "My only complaint is",
          "that the treadmills fill up fast",
          "right after five o'clock,",
          "so I always work out",
          "before work now.",
        ],
        tr: "Tek şikâyetim saat beşten hemen sonra koşu bantlarının çabuk dolması, bu yüzden artık hep işten önce spor yapıyorum.",
      },
    ],
    questionTr: "Konuşmacı neden artık işten önce spor yapıyor?",
    options: [
      {
        textTr: "Soyunma odaları akşamları yeterince temiz olmadığı için.",
        whyTr:
          "Soyunma odaları “spotless” (tertemiz) olarak övüldü.",
      },
      {
        textTr: "Akşam derslerinde eğitmen bulunmadığı için.",
        whyTr:
          "Akşam eğitmen yokluğundan bahsedilmedi; sorun koşu bantlarının kalabalığı.",
      },
      {
        textTr: "Saat beşten sonra koşu bantları hızla dolduğu için.",
        whyTr:
          "Doğru: “the treadmills fill up fast right after five o'clock, so I always work out before work now” tam gerekçeyi verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "the treadmills fill up fast right after five o'clock",
    teacherNoteTr:
      "“My only complaint is...” kalıbı olumlu bir değerlendirme içinde tek olumsuz noktayı ayırır.",
  },
  {
    id: "lc-51",
    level: "A2",
    topicTr: "İkinci El Bisiklet",
    skill: "precision-detail",
    listeningLensTr:
      "Bisikletin ilan fiyatı, anlaşılan fiyat ve sonradan değiştirilen parça neydi?",
    sentences: [
      {
        en: "I found a used commuter bike online listed for two hundred dollars.",
        breathGroups: [
          "I found a used commuter bike online",
          "listed for two hundred dollars.",
        ],
        tr: "İnternette iki yüz dolara ilan verilmiş ikinci el bir şehir bisikleti buldum.",
      },
      {
        en: "When I tested it in person, the brakes worked smoothly, though the front tire looked worn.",
        breathGroups: [
          "When I tested it in person,",
          "the brakes worked smoothly,",
          "though the front tire looked worn.",
        ],
        tr: "Gidip bizzat denediğimde frenler yumuşak çalışıyordu ama ön lastik aşınmış görünüyordu.",
      },
      {
        en: "The seller lowered the price to one hundred sixty dollars, and I spent twenty-five dollars on a brand-new tire.",
        breathGroups: [
          "The seller lowered the price",
          "to one hundred sixty dollars,",
          "and I spent twenty-five dollars",
          "on a brand-new tire.",
        ],
        tr: "Satıcı fiyatı yüz altmış dolara indirdi ve ben de yirmi beş dolara yepyeni bir lastik aldım.",
      },
    ],
    questionTr: "Bisiklet ve yeni lastik için konuşmacının cebinden toplam ne kadar çıktı?",
    options: [
      {
        textTr: "Toplam yüz seksen beş dolar harcadı.",
        whyTr:
          "Doğru: Bisiklete 160 dolar + yeni lastiğe 25 dolar = 185 dolar ödedi.",
      },
      {
        textTr: "İlan fiyatı olan iki yüz doları ödedi, lastiği satıcı değiştirdi.",
        whyTr:
          "Satıcı fiyatı 160 dolara indirdi ve yeni lastiği konuşmacı kendi parasıyla aldı.",
      },
      {
        textTr: "İki yüz yirmi beş dolar harcayıp frenleri de yeniledi.",
        whyTr:
          "Frenler sorunsuz çalışıyordu (“worked smoothly”) ve bisiklet 200 değil 160 dolara alındı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "lowered the price to one hundred sixty dollars, and I spent twenty-five dollars",
    teacherNoteTr:
      "Alışveriş parçalarında ilk ilan fiyatını değil, indirimli tutar ile ek masrafın toplamını hesapla.",
  },
  {
    id: "lc-52",
    level: "A2",
    topicTr: "Müze Yağmur Planı",
    skill: "contrast",
    listeningLensTr:
      "Hangi gün ücretsiz giriş olduğunu ve grubun neden ücretli günü seçtiğini dinle.",
    sentences: [
      {
        en: "The science museum downtown offers free admission on the first Thursday of each month.",
        breathGroups: [
          "The science museum downtown",
          "offers free admission",
          "on the first Thursday of each month.",
        ],
        tr: "Şehir merkezindeki bilim müzesi her ayın ilk perşembesi ücretsiz giriş sunuyor.",
      },
      {
        en: "We tried going on a free day last spring, but the ticket line stretched down the block.",
        breathGroups: [
          "We tried going on a free day last spring,",
          "but the ticket line",
          "stretched down the block.",
        ],
        tr: "Geçen bahar ücretsiz bir günde gitmeyi denedik ama bilet sırası sokak boyunca uzuyordu.",
      },
      {
        en: "This time we paid full price on a quiet Tuesday morning and saw every exhibit without rushing.",
        breathGroups: [
          "This time we paid full price",
          "on a quiet Tuesday morning",
          "and saw every exhibit",
          "without rushing.",
        ],
        tr: "Bu kez sakin bir salı sabahı tam ücret ödedik ve her sergiyi acele etmeden gezdik.",
      },
    ],
    questionTr: "Konuşmacı bu kez müzeye neden salı sabahı tam ücret ödeyerek gitti?",
    options: [
      {
        textTr: "Ücretsiz perşembe uygulaması geçen bahardan sonra kaldırıldığı için.",
        whyTr:
          "Uygulamanın kaldırıldığı söylenmedi; ilk cümle hâlâ şimdiki zamanla (“offers”) geçerli olduğunu belirtiyor.",
      },
      {
        textTr: "Ücretsiz günde çok uzun sıra olduğu için sakin bir günde rahatça gezmek adına.",
        whyTr:
          "Doğru: Geçen seferki uzun sıra yüzünden sakin salı sabahını seçip her sergiyi telaşsız gezdiler.",
      },
      {
        textTr: "Salı sabahları yeni bir uzay sergisi açıldığı için.",
        whyTr:
          "Özel bir uzay sergisinden bahsedilmedi; amaç kalabalıktan kaçmaktı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "paid full price on a quiet Tuesday morning and saw every exhibit without rushing",
    teacherNoteTr:
      "“This time ...” (bu sefer) geçmişteki olumsuz deneyimden çıkarılan dersi ve yeni tercihi açıklar.",
  },
  {
    id: "lc-53",
    level: "A2",
    topicTr: "Uçak Bagaj Kuralı",
    skill: "negation-scope",
    listeningLensTr:
      "Biletin hangi çantayı ücretsiz kapsadığını ve hangisi için ek ücret alındığını ayır.",
    sentences: [
      {
        en: "My basic economy airline ticket includes one personal item that fits under the seat in front of me.",
        breathGroups: [
          "My basic economy airline ticket",
          "includes one personal item",
          "that fits under the seat in front of me.",
        ],
        tr: "Temel ekonomi uçak biletim önümdeki koltuğun altına sığan bir kişisel eşyayı kapsıyor.",
      },
      {
        en: "It does not include a rolling carry-on bag for the overhead bin.",
        breathGroups: [
          "It does not include",
          "a rolling carry-on bag",
          "for the overhead bin.",
        ],
        tr: "Baş üstü dolabı için tekerlekli kabin valizini kapsamıyor.",
      },
      {
        en: "Since I am only staying in Austin for three days, I packed light in a single backpack to skip the thirty-five-dollar fee.",
        breathGroups: [
          "Since I am only staying in Austin",
          "for three days,",
          "I packed light in a single backpack",
          "to skip the thirty-five-dollar fee.",
        ],
        tr: "Austin'de yalnızca üç gün kalacağım için otuz beş dolarlık ücretten kurtulmak adına tek bir sırt çantasına hafif eşya koydum.",
      },
    ],
    questionTr: "Konuşmacı Austin yolculuğu için bavulunu nasıl hazırladı?",
    options: [
      {
        textTr: "Baş üstü dolabı için tekerlekli kabin valizi alıp otuz beş dolar ödedi.",
        whyTr:
          "Tam tersine o ücreti ödememek için (“to skip the thirty-five-dollar fee”) kabin valizi almadı.",
      },
      {
        textTr: "Hem tekerlekli valizini hem sırt çantasını ücretsiz olarak uçağa soktu.",
        whyTr:
          "Temel ekonomi bileti tekerlekli valizi ücretsiz kapsamıyor (“does not include”).",
      },
      {
        textTr: "Ek ücret ödememek için eşyalarını koltuk altına sığan tek bir sırt çantasına sığdırdı.",
        whyTr:
          "Doğru: “packed light in a single backpack to skip the thirty-five-dollar fee” netçe bunu anlatır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "packed light in a single backpack to skip the thirty-five-dollar fee",
    teacherNoteTr:
      "“Carry-on bag” (kabin valizi) ve “personal item” (koltuk altı sırt/el çantası) Amerikan hava yollarında çok temel bir ayrımdır.",
  },
  {
    id: "lc-54",
    level: "A2",
    topicTr: "Komşuyla Bahçe Paylaşımı",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının balkon domateslerinin neden iyi yetişmediğini ve komşusunun ne teklif ettiğini dinle.",
    sentences: [
      {
        en: "I tried growing tomatoes on my apartment balcony all summer, but they barely turned red.",
        breathGroups: [
          "I tried growing tomatoes",
          "on my apartment balcony all summer,",
          "but they barely turned red.",
        ],
        tr: "Bütün yaz dairemin balkonunda domates yetiştirmeye çalıştım ama neredeyse hiç kızarmadılar.",
      },
      {
        en: "The tall building next door blocks the afternoon sun, so my balcony only gets two hours of direct light.",
        breathGroups: [
          "The tall building next door",
          "blocks the afternoon sun,",
          "so my balcony only gets",
          "two hours of direct light.",
        ],
        tr: "Yandaki yüksek bina öğleden sonra güneşini kestiği için balkonum günde yalnızca iki saat doğrudan ışık alıyor.",
      },
      {
        en: "Next spring my neighbor invited me to share her sunny plot at the community garden.",
        breathGroups: [
          "Next spring",
          "my neighbor invited me",
          "to share her sunny plot",
          "at the community garden.",
        ],
        tr: "Gelecek bahar komşum beni mahalle bostanındaki güneşli alanını paylaşmaya davet etti.",
      },
    ],
    questionTr: "Balkondaki domatesler neden neredeyse hiç kızarmadı?",
    options: [
      {
        textTr: "Yandaki yüksek bina güneşi kestiği ve balkon çok az doğrudan ışık aldığı için.",
        whyTr:
          "Doğru: “tall building next door blocks the afternoon sun, so my balcony only gets two hours of direct light” gerçek nedendir.",
      },
      {
        textTr: "Konuşmacı bitkileri yaz boyunca yeterince sulamayı unuttuğu için.",
        whyTr:
          "Sulamayı unuttuğundan hiç bahsedilmedi; sorun güneş eksikliğidir.",
      },
      {
        textTr: "Saksı toprağı domates yetiştirmeye uygun olmadığı için.",
        whyTr:
          "Topraktan söz edilmedi; komşuyla güneşli bahçeyi paylaşacak olması da güneş sorununu doğrular.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "tall building next door blocks the afternoon sun",
    teacherNoteTr:
      "“Barely” (neredeyse hiç / zar zor) olumsuz tona yakın bir zarftır; eylemin beklenen sonuca ulaşmadığını bildirir.",
  },
  {
    id: "lc-55",
    level: "A2",
    topicTr: "Kafe Wi-Fi Şifresi",
    skill: "precision-detail",
    listeningLensTr:
      "İnternet erişiminde süre veya masa sınırı olup olmadığına dikkat et.",
    sentences: [
      {
        en: "Welcome to Cedar Coffee, where the Wi-Fi password is printed at the bottom of your receipt.",
        breathGroups: [
          "Welcome to Cedar Coffee,",
          "where the Wi-Fi password is printed",
          "at the bottom of your receipt.",
        ],
        tr: "Cedar Coffee'ye hoş geldiniz; Wi-Fi şifresi fişinizin alt kısmında yazılıdır.",
      },
      {
        en: "Feel free to bring your laptop and use the long tables along the back wall, which all have power outlets.",
        breathGroups: [
          "Feel free to bring your laptop",
          "and use the long tables",
          "along the back wall,",
          "which all have power outlets.",
        ],
        tr: "Dizüstü bilgisayarınızı getirip tamamında priz bulunan arka duvar boyunca uzanan uzun masaları rahatça kullanabilirsiniz.",
      },
      {
        en: "We just ask laptop users to keep the small window tables open during the lunch rush between twelve and two.",
        breathGroups: [
          "We just ask laptop users",
          "to keep the small window tables open",
          "during the lunch rush",
          "between twelve and two.",
        ],
        tr: "Bilgisayar kullananlardan tek ricamız, on iki ile iki arasındaki öğle yoğunluğunda küçük pencere kenarı masalarını boş bırakmalarıdır.",
      },
    ],
    questionTr: "Kafede bilgisayarla çalışan müşterilerden ne isteniyor?",
    options: [
      {
        textTr: "Öğle saatlerinde kafede dizüstü bilgisayar kullanmamaları isteniyor.",
        whyTr:
          "Bilgisayar kullanımı yasaklanmadı; arka duvardaki prizli uzun masalar her zaman kullanılabilir.",
      },
      {
        textTr: "On iki ile iki arasında küçük pencere kenarı masalarını boş bırakmaları isteniyor.",
        whyTr:
          "Doğru: “keep the small window tables open during the lunch rush between twelve and two” ricayı tam yansıtır.",
      },
      {
        textTr: "Wi-Fi şifresi için her iki saatte bir yeni kahve satın almaları isteniyor.",
        whyTr:
          "İki saatte bir yeni sipariş şartı yok; on iki ile iki arası öğle yoğunluğu saatleridir.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "keep the small window tables open during the lunch rush between twelve and two",
    teacherNoteTr:
      "“We just ask ... to ...” kibar bir kural bildirir; kuralın hangi masaya ve hangi saat aralığına uygulandığını ayır.",
  },
  {
    id: "lc-56",
    level: "A2",
    topicTr: "Kışlık Mont İndirimi",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının montu neden hemen almadığını ve sonunda nasıl daha ucuza bulduğunu yakala.",
    sentences: [
      {
        en: "I saw a warm winter coat I loved in November, but it cost two hundred forty dollars.",
        breathGroups: [
          "I saw a warm winter coat I loved",
          "in November,",
          "but it cost two hundred forty dollars.",
        ],
        tr: "Kasımda çok beğendiğim sıcak tutan bir kışlık mont gördüm ama fiyatı iki yüz kırk dolardı.",
      },
      {
        en: "Since my old jacket still worked fine, I decided to wait for the winter clearance sale.",
        breathGroups: [
          "Since my old jacket still worked fine,",
          "I decided to wait",
          "for the winter clearance sale.",
        ],
        tr: "Eski ceketim hâlâ iş gördüğü için kış sonu indirimini beklemeye karar verdim.",
      },
      {
        en: "Yesterday I spotted the exact same coat in my size for half off, so I finally brought it home.",
        breathGroups: [
          "Yesterday I spotted",
          "the exact same coat in my size",
          "for half off,",
          "so I finally brought it home.",
        ],
        tr: "Dün aynı montu kendi bedenimde yarı fiyatına yakaladım ve sonunda eve getirdim.",
      },
    ],
    questionTr: "Konuşmacı beğendiği montu sonunda ne kadara aldı?",
    options: [
      {
        textTr: "Kasımdaki etiket fiyatı olan iki yüz kırk dolara aldı.",
        whyTr:
          "Kasımda almadı; indirimi bekleyip yarı fiyatına yakaladı.",
      },
      {
        textTr: "Kendi bedeni kalmadığı için eski ceketini giymeye devam etti.",
        whyTr:
          "Kendi bedeninde buldu (“in my size”) ve satın alıp eve getirdi.",
      },
      {
        textTr: "Yarı fiyatına indiği için yüz yirmi dolara satın aldı.",
        whyTr:
          "Doğru: 240 doların yarısı (“for half off”) 120 dolardır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "the exact same coat in my size for half off",
    teacherNoteTr:
      "Amerikan İngilizcesinde “half off” %50 indirim (yarı fiyatı) demektir; “clearance sale” ise sezon sonu tasfiye indirimidir.",
  },
];
