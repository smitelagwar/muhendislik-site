import type { GrammarUnit } from "./grammar-types";

export const GRAMMAR_UNITS_A1: readonly GrammarUnit[] = [
  {
    id: "a1-01",
    order: 1,
    level: "A1",
    title: "Cümle İskeleti ve “To Be” (am / is / are)",
    subtitle: "İngilizcenin katı SVO sırası ve Türkçedeki gizli ek-fiil köprüsü",
    estimatedMinutes: 5,
    tags: ["SVO", "to be", "am is are", "durum cümlesi", "ek-fiil"],
    coreRule:
      "İngilizcede her cümle bir özne ve fiille ayakta durur. Bir eylem yoksa (meslek, yer, duygu, yaş, sıfat anlatırken) araya mutlaka “am / is / are” (to be) girer; eylem fiili varsa “to be” eklenmez.",
    turkishBridge: {
      summary:
        "Türkçede “Ben yorgunum” derken fiil görünmez; “-um” eki yeterlidir. İngilizcede fiilsiz cümle kurulamaz, bu yüzden “am / is / are” zorunludur.",
      turkishLogic: "Özne + Nesne/Sıfat + [gizli ek] → “O çok nazik.”",
      englishLogic: "Özne + am/is/are + Sıfat/İsim → “She is very kind.”",
      keyTakeaway:
        "Sıfat, isim ve yer cümlelerinde am/is/are kullan; eylem varsa (work, go, like) tek başına fiil kullan.",
    },
    formulas: [
      {
        label: "Olumlu",
        slots: [
          { role: "Özne", text: "I / She / They" },
          { role: "To Be", text: "am / is / are", emphasis: true },
          { role: "Tamamlayıcı", text: "ready / from Izmir" },
        ],
        exampleEn: "My sister is an architect in Ankara.",
        exampleTr: "Kız kardeşim Ankara'da bir mimar.",
      },
      {
        label: "Olumsuz",
        slots: [
          { role: "Özne", text: "He / We" },
          { role: "To Be + not", text: "isn't / aren't", emphasis: true },
          { role: "Tamamlayıcı", text: "late for class" },
        ],
        exampleEn: "The coffee isn't hot anymore.",
        exampleTr: "Kahve artık sıcak değil.",
      },
      {
        label: "Soru",
        slots: [
          { role: "To Be", text: "Am / Is / Are", emphasis: true },
          { role: "Özne", text: "you / the train" },
          { role: "Tamamlayıcı", text: "on time?" },
        ],
        exampleEn: "Are the keys on the kitchen table?",
        exampleTr: "Anahtarlar mutfak masasının üzerinde mi?",
      },
    ],
    examples: [
      {
        en: "I am twenty-eight years old.",
        tr: "Yirmi sekiz yaşındayım.",
        highlight: "am",
        context: "Yaş",
        note: "İngilizcede yaş “have” ile değil, “be” ile söylenir.",
      },
      {
        en: "This neighborhood is quiet in the morning.",
        tr: "Bu mahalle sabahları sakindir.",
        highlight: "is quiet",
        context: "Durum",
      },
      {
        en: "We are ready to leave whenever you are.",
        tr: "Sen ne zaman hazırsan biz çıkmaya hazırız.",
        highlight: "are ready",
        context: "Günlük",
      },
      {
        en: "It is quite chilly outside today.",
        tr: "Bugün dışarısı oldukça serin.",
        highlight: "It is",
        context: "Hava",
        note: "Hava ve saat için öznesiz cümle kurulmaz; boş özne “It” gerekir.",
      },
      {
        en: "They aren't interested in the offer.",
        tr: "Teklifle ilgilenmiyorlar.",
        highlight: "aren't",
        context: "Olumsuz",
      },
      {
        en: "Is your office close to the metro station?",
        tr: "Ofisin metro istasyonuna yakın mı?",
        highlight: "Is your office",
        context: "Soru",
      },
      {
        en: "There is no rush; we are early.",
        tr: "Aceleye gerek yok; erken geldik.",
        highlight: "we are early",
        context: "Günlük",
      },
      {
        en: "Why are the lights still on in the hallway?",
        tr: "Koridordaki ışıklar neden hâlâ açık?",
        highlight: "are the lights",
        context: "Soru",
      },
    ],
    minimalPairs: [
      {
        title: "Durum cümlesi vs. Eylem cümlesi",
        leftEn: "I am tired after work.",
        leftTr: "İşten sonra yorgunum. (Sıfat → am gerekir)",
        rightEn: "I walk home after work.",
        rightTr: "İşten sonra eve yürürüm. (Eylem → am gelmez)",
        difference:
          "“Tired” bir sıfattır ve “am” ister; “walk” ise fiildir, önüne “am” gelmez.",
      },
      {
        title: "Kişi öznesi vs. Hava/Zaman öznesi (It)",
        leftEn: "He is late for the flight.",
        leftTr: "Uçuşa geç kaldı.",
        rightEn: "It is late; let's go home.",
        rightTr: "Saat geç oldu; eve gidelim.",
        difference:
          "Türkçede “Geç oldu” öznesizdir ama İngilizcede zaman/hava için mutlaka “It is” kullanılır.",
      },
    ],
    traps: [
      {
        wrong: "I am work in a bank.",
        right: "I work in a bank.",
        tr: "Bir bankada çalışıyorum.",
        why: "“Work” zaten ana fiildir; basit geniş zamanda yanına “am” eklenmez.",
      },
      {
        wrong: "My brother have 24 years old.",
        right: "My brother is 24 years old.",
        tr: "Erkek kardeşim 24 yaşında.",
        why: "İngilizcede yaş sahiplik değil durumdur; her zaman “am/is/are” ile söylenir.",
      },
      {
        wrong: "Is very cold today.",
        right: "It is very cold today.",
        tr: "Bugün hava çok soğuk.",
        why: "İngilizcede özne atılamaz; hava, saat ve mesafe için “It” zorunludur.",
      },
    ],
    exercises: [
      {
        id: "a1-01-ex1",
        type: "cloze",
        promptTr: "Boşluğu doğru “to be” biçimiyle tamamla.",
        sentence: "My parents ___ on vacation in Antalya this week.",
        options: ["am", "is", "are", "be"],
        answerIndex: 2,
        fullSentence: "My parents are on vacation in Antalya this week.",
        explanation:
          "“My parents” çoğul öznedir (they); bu yüzden “are” kullanılır.",
      },
      {
        id: "a1-01-ex2",
        type: "cloze",
        promptTr: "Yaş söylerken doğru yapıyı seç.",
        sentence: "My niece ___ seven years old next month, and she is very tall.",
        options: ["has", "is", "are", "have"],
        answerIndex: 1,
        fullSentence:
          "My niece is seven years old next month, and she is very tall.",
        explanation:
          "İngilizcede yaş “have” ile değil, “to be” (is) ile ifade edilir.",
      },
      {
        id: "a1-01-ex3",
        type: "contrast",
        situationTr: "“Dışarısı karanlık, yürümek güvenli değil” demek istiyorsun.",
        options: [
          "Is dark outside, so walking isn't safe.",
          "It is dark outside, so walking isn't safe.",
        ],
        answerIndex: 1,
        explanation:
          "Hava ve ortam anlatırken cümle “Is” ile başlayamaz; boş özne “It” mutlaka konur.",
      },
      {
        id: "a1-01-ex4",
        type: "order",
        promptTr: "“Tren istasyonu otele yakın mı?” sorusunu doğru sırayla kur.",
        chunks: ["Is", "the train station", "close to", "the hotel?"],
        correctSentence: "Is the train station close to the hotel?",
        explanation:
          "“To be” ile soru kurarken “Is” öznenin (“the train station”) önüne geçer.",
      },
      {
        id: "a1-01-ex5",
        type: "error-fix",
        promptTr: "Cümledeki hataya dokun ve düzelt.",
        tokens: ["I", "am", "agree", "with", "your", "plan."],
        errorIndex: 1,
        fixes: ["(kaldır)", "is", "are"],
        correctFixIndex: 0,
        correctSentence: "I agree with your plan.",
        explanation:
          "“Agree” bir eylem fiilidir, sıfat değildir. Türkçedeki “katılıyorum” yapısına kapılıp “am” eklenmez.",
      },
      {
        id: "a1-01-ex6",
        type: "order",
        promptTr: "“Bu çantalar senin için çok ağır değil.” cümlesini kur.",
        chunks: ["These bags", "aren't", "too heavy", "for you."],
        correctSentence: "These bags aren't too heavy for you.",
        explanation:
          "Özne (“These bags”) + olumsuz to be (“aren't”) + sıfat öbeği (“too heavy for you”).",
      },
      {
        id: "a1-01-ex7",
        type: "error-fix",
        promptTr: "Soru cümlesindeki hatalı kelimeyi bul ve düzelt.",
        tokens: ["Are", "your", "friend", "from", "Bursa?"],
        errorIndex: 0,
        fixes: ["Is", "Do", "Does"],
        correctFixIndex: 0,
        correctSentence: "Is your friend from Bursa?",
        explanation:
          "“Your friend” tekildir (he/she); bu yüzden soru “Are” değil “Is” ile başlar.",
      },
    ],
  },
  {
    id: "a1-02",
    order: 2,
    level: "A1",
    title: "Zamirler, İyelik ve İşaret Sözcükleri",
    subtitle: "I / me / my / mine farkı, ’s iyelik yapısı ve this / these",
    estimatedMinutes: 5,
    tags: ["pronouns", "possessive", "this that", "zamirler", "iyelik"],
    coreRule:
      "İngilizcede zamir cümledeki görevine göre şekil değiştirir: işi yapan özne (I, he, she, they), işten etkilenen nesne (me, him, her, them) ve sahiplik (my/mine, his, her/hers) ayrıdır.",
    turkishBridge: {
      summary:
        "Türkçede “o” tek kelimedir (hem erkek hem kadın hem nesne). İngilizcede cinsiyet ve canlı/cansız ayrımı zorunludur: he, she, it. Ayrıca “Ali'nin arabası” İngilizcede doğrudan “Ali's car” olur.",
      turkishLogic: "Onu gördüm / Onun çantası / Benimki",
      englishLogic: "I saw him/her / His/Her bag / Mine",
      keyTakeaway:
        "Fiilden önce özne zamiri (she), fiilden veya edattan sonra nesne zamiri (her), ismin önünde iyelik sıfatı (her bag), isim yoksa iyelik zamiri (hers) gelir.",
    },
    formulas: [
      {
        label: "Özne → Nesne",
        slots: [
          { role: "Özne", text: "She / We" },
          { role: "Fiil / Edat", text: "called / for" },
          { role: "Nesne", text: "me / him / them", emphasis: true },
        ],
        exampleEn: "Can you send the file to us before noon?",
        exampleTr: "Dosyayı öğleden önce bize gönderebilir misin?",
      },
      {
        label: "İyelik Sıfatı vs. Zamiri",
        slots: [
          { role: "İsimle", text: "my / your / her + noun", emphasis: true },
          { role: "Karşıt", text: "vs." },
          { role: "İsimsiz", text: "mine / yours / hers", emphasis: true },
        ],
        exampleEn: "That seat isn't yours; it's mine.",
        exampleTr: "O koltuk senin değil; benimki.",
      },
      {
        label: "İyelik ’s & İşaret",
        slots: [
          { role: "Sahip + ’s", text: "Deniz's laptop", emphasis: true },
          { role: "Yakın/Uzak", text: "this/these · that/those", emphasis: true },
        ],
        exampleEn: "Those glasses on the desk are Leyla's.",
        exampleTr: "Masadaki o gözlükler Leyla'nın.",
      },
    ],
    examples: [
      {
        en: "Please wait for me outside the entrance.",
        tr: "Lütfen girişin dışında beni bekle.",
        highlight: "for me",
        context: "Nesne zamiri",
        note: "Edattan (for, with, to, about) sonra her zaman nesne zamiri gelir.",
      },
      {
        en: "She forgot her umbrella on the bus.",
        tr: "Şemsiyesini otobüste unuttu.",
        highlight: "her umbrella",
        context: "İyelik sıfatı",
      },
      {
        en: "This jacket is too small, so I'll wear yours.",
        tr: "Bu ceket çok küçük, o yüzden seninkini giyeceğim.",
        highlight: "yours",
        context: "İyelik zamiri",
      },
      {
        en: "The dog wagged its tail happily.",
        tr: "Köpek kuyruğunu neşeyle salladı.",
        highlight: "its tail",
        context: "Dikkat",
        note: "“its” iyelik bildirir; “it's” ise “it is” kısaltmasıdır.",
      },
      {
        en: "My parents' house has a small garden.",
        tr: "Annemlerin evinin küçük bir bahçesi var.",
        highlight: "parents' house",
        context: "Çoğul iyelik",
        note: "-s ile biten çoğul isimlerde kesme işareti s'nin sonuna konur.",
      },
      {
        en: "These strawberries taste much sweeter than those.",
        tr: "Bu çileklerin tadı şunlardan çok daha tatlı.",
        highlight: "These ... those",
        context: "İşaret",
      },
      {
        en: "Could you introduce him to the rest of the team?",
        tr: "Onu ekibin geri kalanıyla tanıştırabilir misin?",
        highlight: "him",
        context: "İş",
      },
      {
        en: "Our flight leaves at six, while theirs leaves at nine.",
        tr: "Bizim uçağımız altıda kalkıyor, onlarınki ise dokuzda.",
        highlight: "Our ... theirs",
        context: "Karşılaştırma",
      },
    ],
    minimalPairs: [
      {
        title: "its (iyelik) vs. it's (it is)",
        leftEn: "The hotel is famous for its breakfast.",
        leftTr: "Otel kahvaltısıyla ünlüdür.",
        rightEn: "It's a great hotel near the beach.",
        rightTr: "Sahile yakın harika bir otel.",
        difference:
          "Kesme işareti varsa “it is / it has” kısaltmasıdır; sahiplikte kesme işareti konmaz.",
      },
      {
        title: "this / these (yakın) vs. that / those (uzak)",
        leftEn: "These documents right here need your signature.",
        leftTr: "Hemen buradaki bu belgeler imzanı bekliyor.",
        rightEn: "Those boxes in the corner are empty.",
        rightTr: "Köşedeki o kutular boş.",
        difference:
          "Tekil yakın: this, çoğul yakın: these. Tekil uzak: that, çoğul uzak: those.",
      },
    ],
    traps: [
      {
        wrong: "Between you and I, the test was easy.",
        right: "Between you and me, the test was easy.",
        tr: "Aramızda kalsın, sınav kolaydı.",
        why: "“Between” bir edattır; edatlardan sonra özne zamiri (I) değil nesne zamiri (me) gelir.",
      },
      {
        wrong: "That notebook is my.",
        right: "That notebook is mine.",
        tr: "O defter benimki.",
        why: "“My” tek başına duramaz, arkasından mutlaka bir isim gelir. İsim yoksa “mine” kullanılır.",
      },
      {
        wrong: "This shoes are very comfortable.",
        right: "These shoes are very comfortable.",
        tr: "Bu ayakkabılar çok rahat.",
        why: "“Shoes” çoğuldur; bu yüzden tekil “this” değil çoğul “these” seçilir.",
      },
    ],
    exercises: [
      {
        id: "a1-02-ex1",
        type: "cloze",
        promptTr: "Cümle sonundaki isimsiz sahiplik zamirini seç.",
        sentence: "I left my charger at home. Can I borrow ___?",
        options: ["your", "you", "yours", "yourself"],
        answerIndex: 2,
        fullSentence: "I left my charger at home. Can I borrow yours?",
        explanation:
          "Boşluktan sonra bir isim gelmediği için iyelik zamiri “yours” kullanılır.",
      },
      {
        id: "a1-02-ex2",
        type: "cloze",
        promptTr: "Doğru iyelik / kısaltma ayrımını yap.",
        sentence: "The cafe changed ___ menu last month.",
        options: ["it's", "its", "their's", "his"],
        answerIndex: 1,
        fullSentence: "The cafe changed its menu last month.",
        explanation:
          "Cansız/kurum tekil sahiplik için kesmesiz “its” kullanılır.",
      },
      {
        id: "a1-02-ex3",
        type: "contrast",
        situationTr: "Elinde tuttuğun birkaç fotoğrafı arkadaşına gösteriyorsun.",
        options: [
          "Look at these photos from our trip.",
          "Look at those photos from our trip.",
        ],
        answerIndex: 0,
        explanation:
          "Elindeki (yakındaki) çoğul nesneler için “these” kullanılır; “those” uzaktakiler içindir.",
      },
      {
        id: "a1-02-ex4",
        type: "order",
        promptTr: "“Onları yarın sabah bizimle tanıştıracak.” cümlesini kur.",
        chunks: ["He will", "introduce", "them", "to us", "tomorrow morning."],
        correctSentence: "He will introduce them to us tomorrow morning.",
        explanation:
          "Fiilden hemen sonra nesne zamiri (“them”), edattan sonra yine nesne zamiri (“to us”) gelir.",
      },
      {
        id: "a1-02-ex5",
        type: "error-fix",
        promptTr: "Cümledeki zamir hatasını bul ve düzelt.",
        tokens: ["Can", "you", "give", "she", "the", "receipt?"],
        errorIndex: 3,
        fixes: ["her", "hers", "herself"],
        correctFixIndex: 0,
        correctSentence: "Can you give her the receipt?",
        explanation:
          "“Give” fiilinden sonra özne zamiri “she” değil nesne zamiri “her” gelir.",
      },
      {
        id: "a1-02-ex6",
        type: "cloze",
        promptTr: "Doğru iyelik yapısını seç.",
        sentence: "___ car is parked right in front of the gate.",
        options: ["Murat", "Murats", "Murat's", "Of Murat"],
        answerIndex: 2,
        fullSentence: "Murat's car is parked right in front of the gate.",
        explanation:
          "Kişi sahipliğinde ismin sonuna ’s eklenir: “Murat's car”.",
      },
      {
        id: "a1-02-ex7",
        type: "error-fix",
        promptTr: "İşaret sıfatındaki uyum hatasını düzelt.",
        tokens: ["That", "apples", "look", "fresh", "and", "crisp."],
        errorIndex: 0,
        fixes: ["Those", "This", "These are"],
        correctFixIndex: 0,
        correctSentence: "Those apples look fresh and crisp.",
        explanation:
          "“Apples” çoğuldur; uzak çoğul için “That” yerine “Those” kullanılır.",
      },
    ],
  },
  {
    id: "a1-03",
    order: 3,
    level: "A1",
    title: "İsimler, a / an / the ve There is / There are",
    subtitle: "Sayılabilen–sayılamayan isimler ve Türkçede olmayan artikel mantığı",
    estimatedMinutes: 6,
    tags: ["articles", "a an the", "countable", "uncountable", "there is"],
    coreRule:
      "Tekil ve sayılabilen bir isim İngilizcede neredeyse hiçbir zaman çıplak bırakılmaz: ilk kez veya herhangi bir taneden söz ediyorsan “a / an”, dinleyenin bildiği belirli bir şeyden söz ediyorsan “the” gelir.",
    turkishBridge: {
      summary:
        "Türkçede “Doktorum” veya “Kahve severim” derken artikel yoktur. İngilizcede tekil meslek ve nesnelerde “a/an” zorunludur; genel çoğul ve sayılamayan isimlerde ise artikel konmaz.",
      turkishLogic: "“Ben doktorum.” / “Müzik severim.” / “Masada elma var.”",
      englishLogic:
        "“I'm a doctor.” / “I like music.” (the yok!) / “There is an apple on the table.”",
      keyTakeaway:
        "a/an harfe değil SESE bakar (an hour, a university). Sayılamayan isimler (information, advice, luggage) çoğul -s almaz.",
    },
    formulas: [
      {
        label: "a / an (Belirsiz Tekil)",
        slots: [
          { role: "Ünsüz ses", text: "a book / a university", emphasis: true },
          { role: "Ünlü ses", text: "an apple / an hour", emphasis: true },
        ],
        exampleEn: "It takes an hour to drive to the airport.",
        exampleTr: "Havalimanına arabayla gitmek bir saat sürer.",
      },
      {
        label: "the (Belirli)",
        slots: [
          { role: "Bilinen / Tek", text: "the sun / the manager", emphasis: true },
          { role: "2. bahis", text: "a cafe → the cafe", emphasis: true },
        ],
        exampleEn: "Could you close the window behind you?",
        exampleTr: "Arkandaki pencereyi kapatabilir misin?",
      },
      {
        label: "There is / There are",
        slots: [
          { role: "Tekil / Sayılamayan", text: "There is", emphasis: true },
          { role: "Çoğul", text: "There are", emphasis: true },
          { role: "Yer", text: "a pharmacy / two parks nearby" },
        ],
        exampleEn: "There are three pharmacies on this street.",
        exampleTr: "Bu caddede üç eczane var.",
      },
    ],
    examples: [
      {
        en: "She is an engineer at a clean-energy company.",
        tr: "Temiz enerji şirketinde mühendis.",
        highlight: "an engineer",
        context: "Meslek",
        note: "Meslek söylerken “a / an” asla atılmaz.",
      },
      {
        en: "We waited for half an hour at the station.",
        tr: "İstasyonda yarım saat bekledik.",
        highlight: "an hour",
        context: "Ses kuralı",
        note: "“Hour” kelimesinde h okunmaz, ünlü sesle başlar → an hour.",
      },
      {
        en: "He studies at a university near the coast.",
        tr: "Sahile yakın bir üniversitede okuyor.",
        highlight: "a university",
        context: "Ses kuralı",
        note: "“University” /yu/ ünsüz sesiyle başlar → a university.",
      },
      {
        en: "I bought a coat yesterday. The coat is waterproof.",
        tr: "Dün bir palto aldım. Palto su geçirmez.",
        highlight: "a coat ... The coat",
        context: "1. vs 2. bahis",
      },
      {
        en: "Can you give me some advice about the interview?",
        tr: "Mülakat hakkında bana biraz tavsiye verebilir misin?",
        highlight: "some advice",
        context: "Sayılamayan",
        note: "“Advice” sayılamaz: “an advice” veya “advices” denmez.",
      },
      {
        en: "There is fresh bread in the paper bag.",
        tr: "Kâğıt torbada taze ekmek var.",
        highlight: "There is fresh bread",
        context: "Varlık",
      },
      {
        en: "Children learn languages surprisingly quickly.",
        tr: "Çocuklar dilleri şaşırtıcı derecede hızlı öğrenir.",
        highlight: "Children",
        context: "Genel anlam",
        note: "Genel çoğullarda “The children” değil, sıfır artikel kullanılır.",
      },
      {
        en: "The information on the website is up to date.",
        tr: "Web sitesindeki bilgi güncel.",
        highlight: "The information ... is",
        context: "Sayılamayan",
      },
    ],
    minimalPairs: [
      {
        title: "a (herhangi biri) vs. the (ikimizin de bildiği)",
        leftEn: "Let's watch a movie tonight.",
        leftTr: "Bu akşam bir film izleyelim. (Henüz seçilmedi)",
        rightEn: "Let's watch the movie you recommended.",
        rightTr: "Önerdiğin o filmi izleyelim. (Belirli film)",
        difference:
          "Dinleyici hangi nesneden söz ettiğini biliyorsa “the”, bilmiyorsa “a/an” seçilir.",
      },
      {
        title: "Sıfır artikel (genel) vs. the (özel)",
        leftEn: "Coffee keeps me awake at night.",
        leftTr: "Kahve gece beni uyanık tutar. (Genel olarak kahve)",
        rightEn: "The coffee in this cup is too bitter.",
        rightTr: "Bu fincandaki kahve çok acı. (Belirli kahve)",
        difference:
          "Genel kavramlarda (coffee, music, life) “the” gelmez; belirli bir örnekte “the” gerekir.",
      },
    ],
    traps: [
      {
        wrong: "She gave me a very good advice.",
        right: "She gave me very good advice.",
        tr: "Bana çok iyi bir tavsiye verdi.",
        why: "“Advice, information, furniture, luggage” İngilizcede sayılamaz; “a/an” ve çoğul “-s” almaz. Tekil belirtmek için “a piece of advice” denir.",
      },
      {
        wrong: "Have a good pharmacy near here?",
        right: "Is there a good pharmacy near here?",
        tr: "Buralarda iyi bir eczane var mı?",
        why: "Bir yerde bir şeyin varlığını sorarken “have” değil “Is there / Are there” kullanılır.",
      },
      {
        wrong: "I love the music and the sports.",
        right: "I love music and sports.",
        tr: "Müziği ve sporu severim.",
        why: "Genel sevgi/ilgi cümlelerinde kavramların önüne “the” konmaz.",
      },
    ],
    exercises: [
      {
        id: "a1-03-ex1",
        type: "cloze",
        promptTr: "İlk okunuş sesine dikkat ederek doğru artikeli seç.",
        sentence: "He is ___ honest person who always keeps his word.",
        options: ["a", "an", "the", "— (gerekmez)"],
        answerIndex: 1,
        fullSentence: "He is an honest person who always keeps his word.",
        explanation:
          "“Honest” kelimesinde h sessizdir ve ünlü sesle (/ɒ/) başlar; bu yüzden “an” gelir.",
      },
      {
        id: "a1-03-ex2",
        type: "cloze",
        promptTr: "Sayılamayan isim kuralına göre doğru seçeneği bul.",
        sentence: "There ___ a lot of useful information in that brochure.",
        options: ["are", "is", "have", "were many"],
        answerIndex: 1,
        fullSentence: "There is a lot of useful information in that brochure.",
        explanation:
          "“Information” sayılamayan isimdir ve her zaman tekil fiil (“There is”) alır.",
      },
      {
        id: "a1-03-ex3",
        type: "contrast",
        situationTr: "Genel olarak kedilerin bağımsız hayvanlar olduğunu söylüyorsun.",
        options: [
          "The cats are independent animals.",
          "Cats are independent animals.",
        ],
        answerIndex: 1,
        explanation:
          "Tüm kedileri kapsayan genel ifadelerde çoğul ismin önüne “the” getirilmez.",
      },
      {
        id: "a1-03-ex4",
        type: "order",
        promptTr: "“Masada iki tane temiz fincan var.” cümlesini kur.",
        chunks: ["There are", "two clean cups", "on", "the table."],
        correctSentence: "There are two clean cups on the table.",
        explanation:
          "Çoğul varlık anlatırken “There are” + sayı/sıfat + isim + yer öbeği sırası izlenir.",
      },
      {
        id: "a1-03-ex5",
        type: "error-fix",
        promptTr: "Sayılamayan isimdeki hatayı bul ve düzelt.",
        tokens: ["We", "bought", "some", "new", "furnitures", "yesterday."],
        errorIndex: 4,
        fixes: ["furniture", "a furniture", "the furnitures"],
        correctFixIndex: 0,
        correctSentence: "We bought some new furniture yesterday.",
        explanation:
          "“Furniture” (mobilya) İngilizcede sayılamayan topluluk ismidir; çoğul -s almaz.",
      },
      {
        id: "a1-03-ex6",
        type: "cloze",
        promptTr: "İlk kez bahsedilen vs. belirlenen nesne ayrımını uygula.",
        sentence: "I adopted a puppy last week. ___ puppy already knows its name.",
        options: ["A", "An", "The", "— (gerekmez)"],
        answerIndex: 2,
        fullSentence:
          "I adopted a puppy last week. The puppy already knows its name.",
        explanation:
          "İkinci cümlede artık hangi köpek yavrusundan bahsedildiği belli olduğu için “The” kullanılır.",
      },
      {
        id: "a1-03-ex7",
        type: "error-fix",
        promptTr: "Meslek cümlesindeki eksikliği düzelt.",
        tokens: ["My", "cousin", "is", "dentist", "in", "Izmir."],
        errorIndex: 3,
        fixes: ["a dentist", "the dentist", "dentists"],
        correctFixIndex: 0,
        correctSentence: "My cousin is a dentist in Izmir.",
        explanation:
          "Tekil meslek isimleri İngilizcede “a / an” olmadan kullanılmaz.",
      },
    ],
  },
  {
    id: "a1-04",
    order: 4,
    level: "A1",
    title: "Present Simple (Geniş Zaman)",
    subtitle: "Rutinler, genel gerçekler, -s takısı ve do / does mekanizması",
    estimatedMinutes: 6,
    tags: ["present simple", "do does", "geniş zaman", "sıklık zarfları"],
    coreRule:
      "Alışkanlıklar, düzenli tekrarlanan işler, tarifeler ve değişmez gerçekler Present Simple ile kurulur. Olumlu cümlede he/she/it fiile -s/-es alır; olumsuz ve soruda bu ek yardımcı fiil “does”a geçer, ana fiil yalın kalır.",
    turkishBridge: {
      summary:
        "Türkçede “Kahve içerim / İçer misin?” derken her şey fiilin sonuna eklenir. İngilizcede olumlu cümlede yardımcı fiil görünmez ama soru ve olumsuzda mutlaka “do / does” sahneye çıkar.",
      turkishLogic: "O kahve içmez. / O burada mı çalışıyor?",
      englishLogic:
        "He doesn't drink coffee. / Does he work here? (does zaten -s'yi taşıdığı için “works” olmaz!)",
      keyTakeaway:
        "Sıklık zarfları (always, usually, often, never) ana fiilden ÖNCE, “to be” fiilinden SONRA gelir: “She always arrives early” ama “She is always early.”",
    },
    formulas: [
      {
        label: "Olumlu",
        slots: [
          { role: "I/You/We/They", text: "work / study" },
          { role: "He/She/It", text: "works / studies", emphasis: true },
        ],
        exampleEn: "The bakery opens at six every morning.",
        exampleTr: "Fırın her sabah altıda açılır.",
      },
      {
        label: "Olumsuz",
        slots: [
          { role: "Özne", text: "I / She" },
          { role: "Yardımcı", text: "don't / doesn't", emphasis: true },
          { role: "Yalın Fiil", text: "eat / like" },
        ],
        exampleEn: "He doesn't drink tea after dinner.",
        exampleTr: "Akşam yemeğinden sonra çay içmez.",
      },
      {
        label: "Soru",
        slots: [
          { role: "Yardımcı", text: "Do / Does", emphasis: true },
          { role: "Özne", text: "you / the bus" },
          { role: "Yalın Fiil", text: "stop here?" },
        ],
        exampleEn: "Does this bus stop near the hospital?",
        exampleTr: "Bu otobüs hastanenin yakınında duruyor mu?",
      },
    ],
    examples: [
      {
        en: "Water boils at one hundred degrees Celsius.",
        tr: "Su yüz santigrat derecede kaynar.",
        highlight: "boils",
        context: "Genel gerçek",
      },
      {
        en: "I usually check my emails before breakfast.",
        tr: "Genellikle kahvaltıdan önce e-postalarımı kontrol ederim.",
        highlight: "usually check",
        context: "Rutin",
        note: "Sıklık zarfı “usually” ana fiil “check”ten önce gelir.",
      },
      {
        en: "She never complains about long shifts.",
        tr: "Uzun vardiyalardan asla şikâyet etmez.",
        highlight: "never complains",
        context: "Sıklık zarfı",
        note: "“Never” tek başına olumsuz anlam verir; “doesn't never” denmez.",
      },
      {
        en: "The ferry departs at 8:15 every weekday.",
        tr: "Vapur hafta içi her gün 08.15'te kalkar.",
        highlight: "departs",
        context: "Tarife",
      },
      {
        en: "We don't watch much television during the week.",
        tr: "Hafta içi pek televizyon izlemeyiz.",
        highlight: "don't watch",
        context: "Olumsuz",
      },
      {
        en: "Does your sister speak French as well?",
        tr: "Kız kardeşin Fransızca da konuşuyor mu?",
        highlight: "Does ... speak",
        context: "Soru",
      },
      {
        en: "How often do you visit your grandparents?",
        tr: "Büyükanne ve büyükbabanı ne sıklıkla ziyaret edersin?",
        highlight: "do you visit",
        context: "Soru",
      },
      {
        en: "He is rarely late for an appointment.",
        tr: "Bir randevuya nadiren geç kalır.",
        highlight: "is rarely",
        context: "To be + zarf",
        note: "“To be” varsa sıklık zarfı fiilden sonra gelir.",
      },
    ],
    minimalPairs: [
      {
        title: "Ana fiil vs. To be ile sıklık zarfı yeri",
        leftEn: "She often reads on the train.",
        leftTr: "Trende sık sık kitap okur.",
        rightEn: "She is often tired on Fridays.",
        rightTr: "Cumaları sık sık yorgun olur.",
        difference:
          "Zarf, normal fiilden önce (“often reads”), “am/is/are”dan ise sonra (“is often”) yerleşir.",
      },
      {
        title: "Do (genel eylem sorusu) vs. Is (durum sorusu)",
        leftEn: "Do you work on Saturdays?",
        leftTr: "Cumartesileri çalışır mısın?",
        rightEn: "Are you free on Saturdays?",
        rightTr: "Cumartesileri müsait misin?",
        difference:
          "Cümlede eylem fiili (work) varsa “Do/Does”, sıfat (free) varsa “Am/Is/Are” soruyu başlatır.",
      },
    ],
    traps: [
      {
        wrong: "Does she likes Italian food?",
        right: "Does she like Italian food?",
        tr: "İtalyan yemeklerini sever mi?",
        why: "“-s” takısını “Does” zaten üzerine aldı; ana fiil yalın (like) kalır.",
      },
      {
        wrong: "He doesn't never eat fast food.",
        right: "He never eats fast food.",
        tr: "Asla fast food yemez.",
        why: "İngilizcede tek cümlede çift olumsuzluk yapılmaz; “never” olumlu fiille kullanılır.",
      },
      {
        wrong: "Always I wake up at seven.",
        right: "I always wake up at seven.",
        tr: "Her zaman yedide uyanırım.",
        why: "“Always” cümle başında değil, özne ile ana fiilin arasında durur.",
      },
    ],
    exercises: [
      {
        id: "a1-04-ex1",
        type: "cloze",
        promptTr: "3. tekil şahıs olumsuz cümleyi doğru tamamla.",
        sentence: "This app ___ require an internet connection.",
        options: ["don't", "doesn't", "isn't", "no"],
        answerIndex: 1,
        fullSentence: "This app doesn't require an internet connection.",
        explanation:
          "“This app” tekil (it) ve “require” ana fiil olduğu için “doesn't” kullanılır.",
      },
      {
        id: "a1-04-ex2",
        type: "cloze",
        promptTr: "Olumlu geniş zamanda doğru fiil biçimini seç.",
        sentence: "My father ___ the morning news with a cup of tea.",
        options: ["watch", "watches", "watching", "is watch"],
        answerIndex: 1,
        fullSentence: "My father watches the morning news with a cup of tea.",
        explanation:
          "He/she/it öznesinde -ch ile biten fiiller -es alır: watch → watches.",
      },
      {
        id: "a1-04-ex3",
        type: "contrast",
        situationTr: "“O toplantılara nadiren geç kalır” demek istiyorsun.",
        options: [
          "He rarely is late for meetings.",
          "He is rarely late for meetings.",
        ],
        answerIndex: 1,
        explanation:
          "Sıklık zarfları (always, often, rarely) “to be” fiilinden sonra gelir.",
      },
      {
        id: "a1-04-ex4",
        type: "order",
        promptTr: "“Ofise genellikle nasıl gidersin?” sorusunu kur.",
        chunks: ["How", "do you", "usually", "get to", "the office?"],
        correctSentence: "How do you usually get to the office?",
        explanation:
          "Soru kelimesi + do/does + özne + sıklık zarfı + yalın fiil.",
      },
      {
        id: "a1-04-ex5",
        type: "error-fix",
        promptTr: "Soru cümlesindeki fazla eki bul ve düzelt.",
        tokens: ["Does", "your", "brother", "lives", "near", "here?"],
        errorIndex: 3,
        fixes: ["live", "living", "is live"],
        correctFixIndex: 0,
        correctSentence: "Does your brother live near here?",
        explanation:
          "“Does” yardımcı fiili varken ana fiil -s takısı almaz; yalın “live” kullanılır.",
      },
      {
        id: "a1-04-ex6",
        type: "order",
        promptTr: "“Müze pazartesi günleri açılmaz.” cümlesini kur.",
        chunks: ["The museum", "doesn't", "open", "on Mondays."],
        correctSentence: "The museum doesn't open on Mondays.",
        explanation:
          "Tekil özne + doesn't + yalın fiil + zaman ifadesi.",
      },
      {
        id: "a1-04-ex7",
        type: "error-fix",
        promptTr: "Çift olumsuzluk hatasını düzelt.",
        tokens: ["She", "doesn't", "never", "forgets", "a", "birthday."],
        errorIndex: 1,
        fixes: ["(kaldır)", "don't", "isn't"],
        correctFixIndex: 0,
        correctSentence: "She never forgets a birthday.",
        explanation:
          "“Never” zaten olumsuz anlam taşır; “doesn't” kaldırılır ve fiil “forgets” olarak kalır.",
      },
    ],
  },
  {
    id: "a1-05",
    order: 5,
    level: "A1",
    title: "Temel Edatlar (in / on / at), Miktarlar ve Emir Kipi",
    subtitle: "Uzam–zaman üçgeni, some / any / much / many ve net talimatlar",
    estimatedMinutes: 6,
    tags: ["in on at", "some any", "much many", "imperatives", "edatlar"],
    coreRule:
      "İngilizcede “-de/-da” için tek ek yerine üç net ölçek vardır: at (tam nokta/saat), on (yüzey/gün), in (kapalı alan/ay–yıl). Miktarlarda olumlu cümlede “some”, soru ve olumsuzda “any” temel çizgidir.",
    turkishBridge: {
      summary:
        "Türkçede “saat 5'te, pazartesi günü, mayısta, masada, odada” hepsi “-de/-da” ile çözülür. İngilizcede bunları boyuta göre ayırman gerekir: nokta (at) → çizgi/yüzey (on) → hacim/çerçeve (in).",
      turkishLogic: "Saat 7'de · Salı günü · Ekimde · Masada · İstanbul'da",
      englishLogic: "at 7:00 · on Tuesday · in October · on the table · in Istanbul",
      keyTakeaway:
        "Zaman üçgenini ezberle: AT (saat, night, the weekend) < ON (gün, tarih) < IN (ay, mevsim, yıl, sabah/akşam).",
    },
    formulas: [
      {
        label: "Zaman & Yer Üçgeni",
        slots: [
          { role: "AT (Nokta)", text: "at 8:30 · at the door", emphasis: true },
          { role: "ON (Yüzey/Gün)", text: "on Monday · on the desk", emphasis: true },
          { role: "IN (Alan/Dönem)", text: "in July · in the box", emphasis: true },
        ],
        exampleEn: "The workshop starts at 9:30 on Friday in Hall B.",
        exampleTr: "Atölye cuma günü saat 09.30'da B Salonu'nda başlıyor.",
      },
      {
        label: "some / any & much / many",
        slots: [
          { role: "Olumlu / Teklif", text: "some", emphasis: true },
          { role: "Olumsuz / Soru", text: "any", emphasis: true },
          { role: "Sayılabilir / Sayılamaz", text: "many / much", emphasis: true },
        ],
        exampleEn: "We don't have much time, and there aren't many seats left.",
        exampleTr: "Çok vaktimiz yok ve pek fazla boş koltuk kalmadı.",
      },
      {
        label: "Emir Kipi (Imperative)",
        slots: [
          { role: "Olumlu", text: "Turn left / Please sit down", emphasis: true },
          { role: "Olumsuz", text: "Don't forget / Never touch", emphasis: true },
        ],
        exampleEn: "Please keep your boarding pass ready at the gate.",
        exampleTr: "Lütfen kapıda biniş kartınızı hazır bulundurun.",
      },
    ],
    examples: [
      {
        en: "Let's meet at the main entrance at six o'clock.",
        tr: "Saat altıda ana girişte buluşalım.",
        highlight: "at the main entrance at six o'clock",
        context: "AT (nokta & saat)",
      },
      {
        en: "Her birthday is on the fourteenth of May.",
        tr: "Doğum günü 14 Mayıs'ta.",
        highlight: "on the fourteenth",
        context: "ON (tarih)",
        note: "Belirli bir gün/tarih geçtiğinde ay adı olsa bile “on” kullanılır.",
      },
      {
        en: "It rarely snows in Izmir in winter.",
        tr: "İzmir'de kışın nadiren kar yağar.",
        highlight: "in Izmir in winter",
        context: "IN (şehir & mevsim)",
      },
      {
        en: "Would you like some water or coffee?",
        tr: "Biraz su veya kahve ister misiniz?",
        highlight: "some water",
        context: "Nazik teklif",
        note: "Soru cümlesi olsa bile ikram ve ricalarda “any” değil “some” kullanılır.",
      },
      {
        en: "Are there any emails from the client yet?",
        tr: "Müşteriden henüz hiç e-posta geldi mi?",
        highlight: "any emails",
        context: "Soru",
      },
      {
        en: "How much luggage can we bring on the flight?",
        tr: "Uçuşa ne kadar bagaj getirebiliriz?",
        highlight: "How much luggage",
        context: "Sayılamayan",
      },
      {
        en: "How many people work in your department?",
        tr: "Bölümünde kaç kişi çalışıyor?",
        highlight: "How many people",
        context: "Sayılabilen",
      },
      {
        en: "Don't leave your laptop unattended in the lounge.",
        tr: "Dizüstü bilgisayarını bekleme salonunda başıboş bırakma.",
        highlight: "Don't leave",
        context: "Emir kipi",
      },
    ],
    minimalPairs: [
      {
        title: "in May (ay) vs. on May 10th (belirli gün)",
        leftEn: "The conference takes place in May.",
        leftTr: "Konferans mayıs ayında gerçekleşiyor.",
        rightEn: "The conference starts on May 10th.",
        rightTr: "Konferans 10 Mayıs'ta başlıyor.",
        difference:
          "Tek başına ay/yıl → “in”; işin içine gün/tarih girince → “on”.",
      },
      {
        title: "any (gerçek soru) vs. some (nazik teklif)",
        leftEn: "Do we have any milk left in the fridge?",
        leftTr: "Dolapta hiç süt kaldı mı? (Bilgi sorusu)",
        rightEn: "Would you like some milk in your tea?",
        rightTr: "Çayına biraz süt ister misin? (İkram)",
        difference:
          "İkram ve isteklerde “evet” cevabı beklendiği için “some” tercih edilir.",
      },
    ],
    traps: [
      {
        wrong: "See you in Monday morning.",
        right: "See you on Monday morning.",
        tr: "Pazartesi sabahı görüşürüz.",
        why: "“In the morning” doğrudur ama önüne gün adı (Monday) gelince tüm ifade “on” alır.",
      },
      {
        wrong: "How many money do we need?",
        right: "How much money do we need?",
        tr: "Ne kadar paraya ihtiyacımız var?",
        why: "“Money” (para) kavram olarak sayılamaz; “How much money” denir.",
      },
      {
        wrong: "Not forget to lock the back door.",
        right: "Don't forget to lock the back door.",
        tr: "Arka kapıyı kilitlemeyi unutma.",
        why: "Olumsuz emir cümlesi “Not” ile değil, her zaman “Don't + yalın fiil” ile kurulur.",
      },
    ],
    exercises: [
      {
        id: "a1-05-ex1",
        type: "cloze",
        promptTr: "Gün + günün bölümü için doğru edatı seç.",
        sentence: "Our flight arrives ___ Thursday evening.",
        options: ["in", "on", "at", "to"],
        answerIndex: 1,
        fullSentence: "Our flight arrives on Thursday evening.",
        explanation:
          "İçinde gün adı (Thursday) geçtiği için zaman ifadesi “on” alır.",
      },
      {
        id: "a1-05-ex2",
        type: "cloze",
        promptTr: "İkram sorusunda doğru miktar belirleyiciyi seç.",
        sentence: "Would you like ___ sugar in your coffee?",
        options: ["any", "many", "some", "a"],
        answerIndex: 2,
        fullSentence: "Would you like some sugar in your coffee?",
        explanation:
          "Nazik teklif ve ikram sorularında “any” yerine “some” kullanılır.",
      },
      {
        id: "a1-05-ex3",
        type: "contrast",
        situationTr: "Bir misafire bekleme odasındaki koltuk sayısını soruyorsun.",
        options: [
          "How much chairs are in the waiting room?",
          "How many chairs are in the waiting room?",
        ],
        answerIndex: 1,
        explanation:
          "“Chairs” sayılabilen çoğul bir isimdir; bu yüzden “How many” kullanılır.",
      },
      {
        id: "a1-05-ex4",
        type: "order",
        promptTr: "“Bu kapıyı açık bırakma, lütfen.” cümlesini kur.",
        chunks: ["Please", "don't", "leave", "this door", "open."],
        correctSentence: "Please don't leave this door open.",
        explanation:
          "Olumsuz emir kipi “don't + yalın fiil” ile kurulur; “please” başa veya sona gelebilir.",
      },
      {
        id: "a1-05-ex5",
        type: "error-fix",
        promptTr: "Zaman edatındaki hatayı bul ve düzelt.",
        tokens: ["The", "meeting", "starts", "in", "9:00", "sharp."],
        errorIndex: 3,
        fixes: ["at", "on", "for"],
        correctFixIndex: 0,
        correctSentence: "The meeting starts at 9:00 sharp.",
        explanation:
          "Tam saatler her zaman “at” edatıyla kullanılır.",
      },
      {
        id: "a1-05-ex6",
        type: "cloze",
        promptTr: "Olumsuz cümlede doğru miktar belirleyiciyi seç.",
        sentence: "There isn't ___ traffic on the bridge at this hour.",
        options: ["many", "some", "any", "few"],
        answerIndex: 2,
        fullSentence: "There isn't any traffic on the bridge at this hour.",
        explanation:
          "Olumsuz cümlede ve sayılamayan “traffic” ile “any” kullanılır.",
      },
      {
        id: "a1-05-ex7",
        type: "error-fix",
        promptTr: "Cümledeki sayılamayan isim/miktar hatasını düzelt.",
        tokens: ["She", "doesn't", "drink", "many", "coffee."],
        errorIndex: 3,
        fixes: ["much", "a", "few"],
        correctFixIndex: 0,
        correctSentence: "She doesn't drink much coffee.",
        explanation:
          "“Coffee” sıvı/sayılamayan isim olduğu için olumsuzda “many” değil “much” alır.",
      },
    ],
  },
];
