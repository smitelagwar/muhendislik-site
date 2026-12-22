import type { ListeningPassage } from "./listening-comprehension-types";

/**
 * Her CEFR seviyesi (A1–C2) için +3 yeni, özenle hazırlanmış %100 Amerikan İngilizcesi
 * çok cümleli dinleme kavrama parçası (lc-121 – lc-138 · toplam 18 parça · 54 cümle).
 * Her seviyede doğru cevap indeksleri [0, 1, 2] olarak tam dengelidir.
 */
export const LISTENING_PASSAGES_EXTRA: readonly ListeningPassage[] = [
  // ─────────────────────────── A1 (+3 Parça) ───────────────────────────
  {
    id: "lc-121",
    level: "A1",
    topicTr: "Postane Gönderisi",
    skill: "precision-detail",
    listeningLensTr:
      "Paketin hangi gün ve hangi gönderi seçeneğiyle gideceğine dikkat et.",
    sentences: [
      {
        en: "I went to the neighborhood post office to mail a birthday box to my sister in Oregon.",
        breathGroups: [
          "I went to the neighborhood post office",
          "to mail a birthday box",
          "to my sister in Oregon.",
        ],
        tr: "Oregon'daki kız kardeşime doğum günü kutusu göndermek için mahalle postanesine gittim.",
      },
      {
        en: "The express overnight option cost forty dollars, which felt too expensive for a paperback book and a scarf.",
        breathGroups: [
          "The express overnight option",
          "cost forty dollars,",
          "which felt too expensive",
          "for a paperback book and a scarf.",
        ],
        tr: "Ertesi gün ekspres seçeneği kırk dolardı; bu da bir ciltsiz kitap ve atkı için fazla pahalı geldi.",
      },
      {
        en: "Since her birthday is not until next Thursday, I chose standard three-day shipping for nine dollars instead.",
        breathGroups: [
          "Since her birthday is not until next Thursday,",
          "I chose standard three-day shipping",
          "for nine dollars instead.",
        ],
        tr: "Doğum günü gelecek perşembeye kadar olmadığı için bunun yerine dokuz dolara standart üç günlük kargoyu seçtim.",
      },
    ],
    questionTr: "Konuşmacı paketi hangi gönderi seçeneğiyle yolladı?",
    options: [
      {
        textTr: "Doğum gününe vakit olduğu için dokuz dolarlık standart üç günlük kargoyla.",
        whyTr:
          "Doğru: “chose standard three-day shipping for nine dollars instead” nihai tercihi ve tutarı birebir verir.",
      },
      {
        textTr: "Hemen ulaşsın diye kırk dolar ödeyip ertesi gün ekspres kargoyla.",
        whyTr:
          "Ekspres seçeneği fazla pahalı bulduğu için bundan vazgeçti.",
      },
      {
        textTr: "Ücret pahalı gelince atkıyı kutudan çıkarıp sadece kitabı yolladı.",
        whyTr:
          "Kutudan bir şey çıkardığından söz edilmedi; yalnızca daha uygun gönderi türünü seçti.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "chose standard three-day shipping for nine dollars instead",
    teacherNoteTr:
      "Günlük alışveriş ve kargo diyaloglarında “felt too expensive ... instead” geçişi elenen ilk seçeneği ve kesin kararı ayırır.",
  },
  {
    id: "lc-122",
    level: "A1",
    topicTr: "Meyve Reyonu Seçimi",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının tatlı için başta almak istediği meyveyi neden değiştirdiğini dinle.",
    sentences: [
      {
        en: "I stopped by the grocery store after work to pick up fresh strawberries for a weekend pie.",
        breathGroups: [
          "I stopped by the grocery store",
          "after work",
          "to pick up fresh strawberries",
          "for a weekend pie.",
        ],
        tr: "Hafta sonu turtası için taze çilek almak üzere iş çıkışı markete uğradım.",
      },
      {
        en: "The strawberries on the shelf looked a little bruised, and half the cartons were already sold out.",
        breathGroups: [
          "The strawberries on the shelf",
          "looked a little bruised,",
          "and half the cartons",
          "were already sold out.",
        ],
        tr: "Raftaki çilekler biraz ezik görünüyordu ve kutuların yarısı çoktan tükenmişti.",
      },
      {
        en: "A clerk pointed me toward sweet local blueberries right beside them, so I bought two big pints.",
        breathGroups: [
          "A clerk pointed me toward",
          "sweet local blueberries",
          "right beside them,",
          "so I bought two big pints.",
        ],
        tr: "Bir görevli hemen yanındaki tatlı yerel yaban mersinlerini gösterdi, ben de iki büyük kap aldım.",
      },
    ],
    questionTr: "Konuşmacı marketten hangi meyveyi alıp çıktı?",
    options: [
      {
        textTr: "Son kalan iki kutu taze çileği alıp çıktı.",
        whyTr:
          "Çilekler ezik göründüğü için onları almadı; yandaki başka bir meyveye yöneldi.",
      },
      {
        textTr: "Görevlinin önerdiği yerel yaban mersinlerinden iki büyük kap aldı.",
        whyTr:
          "Doğru: “sweet local blueberries right beside them, so I bought two big pints” alınan ürünü net verir.",
      },
      {
        textTr: "İstediği meyveyi bulamadığı için turta yapmaktan tamamen vazgeçti.",
        whyTr:
          "Vazgeçmedi; çilek yerine yaban mersini alarak alışverişi tamamladı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "sweet local blueberries right beside them, so I bought two big pints",
    teacherNoteTr:
      "Market senaryolarında “looked a little bruised” olumsuz eleme işaretidir; “so I bought...” kesin sonucu bildirir.",
  },
  {
    id: "lc-123",
    level: "A1",
    topicTr: "Ücretsiz Kütüphane Üyeliği",
    skill: "negation-scope",
    listeningLensTr:
      "Kütüphane kartı çıkarmak için hangi belgenin gerekli olduğuna, neyin ise gerekmediğine dikkat et.",
    sentences: [
      {
        en: "Getting a public library card in our town is completely free for anyone who lives or works here.",
        breathGroups: [
          "Getting a public library card",
          "in our town",
          "is completely free",
          "for anyone who lives or works here.",
        ],
        tr: "Kasabamızda burada yaşayan ya da çalışan herkes için halk kütüphanesi kartı çıkarmak tamamen ücretsiz.",
      },
      {
        en: "You do not need an appointment, and the front desk can print your card in less than five minutes.",
        breathGroups: [
          "You do not need an appointment,",
          "and the front desk",
          "can print your card",
          "in less than five minutes.",
        ],
        tr: "Randevuya ihtiyacınız yok ve danışma masası kartınızı beş dakikadan kısa sürede basabiliyor.",
      },
      {
        en: "Just bring a photo ID along with one recent utility bill showing your current street address.",
        breathGroups: [
          "Just bring a photo ID",
          "along with one recent utility bill",
          "showing your current street address.",
        ],
        tr: "Yalnızca fotoğraflı bir kimlikle birlikte güncel ev adresinizi gösteren yakın tarihli bir fatura getirmeniz yeterli.",
      },
    ],
    questionTr: "Kütüphane kartı çıkarmak isteyen biri ne yapmalıdır?",
    options: [
      {
        textTr: "Önceden çevrimiçi randevu alıp küçük bir yıllık üyelik ücreti ödemelidir.",
        whyTr:
          "Kart tamamen ücretsizdir (“completely free”) ve randevu gerekmez (“do not need an appointment”).",
      },
      {
        textTr: "Başvuruyu verdikten sonra kartın basılması için beş iş günü beklemelidir.",
        whyTr:
          "Beş iş günü değil, beş dakikadan kısa sürede (“less than five minutes”) anında basılır.",
      },
      {
        textTr: "Randevu almadan fotoğraflı kimlik ve güncel adresini gösteren bir faturayla danışmaya gitmelidir.",
        whyTr:
          "Doğru: “bring a photo ID along with one recent utility bill showing your current street address” gerekliliği birebir karşılar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "bring a photo ID along with one recent utility bill showing your current street address",
    teacherNoteTr:
      "“Completely free” ve “do not need” iki çeldiriciyi eler; “Just bring...” ifadesi tek gerçek şartı verir.",
  },

  // ─────────────────────────── A2 (+3 Parça) ───────────────────────────
  {
    id: "lc-124",
    level: "A2",
    topicTr: "Havalimanı Kapı Değişikliği",
    skill: "precision-detail",
    listeningLensTr:
      "Uçuşun iptal olup olmadığını ve yolcuların hangi kapıya ne zaman gitmesi gerektiğini yakala.",
    sentences: [
      {
        en: "Good afternoon, passengers waiting for Flight 418 to Minneapolis, we have a quick gate update for you.",
        breathGroups: [
          "Good afternoon,",
          "passengers waiting for Flight 418 to Minneapolis,",
          "we have a quick gate update for you.",
        ],
        tr: "İyi günler, Minneapolis'e gidecek 418 sefer sayılı uçuşu bekleyen yolcular, sizin için kısa bir kapı güncellememiz var.",
      },
      {
        en: "Our flight is still departing on schedule at four thirty, so there is no delay to your arrival time.",
        breathGroups: [
          "Our flight is still departing on schedule",
          "at four thirty,",
          "so there is no delay",
          "to your arrival time.",
        ],
        tr: "Uçuşumuz hâlâ planlandığı gibi dört buçukta kalkıyor, bu yüzden varış saatinizde bir gecikme yok.",
      },
      {
        en: "However, boarding has moved across the hallway from Gate 12 to Gate 19, and Group One will begin in twenty minutes.",
        breathGroups: [
          "However,",
          "boarding has moved across the hallway",
          "from Gate 12 to Gate 19,",
          "and Group One will begin in twenty minutes.",
        ],
        tr: "Ancak biniş işlemi koridorun karşısındaki 12. Kapıdan 19. Kapıya taşındı ve Birinci Grup yirmi dakika içinde başlayacak.",
      },
    ],
    questionTr: "Minneapolis uçuşuyla ilgili doğru anons bilgisi hangisidir?",
    options: [
      {
        textTr: "Saat değişmedi ama biniş 19. Kapıya taşındı ve Birinci Grup yirmi dakika sonra başlayacak.",
        whyTr:
          "Doğru: “still departing on schedule” ve “moved ... from Gate 12 to Gate 19” bilgisini eksiksiz verir.",
      },
      {
        textTr: "Uçuş yirmi dakika ertelendiği için yolcular 12. Kapıda beklemeye devam etmelidir.",
        whyTr:
          "Gecikme yoktur (“no delay”) ve biniş 12. Kapıdan 19. Kapıya alınmıştır.",
      },
      {
        textTr: "Biniş hemen şimdi 12. Kapıda başladığı için tüm gruplar sıraya girmelidir.",
        whyTr:
          "Hem kapı 19'a taşındı hem de biniş hemen değil yirmi dakika sonra Birinci Grupla başlayacak.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "boarding has moved across the hallway from Gate 12 to Gate 19",
    teacherNoteTr:
      "Havalimanı anonslarında “still on schedule / no delay” ile “moved from X to Y” kalıbını birbirinden ayır.",
  },
  {
    id: "lc-125",
    level: "A2",
    topicTr: "Apartman Bakım Bildirimi",
    skill: "condition-time",
    listeningLensTr:
      "Suyun hangi gün ve saatler arasında kesileceğini, asansörlerin ise etkilenip etkilenmediğini dinle.",
    sentences: [
      {
        en: "Our apartment manager posted a notice in the lobby about routine plumbing work this Wednesday.",
        breathGroups: [
          "Our apartment manager",
          "posted a notice in the lobby",
          "about routine plumbing work",
          "this Wednesday.",
        ],
        tr: "Apartman yöneticimiz bu çarşamba yapılacak rutin tesisat çalışması hakkında lobiye bir duyuru astı.",
      },
      {
        en: "Hot and cold water will be turned off from nine in the morning until noon while crews replace the main valve.",
        breathGroups: [
          "Hot and cold water",
          "will be turned off",
          "from nine in the morning until noon",
          "while crews replace the main valve.",
        ],
        tr: "Ekipler ana vanayı değiştirirken sabah dokuzdan öğlene kadar sıcak ve soğuk su kapalı olacak.",
      },
      {
        en: "Electricity and the elevators will keep running normally, so residents working from home will not lose internet.",
        breathGroups: [
          "Electricity and the elevators",
          "will keep running normally,",
          "so residents working from home",
          "will not lose internet.",
        ],
        tr: "Elektrik ve asansörler normal çalışmaya devam edecek, bu yüzden evden çalışan sakinlerin interneti kesilmeyecek.",
      },
    ],
    questionTr: "Çarşamba sabahı apartmanda ne bekleniyor?",
    options: [
      {
        textTr: "Hem su hem elektrik öğlene kadar kesileceği için evden çalışmak mümkün olmayacak.",
        whyTr:
          "Elektrik kesilmeyecek (“keep running normally”) ve internet çalışmaya devam edecek.",
      },
      {
        textTr: "Ana vana değişirken sabah dokuzdan öğlene kadar su kesilecek ama elektrik ve asansörler çalışacak.",
        whyTr:
          "Doğru: “water will be turned off from nine ... until noon” ve “Electricity and the elevators will keep running normally” ayrıntısını tam yakalar.",
      },
      {
        textTr: "Yalnızca sıcak su bütün gün kapalı kalacak, soğuk su akmaya devam edecek.",
        whyTr:
          "Hem sıcak hem soğuk su (“Hot and cold water”) kesilecek ve süre tüm gün değil sadece öğlene kadar.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "Hot and cold water will be turned off from nine in the morning until noon",
    teacherNoteTr:
      "Bina duyurularında “will be turned off” (kapanacak) ile “will keep running normally” (normal çalışacak) zıtlığını takip et.",
  },
  {
    id: "lc-126",
    level: "A2",
    topicTr: "Araba Paylaşımı ve Trafik",
    skill: "real-cause",
    listeningLensTr:
      "Şoförün otoyoldan çıkmayı neden tercih ettiğini ve bunun varış süresini nasıl etkilediğini yakala.",
    sentences: [
      {
        en: "When my rideshare driver picked me up outside the convention center, the highway looked completely clear.",
        breathGroups: [
          "When my rideshare driver",
          "picked me up",
          "outside the convention center,",
          "the highway looked completely clear.",
        ],
        tr: "Araç şoförüm beni kongre merkezinin dışından aldığında otoyol tamamen açık görünüyordu.",
      },
      {
        en: "Five minutes later, a live traffic alert warned that a stalled truck was blocking two lanes near the bridge.",
        breathGroups: [
          "Five minutes later,",
          "a live traffic alert warned",
          "that a stalled truck",
          "was blocking two lanes near the bridge.",
        ],
        tr: "Beş dakika sonra canlı trafik uyarısı, arızalanmış bir kamyonun köprü yakınında iki şeridi kapattığını bildirdi.",
      },
      {
        en: "He took the riverfront avenue instead, and even with extra traffic lights we still reached the airport early.",
        breathGroups: [
          "He took the riverfront avenue instead,",
          "and even with extra traffic lights",
          "we still reached the airport early.",
        ],
        tr: "Bunun yerine nehir kenarı bulvarına girdi ve fazladan trafik ışıklarına rağmen yine de havalimanına erken vardık.",
      },
    ],
    questionTr: "Şoför neden rota değiştirdi ve sonuç ne oldu?",
    options: [
      {
        textTr: "Kongre merkezi çevresi kapalı olduğu için ara sokağa girdi ve uçağa geç kaldılar.",
        whyTr:
          "Başlangıçta yol açıktı ve havalimanına geç değil erken vardılar (“reached the airport early”).",
      },
      {
        textTr: "Nehir kenarı bulvarı daha kısa olduğu için otoyola hiç girmeden devam etti.",
        whyTr:
          "Rota değişikliği beş dakika sonra gelen arızalı kamyon uyarısı üzerine yapıldı.",
      },
      {
        textTr: "Köprü yakınında arızalı bir kamyon şeritleri kapattığı için nehir bulvarını seçti ve havalimanına erken vardılar.",
        whyTr:
          "Doğru: “stalled truck was blocking two lanes” nedenini ve “reached the airport early” sonucunu tam birleştirir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "a stalled truck was blocking two lanes near the bridge",
    teacherNoteTr:
      "“Even with extra traffic lights, we still...” kalıbı, olası bir dezavantaja rağmen olumlu sonucun korunduğunu gösterir.",
  },

  // ─────────────────────────── B1 (+3 Parça) ───────────────────────────
  {
    id: "lc-127",
    level: "B1",
    topicTr: "Ekip Sabah Toplantısı",
    skill: "real-cause",
    listeningLensTr:
      "Mobil uygulamadaki yavaşlığın nedenini ekibin nerede arayıp gerçekte nerede bulduğuna dikkat et.",
    sentences: [
      {
        en: "During our Monday standup, everyone suspected the new search bar was slowing down the mobile app.",
        breathGroups: [
          "During our Monday standup,",
          "everyone suspected",
          "the new search bar",
          "was slowing down the mobile app.",
        ],
        tr: "Pazartesi kısa ekip toplantımızda herkes yeni arama çubuğunun mobil uygulamayı yavaşlattığından şüphelendi.",
      },
      {
        en: "After running a quick trace, our performance engineer discovered the search code itself ran in under ten milliseconds.",
        breathGroups: [
          "After running a quick trace,",
          "our performance engineer discovered",
          "the search code itself",
          "ran in under ten milliseconds.",
        ],
        tr: "Hızlı bir izleme çalıştırdıktan sonra performans mühendisimiz arama kodunun kendisinin on milisaniyenin altında çalıştığını keşfetti.",
      },
      {
        en: "The real bottleneck was an oversized hero banner image that was downloading fresh every single time a user switched tabs.",
        breathGroups: [
          "The real bottleneck",
          "was an oversized hero banner image",
          "that was downloading fresh",
          "every single time a user switched tabs.",
        ],
        tr: "Asıl darboğaz, kullanıcı her sekme değiştirdiğinde yeniden indirilen aşırı büyük bir kapak görseliydi.",
      },
    ],
    questionTr: "Mobil uygulamadaki yavaşlığın gerçek kaynağı ne çıktı?",
    options: [
      {
        textTr: "Sekme değiştirildikçe yeniden indirilen aşırı büyük kapak görseli.",
        whyTr:
          "Doğru: “The real bottleneck was an oversized hero banner image that was downloading fresh” gerçek sebebi netleştirir.",
      },
      {
        textTr: "Yeni eklenen arama çubuğunun her tuş vuruşunda sunucuyu kilitlemesi.",
        whyTr:
          "Bu sadece ekibin ilk şüphesiydi (“suspected”); arama kodunun 10 ms altında çalıştığı kanıtlandı.",
      },
      {
        textTr: "Kullanıcıların aynı anda çok fazla sekme açıp uygulamayı kapatmaması.",
        whyTr:
          "Sorun kullanıcı davranışı değil, görselin önbelleksiz biçimde tekrar tekrar indirilmesiydi.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "The real bottleneck was an oversized hero banner image that was downloading fresh",
    teacherNoteTr:
      "Teknik toplantılarda “everyone suspected...” yanlış ipucudur; “discovered ... The real bottleneck was...” kesin teşhistir.",
  },
  {
    id: "lc-128",
    level: "B1",
    topicTr: "Ofis Saatleri Görüşmesi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Profesörün öğrencinin makale taslağında neyi beğendiğini ve hangi bölümü değiştirmesini istediğini yakala.",
    sentences: [
      {
        en: "Your research question is genuinely sharp, and the interviews you gathered from local nurses give the paper real depth.",
        breathGroups: [
          "Your research question is genuinely sharp,",
          "and the interviews you gathered",
          "from local nurses",
          "give the paper real depth.",
        ],
        tr: "Araştırma sorun gerçekten keskin ve yerel hemşirelerden topladığın görüşmeler makaleye gerçek bir derinlik katıyor.",
      },
      {
        en: "So please do not start over or throw out any of your field notes before next week's deadline.",
        breathGroups: [
          "So please do not start over",
          "or throw out any of your field notes",
          "before next week's deadline.",
        ],
        tr: "Bu yüzden lütfen gelecek haftaki teslim tarihinden önce baştan başlama ya da saha notlarının hiçbirini atma.",
      },
      {
        en: "Just trim the three-page background summary down to two crisp paragraphs so your own findings take center stage.",
        breathGroups: [
          "Just trim the three-page background summary",
          "down to two crisp paragraphs",
          "so your own findings",
          "take center stage.",
        ],
        tr: "Yalnızca üç sayfalık giriş özetini iki net paragrafa indir ki kendi bulguların sahnenin merkezinde yer alsın.",
      },
    ],
    questionTr: "Profesör öğrenciden makale taslağında nasıl bir düzeltme istiyor?",
    options: [
      {
        textTr: "Hemşire görüşmelerini çıkarıp daha uzun bir literatür taraması eklemesini.",
        whyTr:
          "Tam tersine görüşmeleri övdü ve saha notlarını kesinlikle atmamasını söyledi.",
      },
      {
        textTr: "Araştırma verilerini koruyup yalnızca üç sayfalık arka plan özetini iki paragrafa kısaltmasını.",
        whyTr:
          "Doğru: “do not start over ... Just trim the three-page background summary down to two crisp paragraphs” önerisini birebir verir.",
      },
      {
        textTr: "Teslim tarihini erteleyip daha keskin bir araştırma sorusuyla baştan yazmasını.",
        whyTr:
          "Araştırma sorusunu zaten “genuinely sharp” diye beğendi ve baştan başlamamasını istedi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "trim the three-page background summary down to two crisp paragraphs",
    teacherNoteTr:
      "Geri bildirim konuşmalarında “do not start over ... Just trim ...” ifadesi çekirdeğin sağlam olduğunu, yalnızca hedefli bir sadeleştirme istendiğini gösterir.",
  },
  {
    id: "lc-129",
    level: "B1",
    topicTr: "Bisiklet Kiralama Aboneliği",
    skill: "negation-scope",
    listeningLensTr:
      "Aylık üyeliğin hangi yolculukları kapsadığını ve ne zaman ek ücret çıktığını ayır.",
    sentences: [
      {
        en: "With the city bike-share pass, you can unlock standard pedal bikes for unlimited forty-five-minute rides all month.",
        breathGroups: [
          "With the city bike-share pass,",
          "you can unlock standard pedal bikes",
          "for unlimited forty-five-minute rides",
          "all month.",
        ],
        tr: "Şehir bisiklet paylaşım aboneliğiyle ay boyunca sınırsız sayıda kırk beş dakikalık standart pedallı sürüş açabilirsiniz.",
      },
      {
        en: "As long as you dock the bike before forty-five minutes are up, you never pay a cent beyond the monthly fee.",
        breathGroups: [
          "As long as you dock the bike",
          "before forty-five minutes are up,",
          "you never pay a cent",
          "beyond the monthly fee.",
        ],
        tr: "Bisikleti kırk beş dakika dolmadan istasyona bıraktığınız sürece aylık ücret dışında tek kuruş ödemezsiniz.",
      },
      {
        en: "Electric assist bikes, however, carry a small per-minute surcharge from the moment you pull them out of the rack.",
        breathGroups: [
          "Electric assist bikes, however,",
          "carry a small per-minute surcharge",
          "from the moment you pull them",
          "out of the rack.",
        ],
        tr: "Ancak elektrik destekli bisikletlerde, onları park yerinden çıkardığınız andan itibaren dakika başı küçük bir ek ücret işler.",
      },
    ],
    questionTr: "Şehir bisiklet aboneliği hakkında hangisi doğrudur?",
    options: [
      {
        textTr: "Elektrikli bisikletler de ilk kırk beş dakika boyunca tamamen ücretsizdir.",
        whyTr:
          "Elektrik destekli bisikletlerde çıkarıldığı andan itibaren (“from the moment you pull them out”) dakika başı ek ücret vardır.",
      },
      {
        textTr: "Standart bisikletlerde ayda en fazla kırk beş kez sürüş yapılabilir.",
        whyTr:
          "Sürüş sayısı sınırsızdır (“unlimited”); kırk beş dakika her bir sürüşün tek seferlik süre sınırıdır.",
      },
      {
        textTr: "Standart bisikletler kırk beş dakika içinde bırakılırsa ek ücret çıkmaz ama elektrikli modeller dakika başı ücretlidir.",
        whyTr:
          "Doğru: Hem standart bisiklet kuralını hem “Electric assist bikes, however...” istisnasını tam yakalar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "Electric assist bikes, however, carry a small per-minute surcharge from the moment you pull them out",
    teacherNoteTr:
      "“As long as...” (olduğu sürece) koşulunu “however...” istisnasıyla yan yana okumak tarife sorularında anahtardır.",
  },

  // ─────────────────────────── B2 (+3 Parça) ───────────────────────────
  {
    id: "lc-130",
    level: "B2",
    topicTr: "Gece Uçuşu ve Gürültü Kuralı",
    skill: "contrast",
    listeningLensTr:
      "Yeni gece kuralının hangi uçakları kısıtladığını ve kargo şirketlerinin nasıl tepki verdiğini yakala.",
    sentences: [
      {
        en: "To let nearby neighborhoods sleep through the night, the regional airport proposed restricting jet departures after eleven.",
        breathGroups: [
          "To let nearby neighborhoods",
          "sleep through the night,",
          "the regional airport proposed",
          "restricting jet departures after eleven.",
        ],
        tr: "Yakındaki mahallelerin gece boyu uyuyabilmesi için bölgesel havalimanı saat on birden sonra jet kalkışlarını kısıtlamayı önerdi.",
      },
      {
        en: "Cargo carriers warned that an outright curfew would delay overnight medical shipments across three neighboring states.",
        breathGroups: [
          "Cargo carriers warned",
          "that an outright curfew",
          "would delay overnight medical shipments",
          "across three neighboring states.",
        ],
        tr: "Kargo şirketleri kesin bir gece yasağının komşu üç eyaletteki acil tıbbi gönderileri geciktireceği uyarısında bulundu.",
      },
      {
        en: "The compromise rule allows late flights only for newer, quieter aircraft models while phasing out louder older jets by next winter.",
        breathGroups: [
          "The compromise rule",
          "allows late flights",
          "only for newer, quieter aircraft models",
          "while phasing out louder older jets",
          "by next winter.",
        ],
        tr: "Uzlaşma kuralı geç saat uçuşlarına yalnızca daha yeni ve sessiz uçak modelleri için izin verirken daha gürültülü eski jetleri gelecek kışa kadar kademeli olarak kaldırıyor.",
      },
    ],
    questionTr: "Havalimanının kabul ettiği uzlaşma kuralı ne getiriyor?",
    options: [
      {
        textTr: "Geç saat uçuşlarına yalnızca yeni ve sessiz uçaklar için izin verip gürültülü eski jetleri kademeli olarak kaldırıyor.",
        whyTr:
          "Doğru: “allows late flights only for newer, quieter aircraft models while phasing out louder older jets” kararını tam yansıtır.",
      },
      {
        textTr: "Acil tıbbi kargolar etkilenmesin diye saat on bir sonrası kısıtlama teklifini tamamen rafa kaldırıyor.",
        whyTr:
          "Teklif tamamen iptal edilmedi; uçak modeline dayalı seçici bir uzlaşmaya dönüştürüldü.",
      },
      {
        textTr: "Mahalle sakinlerinin isteği doğrultusunda saat on birden sonra tüm yolcu ve kargo uçuşlarını yasaklıyor.",
        whyTr:
          "Toptan yasak (“outright curfew”) uygulanmadı; sessiz yeni modeller uçmaya devam edebiliyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "allows late flights only for newer, quieter aircraft models while phasing out louder older jets",
    teacherNoteTr:
      "“Proposed ... warned ... The compromise rule” üçlemesi, kamu politikası haberlerinde orta yol çözümünü işaret eder.",
  },
  {
    id: "lc-131",
    level: "B2",
    topicTr: "Güneş Enerjili Otoparklar",
    skill: "real-cause",
    listeningLensTr:
      "Üniversitenin güneş panellerini otoparka kurmasının yalnızca elektrik üretimi dışında hangi pratik avantajı sunduğunu dinle.",
    sentences: [
      {
        en: "When our university installed solar canopies over the commuter parking lots, critics questioned whether the upfront cost made sense.",
        breathGroups: [
          "When our university installed solar canopies",
          "over the commuter parking lots,",
          "critics questioned",
          "whether the upfront cost made sense.",
        ],
        tr: "Üniversitemiz banliyö otoparklarının üzerine güneş enerjili gölgelikler kurduğunda eleştirmenler ilk yatırım maliyetinin mantıklı olup olmadığını sorguladı.",
      },
      {
        en: "Within two summers, the arrays generated nearly a third of the campus daytime electricity without claiming a single acre of green space.",
        breathGroups: [
          "Within two summers,",
          "the arrays generated",
          "nearly a third of the campus daytime electricity",
          "without claiming a single acre of green space.",
        ],
        tr: "İki yaz içinde paneller tek bir dönüm yeşil alan harcamadan kampüsün gündüz elektriğinin neredeyse üçte birini üretti.",
      },
      {
        en: "Equally popular with students was an unexpected bonus: shaded asphalt lowered parking lot surface temperatures by over twenty degrees.",
        breathGroups: [
          "Equally popular with students",
          "was an unexpected bonus:",
          "shaded asphalt lowered",
          "parking lot surface temperatures",
          "by over twenty degrees.",
        ],
        tr: "Öğrenciler arasında en az o kadar sevilen beklenmedik bir artı ise gölgelenen asfaltın otopark yüzey sıcaklığını yirmi dereceden fazla düşürmesi oldu.",
      },
    ],
    questionTr: "Kampüsteki güneş enerjili otopark gölgelikleriyle ilgili doğru değerlendirme hangisidir?",
    options: [
      {
        textTr: "Yeşil alanların bir kısmını kaplasa da kampüsün gece elektriğinin tamamını karşıladı.",
        whyTr:
          "Hiç yeşil alan harcanmadı (“without claiming a single acre”) ve gündüz elektriğinin yaklaşık üçte birini üretti.",
      },
      {
        textTr: "Yeşil alan harcamadan önemli ölçüde gündüz elektriği üretti ve otoparkı belirgin biçimde serinletti.",
        whyTr:
          "Doğru: “nearly a third of the campus daytime electricity” ve “lowered parking lot surface temperatures” kazanımlarını birlikte verir.",
      },
      {
        textTr: "İlk maliyet çok yüksek kaldığı için proje iki yaz sonra öğrencilerden olumsuz tepki aldı.",
        whyTr:
          "Eleştiri projenin başındaydı; iki yaz sonunda gölgelikler öğrenciler arasında çok sevildi (“Equally popular”).",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "shaded asphalt lowered parking lot surface temperatures by over twenty degrees",
    teacherNoteTr:
      "“Equally popular ... was an unexpected bonus” ifadesi, ana hedefin yanında ortaya çıkan ikinci büyük faydayı vurgular.",
  },
  {
    id: "lc-132",
    level: "B2",
    topicTr: "Uzaktan Mülakat Deneyimi",
    skill: "speaker-attitude",
    listeningLensTr:
      "İşe alım yöneticisinin canlı kodlama yerine neden kısa ev ödevi ve sohbet modelini tercih ettiğini yakala.",
    sentences: [
      {
        en: "For years our engineering interviews relied on whiteboard puzzles solved under a strict forty-minute timer.",
        breathGroups: [
          "For years",
          "our engineering interviews relied on",
          "whiteboard puzzles",
          "solved under a strict forty-minute timer.",
        ],
        tr: "Yıllarca mühendislik mülakatlarımız sıkı bir kırk dakikalık sayaç altında çözülen beyaz tahta bulmacalarına dayandı.",
      },
      {
        en: "We noticed we were filtering out thoughtful builders who simply froze when three strangers watched them type.",
        breathGroups: [
          "We noticed we were filtering out",
          "thoughtful builders",
          "who simply froze",
          "when three strangers watched them type.",
        ],
        tr: "Üç yabancı yazı yazmalarını izlerken yalnızca donup kalan düşünceli geliştiricileri elediğimizi fark ettik.",
      },
      {
        en: "Now candidates review a realistic snippet at their own pace and walk us through their trade-offs in a calm thirty-minute conversation.",
        breathGroups: [
          "Now candidates review a realistic snippet",
          "at their own pace",
          "and walk us through their trade-offs",
          "in a calm thirty-minute conversation.",
        ],
        tr: "Artık adaylar kendi hızlarında gerçekçi bir kod parçasını inceliyor ve sakin bir otuz dakikalık sohbette yaptıkları tercihleri bize anlatıyor.",
      },
    ],
    questionTr: "Şirket mülakat formatını neden değiştirdi?",
    options: [
      {
        textTr: "Kırk dakikalık oturumlar yönetici ekibe fazla zaman kaybettirdiği için süreci on dakikaya indirmek amacıyla.",
        whyTr:
          "Değişikliğin nedeni yöneticilerin zamanı değil, yetenekli adayların izlenme baskısıyla elenmesiydi.",
      },
      {
        textTr: "Adayların teknik becerisini ölçmeyi bırakıp yalnızca kişilik uyumuna odaklanmak için.",
        whyTr:
          "Teknik değerlendirme bırakılmadı; gerçekçi bir kod parçası ve mühendislik tercihleri (“trade-offs”) üzerinden ölçülüyor.",
      },
      {
        textTr: "Gözlem baskısı yüzünden iyi geliştiricileri elemeyi önleyip adayların gerçek karar süreçlerini sakin bir ortamda görmek için.",
        whyTr:
          "Doğru: “filtering out thoughtful builders who simply froze” tespitini ve yeni yöntemin amacını tam yansıtır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "filtering out thoughtful builders who simply froze when three strangers watched them type",
    teacherNoteTr:
      "“For years ... We noticed ... Now” zaman akışı, eski alışkanlığın neden terk edildiğini adım adım anlatır.",
  },

  // ─────────────────────────── C1 (+3 Parça) ───────────────────────────
  {
    id: "lc-133",
    level: "C1",
    topicTr: "Açık Ofis ve İş Birliği Yanılgısı",
    skill: "real-cause",
    listeningLensTr:
      "Duvarları kaldırmanın yüz yüze iletişimi artırıp artırmadığını ve gerçekte neye yol açtığını dinle.",
    sentences: [
      {
        en: "Corporate architects long championed open floor plans on the assumption that removing walls would spark spontaneous collaboration.",
        breathGroups: [
          "Corporate architects",
          "long championed open floor plans",
          "on the assumption that removing walls",
          "would spark spontaneous collaboration.",
        ],
        tr: "Kurumsal mimarlar, duvarları kaldırmanın kendiliğinden iş birliğini tetikleyeceği varsayımıyla uzun süre açık ofis planlarını savundu.",
      },
      {
        en: "Yet field studies tracking badge sensors after major office redesigns found face-to-face interaction actually plunged by roughly seventy percent.",
        breathGroups: [
          "Yet field studies",
          "tracking badge sensors",
          "after major office redesigns",
          "found face-to-face interaction",
          "actually plunged by roughly seventy percent.",
        ],
        tr: "Bununla birlikte büyük ofis yenilemelerinin ardından yaka kartı sensörlerini izleyen saha çalışmaları, yüz yüze etkileşimin aslında yaklaşık yüzde yetmiş düştüğünü buldu.",
      },
      {
        en: "Exposed on all sides, employees instinctively put on noise-canceling headphones and retreated into instant messaging to guard their focus.",
        breathGroups: [
          "Exposed on all sides,",
          "employees instinctively put on",
          "noise-canceling headphones",
          "and retreated into instant messaging",
          "to guard their focus.",
        ],
        tr: "Her yönden görünür kalan çalışanlar içgüdüsel olarak gürültü engelleyici kulaklık taktı ve odaklarını korumak için anlık mesajlaşmaya çekildi.",
      },
    ],
    questionTr: "Saha çalışmalarına göre açık ofis tasarımının beklenmedik sonucu ne oldu?",
    options: [
      {
        textTr: "Çalışanlar odaklarını korumak için kulaklık takıp dijital mesajlaşmaya yönelince yüz yüze iletişim sert biçimde düştü.",
        whyTr:
          "Doğru: “face-to-face interaction actually plunged” bulgusunu ve “retreated into instant messaging to guard their focus” mekanizmasını birebir verir.",
      },
      {
        textTr: "Duvarlar kalkınca ekip içi sohbetler yüzde yetmiş arttı ancak anlık mesajlaşma tamamen bitti.",
        whyTr:
          "Yüzde yetmiş artış değil düşüş (“plunged”) yaşandı ve mesajlaşma bitmek yerine arttı.",
      },
      {
        textTr: "Yaka kartı sensörleri çalışanları rahatsız ettiği için kimse ofise gelmek istemedi.",
        whyTr:
          "Çalışanların çekilme nedeni sensörler değil, açık mekânda her yönden maruz kalıp odaklarını koruma ihtiyacıydı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "face-to-face interaction actually plunged by roughly seventy percent",
    teacherNoteTr:
      "C1 akademik metinlerde “on the assumption that ... Yet field studies found ...” yapısı teorik beklentinin ampirik veriyle çürütülmesidir.",
  },
  {
    id: "lc-134",
    level: "C1",
    topicTr: "Algoritmik Fiyatlandırma Eleştirisi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının dinamik fiyatlandırmayı toptan mı reddettiğini yoksa belirli bir şeffaflık sınırı mı çizdiğini yakala.",
    sentences: [
      {
        en: "Dynamic pricing makes intuitive sense in industries with fixed capacity, such as airlines filling empty seats before takeoff.",
        breathGroups: [
          "Dynamic pricing makes intuitive sense",
          "in industries with fixed capacity,",
          "such as airlines",
          "filling empty seats before takeoff.",
        ],
        tr: "Dinamik fiyatlandırma, kalkış öncesi boş koltukları dolduran hava yolları gibi sabit kapasiteli sektörlerde sezgisel olarak mantıklıdır.",
      },
      {
        en: "What unsettles consumer advocates is the quiet expansion of personalized algorithms into everyday grocery and pharmacy shelves.",
        breathGroups: [
          "What unsettles consumer advocates",
          "is the quiet expansion",
          "of personalized algorithms",
          "into everyday grocery and pharmacy shelves.",
        ],
        tr: "Tüketici savunucularını huzursuz eden şey, kişiselleştirilmiş algoritmaların sessizce günlük market ve eczane raflarına yayılmasıdır.",
      },
      {
        en: "Without clear disclosure of how individual prices are calculated, shoppers lose the basic benchmark needed to judge whether a deal is fair.",
        breathGroups: [
          "Without clear disclosure",
          "of how individual prices are calculated,",
          "shoppers lose the basic benchmark",
          "needed to judge whether a deal is fair.",
        ],
        tr: "Bireysel fiyatların nasıl hesaplandığı açıkça bildirilmeden tüketiciler bir fiyatın adil olup olmadığını yargılamak için gereken temel kıstası kaybeder.",
      },
    ],
    questionTr: "Konuşmacının dinamik fiyatlandırmayla ilgili temel çekincesi nedir?",
    options: [
      {
        textTr: "Hava yollarının boş koltukları kalkıştan önce indirimle satmasının rekabeti bozması.",
        whyTr:
          "Tam tersine konuşmacı hava yollarındaki uygulamayı “makes intuitive sense” diyerek mantıklı buldu.",
      },
      {
        textTr: "Kişiye özel algoritmaların şeffaflık olmadan günlük temel ihtiyaç ürünlerine yayılıp adil fiyat ölçütünü silmesi.",
        whyTr:
          "Doğru: “quiet expansion of personalized algorithms into everyday grocery and pharmacy shelves” ve “Without clear disclosure ... lose the basic benchmark” eleştirisini tam yakalar.",
      },
      {
        textTr: "Marketlerin ve eczanelerin dijital etiket kullanacak teknik altyapıya henüz sahip olmaması.",
        whyTr:
          "Teknik yetersizlikten değil, şeffaf olmayan kişiselleştirilmiş fiyatlamanın tüketici güvenini aşındırmasından söz edildi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "Without clear disclosure of how individual prices are calculated, shoppers lose the basic benchmark",
    teacherNoteTr:
      "C1 analizlerde Wh-cleft (“What unsettles ... is ...”) cümlesi yazarın asıl eleştiri odağını doğrudan gösterir.",
  },
  {
    id: "lc-135",
    level: "C1",
    topicTr: "Müze İade Tartışması",
    skill: "contrast",
    listeningLensTr:
      "Geleneksel hukuki savunmayla son yıllarda hızlanan kurumsal uygulama arasındaki kaymayı yakala.",
    sentences: [
      {
        en: "For decades, major encyclopedic museums insisted that returning disputed artifacts would empty their galleries and scatter scholarship.",
        breathGroups: [
          "For decades,",
          "major encyclopedic museums insisted",
          "that returning disputed artifacts",
          "would empty their galleries",
          "and scatter scholarship.",
        ],
        tr: "On yıllarca büyük ansiklopedik müzeler, tartışmalı eserleri iade etmenin galerilerini boşaltacağı ve bilimsel çalışmayı dağıtacağı konusunda ısrar etti.",
      },
      {
        en: "In practice, recent joint stewardship agreements have done neither, pairing formal restitution with rotating international loans and shared conservation labs.",
        breathGroups: [
          "In practice,",
          "recent joint stewardship agreements",
          "have done neither,",
          "pairing formal restitution",
          "with rotating international loans",
          "and shared conservation labs.",
        ],
        tr: "Uygulamada ise son dönemdeki ortak koruma anlaşmaları ikisine de yol açmadı; resmî iadeyi dönüşümlü uluslararası ödünçlerle ve ortak restorasyon laboratuvarlarıyla birleştirdi.",
      },
      {
        en: "Curators increasingly view provenance transparency not as a threat to collections, but as the foundation of public trust.",
        breathGroups: [
          "Curators increasingly view",
          "provenance transparency",
          "not as a threat to collections,",
          "but as the foundation of public trust.",
        ],
        tr: "Küratörler köken şeffaflığını giderek koleksiyonlara yönelik bir tehdit olarak değil, kamu güveninin temeli olarak görüyor.",
      },
    ],
    questionTr: "Parçaya göre son yıllardaki ortak koruma anlaşmaları neyi göstermiştir?",
    options: [
      {
        textTr: "Büyük müzelerin korktuğu gibi galerilerin hızla boşalıp akademik araştırmaların aksadığını.",
        whyTr:
          "“have done neither” ifadesi bu iki korkunun da gerçekleşmediğini kesin biçimde söyler.",
      },
      {
        textTr: "Küratörlerin eser kökenini gizli tutarak uluslararası ödünç programlarını durdurduğunu.",
        whyTr:
          "Tam tersine köken şeffaflığı (“provenance transparency”) ve dönüşümlü uluslararası ödünçler teşvik ediliyor.",
      },
      {
        textTr: "Resmî iade ile ortak araştırma ve dönüşümlü sergilemenin bir arada yürüyüp kamu güvenini güçlendirdiğini.",
        whyTr:
          "Doğru: “pairing formal restitution with rotating international loans” ve “foundation of public trust” sentezini tam verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "view provenance transparency not as a threat to collections, but as the foundation of public trust",
    teacherNoteTr:
      "“Not as X, but as Y” paralel kalıbı, konuşmacının eski bakışı reddedip yeni çerçeveyi nereye kurduğunu gösterir.",
  },

  // ─────────────────────────── C2 (+3 Parça) ───────────────────────────
  {
    id: "lc-136",
    level: "C2",
    topicTr: "Ölçüm Paradoksu (Goodhart Yasası)",
    skill: "speaker-attitude",
    listeningLensTr:
      "İyi niyetli bir performans göstergesinin neden hedefe dönüştüğü anda kendi amacını baltaladığını yakala.",
    sentences: [
      {
        en: "Hospital administrators initially adopted average emergency-room wait time as a clean proxy for patient care quality.",
        breathGroups: [
          "Hospital administrators initially adopted",
          "average emergency-room wait time",
          "as a clean proxy",
          "for patient care quality.",
        ],
        tr: "Hastane yöneticileri başlangıçta acil servis ortalama bekleme süresini hasta bakım kalitesi için temiz bir gösterge olarak benimsedi.",
      },
      {
        en: "No sooner were department bonuses tied directly to that single number than subtle gaming began to distort triage priorities.",
        breathGroups: [
          "No sooner were department bonuses",
          "tied directly to that single number",
          "than subtle gaming began",
          "to distort triage priorities.",
        ],
        tr: "Bölüm primleri doğrudan o tek sayıya bağlanır bağlanmaz ince manipülasyonlar önceliklendirme düzenini çarpıtmaya başladı.",
      },
      {
        en: "A metric works best as a quiet diagnostic compass; the moment it becomes a high-stakes target, organizations optimize the dashboard rather than the outcome.",
        breathGroups: [
          "A metric works best",
          "as a quiet diagnostic compass;",
          "the moment it becomes a high-stakes target,",
          "organizations optimize the dashboard",
          "rather than the outcome.",
        ],
        tr: "Bir ölçüt en iyi sessiz bir tanı pusulası olarak işler; yüksek getirili bir hedefe dönüştüğü anda kurumlar gerçek sonucu değil gösterge panelini iyileştirir.",
      },
    ],
    questionTr: "Konuşmacının acil servis örneği üzerinden vurguladığı temel paradoks nedir?",
    options: [
      {
        textTr: "Bir gösterge doğrudan ödüle bağlandığında kurumlar asıl kalite yerine yalnızca sayısal tabloyu parlatmaya yönelir.",
        whyTr:
          "Doğru: “the moment it becomes a high-stakes target, organizations optimize the dashboard rather than the outcome” özünü birebir yakalar.",
      },
      {
        textTr: "Hastanelerde bekleme sürelerini ölçmek teknik olarak imkânsız olduğu için hiçbir veri toplanmamalıdır.",
        whyTr:
          "Veri toplamaya karşı çıkmıyor; ölçütün tanı pusulası (“diagnostic compass”) olarak faydalı olduğunu söylüyor.",
      },
      {
        textTr: "Bölüm primleri artırıldığında hem bekleme süreleri kısalmış hem de önceliklendirme kalitesi kusursuzlaşmıştır.",
        whyTr:
          "Tam tersine tek sayıya bağlı primler öncelik sıralamasını çarpıtmıştır (“distort triage priorities”).",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "organizations optimize the dashboard rather than the outcome",
    teacherNoteTr:
      "C2 metinlerinde “No sooner ... than ...” devrik yapısı, bir politikanın anında doğurduğu istenmeyen yan etkiyi keskinleştirir.",
  },
  {
    id: "lc-137",
    level: "C2",
    topicTr: "Sürdürülebilir Şehir ve Sürtünme",
    skill: "contrast",
    listeningLensTr:
      "Mükemmel kolaylık ile toplumsal bağ arasında konuşmacının kurduğu incelikli gerilimi yakala.",
    sentences: [
      {
        en: "Every wave of consumer software promises to strip the last trace of friction out of daily errands, from groceries to parking.",
        breathGroups: [
          "Every wave of consumer software",
          "promises to strip",
          "the last trace of friction",
          "out of daily errands,",
          "from groceries to parking.",
        ],
        tr: "Her yeni tüketici yazılımı dalgası, marketten otoparka kadar günlük işlerdeki son pürüz kırıntısını bile ortadan kaldırma vaadiyle geliyor.",
      },
      {
        en: "Rarely do we pause to notice how much casual civic life depended on those small, unscripted pauses in line or at the counter.",
        breathGroups: [
          "Rarely do we pause to notice",
          "how much casual civic life depended on",
          "those small, unscripted pauses",
          "in line or at the counter.",
        ],
        tr: "Sırada ya da kasada yaşanan o küçük, plansız duraksamalara gündelik toplumsal yaşamın ne kadar bağlı olduğunu nadiren durup fark ediyoruz.",
      },
      {
        en: "Efficiency is an undeniable blessing when you are rushing home in the rain, yet a city engineered for zero encounters risks feeling strangely hollow.",
        breathGroups: [
          "Efficiency is an undeniable blessing",
          "when you are rushing home in the rain,",
          "yet a city engineered for zero encounters",
          "risks feeling strangely hollow.",
        ],
        tr: "Yağmurda eve yetişmeye çalışırken verimlilik yadsınamaz bir nimettir; ancak sıfır karşılaşma için tasarlanmış bir şehir tuhaf biçimde içi boş hissettirme riski taşır.",
      },
    ],
    questionTr: "Konuşmacı günlük hayattaki dijital kolaylıklar hakkında ne ima ediyor?",
    options: [
      {
        textTr: "Dijital kolaylıkların hiçbir gerçek faydası olmadığı için tüm günlük işlerin eski yavaş düzenine dönmesi gerektiğini.",
        whyTr:
          "Verimliliği reddetmiyor; aksine “undeniable blessing” (yadsınamaz nimet) diyerek değerini kabul ediyor.",
      },
      {
        textTr: "Verimlilik zaman kazandırsa da tüm küçük karşılaşmaları yok etmek şehir yaşamının insani sıcaklığını aşındırabilir.",
        whyTr:
          "Doğru: “undeniable blessing ... yet a city engineered for zero encounters risks feeling strangely hollow” dengesini tam yansıtır.",
      },
      {
        textTr: "Yazılımların otopark ve market alışverişini yeterince hızlandıramadığı için şehirlerin hâlâ çok yorucu olduğunu.",
        whyTr:
          "Eleştiri hızın yetersizliğine değil, sıfır sürtünme uğruna tesadüfi insan temaslarının silinmesine yöneliktir.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "a city engineered for zero encounters risks feeling strangely hollow",
    teacherNoteTr:
      "C2 denemelerinde “X is an undeniable blessing, yet ... risks ...” kalıbı, tek taraflı ret yerine derin bir kültürel denge kurar.",
  },
  {
    id: "lc-138",
    level: "C2",
    topicTr: "Çeviri ve Sadakat",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının kelimesi kelimesine sadık bir çeviriyi neden aslında aslına ihanet olarak gördüğünü dinle.",
    sentences: [
      {
        en: "Readers unfamiliar with literary translation often equate faithfulness with preserving every metaphor and clause boundary word for word.",
        breathGroups: [
          "Readers unfamiliar with literary translation",
          "often equate faithfulness",
          "with preserving every metaphor",
          "and clause boundary word for word.",
        ],
        tr: "Edebi çeviriye yabancı okurlar sadakati çoğu zaman her metaforu ve cümlecik sınırını kelimesi kelimesine korumakla eş tutar.",
      },
      {
        en: "Yet a sentence that glides effortlessly in its original tongue can turn stiff and pedantic when marched mechanically into English syntax.",
        breathGroups: [
          "Yet a sentence",
          "that glides effortlessly in its original tongue",
          "can turn stiff and pedantic",
          "when marched mechanically",
          "into English syntax.",
        ],
        tr: "Oysa özgün dilinde zahmetsizce süzülen bir cümle, İngilizce sözdizimine mekanik biçimde aktarıldığında kaskatı ve ukala bir tona bürünebilir.",
      },
      {
        en: "True fidelity sometimes demands departing from the surface wording so the translated page carries the same pulse and wit the author actually intended.",
        breathGroups: [
          "True fidelity sometimes demands",
          "departing from the surface wording",
          "so the translated page carries",
          "the same pulse and wit",
          "the author actually intended.",
        ],
        tr: "Gerçek sadakat, çevrilen sayfanın yazarın aslında hedeflediği aynı nabzı ve inceliği taşıyabilmesi için bazen yüzeydeki sözcüklerden ayrılmayı gerektirir.",
      },
    ],
    questionTr: "Konuşmacıya göre gerçek anlamda sadık bir edebi çeviri ne gerektirir?",
    options: [
      {
        textTr: "Yazarın cümle uzunluğunu ve her bir metaforunu İngilizce sözdiziminde birebir korumayı.",
        whyTr:
          "Bu, çeviriye yabancı okurların yanılgısı olarak sunuluyor ve mekanik kaskatı metin ürettiği söyleniyor.",
      },
      {
        textTr: "Özgün metnin niyetini bir kenara bırakıp metni tamamen çağdaş bir özet hâlinde yeniden yazmayı.",
        whyTr:
          "Amaç yazarın niyetini bırakmak değil, tam tersine yazarın hedeflediği nabız ve inceliği (“pulse and wit”) yaşatmaktır.",
      },
      {
        textTr: "Metnin ritmini ve yazarın tonunu koruyabilmek için gerektiğinde kelimesi kelimesine karşılıklardan bilinçli biçimde ayrılmayı.",
        whyTr:
          "Doğru: “demands departing from the surface wording so the translated page carries the same pulse and wit” tezini birebir verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "demands departing from the surface wording so the translated page carries the same pulse and wit",
    teacherNoteTr:
      "C2 tartışma parçalarında “often equate X with Y. Yet ... True X demands ...” kalıbı yaygın tanımı tersine çevirip derin tanımı kurar.",
  },
  // ─────────────────────── T-27 Çeşitlilik Genişlemesi (+24 Parça · A1–C2) ───────────────────────
  // A1 (+4 · correctIndex: 0, 1, 2, 2 → A1 [9, 9, 9])
  {
    id: "lc-139",
    level: "A1",
    topicTr: "Çamaşırhane Kartı",
    skill: "precision-detail",
    listeningLensTr:
      "Konuşmacının bozuk parayı neden kullanamadığını ve kurutma makinesini nasıl çalıştırdığını yakala.",
    sentences: [
      {
        en: "I brought a roll of quarters to the neighborhood laundromat on Sunday morning.",
        breathGroups: [
          "I brought a roll of quarters",
          "to the neighborhood laundromat",
          "on Sunday morning.",
        ],
        tr: "Pazar sabahı mahalledeki çamaşırhaneye bir rulo çeyreklik getirdim.",
      },
      {
        en: "The washers still take coins, so I started my laundry right away.",
        breathGroups: [
          "The washers still take coins,",
          "so I started my laundry",
          "right away.",
        ],
        tr: "Çamaşır makineleri hâlâ bozuk para kabul ediyor, o yüzden yıkamayı hemen başlattım.",
      },
      {
        en: "However, the new dryers only accept a tap card, so I loaded five dollars at the wall kiosk.",
        breathGroups: [
          "However, the new dryers",
          "only accept a tap card,",
          "so I loaded five dollars",
          "at the wall kiosk.",
        ],
        tr: "Ancak yeni kurutma makineleri yalnızca temassız kart kabul ediyor, bu yüzden duvardaki cihazdan beş dolar yükledim.",
      },
    ],
    questionTr: "Konuşmacı kurutma makinesi için nasıl ödeme yaptı?",
    options: [
      {
        textTr: "Duvardaki cihazdan beş dolar yüklediği temassız kartla ödedi.",
        whyTr:
          "Doğru: “only accept a tap card, so I loaded five dollars at the wall kiosk” ifadesi tam bunu söylüyor.",
      },
      {
        textTr: "Evden getirdiği çeyrekliklerle hem yıkamayı hem kurutmayı ödedi.",
        whyTr:
          "Çeyreklikler yalnızca yıkama makinelerinde çalıştı; yeni kurutma makineleri bozuk para almıyor.",
      },
      {
        textTr: "Kurutma makineleri bozuk olduğu için ıslak çamaşırları eve götürdü.",
        whyTr:
          "Makineler bozuk değil, yalnızca ödeme yöntemi kartlı sisteme geçmiş.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "the new dryers only accept a tap card, so I loaded five dollars at the wall kiosk",
    teacherNoteTr:
      "Günlük ABD hayatında “a roll of quarters” (bir rulo 25 sent) ve “tap card” (temassız kart) çok sık duyulan ifadelerdir.",
  },
  {
    id: "lc-140",
    level: "A1",
    topicTr: "Bisiklet Lastiği Şişirme",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının yeni pompa almaktan neden vazgeçtiğini ve lastiği nerede şişirdiğini dinle.",
    sentences: [
      {
        en: "My front bike tire felt soft before my ride around the lake.",
        breathGroups: [
          "My front bike tire felt soft",
          "before my ride",
          "around the lake.",
        ],
        tr: "Göl çevresindeki sürüşümden önce bisikletimin ön lastiği inik hissediliyordu.",
      },
      {
        en: "I almost walked to the hardware store to buy a small hand pump.",
        breathGroups: [
          "I almost walked",
          "to the hardware store",
          "to buy a small hand pump.",
        ],
        tr: "Küçük bir el pompası almak için neredeyse hırdavatçıya yürüyordum.",
      },
      {
        en: "Then I spotted a free repair stand with an air pump right beside the park entrance.",
        breathGroups: [
          "Then I spotted",
          "a free repair stand",
          "with an air pump",
          "right beside the park entrance.",
        ],
        tr: "Sonra tam park girişinin yanında hava pompalı ücretsiz bir tamir standı gördüm.",
      },
    ],
    questionTr: "Konuşmacı inik lastik sorununu nasıl çözdü?",
    options: [
      {
        textTr: "Yakındaki hırdavatçıdan küçük bir el pompası satın aldı.",
        whyTr:
          "“I almost walked to the hardware store” (neredeyse gidiyordum) kalıbı bu eylemin gerçekleşmediğini gösterir.",
      },
      {
        textTr: "Park girişinin yanındaki ücretsiz tamir standının pompasını kullandı.",
        whyTr:
          "Doğru: “spotted a free repair stand with an air pump right beside the park entrance” çözümü veriyor.",
      },
      {
        textTr: "Lastik inik olduğu için göl çevresindeki sürüşünü yarına erteledi.",
        whyTr:
          "Sürüşün ertelendiğinden hiç söz edilmiyor; tam tersine ücretsiz pompa bulup sorunu çözdü.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "a free repair stand with an air pump right beside the park entrance",
    teacherNoteTr:
      "“I almost + geçmiş zaman” kalıbı, neredeyse yapılacakken son anda vazgeçilen planları anlatır.",
  },
  {
    id: "lc-141",
    level: "A1",
    topicTr: "Diş Temizliği Hatırlatması",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının randevu gününü nasıl fark ettiğini ve kliniğe ne zaman gideceğini dinle.",
    sentences: [
      {
        en: "I thought my dental cleaning was on Tuesday afternoon after work.",
        breathGroups: [
          "I thought my dental cleaning",
          "was on Tuesday afternoon",
          "after work.",
        ],
        tr: "Diş temizliğimin salı öğleden sonra işten sonra olduğunu sanıyordum.",
      },
      {
        en: "This morning a reminder text from the clinic popped up on my screen.",
        breathGroups: [
          "This morning",
          "a reminder text from the clinic",
          "popped up on my screen.",
        ],
        tr: "Bu sabah klinikten gelen bir hatırlatma mesajı ekranımda belirdi.",
      },
      {
        en: "It actually says Thursday at nine in the morning, so I asked my boss for a late start.",
        breathGroups: [
          "It actually says Thursday",
          "at nine in the morning,",
          "so I asked my boss",
          "for a late start.",
        ],
        tr: "Aslında perşembe sabah saat dokuz yazıyor, ben de patronumdan işe geç başlamak için izin istedim.",
      },
    ],
    questionTr: "Konuşmacı patronundan neden işe geç başlama izni istedi?",
    options: [
      {
        textTr: "Klinik salı öğleden sonraki randevuyu son dakikada iptal ettiği için.",
        whyTr:
          "Randevu iptal edilmedi; konuşmacı zaten günü yanlış hatırlıyormuş.",
      },
      {
        textTr: "İş çıkışı yoğun trafikte kliniğe yetişemeyeceğini düşündüğü için.",
        whyTr:
          "Randevu iş çıkışı değil, sabah saat dokuzda olduğu için işe geç başlamak istiyor.",
      },
      {
        textTr: "Hatırlatma mesajında randevunun perşembe sabah dokuzda olduğu yazdığı için.",
        whyTr:
          "Doğru: “It actually says Thursday at nine in the morning” ifadesi gerçek nedeni verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "It actually says Thursday at nine in the morning",
    teacherNoteTr:
      "“I thought ...” yanlış sanıyı, “It actually says ...” ise belgedeki veya mesajdaki gerçek bilgiyi düzeltir.",
  },
  {
    id: "lc-142",
    level: "A1",
    topicTr: "Kargo Dolabı Kodu",
    skill: "precision-detail",
    listeningLensTr:
      "Paketin nereye bırakıldığını ve konuşmacının onu kaç gün içinde alması gerektiğini yakala.",
    sentences: [
      {
        en: "My new running shoes arrived while I was still at the office.",
        breathGroups: [
          "My new running shoes arrived",
          "while I was still",
          "at the office.",
        ],
        tr: "Yeni koşu ayakkabılarım ben hâlâ ofisteyken geldi.",
      },
      {
        en: "Instead of leaving the box by my door, the driver put it inside Locker Fourteen in the lobby.",
        breathGroups: [
          "Instead of leaving the box",
          "by my door,",
          "the driver put it",
          "inside Locker Fourteen in the lobby.",
        ],
        tr: "Sürücü kutuyu kapımın önüne bırakmak yerine lobideki on dört numaralı dolaba koydu.",
      },
      {
        en: "My pickup code expires in three days, so I will grab it right after dinner tonight.",
        breathGroups: [
          "My pickup code expires",
          "in three days,",
          "so I will grab it",
          "right after dinner tonight.",
        ],
        tr: "Teslim alma kodumun süresi üç gün içinde doluyor, bu yüzden bu akşam yemekten hemen sonra alacağım.",
      },
    ],
    questionTr: "Konuşmacının yeni ayakkabıları şu an nerede bekliyor?",
    options: [
      {
        textTr: "Kurye tarafından apartman dairesinin kapı önüne bırakılmış durumda.",
        whyTr:
          "“Instead of leaving the box by my door” (kapımın önüne bırakmak yerine) bu seçeneği eler.",
      },
      {
        textTr: "Teslim kodu dolduğu için yerel kargo şubesine geri gönderilmiş.",
        whyTr:
          "Kod henüz dolmadı; üç gün daha geçerli ve konuşmacı bu akşam alacak.",
      },
      {
        textTr: "Apartman lobisindeki on dört numaralı kargo dolabının içinde.",
        whyTr:
          "Doğru: “put it inside Locker Fourteen in the lobby” paketin tam yerini bildirir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "the driver put it inside Locker Fourteen in the lobby",
    teacherNoteTr:
      "ABD apartmanlarında çok yaygın olan “package locker” ve “pickup code expires in...” ifadeleri günlük yaşamda kritik detaylardır.",
  },
  // A2 (+4 · correctIndex: 0, 0, 1, 2 → A2 [9, 9, 9])
  {
    id: "lc-143",
    level: "A2",
    topicTr: "Belediye Havuzu Üyeliği",
    skill: "precision-detail",
    listeningLensTr:
      "Yarı fiyat indiriminden yararlanmak için hangi saatlerin ve hangi belgenin gerektiğini dinle.",
    sentences: [
      {
        en: "Our city recreation center reopened its indoor lap pool after winter repairs.",
        breathGroups: [
          "Our city recreation center",
          "reopened its indoor lap pool",
          "after winter repairs.",
        ],
        tr: "Belediye spor merkezimiz kış bakımının ardından kapalı yüzme havuzunu yeniden açtı.",
      },
      {
        en: "Weekend passes cost full price for everyone, no matter where you live.",
        breathGroups: [
          "Weekend passes cost full price",
          "for everyone,",
          "no matter where you live.",
        ],
        tr: "Hafta sonu girişleri, nerede yaşadığınızdan bağımsız olarak herkes için tam ücretli.",
      },
      {
        en: "However, weekday morning swims are half off for local residents who show a recent utility bill.",
        breathGroups: [
          "However, weekday morning swims",
          "are half off for local residents",
          "who show a recent utility bill.",
        ],
        tr: "Ancak hafta içi sabah yüzmeleri, güncel bir fatura gösteren ilçe sakinleri için yarı fiyatına.",
      },
    ],
    questionTr: "Yüzme havuzunda yarı fiyat indirimini kimler alabiliyor?",
    options: [
      {
        textTr: "Güncel bir fatura gösterip hafta içi sabah gelen ilçe sakinleri.",
        whyTr:
          "Doğru: “weekday morning swims are half off for local residents who show a recent utility bill” koşulunu tam karşılar.",
      },
      {
        textTr: "Kış bakımından önce üyeliği bulunan tüm hafta sonu ziyaretçileri.",
        whyTr:
          "Hafta sonu girişlerinin herkes için tam ücretli olduğu açıkça belirtildi.",
      },
      {
        textTr: "Yalnızca kimlik kartını gösterip akşam seansına katılan öğrenciler.",
        whyTr:
          "Öğrencilerden veya akşam seansından söz edilmiyor; koşul güncel fatura ve hafta içi sabah seansı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "weekday morning swims are half off for local residents who show a recent utility bill",
    teacherNoteTr:
      "ABD’de yerel indirimlerde adres kanıtı için “a recent utility bill” (elektrik, su veya doğalgaz faturası) kalıbı çok yaygın kullanılır.",
  },
  {
    id: "lc-144",
    level: "A2",
    topicTr: "Yolda Patlayan Lastik",
    skill: "real-cause",
    listeningLensTr:
      "Sürücünün benzin istasyonuna çekmesinin asıl sebebini ve sorunun ne olmadığını yakala.",
    sentences: [
      {
        en: "Halfway down the highway, I heard a steady thumping sound near the back of my car.",
        breathGroups: [
          "Halfway down the highway,",
          "I heard a steady thumping sound",
          "near the back of my car.",
        ],
        tr: "Otoyolun yarısında arabamın arka tarafında düzenli bir takırtı sesi duydum.",
      },
      {
        en: "At first I worried the engine was overheating, because the dashboard warning light blinked on.",
        breathGroups: [
          "At first I worried",
          "the engine was overheating,",
          "because the dashboard warning light",
          "blinked on.",
        ],
        tr: "Gösterge panelindeki uyarı ışığı yanıp sönünce başta motorun hararet yaptığından endişelendim.",
      },
      {
        en: "When I pulled into a gas station, I found a roofing nail stuck in my rear tire and called roadside help.",
        breathGroups: [
          "When I pulled into a gas station,",
          "I found a roofing nail",
          "stuck in my rear tire",
          "and called roadside help.",
        ],
        tr: "Bir benzin istasyonuna çektiğimde arka lastiğime bir çivi saplandığını gördüm ve yol yardımını aradım.",
      },
    ],
    questionTr: "Sürücü benzin istasyonuna çekince asıl sorunun ne olduğunu fark etti?",
    options: [
      {
        textTr: "Arka lastiğine çivi saplandığını gördü ve yol yardımını çağırdı.",
        whyTr:
          "Doğru: “found a roofing nail stuck in my rear tire and called roadside help” gerçek nedeni veriyor.",
      },
      {
        textTr: "Motorun hararet yaptığını anlayıp soğutma suyunu doldurmak zorunda kaldı.",
        whyTr:
          "Motor harareti yalnızca ilk tahminmiş (“At first I worried”); asıl arıza arka lastikte çıktı.",
      },
      {
        textTr: "Gösterge paneli sensörünün yanlış uyarı verdiğini görüp yoluna devam etti.",
        whyTr:
          "Uyarı yanlış değildi; lastik basıncı düştüğü için ışık yandı ve sürücü yol yardımı çağırdı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "found a roofing nail stuck in my rear tire and called roadside help",
    teacherNoteTr:
      "“At first I worried ...” ilk yanlış varsayımı, “When I pulled into ..., I found ...” ise olay yerindeki gerçek sebebi ortaya çıkarır.",
  },
  {
    id: "lc-145",
    level: "A2",
    topicTr: "Toptan Market Paylaşımı",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının toptan market üyeliğinden neden başta çekindiğini ve fikrini neyin değiştirdiğini dinle.",
    sentences: [
      {
        en: "I almost skipped renewing my warehouse club membership because my apartment pantry is tiny.",
        breathGroups: [
          "I almost skipped renewing",
          "my warehouse club membership",
          "because my apartment pantry is tiny.",
        ],
        tr: "Dairemin kileri ufacık olduğu için toptan market üyeliğimi yenilemekten neredeyse vazgeçiyordum.",
      },
      {
        en: "Buying huge packs of produce alone always meant tossing spoiled food by Friday.",
        breathGroups: [
          "Buying huge packs of produce alone",
          "always meant tossing spoiled food",
          "by Friday.",
        ],
        tr: "Tek başına kocaman sebze meyve paketleri almak her zaman cumaya kadar bozulan yiyecekleri çöpe atmak demekti.",
      },
      {
        en: "Then my neighbor offered to split bulk olive oil, coffee beans, and paper goods with me every month.",
        breathGroups: [
          "Then my neighbor offered",
          "to split bulk olive oil,",
          "coffee beans, and paper goods",
          "with me every month.",
        ],
        tr: "Sonra komşum her ay toptan zeytinyağı, kahve çekirdeği ve kâğıt ürünlerini benimle bölüşmeyi teklif etti.",
      },
    ],
    questionTr: "Konuşmacı toptan market üyeliğini sürdürmeye neden sıcak baktı?",
    options: [
      {
        textTr: "Daha büyük kileri olan yeni bir daireye taşınmaya karar verdiği için.",
        whyTr:
          "Taşınmaktan söz edilmiyor; küçük kiler sorunu ürün paylaşımıyla çözülüyor.",
      },
      {
        textTr: "Komşusu uzun ömürlü toptan ürünleri her ay birlikte bölüşmeyi teklif ettiği için.",
        whyTr:
          "Doğru: “offered to split bulk olive oil, coffee beans, and paper goods with me” fikri değiştiren çözüm.",
      },
      {
        textTr: "Market artık taze sebze ve meyveleri tek kişilik küçük paketlerde sattığı için.",
        whyTr:
          "Marketin paket boyutu değişmedi; komşuyla çabuk bozulmayan ürünleri bölüşme çözümü doğdu.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "offered to split bulk olive oil, coffee beans, and paper goods with me every month",
    teacherNoteTr:
      "ABD’de Costco gibi yerlere “warehouse club”, taze sebze-meyve reyonuna ise “produce” denir; “split bulk ...” paylaşarak tasarruf etmeyi anlatır.",
  },
  {
    id: "lc-146",
    level: "A2",
    topicTr: "Yağmurlu Açık Hava Konseri",
    skill: "contrast",
    listeningLensTr:
      "Hafif yağmura rağmen konserin iptal edilip edilmediğini ve dinleyicilerin nereye geçeceğini yakala.",
    sentences: [
      {
        en: "A light drizzle started twenty minutes before the free jazz concert in the park.",
        breathGroups: [
          "A light drizzle started",
          "twenty minutes before",
          "the free jazz concert in the park.",
        ],
        tr: "Parktaki ücretsiz caz konserinden yirmi dakika önce hafif bir çiseleme başladı.",
      },
      {
        en: "Half the lawn crowd began folding their blankets, assuming the band would cancel.",
        breathGroups: [
          "Half the lawn crowd",
          "began folding their blankets,",
          "assuming the band would cancel.",
        ],
        tr: "Çimlerdeki kalabalığın yarısı grubun iptal edeceğini varsayarak örtülerini toplamaya başladı.",
      },
      {
        en: "Instead, the organizer announced that the musicians are moving their gear under the covered pavilion.",
        breathGroups: [
          "Instead, the organizer announced",
          "that the musicians are moving their gear",
          "under the covered pavilion.",
        ],
        tr: "Bunun yerine organizatör, müzisyenlerin ekipmanlarını üstü kapalı çardağın altına taşıdığını duyurdu.",
      },
    ],
    questionTr: "Duyuruya göre konserle ilgili ne olacak?",
    options: [
      {
        textTr: "Yağmur dinene kadar konser gelecek hafta sonuna ertelenecek.",
        whyTr:
          "Ertelenmeden söz edilmiyor; etkinlik aynı akşam mekan değişikliğiyle devam ediyor.",
      },
      {
        textTr: "Müzisyenler elektrikli ekipman yüzünden konseri tamamen iptal edecek.",
        whyTr:
          "İptal yalnızca kalabalığın varsayımıydı (“assuming the band would cancel”); organizatör bunu boşa çıkardı.",
      },
      {
        textTr: "Konser iptal edilmeyecek, parkın üstü kapalı çardağının altında yapılacak.",
        whyTr:
          "Doğru: “moving their gear under the covered pavilion” konserin kapalı alanda süreceğini gösteriyor.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "the musicians are moving their gear under the covered pavilion",
    teacherNoteTr:
      "“Assuming ...” yanlış tahmini, “Instead, ... announced ...” ise gerçekte alınan kararı işaret eder.",
  },
  // B1 (+4 · correctIndex: 0, 1, 1, 2 → B1 [9, 9, 9])
  {
    id: "lc-147",
    level: "B1",
    topicTr: "Sağlık Tasarruf Hesabı Seçimi",
    skill: "precision-detail",
    listeningLensTr:
      "İki sağlık hesabı arasındaki yıl sonu devir farkının çalışanın kararını nasıl belirlediğini dinle.",
    sentences: [
      {
        en: "During open enrollment at work, I compared the two tax-free medical accounts in our benefits guide.",
        breathGroups: [
          "During open enrollment at work,",
          "I compared the two tax-free medical accounts",
          "in our benefits guide.",
        ],
        tr: "İş yerindeki yıllık yan haklar döneminde rehberimizdeki iki vergisiz sağlık hesabını karşılaştırdım.",
      },
      {
        en: "The flexible spending option sounded simple, until I noticed unused money disappears at the end of December.",
        breathGroups: [
          "The flexible spending option sounded simple,",
          "until I noticed unused money disappears",
          "at the end of December.",
        ],
        tr: "Esnek harcama seçeneği kulağa basit geliyordu, ta ki kullanılmayan paranın aralık sonunda yandığını fark edene kadar.",
      },
      {
        en: "Because I rarely visit a clinic, I chose the health savings account so every unspent dollar rolls over into next year.",
        breathGroups: [
          "Because I rarely visit a clinic,",
          "I chose the health savings account",
          "so every unspent dollar rolls over",
          "into next year.",
        ],
        tr: "Kliniğe nadiren gittiğim için, harcanmayan her doların gelecek yıla devretmesi adına sağlık tasarruf hesabını seçtim.",
      },
    ],
    questionTr: "Konuşmacı neden sağlık tasarruf hesabını (HSA) tercih etti?",
    options: [
      {
        textTr: "Yıl içinde harcanmayan bakiyenin yanmadan ertesi yıla devretmesi için.",
        whyTr:
          "Doğru: “so every unspent dollar rolls over into next year” temel gerekçeyi açıkça söylüyor.",
      },
      {
        textTr: "Diğer seçeneğin yıl boyunca yalnızca acil ameliyatları kapsaması yüzünden.",
        whyTr:
          "Kapsam kısıtından değil, aralık sonunda kullanılmayan paranın silinmesinden (“disappears”) çekindi.",
      },
      {
        textTr: "Sık sık doktora gittiği için yıl sonuna kadar yüksek harcama yapacağından.",
        whyTr:
          "Tam tersi: “Because I rarely visit a clinic” (nadiren gittiğim için) diyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "every unspent dollar rolls over into next year",
    teacherNoteTr:
      "ABD çalışma hayatında “open enrollment” (yıllık sigorta seçimi) ve “rolls over” (ertesi döneme devretmek) sık karşılaşılan kritik terimlerdir.",
  },
  {
    id: "lc-148",
    level: "B1",
    topicTr: "Ulusal Park Giriş Randevusu",
    skill: "real-cause",
    listeningLensTr:
      "Yıllık park kartı olmasına rağmen ziyaretçinin kapıdan neden geri çevrildiğini yakala.",
    sentences: [
      {
        en: "We drove three hours to the national park with our annual pass already sitting on the dashboard.",
        breathGroups: [
          "We drove three hours",
          "to the national park",
          "with our annual pass",
          "already sitting on the dashboard.",
        ],
        tr: "Yıllık geçiş kartımız ön konsolda hazır hâlde ulusal parka üç saat araba sürdük.",
      },
      {
        en: "At the entrance booth, the ranger smiled politely and explained that the pass only covers the admission fee.",
        breathGroups: [
          "At the entrance booth,",
          "the ranger smiled politely",
          "and explained that the pass",
          "only covers the admission fee.",
        ],
        tr: "Giriş gişesinde park görevlisi kibarca gülümseyip kartın yalnızca giriş ücretini karşıladığını açıkladı.",
      },
      {
        en: "During peak summer mornings, every car also needs a separate timed-entry reservation booked online in advance.",
        breathGroups: [
          "During peak summer mornings,",
          "every car also needs",
          "a separate timed-entry reservation",
          "booked online in advance.",
        ],
        tr: "Yoğun yaz sabahlarında her aracın ayrıca önceden çevrimiçi alınmış saatli giriş rezervasyonuna ihtiyacı var.",
      },
    ],
    questionTr: "Ziyaretçiler yıllık park kartları olmasına rağmen neden içeri giremedi?",
    options: [
      {
        textTr: "Yıllık park kartlarının süresi bir önceki ay dolmuş olduğu için.",
        whyTr:
          "Kartın geçerliliğiyle ilgili sorun yoktu; sorun kartın kapsamadığı ek rezervasyon şartıydı.",
      },
      {
        textTr: "Yoğun yaz sabahları için gereken ayrı saatli giriş rezervasyonunu almadıkları için.",
        whyTr:
          "Doğru: “every car also needs a separate timed-entry reservation booked online in advance” asıl nedeni verir.",
      },
      {
        textTr: "Park o sabah hava koşulları nedeniyle tüm araç trafiğine kapatıldığı için.",
        whyTr:
          "Hava kapanmasından bahsedilmiyor; rezervasyonu olan araçlar içeri alınabiliyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "every car also needs a separate timed-entry reservation booked online in advance",
    teacherNoteTr:
      "ABD’deki büyük ulusal parklarda (Yosemite, Arches vb.) “annual pass” ücreti öder ama kalabalık aylarda “timed-entry reservation” ayrıca zorunludur.",
  },
  {
    id: "lc-149",
    level: "B1",
    topicTr: "Elektrikli Araçla Uzun Yol",
    skill: "self-correction",
    listeningLensTr:
      "Sürücünün bataryayı yüzde yüze kadar doldurmaktan neden vazgeçtiğini dikkatle dinle.",
    sentences: [
      {
        en: "On my first long highway trip in an electric car, I planned to charge to full at every stop.",
        breathGroups: [
          "On my first long highway trip",
          "in an electric car,",
          "I planned to charge to full",
          "at every stop.",
        ],
        tr: "Elektrikli bir araçla ilk uzun otoyol yolculuğumda her durakta bataryayı tamamen doldurmayı planlamıştım.",
      },
      {
        en: "After watching the screen, I saw the first eighty percent finished quickly while the final stretch crawled.",
        breathGroups: [
          "After watching the screen,",
          "I saw the first eighty percent",
          "finished quickly",
          "while the final stretch crawled.",
        ],
        tr: "Ekranı izleyince ilk yüzde seksenin hızla dolduğunu, son kısmın ise kaplumbağa gibi ilerlediğini gördüm.",
      },
      {
        en: "Now I unplug around eighty percent and reach the next fast charger twenty minutes sooner.",
        breathGroups: [
          "Now I unplug around eighty percent",
          "and reach the next fast charger",
          "twenty minutes sooner.",
        ],
        tr: "Artık yüzde seksen civarında fişi çekiyorum ve bir sonraki hızlı şarj istasyonuna yirmi dakika daha erken varıyorum.",
      },
    ],
    questionTr: "Sürücü uzun yoldaki şarj stratejisini nasıl değiştirdi?",
    options: [
      {
        textTr: "Yolda hiç durmamak için yalnızca otellerde gece boyunca yavaş şarj etmeye başladı.",
        whyTr:
          "Yolda hâlâ hızlı şarj istasyonlarında duruyor, sadece bekleme eşiğini değiştirdi.",
      },
      {
        textTr: "Son kısım çok yavaşladığı için yüzde seksen civarında fişi çekip yola devam ediyor.",
        whyTr:
          "Doğru: “unplug around eighty percent and reach the next fast charger twenty minutes sooner” yeni stratejisini açıklar.",
      },
      {
        textTr: "Hızlı şarj istasyonları çok pahalı olduğu için benzinli araç kiralamaya döndü.",
        whyTr:
          "Maliyet veya araç değişikliğinden söz edilmiyor; sadece şarj eğrisini öğrenip zaman kazandı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "Now I unplug around eighty percent and reach the next fast charger twenty minutes sooner",
    teacherNoteTr:
      "“While the final stretch crawled” (son bölüm sürünerek ilerlerken) benzetmesi, gerçek Amerikan konuşmasında yavaşlayan süreçler için çok doğaldır.",
  },
  {
    id: "lc-150",
    level: "B1",
    topicTr: "Depozito Çıkış Kontrolü",
    skill: "contrast",
    listeningLensTr:
      "Kiracının anahtarı teslim etmeden önce neden ev sahibiyle birlikte fotoğraf çektiğini yakala.",
    sentences: [
      {
        en: "At my previous apartment, I lost part of my security deposit over a kitchen scratch I never caused.",
        breathGroups: [
          "At my previous apartment,",
          "I lost part of my security deposit",
          "over a kitchen scratch",
          "I never caused.",
        ],
        tr: "Önceki dairemde hiç yapmadığım bir mutfak çiziği yüzünden depozitomun bir kısmını kaybettim.",
      },
      {
        en: "Before turning in my keys today, I asked the landlord to do a joint walk-through of every room.",
        breathGroups: [
          "Before turning in my keys today,",
          "I asked the landlord",
          "to do a joint walk-through",
          "of every room.",
        ],
        tr: "Bugün anahtarlarımı teslim etmeden önce ev sahibinden her odayı birlikte gezerek kontrol etmesini istedim.",
      },
      {
        en: "We both signed the checklist and saved dated photos so normal wear and tear will not be billed later.",
        breathGroups: [
          "We both signed the checklist",
          "and saved dated photos",
          "so normal wear and tear",
          "will not be billed later.",
        ],
        tr: "Olağan yıpranmaların sonradan fatura edilmemesi için ikimiz de kontrol listesini imzaladık ve tarihli fotoğraflar kaydettik.",
      },
    ],
    questionTr: "Kiracı çıkışta imzalı liste ve tarihli fotoğraflarla neyi güvence altına aldı?",
    options: [
      {
        textTr: "Ev sahibinin bir sonraki ayın kirasını artırmasını hukuken engellemeyi.",
        whyTr:
          "Kiracı zaten anahtarı teslim edip taşınıyor; konu kira artışı değil depozito kesintisi.",
      },
      {
        textTr: "Mutfak tezgâhını kendisi onarmak için fazladan bir hafta süre almayı.",
        whyTr:
          "Çizik önceki dairesinde yaşanmış bir dersti; burada onarım süresi istenmiyor.",
      },
      {
        textTr: "Olağan kullanım yıpranmalarının sonradan depozitodan kesilmesini önlemeyi.",
        whyTr:
          "Doğru: “so normal wear and tear will not be billed later” alınan önlemin tam amacını verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "so normal wear and tear will not be billed later",
    teacherNoteTr:
      "ABD kira hukukunda “security deposit”, “walk-through” (çıkış teftişi) ve “normal wear and tear” (olağan yıpranma) mutlaka bilinmesi gereken üçlüdür.",
  },
  // B2 (+4 · correctIndex: 0, 0, 1, 2 → B2 [9, 9, 9])
  {
    id: "lc-151",
    level: "B2",
    topicTr: "Geçici Mağaza İzni",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının sokak pazarlarını desteklerken belediye ruhsat sürecinde tam olarak neyi eleştirdiğini dinle.",
    sentences: [
      {
        en: "Weekend pop-up markets have breathed real energy into vacant storefronts along our main corridor.",
        breathGroups: [
          "Weekend pop-up markets",
          "have breathed real energy",
          "into vacant storefronts",
          "along our main corridor.",
        ],
        tr: "Hafta sonu açılan geçici mağaza pazarları ana caddemizdeki boş dükkânlara gerçek bir canlılık getirdi.",
      },
      {
        en: "Yet the city still requires a six-week permit review and three separate inspections for a two-day bake sale.",
        breathGroups: [
          "Yet the city still requires",
          "a six-week permit review",
          "and three separate inspections",
          "for a two-day bake sale.",
        ],
        tr: "Yine de belediye iki günlük bir pasta satışı için hâlâ altı haftalık izin incelemesi ve üç ayrı denetim şart koşuyor.",
      },
      {
        en: "When compliance costs more than a weekend of revenue, only backed franchises can afford to show up.",
        breathGroups: [
          "When compliance costs more",
          "than a weekend of revenue,",
          "only backed franchises",
          "can afford to show up.",
        ],
        tr: "Mevzuata uyum bir hafta sonu gelirinden daha pahalıya mal olduğunda, yalnızca sermayeli zincir markalar katılmaya güç yetirebiliyor.",
      },
    ],
    questionTr: "Konuşmacının belediyenin geçici mağaza izin sürecine yönelik temel eleştirisi nedir?",
    options: [
      {
        textTr: "Ağır ve uzun izin bürokrasisinin küçük yerel girişimcileri dışlayıp yalnızca büyük zincirlere kapı açması.",
        whyTr:
          "Doğru: “When compliance costs more than a weekend of revenue, only backed franchises can afford to show up” eleştirinin özüdür.",
      },
      {
        textTr: "Hafta sonu pazarlarının ana caddedeki kalıcı mağazaların müşteri trafiğini azaltması.",
        whyTr:
          "Tam tersine ilk cümlede boş dükkânlara gerçek bir canlılık getirdiği (“breathed real energy”) övülüyor.",
      },
      {
        textTr: "Belediyenin gıda güvenliği denetimlerini tamamen kaldırarak tüketiciyi riske atması.",
        whyTr:
          "Eleştiri denetimsizlik değil, iki günlük küçük bir etkinlik için aşırı ağır ve pahalı izin süreci.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "only backed franchises can afford to show up",
    teacherNoteTr:
      "B2 kent politikası konuşmalarında “have breathed real energy into ..., Yet ...” yapısı önce olumlu etkiyi teslim eder, sonra yapısal engeli vurur.",
  },
  {
    id: "lc-152",
    level: "B2",
    topicTr: "Görüntülü Doktor Takibi",
    skill: "real-cause",
    listeningLensTr:
      "Klinikte randevuya gelmeme oranının tam olarak hangi uygulama sayesinde sert düştüğünü yakala.",
    sentences: [
      {
        en: "Our regional clinic struggled for years with patients missing routine follow-up visits after blood work.",
        breathGroups: [
          "Our regional clinic struggled for years",
          "with patients missing routine follow-up visits",
          "after blood work.",
        ],
        tr: "Bölge kliniğimiz yıllarca kan tahlilinden sonraki rutin kontrol randevularını kaçıran hastalarla uğraştı.",
      },
      {
        en: "Sending extra text alerts barely moved the needle because hourly workers could not afford to lose half a shift.",
        breathGroups: [
          "Sending extra text alerts",
          "barely moved the needle",
          "because hourly workers could not afford",
          "to lose half a shift.",
        ],
        tr: "Saatlik çalışanlar yarım vardiyayı kaybetmeyi göze alamadığı için fazladan mesaj hatırlatması göndermek neredeyse hiç fark yaratmadı.",
      },
      {
        en: "Once we switched lab reviews to ten-minute video calls during lunch breaks, no-show rates dropped by nearly half.",
        breathGroups: [
          "Once we switched lab reviews",
          "to ten-minute video calls",
          "during lunch breaks,",
          "no-show rates dropped by nearly half.",
        ],
        tr: "Tahlil değerlendirmelerini öğle aralarında on dakikalık görüntülü görüşmelere taşıyınca randevuya gelmeme oranları neredeyse yarıya indi.",
      },
    ],
    questionTr: "Klinikte kontrol randevularına katılımı ciddi biçimde artıran adım hangisi oldu?",
    options: [
      {
        textTr: "Tahlil değerlendirmelerini öğle arasında yapılabilen on dakikalık görüntülü görüşmelere çevirmek.",
        whyTr:
          "Doğru: “switched lab reviews to ten-minute video calls during lunch breaks” sert düşüşün doğrudan nedeni.",
      },
      {
        textTr: "Hastalara randevudan bir gün önce fazladan hatırlatma kısa mesajları göndermek.",
        whyTr:
          "“Barely moved the needle” (neredeyse hiç etki etmedi) ifadesi mesaj hatırlatmalarının sorunu çözmediğini belirtiyor.",
      },
      {
        textTr: "Randevuya gelmeyen hastalardan ek gecikme ücreti keserek caydırıcılık sağlamak.",
        whyTr:
          "Ceza veya ek ücretten hiç söz edilmiyor; çözüm çalışanların zaman engelini ortadan kaldırmak oldu.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "switched lab reviews to ten-minute video calls during lunch breaks",
    teacherNoteTr:
      "“Barely moved the needle” Amerikan iş İngilizcesinde “neredeyse hiç sonuç vermedi” anlamında çok sık kullanılan canlı bir deyimdir.",
  },
  {
    id: "lc-153",
    level: "B2",
    topicTr: "Yüksekokul Kredi Aktarımı",
    skill: "precision-detail",
    listeningLensTr:
      "Öğrencinin hangi derslerinin doğrudan sayıldığını ve tek bir derste neden sorun çıktığını dinle.",
    sentences: [
      {
        en: "Starting at a community college saved me two years of tuition before transferring to the state university.",
        breathGroups: [
          "Starting at a community college",
          "saved me two years of tuition",
          "before transferring to the state university.",
        ],
        tr: "Eyalet üniversitesine geçiş yapmadan önce iki yıllık yüksekokulda başlamak bana iki yıllık harç tasarrufu sağladı.",
      },
      {
        en: "Under our state agreement, eleven of my twelve core classes transferred without any extra petition.",
        breathGroups: [
          "Under our state agreement,",
          "eleven of my twelve core classes transferred",
          "without any extra petition.",
        ],
        tr: "Eyalet anlaşmamız kapsamında on iki temel dersimden on biri hiçbir ek dilekçeye gerek kalmadan aktarıldı.",
      },
      {
        en: "Only my introductory statistics credit stalled because the syllabus lacked a required weekly software lab.",
        breathGroups: [
          "Only my introductory statistics credit stalled",
          "because the syllabus lacked",
          "a required weekly software lab.",
        ],
        tr: "Yalnızca giriş istatistik kredim takıldı çünkü ders müfredatında zorunlu haftalık yazılım laboratuvarı eksikti.",
      },
    ],
    questionTr: "Öğrencinin giriş istatistik dersi neden doğrudan aktarılamadı?",
    options: [
      {
        textTr: "Eyalet üniversitesi yüksekokul kredilerinin çoğunu kabul etmediği için.",
        whyTr:
          "Tam tersine on iki dersten on biri ek dilekçe bile olmadan sorunsuz aktarıldı.",
      },
      {
        textTr: "Aldığı dersin müfredatında zorunlu haftalık yazılım laboratuvarı bulunmadığı için.",
        whyTr:
          "Doğru: “because the syllabus lacked a required weekly software lab” tek takılma nedenini netleştiriyor.",
      },
      {
        textTr: "Öğrenci geçiş başvurusunu eyalet anlaşması süresinden sonra teslim ettiği için.",
        whyTr:
          "Geç başvuru söz konusu değil; sorun ders içeriğindeki laboratuvar bileşeninin eksik olması.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "the syllabus lacked a required weekly software lab",
    teacherNoteTr:
      "ABD yükseköğretiminde “community college transfer”, “tuition” (öğrenim harcı) ve “syllabus” (ders izlencesi) üniversite sohbetlerinin temel kelimeleridir.",
  },
  {
    id: "lc-154",
    level: "B2",
    topicTr: "Yerel Haber Bülteni Modeli",
    skill: "contrast",
    listeningLensTr:
      "Yayın ekibinin reklam ağlarını neden reddettiğini ve iki muhabiri nasıl finanse ettiğini yakala.",
    sentences: [
      {
        en: "When our town newspaper folded, three former editors launched a weekday morning newsletter covering school boards and budgets.",
        breathGroups: [
          "When our town newspaper folded,",
          "three former editors launched",
          "a weekday morning newsletter",
          "covering school boards and budgets.",
        ],
        tr: "Kasabamızın gazetesi kapanınca üç eski editör, okul kurullarını ve bütçeleri izleyen hafta içi sabah bülteni başlattı.",
      },
      {
        en: "Ad networks offered fast payouts, yet chasing viral clicks would have pushed them toward outrage headlines.",
        breathGroups: [
          "Ad networks offered fast payouts,",
          "yet chasing viral clicks",
          "would have pushed them",
          "toward outrage headlines.",
        ],
        tr: "Reklam ağları hızlı ödeme teklif etti ama tıklanma peşinde koşmak onları öfke uyandıran başlıklara sürükleyecekti.",
      },
      {
        en: "Instead, modest annual memberships from twelve hundred local readers now fund two full-time city hall reporters.",
        breathGroups: [
          "Instead, modest annual memberships",
          "from twelve hundred local readers",
          "now fund two full-time",
          "city hall reporters.",
        ],
        tr: "Bunun yerine bin iki yüz yerel okurun mütevazı yıllık üyelikleri artık iki tam zamanlı belediye muhabirini finanse ediyor.",
      },
    ],
    questionTr: "Editörler yayınlarını ayakta tutmak için hangi gelir modelini seçti?",
    options: [
      {
        textTr: "Büyük reklam ağlarından gelen tıklama bazlı hızlı ödemelere yaslanmayı.",
        whyTr:
          "Reklam ağlarının öfke başlıklarına sürükleyeceği görülerek bu model reddedildi.",
      },
      {
        textTr: "Belediye bütçesinden doğrudan kamu hibesi alarak tamamen ücretsiz kalmayı.",
        whyTr:
          "Belediyeden hibe almıyorlar; tam tersine belediye meclisini takip eden bağımsız muhabirler çalıştırıyorlar.",
      },
      {
        textTr: "Yerel okurların mütevazı yıllık üyelikleriyle tam zamanlı muhabirliği finanse etmeyi.",
        whyTr:
          "Doğru: “modest annual memberships from twelve hundred local readers now fund two full-time city hall reporters” modeli tam verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "modest annual memberships from twelve hundred local readers now fund two full-time city hall reporters",
    teacherNoteTr:
      "“Folded” (işletme/gazete kapandı) ve “would have pushed them toward ...” (bizi şuna sürüklerdi) kalıpları B2 iş ve medya anlatılarında çok yaygındır.",
  },
  // C1 (+4 · correctIndex: 0, 1, 2, 2 → C1 [9, 9, 9])
  {
    id: "lc-155",
    level: "C1",
    topicTr: "Şebeke Batarya Depolaması",
    skill: "speaker-attitude",
    listeningLensTr:
      "Ucuz güneş enerjisinin neden tek başına yetmediğini ve akşam saatlerindeki açığı neyin kapattığını dinle.",
    sentences: [
      {
        en: "Western power grids now generate so much midday solar electricity that wholesale prices briefly dip below zero.",
        breathGroups: [
          "Western power grids now generate",
          "so much midday solar electricity",
          "that wholesale prices",
          "briefly dip below zero.",
        ],
        tr: "Batı elektrik şebekeleri artık öğle saatlerinde o kadar çok güneş enerjisi üretiyor ki toptan fiyatlar kısa süreliğine sıfırın altına iniyor.",
      },
      {
        en: "Without storage, however, utilities still fire up costly gas turbines the moment air conditioners surge after sunset.",
        breathGroups: [
          "Without storage, however,",
          "utilities still fire up costly gas turbines",
          "the moment air conditioners surge",
          "after sunset.",
        ],
        tr: "Ancak depolama olmadığında elektrik şirketleri, gün batımından sonra klimalar yüklendiği anda hâlâ pahalı gaz türbinlerini devreye sokuyor.",
      },
      {
        en: "Utility-scale battery banks bridge that four-hour evening gap, turning surplus afternoon sunlight into reliable peak capacity.",
        breathGroups: [
          "Utility-scale battery banks",
          "bridge that four-hour evening gap,",
          "turning surplus afternoon sunlight",
          "into reliable peak capacity.",
        ],
        tr: "Şebeke ölçeğindeki batarya bankaları o dört saatlik akşam açığını kapatarak öğleden sonraki güneş fazlasını güvenilir tepe kapasiteye dönüştürüyor.",
      },
    ],
    questionTr: "Konuşmacıya göre şebeke ölçeğindeki bataryaların stratejik rolü nedir?",
    options: [
      {
        textTr: "Öğle saatlerindeki fazla güneş enerjisini depolayıp gün batımı sonrasındaki yoğun tüketim açığını kapatmak.",
        whyTr:
          "Doğru: “bridge that four-hour evening gap, turning surplus afternoon sunlight into reliable peak capacity” ana tezi veriyor.",
      },
      {
        textTr: "Toptan elektrik fiyatları sıfırın altına indiğinde güneş panellerini otomatik olarak devreden çıkarmak.",
        whyTr:
          "Amaç üretimi kesmek değil, fazla üretimi depolayıp akşam saatlerine taşımaktır.",
      },
      {
        textTr: "Klima kullanımını kısıtlamak için akşam saatlerinde gaz türbinlerini kalıcı olarak kapatmak.",
        whyTr:
          "Klima kısıtlaması önerilmiyor; gaz türbinlerine duyulan ihtiyacı azaltan şey depolanmış enerjidir.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "turning surplus afternoon sunlight into reliable peak capacity",
    teacherNoteTr:
      "C1 enerji ve mühendislik metinlerinde “fire up” (devreye sokmak), “bridge that gap” (açığı kapatmak) ve “peak capacity” (tepe kapasite) temel terminolojidir.",
  },
  {
    id: "lc-156",
    level: "C1",
    topicTr: "Emeklilik Planında Otomatik Kayıt",
    skill: "real-cause",
    listeningLensTr:
      "Çalışanların emeklilik tasarrufuna katılımının neden ikiye katlandığını ve hangi aracın işe yaramadığını yakala.",
    sentences: [
      {
        en: "For a decade, human resources hosted financial workshops urging new hires to enroll in the company retirement plan.",
        breathGroups: [
          "For a decade,",
          "human resources hosted financial workshops",
          "urging new hires to enroll",
          "in the company retirement plan.",
        ],
        tr: "On yıl boyunca insan kaynakları, yeni işe girenleri şirket emeklilik planına kaydolmaya teşvik eden finans atölyeleri düzenledi.",
      },
      {
        en: "Even generous matching contributions failed to persuade half the staff to complete the enrollment forms.",
        breathGroups: [
          "Even generous matching contributions",
          "failed to persuade half the staff",
          "to complete the enrollment forms.",
        ],
        tr: "Cömert işveren eşleştirme katkıları bile personelin yarısını kayıt formlarını doldurmaya ikna edemedi.",
      },
      {
        en: "Participation nearly doubled only when the firm made enrollment automatic while preserving a one-click opt-out.",
        breathGroups: [
          "Participation nearly doubled",
          "only when the firm made enrollment automatic",
          "while preserving",
          "a one-click opt-out.",
        ],
        tr: "Katılım ancak şirket tek tıkla çıkma hakkını koruyarak kaydı otomatik hâle getirdiğinde neredeyse ikiye katlandı.",
      },
    ],
    questionTr: "Şirket emeklilik planına katılımın neredeyse ikiye katlanmasını sağlayan etken neydi?",
    options: [
      {
        textTr: "Yeni işe girenler için zorunlu finansal okuryazarlık atölyelerinin sayısını artırmak.",
        whyTr:
          "Atölyeler on yıl boyunca yapıldığı hâlde katılımı yarıdan yukarı taşıyamadı.",
      },
      {
        textTr: "Çıkma özgürlüğünü koruyarak çalışanları plana varsayılan olarak otomatik kaydetmek.",
        whyTr:
          "Doğru: “only when the firm made enrollment automatic while preserving a one-click opt-out” kırılma noktasını veriyor.",
      },
      {
        textTr: "İşverenin eşleştirme katkı oranını önceki yıllara kıyasla iki katına çıkarmak.",
        whyTr:
          "Cömert eşleştirme katkılarının tek başına ikna edemediği ikinci cümlede açıkça söylendi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "only when the firm made enrollment automatic while preserving a one-click opt-out",
    teacherNoteTr:
      "C1 kurumsal psikoloji metinlerinde “Even X failed to ..., ... only when Y” yapısı etkisiz teşvik ile gerçek yapısal kaldıracı karşılaştırır.",
  },
  {
    id: "lc-157",
    level: "C1",
    topicTr: "Klinik Çalışmada Plasebo Tasarımı",
    skill: "precision-detail",
    listeningLensTr:
      "Çift kör bir deneyin bile neden istemeden bozulabildiğini ve araştırmacıların buna karşı ne kullandığını dinle.",
    sentences: [
      {
        en: "Double-blind trials are designed so neither patients nor clinicians know who received the active medication.",
        breathGroups: [
          "Double-blind trials are designed",
          "so neither patients nor clinicians know",
          "who received the active medication.",
        ],
        tr: "Çift kör çalışmalar, ne hastaların ne de klinisyenlerin etkin ilacı kimin aldığını bilmemesi için tasarlanır.",
      },
      {
        en: "Yet if a drug triggers unmistakable dry mouth or flushing, observant participants quickly guess their group.",
        breathGroups: [
          "Yet if a drug triggers",
          "unmistakable dry mouth or flushing,",
          "observant participants quickly guess",
          "their group.",
        ],
        tr: "Ancak bir ilaç belirgin ağız kuruluğu veya yüz kızarması tetiklerse, dikkatli katılımcılar gruplarını hızla tahmin eder.",
      },
      {
        en: "To protect subjective pain ratings from expectation bias, stronger trials use an active placebo that mimics harmless side effects.",
        breathGroups: [
          "To protect subjective pain ratings",
          "from expectation bias,",
          "stronger trials use an active placebo",
          "that mimics harmless side effects.",
        ],
        tr: "Öznel ağrı puanlarını beklenti yanlılığından korumak için daha güçlü çalışmalar, zararsız yan etkileri taklit eden etkin bir plasebo kullanır.",
      },
    ],
    questionTr: "Daha titiz klinik çalışmalar neden zararsız yan etkileri taklit eden etkin plasebo kullanır?",
    options: [
      {
        textTr: "İlacın ciddi toksik yan etkilerini deney sırasında tamamen ortadan kaldırabilmek için.",
        whyTr:
          "Etkin plasebo gerçek ilacın yan etkilerini gidermez; körlemeyi korumak için zararsız belirtileri taklit eder.",
      },
      {
        textTr: "Kontrol grubundaki hastalara da gizlice düşük dozda tedavi edici ilaç verebilmek için.",
        whyTr:
          "Amaç tedavi etmek değil, katılımcıların hangi grupta olduklarını yan etkiden tahmin etmesini önlemektir.",
      },
      {
        textTr: "Katılımcıların yan etkilerden gruplarını tahmin edip öznel ağrı puanlarını etkilemesini önlemek için.",
        whyTr:
          "Doğru: “protect subjective pain ratings from expectation bias ... mimics harmless side effects” gerekçesini tam yakalar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "protect subjective pain ratings from expectation bias",
    teacherNoteTr:
      "“Double-blind”, “expectation bias” ve “active placebo” tıp ve bilimsel yöntem tartışmalarında en sık geçen C1 kavramlarıdır.",
  },
  {
    id: "lc-158",
    level: "C1",
    topicTr: "Kentsel Su Altyapısı Bakımı",
    skill: "contrast",
    listeningLensTr:
      "Belediye meclislerinin görünmeyen su borularını yenilemeyi neden ertelediğini ve bunun bedelini yakala.",
    sentences: [
      {
        en: "Beneath many older American downtowns, cast-iron water mains laid a century ago still carry daily supply.",
        breathGroups: [
          "Beneath many older American downtowns,",
          "cast-iron water mains",
          "laid a century ago",
          "still carry daily supply.",
        ],
        tr: "Birçok eski Amerikan şehir merkezinin altında bir asır önce döşenmiş dökme demir ana su boruları hâlâ günlük suyu taşıyor.",
      },
      {
        en: "Elected councils routinely favor visible ribbon-cutting parks over digging up streets to replace buried pipes.",
        breathGroups: [
          "Elected councils routinely favor",
          "visible ribbon-cutting parks",
          "over digging up streets",
          "to replace buried pipes.",
        ],
        tr: "Seçilmiş meclisler, gömülü boruları yenilemek için caddeleri kazmak yerine düzenli olarak görünür kurdele kesme parklarını tercih ediyor.",
      },
      {
        en: "Postponing preventive renewal saves political friction today, only to multiply emergency repair costs once a main ruptures.",
        breathGroups: [
          "Postponing preventive renewal",
          "saves political friction today,",
          "only to multiply emergency repair costs",
          "once a main ruptures.",
        ],
        tr: "Önleyici yenilemeyi ertelemek bugün siyasi sürtüşmeden kurtarsa da ana hat patladığında acil onarım maliyetlerini katlıyor.",
      },
    ],
    questionTr: "Konuşmacı belediyelerin su altyapısı bakımını ertelemesini nasıl değerlendiriyor?",
    options: [
      {
        textTr: "Yüz yıllık dökme demir borular dayanıklı olduğu için yenilemenin gereksiz bir harcama olduğunu düşünüyor.",
        whyTr:
          "Tam tersine ertelemenin ana hat patlayınca çok daha büyük acil maliyet doğurduğunu vurguluyor.",
      },
      {
        textTr: "Şehir parklarına yatırım yapmanın vatandaşların su tüketimini doğrudan düşürdüğünü savunuyor.",
        whyTr:
          "Parklar yalnızca siyasetçilerin görünür açılış tercihi (“visible ribbon-cutting parks”) olarak eleştiriliyor.",
      },
      {
        textTr: "Kısa vadeli siyasi tepkiden kaçınmanın, boru patladığında çok daha pahalı acil onarımlara yol açtığını söylüyor.",
        whyTr:
          "Doğru: “saves political friction today, only to multiply emergency repair costs once a main ruptures” uyarısını birebir özetler.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "saves political friction today, only to multiply emergency repair costs once a main ruptures",
    teacherNoteTr:
      "C1 söyleminde “only to + fiil” kalıbı, kısa vadeli bir kazancın beklenmedik derecede kötü bir sonuca bağlandığını keskin biçimde gösterir.",
  },
  // C2 (+4 · correctIndex: 0, 0, 1, 2 → C2 [9, 9, 9])
  {
    id: "lc-159",
    level: "C2",
    topicTr: "Yarı İletken Üretimini Geri Taşıma",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının fabrika teşviklerinin tek başına neden yeterli olmadığını hangi derin gerekçeyle açıkladığını dinle.",
    sentences: [
      {
        en: "Policy speeches often treat semiconductor reshoring as a straightforward matter of financing gleaming new fabrication plants.",
        breathGroups: [
          "Policy speeches often treat",
          "semiconductor reshoring",
          "as a straightforward matter",
          "of financing gleaming new fabrication plants.",
        ],
        tr: "Siyasi konuşmalar yarı iletken üretimini ülkeye geri taşımayı çoğu zaman pırıl pırıl yeni fabrikaları finanse etmekten ibaret düz bir iş gibi sunar.",
      },
      {
        en: "In reality, cutting-edge chip yields hinge on an intricate web of ultra-pure chemical suppliers, specialty optics, and veteran clean-room technicians.",
        breathGroups: [
          "In reality, cutting-edge chip yields hinge on",
          "an intricate web of ultra-pure chemical suppliers,",
          "specialty optics,",
          "and veteran clean-room technicians.",
        ],
        tr: "Gerçekte ileri düzey çip verimi; ultra saf kimyasal tedarikçileri, özel optikler ve kıdemli temiz oda teknisyenlerinden oluşan karmaşık bir ağa dayanır.",
      },
      {
        en: "Subsidies can pour concrete in two years, yet rebuilding that tacit industrial ecosystem demands a decade of patient institutional craft.",
        breathGroups: [
          "Subsidies can pour concrete in two years,",
          "yet rebuilding that tacit industrial ecosystem",
          "demands a decade",
          "of patient institutional craft.",
        ],
        tr: "Teşvikler iki yılda beton dökebilir; ancak o örtük sanayi ekosistemini yeniden kurmak on yıllık sabırlı bir kurumsal ustalık gerektirir.",
      },
    ],
    questionTr: "Konuşmacıya göre yarı iletken üretimini geri taşımadaki asıl darboğaz nedir?",
    options: [
      {
        textTr: "Bina finansmanından öte, uzman tedarikçiler ve kıdemli teknisyenlerden oluşan örtük sanayi ekosistemini inşa etmenin yıllar sürmesi.",
        whyTr:
          "Doğru: “Subsidies can pour concrete in two years, yet rebuilding that tacit industrial ecosystem demands a decade” tezini tam verir.",
      },
      {
        textTr: "Kamu teşviklerinin yeni fabrika binalarının inşaat maliyetini karşılamakta yetersiz kalması.",
        whyTr:
          "Teşviklerin iki yılda beton dökebildiği kabul ediliyor; eksik olan bina değil uzman ekosistem ve kurumsal birikim.",
      },
      {
        textTr: "İleri düzey çiplere olan küresel talebin yeni fabrikalar tamamlanmadan düşecek olması.",
        whyTr:
          "Talep düşüşünden hiç söz edilmiyor; vurgu üretim veriminin (“yields”) bağlı olduğu karmaşık tedarik ve ustalık ağına yapılıyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "rebuilding that tacit industrial ecosystem demands a decade of patient institutional craft",
    teacherNoteTr:
      "C2 ekonomi-politika dilinde “hinge on” (bir şeye kritik biçimde bağlı olmak) ve “tacit ecosystem” (yazılı olmayan pratik birikim ağı) yüksek düzey kavramlardır.",
  },
  {
    id: "lc-160",
    level: "C2",
    topicTr: "Kefalet Risk Puanlaması Etiği",
    skill: "speaker-attitude",
    listeningLensTr:
      "Matematiksel olarak tarafsız görünen bir algoritmanın nasıl geçmişteki eşitsizlikleri yeniden üretebildiğini yakala.",
    sentences: [
      {
        en: "Proponents of algorithmic pretrial scoring argue that statistical tools replace erratic courtroom hunches with consistent math.",
        breathGroups: [
          "Proponents of algorithmic pretrial scoring argue",
          "that statistical tools replace",
          "erratic courtroom hunches",
          "with consistent math.",
        ],
        tr: "Duruşma öncesi algoritmik puanlama savunucuları, istatistiksel araçların tutarsız mahkeme sezgilerinin yerine tutarlı matematiği koyduğunu ileri sürer.",
      },
      {
        en: "The catch is that these models train on historical arrest records rather than actual underlying offense rates.",
        breathGroups: [
          "The catch is",
          "that these models train",
          "on historical arrest records",
          "rather than actual underlying offense rates.",
        ],
        tr: "Püf noktası şu ki bu modeller gerçek suç oranları yerine geçmişteki gözaltı kayıtlarıyla eğitiliyor.",
      },
      {
        en: "When uneven neighborhood policing saturates those archives, an ostensibly neutral formula quietly launders human bias into clinical objectivity.",
        breathGroups: [
          "When uneven neighborhood policing",
          "saturates those archives,",
          "an ostensibly neutral formula",
          "quietly launders human bias",
          "into clinical objectivity.",
        ],
        tr: "Eşitsiz mahalle devriyeleri bu arşivleri doldurduğunda, görünürde tarafsız bir formül insani önyargıyı sessizce bilimsel nesnellik kılığına sokuyor.",
      },
    ],
    questionTr: "Konuşmacı duruşma öncesi algoritmik risk puanlamasına neden temkinli yaklaşıyor?",
    options: [
      {
        textTr: "Hakimlerin mahkeme sezgilerinin her zaman her türlü istatistiksel veriden daha tutarlı sonuç vermesi yüzünden.",
        whyTr:
          "Hakim sezgilerini kusursuz ilan etmiyor; eleştiri, yanlı eğitim verisini tarafsız gibi sunan modele yöneliyor.",
      },
      {
        textTr: "Eşitsiz geçmiş kayıtlarla eğitilen formüllerin eski önyargıları nesnel matematik görüntüsü altında sürdürebilmesi yüzünden.",
        whyTr:
          "Doğru: “an ostensibly neutral formula quietly launders human bias into clinical objectivity” eleştirisini birebir yansıtır.",
      },
      {
        textTr: "Mahkemelerin geçmiş gözaltı arşivlerine dijital erişiminin hukuken yasaklanmış olması yüzünden.",
        whyTr:
          "Erişim yasağından söz edilmiyor; tam tersine modeller bu arşivlerle eğitildiği için sorun doğuyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "an ostensibly neutral formula quietly launders human bias into clinical objectivity",
    teacherNoteTr:
      "C2 eleştirisinde “ostensibly neutral” (görünürde tarafsız) ve “launders bias into objectivity” (önyargıyı nesnellik diye aklamak) çok güçlü retorik kalıplardır.",
  },
  {
    id: "lc-161",
    level: "C2",
    topicTr: "Federal ve Eyalet Yetki Çatışması",
    skill: "contrast",
    listeningLensTr:
      "Tek tip ulusal kuralların sağladığı kolaylık ile eyalet yetkisini kısıtlamanın kaybettirdiği şeyi karşılaştır.",
    sentences: [
      {
        en: "Interstate companies understandably lobby Congress for uniform federal standards instead of navigating fifty divergent state privacy laws.",
        breathGroups: [
          "Interstate companies understandably lobby Congress",
          "for uniform federal standards",
          "instead of navigating fifty divergent",
          "state privacy laws.",
        ],
        tr: "Eyaletler arası şirketler, elli farklı eyalet gizlilik yasasıyla uğraşmak yerine anlaşılır biçimde Kongre’den tek tip federal standartlar talep ediyor.",
      },
      {
        en: "Broad federal preemption certainly trims compliance overhead and clarifies baseline consumer protections nationwide.",
        breathGroups: [
          "Broad federal preemption",
          "certainly trims compliance overhead",
          "and clarifies baseline consumer protections",
          "nationwide.",
        ],
        tr: "Geniş federal üstünlük elbette uyum maliyetlerini azaltıyor ve ülke çapında asgari tüketici korumalarını netleştiriyor.",
      },
      {
        en: "Yet locking in a single national ceiling also silences the states that historically served as agile laboratories for stronger safeguards.",
        breathGroups: [
          "Yet locking in a single national ceiling",
          "also silences the states",
          "that historically served as agile laboratories",
          "for stronger safeguards.",
        ],
        tr: "Ne var ki tek bir ulusal tavanı kilitlemek, tarihsel olarak daha güçlü güvenceler için çevik laboratuvar işlevi gören eyaletleri de susturuyor.",
      },
    ],
    questionTr: "Konuşmacı tek tip federal üstünlük (preemption) yasalarında hangi bedele dikkat çekiyor?",
    options: [
      {
        textTr: "Eyaletler arası şirketlerin uyum maliyetlerinin elli farklı yasa yüzünden katlanarak artmasına.",
        whyTr:
          "Federal üstünlük maliyetleri artırmıyor, tam tersine “trims compliance overhead” diyerek azalttığını kabul ediyor.",
      },
      {
        textTr: "Daha güçlü yerel korumalar deneyen eyaletlerin politika laboratuvarı rolünün bastırılmasına.",
        whyTr:
          "Doğru: “silences the states that historically served as agile laboratories for stronger safeguards” bedelini net biçimde ifade ediyor.",
      },
      {
        textTr: "Ülke genelinde asgari tüketici korumalarının tamamen belirsiz hâle gelmesine.",
        whyTr:
          "İkinci cümlede asgari korumaları netleştirdiği (“clarifies baseline consumer protections”) açıkça belirtilmişti; sorun tavanın kilitlenmesi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "silences the states that historically served as agile laboratories for stronger safeguards",
    teacherNoteTr:
      "ABD anayasa hukukunda “federal preemption” (federal yasanın eyalet yasasını geçersiz kılması) ve “laboratories of democracy” tartışması C2 kamu politikasının temelidir.",
  },
  {
    id: "lc-162",
    level: "C2",
    topicTr: "Kentsel Isı Adası ve Ağaç Gölgeliği",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının sokak ağaçlarını neden estetik bir süsten öte kritik halk sağlığı altyapısı olarak tanımladığını dinle.",
    sentences: [
      {
        en: "Thermal satellite maps of American cities reveal afternoon temperature gaps exceeding ten degrees between blocks barely a mile apart.",
        breathGroups: [
          "Thermal satellite maps of American cities",
          "reveal afternoon temperature gaps",
          "exceeding ten degrees",
          "between blocks barely a mile apart.",
        ],
        tr: "Amerikan şehirlerinin termal uydu haritaları, birbirinden zar zor bir mil uzaklıktaki sokaklar arasında on dereceyi aşan öğleden sonra sıcaklık farkları gösteriyor.",
      },
      {
        en: "Those stark heat islands still mirror twentieth-century lending maps that starved certain neighborhoods of parks and shaded boulevards.",
        breathGroups: [
          "Those stark heat islands still mirror",
          "twentieth-century lending maps",
          "that starved certain neighborhoods",
          "of parks and shaded boulevards.",
        ],
        tr: "Bu keskin ısı adaları hâlâ belirli mahalleleri parklardan ve gölgeli bulvarlardan yoksun bırakan yirminci yüzyıl kredi haritalarını yansıtıyor.",
      },
      {
        en: "Seen through that lens, planting mature street canopies is scarcely civic ornament; it is lifesaving public-health infrastructure.",
        breathGroups: [
          "Seen through that lens,",
          "planting mature street canopies",
          "is scarcely civic ornament;",
          "it is lifesaving public-health infrastructure.",
        ],
        tr: "Bu mercekten bakıldığında olgun sokak ağaçları dikmek pek de kentsel bir süs değildir; hayat kurtaran bir halk sağlığı altyapısıdır.",
      },
    ],
    questionTr: "Konuşmacı şehir sokaklarına ağaç dikilmesini nasıl yeniden çerçeveliyor?",
    options: [
      {
        textTr: "Bütçeden yalnızca estetik görünümü iyileştirmek amacıyla ayrılan isteğe bağlı bir çevre düzenlemesi olarak.",
        whyTr:
          "“Is scarcely civic ornament” (pek de kentsel bir süs değildir) ifadesi bu bakış açısını doğrudan reddediyor.",
      },
      {
        textTr: "Yalnızca uydu haritalarındaki ölçüm hatalarını azaltmak için yapılan sembolik bir çalışma olarak.",
        whyTr:
          "Uydu haritalarındaki farklar gerçek sıcaklık farklarıdır, ölçüm hatası değildir.",
      },
      {
        textTr: "Tarihsel eşitsizlikle büyüyen tehlikeli sıcaklık farklarına karşı hayat kurtaran bir halk sağlığı altyapısı olarak.",
        whyTr:
          "Doğru: “is scarcely civic ornament; it is lifesaving public-health infrastructure” yeniden çerçevelemesini birebir veriyor.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "is scarcely civic ornament; it is lifesaving public-health infrastructure",
    teacherNoteTr:
      "C2 retoriğinde “Seen through that lens, X is scarcely Y; it is Z” yapısı, sıradan görünen bir konuyu yüksek etkili bir perspektife taşır.",
  },
];

