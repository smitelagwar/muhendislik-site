import type { GrammarUnit } from "./grammar-types";

export const GRAMMAR_UNITS_C1: readonly GrammarUnit[] = [
  {
    id: "c1-01",
    order: 21,
    level: "C1",
    title: "Negatif Devrik Yapılar (Negative Inversion)",
    subtitle: "Vurgu için yardımcı fiili öne alma: Not only did..., Never have I..., Rarely...",
    estimatedMinutes: 7,
    tags: ["inversion", "negative inversion", "not only", "never have I", "no sooner", "devrik"],
    coreRule:
      "Olumsuz veya kısıtlayıcı bir zarf öbeği (Never, Rarely, Seldom, Not only, Little, Hardly, No sooner, Under no circumstances, Only after...) vurgu için cümle başına taşındığında, hemen ardından SORU GİBİ devrik sıra gelir: Yardımcı fiil + Özne + Ana fiil.",
    turkishBridge: {
      summary:
        "Türkçede vurgu yapmak için sözcüğü fiilin hemen önüne getiririz (“Böyle bir manzarayı HAYATIMDA görmedim”). İngilizcede aynı dramatik vurguyu olumsuz zarfı cümlenin en başına koyup yardımcı fiili öznenin önüne çekerek kurarız.",
      turkishLogic: "Sadece projeyi zamanında bitirmekle kalmadı, bütçeyi de düşürdü.",
      englishLogic:
        "Not only did she finish the project on time, but she also cut the budget.",
      keyTakeaway:
        "“Only after / Only when / Not until” ile başlayan iki bloklu cümlelerde devriklik İLK yan cümlede değil, ANA cümlede yapılır!",
    },
    formulas: [
      {
        label: "Tek Blok Devrik (Never / Rarely / Little)",
        slots: [
          { role: "Olumsuz Zarf", text: "Never / Rarely / Little", emphasis: true },
          { role: "Yardımcı", text: "have / do / did", emphasis: true },
          { role: "Özne + Fiil", text: "I seen / they realize" },
        ],
        exampleEn: "Rarely have we encountered such an unusual software bug.",
        exampleTr: "Böylesine sıra dışı bir yazılım hatasıyla nadiren karşılaştık.",
      },
      {
        label: "İki Olaylı Hız (No sooner... than / Hardly... when)",
        slots: [
          { role: "Başlangıç", text: "No sooner had + Özne + V3", emphasis: true },
          { role: "Eşleşme", text: "than + Past Simple", emphasis: true },
        ],
        exampleEn: "No sooner had we sat down than the power went out.",
        exampleTr: "Daha yeni oturmuştuk ki elektrikler kesildi.",
      },
      {
        label: "Only after / Not until (Ana Cümle Devrik!)",
        slots: [
          { role: "Yan Cümle (Düz)", text: "Only after he left" },
          { role: "Ana Cümle (Devrik)", text: "did we notice the key", emphasis: true },
        ],
        exampleEn: "Not until the audit ended did the board see the full picture.",
        exampleTr: "Denetim bitene kadar yönetim kurulu tam tabloyu göremedi.",
      },
    ],
    examples: [
      {
        en: "Never before have I witnessed such remarkable teamwork.",
        tr: "Daha önce hiç böylesine olağanüstü bir ekip çalışmasına tanık olmamıştım.",
        highlight: "Never before have I witnessed",
        context: "Vurgu",
      },
      {
        en: "Not only did the train arrive early, but it was also almost empty.",
        tr: "Tren sadece erken gelmekle kalmadı, neredeyse boştu da.",
        highlight: "Not only did the train arrive",
        context: "Not only ... but also",
      },
      {
        en: "Little did they know that the storm was heading straight toward the coast.",
        tr: "Fırtınanın doğrudan kıyıya yöneldiğinden hiç haberleri yoktu.",
        highlight: "Little did they know",
        context: "Hikâye vurgusu",
      },
      {
        en: "Under no circumstances should you disclose your recovery phrase.",
        tr: "Hiçbir koşul altında kurtarma ifadenizi paylaşmamalısınız.",
        highlight: "Under no circumstances should you",
        context: "Resmî kural",
      },
      {
        en: "Hardly had the concert begun when a sudden downpour soaked the crowd.",
        tr: "Konser neredeyse yeni başlamıştı ki ani bir sağanak kalabalığı ıslattı.",
        highlight: "Hardly had ... when",
        context: "Hardly ... when",
        note: "Hardly / Scarcely → “when” ile; No sooner → “than” ile eşleşir!",
      },
      {
        en: "Only by testing the prototype outdoors could we spot the glare issue.",
        tr: "Ancak prototipi açık havada test ederek parlama sorununu fark edebildik.",
        highlight: "Only by ... could we spot",
        context: "Only by",
      },
      {
        en: "Seldom does a first novel attract this level of international praise.",
        tr: "Bir ilk roman nadiren bu düzeyde uluslararası övgü toplar.",
        highlight: "Seldom does a first novel attract",
        context: "Akademik/Edebî",
      },
      {
        en: "Not until I reread the clause did I realize what was missing.",
        tr: "Maddeyi tekrar okuyana kadar neyin eksik olduğunu fark etmedim.",
        highlight: "Not until ... did I realize",
        context: "Not until",
      },
    ],
    minimalPairs: [
      {
        title: "No sooner ... than vs. Hardly ... when",
        leftEn: "No sooner had she closed the laptop than her phone buzzed.",
        leftTr: "Bilgisayarı kapatır kapatmaz telefonu titredi.",
        rightEn: "Hardly had she closed the laptop when her phone buzzed.",
        rightTr: "Bilgisayarı daha yeni kapatmıştı ki telefonu titredi.",
        difference:
          "Anlam neredeyse aynıdır ama eşleşme kesindir: No sooner + THAN | Hardly/Scarcely + WHEN.",
      },
      {
        title: "Normal sıra vs. Negatif devrik (Vurgu derecesi)",
        leftEn: "I have never tasted figs this sweet.",
        leftTr: "Hiç bu kadar tatlı incir tatmadım. (Doğal/günlük)",
        rightEn: "Never have I tasted figs this sweet.",
        rightTr: "Böylesine tatlı inciri hayatımda tatmadım. (Dramatik/etkili)",
        difference:
          "Olumsuz zarf başa çekildiğinde ton hemen resmîleşir veya güçlü bir vurgu kazanır.",
      },
    ],
    traps: [
      {
        wrong: "Not only he speaks English, but he also writes Arabic.",
        right: "Not only does he speak English, but he also writes Arabic.",
        tr: "Sadece İngilizce konuşmakla kalmaz, Arapça da yazar.",
        why: "“Not only” cümle başındaysa özne ve fiil düz kalamaz; “does he speak” şeklinde devrilir.",
      },
      {
        wrong: "Only after did he arrive we started the presentation.",
        right: "Only after he arrived did we start the presentation.",
        tr: "Ancak o geldikten sonra sunuma başladık.",
        why: "“Only after / Only when / Not until” yapısında devriklik yan cümlede değil, ANA cümlede (“did we start”) olur.",
      },
    ],
    exercises: [
      {
        id: "c1-01-ex1",
        type: "cloze",
        promptTr: "Cümle başındaki “Rarely” zarfına uygun devrik yapıyı seç.",
        sentence: "Rarely ___ such disciplined attention to detail in a student project.",
        options: ["I have seen", "have I seen", "I saw", "did I saw"],
        answerIndex: 1,
        fullSentence:
          "Rarely have I seen such disciplined attention to detail in a student project.",
        explanation:
          "Olumsuz/kısıtlayıcı zarf (“Rarely”) başa geldiğinde “have I seen” devrik sırası zorunludur.",
      },
      {
        id: "c1-01-ex2",
        type: "cloze",
        promptTr: "“No sooner” kalıbının zorunlu bağlaç eşini seç.",
        sentence: "No sooner had the announcement been made ___ the shares surged.",
        options: ["when", "than", "that", "then"],
        answerIndex: 1,
        fullSentence:
          "No sooner had the announcement been made than the shares surged.",
        explanation:
          "“Sooner” karşılaştırma eki (-er) taşıdığı için her zaman “than” ile eşleşir.",
      },
      {
        id: "c1-01-ex3",
        type: "contrast",
        situationTr: "“Only after” yapısında devrikliğin doğru yerde olduğu cümleyi seç.",
        options: [
          "Only after the rain stopped did the hikers continue.",
          "Only after did the rain stop the hikers continued.",
        ],
        answerIndex: 0,
        explanation:
          "Devriklik “Only after” bloğunun içinde değil, hemen ardından gelen ana cümlede (“did the hikers continue”) yapılır.",
      },
      {
        id: "c1-01-ex4",
        type: "order",
        promptTr: "“Hiçbir koşulda bu dosyayı silmemelisiniz.” cümlesini kur.",
        chunks: ["Under no circumstances", "should you", "delete", "this file."],
        correctSentence: "Under no circumstances should you delete this file.",
        explanation:
          "Olumsuz öbek + modal yardımcı fiil (“should”) + özne (“you”) + yalın fiil.",
      },
      {
        id: "c1-01-ex5",
        type: "error-fix",
        promptTr: "“Not only” sonrası eksik devrikliği düzelt.",
        tokens: ["Not only", "she won", "the race,", "but she also", "broke", "the record."],
        errorIndex: 1,
        fixes: ["did she win", "she did win", "was she win"],
        correctFixIndex: 0,
        correctSentence:
          "Not only did she win the race, but she also broke the record.",
        explanation:
          "“Not only” cümle başında olduğunda Past Simple fiil “did + özne + yalın fiil” (“did she win”) olarak devrilir.",
      },
      {
        id: "c1-01-ex6",
        type: "cloze",
        promptTr: "“Little” ile kurulan klasik vurgu yapısını tamamla.",
        sentence: "Little ___ that a simple prototype would reshape the whole industry.",
        options: ["they suspected", "did they suspect", "they did suspect", "were they suspect"],
        answerIndex: 1,
        fullSentence:
          "Little did they suspect that a simple prototype would reshape the whole industry.",
        explanation:
          "Olumsuz anlamlı “Little” (= hiç) başa geldiğinde “did they suspect” devrik sırası kullanılır.",
      },
      {
        id: "c1-01-ex7",
        type: "error-fix",
        promptTr: "“Hardly” eşleşme bağlacındaki hatayı düzelt.",
        tokens: ["Hardly", "had we", "boarded", "the ferry", "than", "the engines", "roared."],
        errorIndex: 4,
        fixes: ["when", "that", "as"],
        correctFixIndex: 0,
        correctSentence:
          "Hardly had we boarded the ferry when the engines roared.",
        explanation:
          "“Hardly / Scarcely” kalıbı “than” değil “when” ile eşleşir.",
      },
    ],
  },
  {
    id: "c1-02",
    order: 22,
    level: "C1",
    title: "Vurgu Yapıları (Cleft Sentences & Fronting)",
    subtitle: "It was... who/that, What I need is... ve bilgi odağını yönlendirme",
    estimatedMinutes: 6,
    tags: ["cleft sentences", "it-cleft", "what-cleft", "emphasis", "fronting", "vurgu"],
    coreRule:
      "Cleft (bölünmüş) cümleler tek bir düşünceyi iki parçaya bölerek okuyucunun/dinleyicinin dikkatini lazer gibi tek bir öğeye kilitler: “It was [X] who/that...” belirli bir kişi/zaman/nedeni öne çıkarır; “What [cümle] is [Y]” ise beklenti yaratıp asıl noktayı sona bırakır.",
    turkishBridge: {
      summary:
        "Türkçede “Beni asıl şaşırtan şey onun sakinliğiydi” derken “şey” ile yaptığımız vurguyu İngilizce “What surprised me most was his calm” ile kurar; “Bunu söyleyen Kerem'di” yapısını ise “It was Kerem who said this” ile çözer.",
      turkishLogic: "İhtiyacımız olan tek şey biraz daha veri. / Bunu öneren o oldu.",
      englishLogic:
        "All we need is a bit more data. / It was she who proposed this.",
      keyTakeaway:
        "What-cleft'te “What” tek başına “the thing that” demektir; yanına tekrar “that” eklenmez (“What that I need” YANLIŞ!).",
    },
    formulas: [
      {
        label: "It-Cleft (Belirli Öğeye Spot Işığı)",
        slots: [
          { role: "Giriş", text: "It is / It was", emphasis: true },
          { role: "Vurgulanan", text: "the timing / Maya" },
          { role: "Bağ", text: "that / who + kalan cümle", emphasis: true },
        ],
        exampleEn: "It was the lack of sleep that caused the mistake, not the workload.",
        exampleTr: "Hataya yol açan şey iş yükü değil, uykusuzluktu.",
      },
      {
        label: "What-Cleft & All-Cleft",
        slots: [
          { role: "Kurulum", text: "What I admire most / All we ask", emphasis: true },
          { role: "Be", text: "is / was", emphasis: true },
          { role: "Asıl Nokta", text: "honesty / (to) keep it simple" },
        ],
        exampleEn: "What sets this dictionary apart is its offline speed.",
        exampleTr: "Bu sözlüğü farklı kılan şey çevrimdışı hızıdır.",
      },
      {
        label: "The reason why / The place where",
        slots: [
          { role: "Çerçeve", text: "The reason why we paused", emphasis: true },
          { role: "Be + that", text: "was that + cümle", emphasis: true },
        ],
        exampleEn: "The reason why I called is that the venue has changed.",
        exampleTr: "Aramamın sebebi mekânın değişmiş olması.",
      },
    ],
    examples: [
      {
        en: "It was in 2019 that she published her first collection of essays.",
        tr: "İlk deneme seçkisini tam olarak 2019 yılında yayımladı.",
        highlight: "It was in 2019 that",
        context: "Zaman vurgusu",
      },
      {
        en: "It wasn't the price that deterred buyers, but the shipping time.",
        tr: "Alıcıları caydıran şey fiyat değil, kargo süresiydi.",
        highlight: "It wasn't the price that",
        context: "Zıtlık vurgusu",
      },
      {
        en: "What really frustrates learners is memorizing words without context.",
        tr: "Öğrenenleri asıl bezdiren şey, kelimeleri bağlamsız ezberlemektir.",
        highlight: "What really frustrates learners is",
        context: "What-cleft",
      },
      {
        en: "What you need to do first is back up the original file.",
        tr: "İlk yapman gereken şey orijinal dosyayı yedeklemek.",
        highlight: "What you need to do first is",
        context: "Eylem vurgusu",
        note: "What + do + is sonrasında yalın fiil (“back up”) veya “to back up” ikisi de doğrudur.",
      },
      {
        en: "All I wanted was a quiet corner to finish my chapter.",
        tr: "Tek istediğim bölümümü bitirecek sessiz bir köşeydi.",
        highlight: "All I wanted was",
        context: "All-cleft",
      },
      {
        en: "The thing that impressed the jury most was the clarity of her argument.",
        tr: "Jüriyi en çok etkileyen şey argümanının berraklığıydı.",
        highlight: "The thing that impressed ... was",
        context: "Akademik",
      },
      {
        en: "It was my grandfather who taught me how to prune olive trees.",
        tr: "Zeytin ağaçlarını nasıl budayacağımı bana öğreten dedemdi.",
        highlight: "It was my grandfather who",
        context: "Kişi vurgusu",
      },
      {
        en: "Expensive though the repair was, it saved us from buying a new boiler.",
        tr: "Tamirat pahalı olsa da bizi yeni bir kombi almaktan kurtardı.",
        highlight: "Expensive though the repair was",
        context: "Fronting (Öne çekme)",
      },
    ],
    minimalPairs: [
      {
        title: "Düz cümle vs. It-cleft (Yanlış anlamayı düzeltme)",
        leftEn: "Leyla organized the workshop.",
        leftTr: "Atölyeyi Leyla düzenledi. (Düz bilgi)",
        rightEn: "It was Leyla who organized the workshop, not Kerem.",
        rightTr: "Atölyeyi düzenleyen Kerem değil, Leyla'ydı. (Net düzeltme)",
        difference:
          "It-cleft özellikle bir varsayımı düzeltirken veya tek bir öğeyi kontrastla öne çıkarırken parlar.",
      },
      {
        title: "The reason is THAT (doğru) vs. The reason is BECAUSE (tekrar)",
        leftEn: "The reason I left early is that I had an early flight.",
        leftTr: "Erken ayrılmamın nedeni sabah erken uçuşum olması.",
        rightEn: "I left early because I had an early flight.",
        rightTr: "Sabah erken uçuşum olduğu için erken ayrıldım.",
        difference:
          "Resmî/C1 İngilizcede “The reason ... is because” gereksiz tekrardır; “The reason ... is that” kullanılır.",
      },
    ],
    traps: [
      {
        wrong: "What that I appreciate most is your honesty.",
        right: "What I appreciate most is your honesty.",
        tr: "En çok takdir ettiğim şey dürüstlüğün.",
        why: "“What” zaten “the thing that” anlamını içerir; arkasına tekrar “that” eklenmez.",
      },
      {
        wrong: "What surprised me were his calm tone.",
        right: "What surprised me was his calm tone.",
        tr: "Beni şaşırtan şey onun sakin tonuydu.",
        why: "Vurgulanan öğe tekil (“his calm tone”) olduğu için fiil “was” olur.",
      },
    ],
    exercises: [
      {
        id: "c1-02-ex1",
        type: "cloze",
        promptTr: "What-cleft cümlesini doğru yapılandır.",
        sentence: "___ made the workshop memorable was the live feedback.",
        options: ["That", "What", "Which", "It"],
        answerIndex: 1,
        fullSentence: "What made the workshop memorable was the live feedback.",
        explanation:
          "“...yapan şey ... idi” vurgusu “What + fiil ... is/was” ile kurulur.",
      },
      {
        id: "c1-02-ex2",
        type: "cloze",
        promptTr: "It-cleft içinde zaman vurgusunu bağlayan doğru sözcüğü seç.",
        sentence: "It was only last Tuesday ___ we received the signed permit.",
        options: ["what", "which", "that", "who"],
        answerIndex: 2,
        fullSentence:
          "It was only last Tuesday that we received the signed permit.",
        explanation:
          "It-cleft cümlelerinde zaman ve yer vurgularından sonra standart bağlayıcı “that”tir.",
      },
      {
        id: "c1-02-ex3",
        type: "contrast",
        situationTr: "Akademik ve kusursuz bir nedensellik vurgusu yazıyorsun.",
        options: [
          "The reason we postponed the launch is because the audio wasn't ready.",
          "The reason we postponed the launch is that the audio wasn't ready.",
        ],
        answerIndex: 1,
        explanation:
          "“The reason ... is that ...” gereksiz tekrarı önleyen standart C1 kullanımıdır.",
      },
      {
        id: "c1-02-ex4",
        type: "order",
        promptTr: "“İhtiyacımız olan tek şey beş dakikalık sessizlik.” cümlesini kur.",
        chunks: ["All", "we need", "is", "five minutes", "of silence."],
        correctSentence: "All we need is five minutes of silence.",
        explanation:
          "All-cleft yapısı: All + özne + fiil + is/was + vurgulanan öğe.",
      },
      {
        id: "c1-02-ex5",
        type: "error-fix",
        promptTr: "What-cleft içindeki fazla sözcüğü kaldır.",
        tokens: ["What", "that", "matters", "most", "is", "daily", "consistency."],
        errorIndex: 1,
        fixes: ["(kaldır)", "which", "it"],
        correctFixIndex: 0,
        correctSentence: "What matters most is daily consistency.",
        explanation:
          "“What” tek başına “the thing that” demektir; “that” fazladır.",
      },
      {
        id: "c1-02-ex6",
        type: "order",
        promptTr: "“Hatanın kaynağını fark eden Deniz'di.” cümlesini It-cleft ile kur.",
        chunks: ["It was", "Deniz", "who spotted", "the root cause", "of the error."],
        correctSentence: "It was Deniz who spotted the root cause of the error.",
        explanation:
          "Kişi vurgulu It-cleft: It was + kişi + who + fiil öbeği.",
      },
      {
        id: "c1-02-ex7",
        type: "error-fix",
        promptTr: "It-cleft bağlayıcısındaki hatayı düzelt.",
        tokens: ["It was", "the", "acoustic", "clarity", "what", "convinced", "the listeners."],
        errorIndex: 4,
        fixes: ["that", "who", "where"],
        correctFixIndex: 0,
        correctSentence:
          "It was the acoustic clarity that convinced the listeners.",
        explanation:
          "It-cleft cümlesinde bağlayıcı “what” olamaz; nesne/kavram için “that” kullanılır.",
      },
    ],
  },
  {
    id: "c1-03",
    order: 23,
    level: "C1",
    title: "Participle Clauses (Ortaç İndirgemeleri)",
    subtitle: "Uzun yan cümleleri V-ing, V3 ve Having + V3 ile zarifçe sıkıştırmak",
    estimatedMinutes: 7,
    tags: ["participle clauses", "having done", "reduced clauses", "dangling participle"],
    coreRule:
      "İki cümlenin öznesi AYNI olduğunda yan cümleyi bağlaçsız kısaltabilirsin: etken/eşzamanlı ise V-ing (“Walking down the hill...”), edilgen ise V3 (“Built in 1890...”), ana eylemden ÖNCE tamamlanmışsa Having + V3 (“Having finished the audit...”). İki tarafın öznesi mutlaka aynı olmalıdır!",
    turkishBridge: {
      summary:
        "Türkçedeki “-erek/-arak” (yürüyerek), “-ip” (bitirip), “-ılmış olarak” (1890'da yapılmış olan) zarf-fiil ve sıfat-fiillerinin İngilizcedeki en rafine, akıcı karşılığı Participle Clauses'dır.",
      turkishLogic: "Raporu bitirip hemen ofisten çıktı. / Ahşaptan yapılan ev sıcak tutar.",
      englishLogic:
        "Having finished the report, she left the office. / Built of cedar, the house stays warm.",
      keyTakeaway:
        "ALTIN KURAL: Virgülden hemen sonra gelen özne, baştaki ortacın GERÇEK öznesi olmalıdır. “Walking to the station, the rain started” YANLIŞTIR (yağmur yürümüyor!).",
    },
    formulas: [
      {
        label: "Present Participle (Etken / Eşzamanlı)",
        slots: [
          { role: "V-ing Öbeği", text: "Realizing the risk,", emphasis: true },
          { role: "Aynı Özne + Ana Cümle", text: "the pilot diverted the flight." },
        ],
        exampleEn: "Not knowing anyone at the venue, he stayed near the entrance.",
        exampleTr: "Mekânda kimseyi tanımadığı için girişe yakın durdu.",
      },
      {
        label: "Past Participle (Edilgen)",
        slots: [
          { role: "V3 Öbeği", text: "Designed for offline use,", emphasis: true },
          { role: "Aynı Özne + Ana Cümle", text: "the tool loads instantly." },
        ],
        exampleEn: "Stored in a cool drawer, the spices keep their aroma for months.",
        exampleTr: "Serin bir çekmecede saklandığında baharatlar aromasını aylarca korur.",
      },
      {
        label: "Perfect Participle (Önce Bitmiş)",
        slots: [
          { role: "Having + V3", text: "Having reviewed all bids,", emphasis: true },
          { role: "Sonraki Karar", text: "the committee announced its choice." },
        ],
        exampleEn: "Having lived abroad for six years, she adapted effortlessly.",
        exampleTr: "Altı yıl yurt dışında yaşamış olduğu için zahmetsizce uyum sağladı.",
      },
    ],
    examples: [
      {
        en: "Opening the shutters, she let the morning breeze fill the kitchen.",
        tr: "Panjurları açarak sabah melteminin mutfağı doldurmasına izin verdi.",
        highlight: "Opening the shutters,",
        context: "Eşzamanlı etken",
      },
      {
        en: "Exhausted by the climb, the hikers rested beside the spring.",
        tr: "Tırmanıştan bitkin düşen yürüyüşçüler pınarın yanında dinlendi.",
        highlight: "Exhausted by the climb,",
        context: "Edilgen neden",
      },
      {
        en: "Having verified every calculation, the engineer signed off on the bridge.",
        tr: "Her hesaplamayı doğruladıktan sonra mühendis köprüye onay verdi.",
        highlight: "Having verified every calculation,",
        context: "Önce tamamlanan",
      },
      {
        en: "Not wanting to interrupt the rehearsal, we waited in the corridor.",
        tr: "Provayı bölmek istemediğimiz için koridorda bekledik.",
        highlight: "Not wanting",
        context: "Olumsuz ortaç",
        note: "Olumsuz ortaçta “Not” her zaman en başa gelir: Not knowing / Not having seen.",
      },
      {
        en: "Seen from the hilltop, the harbor resembles a crescent.",
        tr: "Tepeden bakıldığında liman bir hilali andırır.",
        highlight: "Seen from the hilltop,",
        context: "Edilgen koşul/bakış",
      },
      {
        en: "Having been warned twice, the driver slowed down immediately.",
        tr: "İki kez uyarılmış olan sürücü hemen yavaşladı.",
        highlight: "Having been warned twice,",
        context: "Edilgen Perfect",
      },
      {
        en: "Anyone wishing to join the tour should gather by the fountain.",
        tr: "Tura katılmak isteyen herkes çeşmenin yanında toplanmalıdır.",
        highlight: "wishing to join",
        context: "Kısaltılmış Relative",
      },
      {
        en: "The manuscripts discovered in the cellar date back to the 17th century.",
        tr: "Mahzende keşfedilen elyazmaları 17. yüzyıla uzanıyor.",
        highlight: "discovered in the cellar",
        context: "Edilgen Relative indirgeme",
      },
    ],
    minimalPairs: [
      {
        title: "Etken (V-ing) vs. Edilgen (V3)",
        leftEn: "Leaving the factory early, the workers avoided the storm.",
        leftTr: "Fabrikadan erken ayrılan işçiler fırtınadan kurtuldu. (İşçiler = yapan)",
        rightEn: "Left unattended on the stove, the milk boiled over.",
        rightTr: "Ocakta başıboş bırakılan süt taştı. (Süt = etkilenen)",
        difference:
          "Ana cümlenin öznesi eylemi yapıyorsa V-ing, eylemden etkileniyorsa V3 seçilir.",
      },
      {
        title: "Doğru özne uyumu vs. Dangling Participle (Sarkık Ortaç)",
        leftEn: "Driving along the coast, we noticed a small lighthouse.",
        leftTr: "Kıyı boyunca sürerken küçük bir deniz feneri fark ettik. (Süren: biz ✓)",
        rightEn: "Driving along the coast, a small lighthouse appeared.",
        rightTr: "Kıyı boyunca sürerken küçük bir deniz feneri belirdi. (Fener sürmüyor ✗)",
        difference:
          "Virgülden sonraki ilk özne, ortaçtaki eylemi gerçekten yapan kişi/nesne olmalıdır.",
      },
    ],
    traps: [
      {
        wrong: "Walking down the street, my phone suddenly died.",
        right: "Walking down the street, I noticed my phone had suddenly died.",
        tr: "Sokakta yürürken telefonumun aniden kapandığını fark ettim.",
        why: "“My phone” yürüyemez! Virgülden sonraki özne yürüyen kişi (“I”) olmalıdır.",
      },
      {
        wrong: "Don't knowing the route, we asked a local store owner.",
        right: "Not knowing the route, we asked a local store owner.",
        tr: "Rotayı bilmediğimiz için yerel bir esnafa sorduk.",
        why: "Participle clause olumsuz yapılırken “Don't” değil yalnızca “Not + V-ing” kullanılır.",
      },
    ],
    exercises: [
      {
        id: "c1-03-ex1",
        type: "cloze",
        promptTr: "Edilgen anlamlı ortaç indirgemesini seç.",
        sentence: "___ in recycled aluminum, the casing feels surprisingly sturdy.",
        options: ["Making", "Made", "Having made", "Make"],
        answerIndex: 1,
        fullSentence:
          "Made in recycled aluminum, the casing feels surprisingly sturdy.",
        explanation:
          "Gövde (the casing) üretilen nesne olduğu için edilgen Past Participle (“Made”) kullanılır.",
      },
      {
        id: "c1-03-ex2",
        type: "cloze",
        promptTr: "Ana eylemden ÖNCE tamamlanmış bir etken eylemi seç.",
        sentence: "___ the contract twice, she finally added her signature.",
        options: ["Reviewing", "Reviewed", "Having reviewed", "Being reviewed"],
        answerIndex: 2,
        fullSentence:
          "Having reviewed the contract twice, she finally added her signature.",
        explanation:
          "İmza atmadan önce incelemenin tamamen bittiğini vurgulamak için “Having + V3” kullanılır.",
      },
      {
        id: "c1-03-ex3",
        type: "contrast",
        situationTr: "Özne uyumu (dangling participle) hatası OLMAYAN doğru cümleyi seç.",
        options: [
          "Stepping off the train, the sea air greeted us immediately.",
          "Stepping off the train, we were greeted by the sea air immediately.",
        ],
        answerIndex: 1,
        explanation:
          "Trenden inen deniz havası değil biziz (“we”); bu yüzden virgülden sonra özne “we” olmalıdır.",
      },
      {
        id: "c1-03-ex4",
        type: "order",
        promptTr: "“Geç kalmak istemediğimiz için erken vapura bindik.” cümlesini kur.",
        chunks: ["Not wanting", "to be late,", "we took", "the early ferry."],
        correctSentence: "Not wanting to be late, we took the early ferry.",
        explanation:
          "Olumsuz participle clause: Not + V-ing + öbek, ana cümle.",
      },
      {
        id: "c1-03-ex5",
        type: "error-fix",
        promptTr: "Olumsuz ortaç başlangıcındaki hatayı düzelt.",
        tokens: ["Didn't knowing", "where to park,", "we circled", "the block", "twice."],
        errorIndex: 0,
        fixes: ["Not knowing", "No knowing", "Haven't known"],
        correctFixIndex: 0,
        correctSentence: "Not knowing where to park, we circled the block twice.",
        explanation:
          "Participle clause olumsuz yapılırken yardımcı fiil kullanılmaz; “Not + V-ing” yeterlidir.",
      },
      {
        id: "c1-03-ex6",
        type: "cloze",
        promptTr: "Kısaltılmış edilgen sıfat cümleciğini tamamla.",
        sentence: "The data ___ during the winter trial proved the theory right.",
        options: ["collecting", "collected", "which collecting", "was collected"],
        answerIndex: 1,
        fullSentence:
          "The data collected during the winter trial proved the theory right.",
        explanation:
          "“The data (which was) collected” edilgen indirgeme ile doğrudan “collected” olur.",
      },
      {
        id: "c1-03-ex7",
        type: "error-fix",
        promptTr: "Edilgen ortaçtaki etken/edilgen uyumsuzluğunu düzelt.",
        tokens: ["Writing", "in 1954,", "the novel", "still feels", "remarkably", "modern."],
        errorIndex: 0,
        fixes: ["Written", "Having written", "Wrote"],
        correctFixIndex: 0,
        correctSentence:
          "Written in 1954, the novel still feels remarkably modern.",
        explanation:
          "Roman kendi kendini yazmaz, yazılmıştır (edilgen) → “Written in 1954”.",
      },
    ],
  },
  {
    id: "c1-04",
    order: 24,
    level: "C1",
    title: "İleri Koşullar (Devrik If), Subjunctive & Unreal Past",
    subtitle: "Had I known..., Were I to..., Should you need..., It's high time & Subjunctive",
    estimatedMinutes: 7,
    tags: ["inverted conditionals", "had I known", "were I to", "subjunctive", "it's time"],
    coreRule:
      "Resmî ve akıcı C1 İngilizcede “if” kelimesi düşürülüp yardımcı fiil başa alınabilir: Should you need (First), Were I to accept (Second), Had they acted (Third). Ayrıca “It is essential that he be...” (Subjunctive — daima yalın fiil) ve “It's high time we left” (Unreal Past — geçmiş biçim ama şimdiki anlam) yapıları ustalık düzeyinin imzasıdır.",
    turkishBridge: {
      summary:
        "Türkçede “Yardıma ihtiyacınız olursa”, “Bilseydim”, “Artık gitme vaktimiz geldi” gibi ifadeler günlük dilde kolaydır; İngilizcede profesyonel e-posta ve makalelerde bunların devrik ve subjunctive biçimleri çok sık karşına çıkar.",
      turkishLogic: "Destek gerekirse bize ulaşın. / Onun toplantıda hazır bulunması şart.",
      englishLogic:
        "Should you require support, reach out. / It is vital that he be present.",
      keyTakeaway:
        "Devrik koşulda OLUMSUZ kısaltma yapılmaz: “Hadn't I known” YANLIŞ → “Had I not known” DOĞRU!",
    },
    formulas: [
      {
        label: "If'siz Devrik Koşullar",
        slots: [
          { role: "1. Tip", text: "Should + özne + V1", emphasis: true },
          { role: "2. Tip", text: "Were + özne + (to V1)", emphasis: true },
          { role: "3. Tip", text: "Had + özne + (not) + V3", emphasis: true },
        ],
        exampleEn: "Had we noticed the warning earlier, we could have prevented the outage.",
        exampleTr: "Uyarıyı daha önce fark etseydik kesintiyi önleyebilirdik.",
      },
      {
        label: "Subjunctive (Resmî Talep/Gereklilik)",
        slots: [
          { role: "İfade", text: "insist / demand / vital / crucial that" },
          { role: "Özne + Yalın Fiil", text: "he be / she submit / it not fail", emphasis: true },
        ],
        exampleEn: "The committee recommended that every applicant submit a sample.",
        exampleTr: "Komite her adayın bir örnek çalışma sunmasını önerdi.",
      },
      {
        label: "Unreal Past (It's high time / Would rather)",
        slots: [
          { role: "It's (high) time", text: "+ özne + Past Simple", emphasis: true },
          { role: "I'd rather", text: "+ başka özne + Past Simple", emphasis: true },
        ],
        exampleEn: "It's high time we upgraded the server hardware.",
        exampleTr: "Sunucu donanımını yenilememizin vakti çoktan geldi.",
      },
    ],
    examples: [
      {
        en: "Should you have any further questions, please reply to this message.",
        tr: "Başka sorunuz olursa lütfen bu mesaja yanıt verin.",
        highlight: "Should you have",
        context: "Resmî 1. Tip",
      },
      {
        en: "Were they to relocate the studio, half the staff would commute an extra hour.",
        tr: "Stüdyoyu taşısalar ekibin yarısı fazladan bir saat yol giderdi.",
        highlight: "Were they to relocate",
        context: "Resmî 2. Tip",
      },
      {
        en: "Had she not double-checked the figures, the error would have gone to print.",
        tr: "Rakamları iki kez kontrol etmeseydi hata baskıya giderdi.",
        highlight: "Had she not double-checked",
        context: "Olumsuz devrik 3. Tip",
        note: "“not” öznenin arkasına gelir; “Hadn't she...” şeklinde kısaltılmaz.",
      },
      {
        en: "It is imperative that the patient remain still during the scan.",
        tr: "Tarama sırasında hastanın hareketsiz kalması şarttır.",
        highlight: "that the patient remain",
        context: "Subjunctive",
        note: "3. tekil şahısta bile -s takısı almaz (“remains” değil “remain”).",
      },
      {
        en: "They insisted that the refund be processed within forty-eight hours.",
        tr: "İadenin kırk sekiz saat içinde işleme alınmasında ısrar ettiler.",
        highlight: "that the refund be processed",
        context: "Edilgen Subjunctive",
      },
      {
        en: "It's high time you took a real break from work.",
        tr: "İşten gerçek bir mola vermenin vakti çoktan geldi.",
        highlight: "It's high time you took",
        context: "Unreal Past",
      },
      {
        en: "I'd rather you didn't mention the merger until Friday's announcement.",
        tr: "Cuma günkü duyuruya kadar birleşmeden bahsetmemeni tercih ederim.",
        highlight: "I'd rather you didn't mention",
        context: "Would rather (farklı özne)",
      },
      {
        en: "Suppose you were offered a post in Helsinki—would you accept?",
        tr: "Diyelim ki Helsinki'de bir görev teklif edildi; kabul eder miydin?",
        highlight: "Suppose you were offered",
        context: "Varsayım",
      },
    ],
    minimalPairs: [
      {
        title: "I'd rather + V1 (aynı özne) vs. I'd rather + özne + Past (farklı özne)",
        leftEn: "I'd rather stay home tonight.",
        leftTr: "Bu akşam evde kalmayı tercih ederim. (Kalan: ben)",
        rightEn: "I'd rather you stayed home tonight.",
        rightTr: "Bu akşam senin evde kalmanı tercih ederim. (Kalan: sen)",
        difference:
          "İşi yapacak kişi başkasıysa (“you”), fiil Past Simple (“stayed”) biçimine geçer.",
      },
      {
        title: "Had I not known (doğru) vs. Hadn't I known (yanlış)",
        leftEn: "Had I not seen the sign, I would have missed the turn.",
        leftTr: "Tabelayı görmeseydim dönüşü kaçırırdım.",
        rightEn: "If I hadn't seen the sign, I would have missed the turn.",
        rightTr: "Tabelayı görmeseydim dönüşü kaçırırdım.",
        difference:
          "“If” varsa “hadn't” kısaltılır; “If” kalkıp devrik olunca “Had I not” ayrı yazılır.",
      },
    ],
    traps: [
      {
        wrong: "Hadn't he warned us, we would have failed.",
        right: "Had he not warned us, we would have failed.",
        tr: "Bizi uyarmasaydı başarısız olurduk.",
        why: "Devrik 3. tip koşulda olumsuz “not” kısaltılmaz; öznenin hemen arkasına (“Had he not”) gelir.",
      },
      {
        wrong: "It's high time we go home.",
        right: "It's high time we went home.",
        tr: "Eve gitmemizin vakti çoktan geldi.",
        why: "“It's (high/about) time + özne” arkasından daima Past Simple (“went”) ister.",
      },
    ],
    exercises: [
      {
        id: "c1-04-ex1",
        type: "cloze",
        promptTr: "If'siz devrik 3. tip koşulu doğru tamamla.",
        sentence: "___ we reserved earlier, we would have gotten front-row seats.",
        options: ["Were", "Should", "Had", "Did"],
        answerIndex: 2,
        fullSentence:
          "Had we reserved earlier, we would have gotten front-row seats.",
        explanation:
          "Sonuç “would have gotten” (3. tip) olduğu için devrik başlangıç “Had + özne + V3”tür.",
      },
      {
        id: "c1-04-ex2",
        type: "cloze",
        promptTr: "Subjunctive kuralına göre yalın fiil biçimini seç.",
        sentence: "The regulator demanded that the report ___ released without delay.",
        options: ["is", "be", "was", "being"],
        answerIndex: 1,
        fullSentence:
          "The regulator demanded that the report be released without delay.",
        explanation:
          "“Demand / insist / vital that” ardından Subjunctive (yalın “be”) kullanılır.",
      },
      {
        id: "c1-04-ex3",
        type: "contrast",
        situationTr: "Olumsuz devrik 3. tip koşulun dilbilgisel olarak kusursuz hâlini seç.",
        options: [
          "Hadn't they intervened quickly, the fire would have spread.",
          "Had they not intervened quickly, the fire would have spread.",
        ],
        answerIndex: 1,
        explanation:
          "Devrik koşulda “Hadn't” kısaltması yapılmaz; “Had + özne + not + V3” kullanılır.",
      },
      {
        id: "c1-04-ex4",
        type: "order",
        promptTr: "“Herhangi bir desteğe ihtiyacınız olursa bizimle iletişime geçin.” cümlesini devrik kur.",
        chunks: ["Should you", "need", "any assistance,", "please contact", "our desk."],
        correctSentence:
          "Should you need any assistance, please contact our desk.",
        explanation:
          "Resmî 1. tip devrik koşul: Should + özne + yalın fiil, ana cümle.",
      },
      {
        id: "c1-04-ex5",
        type: "error-fix",
        promptTr: "“It's high time” sonrası zaman hatasını düzelt.",
        tokens: ["It's high time", "the city", "invests", "in", "safer", "bike lanes."],
        errorIndex: 2,
        fixes: ["invested", "will invest", "has invested"],
        correctFixIndex: 0,
        correctSentence:
          "It's high time the city invested in safer bike lanes.",
        explanation:
          "“It's high time + özne” kalıbı şimdiki zorunluluk için Unreal Past (“invested”) ister.",
      },
      {
        id: "c1-04-ex6",
        type: "cloze",
        promptTr: "Farklı öznede “would rather” yapısını tamamla.",
        sentence: "I'd rather you ___ the draft before sending it to the client.",
        options: ["check", "checked", "will check", "have checked"],
        answerIndex: 1,
        fullSentence:
          "I'd rather you checked the draft before sending it to the client.",
        explanation:
          "“I'd rather” sonrasında başka bir özne (“you”) geldiğinde şimdiki/gelecek tercih Past Simple (“checked”) alır.",
      },
      {
        id: "c1-04-ex7",
        type: "error-fix",
        promptTr: "Devrik 2. tip koşuldaki fiil yapısını düzelt.",
        tokens: ["Were", "I", "accepting", "that role,", "I would", "relocate", "to Vienna."],
        errorIndex: 2,
        fixes: ["to accept", "accepted", "accept"],
        correctFixIndex: 0,
        correctSentence:
          "Were I to accept that role, I would relocate to Vienna.",
        explanation:
          "Devrik 2. tip koşul eylem fiilleriyle “Were + özne + to V1” şeklinde kurulur.",
      },
    ],
  },
  {
    id: "c1-05",
    order: 25,
    level: "C1",
    title: "İleri Edilgen Yapılar, Impersonal Reporting ve Hedging",
    subtitle: "It is believed that..., He is thought to have... ve akademik ihtiyat dili",
    estimatedMinutes: 7,
    tags: ["impersonal passive", "reporting passive", "hedging", "akademik", "to have done"],
    coreRule:
      "Haber, bilim ve iş İngilizcesinde kesin iddia yerine kaynak mesafesi koymak için Impersonal Reporting Passive kullanılır: “It is estimated that...” veya kişisel özneyle “The site is thought to date back / to have been built...”. Hedging araçları (tend to, appear to, arguably, is likely to) iddiayı aşırı kesinlikten kurtarıp bilimsel güvenilirlik kazandırır.",
    turkishBridge: {
      summary:
        "Türkçedeki “...olduğuna inanılıyor / ...yaptığı düşünülüyor / ...eğilimindedir” ifadelerinin İngilizcedeki profesyonel karşılığıdır. Özellikle “to V1” (şu anki durum) ile “to have V3” (geçmişteki olay) ayrımı kritik önemdedir.",
      turkishLogic: "Şehrin MÖ 5. yüzyılda kurulduğu düşünülüyor.",
      englishLogic:
        "The city is believed to have been founded in the 5th century BC.",
      keyTakeaway:
        "Şimdiki/genel durum → is said to + V1 | Geçmişte olmuş olay → is said to + have V3 (veya edilgense: to have been V3).",
    },
    formulas: [
      {
        label: "It + Passive Reporting",
        slots: [
          { role: "Giriş", text: "It is widely believed / estimated", emphasis: true },
          { role: "Bağ", text: "that + tam cümle" },
        ],
        exampleEn: "It is estimated that over half of the archive remains unread.",
        exampleTr: "Arşivin yarısından fazlasının hâlâ okunmadığı tahmin ediliyor.",
      },
      {
        label: "Özne + Passive + Infinitive",
        slots: [
          { role: "Özne + Passive", text: "The mural is thought" },
          { role: "Şimdi / Geçmiş", text: "to be / to have been + V3", emphasis: true },
        ],
        exampleEn: "The manuscript is thought to have been written around 1420.",
        exampleTr: "Elyazmasının 1420 civarında yazıldığı düşünülüyor.",
      },
      {
        label: "Hedging (İhtiyatlı İfade)",
        slots: [
          { role: "Yumuşatıcı", text: "tend to / appear to / is likely to", emphasis: true },
          { role: "Zarf", text: "arguably / potentially / broadly", emphasis: true },
        ],
        exampleEn: "Shorter daily sessions tend to yield stronger long-term retention.",
        exampleTr: "Daha kısa günlük oturumlar daha güçlü uzun vadeli kalıcılık sağlama eğilimindedir.",
      },
    ],
    examples: [
      {
        en: "It is generally acknowledged that sleep consolidates new vocabulary.",
        tr: "Uykunun yeni kelimeleri pekiştirdiği genel olarak kabul edilir.",
        highlight: "It is generally acknowledged that",
        context: "Impersonal",
      },
      {
        en: "The new ferry terminal is expected to open early next spring.",
        tr: "Yeni vapur iskelesinin gelecek bahar başında açılması bekleniyor.",
        highlight: "is expected to open",
        context: "Gelecek beklenti",
      },
      {
        en: "The ancient harbor is believed to have sunk after a major earthquake.",
        tr: "Antik limanın büyük bir depremin ardından battığına inanılıyor.",
        highlight: "is believed to have sunk",
        context: "Geçmiş aktarım",
      },
      {
        en: "Several paintings are rumored to have been stolen during the renovation.",
        tr: "Birkaç tablonun yenileme sırasında çalındığı söyleniyor.",
        highlight: "are rumored to have been stolen",
        context: "Geçmiş Edilgen",
      },
      {
        en: "The CEO is currently reported to be negotiating a joint venture.",
        tr: "CEO'nun şu anda bir ortak girişim müzakere ettiği bildiriliyor.",
        highlight: "to be negotiating",
        context: "Süren aktarım",
      },
      {
        en: "Initial results appear to confirm our earlier hypothesis.",
        tr: "İlk sonuçlar önceki hipotezimizi doğruluyor gibi görünüyor.",
        highlight: "appear to confirm",
        context: "Hedging",
      },
      {
        en: "Remote teams tend to struggle when expectations are left unspoken.",
        tr: "Beklentiler açıkça dile getirilmediğinde uzaktan ekipler zorlanma eğilimindedir.",
        highlight: "tend to struggle",
        context: "Eğilim (Hedging)",
      },
      {
        en: "This is arguably the clearest explanation of English aspect available.",
        tr: "Bu, muhtemelen İngilizce görünüş sisteminin mevcut en berrak açıklamasıdır.",
        highlight: "arguably",
        context: "Ölçülü iddia",
      },
    ],
    minimalPairs: [
      {
        title: "is thought to live (şimdi) vs. is thought to have lived (geçmiş)",
        leftEn: "She is thought to live somewhere near Lisbon.",
        leftTr: "Lizbon yakınlarında bir yerde yaşadığı düşünülüyor. (Şimdi)",
        rightEn: "She is thought to have lived in Lisbon in the 1990s.",
        rightTr: "1990'larda Lizbon'da yaşamış olduğu düşünülüyor. (Geçmiş)",
        difference:
          "Olay şu an geçerliyse “to + V1”, geçmişte olup bittiyse “to have + V3” kullanılır.",
      },
      {
        title: "Kesin/katı iddia vs. Akademik hedging",
        leftEn: "Coffee always ruins sleep quality.",
        leftTr: "Kahve uyku kalitesini her zaman mahveder. (Aşırı genelleme)",
        rightEn: "Late-afternoon caffeine tends to impair sleep quality.",
        rightTr: "Öğleden sonra geç saatlerdeki kafein uyku kalitesini bozma eğilimindedir.",
        difference:
          "C1 yazımda “always/never” yerine “tend to / is likely to / appear to” profesyonel üslup yaratır.",
      },
    ],
    traps: [
      {
        wrong: "He is believed that he left the country.",
        right: "It is believed that he left the country. / He is believed to have left the country.",
        tr: "Ülkeden ayrıldığına inanılıyor.",
        why: "İki yapı karıştırılamaz: ya “It is believed that + cümle” ya da “He is believed to have + V3” seçilir.",
      },
      {
        wrong: "The bridge is known to build in 1898.",
        right: "The bridge is known to have been built in 1898.",
        tr: "Köprünün 1898'de inşa edildiği biliniyor.",
        why: "Köprü geçmişte inşa EDİLDİ (hem geçmiş hem edilgen) → “to have been built”.",
      },
    ],
    exercises: [
      {
        id: "c1-05-ex1",
        type: "cloze",
        promptTr: "Geçmişte gerçekleşmiş bir olayı aktaran kişisel edilgen yapıyı seç.",
        sentence: "The composer is believed ___ this concerto in less than a month.",
        options: ["to write", "to have written", "writing", "that he wrote"],
        answerIndex: 1,
        fullSentence:
          "The composer is believed to have written this concerto in less than a month.",
        explanation:
          "Bestecinin konçertoyu geçmişte yazdığı bildirildiği için Perfect Infinitive (“to have written”) kullanılır.",
      },
      {
        id: "c1-05-ex2",
        type: "cloze",
        promptTr: "Hem geçmiş hem edilgen aktarım biçimini seç.",
        sentence: "The mosaic is thought ___ during the third century.",
        options: ["to create", "to have created", "to have been created", "creating"],
        answerIndex: 2,
        fullSentence:
          "The mosaic is thought to have been created during the third century.",
        explanation:
          "Mozaik geçmişte yapılmıştır (edilgen + geçmiş) → “to have been created”.",
      },
      {
        id: "c1-05-ex3",
        type: "contrast",
        situationTr: "İki farklı aktarım kalıbını birbirine karıştırmayan DOĞRU cümleyi seç.",
        options: [
          "The summit is expected that it will conclude by Friday.",
          "The summit is expected to conclude by Friday.",
        ],
        answerIndex: 1,
        explanation:
          "Kişisel/konu öznesi (“The summit”) ile “that” cümlesi değil “to + V1” (“to conclude”) bağlanır.",
      },
      {
        id: "c1-05-ex4",
        type: "order",
        promptTr: "“Antik limanın bir depremden sonra battığı düşünülüyor.” cümlesini kur.",
        chunks: ["The ancient harbor", "is thought", "to have sunk", "after an earthquake."],
        correctSentence:
          "The ancient harbor is thought to have sunk after an earthquake.",
        explanation:
          "Özne + is thought + to have + V3 + zaman öbeği.",
      },
      {
        id: "c1-05-ex5",
        type: "error-fix",
        promptTr: "Impersonal ve kişisel yapının karışmasından doğan hatayı düzelt.",
        tokens: ["She", "is rumored", "that she resigned", "over", "the", "budget."],
        errorIndex: 2,
        fixes: ["to have resigned", "resigning", "resigned"],
        correctFixIndex: 0,
        correctSentence: "She is rumored to have resigned over the budget.",
        explanation:
          "Özne “She” olduğunda devamı “that...” değil “to have + V3” (“to have resigned”) olmalıdır.",
      },
      {
        id: "c1-05-ex6",
        type: "cloze",
        promptTr: "Akademik ihtiyatlılık (hedging) sağlayan doğru yapıyı seç.",
        sentence: "Learners who review aloud ___ retain phrases longer.",
        options: ["tend to", "must always", "certainly to", "are tending"],
        answerIndex: 0,
        fullSentence:
          "Learners who review aloud tend to retain phrases longer.",
        explanation:
          "“Tend to + V1” bilimsel ve dengeli bir eğilim ifadesidir.",
      },
      {
        id: "c1-05-ex7",
        type: "error-fix",
        promptTr: "Şu anda sürmekte olan aktarım biçimini düzelt.",
        tokens: ["The", "company", "is reported", "to developing", "a lighter", "battery."],
        errorIndex: 3,
        fixes: ["to be developing", "to developed", "developing"],
        correctFixIndex: 0,
        correctSentence:
          "The company is reported to be developing a lighter battery.",
        explanation:
          "Sürmekte olan bir eylemin aktarımı Continuous Infinitive (“to be + V-ing”) ile kurulur.",
      },
    ],
  },
];
