import type { ListeningPassage } from "./listening-comprehension-types";

/**
 * C1 ek parçaları (16 yeni parça: lc-85 – lc-100) ve C2 ustalık parçaları (20 yeni parça: lc-101 – lc-120).
 * Tümü güncel Amerikan İngilizcesi, ince nüanslı çeldiriciler ve özenli Thought Groups ile hazırlanmıştır.
 */
export const LISTENING_PASSAGES_C1_C2: readonly ListeningPassage[] = [
  // ─────────────────────────── C1 Ek Parçalar (16 Parça: lc-85 – lc-100) ───────────────────────────
  {
    id: "lc-85",
    level: "C1",
    topicTr: "Algoritmik İşe Alım Elemesi",
    skill: "real-cause",
    listeningLensTr:
      "Yapay zekâ eleme yazılımının önyargıyı kasıtlı mı ürettiğini yoksa hangi geçmiş veriden devraldığını yakala.",
    sentences: [
      {
        en: "When the company adopted automated resume screening, executives hoped removing names and addresses would make hiring purely merit-based.",
        breathGroups: [
          "When the company adopted",
          "automated resume screening,",
          "executives hoped removing names and addresses",
          "would make hiring purely merit-based.",
        ],
        tr: "Şirket otomatik özgeçmiş elemesine geçtiğinde yöneticiler isim ve adresleri gizlemenin işe alımı tamamen liyakat temelli kılacağını umdu.",
      },
      {
        en: "An internal audit a year later found the model still quietly favored candidates from the same three universities.",
        breathGroups: [
          "An internal audit a year later",
          "found the model still quietly favored",
          "candidates from the same three universities.",
        ],
        tr: "Bir yıl sonraki iç denetim, modelin hâlâ sessizce aynı üç üniversiteden mezun adayları kayırdığını ortaya koydu.",
      },
      {
        en: "Because it had been trained on a decade of past promotions, the software simply learned to mirror the firm's historical recruiting habits under a veneer of objectivity.",
        breathGroups: [
          "Because it had been trained",
          "on a decade of past promotions,",
          "the software simply learned to mirror",
          "the firm's historical recruiting habits",
          "under a veneer of objectivity.",
        ],
        tr: "On yıllık geçmiş terfilerle eğitildiği için yazılım yalnızca, nesnellik cilası altında şirketin tarihsel işe alım alışkanlıklarını aynalamayı öğrendi.",
      },
    ],
    questionTr: "İç denetime göre otomatik özgeçmiş yazılımı neden belirli adayları kayırmaya devam etti?",
    options: [
      {
        textTr: "On yıllık geçmiş terfi verileriyle eğitildiği için şirketin eski işe alım alışkanlıklarını yeniden ürettiğinden.",
        whyTr:
          "Doğru: “trained on a decade of past promotions, the software simply learned to mirror the firm's historical recruiting habits” kök nedendir.",
      },
      {
        textTr: "Yöneticiler adayların isimlerini ve ev adreslerini sistemden silmeyi unuttuğu için.",
        whyTr:
          "İsim ve adresler çıkarıldığı hâlde model okul ve terfi örüntüleri üzerinden eski alışkanlıkları kopyaladı.",
      },
      {
        textTr: "Diğer üniversitelerden başvuran adayların hiçbir teknik deneyimi bulunmadığı için.",
        whyTr:
          "Adayların niteliksizliğinden değil, eğitim verisinin tarihsel önyargıyı taşımasından söz edildi.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "trained on a decade of past promotions, the software simply learned to mirror the firm's historical recruiting habits",
    teacherNoteTr:
      "“Under a veneer of objectivity” (nesnellik cilası altında) C1 analizlerinde görünür tarafsızlıkla gerçek mekanizma arasındaki gerilimi anlatır.",
  },
  {
    id: "lc-86",
    level: "C1",
    topicTr: "Ticari Kira Sözleşmesi Şerhi",
    skill: "negation-scope",
    listeningLensTr:
      "Kira sözleşmesindeki alt kiralama maddesinin kesin yasak mı yoksa koşullu izin mi olduğuna dikkat et.",
    sentences: [
      {
        en: "At first glance, the commercial lease appears to ban tenants from subleasing unused office desks to partner firms.",
        breathGroups: [
          "At first glance,",
          "the commercial lease appears to ban tenants",
          "from subleasing unused office desks",
          "to partner firms.",
        ],
        tr: "İlk bakışta ticari kira sözleşmesi kiracıların kullanılmayan ofis masalarını iş ortağı firmalara alt kiralamasını yasaklıyor gibi görünür.",
      },
      {
        en: "Read the following subsection carefully, however, and you will see the landlord cannot withhold consent unreasonably.",
        breathGroups: [
          "Read the following subsection carefully, however,",
          "and you will see",
          "the landlord cannot withhold consent unreasonably.",
        ],
        tr: "Ancak hemen sonraki alt maddeyi dikkatlice okuduğunuzda ev sahibinin makul bir gerekçe olmadan onayını esirgeyemeyeceğini görürsünüz.",
      },
      {
        en: "In effect, as long as the incoming firm carries matching liability insurance and operates in the same quiet profession, approval is largely procedural.",
        breathGroups: [
          "In effect,",
          "as long as the incoming firm",
          "carries matching liability insurance",
          "and operates in the same quiet profession,",
          "approval is largely procedural.",
        ],
        tr: "Uygulamada gelecek firma eşdeğer sorumluluk sigortası taşıdığı ve aynı sakin meslek alanında çalıştığı sürece onay büyük ölçüde prosedürden ibarettir.",
      },
    ],
    questionTr: "Konuşmacıya göre sözleşmedeki alt kiralama kuralı uygulamada ne anlama geliyor?",
    options: [
      {
        textTr: "Ev sahibi hiçbir koşulda kullanılmayan masaların başka bir firmaya devrine izin veremez.",
        whyTr:
          "Bu yalnızca ilk bakıştaki yanıltıcı izlenimdir (“At first glance ... appears to ban”).",
      },
      {
        textTr: "Gelen firma sigorta ve sakin faaliyet şartını sağladığı sürece ev sahibi makul neden olmadan onayı reddedemez.",
        whyTr:
          "Doğru: “cannot withhold consent unreasonably” ve “approval is largely procedural” hukuki dengeyi tam verir.",
      },
      {
        textTr: "Kiracı ev sahibine haber vermeden ve sigorta istemeden istediği firmayı ofise alabilir.",
        whyTr:
          "Onay süreci ve eşdeğer sorumluluk sigortası şartı hâlâ geçerlidir.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "cannot withhold consent unreasonably",
    teacherNoteTr:
      "“At first glance ... In effect ...” ikilisi, sözleşme metninin yüzeydeki görünümüyle fiilî hukuki sonucunu ayırır.",
  },
  {
    id: "lc-87",
    level: "C1",
    topicTr: "İmar Yoğunluğu ve Tarihi Doku",
    skill: "contrast",
    listeningLensTr:
      "Konuşmacının konut arzı ile mahalle ölçeği arasında nasıl bir ara formül savunduğunu yakala.",
    sentences: [
      {
        en: "Neighborhood debates over housing often split into two rigid camps: preserve every single-family lot forever or build forty-story towers overnight.",
        breathGroups: [
          "Neighborhood debates over housing",
          "often split into two rigid camps:",
          "preserve every single-family lot forever",
          "or build forty-story towers overnight.",
        ],
        tr: "Konut konusundaki mahalle tartışmaları çoğu zaman iki katı kampa bölünür: her müstakil parseli sonsuza dek korumak ya da bir gecede kırk katlı kuleler dikmek.",
      },
      {
        en: "What gets overlooked is gentle density — fourplexes and courtyard apartments that blend seamlessly beside older craftsman homes.",
        breathGroups: [
          "What gets overlooked",
          "is gentle density —",
          "fourplexes and courtyard apartments",
          "that blend seamlessly",
          "beside older craftsman homes.",
        ],
        tr: "Gözden kaçan ise yumuşak yoğunluktur: eski müstakil evlerin yanında göze batmadan uyum sağlayan dört dairelik yapılar ve avlulu apartmanlar.",
      },
      {
        en: "Cities that legalized those modest formats expanded affordable housing near transit without erasing the walkable scale residents cherish.",
        breathGroups: [
          "Cities that legalized those modest formats",
          "expanded affordable housing near transit",
          "without erasing the walkable scale",
          "residents cherish.",
        ],
        tr: "Bu mütevazı yapı biçimlerini yasallaştıran şehirler, sakinlerin değer verdiği yürünebilir ölçeği silmeden toplu taşıma yakınında erişilebilir konut arzını büyüttü.",
      },
    ],
    questionTr: "Konuşmacı konut tartışmalarında hangi yaklaşımı savunuyor?",
    options: [
      {
        textTr: "Mahalle kimliğini korumak için tüm parsellerin yalnızca tek ailelik ev olarak kalmasını.",
        whyTr:
          "Konuşmacı bunu tartışmayı kilitleyen iki katı uçtan biri olarak eleştiriyor.",
      },
      {
        textTr: "Konut fiyatlarını hızla düşürmek için tüm eski mahallelere kırk katlı gökdelenler dikilmesini.",
        whyTr:
          "Kırk katlı kuleler de reddedilen diğer katı uç kamptır.",
      },
      {
        textTr: "Yürünebilir mahalle ölçeğini bozmadan toplu taşıma çevresinde dört dairelik ve avlulu mütevazı yapılara izin verilmesini.",
        whyTr:
          "Doğru: “gentle density” ve “without erasing the walkable scale” sentezini eksiksiz özetler.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "expanded affordable housing near transit without erasing the walkable scale residents cherish",
    teacherNoteTr:
      "“What gets overlooked is...” (gözden kaçan nokta şudur ki...) C1 argümanlarında iki uç görüş arasındaki orta çözümü sahneye çıkarır.",
  },
  {
    id: "lc-88",
    level: "C1",
    topicTr: "Davranışsal İktisat ve Varsayılan Seçenek",
    skill: "precision-detail",
    listeningLensTr:
      "Emeklilik katılım oranını artıran şeyin maddi teşvik mi yoksa kayıt biçimi mi olduğuna bak.",
    sentences: [
      {
        en: "For years, employers tried boosting retirement savings by running financial seminars and mailing glossy brochures to new hires.",
        breathGroups: [
          "For years,",
          "employers tried boosting retirement savings",
          "by running financial seminars",
          "and mailing glossy brochures to new hires.",
        ],
        tr: "Yıllarca işverenler finans seminerleri düzenleyerek ve yeni çalışanlara parlak broşürler göndererek emeklilik birikimlerini artırmaya çalıştı.",
      },
      {
        en: "Participation barely budged until firms flipped the default from opt-in to automatic enrollment, while still letting anyone opt out in two clicks.",
        breathGroups: [
          "Participation barely budged",
          "until firms flipped the default",
          "from opt-in to automatic enrollment,",
          "while still letting anyone opt out",
          "in two clicks.",
        ],
        tr: "Şirketler varsayılanı isteğe bağlı kayıttan otomatik katılıma çevirip iki tıklamayla çıkma özgürlüğünü koruyana kadar katılım neredeyse hiç kıpırdamadı.",
      },
      {
        en: "Crucially, workers were not being coerced; removing friction simply aligned everyday inertia with a goal most people already endorsed.",
        breathGroups: [
          "Crucially,",
          "workers were not being coerced;",
          "removing friction simply aligned everyday inertia",
          "with a goal most people already endorsed.",
        ],
        tr: "Önemli olan, çalışanların zorlanmamış olmasıydı; sürtünmeyi kaldırmak yalnızca günlük ataleti çoğu insanın zaten benimsediği bir hedefle hizaladı.",
      },
    ],
    questionTr: "Parçaya göre otomatik katılım neden yüksek etki yarattı?",
    options: [
      {
        textTr: "Çalışanları zorlamadan, çıkış özgürlüğünü koruyarak işlem sürtünmesini kaldırdığı ve zaten istedikleri hedefi kolaylaştırdığı için.",
        whyTr:
          "Doğru: “not being coerced; removing friction simply aligned everyday inertia with a goal most people already endorsed” ana fikri verir.",
      },
      {
        textTr: "Çalışanların sistemden ayrılmasını yasaklayıp tüm maaşlardan zorunlu kesinti yaptığı için.",
        whyTr:
          "İki tıklamayla çıkış hakkı açıkça korundu (“letting anyone opt out in two clicks”) ve zorlama yoktu.",
      },
      {
        textTr: "Yeni çalışanlara verilen finans seminerleri broşürlerden daha ikna edici olduğu için.",
        whyTr:
          "Seminerler ve broşürler yıllarca katılımı neredeyse hiç artırmadı (“barely budged”).",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "removing friction simply aligned everyday inertia with a goal most people already endorsed",
    teacherNoteTr:
      "“Barely budged” (neredeyse hiç kıpırdamadı) ve “opt-in / opt-out” (isteğe bağlı giriş / çıkış) ekonomi ve politika İngilizcesinin temel taşlarıdır.",
  },
  {
    id: "lc-89",
    level: "C1",
    topicTr: "Araştırmacı Gazetecilik Kaynak Doğrulaması",
    skill: "speaker-attitude",
    listeningLensTr:
      "Editörün haberi bekletme kararının korkaklıktan mı yoksa mesleki titizlikten mi kaynaklandığını dinle.",
    sentences: [
      {
        en: "When our investigative desk obtained leaked procurement spreadsheets, several junior reporters urged publishing the story that very evening to beat rival outlets.",
        breathGroups: [
          "When our investigative desk",
          "obtained leaked procurement spreadsheets,",
          "several junior reporters urged publishing the story",
          "that very evening",
          "to beat rival outlets.",
        ],
        tr: "Araştırmacı masamız sızdırılmış ihale tablolarına ulaştığında birkaç genç muhabir rakip yayınları geçmek için haberin hemen o akşam yayımlanmasını istedi.",
      },
      {
        en: "The managing editor held the piece for ten days so accountants could cross-check every invoice against public municipal filings.",
        breathGroups: [
          "The managing editor held the piece for ten days",
          "so accountants could cross-check every invoice",
          "against public municipal filings.",
        ],
        tr: "Yazı işleri müdürü, muhasebecilerin her faturayı kamuya açık belediye kayıtlarıyla çapraz doğrulayabilmesi için haberi on gün bekletti.",
      },
      {
        en: "We did lose the twenty-four-hour scoop, yet when officials tried to dismiss the report, not a single figure could be challenged.",
        breathGroups: [
          "We did lose the twenty-four-hour scoop,",
          "yet when officials tried to dismiss the report,",
          "not a single figure",
          "could be challenged.",
        ],
        tr: "Yirmi dört saatlik ilk haber yarışını gerçekten kaybettik; ancak yetkililer raporu çürütmeye çalıştığında tek bir rakama bile itiraz edilemedi.",
      },
    ],
    questionTr: "Konuşmacı yazı işleri müdürünün haberi on gün bekletme kararını nasıl değerlendiriyor?",
    options: [
      {
        textTr: "Rakiplere ilk haber fırsatını kaptırdıkları için bu gecikmenin ciddi bir hata olduğunu düşünüyor.",
        whyTr:
          "İlk haberi kaybettiklerini kabul ediyor ama bunu olumsuz değil, sonradan haklı çıkan bir bedel olarak sunuyor.",
      },
      {
        textTr: "İlk haber yarışını kaybetseler de tam doğrulama sayesinde raporun hiçbir rakamına itiraz edilemediğini vurgulayarak kararı onaylıyor.",
        whyTr:
          "Doğru: “not a single figure could be challenged” cümlesi on günlük beklemenin ne kadar isabetli olduğunu gösterir.",
      },
      {
        textTr: "Belediye kayıtları gizli tutulduğu için muhasebecilerin doğrulamayı tamamlayamadığını belirtiyor.",
        whyTr:
          "Kayıtlar kamuya açıktı (“public municipal filings”) ve doğrulama eksiksiz tamamlandı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "when officials tried to dismiss the report, not a single figure could be challenged",
    teacherNoteTr:
      "“We did lose ..., yet ...” kalıbındaki vurgulu “did” küçük bir kaybı dürüstçe kabul eder, hemen ardından çok daha büyük kazanımı öne çıkarır.",
  },
  {
    id: "lc-90",
    level: "C1",
    topicTr: "Tıbbi Deneyde İstatistiksel ve Klinik Fark",
    skill: "precision-detail",
    listeningLensTr:
      "İlacın istatistiksel olarak anlamlı çıkmasıyla günlük hayatta doktorun neden temkinli kaldığını ayır.",
    sentences: [
      {
        en: "The press release celebrated that the new allergy pill outperformed the placebo with high statistical significance across twelve thousand participants.",
        breathGroups: [
          "The press release celebrated",
          "that the new allergy pill",
          "outperformed the placebo",
          "with high statistical significance",
          "across twelve thousand participants.",
        ],
        tr: "Basın bülteni, yeni alerji hapının on iki bin katılımcıda yüksek istatistiksel anlamlılıkla plaseboyu geride bıraktığını kutladı.",
      },
      {
        en: "With a sample that enormous, however, even a tiny average difference can register as statistically real.",
        breathGroups: [
          "With a sample that enormous, however,",
          "even a tiny average difference",
          "can register as statistically real.",
        ],
        tr: "Ancak bu kadar dev bir örneklemde son derece küçük bir ortalama fark bile istatistiksel olarak gerçek görünebilir.",
      },
      {
        en: "Looking at the actual symptom scores, patients gained roughly fifteen fewer sneezing minutes per week — hardly enough, clinicians noted, to justify paying ten times the generic price.",
        breathGroups: [
          "Looking at the actual symptom scores,",
          "patients gained roughly fifteen fewer sneezing minutes",
          "per week —",
          "hardly enough, clinicians noted,",
          "to justify paying ten times the generic price.",
        ],
        tr: "Gerçek semptom puanlarına bakıldığında hastalar haftada kabaca on beş dakika daha az hapşırık kazandı; klinisyenler bunun jenerik ilacın on katı fiyatı haklı çıkarmaya pek yetmediğini belirtti.",
      },
    ],
    questionTr: "Klinisyenler yeni alerji ilacına neden mesafeli yaklaşıyor?",
    options: [
      {
        textTr: "Deneydeki katılımcı sayısı güvenilir bir istatistik çıkarmak için yetersiz kaldığından.",
        whyTr:
          "Tam tersine on iki bin kişilik örneklem son derece büyüktü (“enormous”).",
      },
      {
        textTr: "İlaç plasebodan daha zayıf performans gösterip ağır yan etkilere yol açtığından.",
        whyTr:
          "İlaç plaseboyu istatistiksel olarak geçti ve ağır yan etkiden bahsedilmedi.",
      },
      {
        textTr: "İstatistiksel fark gerçek olsa da hastanın günlük hayatındaki iyileşme on kat fiyatı haklı çıkaracak düzeyde olmadığından.",
        whyTr:
          "Doğru: Haftada yaklaşık 15 dakikalık farkın on kat maliyeti haklı çıkarmaması (“hardly enough ... to justify”) asıl eleştiridir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "hardly enough, clinicians noted, to justify paying ten times the generic price",
    teacherNoteTr:
      "Bilim okuryazarlığında “statistical significance” (istatistiksel anlamlılık) ile pratik/klinik fayda arasındaki fark C1 seviyesinin klasik bir sınama noktasıdır.",
  },
  {
    id: "lc-91",
    level: "C1",
    topicTr: "Müzakere Masasında Sessizlik",
    skill: "contrast",
    listeningLensTr:
      "Deneyimli müzakerecinin neden daha az konuşarak daha iyi sonuç aldığını yakala.",
    sentences: [
      {
        en: "Inexperienced negotiators often treat every pause across the table as a vacuum they must rush to fill with extra concessions.",
        breathGroups: [
          "Inexperienced negotiators often treat",
          "every pause across the table",
          "as a vacuum they must rush to fill",
          "with extra concessions.",
        ],
        tr: "Deneyimsiz müzakereciler masanın karşısındaki her duraksamayı, aceleyle ek tavizlerle doldurmaları gereken bir boşluk gibi görür.",
      },
      {
        en: "Yet seasoned mediators view five seconds of calm silence as one of the sharpest diagnostic tools in the room.",
        breathGroups: [
          "Yet seasoned mediators view",
          "five seconds of calm silence",
          "as one of the sharpest diagnostic tools",
          "in the room.",
        ],
        tr: "Oysa deneyimli arabulucular beş saniyelik sakin sessizliği odadaki en keskin teşhis araçlarından biri olarak görür.",
      },
      {
        en: "When you state your terms plainly and wait without flinching, the other side frequently reveals which constraint truly matters most to them.",
        breathGroups: [
          "When you state your terms plainly",
          "and wait without flinching,",
          "the other side frequently reveals",
          "which constraint truly matters most to them.",
        ],
        tr: "Koşullarınızı açıkça ortaya koyup gözünüzü kırpmadan beklediğinizde karşı taraf çoğu zaman kendisi için gerçekte en önemli kısıtın ne olduğunu açığa vurur.",
      },
    ],
    questionTr: "Deneyimli arabulucular müzakerede kısa sessizliklere neden değer veriyor?",
    options: [
      {
        textTr: "Sakin bekleyiş karşı tarafın gerçekte en çok hangi kısıta önem verdiğini ortaya çıkardığı için.",
        whyTr:
          "Doğru: “the other side frequently reveals which constraint truly matters most to them” sessizliğin stratejik işlevini açıklar.",
      },
      {
        textTr: "Karşı tarafı baskı altına alıp görüşmeyi tamamen terk etmesini sağlamak için.",
        whyTr:
          "Amaç görüşmeyi bozmak değil, karşı tarafın gerçek önceliğini anlamaktır (“diagnostic tool”).",
      },
      {
        textTr: "Kendi taraflarına hızla ek tavizler eklemek için zaman kazandırdığı için.",
        whyTr:
          "Aceleyle ek taviz vermek deneyimsiz müzakerecilerin yaptığı hatadır.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "the other side frequently reveals which constraint truly matters most to them",
    teacherNoteTr:
      "“Seasoned” (tecrübeli/pişmiş) ve “without flinching” (tereddüt etmeden/geri adım atmadan) iş ve liderlik İngilizcesinde çok güçlü ifadelerdir.",
  },
  {
    id: "lc-92",
    level: "C1",
    topicTr: "Müze İklimlendirme Maliyeti",
    skill: "real-cause",
    listeningLensTr:
      "Müzenin enerji tüketimini neyi gevşeterek eserleri riske atmadan düşürdüğünü dinle.",
    sentences: [
      {
        en: "For decades, major art museums ran industrial climate systems around the clock to hold gallery temperature and humidity within razor-thin margins.",
        breathGroups: [
          "For decades,",
          "major art museums ran industrial climate systems",
          "around the clock",
          "to hold gallery temperature and humidity",
          "within razor-thin margins.",
        ],
        tr: "Onlarca yıl boyunca büyük sanat müzeleri, galeri sıcaklığını ve nemini jilet inceliğinde sınırlar içinde tutmak için endüstriyel iklimlendirme sistemlerini aralıksız çalıştırdı.",
      },
      {
        en: "Conservation scientists later showed that most oil paintings and stone sculptures tolerate gradual seasonal drift far better than sudden hourly swings.",
        breathGroups: [
          "Conservation scientists later showed",
          "that most oil paintings and stone sculptures",
          "tolerate gradual seasonal drift",
          "far better than sudden hourly swings.",
        ],
        tr: "Koruma bilimcileri sonradan çoğu yağlı boya tablo ve taş heykelin ani saatlik dalgalanmalardan ziyade yavaş mevsimsel değişimleri çok daha iyi tolere ettiğini gösterdi.",
      },
      {
        en: "By widening those bands slightly — while keeping ultra-fragile parchment in sealed micro-cases — museums slashed energy use by thirty percent without endangering collections.",
        breathGroups: [
          "By widening those bands slightly —",
          "while keeping ultra-fragile parchment",
          "in sealed micro-cases —",
          "museums slashed energy use by thirty percent",
          "without endangering collections.",
        ],
        tr: "Çok hassas parşömenleri kapalı mikro vitrinlerde tutarak bu aralıkları hafifçe genişleten müzeler, koleksiyonları tehlikeye atmadan enerji tüketimini yüzde otuz kesti.",
      },
    ],
    questionTr: "Müzeler eserlere zarar vermeden enerji tüketimini nasıl yüzde otuz azalttı?",
    options: [
      {
        textTr: "Gece saatlerinde tüm galerilerdeki iklimlendirme sistemlerini tamamen kapatarak.",
        whyTr:
          "Ani saatlik dalgalanmalar eserlere zararlıdır; sistemleri tamamen kapatmadılar, yalnızca aralıkları hafifçe genişlettiler.",
      },
      {
        textTr: "Çok hassas eserleri kapalı mikro vitrinlere alıp genel sıcaklık ve nem aralıklarını yavaş mevsimsel değişime hafifçe açarak.",
        whyTr:
          "Doğru: “widening those bands slightly” ve “ultra-fragile parchment in sealed micro-cases” ikili stratejiyi tam verir.",
      },
      {
        textTr: "Yağlı boya tabloları depoya kaldırıp yalnızca taş heykelleri sergileyerek.",
        whyTr:
          "Tabloların depoya kaldırıldığı söylenmedi; hem tabloların hem heykellerin yavaş mevsimsel geçişe dayandığı belirtildi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "widening those bands slightly — while keeping ultra-fragile parchment in sealed micro-cases",
    teacherNoteTr:
      "“Razor-thin margins” (çok dar tolerans aralıkları) ve “slash by thirty percent” (yüzde otuz oranında sert düşürmek) C1 anlatım gücünü artırır.",
  },
  {
    id: "lc-93",
    level: "C1",
    topicTr: "Tarımda Su Hakkı Teşviki",
    skill: "real-cause",
    listeningLensTr:
      "Eski su yasasının çiftçileri neden tasarruftan caydırdığına dikkat et.",
    sentences: [
      {
        en: "Across several western states, century-old water law followed a strict rule known as use it or lose it.",
        breathGroups: [
          "Across several western states,",
          "century-old water law",
          "followed a strict rule",
          "known as use it or lose it.",
        ],
        tr: "Birçok batı eyaletinde yüzyıllık su hukuku “kullan ya da kaybet” olarak bilinen katı bir kuralı izliyordu.",
      },
      {
        en: "Ironically, farmers who invested in modern drip irrigation risked forfeiting their legal water allocation in future dry years if they drew less than their full quota.",
        breathGroups: [
          "Ironically,",
          "farmers who invested in modern drip irrigation",
          "risked forfeiting their legal water allocation",
          "in future dry years",
          "if they drew less than their full quota.",
        ],
        tr: "İronik biçimde modern damla sulamaya yatırım yapan çiftçiler, tam kotalarından az su çekerlerse gelecekteki kurak yıllarda yasal su tahsislerini kaybetme riskine giriyordu.",
      },
      {
        en: "Recent legal reforms finally allow growers to lease conserved water back to rivers or cities without surrendering their underlying rights.",
        breathGroups: [
          "Recent legal reforms",
          "finally allow growers",
          "to lease conserved water",
          "back to rivers or cities",
          "without surrendering their underlying rights.",
        ],
        tr: "Son yasal reformlar nihayet üreticilerin, temel haklarından vazgeçmeden tasarruf ettikleri suyu nehirlere veya şehirlere kiralamalarına olanak tanıyor.",
      },
    ],
    questionTr: "Eski “kullan ya da kaybet” kuralı tarımda neden ters bir etki yaratıyordu?",
    options: [
      {
        textTr: "Modern damla sulama sistemlerinin kurulumu yasayla açıkça yasaklandığı için.",
        whyTr:
          "Damla sulama yasak değildi; ancak su tasarrufu yapmak çiftçinin yasal kotasını riske atıyordu.",
      },
      {
        textTr: "Şehirlerin çiftçilerden su satın alması kurak mevsimlerde nehirlere zarar verdiği için.",
        whyTr:
          "Suyun şehirlere veya nehirlere kiralanması eski sorun değil, yeni reformun getirdiği çözümdür.",
      },
      {
        textTr: "Kotasından az su kullanan tasarruflu çiftçiler gelecek yıllardaki yasal su haklarını kaybetme riskiyle karşılaştığı için.",
        whyTr:
          "Doğru: “risked forfeiting their legal water allocation ... if they drew less than their full quota” istenmeyen teşvik bozulmasını anlatır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "risked forfeiting their legal water allocation in future dry years if they drew less than their full quota",
    teacherNoteTr:
      "“Ironically” (ironik biçimde) bir yasanın veya politikanın amaçlananın tam tersi sonuç doğurduğunu işaret eder.",
  },
  {
    id: "lc-94",
    level: "C1",
    topicTr: "Mühendislik Borcu ve Hızlı Yayın",
    skill: "speaker-attitude",
    listeningLensTr:
      "Baş mühendisin hızlı kod çıkarmanın her zaman kötü mü yoksa nasıl yönetilmesi gerektiğini mi savunduğunu yakala.",
    sentences: [
      {
        en: "Software teams sometimes talk about technical debt as if every shortcut were an unforgivable sin.",
        breathGroups: [
          "Software teams sometimes talk",
          "about technical debt",
          "as if every shortcut",
          "were an unforgivable sin.",
        ],
        tr: "Yazılım ekipleri bazen teknik borçtan, sanki her kestirme affedilmez bir günahmış gibi söz eder.",
      },
      {
        en: "In reality, taking a deliberate, well-documented shortcut to test whether customers actually want a feature can be entirely sound engineering.",
        breathGroups: [
          "In reality,",
          "taking a deliberate, well-documented shortcut",
          "to test whether customers actually want a feature",
          "can be entirely sound engineering.",
        ],
        tr: "Gerçekte, müşterilerin bir özelliği gerçekten isteyip istemediğini sınamak için bilinçli ve iyi belgelenmiş bir kestirme almak son derece sağlam bir mühendislik olabilir.",
      },
      {
        en: "The trouble starts only when teams treat temporary scaffolding as permanent architecture and never schedule time to pay the loan back.",
        breathGroups: [
          "The trouble starts only when teams",
          "treat temporary scaffolding",
          "as permanent architecture",
          "and never schedule time",
          "to pay the loan back.",
        ],
        tr: "Sorun ancak ekipler geçici iskeleyi kalıcı mimari gibi görüp bu borcu geri ödemek için hiç zaman planlamadığında başlar.",
      },
    ],
    questionTr: "Konuşmacının yazılım geliştirmedeki “teknik borç” konusundaki görüşü nedir?",
    options: [
      {
        textTr: "Bilinçli ve belgeli kestirmeler deneme aşamasında mantıklıdır; asıl sorun geçici çözümü kalıcı bırakıp sonradan düzeltmemektir.",
        whyTr:
          "Doğru: “deliberate, well-documented shortcut ... sound engineering” ile “trouble starts only when ... never schedule time to pay the loan back” dengesini tam kurar.",
      },
      {
        textTr: "Müşteri tepkisini görmek için bile olsa hiçbir projede kestirme çözüme başvurulmamalıdır.",
        whyTr:
          "Konuşmacı tam olarak bu mutlakçı tutumu (“as if every shortcut were an unforgivable sin”) eleştiriyor.",
      },
      {
        textTr: "Hızlı büyüyen şirketler mimari temizliğe vakit ayırmak yerine her zaman geçici kodla devam etmelidir.",
        whyTr:
          "Geçici iskeleyi kalıcı mimari gibi bırakmanın asıl sorun kaynağı olduğunu özellikle vurguladı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "The trouble starts only when teams treat temporary scaffolding as permanent architecture",
    teacherNoteTr:
      "“As if ... were ...” (sanki ... -miş gibi) kalıbı konuşmacının reddettiği abartılı bakış açısını tanıtır.",
  },
  {
    id: "lc-95",
    level: "C1",
    topicTr: "Tıp Eğitiminde Empati Dersleri",
    skill: "contrast",
    listeningLensTr:
      "Eğitimde anlatılan iletişim becerisinin hastane iş yüküyle nasıl çeliştiğini dinle.",
    sentences: [
      {
        en: "Over the last fifteen years, nearly every medical school has added workshops on empathetic listening and clear bedside communication.",
        breathGroups: [
          "Over the last fifteen years,",
          "nearly every medical school has added workshops",
          "on empathetic listening",
          "and clear bedside communication.",
        ],
        tr: "Son on beş yılda neredeyse her tıp fakültesi empatik dinleme ve açık hasta başı iletişimi üzerine atölyeler ekledi.",
      },
      {
        en: "Graduates leave campus genuinely committed to giving patients unhurried attention.",
        breathGroups: [
          "Graduates leave campus",
          "genuinely committed",
          "to giving patients unhurried attention.",
        ],
        tr: "Mezunlar kampüsten hastalara telaşsız ilgi göstermeye gerçekten adanmış olarak ayrılıyor.",
      },
      {
        en: "Yet once they enter clinics structured around fifteen-minute billing slots and endless electronic forms, institutional incentives quietly erode the very habits those courses tried to cultivate.",
        breathGroups: [
          "Yet once they enter clinics",
          "structured around fifteen-minute billing slots",
          "and endless electronic forms,",
          "institutional incentives quietly erode",
          "the very habits those courses tried to cultivate.",
        ],
        tr: "Ancak on beş dakikalık faturalandırma dilimleri ve bitmeyen elektronik formlar etrafında kurulan kliniklere girdiklerinde, kurumsal teşvikler bu derslerin yetiştirmeye çalıştığı alışkanlıkları sessizce aşındırıyor.",
      },
    ],
    questionTr: "Parçaya göre tıp fakültelerindeki empati eğitimi uygulamada neden zayıflıyor?",
    options: [
      {
        textTr: "Genç doktorlar mezun olur olmaz hastalarla iletişim kurmanın önemsiz olduğuna inandıkları için.",
        whyTr:
          "Tam tersine mezunlar kampüsten bu konuya samimiyetle bağlı (“genuinely committed”) ayrılıyor.",
      },
      {
        textTr: "On beş dakikalık randevu dilimleri ve yoğun elektronik kayıt yükü, kazanılan iletişim alışkanlıklarını aşındırdığı için.",
        whyTr:
          "Doğru: “fifteen-minute billing slots and endless electronic forms” kurumsal baskısının alışkanlıkları aşındırdığı vurgulanıyor.",
      },
      {
        textTr: "Tıp fakültelerinin çoğu hâlâ müfredatına iletişim atölyesi eklemeyi reddettiği için.",
        whyTr:
          "İlk cümlede neredeyse her tıp fakültesinin bu atölyeleri eklediği belirtildi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "institutional incentives quietly erode the very habits those courses tried to cultivate",
    teacherNoteTr:
      "“The very + isim” (tam da o ...) ifadesi önceki emekle sonradan yaşanan aşınma arasındaki dramatik çelişkiyi büyütür.",
  },
  {
    id: "lc-96",
    level: "C1",
    topicTr: "Kısa Süreli Kiralama ve Konut Piyasası",
    skill: "precision-detail",
    listeningLensTr:
      "Kısa süreli kiralama sınırının hangi tür mülkleri hedef aldığını ve neyi serbest bıraktığını yakala.",
    sentences: [
      {
        en: "When the resort town drafted limits on short-term vacation rentals, critics warned that local homeowners renting out a spare bedroom would be pushed into debt.",
        breathGroups: [
          "When the resort town drafted limits",
          "on short-term vacation rentals,",
          "critics warned that local homeowners",
          "renting out a spare bedroom",
          "would be pushed into debt.",
        ],
        tr: "Tatil beldesi kısa süreli tatil kiralamalarına sınır taslağı hazırladığında eleştirmenler boş odasını kiraya veren yerel ev sahiplerinin borca sürükleneceği uyarısını yaptı.",
      },
      {
        en: "The ordinance that actually passed drew a sharp line between owner-occupied homes and investor-owned entire units.",
        breathGroups: [
          "The ordinance that actually passed",
          "drew a sharp line",
          "between owner-occupied homes",
          "and investor-owned entire units.",
        ],
        tr: "Gerçekte kabul edilen yönetmelik ise sahibinin ikamet ettiği evler ile yatırımcılara ait tam daireler arasına keskin bir çizgi çekti.",
      },
      {
        en: "Residents who live on site can still host guests year-round, whereas corporate buyers holding vacant houses solely for weekend turnover face a strict cap.",
        breathGroups: [
          "Residents who live on site",
          "can still host guests year-round,",
          "whereas corporate buyers holding vacant houses",
          "solely for weekend turnover",
          "face a strict cap.",
        ],
        tr: "Evde bizzat yaşayan sakinler yıl boyu misafir ağırlamaya devam edebilirken, yalnızca hafta sonu sirkülasyonu için boş ev tutan kurumsal alıcılar sıkı bir kotayla karşılaşıyor.",
      },
    ],
    questionTr: "Kabul edilen yönetmelik hangi ayrımı getiriyor?",
    options: [
      {
        textTr: "Bölgedeki tüm kısa süreli tatil kiralamalarını hem yerel sakinler hem de şirketler için yasaklıyor.",
        whyTr:
          "Evinde bizzat yaşayan sakinler yıl boyu misafir ağırlamayı sürdürebiliyor (“can still host guests year-round”).",
      },
      {
        textTr: "Kurumsal alıcıları serbest bırakıp yalnızca boş oda kiralayan yerel sakinlere kota uyguluyor.",
        whyTr:
          "Tam tersi: kısıtlama yatırımcılara ait boş evlere getirildi, ikamet eden ev sahipleri korundu.",
      },
      {
        textTr: "Evinde yaşayan sakinlerin yıl boyu kiralamasını serbest bırakıp yalnızca tatil için boş tutulan yatırımcı evlerine sıkı sınır koyuyor.",
        whyTr:
          "Doğru: “drew a sharp line between owner-occupied homes and investor-owned entire units” ayrımını eksiksiz yansıtır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "drew a sharp line between owner-occupied homes and investor-owned entire units",
    teacherNoteTr:
      "“Draw a sharp line between X and Y” (X ile Y arasına net bir sınır çekmek) yasa ve politika analizlerinde çok sık duyulur.",
  },
  {
    id: "lc-97",
    level: "C1",
    topicTr: "Müze Ziyaretçi Süresi ve Sanat Algısı",
    skill: "real-cause",
    listeningLensTr:
      "İzleyicilerin tabloların önünde neden ortalama yirmi saniye kaldığını ve küçük bir değişikliğin bunu nasıl uzattığını dinle.",
    sentences: [
      {
        en: "Gallery surveys have long noted that the average museum visitor spends barely twenty seconds in front of a celebrated painting before moving on.",
        breathGroups: [
          "Gallery surveys have long noted",
          "that the average museum visitor",
          "spends barely twenty seconds",
          "in front of a celebrated painting",
          "before moving on.",
        ],
        tr: "Galeri anketleri uzun zamandır ortalama bir müze ziyaretçisinin ünlü bir tablonun önünde geçmeden önce zar zor yirmi saniye harcadığını kaydediyor.",
      },
      {
        en: "Curators used to blame shrinking modern attention spans, assuming smartphones had ruined patient observation.",
        breathGroups: [
          "Curators used to blame",
          "shrinking modern attention spans,",
          "assuming smartphones had ruined",
          "patient observation.",
        ],
        tr: "Küratörler eskiden akıllı telefonların sabırlı gözlemi mahvettiğini varsayarak daralan modern dikkat süresini suçlardı.",
      },
      {
        en: "Yet when one museum replaced dense academic wall labels with a single open-ended question beside each canvas and added wooden benches, average viewing time tripled.",
        breathGroups: [
          "Yet when one museum replaced",
          "dense academic wall labels",
          "with a single open-ended question beside each canvas",
          "and added wooden benches,",
          "average viewing time tripled.",
        ],
        tr: "Oysa bir müze yoğun akademik duvar metinlerini her tuvalin yanında tek bir açık uçlu soruyla değiştirip ahşap banklar eklediğinde ortalama izleme süresi üçe katlandı.",
      },
    ],
    questionTr: "Müzenin deneyi ziyaretçilerin izleme süresi hakkında neyi ortaya koydu?",
    options: [
      {
        textTr: "Yoğun akademik yazılar yerine açık uçlu bir soru ve oturma bankı eklenince izleme süresinin üçe katlanabildiğini.",
        whyTr:
          "Doğru: Sorun sadece telefonlar değildi; sunum biçimi değişince “average viewing time tripled”.",
      },
      {
        textTr: "Galerilerde telefon kullanımını yasaklamak dışında hiçbir yöntemin izleme süresini uzatmadığını.",
        whyTr:
          "Telefon yasağından bahsedilmedi; duvar yazısı değişimi ve banklar süreyi üçe katladı.",
      },
      {
        textTr: "Daha uzun ve ayrıntılı akademik duvar metinlerinin ziyaretçileri tablo başında daha çok tuttuğunu.",
        whyTr:
          "Tam tersine yoğun akademik etiketler kaldırılıp tek bir açık uçlu soru konulduğunda süre uzadı.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "replaced dense academic wall labels with a single open-ended question beside each canvas and added wooden benches",
    teacherNoteTr:
      "“Used to blame ... Yet when ...” yapısı kolay bir kültürel suçlamayı somut bir deney sonucuyla çürütür.",
  },
  {
    id: "lc-98",
    level: "C1",
    topicTr: "Hava Tahmini ve Olasılık Dili",
    skill: "precision-detail",
    listeningLensTr:
      "Meteorologların %30 yağmur ihtimaliyle gerçekte neyi kastettiğine ve halkın bunu nasıl yanlış okuduğuna bak.",
    sentences: [
      {
        en: "When a local forecast shows a thirty percent chance of rain, many viewers conclude it will stay dry and leave their raincoats at home.",
        breathGroups: [
          "When a local forecast shows",
          "a thirty percent chance of rain,",
          "many viewers conclude it will stay dry",
          "and leave their raincoats at home.",
        ],
        tr: "Yerel hava tahmini yüzde otuz yağmur ihtimali gösterdiğinde birçok izleyici havanın kuru kalacağı sonucuna varıp yağmurluğunu evde bırakır.",
      },
      {
        en: "When an afternoon downpour inevitably hits three times out of ten, those same viewers complain that weather models are unreliable.",
        breathGroups: [
          "When an afternoon downpour inevitably hits",
          "three times out of ten,",
          "those same viewers complain",
          "that weather models are unreliable.",
        ],
        tr: "Ondan üçünde öğleden sonra sağanak kaçınılmaz olarak bastırdığında aynı izleyiciler hava modellerinin güvenilmez olduğundan yakınır.",
      },
      {
        en: "In truth, a well-calibrated thirty percent forecast ought to rain roughly three out of ten times; the confusion stems from mistaking a low probability for a promise of sunshine.",
        breathGroups: [
          "In truth,",
          "a well-calibrated thirty percent forecast",
          "ought to rain roughly three out of ten times;",
          "the confusion stems from mistaking",
          "a low probability",
          "for a promise of sunshine.",
        ],
        tr: "Gerçekte iyi kalibre edilmiş bir yüzde otuz tahmini kabaca on seferin üçünde yağmur getirmelidir; kafa karışıklığı düşük bir olasılığı güneş sözü sanmaktan kaynaklanır.",
      },
    ],
    questionTr: "Parçaya göre yüzde otuz yağmur tahmininin ardından yağmur yağması neyi gösterir?",
    options: [
      {
        textTr: "Bölgesel hava tahmin modellerinin modern dönemde hâlâ güvenilmez olduğunu.",
        whyTr:
          "Bu, olasılık dilini yanlış yorumlayan izleyicilerin hatalı şikâyetidir.",
      },
      {
        textTr: "On seferin yaklaşık üçünde yağmur yağmasının aslında modelin doğru kalibre edildiğini gösterdiğini.",
        whyTr:
          "Doğru: “well-calibrated thirty percent forecast ought to rain roughly three out of ten times” ana fikri verir.",
      },
      {
        textTr: "Meteorologların yüzde ellinin altındaki yağış ihtimallerini hiç duyurmaması gerektiğini.",
        whyTr:
          "Böyle bir sansür önerilmedi; sorunun olasılıkları kesin söz sanmaktan doğduğu açıklandı.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "confusion stems from mistaking a low probability for a promise of sunshine",
    teacherNoteTr:
      "“Stem from” (-den kaynaklanmak) ve “mistake X for Y” (X'i yanlışlıkla Y sanmak) analitik açıklamalarda çok sık kullanılır.",
  },
  {
    id: "lc-99",
    level: "C1",
    topicTr: "Bilimsel Yayınlarda Olumsuz Sonuç Eksikliği",
    skill: "real-cause",
    listeningLensTr:
      "Başarısız deneylerin yayımlanmamasının bilimsel kaynakları nasıl israf ettiğini yakala.",
    sentences: [
      {
        en: "Academic journals overwhelmingly favor eye-catching discoveries, leaving carefully executed studies that find no effect sitting unpublished in lab folders.",
        breathGroups: [
          "Academic journals overwhelmingly favor",
          "eye-catching discoveries,",
          "leaving carefully executed studies",
          "that find no effect",
          "sitting unpublished in lab folders.",
        ],
        tr: "Akademik dergiler ezici biçimde dikkat çekici keşifleri tercih eder ve hiçbir etki bulamayan özenle yürütülmüş çalışmaları laboratuvar klasörlerinde yayımlanmadan bırakır.",
      },
      {
        en: "Because those null findings never enter the public record, other research groups unknowingly spend years and millions in grant money repeating the exact same dead ends.",
        breathGroups: [
          "Because those null findings",
          "never enter the public record,",
          "other research groups unknowingly spend",
          "years and millions in grant money",
          "repeating the exact same dead ends.",
        ],
        tr: "Bu boş sonuçlar kamusal kayıtlara hiç girmediği için diğer araştırma grupları farkında olmadan yıllarını ve milyonlarca dolarlık fonu tam aynı çıkmaz sokakları tekrarlayarak harcar.",
      },
      {
        en: "That is why several major funders now require teams to register trial designs in advance and publish outcomes regardless of whether the hypothesis pans out.",
        breathGroups: [
          "That is why several major funders",
          "now require teams",
          "to register trial designs in advance",
          "and publish outcomes",
          "regardless of whether the hypothesis pans out.",
        ],
        tr: "Bu yüzden birkaç büyük fon sağlayıcı artık ekiplerin deney tasarımlarını önceden kaydetmesini ve hipotez tutsun ya da tutmasın sonuçları yayımlamasını şart koşuyor.",
      },
    ],
    questionTr: "Büyük araştırma fonları neden hipotez tutmasa bile sonuçların yayımlanmasını şart koşuyor?",
    options: [
      {
        textTr: "Akademik dergilerin basacak yeterli sayıda olumlu araştırma bulamaması yüzünden.",
        whyTr:
          "Dergiler zaten dikkat çekici olumlu keşifleri tercih ediyor; eksiklik olumsuz/etkisiz sonuçlardadır.",
      },
      {
        textTr: "Başarısız deney yapan laboratuvarların bir daha fon almasını engellemek için.",
        whyTr:
          "Amaç cezalandırmak değil, diğer ekiplerin aynı çıkmazı tekrarlamasını önlemektir.",
      },
      {
        textTr: "Başka ekiplerin aynı çıkmaz deneyleri farkında olmadan tekrarlayıp yıllar ve milyonlar harcamasını önlemek için.",
        whyTr:
          "Doğru: “unknowingly spend years and millions ... repeating the exact same dead ends” ve “That is why...” reformun doğrudan gerekçesidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "repeating the exact same dead ends",
    teacherNoteTr:
      "“Null findings” (etki bulunamayan sonuçlar) ve “pan out” (beklendiği gibi sonuç vermek/tutmak) bilim ve iş İngilizcesinde çok değerlidir.",
  },
  {
    id: "lc-100",
    level: "C1",
    topicTr: "Diplomatik Metinde Bilinçli Muallak İfade",
    skill: "speaker-attitude",
    listeningLensTr:
      "Anlaşma metnindeki ucu açık ifadelerin acemilikten mi yoksa bilinçli bir diplomasiden mi doğduğunu dinle.",
    sentences: [
      {
        en: "Outside commentators frequently mock international agreements for phrasing sensitive clauses in vague, elastic language.",
        breathGroups: [
          "Outside commentators frequently mock",
          "international agreements",
          "for phrasing sensitive clauses",
          "in vague, elastic language.",
        ],
        tr: "Dışarıdan yorumcular sık sık uluslararası anlaşmaları hassas maddeleri muğlak ve esnek bir dille kaleme aldıkları için alaya alır.",
      },
      {
        en: "Yet seasoned diplomats know that demanding airtight definitions on every disputed point before signing often collapses talks altogether.",
        breathGroups: [
          "Yet seasoned diplomats know",
          "that demanding airtight definitions",
          "on every disputed point before signing",
          "often collapses talks altogether.",
        ],
        tr: "Oysa deneyimli diplomatlar, imzadan önce her tartışmalı noktada su geçirmez tanımlar talep etmenin çoğu zaman görüşmeleri bütünüyle çökerttiğini bilir.",
      },
      {
        en: "Constructive ambiguity buys both capitals domestic breathing room to ratify the broader framework, leaving technical committees to hammer out fine details once trust has taken root.",
        breathGroups: [
          "Constructive ambiguity buys both capitals",
          "domestic breathing room",
          "to ratify the broader framework,",
          "leaving technical committees",
          "to hammer out fine details",
          "once trust has taken root.",
        ],
        tr: "Yapıcı muğlaklık her iki başkente de geniş çerçeveyi onaylatacak iç siyaset nefesi kazandırır ve güven kökleştikten sonra ince ayrıntıları şekillendirmeyi teknik komitelere bırakır.",
      },
    ],
    questionTr: "Parçaya göre diplomatlar anlaşmalarda neden bazen “yapıcı muğlaklık” kullanır?",
    options: [
      {
        textTr: "Anlaşma taslağını hazırlamak için yeterli hukuk danışmanları bulunmadığından.",
        whyTr:
          "Bu bir eksiklik değil, görüşmelerin çökmesini önleyen bilinçli bir müzakere aracıdır.",
      },
      {
        textTr: "Geniş çerçeveyi onaylatacak siyasi alan kazanıp ince ayrıntıları güven oluştuktan sonra teknik komitelere bırakmak için.",
        whyTr:
          "Doğru: “buys both capitals domestic breathing room to ratify the broader framework” ve “hammer out fine details once trust has taken root” özünü verir.",
      },
      {
        textTr: "İmza sonrasında tarafların anlaşmanın hiçbir maddesine uymak zorunda kalmaması için.",
        whyTr:
          "Amaç yükümlülükten kaçmak değil, geniş çerçeveyi yaşatıp ayrıntıları teknik olarak tamamlamaktır.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "buys both capitals domestic breathing room to ratify the broader framework",
    teacherNoteTr:
      "“Hammer out details” (uzun tartışmayla ayrıntıları netleştirmek) ve “take root” (kökleşmek) uluslararası ilişkiler dilinin vazgeçilmezleridir.",
  },

  // ─────────────────────────── C2 Ustalık Parçaları (20 Parça: lc-101 – lc-120) ───────────────────────────
  {
    id: "lc-101",
    level: "C2",
    topicTr: "Ölçüt Yasası ve Performans Yanılsaması",
    skill: "real-cause",
    listeningLensTr:
      "Çağrı merkezinin süreyi kısaltma hedefinin müşteri deneyimini gerçekte nasıl bozduğunu yakala.",
    sentences: [
      {
        en: "Once management tied quarterly bonuses strictly to keeping average call duration under four minutes, the dashboard turned gloriously green within a month.",
        breathGroups: [
          "Once management tied quarterly bonuses",
          "strictly to keeping average call duration",
          "under four minutes,",
          "the dashboard turned gloriously green",
          "within a month.",
        ],
        tr: "Yönetim üç aylık primleri kesin biçimde ortalama çağrı süresini dört dakikanın altında tutmaya bağlayınca, gösterge paneli bir ay içinde göz kamaştırıcı bir yeşile döndü.",
      },
      {
        en: "Buried two tabs deeper, however, repeat callbacks from unresolved customers surged to an all-time high because agents were rushing people off the line before diagnosing complex issues.",
        breathGroups: [
          "Buried two tabs deeper, however,",
          "repeat callbacks from unresolved customers",
          "surged to an all-time high",
          "because agents were rushing people off the line",
          "before diagnosing complex issues.",
        ],
        tr: "Ancak iki sekme derine gömülü veride, temsilciler karmaşık sorunları teşhis etmeden müşterileri hattan hızla uğurladığı için çözümsüz kalan geri aramalar tüm zamanların zirvesine fırladı.",
      },
      {
        en: "It was a textbook demonstration that the moment a convenient proxy becomes an inflexible target, organizations optimize the appearance of efficiency at the expense of actual service.",
        breathGroups: [
          "It was a textbook demonstration",
          "that the moment a convenient proxy",
          "becomes an inflexible target,",
          "organizations optimize the appearance of efficiency",
          "at the expense of actual service.",
        ],
        tr: "Bu, elverişli bir göstergenin katı bir hedefe dönüştüğü anda kurumların gerçek hizmet pahasına verimlilik görüntüsünü eniyilediğinin ders kitabı niteliğinde bir kanıtıydı.",
      },
    ],
    questionTr: "Parçadaki “gösterge panelinin göz kamaştırıcı yeşile dönmesi” neyi örneklendirmektedir?",
    options: [
      {
        textTr: "Tek bir ölçüt katı hedefe dönüştüğünde gerçek hizmet kalitesi düşerken yalnızca yüzeydeki verimlilik görüntüsünün iyileşmesini.",
        whyTr:
          "Doğru: Goodhart Yasası'nı yansıtan “optimize the appearance of efficiency at the expense of actual service” temel tezdir.",
      },
      {
        textTr: "Prim sisteminin karmaşık müşteri sorunlarını dört dakikanın altında kalıcı olarak çözdüğünü.",
        whyTr:
          "Tam tersine sorunlar çözülmediği için tekrar aramalar rekor seviyeye çıktı.",
      },
      {
        textTr: "Müşteri temsilcilerinin yeni yazılım arayüzündeki sekmeleri kullanmakta zorlandığını.",
        whyTr:
          "“Buried two tabs deeper” yazılım zorluğunu değil, asıl olumsuz metriğin üst düzey raporda gizli kaldığını anlatır.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "optimize the appearance of efficiency at the expense of actual service",
    teacherNoteTr:
      "C2 metinlerde “gloriously green” gibi hafif alaycı (ironic) sıfatlar hemen ardından gelecek çelişkinin habercisidir.",
  },
  {
    id: "lc-102",
    level: "C2",
    topicTr: "Kurumsal Hafıza Kaybı",
    skill: "contrast",
    listeningLensTr:
      "Maliyet düşüşünün bilanço tablosunda görünmeyen gizli bedelini yakala.",
    sentences: [
      {
        en: "On paper, replacing retiring senior technicians with newly minted contractors looked like an effortless triumph of payroll discipline.",
        breathGroups: [
          "On paper,",
          "replacing retiring senior technicians",
          "with newly minted contractors",
          "looked like an effortless triumph",
          "of payroll discipline.",
        ],
        tr: "Kâğıt üzerinde emekli olan kıdemli teknisyenleri yeni sözleşmeli personelle değiştirmek, bordro disiplininin zahmetsiz bir zaferi gibi görünüyordu.",
      },
      {
        en: "No spreadsheet line item captured the tacit judgment those veterans carried — the subtle vibration that signals a turbine bearing is weeks from failure long before sensors trip.",
        breathGroups: [
          "No spreadsheet line item captured",
          "the tacit judgment those veterans carried —",
          "the subtle vibration",
          "that signals a turbine bearing is weeks from failure",
          "long before sensors trip.",
        ],
        tr: "Hiçbir tablo satırı o kıdemlilerin taşıdığı örtük sezgiyi kaydetmiyordu: sensörler alarm vermeden haftalar önce bir türbin rulmanının arızaya gittiğini haber veren o ince titreşimi.",
      },
      {
        en: "A single unscheduled plant outage the following winter wiped out three years of projected wage savings in forty-eight hours.",
        breathGroups: [
          "A single unscheduled plant outage",
          "the following winter",
          "wiped out three years",
          "of projected wage savings",
          "in forty-eight hours.",
        ],
        tr: "Ertesi kış yaşanan tek bir plansız tesis duruşu, öngörülen üç yıllık ücret tasarrufunu kırk sekiz saat içinde silip süpürdü.",
      },
    ],
    questionTr: "Konuşmacı kıdemli teknisyenlerin yerine daha ucuz sözleşmeli personel alınmasını nasıl yorumluyor?",
    options: [
      {
        textTr: "Modern sensörlerin kıdemli deneyiminin yerini tamamen aldığını ve bordro tasarrufunun kalıcı olduğunu savunuyor.",
        whyTr:
          "Tam tersine kıdemlilerin sensörlerden haftalar önce fark ettiği örtük yargının yerini hiçbir satırın tutamadığını söylüyor.",
      },
      {
        textTr: "Bilançoda görünmeyen örtük deneyimin kaybının, tek bir plansız arızayla üç yıllık tasarrufu sildiğini vurguluyor.",
        whyTr:
          "Doğru: “tacit judgment” kaybı ile “wiped out three years of projected wage savings in forty-eight hours” eleştirinin kalbidir.",
      },
      {
        textTr: "Sözleşmeli teknisyenlerin kış aylarında çalışmayı reddetmesi yüzünden tesisin kapandığını anlatıyor.",
        whyTr:
          "Çalışmayı reddetmekten değil, erken arıza belirtilerini fark eden kurumsal hafızanın kaybından söz ediliyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "wiped out three years of projected wage savings in forty-eight hours",
    teacherNoteTr:
      "“Tacit judgment” (yazılı kurallara dökülemeyen deneyim temelli sezgi) ve “On paper ...” (kâğıt üzerinde...) C2 kurumsal eleştirinin tipik araçlarıdır.",
  },
  {
    id: "lc-103",
    level: "C2",
    topicTr: "Trafik Şeridi ve Uyarılmış Talep Paradoksu",
    skill: "real-cause",
    listeningLensTr:
      "Otoyol genişletmenin birkaç yıl içinde neden eski sıkışıklığı geri getirdiğini yakala.",
    sentences: [
      {
        en: "Widening a congested suburban freeway feels intuitively like pouring a crowded river into a broader channel.",
        breathGroups: [
          "Widening a congested suburban freeway",
          "feels intuitively",
          "like pouring a crowded river",
          "into a broader channel.",
        ],
        tr: "Tıkalı bir banliyö otoyolunu genişletmek sezgisel olarak taşkın bir nehri daha geniş bir yatağa akıtmak gibi hissettirir.",
      },
      {
        en: "Unlike water, however, commuters respond to newly freed asphalt: drivers who previously took trains, carpooled, or shifted trips off-peak promptly return to solo rush-hour driving.",
        breathGroups: [
          "Unlike water, however,",
          "commuters respond to newly freed asphalt:",
          "drivers who previously took trains, carpooled,",
          "or shifted trips off-peak",
          "promptly return to solo rush-hour driving.",
        ],
        tr: "Ancak suyun aksine yolcular yeni açılan asfalta tepki verir: önceden trene binen, araç paylaşan veya yolculuğunu sakin saatlere kaydıran sürücüler derhâl yoğun saatte tek başına araç sürmeye döner.",
      },
      {
        en: "Within five years, travel speeds settle back to baseline — leaving taxpayers with the same commute, higher maintenance liabilities, and a heavier carbon footprint.",
        breathGroups: [
          "Within five years,",
          "travel speeds settle back to baseline —",
          "leaving taxpayers with the same commute,",
          "higher maintenance liabilities,",
          "and a heavier carbon footprint.",
        ],
        tr: "Beş yıl içinde seyahat hızları eski düzeyine geri oturur ve vergi mükelleflerine aynı trafik süresi, daha yüksek bakım yükü ve daha ağır bir karbon ayak izi bırakır.",
      },
    ],
    questionTr: "Konuşmacı otoyolu genişletmenin neden kalıcı trafik rahatlaması sağlamadığını açıklıyor?",
    options: [
      {
        textTr: "İnşaat çalışmaları beş yıldan uzun sürdüğü için şeritler hiçbir zaman tam kapasite açılamadığından.",
        whyTr:
          "İnşaat süresinden değil, genişletme sonrası beş yıl içinde hızların eski hâline dönmesinden bahsediliyor.",
      },
      {
        textTr: "Nüfus artışı dışında tren seferleri iptal edildiği için kimsenin toplu taşıma seçeneği kalmadığından.",
        whyTr:
          "Trenlerin iptal edildiği söylenmedi; sürücüler açılan şeritlere tepki vererek kendi tercihleriyle solo sürüşe dönüyor.",
      },
      {
        textTr: "Açılan kapasite, önceden tren kullanan veya saat kaydıran sürücüleri tekrar yoğun saatte tek başına trafiğe çektiği için.",
        whyTr:
          "Doğru: Uyarılmış talep (“commuters respond to newly freed asphalt ... promptly return to solo rush-hour driving”) olgunun çekirdeğidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "drivers who previously took trains, carpooled, or shifted trips off-peak promptly return to solo rush-hour driving",
    teacherNoteTr:
      "“Feels intuitively like ... Unlike X, however ...” benzetmeyi kurup hemen ardından insan davranışının mekanik sistemlerden farkını vurur.",
  },
  {
    id: "lc-104",
    level: "C2",
    topicTr: "Edebiyat Eleştirisinde Ölçülü Övgü",
    skill: "speaker-attitude",
    listeningLensTr:
      "Eleştirmenin romanı tamamen reddedip reddetmediğini, asıl eksikliğin nerede durduğunu dikkatle dinle.",
    sentences: [
      {
        en: "There is no denying the novel's verbal sheen; sentence by sentence, its portrait of post-industrial Detroit is crafted with almost sculptural precision.",
        breathGroups: [
          "There is no denying",
          "the novel's verbal sheen;",
          "sentence by sentence,",
          "its portrait of post-industrial Detroit",
          "is crafted with almost sculptural precision.",
        ],
        tr: "Romanın dilsel parlaklığı inkâr edilemez; cümle cümle sanayi sonrası Detroit portresi neredeyse heykeltıraş titizliğiyle işlenmiş.",
      },
      {
        en: "Yet admiration for the prose gradually gives way to a peculiar chill, as though the author were arranging museum specimens rather than breathing life into flawed people.",
        breathGroups: [
          "Yet admiration for the prose",
          "gradually gives way to a peculiar chill,",
          "as though the author were arranging museum specimens",
          "rather than breathing life into flawed people.",
        ],
        tr: "Yine de düzyazıya duyulan hayranlık zamanla tuhaf bir soğukluğa bırakıyor yerini; sanki yazar kusurlu insanlara can vermek yerine müze örnekleri diziyormuş gibi.",
      },
      {
        en: "One closes the final chapter impressed by how much control the writer commands, while quietly wishing she had risked a little more emotional messiness.",
        breathGroups: [
          "One closes the final chapter impressed",
          "by how much control the writer commands,",
          "while quietly wishing",
          "she had risked a little more emotional messiness.",
        ],
        tr: "Son bölümü kapatırken insan yazarın ne denli yüksek bir hâkimiyete sahip olduğundan etkileniyor, ama bir yandan da biraz daha duygusal dağınıklığı göze almasını içten içe diliyor.",
      },
    ],
    questionTr: "Eleştirmenin roman hakkındaki nihai değerlendirmesi en iyi hangisiyle özetlenir?",
    options: [
      {
        textTr: "Üslup ve dil işçiliği son derece etkileyici olsa da aşırı kontrollü anlatımı karakterleri duygusal açıdan mesafeli bırakıyor.",
        whyTr:
          "Doğru: “sculptural precision” övgüsüyle “peculiar chill” ve “risked a little more emotional messiness” eleştirisini tam dengeler.",
      },
      {
        textTr: "Hem dili dağınık hem de Detroit tasviri yüzeysel olduğu için roman bütünüyle başarısız bulunuyor.",
        whyTr:
          "Dil işçiliği tam aksine “sculptural precision” ve “verbal sheen” ile yüksek düzeyde övülüyor.",
      },
      {
        textTr: "Aşırı duygusal ve kontrolsüz anlatımı nedeniyle yazarın daha serinkanlı bir üslup benimsemesi öneriliyor.",
        whyTr:
          "Eleştiri bunun tam zıddı: roman fazla soğukkanlı ve kontrollü; biraz daha duygusal dağınıklık aranıyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "impressed by how much control the writer commands, while quietly wishing she had risked a little more emotional messiness",
    teacherNoteTr:
      "“There is no denying ... Yet ... while quietly wishing ...” C2 eleştirel üslubunda zarif, ölçülü ama keskin bir yargı kurar.",
  },
  {
    id: "lc-105",
    level: "C2",
    topicTr: "Temyiz Mahkemesi Gerekçesinin Sınırı",
    skill: "negation-scope",
    listeningLensTr:
      "Yüksek mahkemenin alt mahkeme kararını bozarken hangi konuda hüküm verip hangi konuda hüküm vermediğini ayır.",
    sentences: [
      {
        en: "Headlines rushed to declare the appellate ruling a sweeping victory for the pharmaceutical company after the panel threw out last year's multimillion-dollar verdict.",
        breathGroups: [
          "Headlines rushed to declare",
          "the appellate ruling a sweeping victory",
          "for the pharmaceutical company",
          "after the panel threw out",
          "last year's multimillion-dollar verdict.",
        ],
        tr: "Kurul geçen yılki milyonlarca dolarlık tazminat kararını bozduktan sonra manşetler temyiz hükmünü ilaç şirketi için ezici bir zafer ilan etmekte acele etti.",
      },
      {
        en: "Read the opinion itself, however, and the judges explicitly declined to endorse the company's safety claims or clear it of underlying liability.",
        breathGroups: [
          "Read the opinion itself, however,",
          "and the judges explicitly declined",
          "to endorse the company's safety claims",
          "or clear it of underlying liability.",
        ],
        tr: "Ancak gerekçeli kararın kendisini okuduğunuzda yargıçların şirketin güvenlik iddialarını onaylamayı ya da onu temel sorumluluktan aklamayı açıkça reddettiğini görürsünüz.",
      },
      {
        en: "They vacated the award on narrow procedural grounds because two expert witnesses had been improperly excluded, sending the entire dispute straight back for a fresh trial.",
        breathGroups: [
          "They vacated the award",
          "on narrow procedural grounds",
          "because two expert witnesses",
          "had been improperly excluded,",
          "sending the entire dispute straight back",
          "for a fresh trial.",
        ],
        tr: "İki bilirkişi tanığın usulsüz biçimde dışarıda bırakılması nedeniyle tazminatı dar usul gerekçesiyle iptal edip tüm uyuşmazlığı doğrudan yeni bir yargılama için geri gönderdiler.",
      },
    ],
    questionTr: "Temyiz mahkemesinin kararı hakkında doğru yorum hangisidir?",
    options: [
      {
        textTr: "Yargıçlar ilacın güvenli olduğunu tescilleyip şirketi tüm hukuki sorumluluktan kalıcı olarak akladı.",
        whyTr:
          "Yargıçlar bunu yapmayı açıkça reddetti (“explicitly declined to endorse ... or clear it of underlying liability”).",
      },
      {
        textTr: "Karar şirketi aklamadı; iki bilirkişinin usulsüz dışlanması nedeniyle hükmü iptal edip davayı yeniden yargılamaya gönderdi.",
        whyTr:
          "Doğru: “vacated the award on narrow procedural grounds” ve “sending the entire dispute straight back for a fresh trial” hukuki gerçeği verir.",
      },
      {
        textTr: "Mahkeme geçen yılki tazminat miktarını az bularak bilirkişilerle yeniden hesaplanmasını istedi.",
        whyTr:
          "Tazminat az bulunmadı; usul hatası nedeniyle karar iptal edilip dava baştan görülmek üzere iade edildi.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "vacated the award on narrow procedural grounds because two expert witnesses had been improperly excluded",
    teacherNoteTr:
      "Hukuk İngilizcesinde “vacate on narrow procedural grounds” (esastan değil dar usul gerekçesiyle bozmak) medya manşetleriyle gerçek karar arasındaki farkı çözer.",
  },
  {
    id: "lc-106",
    level: "C2",
    topicTr: "Küçük Şirketlerde Aşırı Konsensüs Tuzağı",
    skill: "contrast",
    listeningLensTr:
      "Görünürdeki uyum ve nezaketin ekibin karar kalitesini nasıl zedelediğini yakala.",
    sentences: [
      {
        en: "From the outside, the leadership team looked enviably harmonious; proposals breezed through Monday meetings without a single raised voice or awkward silence.",
        breathGroups: [
          "From the outside,",
          "the leadership team looked enviably harmonious;",
          "proposals breezed through Monday meetings",
          "without a single raised voice",
          "or awkward silence.",
        ],
        tr: "Dışarıdan bakıldığında yönetim ekibi imrenilecek kadar uyumlu görünüyordu; teklifler pazartesi toplantılarından tek bir yükselen ses ya da tuhaf sessizlik olmadan akıp geçiyordu.",
      },
      {
        en: "Only after two costly product launches flopped did an outside advisor notice that dissenting views were not absent — they were merely postponed to hallway whispers afterward.",
        breathGroups: [
          "Only after two costly product launches flopped",
          "did an outside advisor notice",
          "that dissenting views were not absent —",
          "they were merely postponed",
          "to hallway whispers afterward.",
        ],
        tr: "Ancak iki pahalı ürün lansmanı fiyaskoyla sonuçlandıktan sonra dışarıdan bir danışman, aykırı görüşlerin yok olmadığını; yalnızca toplantı sonrası koridor fısıltılarına ertelendiğini fark etti.",
      },
      {
        en: "Polite unanimity had quietly substituted for candor, depriving executives of the very skepticism that might have caught fatal assumptions early.",
        breathGroups: [
          "Polite unanimity had quietly substituted for candor,",
          "depriving executives",
          "of the very skepticism",
          "that might have caught fatal assumptions early.",
        ],
        tr: "Kibar oybirliği sessizce açık sözlülüğün yerini almış, yöneticileri ölümcül varsayımları erkenden yakalayabilecek kuşkuculuktan mahrum bırakmıştı.",
      },
    ],
    questionTr: "Danışman yönetim ekibindeki başarısız lansmanların arka planında ne tespit etti?",
    options: [
      {
        textTr: "Toplantılardaki sert tartışmalar yüzünden kararların alınmasının aylarca geciktiğini.",
        whyTr:
          "Tam tersine toplantılarda hiç ses yükselmiyor, teklifler hızla geçiyordu (“breezed through”).",
      },
      {
        textTr: "Yöneticilerin hiçbirinin ürünler hakkında eleştirel bir fikre sahip olmadığını.",
        whyTr:
          "Aykırı görüşler yok değildi (“not absent”); yalnızca toplantı masası yerine sonradan koridorlarda fısıldanıyordu.",
      },
      {
        textTr: "Aykırı görüşlerin nezaket uğruna toplantıda söylenmeyip koridor fısıltılarına ertelenmesinin hatalı varsayımları gizlediğini.",
        whyTr:
          "Doğru: “Polite unanimity had quietly substituted for candor” ve “postponed to hallway whispers” teşhisin tamamıdır.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "Polite unanimity had quietly substituted for candor",
    teacherNoteTr:
      "“Only after ... did ...” devrik (inversion) yapısı C2 anlatımda gecikmiş bir farkındalığı keskin biçimde vurgular.",
  },
  {
    id: "lc-107",
    level: "C2",
    topicTr: "Müze İadesi ve Dijital Kopya Tartışması",
    skill: "speaker-attitude",
    listeningLensTr:
      "Konuşmacının üç boyutlu taramaların yerini tutabileceği ve tutamayacağı şeyi nasıl ayırdığına odaklan.",
    sentences: [
      {
        en: "Whenever disputes arise over returning colonial-era artifacts, someone invariably proposes high-resolution three-dimensional scans as a painless compromise.",
        breathGroups: [
          "Whenever disputes arise",
          "over returning colonial-era artifacts,",
          "someone invariably proposes",
          "high-resolution three-dimensional scans",
          "as a painless compromise.",
        ],
        tr: "Sömürge dönemi eserlerinin iadesi üzerine tartışma çıktığında birileri mutlaka acısız bir uzlaşma olarak yüksek çözünürlüklü üç boyutlu taramaları önerir.",
      },
      {
        en: "Digital replicas are genuinely marvelous for remote scholarship, classroom teaching, and preserving fragile surfaces against wear.",
        breathGroups: [
          "Digital replicas are genuinely marvelous",
          "for remote scholarship, classroom teaching,",
          "and preserving fragile surfaces against wear.",
        ],
        tr: "Dijital kopyalar uzaktan akademik çalışma, sınıf içi eğitim ve hassas yüzeyleri yıpranmaya karşı koruma açısından gerçekten harikadır.",
      },
      {
        en: "Yet notice how seldom Western institutions offer to keep the flawless digital copy themselves while shipping the original bronze home — an asymmetry that quietly settles whether replicas feel interchangeable.",
        breathGroups: [
          "Yet notice how seldom Western institutions offer",
          "to keep the flawless digital copy themselves",
          "while shipping the original bronze home —",
          "an asymmetry that quietly settles",
          "whether replicas feel interchangeable.",
        ],
        tr: "Yine de Batılı kurumların kusursuz dijital kopyayı kendilerinde tutup özgün bronzu memleketine göndermeyi ne kadar nadiren teklif ettiğine dikkat edin; kopyaların gerçekten eşdeğer hissettirip hissettirmediğini sessizce çözen bir asimetri bu.",
      },
    ],
    questionTr: "Konuşmacı son cümledeki “asimetri” gözlemiyle neyi ima etmektedir?",
    options: [
      {
        textTr: "Kurumların kendilerinin kopyayla yetinmeye yanaşmamasının, dijital kopyaların özgün eserin yerini tutmadığını ele verdiğini.",
        whyTr:
          "Doğru: “how seldom Western institutions offer to keep the flawless digital copy themselves” ironisi, kopyaların eşdeğer olmadığını kanıtlar.",
      },
      {
        textTr: "Üç boyutlu taramaların akademik araştırma ve eğitimde hiçbir pratik değeri bulunmadığını.",
        whyTr:
          "İkinci cümlede bunların araştırma, eğitim ve koruma için gerçekten harika (“genuinely marvelous”) olduğu kabul edildi.",
      },
      {
        textTr: "Eserlerin anavatanlarında yüksek çözünürlüklü tarama yapabilecek teknik donanım olmadığını.",
        whyTr:
          "Teknik donanım eksikliğinden değil, kimin özgün eseri kimin kopyayı tuttuğundaki çifte standarttan söz ediliyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "an asymmetry that quietly settles whether replicas feel interchangeable",
    teacherNoteTr:
      "C2 retoriğinde “Yet notice how seldom...” (Yine de ... ne kadar nadir olduğuna dikkat edin) doğrudan suçlamadan keskin bir çifte standardı açığa çıkarır.",
  },
  {
    id: "lc-108",
    level: "C2",
    topicTr: "Tasarruf Paradoksu ve Ekonomik Durgunluk",
    skill: "real-cause",
    listeningLensTr:
      "Tek bir hane için mantıklı olan davranışın herkes aynı anda yapınca neden ters etki doğurduğunu yakala.",
    sentences: [
      {
        en: "For an individual household facing uncertain times, cutting discretionary spending and building cash reserves is plain common sense.",
        breathGroups: [
          "For an individual household",
          "facing uncertain times,",
          "cutting discretionary spending",
          "and building cash reserves",
          "is plain common sense.",
        ],
        tr: "Belirsiz dönemlerle karşılaşan tek bir hane için isteğe bağlı harcamaları kısmak ve nakit yedeği oluşturmak düpedüz sağduyudur.",
      },
      {
        en: "In a broader economy, however, one family's expenditure is another business's revenue and another worker's paycheck.",
        breathGroups: [
          "In a broader economy, however,",
          "one family's expenditure",
          "is another business's revenue",
          "and another worker's paycheck.",
        ],
        tr: "Ancak daha geniş bir ekonomide bir ailenin harcaması başka bir işletmenin geliri ve başka bir çalışanın maaşıdır.",
      },
      {
        en: "When millions tighten their belts simultaneously, falling demand triggers layoffs that shrink total income — making collective caution deepen the very downturn each family hoped to weather.",
        breathGroups: [
          "When millions tighten their belts simultaneously,",
          "falling demand triggers layoffs",
          "that shrink total income —",
          "making collective caution deepen",
          "the very downturn each family hoped to weather.",
        ],
        tr: "Milyonlar aynı anda kemer sıktığında düşen talep toplam geliri daraltan işten çıkarmaları tetikler ve kolektif ihtiyat, her ailenin atlatmayı umduğu durgunluğu daha da derinleştirir.",
      },
    ],
    questionTr: "Parçada anlatılan ekonomik paradoks nedir?",
    options: [
      {
        textTr: "Tek bir ailenin zor zamanlarda nakit biriktirmesinin her zaman mantıksız bir karar olması.",
        whyTr:
          "İlk cümlede tek bir hane için bunun düpedüz sağduyu (“plain common sense”) olduğu açıkça kabul edildi.",
      },
      {
        textTr: "Bireysel olarak sağduyulu olan harcama kısma davranışı herkesçe eşzamanlı yapıldığında talebi ve gelirleri düşürerek durgunluğu derinleştirmesi.",
        whyTr:
          "Doğru: Bireysel rasyonellik ile kolektif sonuç arasındaki çelişkiyi (“collective caution deepen the very downturn”) tam özetler.",
      },
      {
        textTr: "İşletmelerin durgunluk dönemlerinde maaşları artırmasının tüketici talebini anında sıfırlaması.",
        whyTr:
          "Maaş artışından değil, düşen talebin işten çıkarmalara yol açmasından söz ediliyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "making collective caution deepen the very downturn each family hoped to weather",
    teacherNoteTr:
      "“Tighten one's belt” (kemer sıkmak) ve “weather a downturn” (ekonomik durgunluğu atlatmak) makroekonomi anlatılarının temel deyimleridir.",
  },
  {
    id: "lc-109",
    level: "C2",
    topicTr: "Bilimsel Tekrarlanabilirlik ve Bağlam Hassasiyeti",
    skill: "precision-detail",
    listeningLensTr:
      "Bir deneyin başka bir laboratuvarda farklı sonuç vermesinin neden mutlaka sahtekârlık anlamına gelmediğini dinle.",
    sentences: [
      {
        en: "When a high-profile psychology experiment fails to replicate in a second lab, social media commentary often leaps straight to accusations of fraud.",
        breathGroups: [
          "When a high-profile psychology experiment",
          "fails to replicate in a second lab,",
          "social media commentary often leaps straight",
          "to accusations of fraud.",
        ],
        tr: "Yüksek profilli bir psikoloji deneyi ikinci bir laboratuvarda tekrarlanamadığında sosyal medya yorumları çoğu zaman doğrudan sahtekârlık suçlamalarına atlar.",
      },
      {
        en: "Certainly sloppy statistics and selective reporting account for a troubling share of non-replications.",
        breathGroups: [
          "Certainly sloppy statistics",
          "and selective reporting",
          "account for a troubling share",
          "of non-replications.",
        ],
        tr: "Elbette özensiz istatistikler ve seçici raporlama, tekrarlanamayan sonuçların kaygı verici bir kısmını açıklar.",
      },
      {
        en: "Yet social behavior is also deeply sensitive to unrecorded context; an effect genuine among college freshmen in 1998 can quietly evaporate once cultural norms or phrasing shift, signaling narrow scope rather than deliberate fabrication.",
        breathGroups: [
          "Yet social behavior is also deeply sensitive",
          "to unrecorded context;",
          "an effect genuine among college freshmen in 1998",
          "can quietly evaporate",
          "once cultural norms or phrasing shift,",
          "signaling narrow scope rather than deliberate fabrication.",
        ],
        tr: "Yine de toplumsal davranış kayda geçmemiş bağlama karşı da son derece hassastır; 1998'deki üniversite birinci sınıf öğrencileri arasında gerçek olan bir etki, kültürel normlar veya ifade biçimi değişince sessizce buharlaşabilir ve kasıtlı uydurmadan ziyade dar kapsama işaret eder.",
      },
    ],
    questionTr: "Konuşmacının tekrarlanamayan psikoloji deneyleri hakkındaki dengeli görüşü nedir?",
    options: [
      {
        textTr: "Tekrarlanamayan her deneyin arkasında kasıtlı veri uydurma bulunduğu için tüm eski araştırmalar geçersiz sayılmalıdır.",
        whyTr:
          "Konuşmacı tam olarak bu toptancı sahtekârlık suçlamasına (“leaps straight to accusations of fraud”) itiraz ediyor.",
      },
      {
        textTr: "İstatistik hataları ve seçici raporlama güncel psikoloji araştırmalarında neredeyse tamamen ortadan kalkmıştır.",
        whyTr:
          "İkinci cümlede bunların hâlâ kaygı verici bir pay oluşturduğu açıkça kabul edildi (“Certainly ... troubling share”).",
      },
      {
        textTr: "Yöntem sorunları pay tutsa da bazı tekrarlanamayan sonuçlar sahtekârlıktan değil, değişen kültürel bağlama hassas dar kapsamdan doğabilir.",
        whyTr:
          "Doğru: Hem “sloppy statistics” kabulünü hem de “signaling narrow scope rather than deliberate fabrication” ayrımını tam verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "signaling narrow scope rather than deliberate fabrication",
    teacherNoteTr:
      "“Certainly X ... Yet Y ...” C2 akademik söylemde karşı argümanı dürüstçe kabul edip daha incelikli bir açıklamaya geçmenin altın kalıbıdır.",
  },
  {
    id: "lc-110",
    level: "C2",
    topicTr: "Mühendislikte Aşırı İyileştirme Maliyeti",
    skill: "precision-detail",
    listeningLensTr:
      "Bir yazılım sisteminde son yüzde birlik güvenilirliğin neden orantısız maliyet doğurduğunu dinle.",
    sentences: [
      {
        en: "Non-technical executives often assume that moving a cloud service from ninety-nine percent uptime to ninety-nine point nine nine percent is merely a one percent polish.",
        breathGroups: [
          "Non-technical executives often assume",
          "that moving a cloud service",
          "from ninety-nine percent uptime",
          "to ninety-nine point nine nine percent",
          "is merely a one percent polish.",
        ],
        tr: "Teknik kökenli olmayan yöneticiler çoğu zaman bir bulut hizmetini yüzde doksan dokuz kesintisizlikten yüzde doksan dokuz virgül doksan dokuza çıkarmanın yalnızca yüzde birlik bir cila olduğunu sanır.",
      },
      {
        en: "In engineering terms, each additional nine cuts allowable annual downtime by a factor of ten, demanding multi-region redundancy, automated failover drills, and round-the-clock on-call teams.",
        breathGroups: [
          "In engineering terms,",
          "each additional nine",
          "cuts allowable annual downtime by a factor of ten,",
          "demanding multi-region redundancy,",
          "automated failover drills,",
          "and round-the-clock on-call teams.",
        ],
        tr: "Mühendislik açısından her ek dokuz, yıllık izin verilen kesinti süresini onda birine indirir; çok bölgeli yedeklilik, otomatik geçiş tatbikatları ve yirmi dört saat nöbetçi ekipler gerektirir.",
      },
      {
        en: "Chasing hospital-grade reliability for an internal newsletter dashboard is not rigor — it is capital quietly siphoned away from features customers genuinely care about.",
        breathGroups: [
          "Chasing hospital-grade reliability",
          "for an internal newsletter dashboard",
          "is not rigor —",
          "it is capital quietly siphoned away",
          "from features customers genuinely care about.",
        ],
        tr: "Şirket içi bir bülten paneli için hastane düzeyinde kesintisizlik kovalamak titizlik değil, müşterilerin gerçekten önemsediği özelliklerden sessizce çekilen sermayedir.",
      },
    ],
    questionTr: "Konuşmacı son cümlede hangi mühendislik hatasını eleştiriyor?",
    options: [
      {
        textTr: "Kritik olmayan bir araç için orantısız maliyetli aşırı güvenilirlik hedefleyip kaynağı müşterinin önemsediği işlerden çalmayı.",
        whyTr:
          "Doğru: “Chasing hospital-grade reliability for an internal newsletter dashboard” ile kaynak israfını keskin biçimde ortaya koyuyor.",
      },
      {
        textTr: "Hastane sistemlerinin bile yüzde doksan dokuzun üzerinde güvenilirliğe ihtiyaç duymadığını.",
        whyTr:
          "Hastane düzeyinde güvenilirlik kritik alanlar için örnek verildi; eleştirilen bunu sıradan bir iç bülten paneline uygulamaktır.",
      },
      {
        textTr: "Yöneticilerin bulut hizmetlerinde yedeklilik tatbikatlarını tamamen yasaklamasını.",
        whyTr:
          "Yedekliliğin yasaklandığından değil, gereksiz yere yüksek hedef koymanın gizli maliyetinden söz ediliyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "capital quietly siphoned away from features customers genuinely care about",
    teacherNoteTr:
      "“Siphon away” (kaynağı sessizce başka yöne çekip tüketmek) ve “by a factor of ten” (on kat / onda bir oranında) teknik ve yönetimsel tartışmalarda çok etkilidir.",
  },
  {
    id: "lc-111",
    level: "C2",
    topicTr: "Tiyatro Uyarlamasında Sadakat Yanılsaması",
    skill: "speaker-attitude",
    listeningLensTr:
      "Yönetmenin eski metni harfi harfine korumasının neden paradoksal biçimde ruhunu öldürdüğünü dinle.",
    sentences: [
      {
        en: "Every decade, a devout revival of a nineteenth-century play prides itself on preserving every line, pause, and period corset with museum fidelity.",
        breathGroups: [
          "Every decade,",
          "a devout revival of a nineteenth-century play",
          "prides itself on preserving",
          "every line, pause, and period corset",
          "with museum fidelity.",
        ],
        tr: "Her on yılda bir, on dokuzuncu yüzyıl oyununun sadık bir yeniden sahnelenişi her repliği, duraksamayı ve dönem korsesini müze titizliğiyle korumakla övünür.",
      },
      {
        en: "Ironically, what shocked original audiences as raw and subversive now plays like a polite antique precisely because the surrounding culture has shifted underneath the text.",
        breathGroups: [
          "Ironically,",
          "what shocked original audiences",
          "as raw and subversive",
          "now plays like a polite antique",
          "precisely because the surrounding culture",
          "has shifted underneath the text.",
        ],
        tr: "İronik biçimde, ilk seyircileri ham ve sarsıcı diye şoke eden şey, metnin altındaki çevre kültür değiştiği için bugün kibar bir antika gibi oynanıyor.",
      },
      {
        en: "True fidelity to a living classic sometimes requires bold pruning and modern tension — not to disrespect the playwright, but to recover the jolt the work once delivered.",
        breathGroups: [
          "True fidelity to a living classic",
          "sometimes requires bold pruning and modern tension —",
          "not to disrespect the playwright,",
          "but to recover the jolt",
          "the work once delivered.",
        ],
        tr: "Yaşayan bir klasiğe gerçek sadakat bazen cesur budama ve modern gerilim gerektirir; oyun yazarına saygısızlık etmek için değil, eserin vaktiyle verdiği sarsıntıyı geri kazanmak için.",
      },
    ],
    questionTr: "Konuşmacıya göre klasik bir oyuna “gerçek sadakat” neyi gerektirir?",
    options: [
      {
        textTr: "Metindeki tek bir kelimeyi ya da dönem kostümünü bile değiştirmeden müze hassasiyetiyle sahnelemeyi.",
        whyTr:
          "Konuşmacı bu yüzeysel sadakatin oyunu “kibar bir antikaya” dönüştürdüğünü savunuyor.",
      },
      {
        textTr: "Eserin ilk seyircide yarattığı canlı sarsıntıyı geri kazanmak için gerektiğinde cesur uyarlama ve budama yapmayı.",
        whyTr:
          "Doğru: “bold pruning and modern tension ... to recover the jolt the work once delivered” parçanın merkezî tezidir.",
      },
      {
        textTr: "On dokuzuncu yüzyıl oyunlarını sahnelemeyi bırakıp yalnızca güncel metinlere yönelmeyi.",
        whyTr:
          "Klasiklerden vazgeçmeyi değil, onları canlı tutacak biçimde yeniden yorumlamayı savunuyor.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "not to disrespect the playwright, but to recover the jolt the work once delivered",
    teacherNoteTr:
      "“Plays like a polite antique” (kibar bir antika gibi duruyor) ve “recover the jolt” (eski sarsıcı etkiyi yeniden yakalamak) sanat eleştirisi C2 sözvarlığıdır.",
  },
  {
    id: "lc-112",
    level: "C2",
    topicTr: "Küçük Maliyetin Sürtünme Etkisi",
    skill: "real-cause",
    listeningLensTr:
      "On sentlik poşet ücretinin mali büyüklüğünden ziyade hangi psikolojik eşiği kırdığına dikkat et.",
    sentences: [
      {
        en: "When several American cities introduced a ten-cent fee on single-use grocery bags, skeptics scoffed that a dime would never alter the habits of affluent shoppers.",
        breathGroups: [
          "When several American cities introduced",
          "a ten-cent fee on single-use grocery bags,",
          "skeptics scoffed that a dime",
          "would never alter the habits",
          "of affluent shoppers.",
        ],
        tr: "Birkaç Amerikan şehri tek kullanımlık market poşetlerine on sentlik ücret getirdiğinde şüpheciler on sentin varlıklı müşterilerin alışkanlıklarını asla değiştirmeyeceğiyle alay etti.",
      },
      {
        en: "Within months, however, disposable bag use plunged by over seventy percent across high-income and working-class neighborhoods alike.",
        breathGroups: [
          "Within months, however,",
          "disposable bag use plunged",
          "by over seventy percent",
          "across high-income",
          "and working-class neighborhoods alike.",
        ],
        tr: "Ancak birkaç ay içinde tek kullanımlık poşet kullanımı hem yüksek gelirli hem de işçi sınıfı mahallelerinde yüzde yetmişin üzerinde çakıldı.",
      },
      {
        en: "The fee worked less as a financial penalty than as a tiny cognitive speed bump: moving from free to nonzero jolted shoppers out of autopilot just long enough to remember the cloth totes in their trunk.",
        breathGroups: [
          "The fee worked less as a financial penalty",
          "than as a tiny cognitive speed bump:",
          "moving from free to nonzero",
          "jolted shoppers out of autopilot",
          "just long enough to remember",
          "the cloth totes in their trunk.",
        ],
        tr: "Ücret maddi bir cezadan ziyade minik bir bilişsel kasis gibi işledi: bedavadan sıfır olmayan bir tutara geçmek, müşterileri bagajdaki bez çantalarını hatırlayacak kadar otomatik pilottan çıkardı.",
      },
    ],
    questionTr: "Parçaya göre on sentlik poşet ücreti varlıklı semtlerde bile neden yüksek etki yarattı?",
    options: [
      {
        textTr: "Alışveriş yapanların aylık market bütçesinde ciddi bir maddi yük oluşturduğu için.",
        whyTr:
          "Metin bunun maddi bir ceza olmaktan ziyade (“less as a financial penalty”) bilişsel bir uyarıcı olduğunu özellikle belirtiyor.",
      },
      {
        textTr: "Marketler kasa çıkışlarında tek kullanımlık poşet sunmayı ve satmayı tamamen durdurduğu için.",
        whyTr:
          "Poşetler yasaklanmadı; on sent karşılığında hâlâ alınabiliyordu.",
      },
      {
        textTr: "Ücretin müşterileri otomatik pilottan çıkarıp bez çantalarını hatırlatan bilişsel bir eşik işlevi görmesiyle.",
        whyTr:
          "Doğru: “tiny cognitive speed bump: moving from free to nonzero jolted shoppers out of autopilot” mekanizmayı tam verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "worked less as a financial penalty than as a tiny cognitive speed bump",
    teacherNoteTr:
      "“Worked less as X than as Y” (X'ten ziyade Y olarak işlev gördü) C2 karşılaştırmalı analizlerde çok zarif bir yapıdır.",
  },
  {
    id: "lc-113",
    level: "C2",
    topicTr: "Bilinçli Şeffaflık ve Bilgi Boğulması",
    skill: "contrast",
    listeningLensTr:
      "Binlerce sayfa belge yayımlamanın neden gerçek hesap verebilirlik anlamına gelmeyebileceğini yakala.",
    sentences: [
      {
        en: "Transparency advocates understandably celebrate whenever a regulatory agency promises to post all corporate safety disclosures online.",
        breathGroups: [
          "Transparency advocates understandably celebrate",
          "whenever a regulatory agency promises",
          "to post all corporate safety disclosures online.",
        ],
        tr: "Şeffaflık savunucuları, bir denetim kurumu tüm kurumsal güvenlik bildirimlerini çevrimiçi yayımlayacağını vaat ettiğinde haklı olarak bunu kutlar.",
      },
      {
        en: "Yet savvy corporate counsel long ago discovered that dumping ten thousand unindexed PDF pages onto a clunky portal satisfies the letter of disclosure while burying critical warnings in plain sight.",
        breathGroups: [
          "Yet savvy corporate counsel long ago discovered",
          "that dumping ten thousand unindexed PDF pages",
          "onto a clunky portal",
          "satisfies the letter of disclosure",
          "while burying critical warnings in plain sight.",
        ],
        tr: "Oysa kurnaz şirket avukatları çoktan fark etti ki, dizinlenmemiş on bin sayfa PDF'i hantal bir portala yığmak açıklamanın lafzını yerine getirirken kritik uyarıları göz önünde gömüyor.",
      },
      {
        en: "Meaningful accountability depends less on raw volume than on structured, searchable data that journalists and ordinary citizens can actually interrogate.",
        breathGroups: [
          "Meaningful accountability depends",
          "less on raw volume",
          "than on structured, searchable data",
          "that journalists and ordinary citizens",
          "can actually interrogate.",
        ],
        tr: "Anlamlı hesap verebilirlik ham belge hacminden ziyade gazetecilerin ve sıradan yurttaşların gerçekten sorgulayabileceği yapılandırılmış, aranabilir verilere bağlıdır.",
      },
    ],
    questionTr: "Konuşmacı “göz önünde gömmek” ifadesiyle neyi eleştirmektedir?",
    options: [
      {
        textTr: "Kritik uyarıları dizinsiz binlerce sayfalık belge yığını içine saklayarak biçimsel şeffaflık arkasına gizlenmeyi.",
        whyTr:
          "Doğru: “satisfies the letter of disclosure while burying critical warnings in plain sight” eleştirinin tam özüdür.",
      },
      {
        textTr: "Denetim kurumlarının şirket belgelerini internet üzerinden hiç yayımlamamasını.",
        whyTr:
          "Belgeler yayımlanıyor; ancak aranabilir olmayan devasa yığınlar hâlinde sunulduğu için pratikte okunmaz kılınıyor.",
      },
      {
        textTr: "Gazetecilerin ve vatandaşların kamuya açık verileri incelemeye ilgi göstermemesini.",
        whyTr:
          "Sorun ilgisizlik değil, verinin yapılandırılmamış ve sorgulanamaz biçimde sunulmasıdır.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "satisfies the letter of disclosure while burying critical warnings in plain sight",
    teacherNoteTr:
      "“The letter of the law / disclosure” (kuralın ruhundan ziyade kuru lafzı) ve “in plain sight” (herkesin gözü önünde) C2 hukuk ve medya dilinde çok sık geçer.",
  },
  {
    id: "lc-114",
    level: "C2",
    topicTr: "Müfredat Reformunda Hız ve Kalıcılık",
    skill: "condition-time",
    listeningLensTr:
      "Eğitim reformunun ilk yılda neden düşüş gösterip ancak üçüncü yılda meyve verdiğine odaklan.",
    sentences: [
      {
        en: "When our school district overhauled elementary reading instruction to emphasize structured phonics, first-year test scores dipped slightly across several schools.",
        breathGroups: [
          "When our school district overhauled",
          "elementary reading instruction",
          "to emphasize structured phonics,",
          "first-year test scores dipped slightly",
          "across several schools.",
        ],
        tr: "Okul bölgemiz ilkokul okuma eğitimini yapılandırılmış ses temelli öğretime ağırlık verecek şekilde yenilediğinde ilk yıl sınav puanları birkaç okulda hafifçe düştü.",
      },
      {
        en: "Impatient board members immediately cited that dip as proof the reform had backfired and pressed to pivot to yet another curriculum.",
        breathGroups: [
          "Impatient board members immediately cited that dip",
          "as proof the reform had backfired",
          "and pressed to pivot",
          "to yet another curriculum.",
        ],
        tr: "Sabırsız kurul üyeleri bu düşüşü derhâl reformun ters teptiğinin kanıtı saydı ve yine başka bir müfredata geçmek için bastırdı.",
      },
      {
        en: "Principals who held the course through teacher coaching saw scores climb sharply by year three — a reminder that abandoning a sound method during its learning curve guarantees perpetual churn.",
        breathGroups: [
          "Principals who held the course",
          "through teacher coaching",
          "saw scores climb sharply by year three —",
          "a reminder that abandoning a sound method",
          "during its learning curve",
          "guarantees perpetual churn.",
        ],
        tr: "Öğretmen koçluğuyla yola devam eden okul müdürleri üçüncü yılda puanların sertçe yükseldiğini gördü; bu da sağlam bir yöntemi öğrenme eğrisi sırasında terk etmenin bitmeyen bir savrulmayı garantilediğini hatırlatıyor.",
      },
    ],
    questionTr: "Parçanın okul reformlarından çıkardığı temel ders nedir?",
    options: [
      {
        textTr: "İlk yılda puan düşüşü gösteren her eğitim reformunun vakit kaybetmeden iptal edilmesi gerekir.",
        whyTr:
          "Bu, sabırsız kurul üyelerinin konuşmacı tarafından eleştirilen hatalı tepkisidir.",
      },
      {
        textTr: "Sağlam bir yöntemi ilk yılın alışma dönemindeki hafif düşüş yüzünden terk etmek, kalıcı ilerleme yerine sürekli savrulma yaratır.",
        whyTr:
          "Doğru: “abandoning a sound method during its learning curve guarantees perpetual churn” temel dersi eksiksiz verir.",
      },
      {
        textTr: "Öğretmen koçluğu olmadan da her yeni müfredat ilk yılda sınav puanlarını anında yükseltir.",
        whyTr:
          "Yükseliş öğretmen koçluğuyla birlikte üçüncü yılda (“through teacher coaching ... by year three”) gerçekleşti.",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "abandoning a sound method during its learning curve guarantees perpetual churn",
    teacherNoteTr:
      "“Hold the course” (fırtınaya rağmen rotada sebat etmek) ve “perpetual churn” (hiç oturmayan sürekli değişim/savrulma) yönetim analizlerinin güçlü ifadeleridir.",
  },
  {
    id: "lc-115",
    level: "C2",
    topicTr: "Müze Ziyaretinde Fotoğraf ve Bellek",
    skill: "contrast",
    listeningLensTr:
      "Fotoğraf çekmenin hafızayı ne zaman zayıflattığını ve hangi durumda koruduğunu ayır.",
    sentences: [
      {
        en: "Early memory experiments suggested that snapping quick photos of museum objects actually weakens people's recall of what they saw.",
        breathGroups: [
          "Early memory experiments suggested",
          "that snapping quick photos of museum objects",
          "actually weakens people's recall",
          "of what they saw.",
        ],
        tr: "Erken dönem hafıza deneyleri, müze nesnelerinin hızlıca fotoğrafını çekmenin insanların gördüklerini hatırlamasını aslında zayıflattığını öne sürdü.",
      },
      {
        en: "Researchers dubbed this cognitive offloading: once you trust a camera to store the scene, your brain quietly stops encoding fine visual details.",
        breathGroups: [
          "Researchers dubbed this cognitive offloading:",
          "once you trust a camera to store the scene,",
          "your brain quietly stops encoding",
          "fine visual details.",
        ],
        tr: "Araştırmacılar buna bilişsel yük devri adını verdi: sahneyi saklaması için kameraya güvendiğiniz anda beyniniz ince görsel ayrıntıları kodlamayı sessizce bırakıyor.",
      },
      {
        en: "Curiously, follow-up trials found that when visitors intentionally zoomed in to frame a specific brushstroke or carving, their memory held firm — even for parts of the object outside the lens.",
        breathGroups: [
          "Curiously, follow-up trials found",
          "that when visitors intentionally zoomed in",
          "to frame a specific brushstroke or carving,",
          "their memory held firm —",
          "even for parts of the object outside the lens.",
        ],
        tr: "İlginçtir ki sonraki deneyler, ziyaretçiler belirli bir fırça darbesini veya oymayı kadrajlamak için bilinçli biçimde yakınlaştığında, kadraj dışında kalan kısımlar için bile hafızalarının güçlü kaldığını buldu.",
      },
    ],
    questionTr: "Sonraki deneyler fotoğraf çekmenin bellek üzerindeki etkisine nasıl bir nüans ekledi?",
    options: [
      {
        textTr: "Kamera kullanmanın her koşulda insan belleğini kalıcı biçimde zayıflattığını doğruladı.",
        whyTr:
          "Tam tersine bilinçli kadrajlama yapıldığında hafızanın güçlü kaldığı ortaya çıktı.",
      },
      {
        textTr: "Ziyaretçilerin yalnızca objektifin yakaladığı küçük ayrıntıyı hatırlayıp eserin geri kalanını tamamen unuttuğunu gösterdi.",
        whyTr:
          "Kadraj dışında kalan kısımlar için bile belleğin sağlam kaldığı (“even for parts of the object outside the lens”) vurgulandı.",
      },
      {
        textTr: "Belirli bir ayrıntıyı kadrajlamak için bilinçli yakınlaştırma yapıldığında belleğin eserin tamamı için güçlü kaldığını ortaya koydu.",
        whyTr:
          "Doğru: Refleksif çekim ile bilinçli yakınlaştırma (“intentionally zoomed in ... memory held firm”) arasındaki ayrımı yakalar.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "intentionally zoomed in to frame a specific brushstroke or carving, their memory held firm",
    teacherNoteTr:
      "“Cognitive offloading” (bilişsel yükü dış araca devretme) ve “Curiously, follow-up trials found...” bilimsel bulgunun sınır koşulunu gösterir.",
  },
  {
    id: "lc-116",
    level: "C2",
    topicTr: "Ödül İki Yüzlü İş İlanı Dili",
    skill: "speaker-attitude",
    listeningLensTr:
      "Kariyer danışmanının “biz bir aileyiz” gibi ilan kalıplarını neden temkinle okuduğunu yakala.",
    sentences: [
      {
        en: "Job postings that describe a fast-growing company as one big family are usually meant to radiate warmth and camaraderie.",
        breathGroups: [
          "Job postings that describe a fast-growing company",
          "as one big family",
          "are usually meant to radiate",
          "warmth and camaraderie.",
        ],
        tr: "Hızla büyüyen bir şirketi “kocaman bir aile” diye tanımlayan iş ilanları genellikle sıcaklık ve yoldaşlık yaymayı amaçlar.",
      },
      {
        en: "Seasoned candidates, however, have learned to ask gently how that family metaphor holds up when budgets tighten or weekend emails pile up.",
        breathGroups: [
          "Seasoned candidates, however,",
          "have learned to ask gently",
          "how that family metaphor holds up",
          "when budgets tighten",
          "or weekend emails pile up.",
        ],
        tr: "Ancak deneyimli adaylar, bütçeler sıkıştığında veya hafta sonu e-postaları biriktiğinde o aile benzetmesinin nasıl ayakta kaldığını kibarca sormayı öğrenmiştir.",
      },
      {
        en: "A healthy workplace does not need to imitate kinship; clear boundaries, transparent compensation, and mutual respect weather pressure far more honestly than sentimental slogans.",
        breathGroups: [
          "A healthy workplace",
          "does not need to imitate kinship;",
          "clear boundaries, transparent compensation,",
          "and mutual respect",
          "weather pressure far more honestly",
          "than sentimental slogans.",
        ],
        tr: "Sağlıklı bir iş yerinin akrabalığı taklit etmesine gerek yoktur; net sınırlar, şeffaf ücretlendirme ve karşılıklı saygı baskıya duygusal sloganlardan çok daha dürüstçe dayanır.",
      },
    ],
    questionTr: "Konuşmacı iş yerlerindeki “biz bir aileyiz” söylemini neden eleştiriyor?",
    options: [
      {
        textTr: "Duygusal aile sloganları yerine net sınırlar, şeffaf ücret ve karşılıklı saygının baskı altında çok daha dürüst ve dayanıklı olduğunu savunduğu için.",
        whyTr:
          "Doğru: “clear boundaries, transparent compensation, and mutual respect weather pressure far more honestly” ana mesajı verir.",
      },
      {
        textTr: "Çalışanların iş arkadaşlarıyla dostane ve saygılı ilişkiler kurmasının verimi düşürdüğüne inandığı için.",
        whyTr:
          "Karşılıklı saygıyı açıkça savunuyor; eleştirdiği şey akrabalık benzetmesinin sınırları bulanıklaştırmasıdır.",
      },
      {
        textTr: "Bütçesi sıkışan şirketlerin hiçbir zaman yeni personel ilanı açmaması gerektiğini düşündüğü için.",
        whyTr:
          "İlan açmamaktan değil, adayların şirket kültürünü gerçekçi sorularla sınamasından söz ediliyor.",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "clear boundaries, transparent compensation, and mutual respect weather pressure far more honestly",
    teacherNoteTr:
      "“Hold up under pressure” (baskı altında dayanmak/tutarlı kalmak) ve “imitate kinship” (akrabalığı taklit etmek) incelikli iş kültürü eleştirisidir.",
  },
  {
    id: "lc-117",
    level: "C2",
    topicTr: "Kıyı Koruma Duvarları ve Yan Etki",
    skill: "real-cause",
    listeningLensTr:
      "Beton kıyı duvarlarının tek bir parseli korurken komşu kıyıya nasıl zarar verdiğini yakala.",
    sentences: [
      {
        en: "After back-to-back coastal storms eroded beachfront yards, several oceanfront homeowners rushed to pour towering concrete seawalls along their property lines.",
        breathGroups: [
          "After back-to-back coastal storms",
          "eroded beachfront yards,",
          "several oceanfront homeowners rushed",
          "to pour towering concrete seawalls",
          "along their property lines.",
        ],
        tr: "Peş peşe gelen kıyı fırtınaları sahil bahçelerini aşındırınca birkaç deniz kıyısı ev sahibi kendi mülk sınırları boyunca yüksek beton kıyı duvarları dökmeye koştu.",
      },
      {
        en: "Each wall did shield the house directly behind it, yet marine geologists quickly observed the reflected wave energy scouring away the public sandy beach right in front and accelerating erosion on neighboring unprotected lots.",
        breathGroups: [
          "Each wall did shield the house",
          "directly behind it,",
          "yet marine geologists quickly observed",
          "the reflected wave energy",
          "scouring away the public sandy beach right in front",
          "and accelerating erosion on neighboring unprotected lots.",
        ],
        tr: "Her duvar doğrudan arkasındaki evi gerçekten korudu; ancak deniz jeologları yansıyan dalga enerjisinin hemen öndeki kamusal kumsalı kazıyıp götürdüğünü ve komşu korumasız parsellerde erozyonu hızlandırdığını hızla gözlemledi.",
      },
      {
        en: "Coastal planners now favor restoring living dunes and salt marshes that absorb wave energy rather than exporting the damage down the shore.",
        breathGroups: [
          "Coastal planners now favor",
          "restoring living dunes and salt marshes",
          "that absorb wave energy",
          "rather than exporting the damage",
          "down the shore.",
        ],
        tr: "Kıyı plancıları artık hasarı kıyı boyunca başkasına aktarmak yerine dalga enerjisini emen canlı kumulları ve tuz bataklıklarını onarmayı tercih ediyor.",
      },
    ],
    questionTr: "Beton kıyı duvarlarının yarattığı temel ekolojik ve kamusal sorun nedir?",
    options: [
      {
        textTr: "Duvarlar hemen arkalarındaki evleri bile fırtına dalgalarından korumayı başaramamaktadır.",
        whyTr:
          "Metin duvarların hemen arkasındaki evi gerçekten koruduğunu (“did shield the house directly behind it”) açıkça belirtir.",
      },
      {
        textTr: "Yansıyan dalga enerjisi öndeki kamusal kumsalı yok edip komşu korumasız parsellerdeki erozyonu hızlandırmaktadır.",
        whyTr:
          "Doğru: Dalga enerjisini emmek yerine yansıtıp hasarı kıyı boyunca dışarı aktarması (“exporting the damage down the shore”) temel sorundur.",
      },
      {
        textTr: "Canlı kumullar ve tuz bataklıkları beton duvarlardan çok daha fazla dalga yansıttığı için kıyıya zarar vermektedir.",
        whyTr:
          "Tam tersine canlı kumullar ve bataklıklar dalga enerjisini yansıtmaz, emer (“absorb wave energy”).",
      },
    ],
    correctIndex: 1,
    keyEvidenceEn: "absorb wave energy rather than exporting the damage down the shore",
    teacherNoteTr:
      "“Export the damage” (hasarı kendi alanından komşuya/kamuya aktarmak) çevre ve şehircilik politikasında dışsallığı (externality) anlatan vurucu bir metafordur.",
  },
  {
    id: "lc-118",
    level: "C2",
    topicTr: "Müze Sesli Rehberinde Aşırı Bilgi",
    skill: "contrast",
    listeningLensTr:
      "Ziyaretçilerin sesli rehberi neden yarım bıraktığına ve en çok hangi anlatım tarzının işlediğine bak.",
    sentences: [
      {
        en: "When our museum upgraded its audio tour, scholars packed every stop with four minutes of biographical dates, patronage histories, and stylistic comparisons.",
        breathGroups: [
          "When our museum upgraded its audio tour,",
          "scholars packed every stop",
          "with four minutes of biographical dates,",
          "patronage histories,",
          "and stylistic comparisons.",
        ],
        tr: "Müzemiz sesli turunu yenilediğinde akademisyenler her durağı dört dakikalık biyografik tarihler, himaye öyküleri ve üslup karşılaştırmalarıyla doldurdu.",
      },
      {
        en: "Usage logs showed most listeners abandoned the headphones by the fourth gallery, not from apathy, but because they were spending more time staring at the floor listening than actually looking at the art.",
        breathGroups: [
          "Usage logs showed",
          "most listeners abandoned the headphones",
          "by the fourth gallery,",
          "not from apathy,",
          "but because they were spending more time",
          "staring at the floor listening",
          "than actually looking at the art.",
        ],
        tr: "Kullanım kayıtları çoğu dinleyicinin dördüncü galeride kulaklığı bıraktığını gösterdi; ilgisizlikten değil, sanata bakmaktan çok yere bakıp dinlemeye zaman harcadıkları için.",
      },
      {
        en: "Trimming each track to seventy-five seconds focused on one surprising visual clue — with an optional deeper layer for enthusiasts — restored the balance between commentary and direct observation.",
        breathGroups: [
          "Trimming each track to seventy-five seconds",
          "focused on one surprising visual clue —",
          "with an optional deeper layer for enthusiasts —",
          "restored the balance",
          "between commentary and direct observation.",
        ],
        tr: "Her kaydı tek bir şaşırtıcı görsel ipucuna odaklanan yetmiş beş saniyeye indirmek ve meraklılar için isteğe bağlı derin katman eklemek, yorum ile doğrudan gözlem arasındaki dengeyi geri kazandırdı.",
      },
    ],
    questionTr: "Ziyaretçiler ilk sesli turda kulaklıkları neden dördüncü galeride bırakıyordu?",
    options: [
      {
        textTr: "Sanat eserlerine karşı genel bir ilgisizlik taşıdıkları ve turu hızlıca bitirmek istedikleri için.",
        whyTr:
          "Metin bunun ilgisizlikten olmadığını (“not from apathy”) açıkça reddeder.",
      },
      {
        textTr: "Kulaklıkların ses kalitesi düşük olduğu ve tarihî bilgilerde hatalar bulunduğu için.",
        whyTr:
          "Ses kalitesi ya da bilgi hatasından değil, aşırı uzun anlatımın izleme deneyimini bastırmasından yakınıldı.",
      },
      {
        textTr: "Dört dakikalık yoğun anlatımlar yüzünden eserlere bakmaktan çok dinlemeye hapsoldukları için.",
        whyTr:
          "Doğru: “spending more time staring at the floor listening than actually looking at the art” gerçek sebebi verir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "spending more time staring at the floor listening than actually looking at the art",
    teacherNoteTr:
      "“Not from X, but because Y” (X yüzünden değil, Y nedeniyle) yapısı yaygın bir önyargıyı eleyip gerçek kullanıcı davranışını açıklar.",
  },
  {
    id: "lc-119",
    level: "C2",
    topicTr: "Hayatta Kalma Yanılgısı ve Başarı Öyküleri",
    skill: "real-cause",
    listeningLensTr:
      "Başarılı kurucuların tavsiyelerinin neden tek başına güvenli bir yol haritası sunmadığını yakala.",
    sentences: [
      {
        en: "Business bookshelves overflow with memoirs by celebrated founders attributing their rise to dropping out of college, ignoring critics, and betting everything on a single hunch.",
        breathGroups: [
          "Business bookshelves overflow with memoirs",
          "by celebrated founders",
          "attributing their rise",
          "to dropping out of college,",
          "ignoring critics,",
          "and betting everything on a single hunch.",
        ],
        tr: "İş dünyası rafları, yükselişini üniversiteyi bırakmaya, eleştirmenleri görmezden gelmeye ve her şeyi tek bir sezgiye yatırmaya bağlayan ünlü kurucuların anılarıyla dolup taşıyor.",
      },
      {
        en: "What rarely earns a publishing contract is the far larger cemetery of equally bold founders who took identical gambles and quietly went bankrupt.",
        breathGroups: [
          "What rarely earns a publishing contract",
          "is the far larger cemetery",
          "of equally bold founders",
          "who took identical gambles",
          "and quietly went bankrupt.",
        ],
        tr: "Nadiren yayınevi sözleşmesi alan ise, tıpatıp aynı kumarları oynayıp sessizce iflas eden eşit derecede cesur kurucuların çok daha büyük mezarlığıdır.",
      },
      {
        en: "Studying winners in isolation confuses a dramatic anecdote with a reliable probability; without counting the silent failures, reckless risk-taking masquerades as timeless wisdom.",
        breathGroups: [
          "Studying winners in isolation",
          "confuses a dramatic anecdote",
          "with a reliable probability;",
          "without counting the silent failures,",
          "reckless risk-taking masquerades",
          "as timeless wisdom.",
        ],
        tr: "Kazananları tek başına incelemek dramatik bir anekdotu güvenilir bir olasılıkla karıştırır; sessiz başarısızlıkları saymadan pervasız risk almak zamansız bilgelik kılığına bürünür.",
      },
    ],
    questionTr: "Parçaya göre yalnızca başarılı kurucuların anılarını incelemek neden yanıltıcıdır?",
    options: [
      {
        textTr: "Aynı riskleri alıp sessizce iflas eden çoğunluk görülmediği için pervasız kumarlar güvenilir strateji gibi görünür.",
        whyTr:
          "Doğru: Hayatta kalma yanılgısını (“without counting the silent failures, reckless risk-taking masquerades as timeless wisdom”) tam yansıtır.",
      },
      {
        textTr: "Ünlü kurucular anılarında üniversite eğitiminin önemini gereğinden fazla abartmaktadır.",
        whyTr:
          "Tam tersine birçoğu başarısını üniversiteyi bırakmaya bağlamaktadır.",
      },
      {
        textTr: "Yayınevleri yalnızca iflas etmiş girişimcilerin kitaplarına sözleşme vermektedir.",
        whyTr:
          "Tam aksi: iflas edenlerin hikâyeleri nadiren yayınevi sözleşmesi alır (“rarely earns a publishing contract”).",
      },
    ],
    correctIndex: 0,
    keyEvidenceEn: "without counting the silent failures, reckless risk-taking masquerades as timeless wisdom",
    teacherNoteTr:
      "“Masquerade as” (... kılığına bürünmek / ... gibi görünmek) C2 eleştirel düşüncede sahte nedenselliği açığa vuran çok seçkin bir fiildir.",
  },
  {
    id: "lc-120",
    level: "C2",
    topicTr: "Mimaride Esnek Kullanım ve Ömür",
    skill: "speaker-attitude",
    listeningLensTr:
      "En uzun ömürlü binaların neden en katı biçimde özel amaca göre tasarlananlar olmadığını dinle.",
    sentences: [
      {
        en: "Clients frequently commission bespoke buildings tailored down to the millimeter for a single current workflow, mistaking extreme specificity for enduring elegance.",
        breathGroups: [
          "Clients frequently commission bespoke buildings",
          "tailored down to the millimeter",
          "for a single current workflow,",
          "mistaking extreme specificity",
          "for enduring elegance.",
        ],
        tr: "İşverenler çoğu zaman tek bir güncel iş akışına milimetresine kadar uyarlanmış özel binalar ısmarlar ve aşırı özgüllüğü kalıcı zarafetle karıştırır.",
      },
      {
        en: "Yet walk through any American city and notice which century-old structures still thrive: generous brick warehouses with high ceilings, sturdy columns, and abundant daylight that effortlessly reincarnate as studios, apartments, or schools.",
        breathGroups: [
          "Yet walk through any American city",
          "and notice which century-old structures still thrive:",
          "generous brick warehouses",
          "with high ceilings, sturdy columns,",
          "and abundant daylight",
          "that effortlessly reincarnate",
          "as studios, apartments, or schools.",
        ],
        tr: "Oysa herhangi bir Amerikan şehrinde yürüyün ve hangi yüzyıllık yapıların hâlâ canlı kaldığına dikkat edin: stüdyo, daire ya da okula zahmetsizce dönüşen yüksek tavanlı, sağlam kolonlu ve bol gün ışıklı geniş tuğla depolar.",
      },
      {
        en: "Paradoxically, the most sustainable architecture is rarely the one engineered to predict the future, but the one humble and adaptable enough to outlive its original brief.",
        breathGroups: [
          "Paradoxically,",
          "the most sustainable architecture",
          "is rarely the one engineered",
          "to predict the future,",
          "but the one humble and adaptable enough",
          "to outlive its original brief.",
        ],
        tr: "Paradoksal biçimde en sürdürülebilir mimari nadiren geleceği öngörmek için mühendisliği yapılan değil, ilk tasarım görevini aşacak kadar mütevazı ve uyarlanabilir olanıdır.",
      },
    ],
    questionTr: "Konuşmacıya göre bir yapıyı gerçekten uzun ömürlü ve sürdürülebilir kılan özellik nedir?",
    options: [
      {
        textTr: "Tek bir güncel iş akışına milimetresine kadar özel biçimde uyarlanmış olması.",
        whyTr:
          "Konuşmacı aşırı özgüllüğü kalıcı zarafetle karıştırılan bir yanılgı olarak eleştiriyor.",
      },
      {
        textTr: "Gelecekteki tüm teknolojik ihtiyaçları baştan kusursuz biçimde öngörerek inşa edilmesi.",
        whyTr:
          "Son cümle bunun tersini söyler: “rarely the one engineered to predict the future”.",
      },
      {
        textTr: "Zamanla değişen yeni işlevlere zahmetsizce uyarlanabilecek kadar ferah, sağlam ve esnek olması.",
        whyTr:
          "Doğru: “humble and adaptable enough to outlive its original brief” mimari sürdürülebilirliğin temel ilkesidir.",
      },
    ],
    correctIndex: 2,
    keyEvidenceEn: "humble and adaptable enough to outlive its original brief",
    teacherNoteTr:
      "“Outlive its original brief” (ilk yapılış amacından daha uzun yaşamak / yeni işlevlerle varlığını sürdürmek) tasarım ve mimaride çok incelikli bir C2 ifadesidir.",
  },
];
