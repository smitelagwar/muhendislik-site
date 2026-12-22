import type { GrammarUnit } from "./grammar-types";

export const GRAMMAR_UNITS_B1: readonly GrammarUnit[] = [
  {
    id: "b1-01",
    order: 11,
    level: "B1",
    title: "Present Perfect Simple (have/has + V3) vs. Past Simple",
    subtitle: "Geçmişten bugüne uzanan köprü, for/since ve bitmemiş zaman dilimleri",
    estimatedMinutes: 7,
    tags: ["present perfect", "past simple", "for since", "already yet", "been gone"],
    coreRule:
      "Present Perfect (have/has + V3) olayın tam ne zaman olduğuyla değil, ŞU ANLA BAĞIYLA ilgilenir: yaşam deneyimi, sonucu hâlâ görülen olay veya henüz bitmemiş bir zaman dilimi (today, this week, so far). Belirli bir geçmiş zaman (yesterday, in 2021, last night) verildiyse Past Simple zorunludur.",
    turkishBridge: {
      summary:
        "Türkçede “Anahtarımı kaybettim” tek bir -di ekidir. İngilizcede anahtar hâlâ kayıpsa (şimdi kapıda kaldın) Present Perfect (“I've lost my key”), dün kaybedip sonra bulduysan Past Simple (“I lost my key yesterday”) seçilir.",
      turkishLogic: "“Üç yıldır burada yaşıyorum.” (Şimdiki zamanla söyleriz)",
      englishLogic:
        "“I have lived here for three years.” (“I am living here for 3 years” YANLIŞ!)",
      keyTakeaway:
        "FOR + süre uzunluğu (for two weeks, for ages) | SINCE + başlangıç noktası (since Monday, since 2020).",
    },
    formulas: [
      {
        label: "Olumlu & Olumsuz",
        slots: [
          { role: "Özne", text: "I/We · He/She" },
          { role: "Yardımcı", text: "have/haven't · has/hasn't", emphasis: true },
          { role: "Fiil (V3)", text: "seen / finished / written", emphasis: true },
        ],
        exampleEn: "She has already sent the updated contract.",
        exampleTr: "Güncellenmiş sözleşmeyi çoktan gönderdi.",
      },
      {
        label: "Soru & Belirteçler",
        slots: [
          { role: "Soru", text: "Have/Has + özne + (ever) + V3?", emphasis: true },
          { role: "Son", text: "yet / so far / recently", emphasis: true },
        ],
        exampleEn: "Have you ever tried making sourdough bread at home?",
        exampleTr: "Hiç evde ekşi mayalı ekmek yapmayı denedin mi?",
      },
      {
        label: "for vs. since",
        slots: [
          { role: "FOR (Süre)", text: "for 10 minutes / for five years", emphasis: true },
          { role: "SINCE (Başlangıç)", text: "since 9:00 / since I moved here", emphasis: true },
        ],
        exampleEn: "We've known each other since university.",
        exampleTr: "Üniversiteden beri birbirimizi tanıyoruz.",
      },
    ],
    examples: [
      {
        en: "I've just finished reading the book you lent me.",
        tr: "Bana ödünç verdiğin kitabı az önce bitirdim.",
        highlight: "I've just finished",
        context: "Az önce (just)",
      },
      {
        en: "Have they announced the exam results yet?",
        tr: "Sınav sonuçlarını henüz açıkladılar mı?",
        highlight: "Have they announced ... yet",
        context: "Soru (yet)",
      },
      {
        en: "We haven't heard back from the landlord yet.",
        tr: "Ev sahibinden henüz bir yanıt almadık.",
        highlight: "haven't heard ... yet",
        context: "Olumsuz (yet)",
      },
      {
        en: "He has worked at this hospital for eight years.",
        tr: "Sekiz yıldır bu hastanede çalışıyor.",
        highlight: "has worked ... for eight years",
        context: "Süre (for)",
      },
      {
        en: "Nothing has changed here since 2018.",
        tr: "2018'den beri burada hiçbir şey değişmedi.",
        highlight: "has changed ... since 2018",
        context: "Başlangıç (since)",
      },
      {
        en: "I've had three cups of coffee today.",
        tr: "Bugün üç fincan kahve içtim. (Gün henüz bitmedi)",
        highlight: "I've had ... today",
        context: "Bitmemiş zaman",
      },
      {
        en: "I visited Lisbon in 2022, and I loved the tram rides.",
        tr: "2022'de Lizbon'u ziyaret ettim ve tramvay yolculuklarına bayıldım.",
        highlight: "visited ... in 2022",
        context: "Past Simple (Kesin tarih)",
        note: "Kesin bitmiş tarih (“in 2022”) geldiği için Past Simple zorunludur.",
      },
      {
        en: "She's been to Japan twice, but right now her brother has gone to Kyoto.",
        tr: "Japonya'da iki kez bulundu (gitti-geldi), ama şu an erkek kardeşi Kyoto'ya gitti (hâlâ orada).",
        highlight: "been to ... has gone to",
        context: "been vs. gone",
      },
    ],
    minimalPairs: [
      {
        title: "Present Perfect (etkisi sürüyor) vs. Past Simple (bitti/kapandı)",
        leftEn: "I've lived in Ankara for six years.",
        leftTr: "Altı yıldır Ankara'da yaşıyorum. (Hâlâ oradayım)",
        rightEn: "I lived in Ankara for six years.",
        rightTr: "Altı yıl Ankara'da yaşadım. (Artık başka yerdeyim)",
        difference:
          "İkisi de “for six years” alabilir ama Present Perfect durumun hâlâ devam ettiğini bildirir.",
      },
      {
        title: "has been to (gitti-döndü) vs. has gone to (gitti-hâlâ orada)",
        leftEn: "Emre has been to the pharmacy.",
        leftTr: "Emre eczaneye gitti geldi. (Şimdi burada)",
        rightEn: "Emre has gone to the pharmacy.",
        rightTr: "Emre eczaneye gitti. (Henüz dönmedi)",
        difference:
          "Deneyim ve gidip gelme için “been to”, şu an orada olma durumu için “gone to” kullanılır.",
      },
    ],
    traps: [
      {
        wrong: "I have seen him yesterday morning.",
        right: "I saw him yesterday morning.",
        tr: "Onu dün sabah gördüm.",
        why: "“Yesterday, last week, two days ago” gibi bitmiş geçmiş zaman ifadeleriyle Present Perfect kullanılmaz.",
      },
      {
        wrong: "I am studying English since two years.",
        right: "I have studied English for two years.",
        tr: "İki yıldır İngilizce çalışıyorum.",
        why: "Hem süre uzunluğu için “since” değil “for” gerekir, hem de geçmişten bugüne uzanan süre Present Perfect ister.",
      },
      {
        wrong: "She has been to Rome last summer.",
        right: "She went to Rome last summer.",
        tr: "Geçen yaz Roma'ya gitti.",
        why: "“Last summer” belirli bir bitmiş zamandır → Past Simple (“went”).",
      },
    ],
    exercises: [
      {
        id: "b1-01-ex1",
        type: "cloze",
        promptTr: "Geçmişten bugüne süren başlangıç noktasını seç.",
        sentence: "My neighbor has owned that bookstore ___ 2014.",
        options: ["for", "since", "from", "ago"],
        answerIndex: 1,
        fullSentence: "My neighbor has owned that bookstore since 2014.",
        explanation:
          "2014 bir başlangıç noktasıdır; bu yüzden “for” değil “since” kullanılır.",
      },
      {
        id: "b1-01-ex2",
        type: "cloze",
        promptTr: "Belirli bitmiş zamana dikkat ederek doğru kipi seç.",
        sentence: "We ___ that documentary last Friday evening.",
        options: ["have watched", "watched", "have been watching", "watch"],
        answerIndex: 1,
        fullSentence: "We watched that documentary last Friday evening.",
        explanation:
          "“Last Friday evening” bitmiş belirli bir geçmiş zamandır → Past Simple (“watched”).",
      },
      {
        id: "b1-01-ex3",
        type: "contrast",
        situationTr:
          "Patronun masasında değil; toplantı için Boston'a gitti ve hâlâ orada.",
        options: [
          "She has been to Boston for a conference.",
          "She has gone to Boston for a conference.",
        ],
        answerIndex: 1,
        explanation:
          "Kişi gittiği yerde hâlâ bulunuyorsa “has gone to” kullanılır.",
      },
      {
        id: "b1-01-ex4",
        type: "order",
        promptTr: "“Raporu henüz bitirmedim.” cümlesini kur.",
        chunks: ["I", "haven't", "finished", "the report", "yet."],
        correctSentence: "I haven't finished the report yet.",
        explanation:
          "“Yet” olumsuz cümle ve sorularda genellikle cümlenin en sonunda yer alır.",
      },
      {
        id: "b1-01-ex5",
        type: "error-fix",
        promptTr: "Süre + zaman uyumsuzluğunu bul ve düzelt.",
        tokens: ["We", "know", "each other", "for", "ten", "years."],
        errorIndex: 1,
        fixes: ["have known", "are knowing", "knew"],
        correctFixIndex: 0,
        correctSentence: "We have known each other for ten years.",
        explanation:
          "Geçmişte başlayıp hâlâ süren durumlar “for ten years” ile Present Perfect (“have known”) alır.",
      },
      {
        id: "b1-01-ex6",
        type: "cloze",
        promptTr: "Soru cümlesinde “hiç” anlamını veren belirteci seç.",
        sentence: "Have you ___ forgotten your passport at home?",
        options: ["never", "yet", "ever", "since"],
        answerIndex: 2,
        fullSentence: "Have you ever forgotten your passport at home?",
        explanation:
          "Yaşam deneyimi sorularında “hiç” anlamı “ever” ile verilir.",
      },
      {
        id: "b1-01-ex7",
        type: "error-fix",
        promptTr: "Bitmiş zaman belirteciyle yapılan kipi düzelt.",
        tokens: ["He", "has arrived", "in", "Istanbul", "two", "days", "ago."],
        errorIndex: 1,
        fixes: ["arrived", "has been arriving", "arrives"],
        correctFixIndex: 0,
        correctSentence: "He arrived in Istanbul two days ago.",
        explanation:
          "“Two days ago” kesin bitmiş bir geçmiş zaman verir; Present Perfect yerine Past Simple (“arrived”) zorunludur.",
      },
    ],
  },
  {
    id: "b1-02",
    order: 12,
    level: "B1",
    title: "Present Perfect Continuous & Past Continuous",
    subtitle: "Sürecin ağırlığı (have been doing) ve geçmişte kesilen eylem (was doing when...)",
    estimatedMinutes: 7,
    tags: ["present perfect continuous", "past continuous", "when while", "süreç"],
    coreRule:
      "Present Perfect Continuous (have/has been + V-ing) bir eylemin sonucundan çok SÜRECİNİ ve harcanan eforu vurgular. Past Continuous (was/were + V-ing) ise geçmişte arka planda sürerken kısa bir olayla kesilen eylemi anlatır.",
    turkishBridge: {
      summary:
        "Türkçede “İki saattir seni bekliyorum” ile “Seni bekliyordum, telefon çaldı” farklı zaman eksenlerindedir. İlki şu ana kadar süren kesintisiz bekleyiş (have been waiting), ikincisi geçmişte kesilen sahne (was waiting when...).",
      turkishLogic: "Yemek yapıyordum, elektrikler kesildi. / Bütün sabah çalışıyorum.",
      englishLogic:
        "I was cooking when the power went out. / I've been working all morning.",
      keyTakeaway:
        "Sayı/miktar sonucu → Present Perfect Simple (“I've written 3 emails”). Süreç/yorgunluk kanıtı → Continuous (“I've been writing emails all morning”).",
    },
    formulas: [
      {
        label: "Present Perfect Continuous",
        slots: [
          { role: "Özne", text: "I / She" },
          { role: "Yardımcı", text: "have / has been", emphasis: true },
          { role: "V-ing", text: "studying / raining", emphasis: true },
        ],
        exampleEn: "It's been raining nonstop since dawn.",
        exampleTr: "Şafaktan beri aralıksız yağmur yağıyor.",
      },
      {
        label: "Past Continuous + Past Simple",
        slots: [
          { role: "Uzun Arka Plan", text: "was / were + V-ing", emphasis: true },
          { role: "Bağlaç", text: "when", emphasis: true },
          { role: "Kısa Kesen Olay", text: "Past Simple (V2)", emphasis: true },
        ],
        exampleEn: "I was crossing the street when I spotted an old classmate.",
        exampleTr: "Karşıdan karşıya geçerken eski bir sınıf arkadaşımı fark ettim.",
      },
      {
        label: "Eşzamanlı İki Süreç (while)",
        slots: [
          { role: "Süreç 1", text: "was/were + V-ing" },
          { role: "Bağlaç", text: "while", emphasis: true },
          { role: "Süreç 2", text: "was/were + V-ing" },
        ],
        exampleEn: "While I was chopping vegetables, he was setting the table.",
        exampleTr: "Ben sebzeleri doğrarken o da masayı kuruyordu.",
      },
    ],
    examples: [
      {
        en: "Your hands are covered in paint—have you been painting the balcony?",
        tr: "Ellerin boya içinde kalmış; balkonu mu boyuyordun?",
        highlight: "have you been painting",
        context: "Görünür kanıt",
        note: "Eylemin yeni bitmiş ama izinin hâlâ görünür olması Continuous ister.",
      },
      {
        en: "How long have you been learning to play the guitar?",
        tr: "Ne zamandır gitar çalmayı öğreniyorsun?",
        highlight: "have you been learning",
        context: "How long",
      },
      {
        en: "She has been trying to reach customer support for forty minutes.",
        tr: "Kırk dakikadır müşteri hizmetlerine ulaşmaya çalışıyor.",
        highlight: "has been trying",
        context: "Süreç vurgusu",
      },
      {
        en: "I've already written four pages, and I've been writing since nine.",
        tr: "Şimdiden dört sayfa yazdım ve saat dokuzdan beri yazıyorum.",
        highlight: "written four pages ... been writing since nine",
        context: "Sonuç vs. Süreç",
      },
      {
        en: "We were having breakfast on the terrace when the storm hit.",
        tr: "Fırtına bastırdığında terasta kahvaltı yapıyorduk.",
        highlight: "were having ... when the storm hit",
        context: "Kesilen eylem",
      },
      {
        en: "What were you doing at ten o'clock last night?",
        tr: "Dün gece saat onda ne yapıyordun?",
        highlight: "were you doing",
        context: "Geçmiş an",
      },
      {
        en: "He slipped and twisted his ankle while he was jogging in the park.",
        tr: "Parkta koşu yaparken ayağı kaydı ve bileğini burktu.",
        highlight: "while he was jogging",
        context: "While + uzun eylem",
      },
      {
        en: "I've known Deniz since childhood, so we've been collaborating for years.",
        tr: "Deniz'i çocukluktan beri tanıyorum, bu yüzden yıllardır birlikte çalışıyoruz.",
        highlight: "known ... been collaborating",
        context: "Durum fiili uyarısı",
        note: "“Know” durum fiili olduğu için “been knowing” olmaz, “have known” kalır.",
      },
    ],
    minimalPairs: [
      {
        title: "Sonuç/Miktar (Simple) vs. Süreç/Efor (Continuous)",
        leftEn: "I've painted the living room.",
        leftTr: "Oturma odasını boyadım. (İş bitti, oda hazır)",
        rightEn: "I've been painting the living room all afternoon.",
        rightTr: "Bütün öğleden sonra oturma odasını boyuyorum. (Bitmemiş olabilir, odak süreçte)",
        difference:
          "Tamamlanmış sonuç veya kaç kez/kaç adet sorusunda Simple; “ne kadardır / neyle uğraşıyorsun” vurgusunda Continuous kullanılır.",
      },
      {
        title: "Ardı ardına (Past Simple) vs. İç içe (Past Continuous)",
        leftEn: "When she arrived, we made coffee.",
        leftTr: "O gelince kahve yaptık. (Önce geldi, sonra yaptık)",
        rightEn: "When she arrived, we were making coffee.",
        rightTr: "O geldiğinde kahve yapıyorduk. (Geldiğinde işlem zaten sürüyordu)",
        difference:
          "İki Past Simple sırayla olan olayları; Past Continuous + Past Simple eşzamanlı kesişmeyi anlatır.",
      },
    ],
    traps: [
      {
        wrong: "How long have you been knowing her?",
        right: "How long have you known her?",
        tr: "Onu ne zamandır tanıyorsun?",
        why: "“Know, believe, own, like” gibi durum fiilleri Present Perfect Continuous (-ing) almaz.",
      },
      {
        wrong: "I've been reading three chapters today.",
        right: "I've read three chapters today.",
        tr: "Bugün üç bölüm okudum.",
        why: "Kesin bir sayı/miktar sonucu (“three chapters”) verildiğinde Present Perfect Simple kullanılır.",
      },
      {
        wrong: "I walked home when it started to snow.",
        right: "I was walking home when it started to snow.",
        tr: "Kar yağmaya başladığında eve yürüyordum.",
        why: "Kısa olaya (started to snow) fon oluşturan uzun eylem Past Continuous (“was walking”) olmalıdır.",
      },
    ],
    exercises: [
      {
        id: "b1-02-ex1",
        type: "cloze",
        promptTr: "Süreci ve yorgunluğu vurgulayan doğru zamanı seç.",
        sentence: "My eyes hurt because I ___ at this screen for six hours.",
        options: ["am staring", "have been staring", "stared", "was staring"],
        answerIndex: 1,
        fullSentence:
          "My eyes hurt because I have been staring at this screen for six hours.",
        explanation:
          "Geçmişten şu ana kadar süren ve göz ağrısı gibi mevcut bir etki bırakan süreç için “have been staring” kullanılır.",
      },
      {
        id: "b1-02-ex2",
        type: "cloze",
        promptTr: "Geçmişte kesilen uzun arka plan eylemini tamamla.",
        sentence: "The phone rang while I ___ a shower.",
        options: ["took", "was taking", "have taken", "am taking"],
        answerIndex: 1,
        fullSentence: "The phone rang while I was taking a shower.",
        explanation:
          "“While” sonrası uzun süren geçmiş eylem Past Continuous (“was taking”) ile kurulur.",
      },
      {
        id: "b1-02-ex3",
        type: "contrast",
        situationTr:
          "Tamamlanmış kesin bir sayıyı bildiriyorsun: “Bugün beş müşteriyi aradım.”",
        options: [
          "I've called five clients today.",
          "I've been calling five clients today.",
        ],
        answerIndex: 0,
        explanation:
          "Belirli bir adet/sonuç (“five clients”) vurgulanırken Present Perfect Simple kullanılır.",
      },
      {
        id: "b1-02-ex4",
        type: "order",
        promptTr: "“Ne zamandır burada bekliyorsun?” sorusunu kur.",
        chunks: ["How long", "have you", "been waiting", "here?"],
        correctSentence: "How long have you been waiting here?",
        explanation:
          "How long + have/has + özne + been + V-ing.",
      },
      {
        id: "b1-02-ex5",
        type: "error-fix",
        promptTr: "Durum fiiliyle yapılan Continuous hatasını düzelt.",
        tokens: ["She", "has been having", "that", "bicycle", "for", "four", "years."],
        errorIndex: 1,
        fixes: ["has had", "is having", "had"],
        correctFixIndex: 0,
        correctSentence: "She has had that bicycle for four years.",
        explanation:
          "Sahiplik anlamındaki “have” durum fiilidir; -ing almaz, “has had” şeklinde kurulur.",
      },
      {
        id: "b1-02-ex6",
        type: "order",
        promptTr: "“Ben ders çalışırken kardeşim müzik dinliyordu.” cümlesini kur.",
        chunks: ["While", "I was studying,", "my brother", "was listening", "to music."],
        correctSentence: "While I was studying, my brother was listening to music.",
        explanation:
          "Geçmişte aynı anda süren iki uzun eylem “While + Past Continuous, Past Continuous” ile bağlanır.",
      },
      {
        id: "b1-02-ex7",
        type: "error-fix",
        promptTr: "Geçmişteki kesilme sahnesindeki fiil zamanını düzelt.",
        tokens: ["We", "were driving", "to", "Bursa", "when", "a tire", "was bursting."],
        errorIndex: 6,
        fixes: ["burst.", "has burst.", "is bursting."],
        correctFixIndex: 0,
        correctSentence: "We were driving to Bursa when a tire burst.",
        explanation:
          "Anlık kesen olay (“lastiğin patlaması”) Past Simple (“burst”) olmalıdır.",
      },
    ],
  },
  {
    id: "b1-03",
    order: 13,
    level: "B1",
    title: "Koşul Cümleleri: Zero, First & Second Conditional",
    subtitle: "Gerçek kurallar, olası gelecek ve hayali senaryolar (if / unless)",
    estimatedMinutes: 7,
    tags: ["conditionals", "if", "first conditional", "second conditional", "unless"],
    coreRule:
      "Koşul cümlelerinde “if” yan cümlesi asla “will” veya “would” almaz! Zero Conditional (genel gerçek: present → present), First Conditional (gerçek olasılık: present → will), Second Conditional (hayali şimdiki/gelecek: past → would) olmak üzere üç net basamak vardır.",
    turkishBridge: {
      summary:
        "Türkçede “Yarın yağmur yağacak olursa...” derken gelecek zaman kullanabiliriz; ama İngilizcede “if” bloğunda gelecek zaman (will) YASAKTIR. Ayrıca Second Conditional'daki Past Simple geçmişi değil, HAYALİ ŞİMDİKİ ZAMANI anlatır.",
      turkishLogic: "Daha çok zamanım olsaydı piyano öğrenirdim. (Şimdi için hayal)",
      englishLogic:
        "If I had more time, I would learn the piano. (“had” geçmiş değil, gerçekdışı şimdi!)",
      keyTakeaway:
        "If + Present → will (gerçek olasılık) | If + Past → would (hayali durum). “Unless” = “if ... not” (olmadıkça).",
    },
    formulas: [
      {
        label: "Zero & First (Gerçek)",
        slots: [
          { role: "Koşul", text: "If + Present Simple", emphasis: true },
          { role: "Zero / First Sonuç", text: "Present / will + V1", emphasis: true },
        ],
        exampleEn: "If you leave now, you'll catch the express train.",
        exampleTr: "Şimdi çıkarsan ekspres treni yakalarsın.",
      },
      {
        label: "Second (Hayali Şimdi/Gelecek)",
        slots: [
          { role: "Koşul", text: "If + Past Simple (were)", emphasis: true },
          { role: "Sonuç", text: "would / could + V1", emphasis: true },
        ],
        exampleEn: "If I lived closer to the sea, I would swim every morning.",
        exampleTr: "Denize daha yakın yaşasaydım her sabah yüzerdim.",
      },
      {
        label: "unless & in case",
        slots: [
          { role: "unless (= if not)", text: "Unless we hurry, we'll miss it.", emphasis: true },
          { role: "in case (tedbir)", text: "Take a jacket in case it gets cold.", emphasis: true },
        ],
        exampleEn: "I won't sign the contract unless they clarify the fee.",
        exampleTr: "Ücreti netleştirmedikleri sürece sözleşmeyi imzalamayacağım.",
      },
    ],
    examples: [
      {
        en: "If you heat ice above zero degrees, it melts.",
        tr: "Buzu sıfır derecenin üzerinde ısıtırsan erir.",
        highlight: "heat ... melts",
        context: "Zero (Doğa yasası)",
      },
      {
        en: "If the traffic gets worse, we'll take the metro instead.",
        tr: "Trafik daha da kötüleşirse bunun yerine metroya bineriz.",
        highlight: "gets ... we'll take",
        context: "First (Gerçek olasılık)",
      },
      {
        en: "You'll feel much better if you get a full night's sleep.",
        tr: "Tam bir gece uykusu alırsan kendini çok daha iyi hissedersin.",
        highlight: "You'll feel ... if you get",
        context: "First (Ters sıra)",
        note: "“If” cümlenin ortasındaysa virgül konmaz.",
      },
      {
        en: "If I were you, I would ask for a written confirmation.",
        tr: "Senin yerinde olsaydım yazılı bir onay isterdim.",
        highlight: "If I were you, I would ask",
        context: "Second (Tavsiye)",
        note: "Hayali koşulda tüm öznelerle (özellikle “If I were you”) “were” standarttır.",
      },
      {
        en: "What would you do if you won a year-long sabbatical?",
        tr: "Bir yıllık ücretli izin kazansaydın ne yapardın?",
        highlight: "would you do if you won",
        context: "Second (Soru)",
      },
      {
        en: "Unless we book today, all the window seats will be gone.",
        tr: "Bugün rezervasyon yapmazsak tüm cam kenarı koltuklar tükenmiş olacak.",
        highlight: "Unless we book",
        context: "Unless",
      },
      {
        en: "Bring a spare charger in case the train outlets don't work.",
        tr: "Trendeki prizler çalışmazsa diye yedek bir şarj aleti getir.",
        highlight: "in case",
        context: "Tedbir (in case)",
      },
      {
        en: "You can borrow my camera as long as you return it by Sunday.",
        tr: "Pazara kadar geri getirdiğin sürece fotoğraf makinemi ödünç alabilirsin.",
        highlight: "as long as",
        context: "Şart (as long as)",
      },
    ],
    minimalPairs: [
      {
        title: "First (gerçek ihtimal) vs. Second (düşük ihtimal / hayal)",
        leftEn: "If I get the job, I'll move to Izmir.",
        leftTr: "İşi alırsam İzmir'e taşınacağım. (Gerçekten başvurdum, olası)",
        rightEn: "If I got a job in Tokyo, I'd move there tomorrow.",
        rightTr: "Tokyo'da iş bulsam yarın taşınırdım. (Şu an sadece hayal)",
        difference:
          "Konuşmacı durumu gerçekçi görüyorsa First, hayali/uzak görüyorsa Second seçer.",
      },
      {
        title: "if (şart gerçekleşince) vs. in case (önceden tedbir)",
        leftEn: "I'll open my umbrella if it rains.",
        leftTr: "Yağmur yağarsa şemsiyemi açarım. (Yağdıktan sonra)",
        rightEn: "I'll take my umbrella in case it rains.",
        rightTr: "Yağmur yağar diye şemsiyemi yanıma alacağım. (Yağmadan önce tedbir)",
        difference:
          "“In case” önlem alma nedenini bildirir, şart cümlesi değildir.",
      },
    ],
    traps: [
      {
        wrong: "If it will rain tomorrow, we will cancel the picnic.",
        right: "If it rains tomorrow, we will cancel the picnic.",
        tr: "Yarın yağmur yağarsa pikniği iptal edeceğiz.",
        why: "“If” yan cümlesinde gelecekten söz edilse bile “will” kullanılmaz; Present Simple gerekir.",
      },
      {
        wrong: "If I would have more money, I would travel more.",
        right: "If I had more money, I would travel more.",
        tr: "Daha çok param olsaydı daha fazla seyahat ederdim.",
        why: "“Would” yalnızca sonuç cümlesinde bulunur; “if” tarafında Past Simple (“had”) kullanılır.",
      },
      {
        wrong: "Unless you don't hurry, we will be late.",
        right: "Unless you hurry, we will be late.",
        tr: "Acele etmezsen geç kalacağız.",
        why: "“Unless” zaten “if ... not” demektir; yanına tekrar “don't” eklenmez.",
      },
    ],
    exercises: [
      {
        id: "b1-03-ex1",
        type: "cloze",
        promptTr: "First Conditional kuralına göre “if” yan cümlesini tamamla.",
        sentence: "If the train ___ delayed, send me a message immediately.",
        options: ["will be", "is", "would be", "was"],
        answerIndex: 1,
        fullSentence:
          "If the train is delayed, send me a message immediately.",
        explanation:
          "“If” yan cümlesi gelecekten bahsetse de “will” almaz; Present Simple (“is”) kullanılır.",
      },
      {
        id: "b1-03-ex2",
        type: "cloze",
        promptTr: "Hayali şimdiki zaman (Second Conditional) sonucunu seç.",
        sentence: "If I knew her email address, I ___ her the slides right now.",
        options: ["will send", "would send", "sent", "send"],
        answerIndex: 1,
        fullSentence:
          "If I knew her email address, I would send her the slides right now.",
        explanation:
          "If + Past Simple (“knew”) hayali koşuludur; sonuç cümlesi “would + V1” alır.",
      },
      {
        id: "b1-03-ex3",
        type: "contrast",
        situationTr: "Henüz yağmur yok ama tedbir olarak yağmurluk alıyorsun.",
        options: [
          "Pack a raincoat in case the weather changes.",
          "Pack a raincoat unless the weather changes.",
        ],
        answerIndex: 0,
        explanation:
          "Önceden alınan tedbirler “in case” ile anlatılır; “unless” (-medikçe) anlamına gelir.",
      },
      {
        id: "b1-03-ex4",
        type: "order",
        promptTr: "“Senin yerinde olsaydım teklifi kabul ederdim.” cümlesini kur.",
        chunks: ["If I were you,", "I would", "accept", "the offer."],
        correctSentence: "If I were you, I would accept the offer.",
        explanation:
          "Tavsiye verirken kullanılan standart Second Conditional kalıbı: “If I were you, I would + V1”.",
      },
      {
        id: "b1-03-ex5",
        type: "error-fix",
        promptTr: "If yan cümlesindeki klasik kip hatasını düzelt.",
        tokens: ["If", "she", "would live", "near", "here,", "we", "would meet", "often."],
        errorIndex: 2,
        fixes: ["lived", "lives", "will live"],
        correctFixIndex: 0,
        correctSentence: "If she lived near here, we would meet often.",
        explanation:
          "Second Conditional’da “if” bloğunda “would” olmaz; Past Simple (“lived”) kullanılır.",
      },
      {
        id: "b1-03-ex6",
        type: "cloze",
        promptTr: "“Unless” mantığına uygun doğru fiili seç.",
        sentence: "The plants will dry out unless someone ___ them twice a week.",
        options: ["doesn't water", "waters", "will water", "watered"],
        answerIndex: 1,
        fullSentence:
          "The plants will dry out unless someone waters them twice a week.",
        explanation:
          "“Unless” zaten olumsuzluk içerir; bu yüzden olumlu Present Simple (“waters”) ile kullanılır.",
      },
      {
        id: "b1-03-ex7",
        type: "error-fix",
        promptTr: "First Conditional’daki fazla “will” hatasını düzelt.",
        tokens: ["We'll", "start", "dinner", "as soon as", "he", "will arrive."],
        errorIndex: 5,
        fixes: ["arrives.", "arrived.", "would arrive."],
        correctFixIndex: 0,
        correctSentence: "We'll start dinner as soon as he arrives.",
        explanation:
          "“If, when, as soon as, before, until” gibi zaman ve koşul bağlaçlarından sonra “will” gelmez; Present Simple (“arrives”) kullanılır.",
      },
    ],
  },
  {
    id: "b1-04",
    order: 14,
    level: "B1",
    title: "Edilgen Çatı (Passive Voice — Temel Zamanlar)",
    subtitle: "Odağı eylemi yapandan etkilenene kaydırmak: be + V3",
    estimatedMinutes: 6,
    tags: ["passive voice", "edilgen", "be + V3", "by"],
    coreRule:
      "Eylemi kimin yaptığı bilinmiyorsa, barizse veya asıl önemli olan SONUÇ / NESNE ise Passive Voice kullanılır. Tüm zamanlarda formül tektir: o zamana göre çekimlenen “be” + ana fiilin 3. hâli (V3).",
    turkishBridge: {
      summary:
        "Türkçede fiilin içine “-ıl / -ın” eki sokarız (yapıldı, yazılıyor, açılacak). İngilizcede fiile ek yerine önüne çekimli “be” getirip fiili V3 yaparız (was made, is being written, will be opened).",
      turkishLogic: "Bu köprü 1973'te inşa edildi. / Kahve burada kavrulur.",
      englishLogic:
        "This bridge was built in 1973. / Coffee is roasted here.",
      keyTakeaway:
        "Zamanı taşıyan tek parça “be”dir (is / was / has been / will be / can be); ana fiil HER ZAMAN V3 kalır.",
    },
    formulas: [
      {
        label: "Present & Past Passive",
        slots: [
          { role: "Nesne (Yeni Özne)", text: "The parcels" },
          { role: "Be", text: "are / were", emphasis: true },
          { role: "V3", text: "delivered", emphasis: true },
          { role: "İsteğe bağlı", text: "every morning" },
        ],
        exampleEn: "These ceramics are painted by hand in a small workshop.",
        exampleTr: "Bu seramikler küçük bir atölyede elle boyanır.",
      },
      {
        label: "Perfect & Continuous Passive",
        slots: [
          { role: "Perfect", text: "has / have been + V3", emphasis: true },
          { role: "Continuous", text: "is / are being + V3", emphasis: true },
        ],
        exampleEn: "The main road is being resurfaced, so traffic is diverted.",
        exampleTr: "Ana yol yeniden asfaltlanıyor, bu yüzden trafik yönlendirildi.",
      },
      {
        label: "Future & Modal Passive",
        slots: [
          { role: "Modal/Will", text: "will / must / can" },
          { role: "Be + V3", text: "be + V3", emphasis: true },
        ],
        exampleEn: "All applications must be submitted before Friday.",
        exampleTr: "Tüm başvurular cumadan önce teslim edilmelidir.",
      },
    ],
    examples: [
      {
        en: "Olive oil is produced across the Aegean region.",
        tr: "Zeytinyağı Ege bölgesi boyunca üretilir.",
        highlight: "is produced",
        context: "Present Simple Passive",
      },
      {
        en: "The old library was restored and reopened last spring.",
        tr: "Eski kütüphane geçen bahar restore edildi ve yeniden açıldı.",
        highlight: "was restored and reopened",
        context: "Past Simple Passive",
      },
      {
        en: "Your order has been shipped and will arrive by Tuesday.",
        tr: "Siparişiniz kargoya verildi ve salıya kadar ulaşacak.",
        highlight: "has been shipped",
        context: "Present Perfect Passive",
      },
      {
        en: "Our room is being cleaned at the moment.",
        tr: "Odamız şu anda temizleniyor.",
        highlight: "is being cleaned",
        context: "Continuous Passive",
      },
      {
        en: "The final schedule will be shared via email tomorrow.",
        tr: "Nihai program yarın e-posta ile paylaşılacak.",
        highlight: "will be shared",
        context: "Future Passive",
      },
      {
        en: "This form can be completed offline in under two minutes.",
        tr: "Bu form çevrimdışı olarak iki dakikanın altında doldurulabilir.",
        highlight: "can be completed",
        context: "Modal Passive",
      },
      {
        en: "The novel was translated into twenty languages.",
        tr: "Roman yirmi dile çevrildi.",
        highlight: "was translated",
        context: "Kültür",
      },
      {
        en: "The mural was designed by a group of local students.",
        tr: "Duvar resmi bir grup yerel öğrenci tarafından tasarlandı.",
        highlight: "was designed by",
        context: "Yapan önemliyse (by)",
        note: "Eylemi yapan kişi/kurum yeni bilgiyse “by” ile eklenir; belirsizse (“by someone”) atılır.",
      },
    ],
    minimalPairs: [
      {
        title: "Active (yapan odakta) vs. Passive (etkilenen odakta)",
        leftEn: "The mechanic fixed my brakes in an hour.",
        leftTr: "Tamirci frenlerimi bir saatte onardı. (Odak: tamirci)",
        rightEn: "My brakes were fixed in an hour.",
        rightTr: "Frenlerim bir saatte onarıldı. (Odak: frenlerim)",
        difference:
          "İşi kimin yaptığı zaten belliyse (tamirci, polis, kargo) Passive çok daha doğaldır.",
      },
      {
        title: "Geçişsiz fiiller Passive olmaz (happen, arrive, appear)",
        leftEn: "The accident happened near the tunnel.",
        leftTr: "Kaza tünelin yakınında meydana geldi. (Doğru)",
        rightEn: "The window was broken during the storm.",
        rightTr: "Pencere fırtına sırasında kırıldı. (break nesne alır → Passive olur)",
        difference:
          "Nesne almayan fiiller (happen, arrive, die, seem) asla “was happened” şeklinde edilgen yapılmaz.",
      },
    ],
    traps: [
      {
        wrong: "The accident was happened last night.",
        right: "The accident happened last night.",
        tr: "Kaza dün gece meydana geldi.",
        why: "“Happen” geçişsiz bir fiildir; edilgen (was happened) hâli yoktur.",
      },
      {
        wrong: "My phone stole on the subway.",
        right: "My phone was stolen on the subway.",
        tr: "Telefonum metroda çalındı.",
        why: "Telefon kendi kendine çalamaz, çalınma eyleminden etkilenir → “was stolen” (be + V3).",
      },
      {
        wrong: "The email will send tomorrow morning.",
        right: "The email will be sent tomorrow morning.",
        tr: "E-posta yarın sabah gönderilecek.",
        why: "Gelecek edilgen yapıda “be” asla unutulmaz: “will be + V3”.",
      },
    ],
    exercises: [
      {
        id: "b1-04-ex1",
        type: "cloze",
        promptTr: "Şu anda yapılmakta olan edilgen eylemi seç.",
        sentence: "We can't use the elevator right now because it ___.",
        options: ["is repairing", "is being repaired", "repaired", "has repaired"],
        answerIndex: 1,
        fullSentence:
          "We can't use the elevator right now because it is being repaired.",
        explanation:
          "Asansör şu anda tamir ediliyor (Present Continuous Passive) → “is being repaired”.",
      },
      {
        id: "b1-04-ex2",
        type: "cloze",
        promptTr: "Modal edilgen yapısını doğru tamamla.",
        sentence: "Fragile items must ___ carefully before shipping.",
        options: ["pack", "be pack", "be packed", "packing"],
        answerIndex: 2,
        fullSentence: "Fragile items must be packed carefully before shipping.",
        explanation: "Modal + Passive formülü: must + be + V3 (“be packed”).",
      },
      {
        id: "b1-04-ex3",
        type: "contrast",
        situationTr: "“Dün gece garip bir şey oldu” demek istiyorsun.",
        options: [
          "Something strange was happened last night.",
          "Something strange happened last night.",
        ],
        answerIndex: 1,
        explanation:
          "“Happen” geçişsiz fiildir; hiçbir zaman edilgen (was happened) kurulmaz.",
      },
      {
        id: "b1-04-ex4",
        type: "order",
        promptTr: "“Bu bina 1928'de bir İtalyan mimar tarafından tasarlandı.” cümlesini kur.",
        chunks: ["This building", "was designed", "by an Italian architect", "in 1928."],
        correctSentence: "This building was designed by an Italian architect in 1928.",
        explanation:
          "Özne + was + V3 + by [yapan] + zaman.",
      },
      {
        id: "b1-04-ex5",
        type: "error-fix",
        promptTr: "Edilgen cümledeki eksik/yanlış fiil yapısını düzelt.",
        tokens: ["All", "the", "tickets", "have", "sold out", "since", "noon."],
        errorIndex: 4,
        fixes: ["been sold out", "being sold out", "sell out"],
        correctFixIndex: 0,
        correctSentence: "All the tickets have been sold out since noon.",
        explanation:
          "Present Perfect Passive yapısında “have/has + been + V3” gerekir.",
      },
      {
        id: "b1-04-ex6",
        type: "cloze",
        promptTr: "Geçmiş edilgen yapıyı doğru seç.",
        sentence: "The missing luggage ___ at the airport two days later.",
        options: ["found", "was found", "has found", "is finding"],
        answerIndex: 1,
        fullSentence:
          "The missing luggage was found at the airport two days later.",
        explanation:
          "Kayıp bagaj bulunma eyleminden etkilenir ve zaman geçmiş olduğu için “was found” seçilir.",
      },
      {
        id: "b1-04-ex7",
        type: "error-fix",
        promptTr: "Gelecek edilgen yapısındaki hatayı düzelt.",
        tokens: ["The", "winners", "will", "announce", "at", "the", "ceremony."],
        errorIndex: 3,
        fixes: ["be announced", "announced", "been announced"],
        correctFixIndex: 0,
        correctSentence: "The winners will be announced at the ceremony.",
        explanation:
          "Kazananlar ilan edilecek → Future Passive: “will be announced”.",
      },
    ],
  },
  {
    id: "b1-05",
    order: 15,
    level: "B1",
    title: "Gerund (-ing) vs. Infinitive (to V1) & Relative Clauses",
    subtitle: "Fiil sonrası kalıplar, anlam değiştiren 5 fiil ve who / which / that köprüsü",
    estimatedMinutes: 7,
    tags: ["gerund", "infinitive", "relative clauses", "who which that", "stop remember"],
    coreRule:
      "Bir fiilin ardından başka bir fiil geldiğinde ilki yapıyı belirler: enjoy / avoid / suggest + V-ing; decide / hope / afford + to V1. Ayrıca edatlardan (in, about, without, for) sonra HER ZAMAN V-ing gelir. Relative clauses (who/which/that/where) ise Türkçedeki “-an/-en” sıfat-fiilini ismin ARKASINA koyar.",
    turkishBridge: {
      summary:
        "Türkçede “dün tanıştığım kadın” derken niteleme ismin ÖNÜNDEDİR. İngilizcede tam tersi yön işler: önce isim (“the woman”), hemen arkasına niteleme (“who I met yesterday”) eklenir!",
      turkishLogic: "[Dün aldığım] kitap · Sigarayı bırakmak vs. Sigara içmek için durmak",
      englishLogic:
        "The book [that I bought yesterday] · stop smoking vs. stop to smoke",
      keyTakeaway:
        "Edat sonrası daima V-ing (“good at solving”, “look forward to meeting”). “Stop / remember / forget / try” fiillerinde -ing ile to V1 anlamı tamamen değiştirir!",
    },
    formulas: [
      {
        label: "Gerund (-ing) vs. Infinitive (to)",
        slots: [
          { role: "+ V-ing", text: "enjoy, avoid, mind, suggest, finish", emphasis: true },
          { role: "+ to V1", text: "decide, plan, promise, refuse, manage", emphasis: true },
        ],
        exampleEn: "She suggested taking the ferry instead of driving.",
        exampleTr: "Araba sürmek yerine vapura binmeyi önerdi.",
      },
      {
        label: "Edat + V-ing",
        slots: [
          { role: "Edat", text: "about / without / interested in / look forward to", emphasis: true },
          { role: "Zorunlu", text: "V-ing", emphasis: true },
        ],
        exampleEn: "I'm looking forward to meeting the whole team.",
        exampleTr: "Tüm ekiple tanışmayı dört gözle bekliyorum.",
      },
      {
        label: "Defining Relative Clause",
        slots: [
          { role: "İsim", text: "The person / cafe / app" },
          { role: "Bağlayıcı", text: "who / which / that / where / whose", emphasis: true },
          { role: "Açıklama", text: "helped us / we visited" },
        ],
        exampleEn: "That's the bakery where they sell warm simit at six.",
        exampleTr: "Altıda sıcak simit sattıkları fırın işte orası.",
      },
    ],
    examples: [
      {
        en: "Would you mind lowering the volume a little?",
        tr: "Sesi biraz kısmanın bir sakıncası var mı?",
        highlight: "mind lowering",
        context: "Gerund (-ing)",
      },
      {
        en: "We finally managed to fix the leak under the sink.",
        tr: "Sonunda lavabonun altındaki sızıntıyı tamir etmeyi başardık.",
        highlight: "managed to fix",
        context: "Infinitive (to V1)",
      },
      {
        en: "He left the office without saying goodbye.",
        tr: "Hoşça kal demeden ofisten ayrıldı.",
        highlight: "without saying",
        context: "Edat + V-ing",
      },
      {
        en: "I stopped drinking coffee after 4 PM so I can sleep better.",
        tr: "Daha iyi uyuyabilmek için saat 16.00'dan sonra kahve içmeyi bıraktım.",
        highlight: "stopped drinking",
        context: "Alışkanlığı bırakmak",
      },
      {
        en: "We stopped to drink coffee at a roadside cafe.",
        tr: "Yol kenarındaki bir kafede kahve içmek için durduk.",
        highlight: "stopped to drink",
        context: "Bir amaçla durmak",
      },
      {
        en: "The colleague who sits across from me speaks four languages.",
        tr: "Karşımda oturan iş arkadaşım dört dil konuşuyor.",
        highlight: "who sits across from me",
        context: "Relative (Kişi)",
      },
      {
        en: "I'm looking for an app that works completely offline.",
        tr: "Tamamen çevrimdışı çalışan bir uygulama arıyorum.",
        highlight: "that works completely offline",
        context: "Relative (Nesne)",
      },
      {
        en: "She's the designer whose portfolio won the national award.",
        tr: "Portfolyosu ulusal ödülü kazanan tasarımcı o.",
        highlight: "whose portfolio",
        context: "İyelik (whose)",
      },
    ],
    minimalPairs: [
      {
        title: "remember doing (geçmiş anı) vs. remember to do (görev)",
        leftEn: "I clearly remember locking the front door.",
        leftTr: "Ön kapıyı kilitlediğimi net hatırlıyorum. (Yaptım, anısı zihnimde)",
        rightEn: "Remember to lock the front door before leaving.",
        rightTr: "Çıkmadan önce ön kapıyı kilitlemeyi unutma. (Yapılması gereken görev)",
        difference:
          "-ing geçmişte olmuş bir anıya bakar; “to V1” henüz yapılacak bir göreve bakar.",
      },
      {
        title: "which (nesne) vs. where (içinde gerçekleşen yer)",
        leftEn: "This is the cafe which has the best espresso.",
        leftTr: "En iyi espressoya sahip kafe burası. (Kafe = özne)",
        rightEn: "This is the cafe where we first met.",
        rightTr: "İlk tanıştığımız kafe burası. (Kafenin İÇİNDE tanıştık)",
        difference:
          "Yer bir eylemin içinde geçtiği sahneyse “where”, doğrudan nitelenen özne/nesneyse “which/that” gelir.",
      },
    ],
    traps: [
      {
        wrong: "I look forward to hear from you soon.",
        right: "I look forward to hearing from you soon.",
        tr: "Yakında sizden haber almayı dört gözle bekliyorum.",
        why: "“Look forward to” içindeki “to” mastar değil edattır; bu yüzden ardından V-ing (“hearing”) gelir.",
      },
      {
        wrong: "She suggested to take a taxi.",
        right: "She suggested taking a taxi.",
        tr: "Taksiye binmeyi önerdi.",
        why: "“Suggest” fiili asla “to V1” almaz; “suggest + V-ing” veya “suggest that we take” kullanılır.",
      },
      {
        wrong: "The woman which lives upstairs is a violinist.",
        right: "The woman who lives upstairs is a violinist.",
        tr: "Üst katta yaşayan kadın kemancı.",
        why: "İnsanlar için “which” kullanılmaz; “who” veya “that” kullanılır.",
      },
    ],
    exercises: [
      {
        id: "b1-05-ex1",
        type: "cloze",
        promptTr: "“Look forward to” kalıbından sonra doğru fiil biçimini seç.",
        sentence: "We are really looking forward to ___ you next weekend.",
        options: ["see", "seeing", "saw", "seen"],
        answerIndex: 1,
        fullSentence:
          "We are really looking forward to seeing you next weekend.",
        explanation:
          "“Look forward to” kalıbındaki “to” edattır ve daima V-ing (“seeing”) ister.",
      },
      {
        id: "b1-05-ex2",
        type: "cloze",
        promptTr: "İyelik bildiren doğru relative zamirini seç.",
        sentence: "I met a chef ___ recipes focus entirely on seasonal vegetables.",
        options: ["who", "which", "whose", "where"],
        answerIndex: 2,
        fullSentence:
          "I met a chef whose recipes focus entirely on seasonal vegetables.",
        explanation:
          "“Tarifleri” (onun tarifleri) sahiplik bağı kurduğu için “whose” kullanılır.",
      },
      {
        id: "b1-05-ex3",
        type: "contrast",
        situationTr:
          "Bir alışkanlığı temelli bıraktığını anlatıyorsun: “Geç saatte haber okumayı bıraktım.”",
        options: [
          "I stopped to read the news late at night.",
          "I stopped reading the news late at night.",
        ],
        answerIndex: 1,
        explanation:
          "“Stop + V-ing” bir eylemi/alışkanlığı sonlandırmak; “stop + to V1” o işi yapmak için duraklamak demektir.",
      },
      {
        id: "b1-05-ex4",
        type: "order",
        promptTr: "“Sana bahsettiğim kitapçı köşenin hemen arkasında.” cümlesini kur.",
        chunks: ["The bookstore", "that I told you about", "is just", "around the corner."],
        correctSentence:
          "The bookstore that I told you about is just around the corner.",
        explanation:
          "İngilizcede niteleyici öbek (“that I told you about”) ismin (“The bookstore”) hemen arkasına gelir.",
      },
      {
        id: "b1-05-ex5",
        type: "error-fix",
        promptTr: "“Suggest” fiili sonrası yapılan hatayı düzelt.",
        tokens: ["He", "suggested", "to postpone", "the", "meeting", "until", "Monday."],
        errorIndex: 2,
        fixes: ["postponing", "postpone", "postponed"],
        correctFixIndex: 0,
        correctSentence: "He suggested postponing the meeting until Monday.",
        explanation: "“Suggest” fiili ardından “to V1” değil Gerund (“postponing”) alır.",
      },
      {
        id: "b1-05-ex6",
        type: "cloze",
        promptTr: "Yer zarfı ile nesne zamiri ayrımına dikkat et.",
        sentence: "That's the studio ___ we recorded the voice samples.",
        options: ["which", "who", "where", "whose"],
        answerIndex: 2,
        fullSentence:
          "That's the studio where we recorded the voice samples.",
        explanation:
          "Kayıt eylemi stüdyonun İÇİNDE gerçekleştiği için “where” kullanılır.",
      },
      {
        id: "b1-05-ex7",
        type: "error-fix",
        promptTr: "İnsan niteleyen relative zamirindeki hatayı düzelt.",
        tokens: ["The", "engineer", "which", "designed", "this", "bridge", "retired", "last year."],
        errorIndex: 2,
        fixes: ["who", "where", "whose"],
        correctFixIndex: 0,
        correctSentence:
          "The engineer who designed this bridge retired last year.",
        explanation:
          "İnsanlardan söz ederken “which” yerine “who” (veya “that”) kullanılır.",
      },
    ],
  },
];
