import type { GrammarUnit } from "./grammar-types";

export const GRAMMAR_UNITS_C2: readonly GrammarUnit[] = [
  {
    id: "c2-01",
    order: 26,
    level: "C2",
    title: "Eksiltme ve Yerine Koyma (Ellipsis & Substitution)",
    subtitle: "Tekrardan kurtulma sanatı: do so, one/ones, so/not ve yardımcı fiil eksiltmesi",
    estimatedMinutes: 7,
    tags: ["ellipsis", "substitution", "do so", "hope so", "eksiltme", "akıcılık"],
    coreRule:
      "C2 düzeyinde doğal ve zarif İngilizce aynı fiili veya isim öbeğini iki kez tekrarlamaz. Eylemin yerine “do so”, sayılabilen ismin yerine “one/ones”, tüm yan cümlenin yerine “so / not” (I hope so / I suppose not) konur; yardımcı fiilden veya “to”dan sonrası ise temizce eksiltilir.",
    turkishBridge: {
      summary:
        "Türkçede “Gelmek istedi ama gelemedi” derken fiili tekrarlarız. İngilizcede “She wanted to come, but she couldn't” demek yeterlidir; hatta “to”yu bırakıp fiili atmak (“I'd love to!”) en doğal konuşma ritmidir.",
      turkishLogic: "Umarım öyledir. / Öyle sanmıyorum. / Bunu yapmasını istedim ve yaptı.",
      englishLogic:
        "I hope so. / I don't think so (or I suppose not). / I asked him to call, and he did so.",
      keyTakeaway:
        "“I hope not” DOĞRU, “I don't hope so” YANLIŞTIR! Benzer şekilde “I'm afraid not” doğrudur; “think / believe / expect” ise genelde “don't think so” olur.",
    },
    formulas: [
      {
        label: "do so (Eylem Öbeği Yerine)",
        slots: [
          { role: "İlk Eylem", text: "submit the appeal" },
          { role: "Yerine Koyma", text: "do so / did so / doing so", emphasis: true },
        ],
        exampleEn: "Applicants wishing to appeal must do so within fourteen days.",
        exampleTr: "İtiraz etmek isteyen adaylar bunu on dört gün içinde yapmalıdır.",
      },
      {
        label: "so / not (Yan Cümle Yerine)",
        slots: [
          { role: "Olumlu", text: "I hope / expect / believe so", emphasis: true },
          { role: "Olumsuz", text: "I hope not / I'm afraid not / I don't think so", emphasis: true },
        ],
        exampleEn: "Will the ferry be canceled? — I certainly hope not.",
        exampleTr: "Vapur iptal olur mu? — Umarım olmaz.",
      },
      {
        label: "Yardımcı Fiil & “to” Eksiltmesi",
        slots: [
          { role: "Yardımcı", text: "She promised to help, and she did.", emphasis: true },
          { role: "to-Eksiltme", text: "I didn't mean to.", emphasis: true },
        ],
        exampleEn: "You don't have to join us tonight if you'd rather not.",
        exampleTr: "İstemezsen bu akşam bize katılmak zorunda değilsin.",
      },
    ],
    examples: [
      {
        en: "She told him to revise the opening paragraph, and he promptly did so.",
        tr: "Ondan açılış paragrafını gözden geçirmesini istedi ve o da derhal yaptı.",
        highlight: "did so",
        context: "Resmî yerine koyma",
      },
      {
        en: "Those who can work remotely choose to do so at least twice a week.",
        tr: "Uzaktan çalışabilenler bunu haftada en az iki kez yapmayı seçiyor.",
        highlight: "to do so",
        context: "İş",
      },
      {
        en: "Are the flights likely to be delayed? — I'm afraid so.",
        tr: "Uçuşların rötar yapması olası mı? — Korkarım öyle.",
        highlight: "I'm afraid so",
        context: "Kısa yanıt",
      },
      {
        en: "Did we leave any lights on downstairs? — I hope not.",
        tr: "Aşağıda açık ışık bıraktık mı? — Umarım bırakmamışızdır.",
        highlight: "I hope not",
        context: "Olumsuz kısa yanıt",
      },
      {
        en: "I prefer the matte ceramic mugs to the glossy ones.",
        tr: "Mat seramik kupaları parlak olanlara tercih ederim.",
        highlight: "the glossy ones",
        context: "one / ones",
      },
      {
        en: "He hadn't planned to speak at the ceremony, but he was asked to.",
        tr: "Törende konuşmayı planlamamıştı ama ondan istendi.",
        highlight: "asked to",
        context: "to-eksiltmesi",
      },
      {
        en: "If possible, please send the measurements before noon.",
        tr: "Mümkünse ölçüleri öğleden önce gönderin lütfen.",
        highlight: "If possible,",
        context: "Bağlaç eksiltmesi",
        note: "“If (it is) possible” günlük ve resmî dilde zarif bir eksiltmedir.",
      },
      {
        en: "Some colleagues favored an immediate launch; others, a quieter beta.",
        tr: "Bazı meslektaşlar anında lansmanı, diğerleri ise daha sessiz bir betayı yeğledi.",
        highlight: "others, a quieter beta",
        context: "Edebî fiil eksiltmesi",
      },
    ],
    minimalPairs: [
      {
        title: "one (sayılabilen) vs. eksiltme (sayılamayan)",
        leftEn: "I lost my black umbrella, so I bought a navy one.",
        leftTr: "Siyah şemsiyemi kaybettim, o yüzden lacivert bir tane aldım.",
        rightEn: "I prefer dark chocolate to milk chocolate.",
        rightTr: "Bitter çikolatayı sütlü çikolataya tercih ederim. (“milk one” OLMAZ!)",
        difference:
          "“One / ones” yalnızca sayılabilen isimlerin yerini tutar; sayılamayan isimlerde kullanılmaz.",
      },
      {
        title: "I hope not (doğru) vs. I don't hope so (yanlış)",
        leftEn: "Will it rain during the outdoor concert? — I hope not.",
        leftTr: "Açık hava konserinde yağmur yağar mı? — Umarım yağmaz.",
        rightEn: "Will the traffic clear by six? — I don't think so.",
        rightTr: "Saat altıda trafik açılır mı? — Sanmıyorum.",
        difference:
          "“Hope” ve “be afraid” olumsuzda daima “not” ile kurulur; “think” ise “don't think so” alır.",
      },
    ],
    traps: [
      {
        wrong: "Is the deadline moved up? — I don't hope so.",
        right: "Is the deadline moved up? — I hope not.",
        tr: "Teslim tarihi öne mi çekildi? — Umarım hayır.",
        why: "“Hope” fiili yerine koymada olumsuz yardımcı fiil almaz; daima “I hope not” denir.",
      },
      {
        wrong: "I asked if she wanted to stay, and she said she'd love.",
        right: "I asked if she wanted to stay, and she said she'd love to.",
        tr: "Kalmak isteyip istemediğini sordum, çok isteyeceğini söyledi.",
        why: "Mastar eksiltmesinde “to” mutlaka bırakılır: “would love to / forgot to / tried to”.",
      },
    ],
    exercises: [
      {
        id: "c2-01-ex1",
        type: "cloze",
        promptTr: "“Umarım hayır” anlamındaki doğru C2 yerine koyma yapısını seç.",
        sentence: "Do you think the ferry will be canceled? — I certainly ___.",
        options: ["don't hope so", "hope not", "am not hoping so", "hope no"],
        answerIndex: 1,
        fullSentence:
          "Do you think the ferry will be canceled? — I certainly hope not.",
        explanation:
          "“Hope” olumsuz kısa yanıtta her zaman “hope not” şeklinde kullanılır.",
      },
      {
        id: "c2-01-ex2",
        type: "cloze",
        promptTr: "Önceki eylem öbeğini resmî ve temiz biçimde yerine koy.",
        sentence: "Members who wish to renew their pass may ___ online.",
        options: ["make so", "do so", "do it so", "be so"],
        answerIndex: 1,
        fullSentence:
          "Members who wish to renew their pass may do so online.",
        explanation:
          "Önceki fiil öbeğinin (“renew their pass”) yerini alan standart resmî kalıp “do so”dur.",
      },
      {
        id: "c2-01-ex3",
        type: "contrast",
        situationTr: "Mastar eksiltmesinin eksiksiz ve doğal olduğu cümleyi seç.",
        options: [
          "I didn't attend the lecture, though I had really wanted.",
          "I didn't attend the lecture, though I had really wanted to.",
        ],
        answerIndex: 1,
        explanation:
          "“Want / love / hope / mean / expect” sonrasında fiil düşürülse de “to” mutlaka korunur.",
      },
      {
        id: "c2-01-ex4",
        type: "order",
        promptTr: "“İstemezsen bu akşam katılmak zorunda değilsin.” cümlesini eksiltmeyle kur.",
        chunks: ["You don't", "have to join", "tonight", "if you'd", "rather not."],
        correctSentence: "You don't have to join tonight if you'd rather not.",
        explanation:
          "“Would rather not” tüm önceki eylemi zarifçe eksiltir.",
      },
      {
        id: "c2-01-ex5",
        type: "error-fix",
        promptTr: "Sayılamayan isimle yapılan “one” hatasını düzelt.",
        tokens: ["We", "ran out of", "olive oil,", "so I bought", "a fresh", "one."],
        errorIndex: 5,
        fixes: ["bottle.", "ones.", "some."],
        correctFixIndex: 0,
        correctSentence:
          "We ran out of olive oil, so I bought a fresh bottle.",
        explanation:
          "“Olive oil” sayılamayan isimdir; yerine “one” konamaz, somut ölçü/kap (“bottle”) veya ismin kendisi gerekir.",
      },
      {
        id: "c2-01-ex6",
        type: "cloze",
        promptTr: "Kısa olumsuz onayda doğru ifadeyi seç.",
        sentence: "Will there be seats left at the door? — I'm ___.",
        options: ["afraid not", "not afraid so", "afraid no", "don't afraid so"],
        answerIndex: 0,
        fullSentence: "Will there be seats left at the door? — I'm afraid not.",
        explanation:
          "Kibarca olumsuz haber verirken “I'm afraid not” kullanılır.",
      },
      {
        id: "c2-01-ex7",
        type: "error-fix",
        promptTr: "Eksiltmedeki yanlış yardımcı fiili düzelt.",
        tokens: ["She", "has never", "visited", "Oslo,", "but her", "brother", "did."],
        errorIndex: 6,
        fixes: ["has.", "was.", "does."],
        correctFixIndex: 0,
        correctSentence:
          "She has never visited Oslo, but her brother has.",
        explanation:
          "İlk cümlenin yardımcı fiili “has” (Present Perfect) olduğu için eksiltme de “has” ile eşleşir.",
      },
    ],
  },
  {
    id: "c2-02",
    order: 27,
    level: "C2",
    title: "Metin Tutarlılığı ve İleri Söylem İşaretçileri (Cohesion)",
    subtitle: "albeit, notwithstanding, thereby, conversely, in light of ve be that as it may",
    estimatedMinutes: 7,
    tags: ["discourse markers", "albeit", "thereby", "notwithstanding", "cohesion", "bağlaçlar"],
    coreRule:
      "C2 düzeyinde fikirleri yalnızca “but / so / also” ile bağlamak yetmez; her söylem işaretçisinin kendi sözdizimi kuralı vardır: “albeit” (tam cümle almaz, sıfat/zarf/öbek alır), “thereby + V-ing” (sonuç mekanizması), “notwithstanding + isim” (rağmen), “conversely” (tam tersine), “be that as it may” (öyle olsa bile).",
    turkishBridge: {
      summary:
        "Akademik makalelerde, sözleşmelerde ve kaliteli gazetecilikte (The Economist, Nature) bu bağlayıcılar paragraflar arasındaki mantık köprüleridir. Sadece anlamlarını değil, ARKASINDAN NE ALDIKLARINI bilmek hatasız yazmanın anahtarıdır.",
      turkishLogic: "Yavaş da olsa ilerliyoruz. / Böylece maliyeti %30 düşürdük.",
      englishLogic:
        "We are progressing, albeit slowly. / ...thereby cutting costs by 30%.",
      keyTakeaway:
        "albeit + sıfat/zarf (fiilli cümle YOK!) | thereby + V-ing | notwithstanding + isim | nevertheless / nonetheless + tam cümle.",
    },
    formulas: [
      {
        label: "albeit (Gerçi / -sa da)",
        slots: [
          { role: "Ana Cümle", text: "The plan succeeded," },
          { role: "albeit + Sıfat/Zarf", text: "albeit at a higher cost.", emphasis: true },
        ],
        exampleEn: "He accepted the revision, albeit reluctantly.",
        exampleTr: "İsteksizce de olsa revizyonu kabul etti.",
      },
      {
        label: "thereby + V-ing (Bu Suretle)",
        slots: [
          { role: "Eylem", text: "They cached the audio locally," },
          { role: "thereby + V-ing", text: "thereby eliminating latency.", emphasis: true },
        ],
        exampleEn: "She automated the invoices, thereby saving six hours every week.",
        exampleTr: "Faturaları otomatikleştirdi, bu sayede her hafta altı saat kazandı.",
      },
      {
        label: "Karşıtlık & Kabul (Nevertheless / Be that as it may)",
        slots: [
          { role: "İleri Zıtlık", text: "Nevertheless / Conversely / Notwithstanding", emphasis: true },
          { role: "Kabul + Dönüş", text: "Be that as it may,", emphasis: true },
        ],
        exampleEn: "The sample size was modest; nonetheless, the pattern is striking.",
        exampleTr: "Örneklem boyutu mütevazıydı; yine de örüntü çarpıcı.",
      },
    ],
    examples: [
      {
        en: "The museum reopened last month, albeit with shorter winter hours.",
        tr: "Müze geçen ay, gerçi daha kısa kış saatleriyle de olsa, yeniden açıldı.",
        highlight: "albeit with shorter winter hours",
        context: "Albeit",
      },
      {
        en: "The ferry switched to electric propulsion, thereby slashing harbor emissions.",
        tr: "Vapur elektrikli itişe geçti ve bu sayede liman emisyonlarını sertçe düşürdü.",
        highlight: "thereby slashing",
        context: "Thereby + V-ing",
      },
      {
        en: "Notwithstanding initial skepticism, the pilot program exceeded every target.",
        tr: "Başlangıçtaki şüpheciliğe rağmen pilot program her hedefi aştı.",
        highlight: "Notwithstanding",
        context: "Resmî rağmen",
      },
      {
        en: "In light of the revised forecast, we postponed the outdoor shoot.",
        tr: "Güncellenmiş hava tahmini ışığında açık hava çekimini erteledik.",
        highlight: "In light of",
        context: "Gerekçe",
      },
      {
        en: "Urban rents rose sharply; conversely, prices in coastal towns stabilized.",
        tr: "Şehir içi kiralar hızla yükseldi; buna karşılık sahil kasabalarındaki fiyatlar dengelendi.",
        highlight: "conversely,",
        context: "Tam zıtlık",
      },
      {
        en: "The timeline was undeniably ambitious. Be that as it may, we met every milestone.",
        tr: "Takvim inkâr edilemez biçimde iddialıydı. Öyle olsa bile her kilometre taşına ulaştık.",
        highlight: "Be that as it may,",
        context: "Kabul & dönüş",
      },
      {
        en: "Whereas the earlier edition focused on theory, the new one prioritizes usage.",
        tr: "Önceki baskı teoriye odaklanırken, yeni baskı kullanımı önceliklendiriyor.",
        highlight: "Whereas",
        context: "Karşılaştırma",
      },
      {
        en: "The policy reduced waste; furthermore, it lowered municipal spending.",
        tr: "Politika atıkları azalttı; üstelik belediye harcamalarını da düşürdü.",
        highlight: "furthermore,",
        context: "Ek güçlendirme",
      },
    ],
    minimalPairs: [
      {
        title: "albeit (cümlesiz öbek) vs. although (tam cümle)",
        leftEn: "The explanation was clear, albeit brief.",
        leftTr: "Açıklama kısa da olsa berraktı.",
        rightEn: "The explanation was clear, although it was brief.",
        rightTr: "Açıklama kısa olmasına rağmen berraktı.",
        difference:
          "“Albeit” asla özne+çekimli fiil almaz (“albeit it was brief” YANLIŞ!); doğrudan sıfat/zarf/öbek alır.",
      },
      {
        title: "therefore (mantıksal sonuç) vs. thereby (araç/mekanizma)",
        leftEn: "The bridge was closed; therefore, we took the ferry.",
        leftTr: "Köprü kapalıydı; bu yüzden vapura bindik.",
        rightEn: "We took the ferry, thereby avoiding two hours of gridlock.",
        rightTr: "Vapura bindik, bu suretle iki saatlik kilitli trafikten kaçındık.",
        difference:
          "“Thereby” bir eylemin doğrudan doğurduğu mekanik sonucu V-ing ile tek cümlede bağlar.",
      },
    ],
    traps: [
      {
        wrong: "He finished the race, albeit he had a sore knee.",
        right: "He finished the race, albeit with a sore knee.",
        tr: "Ağrıyan bir dizle de olsa yarışı bitirdi.",
        why: "“Albeit” ardından çekimli fiil içeren tam cümle almaz; edat öbeği veya sıfat (“with a sore knee”) alır.",
      },
      {
        wrong: "She compressed the images, thereby reduced load time.",
        right: "She compressed the images, thereby reducing load time.",
        tr: "Görselleri sıkıştırdı, bu sayede yükleme süresini düşürdü.",
        why: "“Thereby” ardından standart olarak V-ing (“reducing”) alır.",
      },
    ],
    exercises: [
      {
        id: "c2-02-ex1",
        type: "cloze",
        promptTr: "Sıfat/zarf öbeğini zarifçe bağlayan C2 bağlacını seç.",
        sentence: "The repair worked, ___ only as a temporary measure.",
        options: ["although", "albeit", "whereas", "however"],
        answerIndex: 1,
        fullSentence: "The repair worked, albeit only as a temporary measure.",
        explanation:
          "Çekimli fiili olmayan kısa niteleme öbeği (“only as a temporary measure”) için “albeit” kusursuzdur.",
      },
      {
        id: "c2-02-ex2",
        type: "cloze",
        promptTr: "“Thereby” sonrası doğru fiil biçimini seç.",
        sentence: "The update runs offline, thereby ___ any reliance on cellular data.",
        options: ["removes", "removed", "removing", "to remove"],
        answerIndex: 2,
        fullSentence:
          "The update runs offline, thereby removing any reliance on cellular data.",
        explanation:
          "“Thereby” ardından sonuç mekanizmasını V-ing (“removing”) ile bağlar.",
      },
      {
        id: "c2-02-ex3",
        type: "contrast",
        situationTr: "“Albeit” kullanımının dilbilgisi açısından kusursuz olduğu cümleyi seç.",
        options: [
          "The town is peaceful, albeit it is somewhat remote.",
          "The town is peaceful, albeit somewhat remote.",
        ],
        answerIndex: 1,
        explanation:
          "“Albeit” özne + fiil (“it is”) almaz; doğrudan sıfat öbeği (“somewhat remote”) ile kullanılır.",
      },
      {
        id: "c2-02-ex4",
        type: "order",
        promptTr: "“Yeni kanıtlar ışığında ekip stratejisini gözden geçirdi.” cümlesini kur.",
        chunks: ["In light of", "the new evidence,", "the team", "revised", "its strategy."],
        correctSentence:
          "In light of the new evidence, the team revised its strategy.",
        explanation:
          "Resmî gerekçe öbeği “In light of + isim öbeği, ana cümle” sırasıyla kurulur.",
      },
      {
        id: "c2-02-ex5",
        type: "error-fix",
        promptTr: "“Notwithstanding” sonrası sözdizimi hatasını düzelt.",
        tokens: ["Notwithstanding", "it rained heavily,", "the outdoor", "market", "stayed", "open."],
        errorIndex: 1,
        fixes: ["the heavy rain,", "that it rained,", "to rain heavily,"],
        correctFixIndex: 0,
        correctSentence:
          "Notwithstanding the heavy rain, the outdoor market stayed open.",
        explanation:
          "“Notwithstanding” bir edattır (despite gibi); tam cümle değil isim öbeği (“the heavy rain”) alır.",
      },
      {
        id: "c2-02-ex6",
        type: "cloze",
        promptTr: "Bir önceki cümleyi kabul edip ana argümana dönen deyimi seç.",
        sentence: "The budget is tight. ___, we cannot compromise on safety.",
        options: ["Thereby", "Be that as it may", "Albeit", "Whereas"],
        answerIndex: 1,
        fullSentence:
          "The budget is tight. Be that as it may, we cannot compromise on safety.",
        explanation:
          "“Be that as it may” (= öyle olsa bile / her ne kadar öyle olsa da) önceki gerçeği kabul edip yön değiştirir.",
      },
      {
        id: "c2-02-ex7",
        type: "error-fix",
        promptTr: "“Thereby” sonrası fiil biçimini düzelt.",
        tokens: ["They", "simplified", "the menu,", "thereby", "cut", "wait times", "in half."],
        errorIndex: 4,
        fixes: ["cutting", "to cut", "cuts"],
        correctFixIndex: 0,
        correctSentence:
          "They simplified the menu, thereby cutting wait times in half.",
        explanation:
          "“Thereby” ardından sonuç eylemi V-ing (“cutting”) biçiminde gelir.",
      },
    ],
  },
  {
    id: "c2-03",
    order: 28,
    level: "C2",
    title: "İleri Artikel Nüansları ve Nominalizasyon (İsimleştirme)",
    subtitle: "in school vs. in the school, jenerik “the” ve akademik isimleştirme",
    estimatedMinutes: 7,
    tags: ["advanced articles", "zero article", "nominalization", "generic the", "akademik"],
    coreRule:
      "C2 düzeyinde artikel yalnızca belirli/belirsiz ayrımı değildir; kurumun AMACINI ayırt eder (in school / in prison = öğrenci/mahkûm olarak orada vs. in the school / in the prison = binada ziyaretçi/çalışan). Nominalizasyon ise fiil ve sıfatları soyut isim öbeklerine dönüştürerek resmî metinleri yoğun ve nesnel kılar.",
    turkishBridge: {
      summary:
        "Türkçede “Okula gidiyor” derken öğrenci mi yoksa veli mi olduğu bağlamdan çıkar; İngilizcede “go to school” (öğrenci) ile “go to the school” (bina ziyareti) tek bir “the” ile ayrılır!",
      turkishLogic: "Fiyatlar hızla arttı → Fiyatlardaki hızlı artış talebi etkiledi.",
      englishLogic:
        "Prices rose sharply → The sharp rise in prices affected demand.",
      keyTakeaway:
        "Kurum amacı (school, college, prison, church, class, bed) = THE YOK | Fiziksel bina ziyareti = THE VAR (hastane Amerikan İngilizcesinde her zaman 'in the hospital'dır).",
    },
    formulas: [
      {
        label: "Kurum Amacı vs. Fiziksel Bina",
        slots: [
          { role: "Asıl Amaç", text: "in school / in college / in prison / in bed", emphasis: true },
          { role: "Bina / Ziyaret", text: "at the school / in the prison", emphasis: true },
        ],
        exampleEn: "She went to the school to meet the principal while her son was in class.",
        exampleTr: "Oğlu dersteyken okul müdürüyle görüşmek için okul binasına gitti.",
      },
      {
        label: "Jenerik (Tür) Kullanımı",
        slots: [
          { role: "Bilimsel / Resmî", text: "The snow leopard is endangered.", emphasis: true },
          { role: "Topluluk (the + sıfat)", text: "the elderly / the unemployed", emphasis: true },
        ],
        exampleEn: "The printing press transformed how societies shared knowledge.",
        exampleTr: "Matbaa, toplumların bilgiyi paylaşma biçimini dönüştürdü.",
      },
      {
        label: "Nominalizasyon (Fiil → İsim Öbeği)",
        slots: [
          { role: "Sözlü", text: "They decided to expand rapidly." },
          { role: "Akademik", text: "Their decision to expand rapidly...", emphasis: true },
        ],
        exampleEn: "The rapid adoption of solar panels lowered grid strain.",
        exampleTr: "Güneş panellerinin hızla benimsenmesi şebeke yükünü azalttı.",
      },
    ],
    examples: [
      {
        en: "My younger sister is still in college studying biomedical engineering.",
        tr: "Küçük kız kardeşim hâlâ üniversitede biyomedikal mühendisliği okuyor.",
        highlight: "in college",
        context: "Kurum amacı (öğrenci)",
      },
      {
        en: "I'll meet you outside the school at four o'clock.",
        tr: "Saat dörtte okul binasının dışında buluşalım.",
        highlight: "the school",
        context: "Fiziksel bina",
      },
      {
        en: "The bicycle remains one of the most efficient machines ever invented.",
        tr: "Bisiklet, şimdiye dek icat edilmiş en verimli makinelerden biri olmaya devam ediyor.",
        highlight: "The bicycle",
        context: "Jenerik icat",
      },
      {
        en: "Public transit must remain accessible to the elderly and the visually impaired.",
        tr: "Toplu taşıma yaşlılar ve görme engelliler için erişilebilir kalmalıdır.",
        highlight: "the elderly and the visually impaired",
        context: "the + sıfat (çoğul!)",
        note: "“The elderly / the injured / the rich” her zaman çoğul fiil alır: “The injured were treated.”",
      },
      {
        en: "The gradual erosion of coastal cliffs threatens several historic villages.",
        tr: "Kıyı falezlerinin kademeli aşınması birkaç tarihi köyü tehdit ediyor.",
        highlight: "The gradual erosion of",
        context: "Nominalizasyon",
      },
      {
        en: "A failure to verify sources can undermine an entire investigation.",
        tr: "Kaynakları doğrulamaktaki bir başarısızlık tüm soruşturmayı zedeleyebilir.",
        highlight: "A failure to verify",
        context: "Soyut isim + a/an",
      },
      {
        en: "They sailed across the Mediterranean and hiked in the Alps.",
        tr: "Akdeniz'i yelkenliyle geçtiler ve Alpler'de yürüyüş yaptılar.",
        highlight: "the Mediterranean ... the Alps",
        context: "Coğrafi “the”",
        note: "Denizler, nehirler ve sıradağlar “the” alır; tek dağ (Mount Ağrı) ve tek göl (Lake Van) almaz.",
      },
      {
        en: "She was appointed chair of the ethics committee.",
        tr: "Etik kurulunun başkanlığına atandı.",
        highlight: "appointed chair",
        context: "Tekil makam (zero article)",
        note: "Tek kişilik resmî unvan/makam atamalarında “the/a” düşebilir: elected president / appointed chair.",
      },
    ],
    minimalPairs: [
      {
        title: "go to prison (mahkûm) vs. go to the prison (ziyaretçi/görevli)",
        leftEn: "He went to prison for tax fraud.",
        leftTr: "Vergi kaçakçılığından hapse girdi. (Mahkûm)",
        rightEn: "The journalist went to the prison to interview the warden.",
        rightTr: "Gazeteci müdürle röportaj yapmak için cezaevine gitti. (Ziyaretçi)",
        difference:
          "Kurumun asli rolü (öğrenci, hasta, mahkûm) için artikel düşer; ziyaretçi/bina için “the” gelir.",
      },
      {
        title: "the poor (çoğul topluluk) vs. a poor person (tekil)",
        leftEn: "The unemployed face rising living costs.",
        leftTr: "İşsizler artan yaşam maliyetleriyle karşı karşıya. (Çoğul fiil: face)",
        rightEn: "An unemployed worker applied for the grant.",
        rightTr: "İşsiz bir çalışan hibe için başvurdu. (Tekil isim gerekir)",
        difference:
          "“The + sıfat” tekil kişi için kullanılmaz; her zaman bütün bir grubu (çoğul) ifade eder.",
      },
    ],
    traps: [
      {
        wrong: "The wounded was taken to the nearest clinic.",
        right: "The wounded were taken to the nearest clinic.",
        tr: "Yaralılar en yakın kliniğe götürüldü.",
        why: "“The + sıfat” (the wounded, the elderly, the blind) daima ÇOĞUL kabul edilir ve çoğul fiil (“were”) alır.",
      },
      {
        wrong: "We climbed the Mount Erciyes last summer.",
        right: "We climbed Mount Erciyes last summer.",
        tr: "Geçen yaz Erciyes Dağı'na tırmandık.",
        why: "Sıradağlar “the” alır (the Taurus Mountains, the Alps), ama tekil dağ zirveleri (Mount Erciyes) almaz.",
      },
    ],
    exercises: [
      {
        id: "c2-03-ex1",
        type: "cloze",
        promptTr: "Veli olarak okul binasına yapılan ziyarette doğru artikeli seç.",
        sentence: "Parents were invited to ___ school to inspect the new science lab.",
        options: ["a", "the", "— (artikel yok)", "an"],
        answerIndex: 1,
        fullSentence:
          "Parents were invited to the school to inspect the new science lab.",
        explanation:
          "Veliler öğrenci olarak değil binayı ziyaret için gittiklerinden “the school” kullanılır.",
      },
      {
        id: "c2-03-ex2",
        type: "cloze",
        promptTr: "“The + sıfat” topluluk öznesiyle doğru fiil uyumunu seç.",
        sentence: "The newly arrived ___ given a welcome kit at the desk.",
        options: ["was", "were", "is", "has been"],
        answerIndex: 1,
        fullSentence:
          "The newly arrived were given a welcome kit at the desk.",
        explanation:
          "“The + sıfat/ortaç” bir insan grubunu ifade eder ve daima çoğul fiil (“were”) alır.",
      },
      {
        id: "c2-03-ex3",
        type: "contrast",
        situationTr: "Coğrafi artikel kuralına göre kusursuz olan cümleyi seç.",
        options: [
          "We crossed the Lake Van before hiking in Alps.",
          "We crossed Lake Van before hiking in the Alps.",
        ],
        answerIndex: 1,
        explanation:
          "Tekil göller (“Lake Van”) artikel almaz; sıradağlar (“the Alps”) mutlaka “the” alır.",
      },
      {
        id: "c2-03-ex4",
        type: "order",
        promptTr: "“Enerji maliyetlerindeki ani yükseliş birçok fabrikayı etkiledi.” (nominalizasyon) cümlesini kur.",
        chunks: ["The sudden", "surge in", "energy costs", "affected", "many factories."],
        correctSentence: "The sudden surge in energy costs affected many factories.",
        explanation:
          "Fiil yerine nominalize isim öbeği (“The sudden surge in energy costs”) cümleyi akademik ve özlü kılar.",
      },
      {
        id: "c2-03-ex5",
        type: "error-fix",
        promptTr: "“The + sıfat” yapısındaki özne-fiil uyumunu düzelt.",
        tokens: ["The", "elderly", "deserves", "quieter,", "safer", "sidewalks."],
        errorIndex: 2,
        fixes: ["deserve", "is deserving", "has deserved"],
        correctFixIndex: 0,
        correctSentence: "The elderly deserve quieter, safer sidewalks.",
        explanation:
          "“The elderly” çoğul bir grubu ifade eder; bu yüzden fiil -s almaz (“deserve”).",
      },
      {
        id: "c2-03-ex6",
        type: "cloze",
        promptTr: "Tekil resmî makam/unvan atamasındaki doğal C2 kullanımı seç.",
        sentence: "After ten years on the faculty, she was elected ___ of the department.",
        options: ["dean", "a dean of the", "the a dean", "deans"],
        answerIndex: 0,
        fullSentence:
          "After ten years on the faculty, she was elected dean of the department.",
        explanation:
          "“Elect / appoint / name” sonrası tek kişilik makam unvanında artikel atılabilir (“elected dean”).",
      },
      {
        id: "c2-03-ex7",
        type: "error-fix",
        promptTr: "Coğrafi özel isimdeki artikel hatasını düzelt.",
        tokens: ["The", "Mount Everest", "attracts", "climbers", "from", "every continent."],
        errorIndex: 0,
        fixes: ["(kaldır)", "A", "An"],
        correctFixIndex: 0,
        correctSentence:
          "Mount Everest attracts climbers from every continent.",
        explanation:
          "Tekil dağ isimleri (“Mount Everest”) “the” artikeli almaz.",
      },
    ],
  },
  {
    id: "c2-04",
    order: 29,
    level: "C2",
    title: "Üslup Kaydırma, İnce Kip Nüansları ve Pragmatik Yapılar",
    subtitle: "will/would ile inat ve alışkanlık, might as well, can't help but, need hardly",
    estimatedMinutes: 7,
    tags: ["modal nuances", "might as well", "would habit", "pragmatics", "register"],
    coreRule:
      "C2 düzeyinde modal fiiller yalnızca zaman veya izin değil, konuşmacının TAVRINI taşır: vurgulu “will / would” sinir bozucu ısrarı (“He will leave the lights on”), “might as well” eldeki koşullarda mantıklı seçeneği (“we might as well walk”), “can't help + V-ing / can't help but + V1” engellenemeyen tepkiyi anlatır.",
    turkishBridge: {
      summary:
        "Türkçedeki “Madem buradayız yürüyelim bari” (might as well), “Gülmeden edemedim” (couldn't help laughing), “İlle de kendi bildiğini okur” (he will insist) gibi doğal konuşma incelikleri ana dili İngilizce olanların günlük imzasıdır.",
      turkishLogic: "Madem bekleyeceğiz, bir kahve içelim bari. / Gülmeden edemedim.",
      englishLogic:
        "We might as well grab a coffee while we wait. / I couldn't help laughing.",
      keyTakeaway:
        "can't help + V-ing (“can't help smiling”) | can't help but + V1 (“can't help but smile”). İkisi aynı anlamda ama fiil biçimi farklı!",
    },
    formulas: [
      {
        label: "might as well (Bari / Madem öyle)",
        slots: [
          { role: "Koşul", text: "Since the bus is gone," },
          { role: "Kalıp", text: "we might as well + V1", emphasis: true },
        ],
        exampleEn: "Since the ferry is delayed, we might as well explore the pier.",
        exampleTr: "Vapur rötar yaptığına göre bari iskeleyi gezelim.",
      },
      {
        label: "can't help vs. can't help but",
        slots: [
          { role: "V-ing", text: "couldn't help noticing", emphasis: true },
          { role: "but + V1", text: "couldn't help but notice", emphasis: true },
        ],
        exampleEn: "I couldn't help admiring how calm she stayed during the debate.",
        exampleTr: "Tartışma boyunca ne kadar sakin kaldığına hayran olmadan edemedim.",
      },
      {
        label: "Alışkanlık / İnat (will / would)",
        slots: [
          { role: "Geçmiş alışkanlık", text: "We would sit by the harbor for hours.", emphasis: true },
          { role: "Israr/İnat", text: "The door just won't shut properly.", emphasis: true },
        ],
        exampleEn: "My car won't start whenever the temperature drops below zero.",
        exampleTr: "Sıcaklık sıfırın altına ne zaman düşse arabam bir türlü çalışmıyor.",
      },
    ],
    examples: [
      {
        en: "We're already halfway there, so we might as well finish the trail.",
        tr: "Zaten yolu yarıladık, bari patikayı tamamlayalım.",
        highlight: "might as well finish",
        context: "Might as well",
      },
      {
        en: "You may well find that the offline mode feels faster than the cloud version.",
        tr: "Çevrimdışı modun bulut sürümden daha hızlı hissettirdiğini pekâlâ görebilirsin.",
        highlight: "may well find",
        context: "Güçlü olasılık",
        note: "“May/might well” = “oldukça muhtemel / pekâlâ olabilir”.",
      },
      {
        en: "She couldn't help smiling when she saw her nephew's drawing.",
        tr: "Yeğeninin çizimini görünce gülümsemeden edemedi.",
        highlight: "couldn't help smiling",
        context: "Engellenemeyen tepki",
      },
      {
        en: "On summer evenings, my grandfather would tell stories on the porch.",
        tr: "Yaz akşamlarında dedem verandada hikâyeler anlatırdı.",
        highlight: "would tell",
        context: "Nostaljik alışkanlık",
        note: "“Would” geçmiş alışkanlıkta yalnızca EYLEM fiilleriyle kullanılır; durum fiillerinde (“used to live”) kullanılmaz.",
      },
      {
        en: "No matter how hard I push, this window simply won't open.",
        tr: "Ne kadar sert itsem de bu pencere bir türlü açılmıyor.",
        highlight: "simply won't open",
        context: "İnat / Direnç (won't)",
      },
      {
        en: "I need hardly remind you how critical accuracy is in this release.",
        tr: "Bu sürümde doğruluğun ne kadar kritik olduğunu sana hatırlatmama herhalde gerek yok.",
        highlight: "need hardly remind",
        context: "Resmî nüans",
      },
      {
        en: "If you will leave your wet umbrella on the desk, papers are bound to get ruined.",
        tr: "Islak şemsiyeni masada bırakmakta ısrar edersen kâğıtların mahvolması kaçınılmaz.",
        highlight: "If you will leave",
        context: "İnat koşulu",
        note: "İstisnai C2 kullanımı: “If you will...” = “...yapmakta inat edersen” (gelecek değil, irade!).",
      },
      {
        en: "Try as I might, I can't help but feel we overlooked a simpler approach.",
        tr: "Ne kadar uğraşsam da daha basit bir yaklaşımı gözden kaçırdığımızı hissetmeden edemiyorum.",
        highlight: "can't help but feel",
        context: "Üslup",
      },
    ],
    minimalPairs: [
      {
        title: "used to (durum + eylem) vs. would (yalnızca eylem alışkanlığı)",
        leftEn: "We used to live in a wooden house near the harbor.",
        leftTr: "Eskiden limanın yakınında ahşap bir evde yaşardık. (Durum → used to ✓)",
        rightEn: "Every Sunday we would walk down to the pier for tea.",
        rightTr: "Her pazar çay içmek için iskeleye yürürdük. (Tekrarlanan eylem → would ✓)",
        difference:
          "“We would live in Izmir” YANLIŞTIR; durumlar için “used to”, tekrarlanan geçmiş eylemler için “would” kullanılır.",
      },
      {
        title: "may well (kuvvetle muhtemel) vs. may as well (bari öyle yapalım)",
        leftEn: "Prices may well rise again before winter.",
        leftTr: "Kıştan önce fiyatlar pekâlâ yeniden artabilir.",
        rightEn: "It's raining anyway, so we may as well stay in and read.",
        rightTr: "Nasıl olsa yağmur yağıyor, bari evde kalıp kitap okuyalım.",
        difference:
          "Tek bir “as” kelimesi anlamı tamamen değiştirir: may well = güçlü olasılık; may as well = madem öyle bari.",
      },
    ],
    traps: [
      {
        wrong: "When I was a child, I would have a red bicycle.",
        right: "When I was a child, I used to have a red bicycle.",
        tr: "Çocukken kırmızı bir bisikletim vardı.",
        why: "Sahiplik (“have”) bir durum fiilidir; geçmiş alışkanlık “would” durum fiilleriyle kullanılmaz, “used to” gerekir.",
      },
      {
        wrong: "I couldn't help to laugh at his impression.",
        right: "I couldn't help laughing at his impression.",
        tr: "Onun taklidine gülmeden edemedim.",
        why: "“Can't help” ardından “to V1” değil V-ing (“laughing”) veya “but + V1” (“but laugh”) alır.",
      },
    ],
    exercises: [
      {
        id: "c2-04-ex1",
        type: "cloze",
        promptTr: "“Madem öyle bari...” anlamındaki doğru kalıbı seç.",
        sentence: "The shop closes in ten minutes; we ___ go in now.",
        options: ["may well", "might as well", "need hardly", "would rather to"],
        answerIndex: 1,
        fullSentence:
          "The shop closes in ten minutes; we might as well go in now.",
        explanation:
          "Mevcut koşullarda en mantıklı seçeneği “might/may as well + V1” ifade eder.",
      },
      {
        id: "c2-04-ex2",
        type: "cloze",
        promptTr: "“Can't help” sonrası doğru fiil biçimini seç.",
        sentence: "Reading his early letters, I couldn't help ___ how optimistic he was.",
        options: ["to notice", "noticing", "noticed", "notice"],
        answerIndex: 1,
        fullSentence:
          "Reading his early letters, I couldn't help noticing how optimistic he was.",
        explanation:
          "“Can't/couldn't help” ardından V-ing (“noticing”) alır.",
      },
      {
        id: "c2-04-ex3",
        type: "contrast",
        situationTr: "Geçmişteki bir durumdan (yaşadığın yerden) söz eden doğru cümleyi seç.",
        options: [
          "My grandparents would own a small orchard near Bursa.",
          "My grandparents used to own a small orchard near Bursa.",
        ],
        answerIndex: 1,
        explanation:
          "“Own” bir durum fiilidir; geçmiş durumlarda “would” yerine “used to” zorunludur.",
      },
      {
        id: "c2-04-ex4",
        type: "order",
        promptTr: "“Bu eski kilit bir türlü dönmüyor.” (direnç nüansı) cümlesini kur.",
        chunks: ["This old lock", "simply", "won't", "turn."],
        correctSentence: "This old lock simply won't turn.",
        explanation:
          "Cansız nesnelerin çalışmamakta direnmesi “won't + V1” ile son derece doğal ifade edilir.",
      },
      {
        id: "c2-04-ex5",
        type: "error-fix",
        promptTr: "“Can't help but” kalıbındaki fiil biçimini düzelt.",
        tokens: ["You", "can't help but", "admiring", "their", "quiet", "persistence."],
        errorIndex: 2,
        fixes: ["admire", "to admire", "admired"],
        correctFixIndex: 0,
        correctSentence:
          "You can't help but admire their quiet persistence.",
        explanation:
          "“Can't help” + V-ing alır ama “can't help BUT” + yalın fiil (“admire”) ister.",
      },
      {
        id: "c2-04-ex6",
        type: "cloze",
        promptTr: "“Pekâlâ / kuvvetle muhtemel” anlamındaki kip öbeğini seç.",
        sentence: "With this tailwind, our flight ___ arrive ahead of schedule.",
        options: ["may well", "might as well", "won't help", "used to"],
        answerIndex: 0,
        fullSentence:
          "With this tailwind, our flight may well arrive ahead of schedule.",
        explanation:
          "“May/might well” güçlü bir olasılığı ölçülü ama net biçimde ifade eder.",
      },
      {
        id: "c2-04-ex7",
        type: "error-fix",
        promptTr: "Geçmiş durum alışkanlığındaki kip hatasını düzelt.",
        tokens: ["Before", "moving abroad,", "she", "would live", "right next", "to the ferry pier."],
        errorIndex: 3,
        fixes: ["used to live", "would living", "is used to live"],
        correctFixIndex: 0,
        correctSentence:
          "Before moving abroad, she used to live right next to the ferry pier.",
        explanation:
          "“Live” durum bildirdiği için geçmiş alışkanlıkta “would live” yerine “used to live” kullanılır.",
      },
    ],
  },
  {
    id: "c2-05",
    order: 30,
    level: "C2",
    title: "İleri Devrik Üslup, Koşullu Zenginlik ve Kalıplaşmış Sözdizimi",
    subtitle: "So/Such... that devrikliği, Much as..., Try as he might, Lest ve Come what may",
    estimatedMinutes: 7,
    tags: ["stylistic inversion", "so such inversion", "much as", "lest", "come what may"],
    coreRule:
      "C2 ustalığında üslup ve ritim sözdizimiyle yönetilir: “So compelling was the evidence that...” ve “Such was the demand that...” yoğunluğu zirveye taşır; “Much as I admire...”, “Try as he might...” ve “Come what may” (ne olursa olsun) yüksek düzeyde akıcı ve zarif geçişler kurar.",
    turkishBridge: {
      summary:
        "Türkçede “Ne kadar uğraşsa da başaramadı”, “Talep öylesine yüksekti ki stoklar bir saatte tükendi”, “Ne olursa olsun” gibi güçlü retorik kalıpların İngilizcedeki en etkili, üst düzey karşılıkları bunlardır.",
      turkishLogic: "Fikrini ne kadar takdir etsem de katılamıyorum. / Ne olursa olsun devam edeceğiz.",
      englishLogic:
        "Much as I admire your idea, I must disagree. / Come what may, we will continue.",
      keyTakeaway:
        "“So + sıfat/zarf + be/yardımcı + özne + that” | “Such + be + isim öbeği + that”. “Lest” (= -mesin diye) arkasından yalın Subjunctive fiil alır!",
    },
    formulas: [
      {
        label: "So / Such Devrik Vurgu",
        slots: [
          { role: "So + Sıfat", text: "So intense was the storm", emphasis: true },
          { role: "Such + İsim", text: "Such was the impact", emphasis: true },
          { role: "Sonuç", text: "that + cümle" },
        ],
        exampleEn: "So clear was her explanation that nobody needed to ask twice.",
        exampleTr: "Açıklaması öylesine berraktı ki kimsenin iki kez sormasına gerek kalmadı.",
      },
      {
        label: "Zıtlık Öne Çekme (Much as / Try as)",
        slots: [
          { role: "Kalıp 1", text: "Much as I respect his work,", emphasis: true },
          { role: "Kalıp 2", text: "Try as they might,", emphasis: true },
        ],
        exampleEn: "Try as we might, we couldn't decode the damaged tape.",
        exampleTr: "Ne kadar uğraşsak da hasarlı bandı çözemedik.",
      },
      {
        label: "Kalıplaşmış Üst Düzey Sözdizimi",
        slots: [
          { role: "Koşulsuz", text: "Come what may / Be that as it may", emphasis: true },
          { role: "Önlem", text: "lest + özne + (should) V1", emphasis: true },
        ],
        exampleEn: "She double-checked every figure lest a single error slip through.",
        exampleTr: "Tek bir hata bile gözden kaçmasın diye her rakamı iki kez kontrol etti.",
      },
    ],
    examples: [
      {
        en: "So overwhelming was the response that the server crashed within minutes.",
        tr: "Tepki öylesine yoğundu ki sunucu dakikalar içinde çöktü.",
        highlight: "So overwhelming was the response that",
        context: "So-devrik",
      },
      {
        en: "Such was the precision of the craft that visitors mistook it for machine work.",
        tr: "İşçiliğin hassasiyeti öylesine yüksekti ki ziyaretçiler onu makine işi sandı.",
        highlight: "Such was the precision",
        context: "Such-devrik",
      },
      {
        en: "Much as I enjoy coastal towns in summer, I prefer them in quiet October.",
        tr: "Yazın sahil kasabalarını ne kadar sevsem de sakin ekim ayında onları tercih ederim.",
        highlight: "Much as I enjoy",
        context: "Much as",
      },
      {
        en: "Hard as she tried, she could not recall the name of the street.",
        tr: "Ne kadar uğraştıysa da sokağın adını hatırlayamadı.",
        highlight: "Hard as she tried,",
        context: "Zarf + as",
      },
      {
        en: "Come what may, we will honor our commitment to offline privacy.",
        tr: "Ne olursa olsun, çevrimdışı gizlilik taahhüdümüze sadık kalacağız.",
        highlight: "Come what may,",
        context: "Kalıp",
      },
      {
        en: "He spoke in a whisper lest he wake the sleeping child.",
        tr: "Uyuyan çocuğu uyandırmasın diye fısıltıyla konuştu.",
        highlight: "lest he wake",
        context: "Lest + Subjunctive",
        note: "“Lest” zaten “-mesin diye” olumsuzluk taşır; ayrıca “not” almaz ve fiil yalın (wake) kalır.",
      },
      {
        en: "Strange though it may sound, silence actually boosted the team's creativity.",
        tr: "Kulağa tuhaf gelse de sessizlik ekibin yaratıcılığını gerçekten artırdı.",
        highlight: "Strange though it may sound,",
        context: "Sıfat + though",
      },
      {
        en: "Far be it from me to question your judgment, yet the data suggests otherwise.",
        tr: "Yargınızı sorgulamak bana düşmez ama veriler aksini gösteriyor.",
        highlight: "Far be it from me",
        context: "Diplomatik kalıp",
      },
    ],
    minimalPairs: [
      {
        title: "So + sıfat/zarf devrik vs. Such + isim öbeği devrik",
        leftEn: "So fierce was the wind that ferries stayed in port.",
        leftTr: "Rüzgâr öylesine sertti ki vapurlar limanda kaldı.",
        rightEn: "Such was the force of the wind that ferries stayed in port.",
        rightTr: "Rüzgârın gücü öylesine büyüktü ki vapurlar limanda kaldı.",
        difference:
          "Sıfatla başlarken “So + sıfat + was/is”, isim öbeğiyle başlarken “Such + was/is + isim” kullanılır.",
      },
      {
        title: "in case (günlük tedbir) vs. lest (yüksek/resmî önlem)",
        leftEn: "I wrote the code down in case I forget it.",
        leftTr: "Unuturum diye kodu not ettim. (Günlük)",
        rightEn: "I noted the code down lest I forget it.",
        rightTr: "Unutmayayım diye kodu not ettim. (Edebî/resmî + yalın fiil)",
        difference:
          "“Lest” olumsuz amaç (“-mesin diye”) taşır ve her zaman Subjunctive yalın fiille kullanılır.",
      },
    ],
    traps: [
      {
        wrong: "So loud the music was that we couldn't hear each other.",
        right: "So loud was the music that we couldn't hear each other.",
        tr: "Müzik öylesine yüksekti ki birbirimizi duyamadık.",
        why: "“So + sıfat” cümle başına çekildiğinde fiil ve özne mutlaka devrilir (“was the music”).",
      },
      {
        wrong: "He left early lest he shouldn't miss the ferry.",
        right: "He left early lest he miss the ferry.",
        tr: "Vapuru kaçırmasın diye erken çıktı.",
        why: "“Lest” zaten olumsuz anlam taşır (“kaçırmasın diye”); yanına “not / shouldn't” eklenmez.",
      },
    ],
    exercises: [
      {
        id: "c2-05-ex1",
        type: "cloze",
        promptTr: "Sıfatla başlayan devrik vurgu yapısını tamamla.",
        sentence: "So persuasive ___ that the entire panel voted unanimously.",
        options: [
          "her argument was",
          "was her argument",
          "did her argument",
          "her argument had",
        ],
        answerIndex: 1,
        fullSentence:
          "So persuasive was her argument that the entire panel voted unanimously.",
        explanation:
          "Cümle “So + sıfat” ile başladığında “be + özne” (“was her argument”) devrik sırası zorunludur.",
      },
      {
        id: "c2-05-ex2",
        type: "cloze",
        promptTr: "İsim öbeğiyle kurulan devrik vurgu sözcüğünü seç.",
        sentence: "___ was the demand for the workshop that they opened two extra dates.",
        options: ["So", "Such", "Very", "Too"],
        answerIndex: 1,
        fullSentence:
          "Such was the demand for the workshop that they opened two extra dates.",
        explanation:
          "Doğrudan “was + isim öbeği” önüne gelen devrik vurgu sözcüğü “Such”tır.",
      },
      {
        id: "c2-05-ex3",
        type: "contrast",
        situationTr: "“Lest” bağlacının kusursuz C2 kullanımını seç.",
        options: [
          "She reviewed the contract carefully lest a clause not be overlooked.",
          "She reviewed the contract carefully lest a clause be overlooked.",
        ],
        answerIndex: 1,
        explanation:
          "“Lest” zaten olumsuzluk taşır ve ardından olumlu Subjunctive (“be overlooked”) alır.",
      },
      {
        id: "c2-05-ex4",
        type: "order",
        promptTr: "“Onun yaklaşımını ne kadar takdir etsem de bütçe izin vermiyor.” cümlesini kur.",
        chunks: ["Much as", "I admire", "her approach,", "the budget", "won't allow it."],
        correctSentence:
          "Much as I admire her approach, the budget won't allow it.",
        explanation:
          "“Much as + özne + fiil, ana cümle” zarif ve üst düzey bir zıtlık açılışıdır.",
      },
      {
        id: "c2-05-ex5",
        type: "error-fix",
        promptTr: "“So + sıfat” devrikliğindeki sıra hatasını düzelt.",
        tokens: ["So", "swift", "the recovery was", "that", "analysts", "revised", "their models."],
        errorIndex: 2,
        fixes: ["was the recovery", "did the recovery", "the recovery"],
        correctFixIndex: 0,
        correctSentence:
          "So swift was the recovery that analysts revised their models.",
        explanation:
          "“So swift” başa geldiğinde özne ile fiil yer değiştirir: “was the recovery”.",
      },
      {
        id: "c2-05-ex6",
        type: "cloze",
        promptTr: "“Ne olursa olsun” anlamındaki kalıplaşmış C2 ifadesini seç.",
        sentence: "___, we will stand by the schedule we promised.",
        options: ["Come what may", "Came what might", "Coming what may", "What may come it"],
        answerIndex: 0,
        fullSentence:
          "Come what may, we will stand by the schedule we promised.",
        explanation:
          "“Come what may” değişmez, kalıplaşmış bir C2 subjunctive ifadesidir.",
      },
      {
        id: "c2-05-ex7",
        type: "error-fix",
        promptTr: "“Try as...” kalıbındaki kip hatasını düzelt.",
        tokens: ["Try", "as he", "can,", "he couldn't", "convince", "the committee."],
        errorIndex: 2,
        fixes: ["might,", "will,", "does,"],
        correctFixIndex: 0,
        correctSentence:
          "Try as he might, he couldn't convince the committee.",
        explanation:
          "Geçmiş ana cümleyle (“couldn't”) kalıplaşmış ifade “Try as he might” şeklinde kurulur.",
      },
    ],
  },
];
