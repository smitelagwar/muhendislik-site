import type { GrammarUnit } from "./grammar-types";

export const GRAMMAR_UNITS_B2: readonly GrammarUnit[] = [
  {
    id: "b2-01",
    order: 16,
    level: "B2",
    title: "Past Perfect (Simple & Continuous) ve Hikâye Zamanları",
    subtitle: "“Geçmişin geçmişi” zaman çizgisi ve hikâyelerde olay sırası",
    estimatedMinutes: 7,
    tags: ["past perfect", "had done", "had been doing", "narrative tenses"],
    coreRule:
      "Geçmişte iki olaydan hangisinin DAHA ÖNCE gerçekleştiğini netleştirmek için önce olana Past Perfect (had + V3), sonra olana Past Simple (V2) verilir. Daha önceki olayın süresini veya arka plan yorgunluğunu vurgulamak için Past Perfect Continuous (had been + V-ing) kullanılır.",
    turkishBridge: {
      summary:
        "Türkçede “İstasyona vardığımda tren gitmişti” derken “-mişti” eki tam olarak Past Perfect'tir. Ancak iki olay zaten kronolojik sırayla anlatılıyorsa (önce kapıyı açtım, sonra içeri girdim) gereksiz yere Past Perfect kullanılmaz.",
      turkishLogic: "Biz vardığımızda film çoktan başlamıştı.",
      englishLogic:
        "By the time we arrived, the film had already started.",
      keyTakeaway:
        "Tek başına geçmiş olay = Past Simple. İkinci bir geçmiş andan DAHA ÖNCE olmuş olay = Past Perfect (had + V3).",
    },
    formulas: [
      {
        label: "Past Perfect Simple",
        slots: [
          { role: "Daha Önceki Olay", text: "had / hadn't + V3", emphasis: true },
          { role: "Bağlaç", text: "before / by the time / when" },
          { role: "Sonraki Olay", text: "Past Simple (V2)" },
        ],
        exampleEn: "She had already packed her suitcase before the taxi arrived.",
        exampleTr: "Taksi gelmeden önce valizini çoktan toplamıştı.",
      },
      {
        label: "Past Perfect Continuous",
        slots: [
          { role: "Süreç", text: "had been + V-ing", emphasis: true },
          { role: "Süre", text: "for two hours" },
          { role: "Kırılma Anı", text: "when + Past Simple" },
        ],
        exampleEn: "We had been waiting for forty minutes when the gate finally opened.",
        exampleTr: "Kapı sonunda açıldığında kırk dakikadır bekliyorduk.",
      },
    ],
    examples: [
      {
        en: "When I reached the counter, they had just sold the last loaf.",
        tr: "Tezgâha ulaştığımda son ekmeği az önce satmışlardı.",
        highlight: "had just sold",
        context: "Önceki olay",
      },
      {
        en: "He realized he had left his wallet on the kitchen counter.",
        tr: "Cüzdanını mutfak tezgâhında unuttuğunu fark etti.",
        highlight: "realized ... had left",
        context: "Fark ediş",
      },
      {
        en: "By the time the ambulance arrived, a neighbor had already helped him.",
        tr: "Ambulans ulaştığında bir komşu ona çoktan yardım etmişti.",
        highlight: "By the time ... had already helped",
        context: "By the time",
      },
      {
        en: "I had never seen snow before I moved to Erzurum.",
        tr: "Erzurum'a taşınmadan önce hiç kar görmemiştim.",
        highlight: "had never seen",
        context: "Deneyim",
      },
      {
        en: "Her clothes were soaked because she had been walking in the rain.",
        tr: "Yağmurda yürüdüğü için kıyafetleri sırılsıklam olmuştu.",
        highlight: "had been walking",
        context: "Geçmiş kanıt",
      },
      {
        en: "They had been negotiating for months before both sides signed the deal.",
        tr: "İki taraf anlaşmayı imzalamadan önce aylardır müzakere ediyorlardı.",
        highlight: "had been negotiating",
        context: "İş",
      },
      {
        en: "Had you checked the weather forecast before you set off?",
        tr: "Yola çıkmadan önce hava durumuna bakmış mıydın?",
        highlight: "Had you checked",
        context: "Soru",
      },
      {
        en: "Once the presentation ended, we realized how thoroughly they had prepared.",
        tr: "Sunum bittiğinde ne kadar kapsamlı hazırlandıklarını fark ettik.",
        highlight: "had prepared",
        context: "Hikâye akışı",
      },
    ],
    minimalPairs: [
      {
        title: "Past Simple + Past Simple vs. Past Simple + Past Perfect",
        leftEn: "When I got home, my roommate cooked dinner.",
        leftTr: "Eve gelince ev arkadaşım akşam yemeği pişirdi. (Ben geldikten sonra)",
        rightEn: "When I got home, my roommate had cooked dinner.",
        rightTr: "Eve geldiğimde ev arkadaşım yemeği pişirmişti. (Yemek hazırdı!)",
        difference:
          "“Had cooked” yemeğin ben eve varmadan önce tamamlandığını kesin olarak gösterir.",
      },
      {
        title: "had written (sayı/sonuç) vs. had been writing (süreç)",
        leftEn: "By midnight, she had written three full essays.",
        leftTr: "Gece yarısına kadar üç tam makale yazmıştı.",
        rightEn: "By midnight, she had been writing for six straight hours.",
        rightTr: "Gece yarısına gelindiğinde aralıksız altı saattir yazıyordu.",
        difference:
          "Sonuç miktarı Simple (“had written”), sürenin kendisi Continuous (“had been writing”) ister.",
      },
    ],
    traps: [
      {
        wrong: "By the time we got to the station, the train already left.",
        right: "By the time we got to the station, the train had already left.",
        tr: "İstasyona vardığımızda tren çoktan gitmişti.",
        why: "“By the time + Past Simple” kalıbı, daha önce tamamlanmış olan diğer olay için Past Perfect ister.",
      },
      {
        wrong: "Yesterday I had gone to the market and had bought fruit.",
        right: "Yesterday I went to the market and bought fruit.",
        tr: "Dün markete gittim ve meyve aldım.",
        why: "Sırayla yaşanan tekil geçmiş olaylarda gereksiz yere Past Perfect kullanılmaz; Past Simple yeterlidir.",
      },
    ],
    exercises: [
      {
        id: "b2-01-ex1",
        type: "cloze",
        promptTr: "Geçmişteki bir andan önce tamamlanmış olayı seç.",
        sentence: "She couldn't log in because she ___ her password twice.",
        options: ["changed", "had changed", "has changed", "was changing"],
        answerIndex: 1,
        fullSentence:
          "She couldn't log in because she had changed her password twice.",
        explanation:
          "Giriş yapamamasının nedeni daha önce şifreyi değiştirmiş olmasıdır → “had changed”.",
      },
      {
        id: "b2-01-ex2",
        type: "cloze",
        promptTr: "Geçmişteki yorgunluğun arka plan sürecini seç.",
        sentence: "His voice was hoarse because he ___ for three hours straight.",
        options: ["spoke", "had spoken", "had been speaking", "has been speaking"],
        answerIndex: 2,
        fullSentence:
          "His voice was hoarse because he had been speaking for three hours straight.",
        explanation:
          "Geçmişteki bir sonuca (“was hoarse”) yol açan kesintisiz süre (“for three hours”) Past Perfect Continuous ister.",
      },
      {
        id: "b2-01-ex3",
        type: "contrast",
        situationTr: "Ofise girdiğinde toplantı çoktan bitmişti; kimse kalmamıştı.",
        options: [
          "When I entered the office, the meeting ended.",
          "When I entered the office, the meeting had already ended.",
        ],
        answerIndex: 1,
        explanation:
          "“Had already ended” toplantının sen girmeden önce tamamlandığını netleştirir.",
      },
      {
        id: "b2-01-ex4",
        type: "order",
        promptTr: "“Biz stadyuma vardığımızda maç çoktan başlamıştı.” cümlesini kur.",
        chunks: ["By the time", "we reached", "the stadium,", "the match", "had already started."],
        correctSentence:
          "By the time we reached the stadium, the match had already started.",
        explanation:
          "By the time + Past Simple, özne + had already + V3.",
      },
      {
        id: "b2-01-ex5",
        type: "error-fix",
        promptTr: "Geçmişin geçmişindeki zaman hatasını düzelt.",
        tokens: ["I", "didn't", "recognize", "him", "because", "he", "has grown", "a beard."],
        errorIndex: 6,
        fixes: ["had grown", "grows", "is growing"],
        correctFixIndex: 0,
        correctSentence: "I didn't recognize him because he had grown a beard.",
        explanation:
          "Ana cümle geçmişte (“didn't recognize”) olduğu için ondan önceki eylem Present Perfect değil Past Perfect (“had grown”) olur.",
      },
      {
        id: "b2-01-ex6",
        type: "cloze",
        promptTr: "“Daha önce hiç” geçmiş deneyim kalıbını tamamla.",
        sentence: "Until that trip, we ___ such clear night skies.",
        options: ["have never seen", "had never seen", "never see", "weren't seeing"],
        answerIndex: 1,
        fullSentence: "Until that trip, we had never seen such clear night skies.",
        explanation:
          "“Until that trip” geçmişteki bir sınırı gösterdiği için “had never seen” kullanılır.",
      },
      {
        id: "b2-01-ex7",
        type: "error-fix",
        promptTr: "Past Perfect Continuous içindeki fiil biçimini düzelt.",
        tokens: ["They", "had", "been", "waited", "nearly", "an hour", "before", "the bus came."],
        errorIndex: 3,
        fixes: ["waiting", "wait", "to wait"],
        correctFixIndex: 0,
        correctSentence:
          "They had been waiting nearly an hour before the bus came.",
        explanation:
          "“Had been” ardından süreç anlatırken V-ing (“waiting”) gelir.",
      },
    ],
  },
  {
    id: "b2-02",
    order: 17,
    level: "B2",
    title: "İleri Gelecek Zamanlar: Future Continuous & Future Perfect",
    subtitle: "Gelecekte o an sürüyor olacak (will be doing) vs. tamamlanmış olacak (will have done)",
    estimatedMinutes: 6,
    tags: ["future continuous", "future perfect", "will be doing", "will have done", "by"],
    coreRule:
      "Gelecekte belirli bir noktaya kamera koyduğunda: o anda hâlâ süren bir eylem görüyorsan Future Continuous (will be + V-ing); o noktadan önce çoktan bitmiş bir sonuç görüyorsan Future Perfect (will have + V3) kullanırsın.",
    turkishBridge: {
      summary:
        "Türkçede “Yarın bu saatte uçuyor olacağım” = Future Continuous; “Cuma akşamına kadar raporu bitirmiş olacağım” = Future Perfect. İkisini ayıran en güçlü işaretçi “this time tomorrow” vs. “by Friday”dir.",
      turkishLogic: "Yarın bu saatte uçakta olacağım. ≠ Cumaya kadar bitirmiş olacağım.",
      englishLogic:
        "This time tomorrow I'll be flying. ≠ By Friday I'll have finished.",
      keyTakeaway:
        "At 8 PM tomorrow / This time next week → will be + V-ing | By 8 PM / By the end of the year → will have + V3.",
    },
    formulas: [
      {
        label: "Future Continuous (O An Sürecek)",
        slots: [
          { role: "Özne", text: "I / We" },
          { role: "Yapı", text: "will be + V-ing", emphasis: true },
          { role: "Belirli An", text: "at 10 AM tomorrow" },
        ],
        exampleEn: "Don't call at eight; we'll be having dinner with the guests.",
        exampleTr: "Sekizde arama; misafirlerle akşam yemeği yiyor olacağız.",
      },
      {
        label: "Future Perfect (O Ana Kadar Bitmiş)",
        slots: [
          { role: "Sınır", text: "By + zaman", emphasis: true },
          { role: "Özne", text: "they / she" },
          { role: "Yapı", text: "will have + V3", emphasis: true },
        ],
        exampleEn: "By the end of June, they will have completed the metro line.",
        exampleTr: "Haziran sonuna kadar metro hattını tamamlamış olacaklar.",
      },
    ],
    examples: [
      {
        en: "This time next week, I'll be sitting on a ferry to Bozcaada.",
        tr: "Gelecek hafta bu saatte Bozcaada vapurunda oturuyor olacağım.",
        highlight: "I'll be sitting",
        context: "Future Continuous",
      },
      {
        en: "Will you be using the projector during the afternoon session?",
        tr: "Öğleden sonraki oturumda projektörü kullanıyor olacak mısın?",
        highlight: "Will you be using",
        context: "Nazik plan sorusu",
        note: "Future Continuous birinin planını kibarca sormak için de kullanılır.",
      },
      {
        en: "By the time you wake up, I'll have already landed in Berlin.",
        tr: "Sen uyandığında ben çoktan Berlin'e inmiş olacağım.",
        highlight: "I'll have already landed",
        context: "Future Perfect",
      },
      {
        en: "By next October, she will have lived in Chicago for a decade.",
        tr: "Gelecek ekimde Şikago'da on yıl yaşamış olacak.",
        highlight: "will have lived",
        context: "Süre dönüm noktası",
      },
      {
        en: "Please don't wait up; I won't have finished the edits before midnight.",
        tr: "Lütfen beni bekleme; gece yarısından önce düzenlemeleri bitirmiş olmayacağım.",
        highlight: "won't have finished",
        context: "Olumsuz",
      },
      {
        en: "Between two and four, the team will be interviewing candidates.",
        tr: "İki ile dört arasında ekip adaylarla mülakat yapıyor olacak.",
        highlight: "will be interviewing",
        context: "Zaman aralığı",
      },
      {
        en: "By 2030, solar energy will have replaced a large share of coal.",
        tr: "2030'a gelindiğinde güneş enerjisi kömürün büyük payının yerini almış olacak.",
        highlight: "will have replaced",
        context: "Tahmin",
      },
      {
        en: "In ten minutes, we'll have been driving for five hours without a break.",
        tr: "On dakika sonra aralıksız beş saattir araba sürüyor olacağız.",
        highlight: "we'll have been driving",
        context: "Future Perfect Continuous",
      },
    ],
    minimalPairs: [
      {
        title: "At 9 PM (sürüyor olacak) vs. By 9 PM (bitmiş olacak)",
        leftEn: "At 9 PM, I'll be writing the summary.",
        leftTr: "Saat dokuzda özeti yazıyor olacağım. (Hâlâ ortasındayım)",
        rightEn: "By 9 PM, I'll have written the summary.",
        rightTr: "Saat dokuza kadar özeti yazmış olacağım. (Dokuzda hazır)",
        difference:
          "“At” tam o anın fotoğrafını (Continuous), “By” o saate kadar tamamlanmış işi (Perfect) verir.",
      },
      {
        title: "will you help (istek) vs. will you be passing (kibar bilgi)",
        leftEn: "Will you bring my jacket from the car?",
        leftTr: "Ceketimi arabadan getirir misin? (Doğrudan rica)",
        rightEn: "Will you be passing by the post office today?",
        rightTr: "Bugün postanenin önünden geçiyor olacak mısın? (Planını nazikçe soruyor)",
        difference:
          "Future Continuous sorusu baskı yapmadan karşı tarafın mevcut planını yoklar.",
      },
    ],
    traps: [
      {
        wrong: "By next week, I will finish all thirty grammar units.",
        right: "By next week, I will have finished all thirty grammar units.",
        tr: "Gelecek haftaya kadar otuz gramer ünitesinin hepsini bitirmiş olacağım.",
        why: "“By + gelecek zaman” sınırından önce tamamlanma vurgusu Future Perfect (“will have finished”) ister.",
      },
      {
        wrong: "By the time he will arrive, we'll have started.",
        right: "By the time he arrives, we'll have started.",
        tr: "O geldiğinde biz başlamış olacağız.",
        why: "“By the time” zaman bağlacıdır; içindeki fiil gelecek zaman (will) değil Present Simple (“arrives”) alır.",
      },
    ],
    exercises: [
      {
        id: "b2-02-ex1",
        type: "cloze",
        promptTr: "Gelecekteki belirli bir saatten önce tamamlanacak eylemi seç.",
        sentence: "By five o'clock, the courier ___ all the packages.",
        options: ["will deliver", "will have delivered", "will be delivering", "delivered"],
        answerIndex: 1,
        fullSentence:
          "By five o'clock, the courier will have delivered all the packages.",
        explanation:
          "“By five o'clock” (saat beşe kadar tamamlanmış) Future Perfect (“will have delivered”) ister.",
      },
      {
        id: "b2-02-ex2",
        type: "cloze",
        promptTr: "Yarın tam o saatte sürmekte olacak eylemi seç.",
        sentence: "This time tomorrow, we ___ over the Alps.",
        options: ["will fly", "will be flying", "will have flown", "flew"],
        answerIndex: 1,
        fullSentence: "This time tomorrow, we will be flying over the Alps.",
        explanation:
          "“This time tomorrow” gelecekte süren bir anı gösterdiği için Future Continuous (“will be flying”) kullanılır.",
      },
      {
        id: "b2-02-ex3",
        type: "contrast",
        situationTr: "Saat 18.00'de rapor henüz bitmemiş, yazmaya devam ediyor olacaksın.",
        options: [
          "At 6 PM, I'll have written the report.",
          "At 6 PM, I'll be writing the report.",
        ],
        answerIndex: 1,
        explanation:
          "Saat 18.00'de devam eden süreç “will be writing” ile ifade edilir.",
      },
      {
        id: "b2-02-ex4",
        type: "order",
        promptTr: "“Yıl sonuna kadar iki bin yeni kelime öğrenmiş olacağım.” cümlesini kur.",
        chunks: ["By the end of the year,", "I will have", "learned", "two thousand", "new words."],
        correctSentence:
          "By the end of the year, I will have learned two thousand new words.",
        explanation:
          "By + zaman sınırı, özne + will have + V3.",
      },
      {
        id: "b2-02-ex5",
        type: "error-fix",
        promptTr: "“By the time” yan cümlesindeki zaman hatasını düzelt.",
        tokens: ["By the time", "the guests", "will arrive,", "the table", "will be", "ready."],
        errorIndex: 2,
        fixes: ["arrive,", "arrived,", "will have arrived,"],
        correctFixIndex: 0,
        correctSentence:
          "By the time the guests arrive, the table will be ready.",
        explanation:
          "“By the time” yan cümlesinde “will” kullanılmaz; Present Simple (“arrive”) gelir.",
      },
      {
        id: "b2-02-ex6",
        type: "cloze",
        promptTr: "Karşı tarafın planını kibarca soran yapıyı seç.",
        sentence: "___ past the pharmacy on your way home?",
        options: ["Will you be driving", "Will you have driven", "Did you drive", "Are you driven"],
        answerIndex: 0,
        fullSentence:
          "Will you be driving past the pharmacy on your way home?",
        explanation:
          "Kibar ve dolaylı plan soruları Future Continuous (“Will you be + V-ing?”) ile kurulur.",
      },
      {
        id: "b2-02-ex7",
        type: "error-fix",
        promptTr: "Future Perfect yapısındaki fiil biçimini düzelt.",
        tokens: ["By", "Friday,", "we", "will", "have", "chose", "the final", "design."],
        errorIndex: 5,
        fixes: ["chosen", "choose", "choosing"],
        correctFixIndex: 0,
        correctSentence: "By Friday, we will have chosen the final design.",
        explanation:
          "Future Perfect’te “will have” sonrasında fiilin 3. hâli (choose → chosen) kullanılır.",
      },
    ],
  },
  {
    id: "b2-03",
    order: 18,
    level: "B2",
    title: "Third Conditional, Mixed Conditionals ve Wish / If Only",
    subtitle: "Geçmişe dair “keşke”ler, kaçan fırsatlar ve geçmiş→şimdi köprüleri",
    estimatedMinutes: 7,
    tags: ["third conditional", "mixed conditional", "wish", "if only", "pişmanlık"],
    coreRule:
      "Third Conditional geçmişte yaşanmış ama değiştirilemeyen durumları hayal eder (If + had V3 → would have V3). Mixed Conditional ise geçmişteki bir kararın BUGÜNKÜ sonucunu bağlar (If + had V3 → would V1 now). “Wish / If only” de zamanı bir basamak geri çeker: şimdiki dilek için Past Simple, geçmiş pişmanlık için Past Perfect kullanılır.",
    turkishBridge: {
      summary:
        "Türkçede “Keşke dün şemsiye alsaydım” ile “Keşke daha çok zamanım olsaydı” aynı “-seydi” ekini paylaşır. İngilizcede şimdiki dilek (I wish I knew) ile geçmiş pişmanlık (I wish I had known) keskin biçimde ayrılır.",
      turkishLogic: "Erken çıksaydık uçağı kaçırmazdık. / Keşke daha önce öğrenseydim.",
      englishLogic:
        "If we had left earlier, we wouldn't have missed the flight. / I wish I had learned earlier.",
      keyTakeaway:
        "Geçmiş koşul + geçmiş sonuç = If had V3 → would have V3 | Geçmiş koşul + BUGÜN sonuç = If had V3 → would V1 (now).",
    },
    formulas: [
      {
        label: "Third Conditional (Geçmiş → Geçmiş)",
        slots: [
          { role: "Koşul (Geçmiş)", text: "If + had + V3", emphasis: true },
          { role: "Sonuç (Geçmiş)", text: "would / could have + V3", emphasis: true },
        ],
        exampleEn: "If you had told me about the delay, I wouldn't have rushed.",
        exampleTr: "Gecikmeyi bana söyleseydin bu kadar acele etmezdim.",
      },
      {
        label: "Mixed Conditional (Geçmiş → Şimdi)",
        slots: [
          { role: "Geçmiş Karar", text: "If + had + V3", emphasis: true },
          { role: "Bugünkü Sonuç", text: "would + V1 (now)", emphasis: true },
        ],
        exampleEn: "If I had accepted that job in Berlin, I would live there now.",
        exampleTr: "Berlin'deki o işi kabul etseydim şu an orada yaşıyor olurdum.",
      },
      {
        label: "Wish / If only",
        slots: [
          { role: "Şimdiki Dilek", text: "I wish + Past Simple", emphasis: true },
          { role: "Geçmiş Pişmanlık", text: "I wish + had + V3", emphasis: true },
        ],
        exampleEn: "I wish I had backed up my files before the update.",
        exampleTr: "Keşke güncellemeden önce dosyalarımı yedekleseydim.",
      },
    ],
    examples: [
      {
        en: "If we had booked a week earlier, the tickets would have cost half as much.",
        tr: "Bir hafta önce rezervasyon yapsaydık biletler yarı fiyatına gelirdi.",
        highlight: "had booked ... would have cost",
        context: "Third Conditional",
      },
      {
        en: "She could have won the match if she hadn't injured her shoulder.",
        tr: "Omzunu sakatlamasaydı maçı kazanabilirdi.",
        highlight: "could have won ... hadn't injured",
        context: "Third (Olasılık)",
      },
      {
        en: "If he had studied medicine, he would be a surgeon today.",
        tr: "Tıp okusaydı bugün cerrah olurdu.",
        highlight: "had studied ... would be ... today",
        context: "Mixed Conditional",
      },
      {
        en: "If I weren't afraid of heights, I would have climbed that tower yesterday.",
        tr: "Yükseklik korkum olmasaydı dün o kuleye çıkardım.",
        highlight: "weren't ... would have climbed",
        context: "Mixed (Genel → Geçmiş)",
      },
      {
        en: "I wish I spoke Japanese fluently.",
        tr: "Keşke akıcı Japonca konuşabilseydim.",
        highlight: "wish I spoke",
        context: "Şimdiki dilek",
      },
      {
        en: "If only we had checked the opening hours before driving all this way!",
        tr: "Keşke bunca yolu gelmeden önce çalışma saatlerine baksaydık!",
        highlight: "If only we had checked",
        context: "Güçlü pişmanlık",
      },
      {
        en: "I wish my neighbors wouldn't play loud music after midnight.",
        tr: "Keşke komşularım gece yarısından sonra yüksek sesle müzik çalmasa.",
        highlight: "wish ... wouldn't play",
        context: "Rahatsızlık (wish + would)",
        note: "Başkasının değişmesini istediğin sinir bozucu alışkanlığı için “wish + would” kullanılır.",
      },
      {
        en: "If they hadn't spotted the bug in testing, the launch would have failed.",
        tr: "Testte hatayı fark etmeselerdi lansman başarısız olurdu.",
        highlight: "hadn't spotted ... would have failed",
        context: "İş",
      },
    ],
    minimalPairs: [
      {
        title: "I wish I knew (şimdi) vs. I wish I had known (geçmiş)",
        leftEn: "I wish I knew how to repair bicycles.",
        leftTr: "Keşke bisiklet tamir etmeyi bilseydim. (Şu an bilmiyorum)",
        rightEn: "I wish I had known you were in town last week.",
        rightTr: "Keşke geçen hafta şehirde olduğunu bilseydim. (Geçmişte bilmiyordum)",
        difference:
          "Şimdiki eksikliğe “Past Simple”, geçmişte olup bitmiş pişmanlığa “Past Perfect” gelir.",
      },
      {
        title: "Third (geçmiş sonuç) vs. Mixed (bugünkü sonuç)",
        leftEn: "If I had slept earlier, I wouldn't have missed breakfast.",
        leftTr: "Erken uyusaydım kahvaltıyı kaçırmazdım. (Sabah oldu bitti)",
        rightEn: "If I had slept earlier, I wouldn't be so tired right now.",
        rightTr: "Erken uyusaydım şu an bu kadar yorgun olmazdım. (Etkisi şu anda!)",
        difference:
          "Sonuç şu anki durumu etkiliyorsa “would have V3” yerine “would + V1 (now)” kullanılır.",
      },
    ],
    traps: [
      {
        wrong: "If I would have known, I would have helped you.",
        right: "If I had known, I would have helped you.",
        tr: "Bilseydim sana yardım ederdim.",
        why: "“If” yan cümlesinde asla “would have” kullanılmaz; “had + V3” kullanılır.",
      },
      {
        wrong: "I wish I didn't say that to her yesterday.",
        right: "I wish I hadn't said that to her yesterday.",
        tr: "Keşke dün ona bunu söylemeseydim.",
        why: "Geçmişteki bir pişmanlık (“yesterday”) için Past Simple değil Past Perfect (“hadn't said”) gerekir.",
      },
    ],
    exercises: [
      {
        id: "b2-03-ex1",
        type: "cloze",
        promptTr: "Third Conditional koşul bloğunu doğru tamamla.",
        sentence: "If you ___ the map earlier, we wouldn't have taken the wrong exit.",
        options: ["checked", "had checked", "would check", "would have checked"],
        answerIndex: 1,
        fullSentence:
          "If you had checked the map earlier, we wouldn't have taken the wrong exit.",
        explanation:
          "Sonuç “wouldn't have taken” olduğu için koşul bloğu Past Perfect (“had checked”) olmalıdır.",
      },
      {
        id: "b2-03-ex2",
        type: "cloze",
        promptTr: "Geçmiş kararın BUGÜNKÜ sonucunu (Mixed Conditional) seç.",
        sentence: "If she had saved more money in her twenties, she ___ debt-free today.",
        options: ["would have been", "would be", "will be", "was"],
        answerIndex: 1,
        fullSentence:
          "If she had saved more money in her twenties, she would be debt-free today.",
        explanation:
          "“Today” bugünkü sonucu gösterdiği için Mixed Conditional’da “would + V1” (“would be”) seçilir.",
      },
      {
        id: "b2-03-ex3",
        type: "contrast",
        situationTr: "Dün gece ceketini almadığın için üşüdün; geçmişe dair pişmansın.",
        options: [
          "I wish I brought my jacket last night.",
          "I wish I had brought my jacket last night.",
        ],
        answerIndex: 1,
        explanation:
          "Geçmiş pişmanlıklar her zaman “wish + Past Perfect” (“had brought”) ile kurulur.",
      },
      {
        id: "b2-03-ex4",
        type: "order",
        promptTr: "“Bana haber verseydin seni havaalanından alırdım.” cümlesini kur.",
        chunks: ["If you had", "let me know,", "I would have", "picked you up", "from the airport."],
        correctSentence:
          "If you had let me know, I would have picked you up from the airport.",
        explanation:
          "Third Conditional: If + had + V3, özne + would have + V3.",
      },
      {
        id: "b2-03-ex5",
        type: "error-fix",
        promptTr: "If bloğundaki yaygın “would have” hatasını düzelt.",
        tokens: ["If", "we", "would have left", "on time,", "we", "would have", "caught", "the ferry."],
        errorIndex: 2,
        fixes: ["had left", "left", "have left"],
        correctFixIndex: 0,
        correctSentence:
          "If we had left on time, we would have caught the ferry.",
        explanation:
          "“If” yan cümlesinde “would have” gelmez; Past Perfect (“had left”) kullanılır.",
      },
      {
        id: "b2-03-ex6",
        type: "cloze",
        promptTr: "Şu anki bir eksikliğe dair dilek cümlesini tamamla.",
        sentence: "I wish I ___ closer to a park so I could jog every morning.",
        options: ["live", "lived", "have lived", "will live"],
        answerIndex: 1,
        fullSentence:
          "I wish I lived closer to a park so I could jog every morning.",
        explanation:
          "Şimdiki zamana dair gerçekdışı dileklerde “wish + Past Simple” (“lived”) kullanılır.",
      },
      {
        id: "b2-03-ex7",
        type: "error-fix",
        promptTr: "Geçmiş pişmanlık cümlesindeki zaman hatasını düzelt.",
        tokens: ["If only", "I", "didn't forget", "to save", "the document", "before", "the crash!"],
        errorIndex: 2,
        fixes: ["hadn't forgotten", "don't forget", "wouldn't forget"],
        correctFixIndex: 0,
        correctSentence:
          "If only I hadn't forgotten to save the document before the crash!",
        explanation:
          "Geçmişte yaşanmış olaydaki pişmanlık “If only + Past Perfect” (“hadn't forgotten”) ister.",
      },
    ],
  },
  {
    id: "b2-04",
    order: 19,
    level: "B2",
    title: "Geçmişe Yönelik Kipler (Modals of Deduction & Regret)",
    subtitle: "must have, can't have, might have, should have ve needn't have ayrımı",
    estimatedMinutes: 7,
    tags: ["modals in the past", "must have", "should have", "can't have", "needn't have"],
    coreRule:
      "Bir modal fiilin arkasına “have + V3” eklendiğinde bakış geçmişe döner: kanıta dayalı güçlü çıkarım (must have done), imkânsızlık (can't have done), olasılık (might/could have done) ve eleştiri/pişmanlık (should have done).",
    turkishBridge: {
      summary:
        "Türkçedeki “-mış olmalı” (must have), “-mış olamaz” (can't have), “-malıydı ama yapmadı” (should have) ve “boşuna yaptı” (needn't have) ince anlamlarının tamamı bu tek kalıpla çözülür.",
      turkishLogic: "Işıklar kapalı; çoktan çıkmış olmalılar. / Onu aramalıydın!",
      englishLogic:
        "The lights are off; they must have left. / You should have called her!",
      keyTakeaway:
        "“Must have”in olumsuz çıkarımı “mustn't have” DEĞİL, “can't / couldn't have”dir!",
    },
    formulas: [
      {
        label: "Çıkarım Ölçeği (Geçmiş)",
        slots: [
          { role: "%95 Emin", text: "must have + V3", emphasis: true },
          { role: "Olası", text: "might / could have + V3", emphasis: true },
          { role: "İmkânsız", text: "can't / couldn't have + V3", emphasis: true },
        ],
        exampleEn: "She can't have missed the email; I sent it twice.",
        exampleTr: "E-postayı gözden kaçırmış olamaz; iki kez gönderdim.",
      },
      {
        label: "Pişmanlık & Gereksiz İş",
        slots: [
          { role: "Yapmalıydı", text: "should have + V3", emphasis: true },
          { role: "Boşuna yaptı", text: "needn't have + V3", emphasis: true },
        ],
        exampleEn: "You needn't have brought dessert; we already made two cakes.",
        exampleTr: "Boşuna tatlı getirmişsin; zaten iki pasta yapmıştık.",
      },
    ],
    examples: [
      {
        en: "The streets are wet—it must have rained while we were inside.",
        tr: "Sokaklar ıslak; biz içerideyken yağmur yağmış olmalı.",
        highlight: "must have rained",
        context: "Güçlü çıkarım",
      },
      {
        en: "He can't have written this report alone; it has forty pages of data.",
        tr: "Bu raporu tek başına yazmış olamaz; kırk sayfa veri var.",
        highlight: "can't have written",
        context: "İmkânsızlık",
      },
      {
        en: "Where's my scarf? I might have left it on the train.",
        tr: "Atkım nerede? Trende unutmuş olabilirim.",
        highlight: "might have left",
        context: "Olasılık",
      },
      {
        en: "We should have booked the table yesterday; now it's completely full.",
        tr: "Masayı dün ayırtmalıydık; şimdi tamamen dolu.",
        highlight: "should have booked",
        context: "Pişmanlık",
      },
      {
        en: "You shouldn't have spoken to him so harshly in front of everyone.",
        tr: "Herkesin önünde onunla bu kadar sert konuşmamalıydın.",
        highlight: "shouldn't have spoken",
        context: "Eleştiri",
      },
      {
        en: "You needn't have printed all the slides—everyone has a tablet.",
        tr: "Tüm slaytları boşuna yazdırmışsın; herkeste tablet var.",
        highlight: "needn't have printed",
        context: "Boşuna yapıldı",
      },
      {
        en: "It was a holiday, so I didn't need to set an alarm.",
        tr: "Tatildi, bu yüzden alarm kurmama gerek kalmadı (kurmadım).",
        highlight: "didn't need to set",
        context: "Yapılmadı",
      },
      {
        en: "They could have warned us about the road closure!",
        tr: "Yolun kapalı olduğu konusunda bizi uyarabilirlerdi!",
        highlight: "could have warned",
        context: "Sitem",
      },
    ],
    minimalPairs: [
      {
        title: "needn't have done (yaptı ama boşuna) vs. didn't need to do (gerek yoktu, yapmadı)",
        leftEn: "I needn't have bought milk—there were two cartons at home.",
        leftTr: "Boşuna süt almışım; evde iki kutu varmış. (Sütü aldı)",
        rightEn: "I didn't need to buy milk because I checked the fridge first.",
        rightTr: "Önce dolaba baktığım için süt almama gerek kalmadı. (Almadı)",
        difference:
          "Eylem gerçekleştiyse “needn't have + V3”, baştan gerek olmadığı için yapılmadıysa “didn't need to + V1”.",
      },
      {
        title: "must have (kesin öyle oldu) vs. should have (keşke öyle olsaydı)",
        leftEn: "She must have forgotten the meeting.",
        leftTr: "Toplantıyı unutmuş olmalı. (Tahmin/çıkarım)",
        rightEn: "She should have checked her calendar.",
        rightTr: "Takvimini kontrol etmeliydi. (Eleştiri/tavsiye)",
        difference:
          "“Must have” delile dayalı mantıksal çıkarımdır; “should have” doğru olanı yapmama eleştirisidir.",
      },
    ],
    traps: [
      {
        wrong: "He mustn't have seen us; he was looking the other way.",
        right: "He can't have seen us; he was looking the other way.",
        tr: "Bizi görmüş olamaz; diğer tarafa bakıyordu.",
        why: "Geçmişte bir şeyin imkânsız olduğunu söylerken “mustn't have” değil “can't / couldn't have” kullanılır.",
      },
      {
        wrong: "I should studied harder for the speaking test.",
        right: "I should have studied harder for the speaking test.",
        tr: "Konuşma sınavı için daha çok çalışmalıydım.",
        why: "Geçmişe yönelik modal yapılarda “have” asla atılmaz: “should + have + V3”.",
      },
    ],
    exercises: [
      {
        id: "b2-04-ex1",
        type: "cloze",
        promptTr: "Geçmişteki bir olayın imkânsızlığını ifade eden yapıyı seç.",
        sentence: "That ___ Selin at the cafe—she's been in Madrid all week.",
        options: ["mustn't have been", "can't have been", "shouldn't have been", "needn't have been"],
        answerIndex: 1,
        fullSentence:
          "That can't have been Selin at the cafe—she's been in Madrid all week.",
        explanation:
          "Bir şeyin geçmişte mümkün olmadığını (imkânsızlık çıkarımını) “can't have + V3” anlatır.",
      },
      {
        id: "b2-04-ex2",
        type: "cloze",
        promptTr: "Geçmişe dönük pişmanlık / eleştiri kalıbını seç.",
        sentence: "We ___ a raincoat; now we're completely soaked.",
        options: ["must have brought", "should have brought", "can't have brought", "needn't have brought"],
        answerIndex: 1,
        fullSentence:
          "We should have brought a raincoat; now we're completely soaked.",
        explanation:
          "Yapılması doğru olan ama yapılmamış eylemler için “should have + V3” kullanılır.",
      },
      {
        id: "b2-04-ex3",
        type: "contrast",
        situationTr:
          "Boşuna acele edip koştun, çünkü istasyona varınca trenin 30 dakika rötar yaptığını öğrendin.",
        options: [
          "I needn't have hurried; the train was delayed.",
          "I didn't need to hurry; I walked slowly.",
        ],
        answerIndex: 0,
        explanation:
          "Acele etme eylemi gerçekleşti ama gereksiz çıktı → “needn't have hurried”.",
      },
      {
        id: "b2-04-ex4",
        type: "order",
        promptTr: "“Gözlüğünü toplantı odasında unutmuş olmalısın.” cümlesini kur.",
        chunks: ["You", "must have", "left", "your glasses", "in the meeting room."],
        correctSentence: "You must have left your glasses in the meeting room.",
        explanation:
          "Güçlü geçmiş çıkarımı: özne + must have + V3 + nesne + yer.",
      },
      {
        id: "b2-04-ex5",
        type: "error-fix",
        promptTr: "Olumsuz geçmiş çıkarımındaki kip hatasını düzelt.",
        tokens: ["She", "mustn't have", "heard", "the knock", "with", "headphones", "on."],
        errorIndex: 1,
        fixes: ["can't have", "mustn't", "didn't have"],
        correctFixIndex: 0,
        correctSentence:
          "She can't have heard the knock with headphones on.",
        explanation:
          "İngilizcede olumsuz çıkarım “mustn't have” değil “can't have / couldn't have” ile kurulur.",
      },
      {
        id: "b2-04-ex6",
        type: "cloze",
        promptTr: "Emin olmadığın bir geçmiş olasılığını seç.",
        sentence: "He's twenty minutes late; he ___ stuck in bridge traffic.",
        options: ["might have gotten", "can't have gotten", "should have gotten", "needn't have gotten"],
        answerIndex: 0,
        fullSentence:
          "He's twenty minutes late; he might have gotten stuck in bridge traffic.",
        explanation:
          "Geçmişe dair olası bir neden “might / may / could have + V3” ile belirtilir.",
      },
      {
        id: "b2-04-ex7",
        type: "error-fix",
        promptTr: "Eksik yardımcı fiili ekle.",
        tokens: ["I", "should", "double-checked", "the departure", "gate", "earlier."],
        errorIndex: 1,
        fixes: ["should have", "must", "would"],
        correctFixIndex: 0,
        correctSentence:
          "I should have double-checked the departure gate earlier.",
        explanation:
          "Geçmiş pişmanlık için “should” ile V3 arasına mutlaka “have” girer.",
      },
    ],
  },
  {
    id: "b2-05",
    order: 20,
    level: "B2",
    title: "Reported Speech, Causatives ve Non-Defining Relatives",
    subtitle: "Dolaylı aktarım, başkasına yaptırma (have something done) ve ileri bağlaçlar",
    estimatedMinutes: 7,
    tags: ["reported speech", "causatives", "have something done", "non-defining", "despite although"],
    coreRule:
      "Başkasının sözünü geçmişte aktarırken zaman bir adım geri kayar ve aktarılan sorularda cümle DÜZ sıraya döner (“asked where I lived”). İşi başkasına yaptırdığında “have/get + nesne + V3” kullanılır. Virgüllü ek bilgi cümleciklerinde (non-defining) “that” KULLANILMAZ, “which / who” zorunludur.",
    turkishBridge: {
      summary:
        "Türkçede “Saçımı kestirdim” derken fiile “-tir” eki gelir. İngilizcede “I cut my hair” dersen kendin kesmiş sayılırsın; berbere kestirdiğini anlatmak için “I had my hair cut” demen gerekir!",
      turkishLogic: "Arabamı tamir ettirdim. / Yağmura rağmen yürüdük.",
      englishLogic:
        "I had my car repaired. / Despite the rain, we walked. (Although it rained, we walked.)",
      keyTakeaway:
        "Although / Even though + TAM CÜMLE | Despite / In spite of + İSİM veya V-ing! Aktarılan sorularda “do/did” atılır ve özne fiilden önce gelir.",
    },
    formulas: [
      {
        label: "Reported Questions (Düz Sıra!)",
        slots: [
          { role: "Giriş", text: "She asked me" },
          { role: "Bağlaç", text: "if / whether / where", emphasis: true },
          { role: "Düz Sıra", text: "I had seen it (did yok!)", emphasis: true },
        ],
        exampleEn: "He asked me where I had learned to speak so clearly.",
        exampleTr: "Bana bu kadar net konuşmayı nerede öğrendiğimi sordu.",
      },
      {
        label: "Causative (Ettirgen)",
        slots: [
          { role: "Özne", text: "I / We" },
          { role: "Have / Get", text: "had / got", emphasis: true },
          { role: "Nesne + V3", text: "the roof repaired", emphasis: true },
        ],
        exampleEn: "We're having the kitchen cabinets painted next week.",
        exampleTr: "Gelecek hafta mutfak dolaplarını boyatıyoruz.",
      },
      {
        label: "Although vs. Despite",
        slots: [
          { role: "Although + Cümle", text: "Although it was late...", emphasis: true },
          { role: "Despite + İsim/V-ing", text: "Despite the delay / being late...", emphasis: true },
        ],
        exampleEn: "Despite the heavy fog, the ferry crossed safely.",
        exampleTr: "Yoğun sise rağmen vapur güvenle karşıya geçti.",
      },
    ],
    examples: [
      {
        en: "She told me that she would review the draft by Friday.",
        tr: "Taslağı cumaya kadar inceleyeceğini söyledi.",
        highlight: "told me that she would review",
        context: "Reported Statement",
        note: "“Tell” arkasından kişi ister (told me); “say” kişi almaz (said that / said to me).",
      },
      {
        en: "The officer asked whether I was carrying any liquids.",
        tr: "Görevli yanımda herhangi bir sıvı taşıyıp taşımadığımı sordu.",
        highlight: "asked whether I was carrying",
        context: "Reported Question",
      },
      {
        en: "He denied leaking the confidential figures to the press.",
        tr: "Gizli rakamları basına sızdırdığını reddetti.",
        highlight: "denied leaking",
        context: "Reporting verb + V-ing",
      },
      {
        en: "I need to have my passport photo taken before Tuesday.",
        tr: "Salıdan önce pasaport fotoğrafımı çektirmem gerekiyor.",
        highlight: "have my passport photo taken",
        context: "Causative",
      },
      {
        en: "My sister, who lives in Zurich, is visiting us next month.",
        tr: "Zürih'te yaşayan kız kardeşim gelecek ay bizi ziyaret ediyor.",
        highlight: ", who lives in Zurich,",
        context: "Non-defining relative",
        note: "Virgüller arasındaki ek bilgi cümleciğinde “that” kullanılamaz.",
      },
      {
        en: "The flight was delayed by three hours, which ruined our connection.",
        tr: "Uçuş üç saat rötar yaptı, ki bu da aktarmamızı mahvetti.",
        highlight: ", which ruined",
        context: "Tüm cümleye atıf (, which)",
      },
      {
        en: "Although the instructions looked complex, the setup took five minutes.",
        tr: "Talimatlar karmaşık görünse de kurulum beş dakika sürdü.",
        highlight: "Although the instructions looked",
        context: "Although + cümle",
      },
      {
        en: "In spite of feeling exhausted, he finished the marathon.",
        tr: "Bitkin hissetmesine rağmen maratonu tamamladı.",
        highlight: "In spite of feeling",
        context: "In spite of + V-ing",
      },
    ],
    minimalPairs: [
      {
        title: "Kendin yapmak vs. Başkasına yaptırmak (Causative)",
        leftEn: "I fixed my laptop screen yesterday.",
        leftTr: "Dün dizüstü bilgisayarımın ekranını kendim tamir ettim.",
        rightEn: "I had my laptop screen fixed yesterday.",
        rightTr: "Dün dizüstü bilgisayarımın ekranını tamir ettirdim. (Serviste)",
        difference:
          "İşi bir uzmana/başkasına yaptırdığında “have/get + nesne + V3” şarttır.",
      },
      {
        title: "Despite (isim/V-ing) vs. Although (özne + fiil)",
        leftEn: "Despite the high price, the headphones sold out.",
        leftTr: "Yüksek fiyata rağmen kulaklıklar tükendi.",
        rightEn: "Although the price was high, the headphones sold out.",
        rightTr: "Fiyat yüksek olmasına rağmen kulaklıklar tükendi.",
        difference:
          "“Despite of” diye bir kalıp YOKTUR! Ya “Despite” ya da “In spite of” kullanılır.",
      },
    ],
    traps: [
      {
        wrong: "She asked me where did I buy my coat.",
        right: "She asked me where I had bought my coat.",
        tr: "Montumu nereden aldığımı sordu.",
        why: "Dolaylı soruda soru devrikliği (did I) kalkar; düz cümle sırası (“I had bought”) kullanılır.",
      },
      {
        wrong: "Despite of the rain, we enjoyed the hike.",
        right: "Despite the rain, we enjoyed the hike.",
        tr: "Yağmura rağmen yürüyüşten keyif aldık.",
        why: "“Despite” tek başına kullanılır, “of” almaz (“In spite of” ise of alır).",
      },
      {
        wrong: "Izmir, that is on the Aegean coast, has mild winters.",
        right: "Izmir, which is on the Aegean coast, has mild winters.",
        tr: "Ege kıyısındaki İzmir'in kışları ılımandır.",
        why: "Virgülle ayrılan non-defining cümleciklerde “that” kullanılamaz; “which” gerekir.",
      },
    ],
    exercises: [
      {
        id: "b2-05-ex1",
        type: "cloze",
        promptTr: "Dolaylı soruda doğru düz cümle sırasını seç.",
        sentence: "The receptionist asked me ___ for business or leisure.",
        options: [
          "was I traveling",
          "if I was traveling",
          "did I travel",
          "whether was I traveling",
        ],
        answerIndex: 1,
        fullSentence:
          "The receptionist asked me if I was traveling for business or leisure.",
        explanation:
          "Dolaylı evet/hayır sorusu “if / whether + özne + fiil” düz sırasıyla kurulur.",
      },
      {
        id: "b2-05-ex2",
        type: "cloze",
        promptTr: "Başkasına yaptırma (Causative) kalıbını tamamla.",
        sentence: "We're going to ___ the air conditioner serviced before summer.",
        options: ["make", "have", "do", "let"],
        answerIndex: 1,
        fullSentence:
          "We're going to have the air conditioner serviced before summer.",
        explanation:
          "“Have/get + nesne + V3” profesyonel bir hizmeti başkasına yaptırmayı ifade eder.",
      },
      {
        id: "b2-05-ex3",
        type: "contrast",
        situationTr: "“Geç kalmasına rağmen sunumu kusursuz yaptı” demek istiyorsun.",
        options: [
          "Despite arriving late, she delivered a flawless presentation.",
          "Although arriving late, she delivered a flawless presentation.",
        ],
        answerIndex: 0,
        explanation:
          "“Despite” ardından V-ing (“arriving”) alır; “Although” ise özne + çekimli fiil (“Although she arrived”) ister.",
      },
      {
        id: "b2-05-ex4",
        type: "order",
        promptTr: "“Gözlüğümü geçen hafta optikçide tamir ettirdim.” cümlesini kur.",
        chunks: ["I", "had", "my glasses", "repaired", "at the optical shop", "last week."],
        correctSentence: "I had my glasses repaired at the optical shop last week.",
        explanation:
          "Causative sırası: özne + had + nesne (“my glasses”) + V3 (“repaired”).",
      },
      {
        id: "b2-05-ex5",
        type: "error-fix",
        promptTr: "Virgüllü ek bilgi cümleciğindeki zamir hatasını düzelt.",
        tokens: ["My", "bicycle,", "that", "I bought", "in 2020,", "still rides", "like new."],
        errorIndex: 2,
        fixes: ["which", "who", "what"],
        correctFixIndex: 0,
        correctSentence:
          "My bicycle, which I bought in 2020, still rides like new.",
        explanation:
          "Virgülden sonra gelen non-defining relative clause içinde “that” kullanılamaz; “which” gerekir.",
      },
      {
        id: "b2-05-ex6",
        type: "cloze",
        promptTr: "“Say” vs. “Tell” ayrımına dikkat et.",
        sentence: "She ___ me not to worry about the minor typo.",
        options: ["said", "told", "spoke", "talked"],
        answerIndex: 1,
        fullSentence: "She told me not to worry about the minor typo.",
        explanation:
          "Doğrudan kişi nesnesi (“me”) + “to/not to V1” alan aktarım fiili “tell”dir.",
      },
      {
        id: "b2-05-ex7",
        type: "error-fix",
        promptTr: "“Despite” bağlacındaki yaygın hatayı düzelt.",
        tokens: ["Despite of", "the tight", "deadline,", "the team", "delivered", "on time."],
        errorIndex: 0,
        fixes: ["Despite", "Although", "Even though"],
        correctFixIndex: 0,
        correctSentence: "Despite the tight deadline, the team delivered on time.",
        explanation:
          "“Despite” edatı tek başına kullanılır; “of” yalnızca “In spite of” yapısında bulunur.",
      },
    ],
  },
];
