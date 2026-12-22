import type { GrammarUnit } from "./grammar-types";

export const GRAMMAR_UNITS_A2: readonly GrammarUnit[] = [
  {
    id: "a2-01",
    order: 6,
    level: "A2",
    title: "Present Continuous ve Durum Fiilleri (State vs. Action)",
    subtitle: "Şu anki süreç, geçici dönemler ve -ing almayan fiiller",
    estimatedMinutes: 6,
    tags: ["present continuous", "stative verbs", "şimdiki zaman", "ing"],
    coreRule:
      "Tam şu anda gerçekleşen veya bu günlerde geçici olarak süren olaylar “am/is/are + V-ing” ile anlatılır. Ancak zihinsel durum, duygu ve sahiplik bildiren fiiller (know, want, believe, own, belong) normalde -ing almaz.",
    turkishBridge: {
      summary:
        "Türkçede “-yor” eki hem şu anı (“Şimdi yemek yiyorum”) hem de alışkanlıkları ve durumları (“Seni anlıyorum / Ankara'da yaşıyorum”) kapsar. İngilizcede bu ikisi kesin çizgiyle ayrılır.",
      turkishLogic: "“Ne demek istediğini anlıyorum.” (-yor var)",
      englishLogic: "“I understand what you mean.” (I am understanding YANLIŞ!)",
      keyTakeaway:
        "Rutin/kalıcı/durum fiili → Present Simple. Şu an/geçici süreç → Present Continuous.",
    },
    formulas: [
      {
        label: "Olumlu",
        slots: [
          { role: "Özne", text: "I / She / They" },
          { role: "To Be", text: "am / is / are", emphasis: true },
          { role: "Fiil-ing", text: "working / preparing", emphasis: true },
        ],
        exampleEn: "They are renovating the kitchen this month.",
        exampleTr: "Bu ay mutfağı yeniliyorlar.",
      },
      {
        label: "Olumsuz & Soru",
        slots: [
          { role: "Olumsuz", text: "isn't / aren't + V-ing", emphasis: true },
          { role: "Soru", text: "Are you + V-ing?", emphasis: true },
        ],
        exampleEn: "Why isn't the printer responding?",
        exampleTr: "Yazıcı neden yanıt vermiyor?",
      },
      {
        label: "Anlam Değiştiren Fiiller",
        slots: [
          { role: "Durum (Simple)", text: "I think it's fair (fikir)", emphasis: true },
          { role: "Eylem (-ing)", text: "I'm thinking about moving (düşünmek)", emphasis: true },
        ],
        exampleEn: "She has a small studio, and right now she's having lunch.",
        exampleTr: "Küçük bir stüdyosu var ve şu anda öğle yemeği yiyor.",
      },
    ],
    examples: [
      {
        en: "Please keep your voice down; the baby is sleeping.",
        tr: "Lütfen sesini kıs; bebek uyuyor.",
        highlight: "is sleeping",
        context: "Tam şu an",
      },
      {
        en: "I'm staying with my cousin until my apartment is ready.",
        tr: "Dairem hazır olana kadar kuzenimde kalıyorum.",
        highlight: "I'm staying",
        context: "Geçici durum",
      },
      {
        en: "More people are working remotely these days.",
        tr: "Bu günlerde daha fazla insan uzaktan çalışıyor.",
        highlight: "are working",
        context: "Değişen eğilim",
      },
      {
        en: "I know this street well, so we don't need a map.",
        tr: "Bu sokağı iyi biliyorum, o yüzden haritaya ihtiyacımız yok.",
        highlight: "know ... don't need",
        context: "Durum fiili",
        note: "“Know” ve “need” durum fiilidir; -ing almaz.",
      },
      {
        en: "This soup smells wonderful—what herbs did you add?",
        tr: "Bu çorba harika kokuyor; hangi otları ekledin?",
        highlight: "smells",
        context: "Duyu fiili",
      },
      {
        en: "Wait a second; I'm tasting the sauce to check the salt.",
        tr: "Bir saniye; tuzunu kontrol etmek için sosun tadına bakıyorum.",
        highlight: "I'm tasting",
        context: "Bilinçli eylem",
        note: "“Taste” tat vermek anlamında durumdur, bilinçli tatma eyleminde -ing alır.",
      },
      {
        en: "Are you still looking for a quieter desk?",
        tr: "Hâlâ daha sessiz bir masa mı arıyorsun?",
        highlight: "Are you still looking",
        context: "Soru",
      },
      {
        en: "Who does this backpack belong to?",
        tr: "Bu sırt çantası kime ait?",
        highlight: "does ... belong",
        context: "Sahiplik",
      },
    ],
    minimalPairs: [
      {
        title: "Kalıcı yaşam vs. Geçici konaklama",
        leftEn: "I live in Bursa.",
        leftTr: "Bursa'da yaşıyorum. (Kalıcı evim)",
        rightEn: "I'm living in Bursa for a three-month project.",
        rightTr: "Üç aylık bir proje için Bursa'da yaşıyorum. (Geçici)",
        difference:
          "Present Simple kalıcılık, Present Continuous geçicilik hissi verir.",
      },
      {
        title: "have (sahip olmak) vs. be having (eylem/deneyim)",
        leftEn: "We have two meetings every Monday.",
        leftTr: "Her pazartesi iki toplantımız var.",
        rightEn: "We are having a meeting right now.",
        rightTr: "Şu anda toplantı yapıyoruz.",
        difference:
          "Sahiplikte “have” -ing almaz; “have lunch / have a meeting / have fun” eylemdir, -ing alır.",
      },
    ],
    traps: [
      {
        wrong: "I am knowing the answer.",
        right: "I know the answer.",
        tr: "Cevabı biliyorum.",
        why: "“Know” bir zihinsel durum fiilidir; Türkçede “-yorum” olsa da İngilizcede -ing almaz.",
      },
      {
        wrong: "She is wanting to change her job.",
        right: "She wants to change her job.",
        tr: "İşini değiştirmek istiyor.",
        why: "“Want, prefer, love, hate, understand” gibi durum fiilleri Present Simple ile kurulur.",
      },
      {
        wrong: "Where you going right now?",
        right: "Where are you going right now?",
        tr: "Şu an nereye gidiyorsun?",
        why: "Present Continuous sorusunda “am / is / are” yardımcı fiili asla düşmez.",
      },
    ],
    exercises: [
      {
        id: "a2-01-ex1",
        type: "cloze",
        promptTr: "Geçici bir dönem anlatan cümleyi tamamla.",
        sentence: "Normally I take the tram, but this week I ___ to work.",
        options: ["walk", "am walking", "walks", "walked"],
        answerIndex: 1,
        fullSentence:
          "Normally I take the tram, but this week I am walking to work.",
        explanation:
          "“This week” rutin dışındaki geçici bir süreci gösterdiği için Present Continuous gerekir.",
      },
      {
        id: "a2-01-ex2",
        type: "cloze",
        promptTr: "Durum fiiline dikkat ederek doğru seçeneği bul.",
        sentence: "I ___ why he left the meeting so early.",
        options: ["am not understanding", "don't understand", "not understand", "isn't understanding"],
        answerIndex: 1,
        fullSentence: "I don't understand why he left the meeting so early.",
        explanation:
          "“Understand” durum fiilidir, -ing almaz; olumsuzda “don't understand” kullanılır.",
      },
      {
        id: "a2-01-ex3",
        type: "contrast",
        situationTr: "Bir fikrini/görüşünü paylaşıyorsun: “Bu teklif adil bence.”",
        options: [
          "I think this offer is fair.",
          "I am thinking this offer is fair.",
        ],
        answerIndex: 0,
        explanation:
          "Görüş/fikir bildirirken “think” durum fiilidir (“I think”); kararsızlık/düşünme sürecinde “thinking about” olur.",
      },
      {
        id: "a2-01-ex4",
        type: "order",
        promptTr: "“Şu anda ne üzerinde çalışıyorsun?” sorusunu kur.",
        chunks: ["What", "are you", "working on", "right now?"],
        correctSentence: "What are you working on right now?",
        explanation:
          "Soru kelimesi + are + özne + V-ing + zaman ifadesi.",
      },
      {
        id: "a2-01-ex5",
        type: "error-fix",
        promptTr: "Durum fiili hatasını bul ve düzelt.",
        tokens: ["This", "jacket", "is belonging", "to", "my", "sister."],
        errorIndex: 2,
        fixes: ["belongs", "are belonging", "belong"],
        correctFixIndex: 0,
        correctSentence: "This jacket belongs to my sister.",
        explanation:
          "“Belong” sahiplik fiilidir, -ing almaz; “This jacket belongs to...” şeklinde kurulur.",
      },
      {
        id: "a2-01-ex6",
        type: "cloze",
        promptTr: "“Have” fiilinin eylem kullanımını seç.",
        sentence: "Call me back in ten minutes; we ___ dinner right now.",
        options: ["have", "are having", "having", "has"],
        answerIndex: 1,
        fullSentence:
          "Call me back in ten minutes; we are having dinner right now.",
        explanation:
          "“Have dinner” yemek yemek eylemidir; şu an sürdüğü için “are having” doğrudur.",
      },
      {
        id: "a2-01-ex7",
        type: "error-fix",
        promptTr: "Eksik yardımcı fiili ekle.",
        tokens: ["Why", "they", "waiting", "outside", "in", "the", "rain?"],
        errorIndex: 1,
        fixes: ["are they", "do they", "is they"],
        correctFixIndex: 0,
        correctSentence: "Why are they waiting outside in the rain?",
        explanation:
          "Present Continuous sorusunda “are” yardımcı fiili özneden önce mutlaka yer alır.",
      },
    ],
  },
  {
    id: "a2-02",
    order: 7,
    level: "A2",
    title: "Past Simple (Geçmiş Zaman: Düzenli & Düzensiz)",
    subtitle: "Bitmiş geçmiş olaylar, was/were ve “Did + yalın fiil” kuralı",
    estimatedMinutes: 6,
    tags: ["past simple", "irregular verbs", "did", "was were", "geçmiş zaman"],
    coreRule:
      "Geçmişte belirli bir zamanda başlayıp bitmiş olaylar Past Simple ile anlatılır. Olumlu cümlede fiilin 2. hâli (V2) kullanılır; olumsuzda “didn't”, soruda “Did” geldiği anda ana fiil 1. hâline (V1) döner.",
    turkishBridge: {
      summary:
        "Türkçede “Gittin mi?” derken geçmiş zaman eki (-di) fiilin üzerinde kalır. İngilizcede geçmiş zamanı “Did” üstlendiği için ana fiil yeniden yalın olur (“Did you go?”).",
      turkishLogic: "Dün toplantıya katılmadı. / Dün oraya gittin mi?",
      englishLogic:
        "He didn't attend the meeting yesterday. / Did you go there yesterday?",
      keyTakeaway:
        "Geçmiş zaman belirteçleri (yesterday, last week, two days ago, in 2019) geldiğinde otomatik olarak Past Simple düşün.",
    },
    formulas: [
      {
        label: "Olumlu (V2)",
        slots: [
          { role: "Özne", text: "I / She / They" },
          { role: "Fiil (V2)", text: "finished / went / bought", emphasis: true },
          { role: "Zaman", text: "yesterday / last night" },
        ],
        exampleEn: "We caught the last ferry back to the city.",
        exampleTr: "Şehre dönen son vapuru yakaladık.",
      },
      {
        label: "Olumsuz & Soru (Did + V1)",
        slots: [
          { role: "Olumsuz", text: "didn't + V1 (go / see)", emphasis: true },
          { role: "Soru", text: "Did + özne + V1?", emphasis: true },
        ],
        exampleEn: "Did you remember to lock the side door?",
        exampleTr: "Yan kapıyı kilitlemeyi hatırladın mı?",
      },
      {
        label: "To Be (was / were)",
        slots: [
          { role: "I/He/She/It", text: "was / wasn't", emphasis: true },
          { role: "You/We/They", text: "were / weren't", emphasis: true },
        ],
        exampleEn: "The roads were icy, so we drove slowly.",
        exampleTr: "Yollar buzlu olduğu için yavaş sürdük.",
      },
    ],
    examples: [
      {
        en: "She moved to Izmir three years ago.",
        tr: "Üç yıl önce İzmir'e taşındı.",
        highlight: "moved ... three years ago",
        context: "Düzenli fiil",
      },
      {
        en: "I woke up early and made fresh coffee.",
        tr: "Erken uyandım ve taze kahve yaptım.",
        highlight: "woke up ... made",
        context: "Düzensiz fiiller",
      },
      {
        en: "They didn't hear the doorbell because of the music.",
        tr: "Müzik yüzünden kapı zilini duymadılar.",
        highlight: "didn't hear",
        context: "Olumsuz",
      },
      {
        en: "Did the package arrive before you left?",
        tr: "Sen çıkmadan önce paket ulaştı mı?",
        highlight: "Did ... arrive",
        context: "Soru",
      },
      {
        en: "We were exhausted after the twelve-hour flight.",
        tr: "On iki saatlik uçuşun ardından bitkin durumdaydık.",
        highlight: "were exhausted",
        context: "Was / Were",
      },
      {
        en: "He spent the entire weekend repairing his bicycle.",
        tr: "Tüm hafta sonunu bisikletini tamir ederek geçirdi.",
        highlight: "spent",
        context: "Düzensiz fiil",
      },
      {
        en: "Where did you buy that linen shirt?",
        tr: "O keten gömleği nereden aldın?",
        highlight: "did you buy",
        context: "Soru",
      },
      {
        en: "It wasn't easy at first, but I learned quickly.",
        tr: "Başta kolay değildi ama çabuk öğrendim.",
        highlight: "wasn't ... learned",
        context: "Karma",
      },
    ],
    minimalPairs: [
      {
        title: "didn't + V1 vs. wasn't / weren't + sıfat",
        leftEn: "I didn't enjoy the concert.",
        leftTr: "Konserden keyif almadım. (enjoy = fiil → didn't)",
        rightEn: "I wasn't ready for the concert.",
        rightTr: "Konsere hazır değildim. (ready = sıfat → wasn't)",
        difference:
          "Eylem fiilini olumsuz yaparken “didn't”, sıfat/isim/yer durumlarında “wasn't / weren't” kullanılır.",
      },
      {
        title: "ago (şimdiden geriye) vs. before (başka bir olaydan önce)",
        leftEn: "I graduated five years ago.",
        leftTr: "Beş yıl önce mezun oldum.",
        rightEn: "I finished the report before lunch.",
        rightTr: "Raporu öğle yemeğinden önce bitirdim.",
        difference:
          "“Ago” her zaman sürenin sonuna gelir ve bugünden geriye sayar: two days ago.",
      },
    ],
    traps: [
      {
        wrong: "Did you went to the movie theater last night?",
        right: "Did you go to the movie theater last night?",
        tr: "Dün gece sinemaya gittin mi?",
        why: "“Did” geçmiş zamanı zaten taşır; fiil ikinci hâlde (went) değil yalın (go) kalır.",
      },
      {
        wrong: "I didn't was at home yesterday.",
        right: "I wasn't at home yesterday.",
        tr: "Dün evde değildim.",
        why: "“To be” kendi olumsuzunu ve sorusunu yapar (wasn't / Were you?); “did” ile birleşmez.",
      },
      {
        wrong: "She buyed a new keyboard last week.",
        right: "She bought a new keyboard last week.",
        tr: "Geçen hafta yeni bir klavye aldı.",
        why: "“Buy” düzensiz bir fiildir; 2. hâli “buyed” değil “bought”tur.",
      },
    ],
    exercises: [
      {
        id: "a2-02-ex1",
        type: "cloze",
        promptTr: "Düzensiz fiilin doğru 2. hâlini seç.",
        sentence: "Last summer, we ___ across the northern coast by car.",
        options: ["drived", "drove", "driven", "drive"],
        answerIndex: 1,
        fullSentence:
          "Last summer, we drove across the northern coast by car.",
        explanation: "“Drive” fiilinin Past Simple (V2) biçimi “drove”dur.",
      },
      {
        id: "a2-02-ex2",
        type: "cloze",
        promptTr: "Olumsuz geçmiş zaman yapısını tamamla.",
        sentence: "I called twice, but he ___ answer his phone.",
        options: ["wasn't", "didn't", "doesn't", "hadn't"],
        answerIndex: 1,
        fullSentence: "I called twice, but he didn't answer his phone.",
        explanation:
          "“Answer” bir eylem fiilidir; geçmiş zamanda “didn't + V1” ile olumsuz yapılır.",
      },
      {
        id: "a2-02-ex3",
        type: "contrast",
        situationTr: "Arkadaşına dün akşam yorgun olup olmadığını soruyorsun.",
        options: [
          "Did you tired last night?",
          "Were you tired last night?",
        ],
        answerIndex: 1,
        explanation:
          "“Tired” bir sıfattır; geçmiş durum sorusu “Did” ile değil “Were you” ile kurulur.",
      },
      {
        id: "a2-02-ex4",
        type: "order",
        promptTr: "“Tren ne zaman istasyondan ayrıldı?” sorusunu kur.",
        chunks: ["When", "did", "the train", "leave", "the station?"],
        correctSentence: "When did the train leave the station?",
        explanation:
          "Soru kelimesi + did + özne + yalın fiil (leave).",
      },
      {
        id: "a2-02-ex5",
        type: "error-fix",
        promptTr: "Past Simple sorusundaki hatayı bul ve düzelt.",
        tokens: ["Did", "she", "told", "you", "the", "new", "address?"],
        errorIndex: 2,
        fixes: ["tell", "tells", "telling"],
        correctFixIndex: 0,
        correctSentence: "Did she tell you the new address?",
        explanation:
          "“Did” yardımcı fiilinden sonra ana fiil mutlaka yalın hâle (tell) döner.",
      },
      {
        id: "a2-02-ex6",
        type: "order",
        promptTr: "“Dün gece kapıyı kilitlemeyi unuttum.” cümlesini kur.",
        chunks: ["I", "forgot", "to lock", "the door", "last night."],
        correctSentence: "I forgot to lock the door last night.",
        explanation:
          "“Forget” düzensiz fiilinin V2 hâli “forgot”tur; zaman ifadesi cümle sonunda durur.",
      },
      {
        id: "a2-02-ex7",
        type: "error-fix",
        promptTr: "“To be” olumsuzundaki hatayı düzelt.",
        tokens: ["The", "tickets", "didn't", "cheap", "at", "all."],
        errorIndex: 2,
        fixes: ["weren't", "wasn't", "aren't"],
        correctFixIndex: 0,
        correctSentence: "The tickets weren't cheap at all.",
        explanation:
          "“Cheap” sıfattır ve “tickets” çoğuldur; geçmiş olumsuzda “weren't” kullanılır.",
      },
    ],
  },
  {
    id: "a2-03",
    order: 8,
    level: "A2",
    title: "Gelecek İfadeleri: will, going to ve Present Continuous",
    subtitle: "Anlık karar, önceden plan ve kesinleşmiş randevu ayrımı",
    estimatedMinutes: 6,
    tags: ["future", "will", "going to", "gelecek zaman", "plan"],
    coreRule:
      "İngilizcede gelecek zaman tek değildir; konuşmacının niyetine göre değişir: o an verilen karar/söz için “will”, önceden yapılmış niyet/kanıtlı tahmin için “be going to”, takvime işlenmiş kesin randevu için “Present Continuous” kullanılır.",
    turkishBridge: {
      summary:
        "Türkçede üç durumun hepsi “-ecek/-acak” veya şimdiki zamanla söylenir (“Yarın doktora gideceğim”). İngilizcede kararın NE ZAMAN alındığı yapıyı belirler.",
      turkishLogic: "“Dur, kapıyı ben açarım.” / “Yarın İzmir'e gidiyorum.”",
      englishLogic:
        "“Wait, I'll open the door.” (anlık) / “I'm flying to Izmir tomorrow.” (biletli plan)",
      keyTakeaway:
        "Konuşma anında karar → will. Önceden karar + niyet → going to. Saat/yer belli randevu → am/is/are + V-ing.",
    },
    formulas: [
      {
        label: "will (Anlık Karar / Söz)",
        slots: [
          { role: "Özne", text: "I / We" },
          { role: "Kip", text: "will ('ll) / won't", emphasis: true },
          { role: "Yalın Fiil", text: "help / call" },
        ],
        exampleEn: "That bag looks heavy—I'll carry it for you.",
        exampleTr: "O çanta ağır görünüyor; senin yerine ben taşıyayım.",
      },
      {
        label: "be going to (Niyet / Kanıt)",
        slots: [
          { role: "Özne + Be", text: "I'm / It's" },
          { role: "Yapı", text: "going to", emphasis: true },
          { role: "Yalın Fiil", text: "study / rain" },
        ],
        exampleEn: "Look at those dark clouds—it's going to pour.",
        exampleTr: "Şu kara bulutlara bak; sağanak yağacak.",
      },
      {
        label: "Present Continuous (Randevu)",
        slots: [
          { role: "Özne + Be", text: "We're / She's" },
          { role: "V-ing", text: "meeting / flying", emphasis: true },
          { role: "Kesin Zaman", text: "at 4 PM tomorrow" },
        ],
        exampleEn: "I'm seeing the dentist at three on Tuesday.",
        exampleTr: "Salı günü saat üçte diş hekimine gidiyorum (randevum var).",
      },
    ],
    examples: [
      {
        en: "Oh, we're out of bread. I'll pick some up on my way home.",
        tr: "Aa, ekmeğimiz bitmiş. Eve dönerken biraz alırım.",
        highlight: "I'll pick some up",
        context: "Anlık karar",
      },
      {
        en: "I promise I won't tell anyone about the surprise.",
        tr: "Söz veriyorum, sürprizden kimseye bahsetmeyeceğim.",
        highlight: "won't tell",
        context: "Söz verme",
      },
      {
        en: "She is going to take a Spanish course this fall.",
        tr: "Bu sonbahar İspanyolca kursuna yazılacak.",
        highlight: "is going to take",
        context: "Önceden niyet",
      },
      {
        en: "Watch out! That glass is going to fall off the edge.",
        tr: "Dikkat et! O bardak kenardan düşecek.",
        highlight: "is going to fall",
        context: "Görünür kanıt",
      },
      {
        en: "We're having dinner with Selin and Can tonight at eight.",
        tr: "Bu akşam sekizde Selin ve Can ile akşam yemeği yiyoruz.",
        highlight: "We're having dinner",
        context: "Kesinleşmiş plan",
      },
      {
        en: "I think electric cars will become much cheaper soon.",
        tr: "Bence elektrikli arabalar yakında çok daha ucuz olacak.",
        highlight: "will become",
        context: "Kişisel tahmin",
      },
      {
        en: "Are you going to apply for the scholarship?",
        tr: "Bursa başvurmayı düşünüyor musun?",
        highlight: "Are you going to apply",
        context: "Soru (Niyet)",
      },
      {
        en: "Shall we take a short break before the next section?",
        tr: "Bir sonraki bölümden önce kısa bir mola verelim mi?",
        highlight: "Shall we take",
        context: "Öneri",
        note: "“Shall I / Shall we” kibar öneri ve teklifler için çok doğaldır.",
      },
    ],
    minimalPairs: [
      {
        title: "Anlık karar (will) vs. Önceden alınmış karar (going to)",
        leftEn: "A: The phone is ringing. B: I'll get it.",
        leftTr: "Telefon çalıyor. — Ben bakarım. (O an karar verdi)",
        rightEn: "I'm going to call my mom after dinner.",
        rightTr: "Akşam yemeğinden sonra annemi arayacağım. (Önceden planlı)",
        difference:
          "Konuşma anında doğan kararlarda “will”, zihinde zaten var olan niyette “going to” kullanılır.",
      },
      {
        title: "Kişisel görüş (will) vs. Gözle görülür kanıt (going to)",
        leftEn: "I think our team will win the championship.",
        leftTr: "Bence takımımız şampiyonluğu kazanacak. (Tahmin/inanç)",
        rightEn: "It's 4–0 with two minutes left; they're going to win.",
        rightTr: "İki dakika kala 4-0; kazanacaklar. (Somut kanıt)",
        difference:
          "Eldeki somut işarete dayalı yakın tahminde “going to” çok daha doğaldır.",
      },
    ],
    traps: [
      {
        wrong: "Look at the traffic! We will be late.",
        right: "Look at the traffic! We're going to be late.",
        tr: "Trafiğe bak! Geç kalacağız.",
        why: "Gözle görülür somut bir kanıt (yoğun trafik) olduğunda “going to” tercih edilir.",
      },
      {
        wrong: "I will meet my dentist at 3 PM today; I booked it last week.",
        right: "I'm seeing my dentist at 3 PM today; I booked it last week.",
        tr: "Bugün saat 3'te diş hekimimle randevum var; geçen hafta aldım.",
        why: "Saat ve yer ayarlanmış kesin randevularda Present Continuous kullanılır.",
      },
      {
        wrong: "She will to call you tomorrow.",
        right: "She will call you tomorrow.",
        tr: "Yarın seni arayacak.",
        why: "“Will” bir modal yardımcı fiildir; ardından asla “to” gelmez, doğrudan yalın fiil gelir.",
      },
    ],
    exercises: [
      {
        id: "a2-03-ex1",
        type: "cloze",
        promptTr: "Konuşma anında verilen spontane yardım kararını seç.",
        sentence: "Wait, don't lift that box alone—I ___ help you.",
        options: ["am helping", "will", "going to", "am going"],
        answerIndex: 1,
        fullSentence: "Wait, don't lift that box alone—I will help you.",
        explanation:
          "Anlık teklif ve kararlar her zaman “will ('ll)” ile kurulur.",
      },
      {
        id: "a2-03-ex2",
        type: "cloze",
        promptTr: "Somut kanıta dayalı yakın tahmini seç.",
        sentence: "The sky is completely black; it ___ rain any minute.",
        options: ["will", "is going to", "rains", "is raining"],
        answerIndex: 1,
        fullSentence:
          "The sky is completely black; it is going to rain any minute.",
        explanation:
          "Kara gökyüzü somut kanıt olduğu için “is going to” en doğal seçimdir.",
      },
      {
        id: "a2-03-ex3",
        type: "contrast",
        situationTr: "Biletlerini geçen ay aldın; yarın sabah Şikago'ya uçuyorsun.",
        options: [
          "I'm flying to Chicago tomorrow morning.",
          "I'll fly to Chicago tomorrow morning.",
        ],
        answerIndex: 0,
        explanation:
          "Bileti alınmış, saati kesinleşmiş yolculuk ve randevularda Present Continuous kullanılır.",
      },
      {
        id: "a2-03-ex4",
        type: "order",
        promptTr: "“Bu yaz yeni bir beceri öğreneceğim.” (niyet) cümlesini kur.",
        chunks: ["I'm", "going to", "learn", "a new skill", "this summer."],
        correctSentence: "I'm going to learn a new skill this summer.",
        explanation:
          "Önceden karar verilmiş kişisel niyetlerde “be going to + yalın fiil” kullanılır.",
      },
      {
        id: "a2-03-ex5",
        type: "error-fix",
        promptTr: "Will sonrası yapılan klasik hatayı düzelt.",
        tokens: ["Don't", "worry,", "I", "will", "to", "send", "it", "tonight."],
        errorIndex: 4,
        fixes: ["(kaldır)", "for", "going"],
        correctFixIndex: 0,
        correctSentence: "Don't worry, I will send it tonight.",
        explanation:
          "“Will”den sonra “to” kullanılmaz; doğrudan yalın fiil (“send”) gelir.",
      },
      {
        id: "a2-03-ex6",
        type: "cloze",
        promptTr: "Nazik bir ortak öneri sorusu kur.",
        sentence: "___ we order pizza or cook something quick?",
        options: ["Will", "Shall", "Are", "Going"],
        answerIndex: 1,
        fullSentence: "Shall we order pizza or cook something quick?",
        explanation:
          "“Yapalım mı?” anlamındaki öneri sorularında “Shall we...?” kullanılır.",
      },
      {
        id: "a2-03-ex7",
        type: "order",
        promptTr: "“Söz veriyorum bir daha geç kalmayacağım.” cümlesini kur.",
        chunks: ["I promise", "I", "won't", "be late", "again."],
        correctSentence: "I promise I won't be late again.",
        explanation:
          "Söz verme cümlelerinde olumsuz gelecek için “won't + yalın fiil” kullanılır.",
      },
    ],
  },
  {
    id: "a2-04",
    order: 9,
    level: "A2",
    title: "Temel Kipler: can, could, must, have to, should",
    subtitle: "Yetenek, tavsiye ve kritik “mustn't vs. don't have to” ayrımı",
    estimatedMinutes: 6,
    tags: ["modals", "can could", "must have to", "should", "kipler"],
    coreRule:
      "Modal fiiller (can, could, must, should) tüm öznelerde aynı kalır (-s almaz) ve doğrudan yalın fiille kullanılır. En önemli ayrım olumsuzdadır: “mustn't” kesin yasak, “don't have to” ise gerek yok (zorunlu değil) demektir.",
    turkishBridge: {
      summary:
        "Türkçede “yapmamalısın” (yasak) ile “yapmak zorunda değilsin” (serbestsin) farklıdır ama İngilizcede olumluları (must / have to) benzer olduğu için olumsuzlarda sıkça karıştırılır.",
      turkishLogic: "Burada sigara içemezsin (yasak) ≠ Kravat takmak zorunda değilsin (gerek yok)",
      englishLogic:
        "You mustn't smoke here. ≠ You don't have to wear a tie.",
      keyTakeaway:
        "mustn't = YASAK. don't have to = GEREK YOK. should = TAVSİYE. could = geçmiş yetenek veya kibar rica.",
    },
    formulas: [
      {
        label: "Yetenek & Kibar Rica",
        slots: [
          { role: "Şimdi / İzin", text: "can / can't + V1", emphasis: true },
          { role: "Geçmiş / Kibar", text: "could / couldn't + V1", emphasis: true },
        ],
        exampleEn: "Could you speak a little more slowly, please?",
        exampleTr: "Biraz daha yavaş konuşabilir misiniz, lütfen?",
      },
      {
        label: "Zorunluluk & Yasak",
        slots: [
          { role: "İç / Kural", text: "must / have to + V1", emphasis: true },
          { role: "Yasak", text: "mustn't + V1", emphasis: true },
          { role: "Gerek yok", text: "don't have to + V1", emphasis: true },
        ],
        exampleEn: "You don't have to print the ticket; a phone screen is fine.",
        exampleTr: "Bileti yazdırmana gerek yok; telefon ekranı yeterli.",
      },
      {
        label: "Tavsiye (should)",
        slots: [
          { role: "Öneri", text: "should / shouldn't", emphasis: true },
          { role: "Yalın Fiil", text: "rest / ignore" },
        ],
        exampleEn: "You should back up your photos regularly.",
        exampleTr: "Fotoğraflarını düzenli olarak yedeklemelisin.",
      },
    ],
    examples: [
      {
        en: "My grandmother could speak three languages fluently.",
        tr: "Büyükannem üç dili akıcı biçimde konuşabiliyordu.",
        highlight: "could speak",
        context: "Geçmiş yetenek",
      },
      {
        en: "Passengers must fasten their seatbelts during takeoff.",
        tr: "Yolcular kalkış sırasında emniyet kemerlerini bağlamalıdır.",
        highlight: "must fasten",
        context: "Resmî kural",
      },
      {
        en: "I have to renew my passport before September.",
        tr: "Eylülden önce pasaportumu yenilemem gerekiyor.",
        highlight: "have to renew",
        context: "Dış zorunluluk",
      },
      {
        en: "You mustn't share your verification code with anyone.",
        tr: "Doğrulama kodunu kesinlikle kimseyle paylaşmamalısın.",
        highlight: "mustn't share",
        context: "Kesin yasak",
      },
      {
        en: "We don't have to wake up early tomorrow; it's a holiday.",
        tr: "Yarın erken kalkmak zorunda değiliz; tatil.",
        highlight: "don't have to wake up",
        context: "Zorunluluk yok",
      },
      {
        en: "You shouldn't skip breakfast before an exam.",
        tr: "Sınavdan önce kahvaltıyı atlamamalısın.",
        highlight: "shouldn't skip",
        context: "Tavsiye",
      },
      {
        en: "Did you have to pay extra for the extra suitcase?",
        tr: "Ekstra valiz için fazladan ödeme yapmak zorunda kaldın mı?",
        highlight: "Did you have to pay",
        context: "Geçmiş zorunluluk",
        note: "“Must”ın geçmiş zamanı yoktur; geçmiş zorunluluk “had to / Did you have to” ile kurulur.",
      },
      {
        en: "Can I leave my luggage here until check-in?",
        tr: "Giriş saatine kadar bagajımı burada bırakabilir miyim?",
        highlight: "Can I leave",
        context: "İzin",
      },
    ],
    minimalPairs: [
      {
        title: "mustn't (yasak) vs. don't have to (isteğe bağlı)",
        leftEn: "You mustn't park in front of the hospital gate.",
        leftTr: "Hastane kapısının önüne park etmemelisin. (Yasak!)",
        rightEn: "You don't have to park inside; the street is free.",
        rightTr: "İçeri park etmek zorunda değilsin; sokak ücretsiz. (Tercih senin)",
        difference:
          "En kritik B1 altı ayrımdır: mustn't = yapma, don't have to = istersen yapma.",
      },
      {
        title: "should (tavsiye) vs. must (zorunluluk)",
        leftEn: "You should try the seafood in this town.",
        leftTr: "Bu kasabada deniz ürünlerini denemelisin. (İyi fikir)",
        rightEn: "You must show your ID at the security desk.",
        rightTr: "Güvenlik masasında kimliğini göstermelisin. (Zorunlu)",
        difference:
          "“Should” yumuşak öneri, “must / have to” kural ve mecburiyet bildirir.",
      },
    ],
    traps: [
      {
        wrong: "Admission is free; you mustn't pay.",
        right: "Admission is free; you don't have to pay.",
        tr: "Giriş ücretsiz; ödeme yapmana gerek yok.",
        why: "Ödeme yapmak yasak değil, sadece zorunlu değil → “don't have to”.",
      },
      {
        wrong: "She can swims very fast.",
        right: "She can swim very fast.",
        tr: "Çok hızlı yüzebilir.",
        why: "Modal fiillerden (can, must, should) sonra gelen ana fiil asla -s, -ed veya to almaz.",
      },
      {
        wrong: "Yesterday I musted finish the report.",
        right: "Yesterday I had to finish the report.",
        tr: "Dün raporu bitirmek zorunda kaldım.",
        why: "“Must” geçmiş zamanda çekimlenmez; geçmiş zorunluluk için “had to” kullanılır.",
      },
    ],
    exercises: [
      {
        id: "a2-04-ex1",
        type: "cloze",
        promptTr: "Gerek olmadığını (isteğe bağlılığı) ifade eden seçeneği bul.",
        sentence: "The office is casual on Fridays, so you ___ wear a suit.",
        options: ["mustn't", "don't have to", "can't", "shouldn't to"],
        answerIndex: 1,
        fullSentence:
          "The office is casual on Fridays, so you don't have to wear a suit.",
        explanation:
          "Takım elbise yasak değil, sadece zorunlu değil → “don't have to”.",
      },
      {
        id: "a2-04-ex2",
        type: "cloze",
        promptTr: "Kesin bir güvenlik yasağını seç.",
        sentence: "Visitors ___ take flash photos inside the gallery.",
        options: ["don't have to", "mustn't", "doesn't have to", "needn't"],
        answerIndex: 1,
        fullSentence:
          "Visitors mustn't take flash photos inside the gallery.",
        explanation:
          "Flaşla fotoğraf çekmenin yasak olduğu “mustn't” ile belirtilir.",
      },
      {
        id: "a2-04-ex3",
        type: "contrast",
        situationTr: "Arkadaşına geçmişte yaşanan bir zorunluluğu anlatıyorsun.",
        options: [
          "I had to wait two hours at the bank yesterday.",
          "I must wait two hours at the bank yesterday.",
        ],
        answerIndex: 0,
        explanation:
          "Geçmiş zamandaki zorunluluklar için “must” değil “had to” kullanılır.",
      },
      {
        id: "a2-04-ex4",
        type: "order",
        promptTr: "“Lütfen pencereyi biraz açabilir misiniz?” kibar ricasını kur.",
        chunks: ["Could you", "open", "the window", "a little,", "please?"],
        correctSentence: "Could you open the window a little, please?",
        explanation:
          "Kibar ricalarda “Could you + yalın fiil” kalıbı kullanılır.",
      },
      {
        id: "a2-04-ex5",
        type: "error-fix",
        promptTr: "Modal sonrası fazla kelimeyi bul ve düzelt.",
        tokens: ["You", "should", "to", "drink", "more", "water."],
        errorIndex: 2,
        fixes: ["(kaldır)", "have", "be"],
        correctFixIndex: 0,
        correctSentence: "You should drink more water.",
        explanation:
          "“Should” ardından “to” almaz; doğrudan yalın fiil (“drink”) gelir.",
      },
      {
        id: "a2-04-ex6",
        type: "cloze",
        promptTr: "Geçmişteki yetenek cümlesini tamamla.",
        sentence: "When I was five, I ___ ride a bike without training wheels.",
        options: ["can", "could", "must", "should"],
        answerIndex: 1,
        fullSentence:
          "When I was five, I could ride a bike without training wheels.",
        explanation:
          "Geçmişteki genel yetenekler için “could” kullanılır.",
      },
      {
        id: "a2-04-ex7",
        type: "error-fix",
        promptTr: "3. tekil şahısta modal çekim hatasını düzelt.",
        tokens: ["He", "cans", "fix", "almost", "any", "laptop."],
        errorIndex: 1,
        fixes: ["can", "can to", "is can"],
        correctFixIndex: 0,
        correctSentence: "He can fix almost any laptop.",
        explanation:
          "Modal fiiller he/she/it öznesinde bile -s takısı almaz.",
      },
    ],
  },
  {
    id: "a2-05",
    order: 10,
    level: "A2",
    title: "Sıfatlar, Zarflar ve Karşılaştırma (-er / more / the most)",
    subtitle: "Karşılaştırma, en üstünlük, as...as ve too / enough konumu",
    estimatedMinutes: 6,
    tags: ["comparatives", "superlatives", "adverbs", "too enough", "karşılaştırma"],
    coreRule:
      "Kısa sıfatlar -er / the -est (faster / the fastest), uzun sıfatlar more / the most (more reliable / the most reliable) alır. Sıfat ismi niteler (a careful driver), zarf ise fiilin nasıl yapıldığını anlatır (drives carefully).",
    turkishBridge: {
      summary:
        "Türkçede “daha” ve “en” her sıfatın önüne konur (“daha büyük, daha pahalı”). İngilizcede kelime uzunluğuna göre ek veya “more/most” seçilir; ikisi asla aynı anda kullanılmaz (“more bigger” YANLIŞ!).",
      turkishLogic: "Yeterince büyük · Yeterince zaman",
      englishLogic:
        "big enough (sıfattan SONRA) · enough time (isimden ÖNCE)",
      keyTakeaway:
        "Düzensiz 3’lü: good → better → the best | bad → worse → the worst | far → farther/further → the farthest/furthest.",
    },
    formulas: [
      {
        label: "Karşılaştırma (Comparative)",
        slots: [
          { role: "Kısa", text: "cheaper / easier than", emphasis: true },
          { role: "Uzun", text: "more comfortable than", emphasis: true },
        ],
        exampleEn: "Taking the train is much calmer than driving in traffic.",
        exampleTr: "Trene binmek trafikte araba sürmekten çok daha sakin.",
      },
      {
        label: "En Üstünlük & Eşitlik",
        slots: [
          { role: "Superlative", text: "the busiest / the most useful", emphasis: true },
          { role: "Eşitlik", text: "as + sıfat + as", emphasis: true },
        ],
        exampleEn: "This route isn't as steep as the one we took yesterday.",
        exampleTr: "Bu rota dün gittiğimiz kadar dik değil.",
      },
      {
        label: "too & enough",
        slots: [
          { role: "Fazla", text: "too + sıfat (too loud)", emphasis: true },
          { role: "Yeterli", text: "sıfat + enough / enough + isim", emphasis: true },
        ],
        exampleEn: "The room is bright enough, and we have enough chairs.",
        exampleTr: "Oda yeterince aydınlık ve yeterince sandalyemiz var.",
      },
    ],
    examples: [
      {
        en: "The new keyboard is quieter and lighter than my old one.",
        tr: "Yeni klavye eskisinden daha sessiz ve daha hafif.",
        highlight: "quieter and lighter than",
        context: "Karşılaştırma",
      },
      {
        en: "August is usually the hottest month of the year here.",
        tr: "Ağustos burada genellikle yılın en sıcak ayıdır.",
        highlight: "the hottest",
        context: "En üstünlük",
      },
      {
        en: "She explained the process clearly and patiently.",
        tr: "Süreci açık ve sabırlı bir şekilde anlattı.",
        highlight: "clearly and patiently",
        context: "Zarf (-ly)",
      },
      {
        en: "He plays the piano surprisingly well.",
        tr: "Piyanoyu şaşırtıcı derecede iyi çalıyor.",
        highlight: "well",
        context: "Düzensiz zarf",
        note: "“Good” sıfattır; fiili nitelerken zarf hâli “well” kullanılır.",
      },
      {
        en: "Is the suitcase light enough to carry upstairs?",
        tr: "Valiz yukarı taşımak için yeterince hafif mi?",
        highlight: "light enough",
        context: "Sıfat + enough",
      },
      {
        en: "We don't have enough ingredients to make the soup.",
        tr: "Çorbayı yapmak için yeterince malzememiz yok.",
        highlight: "enough ingredients",
        context: "Enough + isim",
      },
      {
        en: "This laptop is far more reliable than the previous model.",
        tr: "Bu dizüstü bilgisayar önceki modelden çok daha güvenilir.",
        highlight: "far more reliable than",
        context: "Pekiştirme",
        note: "Karşılaştırmayı güçlendirmek için “very” değil “much / far / a lot” kullanılır.",
      },
      {
        en: "She works hard, and she hardly ever misses a deadline.",
        tr: "Çok sıkı çalışır ve bir teslim tarihini neredeyse hiç kaçırmaz.",
        highlight: "hard ... hardly",
        context: "İnce fark",
        note: "“Hard” = sıkı/çok; “hardly” = neredeyse hiç!",
      },
    ],
    minimalPairs: [
      {
        title: "hard (sıkı/çok) vs. hardly (neredeyse hiç)",
        leftEn: "He studied hard for the final exam.",
        leftTr: "Final sınavı için çok sıkı çalıştı.",
        rightEn: "He hardly studied for the final exam.",
        rightTr: "Final sınavı için neredeyse hiç çalışmadı.",
        difference:
          "“Hard” hem sıfat hem zarftır; “hardly” onun zarfı değil, bambaşka (“neredeyse hiç”) anlamdadır.",
      },
      {
        title: "too (aşırı / olumsuz) vs. very (çok / nötr)",
        leftEn: "The coffee is very hot, just how I like it.",
        leftTr: "Kahve çok sıcak, tam sevdiğim gibi.",
        rightEn: "The coffee is too hot to drink right now.",
        rightTr: "Kahve şu an içilemeyecek kadar aşırı sıcak.",
        difference:
          "“Too” her zaman bir sorun/aşırılık taşır; güzel bir şeyi övmek için “too” kullanılmaz.",
      },
    ],
    traps: [
      {
        wrong: "This bridge is more longer than the old one.",
        right: "This bridge is longer than the old one.",
        tr: "Bu köprü eskisinden daha uzun.",
        why: "“-er” ve “more” asla birlikte kullanılmaz; kısa sıfat yalnızca “-er” alır.",
      },
      {
        wrong: "He speaks English very good.",
        right: "He speaks English very well.",
        tr: "İngilizceyi çok iyi konuşuyor.",
        why: "Fiili (“speaks”) niteleyen sözcük sıfat (good) değil zarf (well) olmalıdır.",
      },
      {
        wrong: "The water isn't enough warm for swimming.",
        right: "The water isn't warm enough for swimming.",
        tr: "Su yüzmek için yeterince sıcak değil.",
        why: "“Enough” isimden önce (enough money), sıfat ve zarftan SONRA (warm enough) gelir.",
      },
    ],
    exercises: [
      {
        id: "a2-05-ex1",
        type: "cloze",
        promptTr: "Karşılaştırmayı pekiştiren doğru kelimeyi seç.",
        sentence: "Today's lecture was ___ more engaging than last week's.",
        options: ["very", "much", "more", "so"],
        answerIndex: 1,
        fullSentence:
          "Today's lecture was much more engaging than last week's.",
        explanation:
          "Karşılaştırmalı yapıların (more .../ -er) önüne “very” değil “much / far / a lot” gelir.",
      },
      {
        id: "a2-05-ex2",
        type: "cloze",
        promptTr: "“Enough” kelimesinin doğru yerleşimini seç.",
        sentence: "Do we have ___ to finish the presentation before lunch?",
        options: ["time enough", "enough time", "too time", "many time"],
        answerIndex: 1,
        fullSentence:
          "Do we have enough time to finish the presentation before lunch?",
        explanation: "“Time” bir isimdir; “enough” isimlerin önünde yer alır.",
      },
      {
        id: "a2-05-ex3",
        type: "contrast",
        situationTr: "“Bu akşam neredeyse hiç uyuyamadım” demek istiyorsun.",
        options: [
          "I worked hard and slept hard last night.",
          "I hardly slept at all last night.",
        ],
        answerIndex: 1,
        explanation:
          "“Hardly” = neredeyse hiç anlamına gelir; “hard” ise sıkı/yoğun demektir.",
      },
      {
        id: "a2-05-ex4",
        type: "order",
        promptTr: "“Bu sokak düşündüğüm kadar gürültülü değil.” cümlesini kur.",
        chunks: ["This street", "isn't", "as noisy as", "I thought."],
        correctSentence: "This street isn't as noisy as I thought.",
        explanation:
          "Eşitsizlik karşılaştırmasında “not as + yalın sıfat + as” kalıbı kullanılır.",
      },
      {
        id: "a2-05-ex5",
        type: "error-fix",
        promptTr: "Çift karşılaştırma hatasını düzelt.",
        tokens: ["Your", "new", "apartment", "is", "more", "bigger", "than", "mine."],
        errorIndex: 4,
        fixes: ["much", "very", "most"],
        correctFixIndex: 0,
        correctSentence: "Your new apartment is much bigger than mine.",
        explanation:
          "“More bigger” yanlıştır; “bigger”ı güçlendirmek için “much” kullanılır.",
      },
      {
        id: "a2-05-ex6",
        type: "cloze",
        promptTr: "Fiili niteleyen doğru zarfı seç.",
        sentence: "Even under pressure, she handles difficult questions ___.",
        options: ["calm", "calmly", "calmer", "calmness"],
        answerIndex: 1,
        fullSentence:
          "Even under pressure, she handles difficult questions calmly.",
        explanation:
          "“Handles” fiilinin nasıl yapıldığını anlattığı için zarf (“calmly”) gerekir.",
      },
      {
        id: "a2-05-ex7",
        type: "error-fix",
        promptTr: "Sıfat + enough sırasındaki hatayı düzelt.",
        tokens: ["He", "isn't", "enough tall", "to", "reach", "that", "shelf."],
        errorIndex: 2,
        fixes: ["tall enough", "too tall", "very tall"],
        correctFixIndex: 0,
        correctSentence: "He isn't tall enough to reach that shelf.",
        explanation:
          "“Enough” her zaman sıfattan sonra gelir: “tall enough”.",
      },
    ],
  },
];
