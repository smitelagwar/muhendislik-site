import type { ListeningPassage } from "./listening-comprehension-types";

/**
 * B1 ek parçaları (14 yeni parça: lc-57 – lc-70) ve B2 ek parçaları (14 yeni parça: lc-71 – lc-84).
 * Tümü güncel Amerikan İngilizcesi ve özenle kurulmuş Thought Groups ile hazırlanmıştır.
 */
export const LISTENING_PASSAGES_B1_B2: readonly ListeningPassage[] = [
  // ─────────────────────────── B1 Ek Parçalar (14 Parça: lc-57 – lc-70) ───────────────────────────
  {
    id: "lc-57",
    level: "B1",
    topicTr: "Kira Sözleşmesi Yenileme",
    skill: "condition-time",
    listeningLensTr:
      "Kira zammından kaçınmak için kiracının hangi süre ve sözleşme şartını kabul etmesi gerektiğini dinle.",
    sentences: [
      {
        en: "My landlord sent our lease renewal notice this morning with two options for next year.",
        breathGroups: [
          "My landlord sent",
          "our lease renewal notice this morning",
          "with two options for next year.",
        ],
        tr: "Ev sahibim bu sabah gelecek yıl için iki seçenek içeren kira yenileme bildirimimizi gönderdi.",
      },
      {
        en: "If we stay on a month-to-month plan, the rent jumps by one hundred fifty dollars starting in May.",
        breathGroups: [
          "If we stay",
          "on a month-to-month plan,",
          "the rent jumps by one hundred fifty dollars",
          "starting in May.",
        ],
        tr: "Aydan aya planda kalırsak kira mayıstan itibaren yüz elli dolar artıyor.",
      },
      {
        en: "However, if we sign a fresh twelve-month lease before April tenth, the rent stays completely unchanged.",
        breathGroups: [
          "However,",
          "if we sign a fresh twelve-month lease",
          "before April tenth,",
          "the rent stays completely unchanged.",
        ],
        tr: "Ancak on nisandan önce yeni bir on iki aylık sözleşme imzalarsak kira tamamen aynı kalıyor.",
      },
    ],
    questionTr: "Kiracı mevcut kira tutarını korumak için ne yapmalıdır?",
    options: [
      {
        textTr: "On nisandan önce yeni bir on iki aylık kira sözleşmesi imzalamalıdır.",
        whyTr:
          "Doğru: “sign a fresh twelve-month lease before April tenth” kiranın değişmemesinin kesin koşuludur.",
      },
      {
        textTr: "Mayıs ayına kadar aydan aya ödeme planına geçip beklemelidir.",
        whyTr:
          "Aydan aya plan kirayı sabit tutmaz; aksine mayısta yüz elli dolarlık artış getirir.",
      },
      {
        textTr: "Ev sahibine yüz elli dolarlık ek depozito ödeyip eski sözleşmeyi uzatmalıdır.",
        whyTr:
          "Ek depozitodan söz edilmedi; yüz elli dolar aydan aya plandaki aylık kira artışıdır.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "if we sign a fresh twelve-month lease before April tenth, the rent stays completely unchanged",
    teacherNoteTr:
      "Amerikan kira hukukunda “month-to-month” esnek ama genelde daha pahalı, “twelve-month lease” ise bir yıllık sabit sözleşmedir.",
  },
  {
    id: "lc-58",
    level: "B1",
    topicTr: "Oto Tamir Teklifi",
    skill: "negation-scope",
    listeningLensTr:
      "Tamircinin acil gördüğü parça ile birkaç ay daha bekleyebilecek parçayı birbirinden ayır.",
    sentences: [
      {
        en: "I dropped my car off at the repair shop because the brakes were squeaking on hills.",
        breathGroups: [
          "I dropped my car off",
          "at the repair shop",
          "because the brakes were squeaking on hills.",
        ],
        tr: "Frenler yokuşlarda gıcırdadığı için arabamı tamirciye bıraktım.",
      },
      {
        en: "The mechanic called back and said the front brake pads are worn thin and need replacing right away.",
        breathGroups: [
          "The mechanic called back",
          "and said the front brake pads",
          "are worn thin",
          "and need replacing right away.",
        ],
        tr: "Tamirci geri aradı ve ön fren balatalarının inceldiğini, hemen değiştirilmesi gerektiğini söyledi.",
      },
      {
        en: "The rear pads still have plenty of life left, though, so he told me not to waste money replacing all four today.",
        breathGroups: [
          "The rear pads still have",
          "plenty of life left, though,",
          "so he told me not to waste money",
          "replacing all four today.",
        ],
        tr: "Yine de arka balataların hâlâ epey ömrü varmış, bu yüzden bugün dördünü birden değiştirip para harcamamamı söyledi.",
      },
    ],
    questionTr: "Tamirci arabanın frenleri için ne önerdi?",
    options: [
      {
        textTr: "Güvenlik için ön ve arka dört balatanın tamamını bugün değiştirmeyi.",
        whyTr:
          "Tamirci dördünü birden değiştirip boşuna para harcamamasını özellikle söyledi (“not to waste money replacing all four”).",
      },
      {
        textTr: "Yalnızca aşınan ön balataları hemen değiştirip arka balataları şimdilik bırakmayı.",
        whyTr:
          "Doğru: Ön balatalar acil (“need replacing right away”), arka balataların ise hâlâ ömrü var.",
      },
      {
        textTr: "Ses yalnızca yokuşlarda çıktığı için hiçbir parçayı değiştirmemeyi.",
        whyTr:
          "Ön balataların inceldiğini ve hemen değişmesi gerektiğini belirtti.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "front brake pads are worn thin and need replacing right away",
    teacherNoteTr:
      "“Plenty of life left” (hâlâ epey ömrü var) gündelik Amerikan tamir/bakım dilinde parçanın henüz değiştirilmesine gerek olmadığını anlatır.",
  },
  {
    id: "lc-59",
    level: "B1",
    topicTr: "Aktarmalı Uçuş Değişikliği",
    skill: "real-cause",
    listeningLensTr:
      "Konuşmacının doğrudan uçuş yerine neden aktarmalı uçuşa razı olduğunu dinle.",
    sentences: [
      {
        en: "Our direct flight from Chicago to Seattle was canceled because of strong snowstorms at the hub.",
        breathGroups: [
          "Our direct flight",
          "from Chicago to Seattle",
          "was canceled",
          "because of strong snowstorms at the hub.",
        ],
        tr: "Chicago'dan Seattle'a doğrudan uçuşumuz merkezdeki şiddetli kar fırtınaları yüzünden iptal edildi.",
      },
      {
        en: "The gate agent offered us a nonstop seat tomorrow afternoon or a same-day flight with a short layover in Minneapolis.",
        breathGroups: [
          "The gate agent offered us",
          "a nonstop seat tomorrow afternoon",
          "or a same-day flight",
          "with a short layover in Minneapolis.",
        ],
        tr: "Kapı görevlisi bize yarın öğleden sonra aktarmasız bir koltuk ya da bugün Minneapolis'te kısa aktarmalı bir uçuş önerdi.",
      },
      {
        en: "Since my sister's graduation ceremony starts at nine tomorrow morning, we grabbed the connecting flight right away.",
        breathGroups: [
          "Since my sister's graduation ceremony",
          "starts at nine tomorrow morning,",
          "we grabbed the connecting flight",
          "right away.",
        ],
        tr: "Kız kardeşimin mezuniyet töreni yarın sabah dokuzda başladığı için aktarmalı uçuşu hemen kaptık.",
      },
    ],
    questionTr: "Konuşmacı neden Minneapolis aktarmalı uçuşu seçti?",
    options: [
      {
        textTr: "Yarın öğleden sonraki aktarmasız uçuşta hiç boş koltuk kalmadığı için.",
        whyTr:
          "Görevli o uçuşta da koltuk önerdi; ancak saatleri mezuniyete yetişmiyordu.",
      },
      {
        textTr: "Minneapolis'te yaşayan kız kardeşini yol üstünde kısa süreliğine görmek için.",
        whyTr:
          "Kız kardeşinin mezuniyeti Seattle'da; Minneapolis yalnızca kısa bir aktarma noktasıdır.",
      },
      {
        textTr: "Yarın sabah dokuzdaki mezuniyet törenine zamanında yetişebilmek için.",
        whyTr:
          "Doğru: “graduation ceremony starts at nine tomorrow morning” yarın öğleden sonraki uçuşu eleyip bugünkü aktarmalı uçuşu zorunlu kıldı.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "graduation ceremony starts at nine tomorrow morning, we grabbed the connecting flight",
    teacherNoteTr:
      "“Nonstop” (aktarmasız), “layover” (aktarma beklemesi) ve “connecting flight” (aktarmalı uçuş) havaalanı dinlemelerinde anahtar üçlüdür.",
  },
  {
    id: "lc-60",
    level: "B1",
    topicTr: "Sağlık Sigortası Katılım Payı",
    skill: "precision-detail",
    listeningLensTr:
      "Sigortanın karşıladığı kısım ile hastanın resepsiyonda ödeyeceği tutarı ayır.",
    sentences: [
      {
        en: "Before my physical therapy session, I called the clinic to make sure my health plan was in network.",
        breathGroups: [
          "Before my physical therapy session,",
          "I called the clinic",
          "to make sure",
          "my health plan was in network.",
        ],
        tr: "Fizik tedavi seansımdan önce sağlık sigortamın anlaşmalı olduğundan emin olmak için kliniği aradım.",
      },
      {
        en: "The billing clerk confirmed that insurance covers most of the visit, leaving only a thirty-dollar copay at check-in.",
        breathGroups: [
          "The billing clerk confirmed",
          "that insurance covers most of the visit,",
          "leaving only a thirty-dollar copay",
          "at check-in.",
        ],
        tr: "Fatura görevlisi sigortanın muayenenin büyük kısmını karşıladığını, girişte yalnızca otuz dolarlık katılım payı kaldığını doğruladı.",
      },
      {
        en: "She also reminded me to bring my primary doctor's referral letter so the claim goes through without delay.",
        breathGroups: [
          "She also reminded me",
          "to bring my primary doctor's referral letter",
          "so the claim goes through",
          "without delay.",
        ],
        tr: "Ayrıca sigorta talebinin gecikmeden onaylanması için aile hekimimin sevk belgesini getirmemi hatırlattı.",
      },
    ],
    questionTr: "Hastanın fizik tedavi randevusuna giderken bilmesi gereken doğru bilgi nedir?",
    options: [
      {
        textTr: "Girişte otuz dolar katılım payı ödeyecek ve sigorta onayı için doktor sevk belgesi getirecek.",
        whyTr:
          "Doğru: Hem “thirty-dollar copay at check-in” hem de “primary doctor's referral letter” gerekliliğini tam kapsar.",
      },
      {
        textTr: "Klinik sigorta ağı dışında olduğu için seans ücretinin tamamını kendisi ödeyecek.",
        whyTr:
          "Görevli sigortanın anlaşmalı olduğunu ve muayenenin büyük kısmını karşıladığını doğruladı.",
      },
      {
        textTr: "Aile hekiminin sevk belgesi olursa otuz dolarlık katılım payından muaf tutulacak.",
        whyTr:
          "Sevk belgesi katılım payını kaldırmıyor; yalnızca sigorta talebinin gecikmeden geçmesini sağlıyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "leaving only a thirty-dollar copay at check-in",
    teacherNoteTr:
      "ABD sağlık sisteminde “in network” (sigortayla anlaşmalı), “copay” (sabit katılım payı) ve “referral” (sevk belgesi) günlük hayatta sürekli geçer.",
  },
  {
    id: "lc-61",
    level: "B1",
    topicTr: "Serbest Çalışma Teslim Tarihi",
    skill: "self-correction",
    listeningLensTr:
      "Müşterinin eklediği yeni isteğin teslim gününü ve ücreti nasıl etkilediğine dikkat et.",
    sentences: [
      {
        en: "Originally, I agreed to deliver the client's website redesign by Thursday evening.",
        breathGroups: [
          "Originally,",
          "I agreed to deliver",
          "the client's website redesign",
          "by Thursday evening.",
        ],
        tr: "Başlangıçta müşterinin web sitesi yenilemesini perşembe akşamına kadar teslim etmeyi kabul etmiştim.",
      },
      {
        en: "Yesterday afternoon they asked to add an interactive pricing page that was not in our signed scope.",
        breathGroups: [
          "Yesterday afternoon",
          "they asked to add",
          "an interactive pricing page",
          "that was not in our signed scope.",
        ],
        tr: "Dün öğleden sonra, imzalanmış kapsamımızda bulunmayan etkileşimli bir fiyatlandırma sayfası eklememi istediler.",
      },
      {
        en: "I sent a polite note explaining I can build it, provided we move the final handoff to Monday and add a modest fee.",
        breathGroups: [
          "I sent a polite note explaining",
          "I can build it,",
          "provided we move the final handoff to Monday",
          "and add a modest fee.",
        ],
        tr: "Nihai teslimi pazartesiye kaydırmamız ve makul bir ek ücret eklememiz şartıyla bunu yapabileceğimi açıklayan nazik bir not gönderdim.",
      },
    ],
    questionTr: "Tasarımcı müşterinin son dakika isteğine nasıl yanıt verdi?",
    options: [
      {
        textTr: "Sözleşme dışında olduğu için yeni sayfayı yapmayı kesin biçimde reddetti.",
        whyTr:
          "Reddetmedi; “I can build it” diyerek belirli koşullarla yapabileceğini bildirdi.",
      },
      {
        textTr: "Teslimi pazartesiye çekmek ve makul bir ek ücret eklemek şartıyla kabul etti.",
        whyTr:
          "Doğru: “provided we move the final handoff to Monday and add a modest fee” iki şartı eksiksiz verir.",
      },
      {
        textTr: "Müşteriyi memnun etmek için yeni sayfayı ek ücret almadan perşembeye yetiştirmeye söz verdi.",
        whyTr:
          "Hem tarihi pazartesiye aldı hem de makul bir ek ücret istedi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "provided we move the final handoff to Monday and add a modest fee",
    teacherNoteTr:
      "“Signed scope” (imzalanmış iş kapsamı) ve “modest fee” (makul ek ücret) iş iletişiminin en doğal kalıplarındandır.",
  },
  {
    id: "lc-62",
    level: "B1",
    topicTr: "Banka Hesap Uyarısı",
    skill: "real-cause",
    listeningLensTr:
      "Hesabın eksiye düşmesinin dolandırıcılık mı yoksa başka bir sebepten mi kaynaklandığını dinle.",
    sentences: [
      {
        en: "When I saw a low-balance alert from my bank this morning, I worried someone had stolen my debit card.",
        breathGroups: [
          "When I saw a low-balance alert",
          "from my bank this morning,",
          "I worried someone had stolen",
          "my debit card.",
        ],
        tr: "Bu sabah bankamdan düşük bakiye uyarısı görünce birinin banka kartımı çaldığından endişelendim.",
      },
      {
        en: "After scrolling through the statement, I realized every single charge was legitimate.",
        breathGroups: [
          "After scrolling through the statement,",
          "I realized every single charge",
          "was legitimate.",
        ],
        tr: "Hesap dökümünü inceledikten sonra her bir harcamanın gerçek ve geçerli olduğunu fark ettim.",
      },
      {
        en: "My annual car insurance payment had renewed automatically two days earlier than I had put on my calendar.",
        breathGroups: [
          "My annual car insurance payment",
          "had renewed automatically",
          "two days earlier",
          "than I had put on my calendar.",
        ],
        tr: "Yıllık araç sigortası ödemem takvimime yazdığım tarihten iki gün önce otomatik olarak yenilenmişti.",
      },
    ],
    questionTr: "Konuşmacının banka bakiyesi aslında neden beklenmedik biçimde düştü?",
    options: [
      {
        textTr: "Banka kartı kopyalanıp bilgisi dışında küçük harcamalar yapıldığı için.",
        whyTr:
          "Bu sadece ilk endişesiydi; döküme bakınca tüm harcamaların geçerli (“legitimate”) olduğunu gördü.",
      },
      {
        textTr: "Banka teknik bir hata yüzünden aynı sigorta ücretini iki kez çektiği için.",
        whyTr:
          "Çift çekim olmadı; tek ödeme takvime not edilenden iki gün erken çekildi.",
      },
      {
        textTr: "Yıllık araç sigortası takvime yazdığından iki gün erken otomatik yenilendiği için.",
        whyTr:
          "Doğru: “annual car insurance payment had renewed automatically two days earlier” gerçek sebebi açıklar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "annual car insurance payment had renewed automatically two days earlier",
    teacherNoteTr:
      "“I worried ... After scrolling ..., I realized ...” akışı ilk paniği ortadan kaldırıp gerçek açıklamayı getirir.",
  },
  {
    id: "lc-63",
    level: "B1",
    topicTr: "Yemek Atölyesi Deneyimi",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının yemek kursunu ne kadar faydalı bulduğunu ve özellikle neyi takdir ettiğini yakala.",
    sentences: [
      {
        en: "I signed up for a weekend Thai cooking workshop mostly to do something fun with my cousin.",
        breathGroups: [
          "I signed up",
          "for a weekend Thai cooking workshop",
          "mostly to do something fun",
          "with my cousin.",
        ],
        tr: "Hafta sonu Tayland mutfağı atölyesine çoğunlukla kuzenimle eğlenceli bir şey yapmak için kaydoldum.",
      },
      {
        en: "Honestly, I did not expect to learn much in a single three-hour session.",
        breathGroups: [
          "Honestly,",
          "I did not expect to learn much",
          "in a single three-hour session.",
        ],
        tr: "Dürüst olmak gerekirse tek bir üç saatlik oturumda pek bir şey öğrenmeyi beklemiyordum.",
      },
      {
        en: "Yet the chef broke down how to balance sweet, sour, and salty flavors so clearly that I have already cooked three dishes from scratch this week.",
        breathGroups: [
          "Yet the chef broke down",
          "how to balance sweet, sour, and salty flavors",
          "so clearly",
          "that I have already cooked three dishes",
          "from scratch this week.",
        ],
        tr: "Yine de şef tatlı, ekşi ve tuzlu tatları nasıl dengeleyeceğimizi o kadar net anlattı ki bu hafta şimdiden sıfırdan üç yemek pişirdim.",
      },
    ],
    questionTr: "Konuşmacının Tayland yemek atölyesi hakkındaki izlenimi nedir?",
    options: [
      {
        textTr: "Başta az şey beklese de şefin net anlatımı sayesinde evde hemen yemek yapacak kadar faydalandı.",
        whyTr:
          "Doğru: “did not expect to learn much” beklentisinin aksine “so clearly that I have already cooked three dishes” güçlü memnuniyeti gösterir.",
      },
      {
        textTr: "Üç saatlik süre çok kısa kaldığı için tarifleri evde kendi başına deneyemedi.",
        whyTr:
          "Tam tersine bu hafta şimdiden sıfırdan üç yemek pişirdi (“cooked three dishes from scratch”).",
      },
      {
        textTr: "Kuzeniyle eğlendi ama kullanılan malzemeleri markette bulmak zor olduğu için tekrar yapmadı.",
        whyTr:
          "Malzeme zorluğundan bahsedilmedi ve tarifleri evde aktif olarak uyguladı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "so clearly that I have already cooked three dishes from scratch this week",
    teacherNoteTr:
      "“Break down” (karmaşık bir şeyi anlaşılır parçalara ayırıp açıklamak) ve “from scratch” (hazır sos kullanmadan sıfırdan yapmak) çok sık kullanılan kalıplardır.",
  },
  {
    id: "lc-64",
    level: "B1",
    topicTr: "Komşu Tadilat Saati",
    skill: "contrast",
    listeningLensTr:
      "Komşunun tadilat yapmasına itiraz mı ediliyor, yoksa tek sorun hangi zaman dilimi mi?",
    sentences: [
      {
        en: "Our upstairs neighbor is remodeling his kitchen this month, and we completely understand that construction makes noise.",
        breathGroups: [
          "Our upstairs neighbor",
          "is remodeling his kitchen this month,",
          "and we completely understand",
          "that construction makes noise.",
        ],
        tr: "Üst kattaki komşumuz bu ay mutfağını yeniliyor ve inşaatın gürültü çıkardığını tamamen anlıyoruz.",
      },
      {
        en: "During weekday afternoons, drilling and hammering hardly bother us at all.",
        breathGroups: [
          "During weekday afternoons,",
          "drilling and hammering",
          "hardly bother us at all.",
        ],
        tr: "Hafta içi öğleden sonraları matkap ve çekiç sesi bizi neredeyse hiç rahatsız etmiyor.",
      },
      {
        en: "What pushed us to leave a polite note was the contractor starting power saws at seven on Sunday morning, two hours before building quiet hours end.",
        breathGroups: [
          "What pushed us to leave a polite note",
          "was the contractor",
          "starting power saws",
          "at seven on Sunday morning,",
          "two hours before building quiet hours end.",
        ],
        tr: "Bizi nazik bir not bırakmaya iten şey, ustanın pazar sabahı saat yedide, yani apartmanın sessiz saatleri bitmeden iki saat önce elektrikli testere çalıştırmasıydı.",
      },
    ],
    questionTr: "Konuşmacı üst komşusuna neden nazik bir not bıraktı?",
    options: [
      {
        textTr: "Hafta içi öğleden sonraları matkap sesi yüzünden evden çalışamadığı için.",
        whyTr:
          "Hafta içi öğleden sonraların neredeyse hiç rahatsız etmediği (“hardly bother us at all”) açıkça belirtildi.",
      },
      {
        textTr: "Usta pazar sabahı apartmanın sessiz saatleri bitmeden saat yedide testere çalıştırdığı için.",
        whyTr:
          "Doğru: “starting power saws at seven on Sunday morning, two hours before building quiet hours end” tek tetikleyici nedendir.",
      },
      {
        textTr: "Komşusu apartman yönetiminden izin almadan mutfak yenilemesine başladığı için.",
        whyTr:
          "Yönetim izninden hiç bahsedilmedi; şikâyet yalnızca pazar sabahı çok erken başlanmasıyla ilgili.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "starting power saws at seven on Sunday morning, two hours before building quiet hours end",
    teacherNoteTr:
      "“What pushed us to ... was ...” cümlesi önceki anlayışlı tonu bitirip asıl şikâyet noktasını merkeze yerleştirir.",
  },
  {
    id: "lc-65",
    level: "B1",
    topicTr: "Gönüllü Sahil Temizliği",
    skill: "condition-time",
    listeningLensTr:
      "Katılımcılara hangi malzemelerin sağlanacağını ve kendilerinin ne getirmesi gerektiğini ayır.",
    sentences: [
      {
        en: "Thank you all for signing up for Saturday's shoreline cleanup at Bayview Beach.",
        breathGroups: [
          "Thank you all for signing up",
          "for Saturday's shoreline cleanup",
          "at Bayview Beach.",
        ],
        tr: "Cumartesi günkü Bayview Plajı sahil temizliğine kaydolduğunuz için hepinize teşekkürler.",
      },
      {
        en: "Our volunteer team will hand out thick work gloves, grabbers, and biodegradable trash bags at the north pavilion starting at eight thirty.",
        breathGroups: [
          "Our volunteer team will hand out",
          "thick work gloves, grabbers,",
          "and biodegradable trash bags",
          "at the north pavilion",
          "starting at eight thirty.",
        ],
        tr: "Gönüllü ekibimiz saat sekiz otuzdan itibaren kuzey çardakta kalın iş eldivenleri, çöp maşaları ve doğada çözünür çöp poşetleri dağıtacak.",
      },
      {
        en: "Please wear closed-toe sneakers and bring your own refillable water bottle, since we are skipping single-use plastic cups.",
        breathGroups: [
          "Please wear closed-toe sneakers",
          "and bring your own refillable water bottle,",
          "since we are skipping",
          "single-use plastic cups.",
        ],
        tr: "Tek kullanımlık plastik bardak kullanmadığımız için lütfen kapalı spor ayakkabı giyin ve kendi doldurulabilir su mataranızı getirin.",
      },
    ],
    questionTr: "Etkinliğe katılacak gönüllülerin kendilerinin ne getirmesi gerekiyor?",
    options: [
      {
        textTr: "Kalın iş eldivenleri ve doğada çözünür büyük çöp poşetleri.",
        whyTr:
          "Eldivenler ve poşetler gönüllü ekibi tarafından kuzey çardakta ücretsiz dağıtılacak.",
      },
      {
        textTr: "Diğer gönüllülerle paylaşmak üzere tek kullanımlık plastik bardaklar.",
        whyTr:
          "Tam tersine etkinlikte tek kullanımlık plastik bardak özellikle kullanılmıyor (“skipping single-use plastic cups”).",
      },
      {
        textTr: "Kapalı spor ayakkabı giyip kendi doldurulabilir su mataralarını getirmeliler.",
        whyTr:
          "Doğru: “wear closed-toe sneakers and bring your own refillable water bottle” katılımcı sorumluluğunu verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "wear closed-toe sneakers and bring your own refillable water bottle",
    teacherNoteTr:
      "Organizasyon duyurularında “will hand out” (biz vereceğiz) ile “bring your own” (kendin getir) ayrımını net tut.",
  },
  {
    id: "lc-66",
    level: "B1",
    topicTr: "İnternet Paketi İndirimi",
    skill: "precision-detail",
    listeningLensTr:
      "Fatura artışının neden yaşandığını ve müşteri temsilcisinin nasıl bir çözüm sunduğunu yakala.",
    sentences: [
      {
        en: "My home internet bill jumped from fifty-five to eighty dollars last month because my first-year promotional rate expired.",
        breathGroups: [
          "My home internet bill jumped",
          "from fifty-five to eighty dollars last month",
          "because my first-year promotional rate expired.",
        ],
        tr: "Ev interneti faturam geçen ay ilk yıl promosyon tarifem bittiği için elli beş dolardan seksen dolara fırladı.",
      },
      {
        en: "I called customer support ready to cancel and switch to a rival fiber provider on our street.",
        breathGroups: [
          "I called customer support",
          "ready to cancel",
          "and switch to a rival fiber provider",
          "on our street.",
        ],
        tr: "İptal edip sokağımızdaki rakip fiber sağlayıcıya geçmeye hazır şekilde müşteri hizmetlerini aradım.",
      },
      {
        en: "Instead of losing my account, the agent locked in a sixty-dollar rate for another year with the exact same download speed.",
        breathGroups: [
          "Instead of losing my account,",
          "the agent locked in",
          "a sixty-dollar rate for another year",
          "with the exact same download speed.",
        ],
        tr: "Temsilci hesabımı kaybetmek yerine aynı indirme hızıyla bir yıl daha geçerli altmış dolarlık bir tarife sabitledi.",
      },
    ],
    questionTr: "Müşteri hizmetleriyle yapılan görüşme nasıl sonuçlandı?",
    options: [
      {
        textTr: "Aynı internet hızını koruyarak bir yıl boyunca altmış dolarlık yeni tarifede anlaştılar.",
        whyTr:
          "Doğru: “locked in a sixty-dollar rate for another year with the exact same download speed” sonucu eksiksiz verir.",
      },
      {
        textTr: "Müşteri hesabını iptal edip sokağındaki rakip fiber sağlayıcıya geçti.",
        whyTr:
          "Geçmeye hazırdı ama temsilci yeni teklif sununca mevcut hesabında kaldı.",
      },
      {
        textTr: "Faturası eski fiyat olan elli beş dolara indi ancak internet hızı düşürüldü.",
        whyTr:
          "Yeni fiyat 55 değil 60 dolar ve indirme hızı düşürülmedi (“exact same download speed”).",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "locked in a sixty-dollar rate for another year with the exact same download speed",
    teacherNoteTr:
      "“Lock in a rate” bir fiyatı/tarifeyi belirli bir süre için sabitlemek demektir.",
  },
  {
    id: "lc-67",
    level: "B1",
    topicTr: "Yeni Yazılım Geçişi",
    skill: "contrast",
    listeningLensTr:
      "Ekipteki herkesin ilk tepkisiyle eğitimden sonraki değerlendirmesini karşılaştır.",
    sentences: [
      {
        en: "When our manager announced we were switching to a new project tracker, half the team groaned about learning another tool.",
        breathGroups: [
          "When our manager announced",
          "we were switching to a new project tracker,",
          "half the team groaned",
          "about learning another tool.",
        ],
        tr: "Müdürümüz yeni bir proje takip aracına geçtiğimizi duyurduğunda ekibin yarısı başka bir araç öğrenme fikrine ofladı.",
      },
      {
        en: "The first week felt clunky because old spreadsheets did not import cleanly on the first try.",
        breathGroups: [
          "The first week felt clunky",
          "because old spreadsheets",
          "did not import cleanly",
          "on the first try.",
        ],
        tr: "Eski tablolar ilk denemede düzgün aktarılamadığı için ilk hafta hantal geçti.",
      },
      {
        en: "Now that the templates are set up, though, our Monday status meetings take fifteen minutes instead of a full hour.",
        breathGroups: [
          "Now that the templates are set up, though,",
          "our Monday status meetings",
          "take fifteen minutes",
          "instead of a full hour.",
        ],
        tr: "Şablonlar kurulduğundan beri pazartesi durum toplantılarımız tam bir saat yerine on beş dakika sürüyor.",
      },
    ],
    questionTr: "Yeni proje takip aracına geçmenin şu anki etkisi nedir?",
    options: [
      {
        textTr: "Tablolar hâlâ aktarılamadığı için ekip eski sisteme geri dönmeye karar verdi.",
        whyTr:
          "Aktarım sorunu ilk haftadaydı; şablonlar artık kurulu ve araç aktif kullanılıyor.",
      },
      {
        textTr: "Başta zahmetli olsa da artık pazartesi toplantıları bir saatten on beş dakikaya indi.",
        whyTr:
          "Doğru: “first week felt clunky” sonrası “take fifteen minutes instead of a full hour” net kazanımı gösterir.",
      },
      {
        textTr: "Ekip aracı sevdi ama pazartesi toplantılarını tamamen kaldırmak zorunda kaldı.",
        whyTr:
          "Toplantılar kaldırılmadı; yalnızca bir saatten on beş dakikaya kısaldı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "our Monday status meetings take fifteen minutes instead of a full hour",
    teacherNoteTr:
      "“Now that ...” (-diğine göre / artık ... olduğuna göre) başlangıçtaki geçiş sancısı ile yeni normali birbirinden ayırır.",
  },
  {
    id: "lc-68",
    level: "B1",
    topicTr: "Müze Gece Etkinliği",
    skill: "negation-scope",
    listeningLensTr:
      "Müzenin cuma akşamı saat kaçta kapandığını ve hangi yaş grubuna açık olduğunu dinle.",
    sentences: [
      {
        en: "Normally the art museum closes its doors at five, which makes weekday visits tough for people with full-time jobs.",
        breathGroups: [
          "Normally the art museum",
          "closes its doors at five,",
          "which makes weekday visits tough",
          "for people with full-time jobs.",
        ],
        tr: "Normalde sanat müzesi kapılarını beşte kapatıyor, bu da tam zamanlı çalışanlar için hafta içi ziyareti zorlaştırıyor.",
      },
      {
        en: "Every Friday evening, however, the main wing stays open until nine with live acoustic music in the courtyard.",
        breathGroups: [
          "Every Friday evening, however,",
          "the main wing stays open until nine",
          "with live acoustic music",
          "in the courtyard.",
        ],
        tr: "Ancak her cuma akşamı ana kanat avluda canlı akustik müzik eşliğinde dokuza kadar açık kalıyor.",
      },
      {
        en: "Note that the children's workshop downstairs still closes at five, and outside food is not permitted inside the galleries.",
        breathGroups: [
          "Note that the children's workshop downstairs",
          "still closes at five,",
          "and outside food is not permitted",
          "inside the galleries.",
        ],
        tr: "Alt kattaki çocuk atölyesinin yine beşte kapandığını ve galerilere dışarıdan yiyecek sokulmadığını unutmayın.",
      },
    ],
    questionTr: "Sanat müzesinin cuma akşamı uygulaması hakkında hangisi doğrudur?",
    options: [
      {
        textTr: "Çocuk atölyesi dâhil müzenin tüm bölümleri akşam dokuza kadar açık kalır.",
        whyTr:
          "Alt kattaki çocuk atölyesi yine saat beşte kapanıyor (“still closes at five”).",
      },
      {
        textTr: "Ziyaretçiler müzik eşliğinde dışarıdan getirdikleri atıştırmalıkları galeride yiyebilir.",
        whyTr:
          "Galerilere dışarıdan yiyecek getirilmesi açıkça yasaklandı (“outside food is not permitted”).",
      },
      {
        textTr: "Ana kanat avluda canlı müzikle dokuza kadar açıkken alt kattaki çocuk atölyesi beşte kapanır.",
        whyTr:
          "Doğru: Hem ana kanadın uzatılmış saatini hem de çocuk atölyesinin istisnasını tam verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "main wing stays open until nine",
    teacherNoteTr:
      "“Note that ...” (şunu unutmayın ki...) uyarı cümlesi neredeyse her zaman bir istisna veya kısıtlama getirir.",
  },
  {
    id: "lc-69",
    level: "B1",
    topicTr: "Araba Kiralama Sigortası",
    skill: "self-correction",
    listeningLensTr:
      "Konuşmacının kiralama masasındaki ek sigortayı neden reddettiğine dikkat et.",
    sentences: [
      {
        en: "At the airport rental counter, the agent offered me an extra collision waiver for twenty-eight dollars a day.",
        breathGroups: [
          "At the airport rental counter,",
          "the agent offered me",
          "an extra collision waiver",
          "for twenty-eight dollars a day.",
        ],
        tr: "Havaalanı araç kiralama bankosunda görevli bana günlüğü yirmi sekiz dolara ek çarpışma güvencesi önerdi.",
      },
      {
        en: "I almost said yes just to avoid worrying while driving in an unfamiliar city.",
        breathGroups: [
          "I almost said yes",
          "just to avoid worrying",
          "while driving in an unfamiliar city.",
        ],
        tr: "Tanımadığım bir şehirde araç kullanırken endişelenmemek için neredeyse evet diyordum.",
      },
      {
        en: "Before signing, I checked my travel credit card benefits on my phone and saw that primary rental coverage was already included at no extra cost.",
        breathGroups: [
          "Before signing,",
          "I checked my travel credit card benefits",
          "on my phone",
          "and saw that primary rental coverage",
          "was already included",
          "at no extra cost.",
        ],
        tr: "İmzalamadan önce telefonumdan seyahat kredi kartımın avantajlarına baktım ve birincil kiralama güvencesinin ek ücret olmadan zaten dâhil olduğunu gördüm.",
      },
    ],
    questionTr: "Konuşmacı günlük yirmi sekiz dolarlık ek güvenceyi neden almadı?",
    options: [
      {
        textTr: "Seyahat kredi kartının ek ücret olmadan birincil kiralama güvencesini zaten kapsadığını gördüğü için.",
        whyTr:
          "Doğru: “primary rental coverage was already included at no extra cost” ek sigortayı gereksiz kıldı.",
      },
      {
        textTr: "Şehri çok iyi tanıdığı ve kaza riskinin düşük olduğuna inandığı için.",
        whyTr:
          "Tam tersine tanımadığı bir şehirde (“unfamiliar city”) araç kullanacaktı.",
      },
      {
        textTr: "Kiralama şirketi bu güvenceyi zaten araç fiyatına ücretsiz olarak eklediği için.",
        whyTr:
          "Güvenceyi ücretsiz veren kiralama şirketi değil, konuşmacının kendi seyahat kredi kartıydı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "primary rental coverage was already included at no extra cost",
    teacherNoteTr:
      "“Almost said yes” eylemin son anda durdurulduğunu gösterir; “at no extra cost” ek ücret olmadığını belirtir.",
  },
  {
    id: "lc-70",
    level: "B1",
    topicTr: "Güneş Enerjili Çatı Kurulumu",
    skill: "real-cause",
    listeningLensTr:
      "Ailenin güneş paneli kurulumunu bu bahar neden sonbahara ertelediğini dinle.",
    sentences: [
      {
        en: "We met with a solar installer last week and loved how much the panels would trim our monthly electric bill.",
        breathGroups: [
          "We met with a solar installer last week",
          "and loved how much the panels",
          "would trim our monthly electric bill.",
        ],
        tr: "Geçen hafta bir güneş enerjisi kurulumcusuyla görüştük ve panellerin aylık elektrik faturamızı ne kadar azaltacağına bayıldık.",
      },
      {
        en: "Our loan approval and city permit both came back faster than anyone expected.",
        breathGroups: [
          "Our loan approval and city permit",
          "both came back",
          "faster than anyone expected.",
        ],
        tr: "Hem kredi onayımız hem de belediye iznimiz herkesin beklediğinden daha hızlı çıktı.",
      },
      {
        en: "Still, the inspector pointed out that our twenty-year-old roof shingles have only two winters left, so we are replacing the roof first before mounting anything.",
        breathGroups: [
          "Still, the inspector pointed out",
          "that our twenty-year-old roof shingles",
          "have only two winters left,",
          "so we are replacing the roof first",
          "before mounting anything.",
        ],
        tr: "Yine de denetçi yirmi yıllık çatı kiremitlerimizin yalnızca iki kışlık ömrü kaldığını belirtti, bu yüzden hiçbir şey monte etmeden önce çatıyı yeniliyoruz.",
      },
    ],
    questionTr: "Aile güneş panellerini neden hemen taktırmıyor?",
    options: [
      {
        textTr: "Belediye izni ve kredi onayı beklenenden çok daha uzun sürdüğü için.",
        whyTr:
          "Tam tersi: ikisi de beklenenden hızlı çıktı (“faster than anyone expected”).",
      },
      {
        textTr: "Panellerin aylık elektrik faturasını yeterince düşürmeyeceğini gördükleri için.",
        whyTr:
          "Faturayı ne kadar düşüreceğini çok beğendiler (“loved how much”).",
      },
      {
        textTr: "Eski çatı kaplamalarının ömrü dolmak üzere olduğu için önce çatıyı yenileyeceklerinden.",
        whyTr:
          "Doğru: “roof shingles have only two winters left, so we are replacing the roof first” asıl erteleme nedenidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "roof shingles have only two winters left, so we are replacing the roof first",
    teacherNoteTr:
      "“Trim a bill” (faturayı belirgin biçimde azaltmak) ve “point out” (dikkat çekmek/belirtmek) günlük Amerikan kullanımında çok yaygındır.",
  },

  // ─────────────────────────── B2 Ek Parçalar (14 Parça: lc-71 – lc-84) ───────────────────────────
  {
    id: "lc-71",
    level: "B2",
    topicTr: "Ev Ekspertiz Raporu",
    skill: "contrast",
    listeningLensTr:
      "Evin kozmetik kusurlarıyla pazarlık konusu yapılan gerçek teknik sorun arasındaki farkı ayır.",
    sentences: [
      {
        en: "The home inspection report listed nearly thirty minor items, from peeling hallway paint to loose cabinet hinges.",
        breathGroups: [
          "The home inspection report",
          "listed nearly thirty minor items,",
          "from peeling hallway paint",
          "to loose cabinet hinges.",
        ],
        tr: "Ev ekspertiz raporu, soyulan koridor boyasından gevşek dolap menteşelerine kadar neredeyse otuz küçük kalem sıraladı.",
      },
      {
        en: "Our real estate agent advised us not to sweat the cosmetic flaws, since every older house has them.",
        breathGroups: [
          "Our real estate agent advised us",
          "not to sweat the cosmetic flaws,",
          "since every older house has them.",
        ],
        tr: "Emlak danışmanımız her eski evde bulunduğu için kozmetik kusurları dert etmememizi öğütledi.",
      },
      {
        en: "Instead, we focused our counteroffer squarely on the outdated electrical panel, and the sellers agreed to credit us four thousand dollars at closing.",
        breathGroups: [
          "Instead,",
          "we focused our counteroffer squarely",
          "on the outdated electrical panel,",
          "and the sellers agreed to credit us",
          "four thousand dollars at closing.",
        ],
        tr: "Bunun yerine karşı teklifimizi doğrudan eskiyen elektrik panosuna odakladık ve satıcılar tapu kapanışında bize dört bin dolar indirim yapmayı kabul etti.",
      },
    ],
    questionTr: "Alıcılar satıcılardan dört bin dolarlık indirimi hangi gerekçeyle aldı?",
    options: [
      {
        textTr: "Boya ve dolap menteşeleri dâhil otuz küçük kozmetik kusuru tek tek fiyatlandırarak.",
        whyTr:
          "Danışman kozmetik kusurları büyütmemelerini önerdi ve karşı teklifte onlara odaklanılmadı.",
      },
      {
        textTr: "Karşı tekliflerini doğrudan eski elektrik panosunun yenilenmesine odaklayarak.",
        whyTr:
          "Doğru: “focused our counteroffer squarely on the outdated electrical panel” pazarlığın tek ana dayanağını verir.",
      },
      {
        textTr: "Evin yapısında ciddi temel çatlağı çıkınca satışı iptal etme tehdidiyle.",
        whyTr:
          "Temel çatlağından veya satışı iptal tehdidinden hiç söz edilmedi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "focused our counteroffer squarely on the outdated electrical panel",
    teacherNoteTr:
      "“Not to sweat something” (küçük şeyleri dert etmemek) ve “credit at closing” (satış kapanışında tutardan düşmek) ABD emlak dilinin yerleşik ifadeleridir.",
  },
  {
    id: "lc-72",
    level: "B2",
    topicTr: "Podcast Format Değişikliği",
    skill: "real-cause",
    listeningLensTr:
      "Dinlenme sayısının değil, hangi metriğin ekibi bölümleri kısaltmaya yönelttiğini dinle.",
    sentences: [
      {
        en: "When we launched our weekly history podcast, total downloads climbed steadily for the first eight months.",
        breathGroups: [
          "When we launched",
          "our weekly history podcast,",
          "total downloads climbed steadily",
          "for the first eight months.",
        ],
        tr: "Haftalık tarih podcast'imizi başlattığımızda toplam indirme sayısı ilk sekiz ay boyunca istikrarlı biçimde yükseldi.",
      },
      {
        en: "Digging into listener retention charts, however, revealed that over sixty percent of people dropped off halfway through our ninety-minute episodes.",
        breathGroups: [
          "Digging into listener retention charts, however,",
          "revealed that over sixty percent of people",
          "dropped off halfway",
          "through our ninety-minute episodes.",
        ],
        tr: "Ancak dinleyici tutma grafiklerini derinlemesine incelemek, doksan dakikalık bölümlerin yarısında insanların yüzde altmışından fazlasının dinlemeyi bıraktığını ortaya çıkardı.",
      },
      {
        en: "Splitting each topic into two tighter thirty-five-minute installments doubled our completion rate without sacrificing research depth.",
        breathGroups: [
          "Splitting each topic",
          "into two tighter thirty-five-minute installments",
          "doubled our completion rate",
          "without sacrificing research depth.",
        ],
        tr: "Her konuyu daha sıkı iki adet otuz beş dakikalık bölüme bölmek, araştırma derinliğinden ödün vermeden bitirme oranımızı ikiye katladı.",
      },
    ],
    questionTr: "Podcast ekibi bölüm uzunluğunu neden değiştirdi?",
    options: [
      {
        textTr: "İlk sekiz ayda toplam indirme sayıları hızla düşmeye başladığı için.",
        whyTr:
          "Toplam indirmeler düşmedi; tam tersine sekiz ay boyunca istikrarlı biçimde arttı (“climbed steadily”).",
      },
      {
        textTr: "Araştırma yükünü azaltıp daha yüzeysel ve hızlı konulara geçmek için.",
        whyTr:
          "Araştırma derinliğinden ödün verilmedi (“without sacrificing research depth”); yalnızca iki bölüme bölündü.",
      },
      {
        textTr: "Dinleyicilerin büyük kısmı doksan dakikalık bölümlerin yarısında bıraktığı için.",
        whyTr:
          "Doğru: “over sixty percent of people dropped off halfway through our ninety-minute episodes” değişikliğin gerçek verisidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "over sixty percent of people dropped off halfway through our ninety-minute episodes",
    teacherNoteTr:
      "“Drop off” (izlemeyi/dinlemeyi yarıda bırakmak) ve “completion rate” (bitirme oranı) dijital medya analizinde kritik kavramlardır.",
  },
  {
    id: "lc-73",
    level: "B2",
    topicTr: "Elektrikli Araç Şarj İstasyonu",
    skill: "condition-time",
    listeningLensTr:
      "Eyalet teşvikinden yararlanmak için hangi iki şartın birlikte sağlanması gerektiğini yakala.",
    sentences: [
      {
        en: "Our utility company now offers a five-hundred-dollar rebate for homeowners who install a fast home charger for electric vehicles.",
        breathGroups: [
          "Our utility company now offers",
          "a five-hundred-dollar rebate",
          "for homeowners who install",
          "a fast home charger for electric vehicles.",
        ],
        tr: "Elektrik dağıtım şirketimiz artık elektrikli araçlar için hızlı ev şarjı kuran ev sahiplerine beş yüz dolarlık geri ödeme sunuyor.",
      },
      {
        en: "To qualify, the hardware must be wired by a licensed electrician rather than plugged into an existing dryer outlet.",
        breathGroups: [
          "To qualify,",
          "the hardware must be wired",
          "by a licensed electrician",
          "rather than plugged into",
          "an existing dryer outlet.",
        ],
        tr: "Hak kazanmak için cihazın mevcut kurutma makinesi prizine takılmak yerine lisanslı bir elektrikçi tarafından doğrudan kablolanması gerekiyor.",
      },
      {
        en: "Applicants also have to enroll in off-peak overnight charging so the neighborhood grid is not strained during hot late afternoons.",
        breathGroups: [
          "Applicants also have to enroll",
          "in off-peak overnight charging",
          "so the neighborhood grid is not strained",
          "during hot late afternoons.",
        ],
        tr: "Başvuranların ayrıca sıcak öğleden sonraları mahalle şebekesini zorlamamak için gece düşük talep tarifesine kaydolması şart.",
      },
    ],
    questionTr: "Beş yüz dolarlık geri ödemeyi alabilmek için hangi şartlar gerekiyor?",
    options: [
      {
        textTr: "Lisanslı elektrikçiyle kablolu kurulum yaptırmak ve gece düşük talep şarj tarifesine kaydolmak.",
        whyTr:
          "Doğru: Hem “wired by a licensed electrician” hem de “enroll in off-peak overnight charging” koşulunu eksiksiz birleştirir.",
      },
      {
        textTr: "Cihazı mevcut kurutma makinesi prizine takıp yalnızca öğleden sonraları şarj etmek.",
        whyTr:
          "İki açıdan da tam tersi: kurutma prizine takmak kabul edilmiyor ve öğleden sonra yerine gece şarjı isteniyor.",
      },
      {
        textTr: "Evdeki elektrikli aracın yeni model olması ve faturanın beş yüz doları aşması.",
        whyTr:
          "Araç model yılı veya fatura alt sınırı şartı hiç geçmedi; beş yüz dolar geri ödeme tutarıdır.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "wired by a licensed electrician",
    teacherNoteTr:
      "“Off-peak” (yoğun olmayan tarife saatleri) ve “rebate” (satın alma sonrası geri ödeme) enerji ve finans konuşmalarında sık geçer.",
  },
  {
    id: "lc-74",
    level: "B2",
    topicTr: "Tedarik Zinciri Yedekleme",
    skill: "contrast",
    listeningLensTr:
      "İkinci tedarikçiye geçmenin kısa vadeli maliyetiyle uzun vadeli faydasını karşılaştır.",
    sentences: [
      {
        en: "For six years our bakery bought all of its packaging from a single regional supplier that offered the lowest unit price.",
        breathGroups: [
          "For six years",
          "our bakery bought all of its packaging",
          "from a single regional supplier",
          "that offered the lowest unit price.",
        ],
        tr: "Altı yıl boyunca fırınımız tüm ambalajını en düşük birim fiyatı sunan tek bir bölgesel tedarikçiden aldı.",
      },
      {
        en: "When a storm knocked out their main factory right before Thanksgiving, we scrambled for days to find plain boxes at triple the usual cost.",
        breathGroups: [
          "When a storm knocked out their main factory",
          "right before Thanksgiving,",
          "we scrambled for days",
          "to find plain boxes",
          "at triple the usual cost.",
        ],
        tr: "Şükran Günü'nden hemen önce bir fırtına ana fabrikalarını devre dışı bırakınca, normal fiyatın üç katına düz kutu bulabilmek için günlerce koşturduk.",
      },
      {
        en: "We now split orders across two suppliers; our everyday unit cost is four percent higher, yet a single disruption can no longer stall holiday sales.",
        breathGroups: [
          "We now split orders",
          "across two suppliers;",
          "our everyday unit cost is four percent higher,",
          "yet a single disruption",
          "can no longer stall holiday sales.",
        ],
        tr: "Artık siparişleri iki tedarikçiye bölüyoruz; günlük birim maliyetimiz yüzde dört daha yüksek ama tek bir aksaklık artık tatil satışlarını durduramıyor.",
      },
    ],
    questionTr: "Fırın yeni tedarik stratejisinde nasıl bir denge kurdu?",
    options: [
      {
        textTr: "Birim maliyetini yüzde dört düşürmek için tek bir daha büyük fabrikayla anlaştı.",
        whyTr:
          "Birim maliyet düşmedi, yüzde dört arttı ve tek tedarikçi yerine iki tedarikçiye geçildi.",
      },
      {
        textTr: "Yüzde dört daha yüksek birim maliyeti göze alıp tek bir aksaklığa karşı siparişleri iki tedarikçiye böldü.",
        whyTr:
          "Doğru: Küçük maliyet artışı (“four percent higher”) karşılığında kesinti riskini ortadan kaldırdı.",
      },
      {
        textTr: "Şükran Günü yoğunluğundan kaçınmak için kasım ayında özel kutulu satışları durdurdu.",
        whyTr:
          "Satışları durdurmadı; aksine tatil satışlarının aksamamasını güvenceye aldı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "everyday unit cost is four percent higher, yet a single disruption can no longer stall holiday sales",
    teacherNoteTr:
      "İş stratejisi parçalarında küçük bir düzenli maliyetin büyük bir kriz riskine karşı “sigorta” gibi sunulduğu zıtlık yapısına dikkat et.",
  },
  {
    id: "lc-75",
    level: "B2",
    topicTr: "Uzaktan Çalışma Ekipman Desteği",
    skill: "negation-scope",
    listeningLensTr:
      "Çalışanların bu ödenekle neler alabileceğini ve hangi harcamaların kapsam dışı kaldığını ayır.",
    sentences: [
      {
        en: "Every newly hired remote employee receives a one-time six-hundred-dollar stipend to build a comfortable home workspace.",
        breathGroups: [
          "Every newly hired remote employee",
          "receives a one-time six-hundred-dollar stipend",
          "to build a comfortable home workspace.",
        ],
        tr: "Yeni işe alınan her uzaktan çalışan, rahat bir ev çalışma alanı kurmak için tek seferlik altı yüz dolarlık ödenek alır.",
      },
      {
        en: "You can submit receipts for ergonomic chairs, external monitors, desk lamps, or noise-canceling headsets within your first ninety days.",
        breathGroups: [
          "You can submit receipts",
          "for ergonomic chairs, external monitors,",
          "desk lamps, or noise-canceling headsets",
          "within your first ninety days.",
        ],
        tr: "İlk doksan gününüz içinde ergonomik sandalyeler, harici monitörler, masa lambaları veya gürültü engelleyici kulaklıklar için fiş gönderebilirsiniz.",
      },
      {
        en: "Monthly home internet bills and coworking memberships fall under a separate recurring benefit and should not be billed against the equipment allowance.",
        breathGroups: [
          "Monthly home internet bills",
          "and coworking memberships",
          "fall under a separate recurring benefit",
          "and should not be billed",
          "against the equipment allowance.",
        ],
        tr: "Aylık ev interneti faturaları ve ortak çalışma alanı üyelikleri ayrı bir düzenli yan hak kapsamındadır ve ekipman ödeneğinden düşülmemelidir.",
      },
    ],
    questionTr: "Altı yüz dolarlık ev ofisi ödeneği hakkında hangisi doğrudur?",
    options: [
      {
        textTr: "Aylık internet faturaları ve ortak çalışma alanı üyelikleri için her ay yenilenir.",
        whyTr:
          "Bu ödenek tek seferliktir (“one-time”) ve internet/coworking ayrı bir düzenli yan hak altındadır.",
      },
      {
        textTr: "Sadece ilk otuz gün içinde alınan monitör ve kulaklıklar için geçerlidir.",
        whyTr:
          "Süre otuz gün değil ilk doksan gündür (“within your first ninety days”) ve sandalye/lamba da dâhildir.",
      },
      {
        textTr: "İlk doksan günde alınan ergonomik çalışma ekipmanlarını kapsar; internet faturaları ayrı yan haktan ödenir.",
        whyTr:
          "Doğru: Kapsam, doksan gün sınırı ve ayrı yan hak ayrımını eksiksiz yansıtır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "fall under a separate recurring benefit and should not be billed against the equipment allowance",
    teacherNoteTr:
      "“Stipend” (belirli amaçlı ödenek) ve “recurring benefit” (düzenli tekrarlanan yan hak) İK ve şirket politikalarında sıkça kullanılır.",
  },
  {
    id: "lc-76",
    level: "B2",
    topicTr: "Şehir Parkı Yenileme Tartışması",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının yeni park tasarımında hangi kısmı destekleyip hangi noktada temkinli kaldığını yakala.",
    sentences: [
      {
        en: "The city's draft redesign for Riverside Park adds shaded picnic lawns, accessible restrooms, and native trees that require far less irrigation.",
        breathGroups: [
          "The city's draft redesign for Riverside Park",
          "adds shaded picnic lawns,",
          "accessible restrooms,",
          "and native trees",
          "that require far less irrigation.",
        ],
        tr: "Belediyenin Riverside Park taslak yenilemesi gölgeli piknik çimleri, erişilebilir tuvaletler ve çok daha az sulama gerektiren yerel ağaçlar ekliyor.",
      },
      {
        en: "Those upgrades are genuinely overdue, and I plan to speak in favor of them at Tuesday's neighborhood council meeting.",
        breathGroups: [
          "Those upgrades are genuinely overdue,",
          "and I plan to speak in favor of them",
          "at Tuesday's neighborhood council meeting.",
        ],
        tr: "Bu iyileştirmeler gerçekten gecikmiş durumda ve salı günkü mahalle meclisi toplantısında bunları destekleyen bir konuşma yapmayı planlıyorum.",
      },
      {
        en: "My reservation is the proposal to pave over the quiet gravel running loop to make room for a paid amphitheater that local families barely asked for.",
        breathGroups: [
          "My reservation is the proposal",
          "to pave over the quiet gravel running loop",
          "to make room for a paid amphitheater",
          "that local families barely asked for.",
        ],
        tr: "Çekincem ise mahalle ailelerinin neredeyse hiç talep etmediği ücretli bir amfitiyatroya yer açmak için sakin çakıl koşu parkurunun asfaltlanması önerisi.",
      },
    ],
    questionTr: "Konuşmacının Riverside Park yenileme taslağına karşı tutumu nasıldır?",
    options: [
      {
        textTr: "Gölge alan, tuvalet ve yerel ağaç eklemelerini destekliyor ama koşu parkuru yerine ücretli amfitiyatro yapılmasına çekinceli.",
        whyTr:
          "Doğru: “speak in favor of them” ile “My reservation is the proposal to pave over...” dengesini birebir yakalar.",
      },
      {
        textTr: "Yüksek sulama maliyeti oluşturacağı için park yenileme projesinin tamamına karşı çıkıyor.",
        whyTr:
          "Yerel ağaçlar tam tersine çok daha az sulama gerektiriyor ve konuşmacı projenin büyük bölümünü destekliyor.",
      },
      {
        textTr: "Ücretli amfitiyatronun mahalleye gelir getireceğini savunup koşu yolunun taşınmasını istiyor.",
        whyTr:
          "Tam aksine amfitiyatro fikrine çekinceli yaklaşıyor ve ailelerin bunu neredeyse hiç istemediğini söylüyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "My reservation is the proposal to pave over the quiet gravel running loop",
    teacherNoteTr:
      "“Overdue” (çoktan yapılması gereken) güçlü destek bildirir; “My reservation is...” ise kibar ama net itirazı başlatır.",
  },
  {
    id: "lc-77",
    level: "B2",
    topicTr: "Hastane Randevu Hatırlatma Deneyi",
    skill: "real-cause",
    listeningLensTr:
      "Randevuya gelmeme oranını en çok hangi değişikliğin düşürdüğüne dikkat et.",
    sentences: [
      {
        en: "Our regional health clinic used to struggle with a nearly twenty percent no-show rate for follow-up appointments.",
        breathGroups: [
          "Our regional health clinic",
          "used to struggle",
          "with a nearly twenty percent no-show rate",
          "for follow-up appointments.",
        ],
        tr: "Bölgesel sağlık kliniğimiz eskiden kontrol randevularında neredeyse yüzde yirmilik gelmeme oranıyla boğuşuyordu.",
      },
      {
        en: "At first administrators tried charging a twenty-five-dollar missed-visit fee, which angered patients without cutting cancellations much.",
        breathGroups: [
          "At first administrators tried charging",
          "a twenty-five-dollar missed-visit fee,",
          "which angered patients",
          "without cutting cancellations much.",
        ],
        tr: "Yöneticiler başta yirmi beş dolarlık gelmeme ücreti almayı denedi; bu da iptalleri pek azaltmadan hastaları kızdırdı.",
      },
      {
        en: "No-shows finally fell by half once the clinic switched to a two-way text reminder letting patients reschedule in ten seconds without calling.",
        breathGroups: [
          "No-shows finally fell by half",
          "once the clinic switched",
          "to a two-way text reminder",
          "letting patients reschedule in ten seconds",
          "without calling.",
        ],
        tr: "Klinik, hastaların telefon etmeden on saniyede tarih değiştirebildiği iki yönlü kısa mesaj hatırlatmasına geçince gelmeme oranı sonunda yarıya indi.",
      },
    ],
    questionTr: "Klinikte randevuya gelmeme oranını yarıya indiren uygulama ne oldu?",
    options: [
      {
        textTr: "Randevuya gelmeyen hastalardan yirmi beş dolarlık caydırıcı ücret alınması.",
        whyTr:
          "Bu ilk denemeydi ve iptalleri pek azaltmadan yalnızca hastaları kızdırdı.",
      },
      {
        textTr: "Hastaların telefon açmadan on saniyede gün değiştirebildiği iki yönlü kısa mesaj hatırlatması.",
        whyTr:
          "Doğru: “No-shows finally fell by half once the clinic switched to a two-way text reminder” gerçek çözümü verir.",
      },
      {
        textTr: "Kontrol randevularının tümüyle çevrimiçi görüntülü görüşmeye taşınması.",
        whyTr:
          "Görüntülü görüşmeden bahsedilmedi; çözüm kolay erteleme sağlayan SMS hatırlatmasıydı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "switched to a two-way text reminder letting patients reschedule in ten seconds",
    teacherNoteTr:
      "“No-show rate” (randevuya haber vermeden gelmeme oranı) ve “fell by half” (yarıya indi) veri odaklı dinlemelerde sık geçer.",
  },
  {
    id: "lc-78",
    level: "B2",
    topicTr: "Mühendislik Stajı Seçimi",
    skill: "self-correction",
    listeningLensTr:
      "Öğrencinin daha yüksek maaşlı teklifi neden reddedip diğerini seçtiğini yakala.",
    sentences: [
      {
        en: "Maya had two summer engineering internship offers on the table: a giant tech firm in Silicon Valley and a forty-person robotics startup in Boston.",
        breathGroups: [
          "Maya had two summer engineering internship offers",
          "on the table:",
          "a giant tech firm in Silicon Valley",
          "and a forty-person robotics startup in Boston.",
        ],
        tr: "Maya'nın masasında iki yaz mühendislik stajı teklifi vardı: Silikon Vadisi'nde dev bir teknoloji firması ve Boston'da kırk kişilik bir robotik girişimi.",
      },
      {
        en: "Everyone assumed she would grab the bigger brand name, especially since it paid nearly thirty percent more per hour.",
        breathGroups: [
          "Everyone assumed",
          "she would grab the bigger brand name,",
          "especially since it paid",
          "nearly thirty percent more per hour.",
        ],
        tr: "Özellikle saatlik neredeyse yüzde otuz daha fazla ödediği için herkes büyük markayı seçeceğini sandı.",
      },
      {
        en: "After interviewing both managers, though, she chose Boston because she would build and test real sensor prototypes instead of shadowing meetings all summer.",
        breathGroups: [
          "After interviewing both managers, though,",
          "she chose Boston",
          "because she would build and test",
          "real sensor prototypes",
          "instead of shadowing meetings all summer.",
        ],
        tr: "Ancak iki yöneticiyle de görüştükten sonra, bütün yaz toplantıları izlemek yerine gerçek sensör prototipleri geliştirip test edebileceği için Boston'ı seçti.",
      },
    ],
    questionTr: "Maya neden Boston'daki küçük robotik girişimini tercih etti?",
    options: [
      {
        textTr: "Boston'daki girişim saatlik yüzde otuz daha yüksek ücret teklif ettiği için.",
        whyTr:
          "Daha yüksek ücreti veren Boston değil, Silikon Vadisi'ndeki büyük teknoloji firmasıydı.",
      },
      {
        textTr: "Büyük teknoloji firması son anda yaz stajı teklifini geri çektiği için.",
        whyTr:
          "Teklif geri çekilmedi; iki yöneticiyle görüştükten sonra kendi tercihiyle Boston'ı seçti.",
      },
      {
        textTr: "Toplantı izlemek yerine doğrudan gerçek sensör prototipleri geliştirip test edebileceği için.",
        whyTr:
          "Doğru: “build and test real sensor prototypes instead of shadowing meetings all summer” kararın özüdür.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "build and test real sensor prototypes instead of shadowing meetings all summer",
    teacherNoteTr:
      "“Shadow someone / meetings” (işi bizzat yapmadan yanından izleyerek öğrenmek) kariyer İngilizcesinde önemli bir fiildir.",
  },
  {
    id: "lc-79",
    level: "B2",
    topicTr: "Gece Uçuşu Gürültü Kuralı",
    skill: "precision-detail",
    listeningLensTr:
      "Havaalanındaki gece kısıtlamasının tüm uçaklara mı yoksa belirli uçuşlara mı uygulandığını dinle.",
    sentences: [
      {
        en: "Residents living beneath the airport's eastern flight path recently won a stricter overnight noise ordinance.",
        breathGroups: [
          "Residents living beneath",
          "the airport's eastern flight path",
          "recently won",
          "a stricter overnight noise ordinance.",
        ],
        tr: "Havaalanının doğu uçuş hattı altında yaşayan sakinler kısa süre önce daha sıkı bir gece gürültü yönetmeliği kazandı.",
      },
      {
        en: "Starting in October, commercial passenger jets may not schedule routine departures between eleven thirty at night and six in the morning.",
        breathGroups: [
          "Starting in October,",
          "commercial passenger jets",
          "may not schedule routine departures",
          "between eleven thirty at night",
          "and six in the morning.",
        ],
        tr: "Ekimden itibaren ticari yolcu uçakları gece on bir otuz ile sabah altı arasında rutin kalkış planlayamayacak.",
      },
      {
        en: "Emergency medical flights and weather-delayed landings remain exempt, while airlines violating the rule face escalating fines.",
        breathGroups: [
          "Emergency medical flights",
          "and weather-delayed landings remain exempt,",
          "while airlines violating the rule",
          "face escalating fines.",
        ],
        tr: "Acil tıbbi uçuşlar ve hava muhalefeti nedeniyle gecikmiş inişler muaf kalırken, kuralı ihlal eden hava yolları artan para cezalarıyla karşılaşacak.",
      },
    ],
    questionTr: "Ekimde yürürlüğe girecek gece gürültü kuralıyla ilgili hangisi doğrudur?",
    options: [
      {
        textTr: "Rutin yolcu uçağı kalkışları gece on bir otuz ile altı arasında yasak; acil tıbbi uçuşlar ve hava gecikmeli inişler muaf.",
        whyTr:
          "Doğru: Hem yasak saat aralığını hem de “remain exempt” istisnalarını eksiksiz yansıtır.",
      },
      {
        textTr: "Gece on bir otuzdan sonra hava durumu ne olursa olsun hiçbir uçağın inmesine izin verilmeyecek.",
        whyTr:
          "Hava muhalefeti nedeniyle geciken inişler özellikle muaf tutuldu (“weather-delayed landings remain exempt”).",
      },
      {
        textTr: "Kural yalnızca kargo uçaklarını kapsıyor, ticari yolcu uçaklarına ek ceza uygulanmıyor.",
        whyTr:
          "Kural doğrudan ticari yolcu uçaklarının rutin kalkışlarını sınırlıyor ve ihlal eden hava yollarına artan ceza öngörüyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "Emergency medical flights and weather-delayed landings remain exempt",
    teacherNoteTr:
      "“Remain exempt” (muaf kalmak) ve “escalating fines” (giderek artan cezalar) resmî düzenleme haberlerinin kilit ifadeleridir.",
  },
  {
    id: "lc-80",
    level: "B2",
    topicTr: "Kütüphane E-Kitap Bütçesi",
    skill: "real-cause",
    listeningLensTr:
      "E-kitapların kâğıt kitaplara göre neden kütüphaneye daha pahalıya mal olduğunu yakala.",
    sentences: [
      {
        en: "Many library patrons assume digital books must be nearly free for public libraries to stock because there is no paper or shipping.",
        breathGroups: [
          "Many library patrons assume",
          "digital books must be nearly free",
          "for public libraries to stock",
          "because there is no paper or shipping.",
        ],
        tr: "Birçok kütüphane kullanıcısı kâğıt ve kargo olmadığı için dijital kitapların halk kütüphanelerine neredeyse bedavaya geldiğini sanır.",
      },
      {
        en: "In practice, major publishers charge libraries several times the retail price for a single e-book license.",
        breathGroups: [
          "In practice,",
          "major publishers charge libraries",
          "several times the retail price",
          "for a single e-book license.",
        ],
        tr: "Uygulamada ise büyük yayınevleri tek bir e-kitap lisansı için kütüphanelerden perakende fiyatının birkaç katını talep eder.",
      },
      {
        en: "Worse still, many of those licenses expire after twenty-four months or twenty-six checkouts, forcing libraries to repurchase popular titles over and over.",
        breathGroups: [
          "Worse still,",
          "many of those licenses expire",
          "after twenty-four months",
          "or twenty-six checkouts,",
          "forcing libraries to repurchase popular titles",
          "over and over.",
        ],
        tr: "Daha da kötüsü, bu lisansların çoğu yirmi dört ay veya yirmi altı ödünç almadan sonra sona eriyor ve kütüphaneleri popüler kitapları tekrar tekrar satın almaya zorluyor.",
      },
    ],
    questionTr: "Halk kütüphaneleri için e-kitap sunmak neden sanıldığı kadar ucuz değildir?",
    options: [
      {
        textTr: "Dijital kitapları depolamak için gereken sunucu ve kargo maliyetleri çok yüksek olduğu için.",
        whyTr:
          "Kargo veya sunucu maliyetinden bahsedilmedi; asıl sorun yayınevlerinin lisans fiyatları ve süre kısıtıdır.",
      },
      {
        textTr: "Yayınevleri perakende fiyatının katlarını isteyip lisansları belirli süre veya ödünç sayısıyla sınırladığı için.",
        whyTr:
          "Doğru: “several times the retail price” ve “expire after twenty-four months or twenty-six checkouts” maliyetin kök nedenidir.",
      },
      {
        textTr: "Okurlar e-kitapları zamanında iade etmediği için kütüphaneler sürekli yeni kopya almak zorunda kaldığından.",
        whyTr:
          "Okurların geç iadesinden değil, lisansların otomatik olarak süresi dolup yenilenme zorunluluğundan söz edildi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "many of those licenses expire after twenty-four months or twenty-six checkouts",
    teacherNoteTr:
      "“Many ... assume ... In practice ... Worse still ...” üçlüsü yaygın bir yanılgıyı iki katmanlı gerçekle çürütür.",
  },
  {
    id: "lc-81",
    level: "B2",
    topicTr: "Restoran Bahşiş Modeli Denemesi",
    skill: "contrast",
    listeningLensTr:
      "Bahşişi kaldırıp fiyatlara ekleme deneyinin neden geri çekildiğine dikkat et.",
    sentences: [
      {
        en: "Two years ago, a well-known neighborhood restaurant eliminated tipping and raised menu prices by eighteen percent to pay kitchen and floor staff evenly.",
        breathGroups: [
          "Two years ago,",
          "a well-known neighborhood restaurant",
          "eliminated tipping",
          "and raised menu prices by eighteen percent",
          "to pay kitchen and floor staff evenly.",
        ],
        tr: "İki yıl önce tanınmış bir semt restoranı bahşişi kaldırdı ve mutfak ile salon ekibine dengeli maaş vermek için menü fiyatlarını yüzde on sekiz artırdı.",
      },
      {
        en: "Regular customers praised the transparency, yet first-time diners scrolling online menus thought the dishes looked overpriced compared with nearby rivals.",
        breathGroups: [
          "Regular customers praised the transparency,",
          "yet first-time diners scrolling online menus",
          "thought the dishes looked overpriced",
          "compared with nearby rivals.",
        ],
        tr: "Müdavimler bu şeffaflığı övdü; ancak çevrimiçi menülere bakan yeni müşteriler yemeklerin yakındaki rakiplere kıyasla aşırı pahalı göründüğünü düşündü.",
      },
      {
        en: "After weekday reservations slipped noticeably, the owners brought tipping back and adopted a pooled system to keep kitchen wages fair.",
        breathGroups: [
          "After weekday reservations slipped noticeably,",
          "the owners brought tipping back",
          "and adopted a pooled system",
          "to keep kitchen wages fair.",
        ],
        tr: "Hafta içi rezervasyonları belirgin biçimde düşünce sahipler bahşişi geri getirdi ve mutfak maaşlarını adil tutmak için ortak havuz sistemine geçti.",
      },
    ],
    questionTr: "Restoran sahipleri bahşişsiz fiyat modelinden neden vazgeçti?",
    options: [
      {
        textTr: "Müdavim müşteriler şeffaf fiyat uygulamasından memnun kalmayıp başka mekânlara gittiği için.",
        whyTr:
          "Tam tersine müdavimler şeffaflığı övdü (“Regular customers praised the transparency”).",
      },
      {
        textTr: "Mutfak çalışanları yeni sistemde daha az maaş aldıklarını belirterek itiraz ettiği için.",
        whyTr:
          "Mutfak ekibinin maaş düşüşünden değil, yeni müşterilerin fiyatları pahalı bulup rezervasyonların azalmasından vazgeçildi.",
      },
      {
        textTr: "Yeni müşteriler çevrimiçi menüyü rakiplerden pahalı sanınca hafta içi rezervasyonları düştüğü için.",
        whyTr:
          "Doğru: “first-time diners ... thought the dishes looked overpriced” ve “weekday reservations slipped noticeably” geri dönüşün nedenidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "first-time diners scrolling online menus thought the dishes looked overpriced",
    teacherNoteTr:
      "“Overpriced” (ederinden pahalı) ve “pooled system” (bahşişin ortak havuzda adil dağıtılması) ABD hizmet sektörü tartışmalarında sık geçer.",
  },
  {
    id: "lc-82",
    level: "B2",
    topicTr: "Kıyı Kasabası Feribot Hattı",
    skill: "condition-time",
    listeningLensTr:
      "Yeni feribot hattının kalıcı hâle gelmesinin hangi ölçüte bağlı olduğunu yakala.",
    sentences: [
      {
        en: "To ease summer bridge congestion, the county launched a high-speed commuter ferry linking Harbor Point to downtown.",
        breathGroups: [
          "To ease summer bridge congestion,",
          "the county launched",
          "a high-speed commuter ferry",
          "linking Harbor Point to downtown.",
        ],
        tr: "Yaz köprü trafiğini hafifletmek için ilçe yönetimi Harbor Point'i şehir merkezine bağlayan hızlı bir yolcu feribotu başlattı.",
      },
      {
        en: "The twenty-minute crossing trims almost half an hour off the morning drive and has quickly won over office commuters.",
        breathGroups: [
          "The twenty-minute crossing",
          "trims almost half an hour",
          "off the morning drive",
          "and has quickly won over office commuters.",
        ],
        tr: "Yirmi dakikalık geçiş sabah araba yolculuğundan neredeyse yarım saat kazandırıyor ve ofis çalışanlarının gönlünü hızla kazandı.",
      },
      {
        en: "Still, the service is funded only as an eighteen-month pilot and will become permanent only if winter ridership stays above sixty percent of summer levels.",
        breathGroups: [
          "Still, the service is funded",
          "only as an eighteen-month pilot",
          "and will become permanent",
          "only if winter ridership stays",
          "above sixty percent of summer levels.",
        ],
        tr: "Yine de sefer yalnızca on sekiz aylık bir pilot proje olarak finanse edildi ve ancak kış yolcu sayısı yaz düzeyinin yüzde altmışının üzerinde kalırsa kalıcı olacak.",
      },
    ],
    questionTr: "Hızlı feribot hattının kalıcı olarak devam etmesi neye bağlıdır?",
    options: [
      {
        textTr: "Kış aylarındaki yolcu sayısının yaz düzeyinin yüzde altmışının üzerinde kalmasına.",
        whyTr:
          "Doğru: “become permanent only if winter ridership stays above sixty percent of summer levels” tek kesin şarttır.",
      },
      {
        textTr: "Köprü geçiş ücretlerinin on sekiz ay içinde iki katına çıkarılmasına.",
        whyTr:
          "Köprü ücret artışından hiç bahsedilmedi; ölçüt kış yolcu sayısıdır.",
      },
      {
        textTr: "Yolculuk süresinin yirmi dakikadan on beş dakikanın altına indirilmesine.",
        whyTr:
          "Süre kısaltma şartı yok; yirmi dakikalık geçiş zaten yolcuları memnun etmiş durumda.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "become permanent only if winter ridership stays above sixty percent of summer levels",
    teacherNoteTr:
      "“Pilot” (deneme uygulaması) ve “only if” (yalnızca ... olursa) kamu projelerinin devam şartını belirler.",
  },
  {
    id: "lc-83",
    level: "B2",
    topicTr: "Açık Ofis Ses Tasarımı",
    skill: "real-cause",
    listeningLensTr:
      "Ofisteki dikkati dağıtan şeyin yüksek gürültü değil aslında ne olduğuna odaklan.",
    sentences: [
      {
        en: "After our company renovated into an open-plan office, engineers kept complaining they could not focus even though the room was actually quite quiet.",
        breathGroups: [
          "After our company renovated",
          "into an open-plan office,",
          "engineers kept complaining",
          "they could not focus",
          "even though the room was actually quite quiet.",
        ],
        tr: "Şirketimiz açık ofise dönüştükten sonra oda aslında oldukça sessiz olmasına rağmen mühendisler odaklanamadıklarından şikâyet edip durdu.",
      },
      {
        en: "An acoustic consultant explained that our brains are distracted far more by intelligible speech from three desks away than by steady background hum.",
        breathGroups: [
          "An acoustic consultant explained",
          "that our brains are distracted far more",
          "by intelligible speech from three desks away",
          "than by steady background hum.",
        ],
        tr: "Bir akustik danışmanı, beynimizin sabit bir arka plan uğultusundan ziyade üç masa öteden gelen anlaşılır konuşmalarla çok daha fazla dağıldığını açıkladı.",
      },
      {
        en: "Adding ceiling baffles and gentle pink-noise speakers masked distant phone calls and cut distraction complaints dramatically within two weeks.",
        breathGroups: [
          "Adding ceiling baffles",
          "and gentle pink-noise speakers",
          "masked distant phone calls",
          "and cut distraction complaints dramatically",
          "within two weeks.",
        ],
        tr: "Tavan akustik panelleri ve hafif pembe gürültü hoparlörleri eklemek uzaktaki telefon görüşmelerini maskeledi ve iki hafta içinde dikkat dağınıklığı şikâyetlerini çarpıcı biçimde azalttı.",
      },
    ],
    questionTr: "Akustik danışmanına göre açık ofiste mühendislerin dikkatini asıl ne dağıtıyordu?",
    options: [
      {
        textTr: "Havalandırma ve ekipmanlardan gelen kesintisiz yüksek arka plan uğultusu.",
        whyTr:
          "Tam tersine sabit arka plan uğultusunun değil, anlaşılır konuşmaların dikkati dağıttığı açıklandı.",
      },
      {
        textTr: "Sessiz ortamda birkaç masa öteden net biçimde duyulan anlaşılır konuşmalar.",
        whyTr:
          "Doğru: “distracted far more by intelligible speech from three desks away” paradoksun gerçek nedenidir.",
      },
      {
        textTr: "Tavan aydınlatmasının yetersizliği ve masaların birbirine çok yakın dizilmesi.",
        whyTr:
          "Aydınlatma ya da masa diziliminden bahsedilmedi; çözüm ses maskelemesi oldu.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "distracted far more by intelligible speech from three desks away",
    teacherNoteTr:
      "“Intelligible speech” (kelimeleri seçilebilen anlaşılır konuşma) burada odayı sessizken bile yorucu kılan temel kavramdır.",
  },
  {
    id: "lc-84",
    level: "B2",
    topicTr: "Kredi Notu Hatası Düzeltme",
    skill: "precision-detail",
    listeningLensTr:
      "Kredi notunu düşüren asıl sebebin ne olduğunu ve sorunun kaç günde çözüldüğünü yakala.",
    sentences: [
      {
        en: "Months before applying for a mortgage, Devon pulled his free annual credit report and noticed his score had dropped forty points.",
        breathGroups: [
          "Months before applying for a mortgage,",
          "Devon pulled his free annual credit report",
          "and noticed his score",
          "had dropped forty points.",
        ],
        tr: "Konut kredisine başvurmadan aylar önce Devon ücretsiz yıllık kredi raporunu çekti ve puanının kırk puan düştüğünü fark etti.",
      },
      {
        en: "He had never missed a single card payment, so he checked every line and spotted a medical collection bill that belonged to someone with a similar name.",
        breathGroups: [
          "He had never missed a single card payment,",
          "so he checked every line",
          "and spotted a medical collection bill",
          "that belonged to someone with a similar name.",
        ],
        tr: "Tek bir kart ödemesini bile aksatmadığı için her satırı inceledi ve benzer isimli başka birine ait bir sağlık tahsilat faturası yakaladı.",
      },
      {
        en: "After he filed an online dispute with proof of identity, the bureau removed the erroneous entry in three weeks and his score rebounded fully.",
        breathGroups: [
          "After he filed an online dispute",
          "with proof of identity,",
          "the bureau removed the erroneous entry",
          "in three weeks",
          "and his score rebounded fully.",
        ],
        tr: "Kimlik kanıtıyla çevrimiçi itiraz oluşturduktan sonra kredi bürosu hatalı kaydı üç haftada sildi ve puanı tamamen eski hâline döndü.",
      },
    ],
    questionTr: "Devon'ın kredi notunun kırk puan düşmesine aslında ne sebep olmuştu?",
    options: [
      {
        textTr: "Kredi kartı ödemelerinden birini farkında olmadan birkaç gün geciktirmesi.",
        whyTr:
          "Tek bir kart ödemesini bile kaçırmadığı (“never missed a single card payment”) açıkça belirtildi.",
      },
      {
        textTr: "Ücretsiz yıllık kredi raporunu konut kredisinden önce kendisinin sorgulaması.",
        whyTr:
          "Raporu çekmesi puanı düşürmedi; aksine hatayı erken yakalamasını sağladı.",
      },
      {
        textTr: "Benzer isimli başka bir kişiye ait sağlık faturasının raporuna hatalı işlenmesi.",
        whyTr:
          "Doğru: “a medical collection bill that belonged to someone with a similar name” puan düşüşünün tek sebebidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "spotted a medical collection bill that belonged to someone with a similar name",
    teacherNoteTr:
      "“File a dispute” (resmî itiraz açmak) ve “rebound fully” (tamamen eski seviyesine dönmek) ABD kişisel finans dilinin temel terimleridir.",
  },
];
