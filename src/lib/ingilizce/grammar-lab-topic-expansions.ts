import type {
  GrammarPatternExample,
  GrammarTopicLabDrill,
} from "./grammar-lab-types";

export interface GrammarTopicLabExpansion {
  examples: readonly GrammarPatternExample[];
  drills: readonly GrammarTopicLabDrill[];
}

/**
 * 24 Odak Konu Atölyesi (topic-01 .. topic-24) için her konuya:
 * +2 yüksek çeşitlilikte %100 Amerikan İngilizcesi örnek (6 -> 8, toplam +48)
 * +1 odak alıştırma (5 -> 6, toplam +24)
 */
export const GRAMMAR_TOPIC_LAB_EXPANSIONS: Record<
  string,
  GrammarTopicLabExpansion
> = {
  "topic-01": {
    examples: [
      {
        en: "We moved into this apartment in 2022 and have loved the neighborhood ever since.",
        tr: "Bu daireye 2022'de taşındık ve o zamandan beri mahalleyi çok seviyoruz.",
        highlight: "moved...have loved",
        contextTr: "Yaşam",
        noteTr: "Kapalı yıl ('in 2022') Past Simple, bugüne uzanan sevgi Present Perfect.",
      },
      {
        en: "Have you checked the tire pressure yet before we hit the highway?",
        tr: "Otoyola çıkmadan önce lastik basıncını kontrol ettin mi?",
        highlight: "Have you checked",
        contextTr: "Seyahat",
      },
    ],
    drills: [
      {
        id: "t01-d6",
        level: "B1",
        promptTr: "'Bu hafta şu ana kadar' bitmemiş zaman dilimini tamamla.",
        sentence: "Our support team ___ forty-two tickets so far this week.",
        options: ["resolved", "has resolved", "was resolving"],
        correctIndex: 1,
        fullSentence: "Our support team has resolved forty-two tickets so far this week.",
        highlight: "has resolved",
        explanationTr: "'so far this week' henüz kapanmamış bir dönemdir → Present Perfect ('has resolved').",
      },
    ],
  },
  "topic-02": {
    examples: [
      {
        en: "The coffee beans smell incredible when you grind them fresh.",
        tr: "Kahve çekirdekleri taze öğütüldüğünde harika kokar.",
        highlight: "smell",
        contextTr: "Kafe",
        noteTr: "'smell' durum anlamında ('kokmak') '-ing' almaz.",
      },
      {
        en: "Why are you smelling the milk? Didn't we just buy it yesterday?",
        tr: "Sütü neden kokluyorsun? Onu daha dün almadık mı?",
        highlight: "are you smelling",
        contextTr: "Diyalog",
        noteTr: "Bilinçli koklama eylemi ('eylem') olduğunda '-ing' alır.",
      },
    ],
    drills: [
      {
        id: "t02-d6",
        level: "A2",
        promptTr: "Sahiplik değil 'yemek yeme eylemi' anlatan seçeneği bul.",
        sentence: "Can I call you back? We ___ dinner with Maya's parents right now.",
        options: ["have", "are having", "had"],
        correctIndex: 1,
        fullSentence: "Can I call you back? We are having dinner with Maya's parents right now.",
        highlight: "are having",
        explanationTr: "Yemek yemek bir eylemdir; 'right now' ile Present Continuous ('are having') kullanılır.",
      },
    ],
  },
  "topic-03": {
    examples: [
      {
        en: "She didn't use to drink black coffee, but now she brews a pot every morning.",
        tr: "Eskiden sade kahve içmezdi ama şimdi her sabah bir demlik demliyor.",
        highlight: "didn't use to",
        contextTr: "Alışkanlık",
        noteTr: "'didn't' gelince 'used to' → 'use to' olur!",
      },
      {
        en: "By the time the locksmith arrived, we had been sitting on the porch for an hour.",
        tr: "Çilingir geldiğinde bir saattir verandada oturuyorduk.",
        highlight: "had been sitting",
        contextTr: "Günlük",
      },
    ],
    drills: [
      {
        id: "t03-d6",
        level: "B2",
        promptTr: "Geçmişteki başka bir olaydan önce bitmiş eylemi seç.",
        sentence: "When we finally reached the trailhead, the shuttle ___ ten minutes earlier.",
        options: ["left", "had left", "was leaving"],
        correctIndex: 1,
        fullSentence: "When we finally reached the trailhead, the shuttle had left ten minutes earlier.",
        highlight: "had left",
        explanationTr: "Servisin kalkması bizim varmamızdan ÖNCE bittiği için Past Perfect ('had left') gerekir.",
      },
    ],
  },
  "topic-04": {
    examples: [
      {
        en: "The Amtrak train to Philadelphia departs from Track 6 at 7:15.",
        tr: "Philadelphia'ya giden Amtrak treni 7:15'te 6. perondan kalkar.",
        highlight: "departs",
        contextTr: "Tarife",
        noteTr: "Resmî sefer/uçuş/ders tarifeleri gelecek için Present Simple kullanır.",
      },
      {
        en: "This time next week, we'll be hiking through Yosemite Valley.",
        tr: "Gelecek hafta bu saatte Yosemite Vadisi'nde yürüyüş yapıyor olacağız.",
        highlight: "we'll be hiking",
        contextTr: "Seyahat",
      },
    ],
    drills: [
      {
        id: "t04-d6",
        level: "A2",
        promptTr: "Konuşma anında verilen anlık yardım teklifini seç.",
        sentence: "Those grocery bags look heavy — hold on, I ___ carry one for you.",
        options: ["am carrying", "will", "going to"],
        correctIndex: 1,
        fullSentence: "Those grocery bags look heavy — hold on, I will carry one for you.",
        highlight: "will",
        explanationTr: "Anlık gönüllü tekliflerde daima 'will' kullanılır.",
      },
    ],
  },
  "topic-05": {
    examples: [
      {
        en: "Please submit your expense receipts by Friday at five.",
        tr: "Lütfen masraf fişlerinizi cuma saat beşe kadar teslim edin.",
        highlight: "by Friday",
        contextTr: "İş",
        noteTr: "'by' = en geç o ana kadar (son teslim tarihi).",
      },
      {
        en: "Our corner pharmacy stays open until midnight on weekdays.",
        tr: "Köşedeki eczanemiz hafta içi gece yarısına kadar açık kalır.",
        highlight: "until midnight",
        contextTr: "Şehir",
        noteTr: "'until' = o ana kadar kesintisiz devam eder.",
      },
    ],
    drills: [
      {
        id: "t05-d6",
        level: "A2",
        promptTr: "Belirli bir gün/tarih önünde doğru edatı seç.",
        sentence: "The neighborhood street fair starts ___ Saturday morning at nine.",
        options: ["in", "on", "at"],
        correctIndex: 1,
        fullSentence: "The neighborhood street fair starts on Saturday morning at nine.",
        highlight: "on",
        explanationTr: "Gün adı eklendiği anda ('Saturday morning') daima 'on' kullanılır.",
      },
    ],
  },
  "topic-06": {
    examples: [
      {
        en: "She apologized for missing the client kickoff call.",
        tr: "Müşteri açılış görüşmesini kaçırdığı için özür diledi.",
        highlight: "apologized for",
        contextTr: "İş",
      },
      {
        en: "Are you familiar with the new payroll software yet?",
        tr: "Yeni bordro yazılımına aşina oldun mu?",
        highlight: "familiar with",
        contextTr: "Teknoloji",
      },
    ],
    drills: [
      {
        id: "t06-d6",
        level: "B1",
        promptTr: "'succeeded' fiilinin doğru edat eşini seç.",
        sentence: "After three attempts, the crew finally succeeded ___ restarting the generator.",
        options: ["in", "at", "on"],
        correctIndex: 0,
        fullSentence: "After three attempts, the crew finally succeeded in restarting the generator.",
        highlight: "succeeded in",
        explanationTr: "'succeed' daima 'in + V-ing' ile eşleşir ('succeed in doing something').",
      },
    ],
  },
  "topic-07": {
    examples: [
      {
        en: "It took us an honest hour to assemble the dining table.",
        tr: "Yemek masasını monte etmemiz tam bir saatimizi aldı.",
        highlight: "an honest hour",
        contextTr: "Ev",
        noteTr: "Sessiz 'h' sesinden dolayı 'honest' ve 'hour' önüne 'an' gelir.",
      },
      {
        en: "Fresh air and brisk walks do wonders for afternoon focus.",
        tr: "Temiz hava ve tempolu yürüyüşler öğleden sonra odaklanmaya harika gelir.",
        highlight: "Fresh air",
        contextTr: "Sağlık",
        noteTr: "Genel anlamlı sayılamayan kavramlar artikelsiz (Ø) kullanılır.",
      },
    ],
    drills: [
      {
        id: "t07-d6",
        level: "A2",
        promptTr: "Sessiz 'h' ve telaffuz kuralına göre doğru artikeli seç.",
        sentence: "She works as ___ UX researcher at a health-tech company in Seattle.",
        options: ["a", "an", "the"],
        correctIndex: 0,
        fullSentence: "She works as a UX researcher at a health-tech company in Seattle.",
        highlight: "a",
        explanationTr: "'UX' okunuşu /yu:-eks/ ünsüz /y/ sesiyle başlar → 'a UX researcher'!",
      },
    ],
  },
  "topic-08": {
    examples: [
      {
        en: "There isn't much room left in the trunk for another cooler.",
        tr: "Bagajda bir soğutucu çanta için pek yer kalmadı.",
        highlight: "much room",
        contextTr: "Seyahat",
        noteTr: "'room' ('yer/alan') anlamında sayılamaz → 'much room'.",
      },
      {
        en: "Luckily, we still have a little time before boarding begins.",
        tr: "Neyse ki biniş başlamadan önce hâlâ biraz vaktimiz var.",
        highlight: "a little time",
        contextTr: "Seyahat",
        noteTr: "'a little' = az ama yeterli (olumlu ton).",
      },
    ],
    drills: [
      {
        id: "t08-d6",
        level: "B1",
        promptTr: "Sayılamayan isimle doğru miktar belirleyicisini seç.",
        sentence: "Could you send me ___ about the warranty coverage?",
        options: ["an information", "some information", "many informations"],
        correctIndex: 1,
        fullSentence: "Could you send me some information about the warranty coverage?",
        highlight: "some information",
        explanationTr: "'information' sayılamaz; 'a/an' veya '-s' almaz → 'some information'.",
      },
    ],
  },
  "topic-09": {
    examples: [
      {
        en: "You'd better charge your portable battery before the storm hits.",
        tr: "Fırtına vurmadan önce taşınabilir bataryanı şarj etsen iyi olur.",
        highlight: "You'd better",
        contextTr: "Uyarı",
        noteTr: "'had better + V1' acil ve somut sonucu olan güçlü tavsiyedir.",
      },
      {
        en: "All passengers are required to fasten their seatbelts during turbulence.",
        tr: "Türbülans sırasında tüm yolcuların emniyet kemerlerini takması zorunludur.",
        highlight: "are required to",
        contextTr: "Resmî",
      },
    ],
    drills: [
      {
        id: "t09-d6",
        level: "B1",
        promptTr: "'had better' olumsuzunu doğru biçimde tamamla.",
        sentence: "You ___ forget your passport on the kitchen counter again.",
        options: ["had better not", "hadn't better", "don't better"],
        correctIndex: 0,
        fullSentence: "You had better not forget your passport on the kitchen counter again.",
        highlight: "had better not",
        explanationTr: "'had better' olumsuzu her zaman 'had better NOT + V1' olarak kurulur.",
      },
    ],
  },
  "topic-10": {
    examples: [
      {
        en: "The keys aren't in my jacket — I might have dropped them in the rideshare.",
        tr: "Anahtarlar ceketimde değil — araçta düşürmüş olabilirim.",
        highlight: "might have dropped",
        contextTr: "Olasılık",
      },
      {
        en: "You needn't have worried; the landlord returned our full deposit today.",
        tr: "Boşuna endişelenmişsin; ev sahibi bugün tüm depozitomuzu iade etti.",
        highlight: "needn't have worried",
        contextTr: "Rahatlama",
        noteTr: "Gereksiz yere yapılmış geçmiş eylem: 'needn't have + V3'.",
      },
    ],
    drills: [
      {
        id: "t10-d6",
        level: "B2",
        promptTr: "Geçmişte imkânsız olduğu kanıtlanan çıkarımı seç.",
        sentence: "Noah was in Toronto all week, so he ___ been at the Austin meetup.",
        options: ["mustn't have", "can't have", "shouldn't have"],
        correctIndex: 1,
        fullSentence: "Noah was in Toronto all week, so he can't have been at the Austin meetup.",
        highlight: "can't have",
        explanationTr: "Geçmişle ilgili 'olmuş olamaz' çıkarımı 'can't have / couldn't have + V3' ile yapılır.",
      },
    ],
  },
  "topic-11": {
    examples: [
      {
        en: "Pack a light raincoat in case the afternoon forecast turns wet.",
        tr: "Öğleden sonra hava yağışlıya dönerse diye hafif bir yağmurluk koy.",
        highlight: "in case",
        contextTr: "Önlem",
        noteTr: "'in case' önlem almak içindir ('olursa diye şimdiden yap').",
      },
      {
        en: "Provided that both sides sign by noon, delivery starts tomorrow.",
        tr: "Her iki taraf öğlene kadar imzaladığı takdirde teslimat yarın başlar.",
        highlight: "Provided that",
        contextTr: "İş",
      },
    ],
    drills: [
      {
        id: "t11-d6",
        level: "B1",
        promptTr: "Koşul cümlesinde 'will' tuzağına düşmeden doğru fiili seç.",
        sentence: "If the flight ___ before six, we'll still make the welcome dinner.",
        options: ["will land", "lands", "landed"],
        correctIndex: 1,
        fullSentence: "If the flight lands before six, we'll still make the welcome dinner.",
        highlight: "lands",
        explanationTr: "First Conditional 'if' yan cümlesinde 'will' kullanılmaz; Present Simple ('lands') gelir.",
      },
    ],
  },
  "topic-12": {
    examples: [
      {
        en: "I'd rather we discussed the budget numbers in person tomorrow.",
        tr: "Bütçe rakamlarını yarın yüz yüze konuşmamızı tercih ederim.",
        highlight: "I'd rather we discussed",
        contextTr: "İş",
        noteTr: "Başkasından/bizden beklenen tercih: 'would rather + özne + V2'.",
      },
      {
        en: "It's high time the city repaired the cracked sidewalks near the school.",
        tr: "Belediyenin okulun yanındaki çatlak kaldırımları onarmasının vakti çoktan geldi.",
        highlight: "It's high time",
        contextTr: "Şehir",
      },
    ],
    drills: [
      {
        id: "t12-d6",
        level: "B2",
        promptTr: "'It's time + özne' yapısından sonra gelen kip zamanını seç.",
        sentence: "It's about time we ___ our old Wi-Fi router.",
        options: ["replace", "replaced", "will replace"],
        correctIndex: 1,
        fullSentence: "It's about time we replaced our old Wi-Fi router.",
        highlight: "replaced",
        explanationTr: "'It's (high/about) time + özne' şimdiki aciliyeti Unreal Past (V2: 'replaced') ile ifade eder.",
      },
    ],
  },
  "topic-13": {
    examples: [
      {
        en: "We finally got the leaky skylight fixed before the winter rains.",
        tr: "Kış yağmurlarından önce sızdıran tavan penceresini sonunda tamir ettirdik.",
        highlight: "got the leaky skylight fixed",
        contextTr: "Ev",
        noteTr: "Günlük Amerikan İngilizcesinde 'get + nesne + V3' çok yaygındır.",
      },
      {
        en: "Over two thousand solar panels have been installed on the warehouse roof.",
        tr: "Deponun çatısına iki binden fazla güneş paneli kuruldu.",
        highlight: "have been installed",
        contextTr: "Enerji",
      },
    ],
    drills: [
      {
        id: "t13-d6",
        level: "B2",
        promptTr: "Ettirgen çatı ('have/get something done') yapısını tamamla.",
        sentence: "Before the road trip, Maya had her car's brakes ___ at a local garage.",
        options: ["inspect", "inspecting", "inspected"],
        correctIndex: 2,
        fullSentence: "Before the road trip, Maya had her car's brakes inspected at a local garage.",
        highlight: "inspected",
        explanationTr: "Başkasına yaptırma: 'have + nesne + V3' ('had her car's brakes inspected').",
      },
    ],
  },
  "topic-14": {
    examples: [
      {
        en: "Try restarting the router if the video call keeps freezing.",
        tr: "Görüntülü görüşme donmaya devam ederse yönlendiriciyi yeniden başlatmayı dene.",
        highlight: "Try restarting",
        contextTr: "Teknoloji",
        noteTr: "'try + V-ing' = çözüm bulmak için bir yöntemi denemek.",
      },
      {
        en: "We tried to reach the rental office, but nobody picked up.",
        tr: "Kiralama ofisine ulaşmaya çabaladık ama kimse açmadı.",
        highlight: "tried to reach",
        contextTr: "Seyahat",
        noteTr: "'try + to V1' = başarmak için zorlu bir çaba göstermek.",
      },
    ],
    drills: [
      {
        id: "t14-d6",
        level: "B1",
        promptTr: "'look forward to' kalıbından sonra gelen fiil biçimini seç.",
        sentence: "We are looking forward to ___ your team in Austin next month.",
        options: ["meet", "meeting", "met"],
        correctIndex: 1,
        fullSentence: "We are looking forward to meeting your team in Austin next month.",
        highlight: "meeting",
        explanationTr: "'look forward to' içindeki 'to' bir edattır; ardından mutlaka V-ing ('meeting') gelir!",
      },
    ],
  },
  "topic-15": {
    examples: [
      {
        en: "The coffee roaster that won the local award is two blocks from my office.",
        tr: "Yerel ödülü kazanan kahve kavurucusu ofisimden iki blok ötede.",
        highlight: "that won",
        contextTr: "Şehir",
      },
      {
        en: "My sister, who works as a marine biologist in Monterey, visits every Thanksgiving.",
        tr: "Monterey'de deniz biyoloğu olarak çalışan kız kardeşim her Şükran Günü gelir.",
        highlight: ", who works",
        contextTr: "Aile",
        noteTr: "Virgüllü ek bilgide (non-defining) 'that' kullanılmaz; 'who/which' gerekir.",
      },
    ],
    drills: [
      {
        id: "t15-d6",
        level: "B2",
        promptTr: "Virgüllü ek bilgi (non-defining) cümleciğini doğru zamirle tamamla.",
        sentence: "The new ferry terminal, ___ opened last spring, cut commute times in half.",
        options: ["that", "which", "what"],
        correctIndex: 1,
        fullSentence: "The new ferry terminal, which opened last spring, cut commute times in half.",
        highlight: "which",
        explanationTr: "Virgül sonrası ek bilgi cümleciğinde nesneler için 'that' yasaktır; 'which' kullanılır.",
      },
    ],
  },
  "topic-16": {
    examples: [
      {
        en: "Despite the sudden hailstorm, the outdoor jazz concert resumed ten minutes later.",
        tr: "Ani dolu fırtınasına rağmen açık hava caz konseri on dakika sonra devam etti.",
        highlight: "Despite",
        contextTr: "Kültür",
        noteTr: "'Despite' ardından doğrudan isim öbeği alır ('of' almaz!).",
      },
      {
        en: "Even though the hike was steep, every beginner reached the overlook.",
        tr: "Yürüyüş dik olmasına rağmen her yeni katılımcı seyir noktasına ulaştı.",
        highlight: "Even though",
        contextTr: "Doğa",
      },
    ],
    drills: [
      {
        id: "t16-d6",
        level: "B2",
        promptTr: "Arkada tam cümle ('özne + fiil') geldiğine göre doğru bağlacı seç.",
        sentence: "___ the battery was nearly empty, the map guided us all the way back.",
        options: ["Despite", "Although", "In spite of"],
        correctIndex: 1,
        fullSentence: "Although the battery was nearly empty, the map guided us all the way back.",
        highlight: "Although",
        explanationTr: "'Despite / In spite of' isim öbeği alır; tam cümle ('the battery was...') için 'Although' gerekir.",
      },
    ],
  },
  "topic-17": {
    examples: [
      {
        en: "The pharmacist asked if I was taking any other prescriptions.",
        tr: "Eczacı başka bir reçeteli ilaç kullanıp kullanmadığımı sordu.",
        highlight: "asked if I was taking",
        contextTr: "Sağlık",
      },
      {
        en: "Our flight attendant reminded us to keep our seatbacks upright.",
        tr: "Kabin memurumuz koltuk sırtlıklarımızı dik tutmamızı hatırlattı.",
        highlight: "reminded us to keep",
        contextTr: "Seyahat",
      },
    ],
    drills: [
      {
        id: "t17-d6",
        level: "B2",
        promptTr: "Dolaylı soruda doğru kelime sırasını seç.",
        sentence: "Do you happen to know where ___ the spare printer toner?",
        options: ["do they keep", "they keep", "are they keep"],
        correctIndex: 1,
        fullSentence: "Do you happen to know where they keep the spare printer toner?",
        highlight: "they keep",
        explanationTr: "'Do you happen to know...' ana sorudur; içindeki 'where' cümlesi düz sıra ('they keep') olur.",
      },
    ],
  },
  "topic-18": {
    examples: [
      {
        en: "The earlier we leave for the mountains, the less traffic we'll hit.",
        tr: "Dağlara ne kadar erken yola çıkarsak o kadar az trafiğe yakalanırız.",
        highlight: "The earlier...the less",
        contextTr: "Seyahat",
        noteTr: "'The + -er/more ..., the + -er/more ...' = ne kadar ..., o kadar ...",
      },
      {
        en: "This electric kettle boils water twice as fast as our old stovetop one.",
        tr: "Bu elektrikli su ısıtıcısı suyu eski ocak üstü çaydanlığımızdan iki kat hızlı kaynatır.",
        highlight: "twice as fast as",
        contextTr: "Ev",
      },
    ],
    drills: [
      {
        id: "t18-d6",
        level: "B1",
        promptTr: "Karşılaştırmayı güçlendiren doğru zarfı seç.",
        sentence: "Taking the express bus is ___ faster than driving into downtown.",
        options: ["very", "much", "more"],
        correctIndex: 1,
        fullSentence: "Taking the express bus is much faster than driving into downtown.",
        highlight: "much",
        explanationTr: "'faster' önünde 'very' veya 'more' kullanılmaz; 'much / far / a lot faster' kullanılır.",
      },
    ],
  },
  "topic-19": {
    examples: [
      {
        en: "Everyone felt relieved after the storm moved east without causing damage.",
        tr: "Fırtına hasar vermeden doğuya geçince herkes rahatlamış hissetti.",
        highlight: "relieved",
        contextTr: "Duygu",
        noteTr: "Kişinin kendi hissi '-ed' ('relieved'), o hissi yaratan durum '-ing' ('relieving').",
      },
      {
        en: "She works hard every day, yet she hardly ever complains.",
        tr: "Her gün sıkı çalışır, yine de neredeyse hiç şikâyet etmez.",
        highlight: "hard...hardly",
        contextTr: "Nüans",
        noteTr: "'hard' = sıkı/çok; 'hardly' = neredeyse hiç!",
      },
    ],
    drills: [
      {
        id: "t19-d6",
        level: "A2",
        promptTr: "Birinin hissettiği duyguyu doğru sıfatla tamamla.",
        sentence: "The kids were genuinely ___ by the dinosaur skeleton at the museum.",
        options: ["amazing", "amazed", "amazement"],
        correctIndex: 1,
        fullSentence: "The kids were genuinely amazed by the dinosaur skeleton at the museum.",
        highlight: "amazed",
        explanationTr: "İskelet 'amazing' (şaşırtıcı), onu gören çocuklar 'amazed' (şaşırmış/hayran) olur.",
      },
    ],
  },
  "topic-20": {
    examples: [
      {
        en: "No sooner had we unpacked the tent than thunder echoed across the ridge.",
        tr: "Çadırı açar açmaz sırt boyunca gök gürültüsü yankılandı.",
        highlight: "No sooner had...than",
        contextTr: "Hikâye",
        noteTr: "'No sooner ... than' ve 'Hardly ... when' ikililerini karıştırma!",
      },
      {
        en: "Only after checking the logs did the team spot the expired certificate.",
        tr: "Ekip süresi dolmuş sertifikayı ancak kayıtları inceledikten sonra fark etti.",
        highlight: "did the team spot",
        contextTr: "Teknoloji",
        noteTr: "'Only after + yan cümle' devrikliği ANA cümlede ('did the team spot') yapar.",
      },
    ],
    drills: [
      {
        id: "t20-d6",
        level: "C1",
        promptTr: "Cümle başında 'Rarely' varken doğru devrik sırayı seç.",
        sentence: "Rarely ___ a community rally together so quickly after a storm.",
        options: ["we have seen", "have we seen", "did we saw"],
        correctIndex: 1,
        fullSentence: "Rarely have we seen a community rally together so quickly after a storm.",
        highlight: "have we seen",
        explanationTr: "Negatif/kısıtlayıcı zarf başta olunca yardımcı fiil öznenin önüne geçer: 'Rarely have we seen'.",
      },
    ],
  },
  "topic-21": {
    examples: [
      {
        en: "What impressed the judges most was the clarity of her prototype demo.",
        tr: "Jüriyi en çok etkileyen şey prototip demosunun netliğiydi.",
        highlight: "What impressed the judges most was",
        contextTr: "İş",
      },
      {
        en: "Quiet and unassuming though he seemed, he led the entire rescue effort.",
        tr: "Sessiz ve mütevazı görünse de tüm kurtarma çalışmasına o öncülük etti.",
        highlight: "Quiet and unassuming though",
        contextTr: "Edebi",
      },
    ],
    drills: [
      {
        id: "t21-d6",
        level: "C1",
        promptTr: "Wh-cleft ('What ... is/was') cümlesini doğru fiille tamamla.",
        sentence: "What remote teams need most ___ clear expectations, not longer meetings.",
        options: ["are", "is", "were"],
        correctIndex: 1,
        fullSentence: "What remote teams need most is clear expectations, not longer meetings.",
        highlight: "is",
        explanationTr: "'What remote teams need most' tek bir kavramı ('en çok ihtiyaç duyulan şey') gösterir → 'is'.",
      },
    ],
  },
  "topic-22": {
    examples: [
      {
        en: "Not wanting to wake the baby, he whispered his message from the hallway.",
        tr: "Bebeği uyandırmak istemediği için mesajını koridordan fısıldadı.",
        highlight: "Not wanting",
        contextTr: "Günlük",
        noteTr: "Olumsuz ortaçta 'Not' daima en başa gelir ('Not wanting', 'Never having').",
      },
      {
        en: "Stored in a cool pantry, whole coffee beans stay fresh for weeks.",
        tr: "Serin bir kilerde saklandığında çekirdek kahveler haftalarca taze kalır.",
        highlight: "Stored in a cool pantry,",
        contextTr: "Mutfak",
      },
    ],
    drills: [
      {
        id: "t22-d6",
        level: "C1",
        promptTr: "Ana özneyle ('the bridge') uyumlu edilgen ortacı seç.",
        sentence: "___ in 1937, the iconic red bridge still handles over a hundred thousand cars daily.",
        options: ["Completing", "Completed", "Having completing"],
        correctIndex: 1,
        fullSentence: "Completed in 1937, the iconic red bridge still handles over a hundred thousand cars daily.",
        highlight: "Completed",
        explanationTr: "Köprü tamamlanan nesne olduğu için edilgen V3 ortacı ('Completed') gerekir.",
      },
    ],
  },
  "topic-23": {
    examples: [
      {
        en: "The ethics board mandated that every participant receive a plain-language summary.",
        tr: "Etik kurulu her katılımcının sade dilli bir özet almasını zorunlu kıldı.",
        highlight: "receive",
        contextTr: "Akademik",
        noteTr: "Subjunctive: 'every participant' tekil olsa da fiil '-s' almaz ('receive').",
      },
      {
        en: "Prolonged screen glare is thought to contribute to evening eye fatigue.",
        tr: "Uzun süreli ekran parlamasının akşam göz yorgunluğuna katkıda bulunduğu düşünülüyor.",
        highlight: "is thought to contribute",
        contextTr: "Sağlık",
      },
    ],
    drills: [
      {
        id: "t23-d6",
        level: "C2",
        promptTr: "Amerikan İngilizcesi mandative subjunctive kuralını uygula.",
        sentence: "It is imperative that the backup generator ___ tested before hurricane season.",
        options: ["is", "be", "was"],
        correctIndex: 1,
        fullSentence: "It is imperative that the backup generator be tested before hurricane season.",
        highlight: "be",
        explanationTr: "'It is imperative/vital/essential that + özne + yalın fiil ('be')' resmî subjunctive kuralıdır.",
      },
    ],
  },
  "topic-24": {
    examples: [
      {
        en: "In my opinion, smaller workshops help shy learners speak with confidence.",
        tr: "Bana göre daha küçük atölyeler çekingen öğrencilerin özgüvenle konuşmasına yardım eder.",
        highlight: "In my opinion,",
        contextTr: "Turklish",
        noteTr: "'According to me' DEĞİL, daima 'In my opinion' veya 'I think'!",
      },
      {
        en: "Our logistics manager is responsible for coordinating West Coast shipments.",
        tr: "Lojistik yöneticimiz Batı Yakası sevkiyatlarını koordine etmekten sorumlu.",
        highlight: "responsible for",
        contextTr: "İş",
        noteTr: "'responsible from' DEĞİL, daima 'responsible FOR'!",
      },
    ],
    drills: [
      {
        id: "t24-d6",
        level: "B1",
        promptTr: "Türkçe '-den sorumlu' çeviri tuzağına düşmeden doğru edatı seç.",
        sentence: "Who is responsible ___ reviewing the final safety checklist?",
        options: ["from", "for", "about"],
        correctIndex: 1,
        fullSentence: "Who is responsible for reviewing the final safety checklist?",
        highlight: "for",
        explanationTr: "Sorumluluk İngilizcede her zaman 'responsible FOR + isim/V-ing' kalıbıyla kurulur.",
      },
    ],
  },
};
