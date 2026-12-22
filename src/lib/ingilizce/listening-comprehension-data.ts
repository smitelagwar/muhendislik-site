import { LISTENING_PASSAGES_A1_A2 } from "./listening-comprehension-a1-a2";
import { LISTENING_PASSAGES_B1_B2 } from "./listening-comprehension-b1-b2";
import { LISTENING_PASSAGES_C1_C2 } from "./listening-comprehension-c1-c2";
import { LISTENING_PASSAGES_EXTRA } from "./listening-comprehension-extra";
import type { ListeningPassage } from "./listening-comprehension-types";

export {
  LISTENING_LEVEL_META,
  LISTENING_LEVEL_ORDER,
  LISTENING_SKILL_LABELS,
  type ListeningLevel,
  type ListeningLevelMeta,
  type ListeningOption,
  type ListeningPassage,
  type ListeningSentence,
  type ListeningSkillId,
} from "./listening-comprehension-types";

/**
 * İlk 20 çekirdek dinleme kavrama senaryosu (lc-01 – lc-20).
 * Mevcut kullanıcı ilerleme kayıtlarının kimlik uyumluluğu birebir korunur.
 */
const CORE_LISTENING_PASSAGES: readonly ListeningPassage[] = [
  // ─────────────────────────── A2 (4 Parça) ───────────────────────────
  {
    id: "lc-01",
    level: "A2",
    topicTr: "Hafta Sonu Planı",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının ilk planından hava durumuna bakınca nasıl vazgeçtiğine dikkat et.",
    sentences: [
      {
        en: "We were planning to hike along the coast early on Saturday morning.",
        breathGroups: [
          "We were planning",
          "to hike along the coast",
          "early on Saturday morning.",
        ],
        tr: "Cumartesi sabahı erkenden sahil boyunca yürüyüş yapmayı planlıyorduk.",
      },
      {
        en: "However, the forecast just warned of heavy wind and rain until late afternoon.",
        breathGroups: [
          "However,",
          "the forecast just warned",
          "of heavy wind and rain",
          "until late afternoon.",
        ],
        tr: "Ancak hava durumu az önce öğleden sonra geç saatlere kadar şiddetli rüzgâr ve yağmur uyarısı verdi.",
      },
      {
        en: "Rather than staying indoors all day, we decided to visit the maritime museum and grab lunch nearby.",
        breathGroups: [
          "Rather than staying indoors all day,",
          "we decided to visit",
          "the maritime museum",
          "and grab lunch nearby.",
        ],
        tr: "Bütün gün evde kalmak yerine denizcilik müzesini gezip yakınlarda öğle yemeği yemeye karar verdik.",
      },
    ],
    questionTr: "Konuşmacı cumartesi günü son karar olarak ne yapacak?",
    options: [
      {
        textTr: "Yağmur dinince öğleden sonra sahil yürüyüşüne çıkacak.",
        whyTr:
          "Sahil yürüyüşü ilk plandı; hava uyarısı gelince ertelenmedi, tamamen müze planıyla değiştirildi.",
      },
      {
        textTr: "Müze gezisi yapıp çevrede bir yerde öğle yemeği yiyecek.",
        whyTr:
          "Doğru: “we decided to visit the maritime museum and grab lunch nearby” ifadesi kesinleşen son kararı veriyor.",
      },
      {
        textTr: "Kötü hava yüzünden bütün günü evde dinlenerek geçirecek.",
        whyTr:
          "“Rather than staying indoors all day” (bütün gün evde kalmak yerine) kalıbı bu seçeneği doğrudan eler.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "Rather than staying indoors all day, we decided to visit the maritime museum",
    teacherNoteTr:
      "“Were planning to...” geçmişte kalan ilk niyeti, “rather than...” reddedilen alternatifi, “decided to...” ise gerçek kararı gösterir.",
  },
  {
    id: "lc-02",
    level: "A2",
    topicTr: "Tren Yolculuğu",
    skill: "real-cause",
    listeningLensTr:
      "İstasyondaki kalabalık mı, kahve sırası mı yoksa başka bir şey mi treni kaçırttı?",
    sentences: [
      {
        en: "The main station was packed this morning, and the coffee line moved painfully slowly.",
        breathGroups: [
          "The main station",
          "was packed this morning,",
          "and the coffee line",
          "moved painfully slowly.",
        ],
        tr: "Ana istasyon bu sabah tıklım tıklımdı ve kahve sırası sinir bozucu derecede yavaş ilerliyordu.",
      },
      {
        en: "Even so, I reached the gate with ten minutes to spare.",
        breathGroups: [
          "Even so,",
          "I reached the gate",
          "with ten minutes to spare.",
        ],
        tr: "Buna rağmen kapıya on dakika erken ulaştım.",
      },
      {
        en: "I only missed the express train because the board showed the wrong platform until the very last minute.",
        breathGroups: [
          "I only missed the express train",
          "because the board",
          "showed the wrong platform",
          "until the very last minute.",
        ],
        tr: "Ekspres treni yalnızca pano son ana kadar yanlış peronu gösterdiği için kaçırdım.",
      },
    ],
    questionTr: "Konuşmacı ekspres treni aslında neden kaçırdı?",
    options: [
      {
        textTr: "Bilgi ekranında son ana kadar hatalı peron numarası yazdığı için.",
        whyTr:
          "Doğru: “I only missed the express train because the board showed the wrong platform” asıl tek nedeni net biçimde veriyor.",
      },
      {
        textTr: "Sabah kahve sırası çok yavaş ilerlediği ve kapıya geç kaldığı için.",
        whyTr:
          "Kahve sırası gerçekten yavaştı ama “Even so, I reached the gate with ten minutes to spare” diyerek bunun sebep olmadığını söyledi.",
      },
      {
        textTr: "İstasyon çok kalabalık olduğu için güvenlik kapısından zamanında geçemediği için.",
        whyTr:
          "Kalabalık ilk cümlede geçiyor; fakat konuşmacı kapıya 10 dakika erken vardığını özellikle belirtti.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "only missed the express train because the board showed the wrong platform",
    teacherNoteTr:
      "İngilizce dinleme sorularında “Even so” (buna rağmen) önceki sorunları devre dışı bırakır; asıl neden “only ... because” ile gelir.",
  },
  {
    id: "lc-03",
    level: "A2",
    topicTr: "Kiralık Daire Seçimi",
    skill: "contrast",
    listeningLensTr:
      "İki dairenin artılarını karşılaştırırken konuşmacı hangi özelliği daha ağır bastırıyor?",
    sentences: [
      {
        en: "I looked at two apartments this week, and the first one was cheaper and right next to the subway.",
        breathGroups: [
          "I looked at two apartments this week,",
          "and the first one",
          "was cheaper",
          "and right next to the subway.",
        ],
        tr: "Bu hafta iki daireye baktım; ilki daha ucuzdu ve tam metronun yanındaydı.",
      },
      {
        en: "Still, the traffic noise outside its windows never really stopped, even at night.",
        breathGroups: [
          "Still,",
          "the traffic noise",
          "outside its windows",
          "never really stopped,",
          "even at night.",
        ],
        tr: "Yine de pencerelerinin dışındaki trafik gürültüsü gece bile hiç gerçekten kesilmiyordu.",
      },
      {
        en: "So I picked the slightly smaller place on a quiet side street that gets morning sunlight.",
        breathGroups: [
          "So I picked",
          "the slightly smaller place",
          "on a quiet side street",
          "that gets morning sunlight.",
        ],
        tr: "Bu yüzden sabah güneşi alan sakin bir ara sokaktaki biraz daha küçük yeri seçtim.",
      },
    ],
    questionTr: "Konuşmacı neden ikinci daireyi kiralamaya karar verdi?",
    options: [
      {
        textTr: "Metro durağına çok yakın olup kirası bütçesine daha uygun olduğu için.",
        whyTr:
          "Ucuz ve metroya yakın olan birinci daireydi; konuşmacı onu gürültü yüzünden eledi.",
      },
      {
        textTr: "İlk daireye göre çok daha geniş odalara ve geniş bir balkona sahip olduğu için.",
        whyTr:
          "Tam tersine seçilen daire “slightly smaller” (biraz daha küçük) olarak tarif edildi.",
      },
      {
        textTr: "Biraz küçük olsa da sessiz bir sokakta bulunduğu ve sabah güneşi aldığı için.",
        whyTr:
          "Doğru: “slightly smaller place on a quiet side street that gets morning sunlight” seçimin tam gerekçesini verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "picked the slightly smaller place on a quiet side street that gets morning sunlight",
    teacherNoteTr:
      "“Still” zıtlık geçişiyle ilk dairenin avantajı silinir; “So I picked...” ise nihai tercihi ve nedenini birleştirir.",
  },
  {
    id: "lc-04",
    level: "A2",
    topicTr: "Akşam Kursu Kaydı",
    skill: "condition-time",
    listeningLensTr:
      "Kursta yer olup olmadığına ve kaydın hangi koşula bağlandığına dikkat et.",
    sentences: [
      {
        en: "I assumed the evening photography course was already full, so I almost signed up for the morning group.",
        breathGroups: [
          "I assumed",
          "the evening photography course",
          "was already full,",
          "so I almost signed up",
          "for the morning group.",
        ],
        tr: "Akşam fotoğrafçılık kursunun çoktan dolduğunu sanmıştım, bu yüzden neredeyse sabah grubuna kaydoluyordum.",
      },
      {
        en: "When I called the center, the coordinator said two seats had just opened up.",
        breathGroups: [
          "When I called the center,",
          "the coordinator said",
          "two seats",
          "had just opened up.",
        ],
        tr: "Merkezi aradığımda koordinatör az önce iki kişilik yer açıldığını söyledi.",
      },
      {
        en: "She can hold one for me, provided I submit the registration form before noon on Friday.",
        breathGroups: [
          "She can hold one for me,",
          "provided I submit",
          "the registration form",
          "before noon on Friday.",
        ],
        tr: "Cuma öğleden önce kayıt formunu teslim etmem şartıyla benim için bir yer ayırabiliyor.",
      },
    ],
    questionTr: "Akşam fotoğrafçılık kursuyla ilgili doğru bilgi hangisidir?",
    options: [
      {
        textTr: "Akşam grubu tamamen dolduğu için konuşmacı sabah grubuna kaydoldu.",
        whyTr:
          "“almost signed up” (neredeyse kaydoluyordum) eylemin gerçekleşmediğini gösterir; ayrıca akşam grubunda yer açılmıştır.",
      },
      {
        textTr: "İki kişilik yer açıldı ama yerin tutulması cuma öğlene kadar form vermeye bağlı.",
        whyTr:
          "Doğru: “two seats had just opened up” ve “provided I submit the registration form before noon on Friday” koşulunu birebir karşılar.",
      },
      {
        textTr: "Koordinatör cuma günü öğleden sonra kesin kayıt yapıp ücreti alacak.",
        whyTr:
          "Süre öğleden sonra değil “before noon” (öğleden önce) olarak verildi ve ücret ödemesinden bahsedilmedi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "provided I submit the registration form before noon on Friday",
    teacherNoteTr:
      "“Almost + V2” yapılmayan eylemi anlatır; “provided (that)” ise “-mesi şartıyla” anlamında kesin koşul koyar.",
  },

  // ─────────────────────────── B1 (6 Parça) ───────────────────────────
  {
    id: "lc-05",
    level: "B1",
    topicTr: "Ofis Güncellemesi",
    skill: "real-cause",
    listeningLensTr:
      "Gecikmeden kimin sorumlu sanıldığına değil, aslında kimin değişiklik yaptığına odaklan.",
    sentences: [
      {
        en: "Everyone in the office assumed the IT team had delayed Tuesday's website update.",
        breathGroups: [
          "Everyone in the office",
          "assumed the IT team",
          "had delayed",
          "Tuesday's website update.",
        ],
        tr: "Ofisteki herkes salı günkü web sitesi güncellemesini BT ekibinin geciktirdiğini sandı.",
      },
      {
        en: "In reality, the design group changed the checkout layout at the last minute.",
        breathGroups: [
          "In reality,",
          "the design group",
          "changed the checkout layout",
          "at the last minute.",
        ],
        tr: "Gerçekte tasarım grubu son dakikada ödeme ekranı düzenini değiştirdi.",
      },
      {
        en: "The engineers simply paused the launch for a few hours so customers wouldn't see broken buttons.",
        breathGroups: [
          "The engineers",
          "simply paused the launch",
          "for a few hours",
          "so customers wouldn't see",
          "broken buttons.",
        ],
        tr: "Mühendisler yalnızca müşteriler bozuk düğmeler görmesin diye yayını birkaç saatliğine duraklattı.",
      },
    ],
    questionTr: "Web sitesi güncellemesinin gecikmesine aslında ne yol açtı?",
    options: [
      {
        textTr: "Tasarım ekibinin ödeme sayfasını son dakikada değiştirmesi üzerine yayının tedbiren bekletilmesi.",
        whyTr:
          "Doğru: “In reality, the design group changed the checkout layout” asıl kaynağı, “paused ... so customers wouldn't see broken buttons” ise BT'nin koruyucu hamlesini açıklar.",
      },
      {
        textTr: "BT ekibinin salı günkü sunucu bakımını zamanında tamamlayamayıp yayını ertelemesi.",
        whyTr:
          "Bu, ofistekilerin yanlış varsayımıydı (“assumed”); BT ekibi hata yüzünden değil müşterileri korumak için duraklattı.",
      },
      {
        textTr: "Müşterilerin ödeme ekranındaki bozuk düğmeleri şikâyet etmesi üzerine güncellemenin geri çekilmesi.",
        whyTr:
          "Bozuk düğmeler müşterilere hiç gösterilmedi; mühendisler tam da bunu önlemek için (“so customers wouldn't see”) önceden durdurdu.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "In reality, the design group changed the checkout layout at the last minute",
    teacherNoteTr:
      "“Everyone assumed...” neredeyse her zaman ardından “In reality / Actually” ile çürütülen bir çeldirici kurar.",
  },
  {
    id: "lc-06",
    level: "B1",
    topicTr: "Restoran Değerlendirmesi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacı mekânı övmekle başlasa da özellikle hangi amaç için uygun bulmuyor?",
    sentences: [
      {
        en: "The new bistro on Harbor Street has genuinely creative dishes and a warm, stylish interior.",
        breathGroups: [
          "The new bistro",
          "on Harbor Street",
          "has genuinely creative dishes",
          "and a warm, stylish interior.",
        ],
        tr: "Harbor Caddesi'ndeki yeni bistronun gerçekten yaratıcı yemekleri ve sıcak, şık bir iç mekânı var.",
      },
      {
        en: "For a relaxed dinner with friends, I would happily go back next month.",
        breathGroups: [
          "For a relaxed dinner with friends,",
          "I would happily go back",
          "next month.",
        ],
        tr: "Arkadaşlarla rahat bir akşam yemeği için gelecek ay memnuniyetle tekrar giderim.",
      },
      {
        en: "For a client lunch, though, the acoustics are far too loud and the bill takes twenty minutes to arrive.",
        breathGroups: [
          "For a client lunch, though,",
          "the acoustics are far too loud",
          "and the bill",
          "takes twenty minutes to arrive.",
        ],
        tr: "Müşteriyle iş yemeği içinse akustiği fazlasıyla gürültülü ve hesabın gelmesi yirmi dakika sürüyor.",
      },
    ],
    questionTr: "Konuşmacının yeni bistro hakkındaki genel değerlendirmesi nedir?",
    options: [
      {
        textTr: "Yemekleri beklentinin altında kaldığı için bir daha gitmeyi düşünmüyor.",
        whyTr:
          "Tam tersine yemekleri “genuinely creative” diye övdü ve arkadaşlarıyla tekrar gideceğini söyledi.",
      },
      {
        textTr: "Hem arkadaş buluşmaları hem de hızlı iş yemekleri için ideal bir mekân.",
        whyTr:
          "Arkadaş buluşması için uygun buluyor ama iş yemeği (client lunch) için açıkça eleştiriyor.",
      },
      {
        textTr: "Yemekleri ve ortamı keyifli ama gürültü ile yavaş hesap yüzünden iş yemeğine uygun değil.",
        whyTr:
          "Doğru: Övgü ile “For a client lunch, though...” arasındaki dengeyi tam olarak yakalar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "For a client lunch, though, the acoustics are far too loud and the bill takes twenty minutes",
    teacherNoteTr:
      "Cümle ortasındaki “though” (ama/ancak) bağlacı, konuşmacının bağlama özel uyarısını veya sınırını işaret eder.",
  },
  {
    id: "lc-07",
    level: "B1",
    topicTr: "Hibrit Çalışma Kararı",
    skill: "contrast",
    listeningLensTr:
      "Şirket uzaktan çalışmayı tamamen mi bitiriyor, yoksa ara bir modele mi geçiyor?",
    sentences: [
      {
        en: "Working fully remotely saved everyone hours of commuting and kept individual output steady.",
        breathGroups: [
          "Working fully remotely",
          "saved everyone",
          "hours of commuting",
          "and kept individual output steady.",
        ],
        tr: "Tamamen uzaktan çalışmak herkese saatlerce yol süresi kazandırdı ve bireysel üretimi sabit tuttu.",
      },
      {
        en: "Yet newer hires struggled to pick up unwritten habits without sitting near experienced colleagues.",
        breathGroups: [
          "Yet newer hires",
          "struggled to pick up",
          "unwritten habits",
          "without sitting near experienced colleagues.",
        ],
        tr: "Bununla birlikte yeni işe başlayanlar, deneyimli çalışma arkadaşlarının yanında oturmadan yazılı olmayan alışkanlıkları kapmakta zorlandı.",
      },
      {
        en: "Rather than ending remote work, management asked teams to share the office two days a week.",
        breathGroups: [
          "Rather than ending remote work,",
          "management asked teams",
          "to share the office",
          "two days a week.",
        ],
        tr: "Yönetim uzaktan çalışmayı bitirmek yerine ekiplerden haftada iki gün ofisi paylaşmalarını istedi.",
      },
    ],
    questionTr: "Şirket neden çalışma düzeninde değişiklik yaptı?",
    options: [
      {
        textTr: "Uzaktan çalışmada bireysel verim düştüğü için tüm ekip tamamen ofise çağrıldı.",
        whyTr:
          "Hem bireysel verim sabit kaldı (“kept individual output steady”) hem de tam ofis dönüşü yapılmadı.",
      },
      {
        textTr: "Yeni çalışanların ekipten öğrenmesini desteklemek için haftada iki gün ofis düzenine geçildi.",
        whyTr:
          "Doğru: “newer hires struggled...” nedeni, “share the office two days a week” ise alınan dengeli kararı verir.",
      },
      {
        textTr: "Yol süresini azaltmak amacıyla yalnızca deneyimli çalışanlara evden çalışma hakkı tanındı.",
        whyTr:
          "Böyle bir ayrım yapılmadı; tüm ekipler haftada iki gün ofiste, kalan günler uzaktan çalışacak.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "Rather than ending remote work, management asked teams to share the office two days a week",
    teacherNoteTr:
      "Aşırı genelleme yapan şıklara (“tamamen”, “yalnızca”) karşı dikkatli ol; pasajda çoğu zaman dengeli bir çözüm sunulur.",
  },
  {
    id: "lc-08",
    level: "B1",
    topicTr: "Doktor Kontrolü",
    skill: "negation-scope",
    listeningLensTr:
      "Doktorun neleri yasakladığını ve neye izin verdiğini birbirinden ayır.",
    sentences: [
      {
        en: "Good news: the X-ray confirmed there is no fracture in your ankle, so you won't need a cast.",
        breathGroups: [
          "Good news:",
          "the X-ray confirmed",
          "there is no fracture",
          "in your ankle,",
          "so you won't need a cast.",
        ],
        tr: "İyi haber: röntgen bileğinde kırık olmadığını doğruladı, bu yüzden alçıya ihtiyacın olmayacak.",
      },
      {
        en: "Still, the outer ligament is mildly strained and will swell again if you push it too soon.",
        breathGroups: [
          "Still,",
          "the outer ligament",
          "is mildly strained",
          "and will swell again",
          "if you push it too soon.",
        ],
        tr: "Yine de dış bağ hafifçe zorlanmış ve çok erken yüklenirsen yeniden şişecek.",
      },
      {
        en: "Skip running and court sports for three weeks, though short, gentle walks on flat ground are completely fine.",
        breathGroups: [
          "Skip running and court sports",
          "for three weeks,",
          "though short, gentle walks",
          "on flat ground",
          "are completely fine.",
        ],
        tr: "Üç hafta boyunca koşuyu ve salon sporlarını bırak, ancak düz zeminde kısa ve hafif yürüyüşler tamamen uygun.",
      },
    ],
    questionTr: "Doktor hastaya önümüzdeki üç hafta için ne öneriyor?",
    options: [
      {
        textTr: "Koşu ve sert sporlara ara verip düz zeminde kısa, hafif yürüyüşlerle idare etmesini.",
        whyTr:
          "Doğru: Kırık veya alçı yok; koşu yasaklanırken “short, gentle walks on flat ground are completely fine” izni veriliyor.",
      },
      {
        textTr: "Bileğindeki hafif çatlak iyileşene kadar üç hafta boyunca hiç yürümeyip dinlenmesini.",
        whyTr:
          "İki ayrı hata var: kırık/çatlak yok (“no fracture”) ve hafif yürüyüşe açıkça izin veriliyor.",
      },
      {
        textTr: "Alçı çıkarıldıktan sonra şişliği azaltmak için hafif koşularla bileğini güçlendirmesini.",
        whyTr:
          "Alçı takılmayacak (“won't need a cast”) ve koşu özellikle üç hafta boyunca yasaklandı (“Skip running”).",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "Skip running and court sports for three weeks, though short, gentle walks on flat ground are completely fine",
    teacherNoteTr:
      "Dinlemede “no fracture / won't need / skip” gibi olumsuzlukları “though ... are fine” istisnasıyla eşleştirmek esastır.",
  },
  {
    id: "lc-09",
    level: "B1",
    topicTr: "Dil Öğrenme Yöntemi",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının hangi çalışma yönteminde başarısız olup hangisinde gerçek ilerleme gördüğünü yakala.",
    sentences: [
      {
        en: "For months I tried memorizing fifty isolated words a day from a printed list.",
        breathGroups: [
          "For months",
          "I tried memorizing",
          "fifty isolated words a day",
          "from a printed list.",
        ],
        tr: "Aylarca basılı bir listeden günde elli tekil kelime ezberlemeye çalıştım.",
      },
      {
        en: "I could recognize them on flashcards, yet they vanished the moment I tried to speak.",
        breathGroups: [
          "I could recognize them",
          "on flashcards,",
          "yet they vanished",
          "the moment I tried to speak.",
        ],
        tr: "Onları kartlarda tanıyabiliyordum ama konuşmaya çalıştığım anda hepsi uçup gidiyordu.",
      },
      {
        en: "My recall only took off once I cut the daily target to ten words and heard them inside short audio stories.",
        breathGroups: [
          "My recall only took off",
          "once I cut the daily target",
          "to ten words",
          "and heard them",
          "inside short audio stories.",
        ],
        tr: "Hatırlama gücüm ancak günlük hedefi on kelimeye düşürüp onları kısa sesli hikâyeler içinde dinlemeye başladığımda sıçrama yaptı.",
      },
    ],
    questionTr: "Konuşmacının kelime hatırlama becerisi asıl ne zaman gelişti?",
    options: [
      {
        textTr: "Günlük kelime hedefini elliye çıkarıp basılı listelerden düzenli tekrar yaptığında.",
        whyTr:
          "Bu, aylarca deneyip konuşurken sonuç alamadığı eski yöntemdi.",
      },
      {
        textTr: "Kelime kartlarını bıraktıktan sonra yalnızca konuşma kulüplerine katılmaya başladığında.",
        whyTr:
          "Konuşma kulübünden hiç bahsedilmedi; değişim hedefi azaltıp sesli hikâyelerle çalışmakla oldu.",
      },
      {
        textTr: "Daha az kelime seçip onları kısa sesli hikâyeler bağlamında dinlemeye başladığında.",
        whyTr:
          "Doğru: “cut the daily target to ten words and heard them inside short audio stories” gelişimin gerçek dönüm noktasıdır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "only took off once I cut the daily target to ten words and heard them inside short audio stories",
    teacherNoteTr:
      "“Only ... once” (ancak ... yapınca) kalıbı, önceki denemelerle asıl başarılı strateji arasına net bir çizgi çeker.",
  },
  {
    id: "lc-10",
    level: "B1",
    topicTr: "Mağaza İade Politikası",
    skill: "negation-scope",
    listeningLensTr:
      "Nakit iade neden mümkün değil ve bunun yerine müşteriye hangi haklar sunuluyor?",
    sentences: [
      {
        en: "Because the seal on the headphones box has already been broken, I can't issue a cash refund.",
        breathGroups: [
          "Because the seal",
          "on the headphones box",
          "has already been broken,",
          "I can't issue a cash refund.",
        ],
        tr: "Kulaklık kutusunun mührü zaten açıldığı için nakit iade yapamıyorum.",
      },
      {
        en: "That policy only applies to opened electronics, not to defective items.",
        breathGroups: [
          "That policy",
          "only applies",
          "to opened electronics,",
          "not to defective items.",
        ],
        tr: "Bu kural yalnızca açılmış elektronik ürünler için geçerli, arızalı ürünler için değil.",
      },
      {
        en: "Since you brought the receipt within fourteen days, though, you can choose either store credit or a direct swap for another color.",
        breathGroups: [
          "Since you brought the receipt",
          "within fourteen days, though,",
          "you can choose",
          "either store credit",
          "or a direct swap",
          "for another color.",
        ],
        tr: "Yine de fişi on dört gün içinde getirdiğiniz için ya mağaza çeki ya da başka bir renkle birebir değişim seçebilirsiniz.",
      },
    ],
    questionTr: "Müşteri bu kulaklık için şu an hangi seçeneğe sahip?",
    options: [
      {
        textTr: "Fişini on dört gün içinde getirdiği için ücretini nakit olarak geri alabilir.",
        whyTr:
          "Mühür açıldığı için nakit iade yapılamıyor (“can't issue a cash refund”); 14 gün şartı çek/değişim için geçerli.",
      },
      {
        textTr: "Nakit iade alamaz ama mağaza çeki veya başka bir renkle doğrudan değişim isteyebilir.",
        whyTr:
          "Doğru: Hem “can't issue a cash refund” sınırını hem de “store credit or a direct swap” hakkını eksiksiz yansıtır.",
      },
      {
        textTr: "Kutu açıldığı için ürün arızalı olsa bile hiçbir değişim ya da iade hakkı kalmamıştır.",
        whyTr:
          "İki yönden yanlış: arızalı ürünler bu kısıtlamanın dışındadır ve müşterinin çek/değişim hakkı hâlâ vardır.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "can choose either store credit or a direct swap for another color",
    teacherNoteTr:
      "“Can't ...” duyduğunda her şeyin reddedildiğini varsayma; müşteri hizmetleri diyaloglarında alternatif çözüm genelde son cümlede gelir.",
  },

  // ─────────────────────────── B2 (6 Parça) ───────────────────────────
  {
    id: "lc-11",
    level: "B2",
    topicTr: "Şehir İçi Bisiklet Yolu",
    skill: "contrast",
    listeningLensTr:
      "Esnafın başlangıçtaki korkusu, sonradan gerçekleşen artış ve hâlâ çözülmeyen tek sorun nedir?",
    sentences: [
      {
        en: "When the city replaced street parking with a protected bike lane, local store owners feared their sales would collapse.",
        breathGroups: [
          "When the city",
          "replaced street parking",
          "with a protected bike lane,",
          "local store owners feared",
          "their sales would collapse.",
        ],
        tr: "Belediye cadde üstü otoparkı korumalı bisiklet yoluyla değiştirdiğinde yerel esnaf satışlarının çökeceğinden korktu.",
      },
      {
        en: "Six months later, foot traffic actually rose by nearly twenty percent, giving cafes and bakeries their best fall in years.",
        breathGroups: [
          "Six months later,",
          "foot traffic actually rose",
          "by nearly twenty percent,",
          "giving cafes and bakeries",
          "their best fall in years.",
        ],
        tr: "Altı ay sonra yaya trafiği aslında neredeyse yüzde yirmi arttı ve kafelere ile fırınlara yılların en iyi sonbaharını yaşattı.",
      },
      {
        en: "The one lingering complaint comes from delivery vans, which still struggle to unload before nine in the morning.",
        breathGroups: [
          "The one lingering complaint",
          "comes from delivery vans,",
          "which still struggle to unload",
          "before nine in the morning.",
        ],
        tr: "Devam eden tek şikâyet ise sabah dokuzdan önce yük indirmekte hâlâ zorlanan teslimat kamyonetlerinden geliyor.",
      },
    ],
    questionTr: "Bisiklet yolu projesinin altı ay sonraki sonucu nasıl oldu?",
    options: [
      {
        textTr: "Yaya trafiği ve kafe satışları artarken sabah teslimat araçlarının indirme sorunu sürdü.",
        whyTr:
          "Doğru: “foot traffic actually rose” ile “The one lingering complaint comes from delivery vans” tablosunu eksiksiz özetler.",
      },
      {
        textTr: "Otopark kaldırıldığı için esnafın korktuğu gibi dükkân satışları ciddi biçimde düştü.",
        whyTr:
          "Bu sadece projenin başındaki endişeydi (“feared”); gerçek sonuç tam tersi yönde artış oldu.",
      },
      {
        textTr: "Teslimat araçları dâhil tüm cadde sorunları tamamen çözüldü ve hiçbir şikâyet kalmadı.",
        whyTr:
          "Son cümledeki “The one lingering complaint” sabah yük indirme sorununun hâlâ devam ettiğini açıkça söylüyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "foot traffic actually rose by nearly twenty percent",
    teacherNoteTr:
      "B2 haber/analiz metinlerinde “feared ... actually ... the one lingering complaint” üçlüsü beklenti–gerçeklik–kalan sorun yapısını kurar.",
  },
  {
    id: "lc-12",
    level: "B2",
    topicTr: "Ürün Lansmanı Ertelemesi",
    skill: "real-cause",
    listeningLensTr:
      "Basındaki söylenti ile şirketin gerçek erteleme sebebi arasındaki farkı ayır.",
    sentences: [
      {
        en: "Several tech blogs speculated that our smartwatch release slipped because of a chip shortage overseas.",
        breathGroups: [
          "Several tech blogs speculated",
          "that our smartwatch release slipped",
          "because of a chip shortage overseas.",
        ],
        tr: "Birkaç teknoloji blogu akıllı saat çıkışımızın yurt dışındaki çip kıtlığı yüzünden sarktığını öne sürdü.",
      },
      {
        en: "In fact, every hardware component has been sitting ready in our warehouse since last Thursday.",
        breathGroups: [
          "In fact,",
          "every hardware component",
          "has been sitting ready",
          "in our warehouse",
          "since last Thursday.",
        ],
        tr: "Aslında her donanım parçası geçen perşembeden beri depomuzda hazır bekliyor.",
      },
      {
        en: "We pushed the date back three weeks solely to patch a firmware bug that drained the battery in freezing temperatures.",
        breathGroups: [
          "We pushed the date back",
          "three weeks",
          "solely to patch a firmware bug",
          "that drained the battery",
          "in freezing temperatures.",
        ],
        tr: "Tarihi yalnızca dondurucu sıcaklıklarda pili hızla tüketen bir yazılım hatasını yamamak için üç hafta erteledik.",
      },
    ],
    questionTr: "Akıllı saatin çıkış tarihi gerçekte neden üç hafta ertelendi?",
    options: [
      {
        textTr: "Yurt dışındaki çip tedarikinde yaşanan gecikme yüzünden parçalar depoya ulaşamadığı için.",
        whyTr:
          "Bu, blogların tahminiydi (“speculated”); parçaların perşembeden beri depoda hazır olduğu belirtildi.",
      },
      {
        textTr: "Soğuk havada donanım kasası zarar gördüğü için saatin dış tasarımı baştan üretildiğinden.",
        whyTr:
          "Sorun donanım kasası değil, yazılımla düzeltilebilen bir “firmware bug” (pil tüketim hatası).",
      },
      {
        textTr: "Çok soğuk havalarda pili hızla tüketen bir yazılım hatasını gidermek için.",
        whyTr:
          "Doğru: “solely to patch a firmware bug that drained the battery in freezing temperatures” tek ve kesin nedeni verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "solely to patch a firmware bug that drained the battery in freezing temperatures",
    teacherNoteTr:
      "“Speculated” (tahmin yürüttü) iddiayı zayıflatır; “In fact” ve “solely to” (yalnızca ... için) gerçek sebebi kilitler.",
  },
  {
    id: "lc-13",
    level: "B2",
    topicTr: "Müze Bilet Kapsamı",
    skill: "negation-scope",
    listeningLensTr:
      "Standart biletin neleri kapsadığına ve hangi bölüm için ayrı işlem gerektiğine dikkat et.",
    sentences: [
      {
        en: "Your standard admission ticket covers all three permanent galleries and includes a free multilingual audio guide.",
        breathGroups: [
          "Your standard admission ticket",
          "covers all three permanent galleries",
          "and includes",
          "a free multilingual audio guide.",
        ],
        tr: "Standart giriş biletiniz üç kalıcı galerinin tamamını kapsar ve ücretsiz çok dilli sesli rehber içerir.",
      },
      {
        en: "However, the newly restored rooftop archive admits only twenty visitors per hour to protect the fragile manuscripts.",
        breathGroups: [
          "However,",
          "the newly restored rooftop archive",
          "admits only twenty visitors per hour",
          "to protect the fragile manuscripts.",
        ],
        tr: "Ancak yeni restore edilen çatı arşivi, hassas elyazmalarını korumak için saatte yalnızca yirmi ziyaretçi kabul ediyor.",
      },
      {
        en: "To enter that section, you'll need to reserve a separate timed pass at the information desk downstairs.",
        breathGroups: [
          "To enter that section,",
          "you'll need to reserve",
          "a separate timed pass",
          "at the information desk downstairs.",
        ],
        tr: "O bölüme girmek için alt kattaki danışma masasında ayrı bir saatli geçiş kartı ayırtmanız gerekiyor.",
      },
    ],
    questionTr: "Standart bilet alan bir ziyaretçi için aşağıdakilerden hangisi doğrudur?",
    options: [
      {
        textTr: "Üç kalıcı galeriye girebilir ama sesli rehber için danışmadan ek ücret ödemelidir.",
        whyTr:
          "Sesli rehber standart bilete ücretsiz dâhildir (“includes a free multilingual audio guide”).",
      },
      {
        textTr: "Kalıcı galerileri ve sesli rehberi kullanabilir; çatı arşivi için ise ayrı saatli bilet ayırtmalıdır.",
        whyTr:
          "Doğru: Standart biletin kapsamını ve çatı arşivi için gereken “separate timed pass” kuralını eksiksiz ayırır.",
      },
      {
        textTr: "Çatı arşivindeki elyazmalarını standart biletiyle sıraya girerek istediği saatte gezebilir.",
        whyTr:
          "Çatı arşivi standart bilete dâhil değildir; saatte 20 kişi sınırı ve ayrı saatli rezervasyon şartı vardır.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "need to reserve a separate timed pass at the information desk downstairs",
    teacherNoteTr:
      "Bilgilendirme anonslarında “covers / includes” ile “However ... separate” arasındaki sınırı kaçırmak en sık yapılan dinleme hatasıdır.",
  },
  {
    id: "lc-14",
    level: "B2",
    topicTr: "Uyku ve Hafıza Araştırması",
    skill: "real-cause",
    listeningLensTr:
      "Kafein ile hafıza arasındaki ilişkinin doğrudan neden-sonuç mu, yoksa başka bir etkene mi bağlı olduğunu dinle.",
    sentences: [
      {
        en: "The study observed that adults sleeping fewer than six hours tend to drink far more coffee and score lower on memory tasks.",
        breathGroups: [
          "The study observed",
          "that adults",
          "sleeping fewer than six hours",
          "tend to drink far more coffee",
          "and score lower on memory tasks.",
        ],
        tr: "Araştırma, altı saatten az uyuyan yetişkinlerin çok daha fazla kahve içme ve hafıza testlerinde daha düşük puan alma eğiliminde olduğunu gözlemledi.",
      },
      {
        en: "Even so, the lead neuroscientist stressed that caffeine itself is not what erodes next-day recall.",
        breathGroups: [
          "Even so,",
          "the lead neuroscientist stressed",
          "that caffeine itself",
          "is not what erodes",
          "next-day recall.",
        ],
        tr: "Buna rağmen baş sinirbilimci, ertesi günkü hatırlamayı aşındıran şeyin kafeinin kendisi olmadığını vurguladı.",
      },
      {
        en: "The real culprit appears to be fragmented deep sleep, which prevents the brain from locking in new information overnight.",
        breathGroups: [
          "The real culprit",
          "appears to be",
          "fragmented deep sleep,",
          "which prevents the brain",
          "from locking in new information overnight.",
        ],
        tr: "Asıl suçlu, beynin gece boyunca yeni bilgileri pekiştirmesini engelleyen bölünmüş derin uyku gibi görünüyor.",
      },
    ],
    questionTr: "Araştırmacılara göre hafıza performansındaki düşüşün asıl nedeni nedir?",
    options: [
      {
        textTr: "Derin uykunun bölünerek beynin yeni bilgileri gece pekiştirmesini engellemesi.",
        whyTr:
          "Doğru: “The real culprit appears to be fragmented deep sleep” ifadesi hafıza düşüşünün gerçek mekanizmasını verir.",
      },
      {
        textTr: "Gün içinde aşırı kahve tüketiminin ertesi günkü hafıza testlerini doğrudan bozması.",
        whyTr:
          "Baş sinirbilimci bunu özellikle reddetti (“caffeine itself is not what erodes next-day recall”).",
      },
      {
        textTr: "Altı saatten fazla uyuyan kişilerin sabah kahvesi içmeyi bırakınca dikkat dağınıklığı yaşaması.",
        whyTr:
          "Parçada altı saatten fazla uyuyanlardan veya kahveyi bırakmaktan hiç bahsedilmedi.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "The real culprit appears to be fragmented deep sleep",
    teacherNoteTr:
      "Akademik dinleme parçalarında “not what ... The real culprit is ...” yapısı korelasyon ile gerçek neden arasındaki farkı sınar.",
  },
  {
    id: "lc-15",
    level: "B2",
    topicTr: "Bütçe Onayı",
    skill: "condition-time",
    listeningLensTr:
      "Finans ekibinin teklifi reddedip reddetmediğini ve ödemeyi hangi şarta bağladığını yakala.",
    sentences: [
      {
        en: "Finance did not turn down our summer campaign proposal outright, as we had worried they might.",
        breathGroups: [
          "Finance did not turn down",
          "our summer campaign proposal outright,",
          "as we had worried they might.",
        ],
        tr: "Finans ekibi, endişelendiğimiz gibi yaz kampanyası teklifimizi toptan reddetmedi.",
      },
      {
        en: "Instead, they agreed to fund the first half immediately so production can start next week.",
        breathGroups: [
          "Instead,",
          "they agreed to fund",
          "the first half immediately",
          "so production can start next week.",
        ],
        tr: "Bunun yerine, prodüksiyonun gelecek hafta başlayabilmesi için ilk yarısını hemen finanse etmeyi kabul ettiler.",
      },
      {
        en: "The remaining budget will only be released if customer retention climbs by at least five percent by June.",
        breathGroups: [
          "The remaining budget",
          "will only be released",
          "if customer retention climbs",
          "by at least five percent",
          "by June.",
        ],
        tr: "Kalan bütçe ise yalnızca hazirana kadar müşteri tutma oranı en az yüzde beş artarsa serbest bırakılacak.",
      },
    ],
    questionTr: "Finans ekibi yaz kampanyası bütçesi hakkında nasıl bir karar verdi?",
    options: [
      {
        textTr: "Müşteri tutma oranları düşük olduğu için kampanya teklifini tamamen reddetti.",
        whyTr:
          "İlk cümledeki “did not turn down ... outright” teklifin reddedilmediğini açıkça söyler.",
      },
      {
        textTr: "Prodüksiyon gecikmesin diye tüm bütçeyi gelecek hafta tek seferde aktarmayı kabul etti.",
        whyTr:
          "Tek seferde tüm bütçe değil, sadece ilk yarısı (“the first half”) hemen onaylandı.",
      },
      {
        textTr: "Bütçenin yarısını hemen onayladı; kalanını hazirandaki yüzde beşlik tutma artışına bağladı.",
        whyTr:
          "Doğru: “fund the first half immediately” ve “only be released if customer retention climbs by at least five percent” koşulunu tam karşılar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "remaining budget will only be released if customer retention climbs by at least five percent",
    teacherNoteTr:
      "İş İngilizcesinde “did not turn down outright” (toptan reddetmedi) ifadesi neredeyse her zaman koşullu/aşamalı bir onaya açılır.",
  },
  {
    id: "lc-16",
    level: "B2",
    topicTr: "Tarihî Kütüphane Restorasyonu",
    skill: "contrast",
    listeningLensTr:
      "İki farklı görüşün sonunda nasıl bir orta yolda birleştiğine dikkat et.",
    sentences: [
      {
        en: "Heritage advocates wanted every wall of the 1910 library left untouched, while several architects pushed for a bold glass atrium.",
        breathGroups: [
          "Heritage advocates wanted",
          "every wall of the 1910 library",
          "left untouched,",
          "while several architects",
          "pushed for a bold glass atrium.",
        ],
        tr: "Kültürel miras savunucuları 1910 yapımı kütüphanenin her duvarının dokunulmadan kalmasını isterken birkaç mimar cesur bir cam avlu için bastırdı.",
      },
      {
        en: "After months of public hearings, neither extreme carried the day.",
        breathGroups: [
          "After months of public hearings,",
          "neither extreme",
          "carried the day.",
        ],
        tr: "Aylar süren halka açık oturumların ardından iki uç görüş de üstün gelmedi.",
      },
      {
        en: "The approved blueprint preserves the original stone facade intact while upgrading the interior lighting, heating, and acoustics.",
        breathGroups: [
          "The approved blueprint",
          "preserves the original stone facade intact",
          "while upgrading",
          "the interior lighting, heating, and acoustics.",
        ],
        tr: "Onaylanan proje özgün taş cepheyi olduğu gibi korurken iç mekândaki aydınlatma, ısıtma ve akustiği yeniliyor.",
      },
    ],
    questionTr: "Onaylanan kütüphane restorasyon planı neyi öngörüyor?",
    options: [
      {
        textTr: "Özgün taş cepheyi kaldırıp yerine modern ve geniş bir cam avlu inşa etmeyi.",
        whyTr:
          "Cam avlu önerisi reddedilen iki uç fikirden biriydi (“neither extreme carried the day”).",
      },
      {
        textTr: "Dış taş cepheyi aynen koruyup içerideki aydınlatma, ısıtma ve akustiği modernize etmeyi.",
        whyTr:
          "Doğru: “preserves the original stone facade intact while upgrading the interior lighting, heating, and acoustics” uzlaşmasını birebir verir.",
      },
      {
        textTr: "Hem dış cepheyi hem de iç donanımı 1910'daki hâliyle hiçbir değişiklik yapmadan bırakmayı.",
        whyTr:
          "Bu, koruma savunucularının ilk isteğiydi; oysa onaylanan planda iç mekân teknik olarak yenileniyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "preserves the original stone facade intact while upgrading the interior lighting, heating, and acoustics",
    teacherNoteTr:
      "“Neither extreme carried the day” (iki uç görüş de kazanmadı) deyimi, dinleyiciyi mutlaka bir uzlaşma cevabına yönlendirir.",
  },

  // ─────────────────────────── C1 (4 Parça) ───────────────────────────
  {
    id: "lc-17",
    level: "C1",
    topicTr: "Otomasyon ve Editörlük",
    skill: "precision-detail",
    listeningLensTr:
      "Hızlanmanın ekip sayısını mı azalttığını, yoksa işin niteliğini mi değiştirdiğini ayırt et.",
    sentences: [
      {
        en: "Adopting automated drafting software cut the newsroom's initial writing time nearly in half.",
        breathGroups: [
          "Adopting automated drafting software",
          "cut the newsroom's initial writing time",
          "nearly in half.",
        ],
        tr: "Otomatik taslak yazılımının benimsenmesi, haber merkezinin ilk yazım süresini neredeyse yarıya indirdi.",
      },
      {
        en: "Yet senior editors soon found themselves spending just as many hours verifying subtle factual leaps the tool quietly introduced.",
        breathGroups: [
          "Yet senior editors",
          "soon found themselves",
          "spending just as many hours",
          "verifying subtle factual leaps",
          "the tool quietly introduced.",
        ],
        tr: "Ancak kıdemli editörler çok geçmeden aracın sessizce araya sıkıştırdığı ince olgusal sıçramaları doğrulamak için bir o kadar saat harcadıklarını fark etti.",
      },
      {
        en: "Consequently, total headcount stayed completely flat, even though the daily rhythm of the job shifted from drafting to auditing.",
        breathGroups: [
          "Consequently,",
          "total headcount stayed completely flat,",
          "even though",
          "the daily rhythm of the job",
          "shifted from drafting to auditing.",
        ],
        tr: "Sonuç olarak işin günlük ritmi taslak yazmaktan denetlemeye kaysa da toplam çalışan sayısı tamamen sabit kaldı.",
      },
    ],
    questionTr: "Otomatik taslak yazılımının haber merkezindeki asıl etkisi ne oldu?",
    options: [
      {
        textTr: "Çalışan sayısı değişmedi; ancak ekip zamanını taslak yazmak yerine doğrulama ve denetime ayırmaya başladı.",
        whyTr:
          "Doğru: “total headcount stayed completely flat” ile “shifted from drafting to auditing” ikilisini tam yakalar.",
      },
      {
        textTr: "İlk yazım süresi yarıya indiği için kıdemli editörlerin büyük bölümü başka departmanlara aktarıldı.",
        whyTr:
          "Çalışan sayısı azalmadı (“stayed completely flat”); kıdemli editörler doğrulama işine yoğunlaştı.",
      },
      {
        textTr: "Yazılım çok fazla olgusal hata ürettiği için haber merkezi aracı tamamen kullanmayı bıraktı.",
        whyTr:
          "Aracın bırakıldığı söylenmedi; aksine günlük iş akışının yapısını kalıcı biçimde dönüştürdüğü anlatıldı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "total headcount stayed completely flat, even though the daily rhythm of the job shifted from drafting to auditing",
    teacherNoteTr:
      "C1 seviyesinde “Consequently ... even though ...” yapısı hem kalıcı sonucu hem de arka plandaki yapısal dönüşümü tek cümlede taşır.",
  },
  {
    id: "lc-18",
    level: "C1",
    topicTr: "Akademik Hakem Değerlendirmesi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Hakem makalenin yöntemini mi yoksa vardığı sonucun kapsamını mı eleştiriyor?",
    sentences: [
      {
        en: "The peer reviewer commended the authors for their unusually large sample size and transparent statistical methods.",
        breathGroups: [
          "The peer reviewer",
          "commended the authors",
          "for their unusually large sample size",
          "and transparent statistical methods.",
        ],
        tr: "Hakem, yazarları alışılmadık derecede büyük örneklem boyutları ve şeffaf istatistiksel yöntemleri nedeniyle övdü.",
      },
      {
        en: "Where the paper falters, she argued, is in claiming its findings hold true across the entire country.",
        breathGroups: [
          "Where the paper falters,",
          "she argued,",
          "is in claiming",
          "its findings hold true",
          "across the entire country.",
        ],
        tr: "Makalenin tökezlediği noktanın, bulgularının tüm ülke genelinde geçerli olduğunu iddia etmesi olduğunu savundu.",
      },
      {
        en: "Because every interview was conducted in major metropolitan districts, the conclusions should be narrowed strictly to urban households.",
        breathGroups: [
          "Because every interview",
          "was conducted",
          "in major metropolitan districts,",
          "the conclusions should be narrowed",
          "strictly to urban households.",
        ],
        tr: "Tüm görüşmeler büyük metropol bölgelerinde yapıldığı için sonuçlar kesinlikle kent haneleriyle sınırlandırılmalı.",
      },
    ],
    questionTr: "Hakemin makaleye yönelttiği temel eleştiri nedir?",
    options: [
      {
        textTr: "Örneklem sayısı yetersiz olduğu ve istatistiksel yöntemler yeterince şeffaf açıklanmadığı için.",
        whyTr:
          "Hakem tam aksine örneklem boyutunu ve şeffaf yöntemleri özellikle övdü (“commended”).",
      },
      {
        textTr: "Kırsal bölgelerde yapılan görüşmelerin kent verileriyle karıştırılarak hatalı hesaplandığı için.",
        whyTr:
          "Kırsalda hiç görüşme yapılmadı (“every interview was conducted in major metropolitan districts”).",
      },
      {
        textTr: "Sadece büyük şehirlerden toplanan verilere dayanarak tüm ülke adına fazla geniş genelleme yaptığı için.",
        whyTr:
          "Doğru: “claiming its findings hold true across the entire country” ile “narrowed strictly to urban households” eleştirisini netçe karşılar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "claiming its findings hold true across the entire country",
    teacherNoteTr:
      "“Where the paper falters” (makalenin zayıf kaldığı nokta) gibi akademik çerçeveler, önceki övgüden sonra asıl eleştiriyi başlatır.",
  },
  {
    id: "lc-19",
    level: "C1",
    topicTr: "Temiz Enerji Şebekesi",
    skill: "real-cause",
    listeningLensTr:
      "Temiz enerjinin öğlen saatlerinde boşa gitmesinin sebebi panel yetersizliği mi yoksa altyapı eksikliği mi?",
    sentences: [
      {
        en: "Over the past decade, solar panel prices have fallen steeply enough for sunny regions to build vast generating capacity.",
        breathGroups: [
          "Over the past decade,",
          "solar panel prices",
          "have fallen steeply enough",
          "for sunny regions",
          "to build vast generating capacity.",
        ],
        tr: "Son on yılda güneş paneli fiyatları güneşli bölgelerin devasa üretim kapasitesi kurmasına yetecek kadar sert düştü.",
      },
      {
        en: "Nonetheless, operators still curtail huge amounts of clean electricity around midday when supply outstrips local demand.",
        breathGroups: [
          "Nonetheless,",
          "operators still curtail",
          "huge amounts of clean electricity",
          "around midday",
          "when supply outstrips local demand.",
        ],
        tr: "Buna karşın işletmeciler, arz yerel talebi aştığında öğle saatlerinde hâlâ büyük miktarda temiz elektriği kesmek zorunda kalıyor.",
      },
      {
        en: "The bottleneck is no longer generating power cheaply, but expanding grid-scale batteries and long-distance transmission lines.",
        breathGroups: [
          "The bottleneck is no longer",
          "generating power cheaply,",
          "but expanding grid-scale batteries",
          "and long-distance transmission lines.",
        ],
        tr: "Darboğaz artık ucuza elektrik üretmek değil, şebeke ölçeğinde bataryaları ve uzun mesafe iletim hatlarını genişletmek.",
      },
    ],
    questionTr: "Parçaya göre temiz enerji geçişindeki asıl darboğaz nedir?",
    options: [
      {
        textTr: "Güneş paneli maliyetlerinin hâlâ çok yüksek olması nedeniyle yeterli üretim kapasitesi kurulamaması.",
        whyTr:
          "İlk cümlede fiyatların sert düştüğü ve devasa üretim kapasitesi kurulduğu açıkça belirtildi.",
      },
      {
        textTr: "Üretilen fazla elektriği depolayacak şebeke bataryaları ile uzun mesafe iletim hatlarının yetersiz kalması.",
        whyTr:
          "Doğru: “The bottleneck is no longer generating power cheaply, but expanding grid-scale batteries and long-distance transmission lines” özünü verir.",
      },
      {
        textTr: "Öğle saatlerinde yerel elektrik talebinin aniden zirve yapması yüzünden şebekenin elektrik yetiştirememesi.",
        whyTr:
          "Durum tam tersi: öğlen saatlerinde talep değil arz fazlası oluşuyor (“supply outstrips local demand”).",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "bottleneck is no longer generating power cheaply, but expanding grid-scale batteries and long-distance transmission lines",
    teacherNoteTr:
      "“No longer X, but Y” (artık X değil, Y) yapısı dinlemede eski sorun ile güncel asıl darboğazı birbirinden ayırır.",
  },
  {
    id: "lc-20",
    level: "C1",
    topicTr: "Tarihî Belgesel Eleştirisi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Eleştirmenin belgeselin temposu ve anlatım tarzı hakkındaki nihai hükmüne dikkat et.",
    sentences: [
      {
        en: "Given the dramatic subject matter, most reviewers expected a glossy, sensationalized documentary packed with rapid edits.",
        breathGroups: [
          "Given the dramatic subject matter,",
          "most reviewers expected",
          "a glossy, sensationalized documentary",
          "packed with rapid edits.",
        ],
        tr: "Konunun dramatikliği göz önüne alındığında çoğu eleştirmen, hızlı kurgularla dolu parlak ve sansasyonel bir belgesel bekliyordu.",
      },
      {
        en: "Instead, the director strips away narration almost entirely and lets archival letters and quiet pauses carry the story.",
        breathGroups: [
          "Instead,",
          "the director strips away narration",
          "almost entirely",
          "and lets archival letters",
          "and quiet pauses",
          "carry the story.",
        ],
        tr: "Bunun yerine yönetmen dış sesi neredeyse tamamen çıkarıyor ve hikâyeyi arşiv mektuplarıyla sessiz duraklamaların taşımasına izin veriyor.",
      },
      {
        en: "Although the opening half-hour feels deliberately unhurried, that restraint makes the final act far more persuasive than any dramatic soundtrack could.",
        breathGroups: [
          "Although the opening half-hour",
          "feels deliberately unhurried,",
          "that restraint",
          "makes the final act",
          "far more persuasive",
          "than any dramatic soundtrack could.",
        ],
        tr: "İlk yarım saat bilinçli olarak ağırdan alınsa da bu ölçülülük, son bölümü herhangi bir dramatik müziğin yapabileceğinden çok daha ikna edici kılıyor.",
      },
    ],
    questionTr: "Konuşmacı belgeselin anlatım tarzını nasıl değerlendiriyor?",
    options: [
      {
        textTr: "Başlangıçta yavaş ilerlese de sade ve ölçülü anlatımı finali son derece etkileyici ve ikna edici kılıyor.",
        whyTr:
          "Doğru: “deliberately unhurried” kabulünü ve “that restraint makes the final act far more persuasive” övgüsünü tam yakalar.",
      },
      {
        textTr: "Hızlı kurgusu ve güçlü dramatik müziği sayesinde izleyiciyi daha ilk dakikalardan yakalıyor.",
        whyTr:
          "Hızlı kurgu sadece beklenen klişeydi (“expected”); belgesel tam aksine sade ve dramatik müziksiz bir yol seçti.",
      },
      {
        textTr: "Dış sesin neredeyse tamamen kaldırılması, hikâyeyi baştan sona sıkıcı ve anlaşılmaz hâle getirmiş.",
        whyTr:
          "İlk yarım saatin sakin olması olumsuz bir hüküm değil; bu ölçülülüğün finali çok daha ikna edici yaptığı vurgulanıyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "that restraint makes the final act far more persuasive than any dramatic soundtrack could",
    teacherNoteTr:
      "C1 eleştiri metinlerinde “Although [küçük çekince], that [özellik] makes ... far more [olumlu sonuç]” kalıbı olumlu ama nüanslı bir değerlendirme taşır.",
  },
];

/**
 * A1'den C2'ye her seviyede tam 27 adet olmak üzere toplam 162 adet
 * Amerikan İngilizcesi çok cümleli dinleme kavrama parçası (486 cümle).
 */
export const LISTENING_PASSAGES: readonly ListeningPassage[] = [
  ...LISTENING_PASSAGES_A1_A2.filter((p) => p.level === "A1"),
  ...LISTENING_PASSAGES_EXTRA.filter((p) => p.level === "A1"),
  ...CORE_LISTENING_PASSAGES.filter((p) => p.level === "A2"),
  ...LISTENING_PASSAGES_A1_A2.filter((p) => p.level === "A2"),
  ...LISTENING_PASSAGES_EXTRA.filter((p) => p.level === "A2"),
  ...CORE_LISTENING_PASSAGES.filter((p) => p.level === "B1"),
  ...LISTENING_PASSAGES_B1_B2.filter((p) => p.level === "B1"),
  ...LISTENING_PASSAGES_EXTRA.filter((p) => p.level === "B1"),
  ...CORE_LISTENING_PASSAGES.filter((p) => p.level === "B2"),
  ...LISTENING_PASSAGES_B1_B2.filter((p) => p.level === "B2"),
  ...LISTENING_PASSAGES_EXTRA.filter((p) => p.level === "B2"),
  ...CORE_LISTENING_PASSAGES.filter((p) => p.level === "C1"),
  ...LISTENING_PASSAGES_C1_C2.filter((p) => p.level === "C1"),
  ...LISTENING_PASSAGES_EXTRA.filter((p) => p.level === "C1"),
  ...LISTENING_PASSAGES_C1_C2.filter((p) => p.level === "C2"),
  ...LISTENING_PASSAGES_EXTRA.filter((p) => p.level === "C2"),
];
