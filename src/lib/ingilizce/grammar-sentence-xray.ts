/**
 * Cümle Röntgeni — Karmaşık B2–C2 Cümle Parçalayıcı
 *
 * 18 derinlemesine çözümlenmiş B2–C2 cümlesi:
 *  - Her cümle etkileşimli sözdizimsel parçalara (XraySegment) ayrılmıştır.
 *  - 3 kademeli basitleştirme katmanı (1: Saf Çekirdek -> 2: Temel Bağlam -> 3: Tam Cümle)
 *  - "Ana Yapıyı Bul" (Core-Finder) etkileşimli avcı modu
 */

export type XrayLevel = "B2" | "C1" | "C2";

export type XrayRole =
  | "subject"
  | "main-verb"
  | "object"
  | "clause"
  | "connector"
  | "modifier"
  | "inversion"
  | "cleft";

export interface XrayRoleMeta {
  id: XrayRole;
  labelTr: string;
  shortTr: string;
  descriptionTr: string;
  chipClass: string;
  underlineClass: string;
}

export const XRAY_ROLE_META: Record<XrayRole, XrayRoleMeta> = {
  subject: {
    id: "subject",
    labelTr: "Ana Özne",
    shortTr: "Özne",
    descriptionTr: "Cümlenin asıl işini yapan veya hakkında konuşulan çekirdek özne.",
    chipClass:
      "border-teal-600/40 bg-teal-600/12 text-teal-900 dark:border-teal-400/40 dark:bg-teal-400/15 dark:text-teal-200",
    underlineClass: "decoration-teal-600 dark:decoration-teal-400",
  },
  "main-verb": {
    id: "main-verb",
    labelTr: "Ana Yüklem (Fiil)",
    shortTr: "Ana Fiil",
    descriptionTr:
      "Uzun cümlenin kalbi. Yan cümleciklerdeki fiillerle karıştırılmamalı; asıl yargıyı bu taşır.",
    chipClass:
      "border-emerald-600/40 bg-emerald-600/12 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-200",
    underlineClass: "decoration-emerald-600 dark:decoration-emerald-400",
  },
  object: {
    id: "object",
    labelTr: "Nesne / Tamlayıcı",
    shortTr: "Nesne",
    descriptionTr: "Ana fiilin doğrudan etkilediği veya tamamladığı çekirdek öge.",
    chipClass:
      "border-sky-600/40 bg-sky-600/12 text-sky-900 dark:border-sky-400/40 dark:bg-sky-400/15 dark:text-sky-200",
    underlineClass: "decoration-sky-600 dark:decoration-sky-400",
  },
  clause: {
    id: "clause",
    labelTr: "Yan Cümlecik / Kısaltma",
    shortTr: "Yan Cümle",
    descriptionTr:
      "Relative clause, participle kısaltması veya ara açıklama; çıkarıldığında çekirdek yine ayakta kalır.",
    chipClass:
      "border-amber-600/40 bg-amber-500/12 text-amber-950 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200",
    underlineClass: "decoration-amber-600 dark:decoration-amber-400",
  },
  connector: {
    id: "connector",
    labelTr: "Bağlaç / Zıtlık Köprüsü",
    shortTr: "Bağlaç",
    descriptionTr:
      "İki düşünce arasındaki neden, zıtlık, koşul veya zaman ilişkisini kuran üst düzey köprü.",
    chipClass:
      "border-violet-600/40 bg-violet-500/12 text-violet-950 dark:border-violet-400/40 dark:bg-violet-400/15 dark:text-violet-200",
    underlineClass: "decoration-violet-600 dark:decoration-violet-400",
  },
  modifier: {
    id: "modifier",
    labelTr: "Zarf / Niteleyici Blok",
    shortTr: "Niteleyici",
    descriptionTr:
      "Zaman, yer, ölçü, amaç veya tarz ekleyerek cümleye nüans kazandıran ek öbek.",
    chipClass:
      "border-slate-500/35 bg-slate-500/10 text-slate-900 dark:border-slate-400/35 dark:bg-slate-400/12 dark:text-slate-200",
    underlineClass: "decoration-slate-500 dark:decoration-slate-400",
  },
  inversion: {
    id: "inversion",
    labelTr: "Devrik Vurgu (Inversion)",
    shortTr: "Devrik Yapı",
    descriptionTr:
      "Olumsuz zarf veya koşul başa geldiğinde yardımcı fiilin öznenin önüne geçmesiyle oluşan vurgu.",
    chipClass:
      "border-rose-600/40 bg-rose-500/12 text-rose-950 dark:border-rose-400/40 dark:bg-rose-400/15 dark:text-rose-200",
    underlineClass: "decoration-rose-600 dark:decoration-rose-400",
  },
  cleft: {
    id: "cleft",
    labelTr: "Odak Kalıbı (Cleft)",
    shortTr: "Vurgu Kalıbı",
    descriptionTr:
      "'It was ... that' veya 'What ... was' ile cümlede tek bir ögeyi sahne ışığına çıkaran yapı.",
    chipClass:
      "border-cyan-600/40 bg-cyan-500/12 text-cyan-950 dark:border-cyan-400/40 dark:bg-cyan-400/15 dark:text-cyan-200",
    underlineClass: "decoration-cyan-600 dark:decoration-cyan-400",
  },
};

export interface XraySegment {
  id: string;
  text: string;
  role: XrayRole;
  /** 1 = Saf Çekirdek, 2 = Temel Bağlam, 3 = Tam B2-C2 Katmanı */
  layer: 1 | 2 | 3;
  roleTitleTr: string;
  explanationTr: string;
  ifRemovedTr: string;
  /** Katman 1'e indirildiğinde noktalama/baş harf yerine küçük bağlam notu gerekmez; motor otomatik birleştirir */
}

export interface XraySentenceItem {
  id: string;
  level: XrayLevel;
  structureLabelTr: string;
  domainTr: string;
  fullEn: string;
  fullTr: string;
  /** B1 seviyesinde sadeleştirilmiş eşdeğer */
  simpleB1En: string;
  simpleB1Tr: string;
  /** Özne ile ana fiilin neden ayrıldığı / okuma stratejisi */
  readingStrategyTr: string;
  segments: XraySegment[];
  /** Avcı Modu (Core-Finder) görevi */
  quizPromptTr: string;
  quizTargetSegmentId: string;
  quizSuccessTr: string;
  quizDistractorNoteTr: string;
}

export const XRAY_SENTENCES: XraySentenceItem[] = [
  // ── B2 (6 CÜMLE) ──
  {
    id: "xr-b2-01",
    level: "B2",
    structureLabelTr: "Ara Yan Cümlecik (Özne–Fiil Ayrımı)",
    domainTr: "İş & Ekonomi",
    fullEn:
      "The renewable energy proposal, which took three independent teams over a year to draft, finally secured parliamentary approval yesterday.",
    fullTr:
      "Üç bağımsız ekibin taslağını hazırlaması bir yıldan fazla süren yenilenebilir enerji önerisi, dün nihayet meclis onayını aldı.",
    simpleB1En: "The proposal secured approval yesterday.",
    simpleB1Tr: "Öneri dün onay aldı.",
    readingStrategyTr:
      "İki virgül arasındaki 'which...' bloğunu gözünle geçici olarak kapat; özne ('proposal') ile ana fiilin ('secured') doğrudan el sıkıştığını anında göreceksin.",
    segments: [
      {
        id: "s1",
        text: "The renewable energy proposal,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr:
          "Cümlenin asıl öznesi 'proposal' (öneri). İki virgül araya girse de ana fiil bu tekil isme bağlanır.",
        ifRemovedTr: "Özne giderse cümle kimin onay aldığını kaybeder ve çöker.",
      },
      {
        id: "s2",
        text: "which took three independent teams over a year to draft,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Non-defining Relative Clause",
        explanationTr:
          "Öneri hakkında ekstra arka plan bilgisi verir. İçindeki 'took' fiili yan cümleciğin fiilidir, ana fiil değildir!",
        ifRemovedTr:
          "Çıkarıldığında cümle dilbilgisi olarak %100 sağlam kalır; sadece hazırlık süresi detayı eksilir.",
      },
      {
        id: "s3",
        text: "finally secured",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (Main Verb)",
        explanationTr:
          "Cümlenin gerçek ana fiili 'secured' (güvenceye aldı / elde etti). 'finally' zarfı bekleme hissini vurgular.",
        ifRemovedTr: "Ana fiil olmadan cümle yargı bildirmez.",
      },
      {
        id: "s4",
        text: "parliamentary approval",
        role: "object",
        layer: 1,
        roleTitleTr: "Doğrudan Nesne",
        explanationTr: "'secured' fiilinin doğrudan nesnesi: meclis onayı.",
        ifRemovedTr: "'secure' geçişli fiil olduğu için nesnesiz yarım kalır.",
      },
      {
        id: "s5",
        text: "yesterday.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Zarfı",
        explanationTr: "Olayın kapandığı geçmiş zamanı ('Past Simple') kilitler.",
        ifRemovedTr: "Cümle doğru kalır ama ne zaman gerçekleştiği belirsizleşir.",
      },
    ],
    quizPromptTr:
      "Araya giren 'which' bloğuna kanma: Bu cümlenin gerçek ANA FİİLİNİ (Main Verb) tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Tam isabet! 'took' sadece virgüller içindeki yan cümlenin fiiliydi; asıl yargıyı 'finally secured' taşıyor.",
    quizDistractorNoteTr:
      "Dikkat: İki virgül arasındaki 'which took...' parçası ekstra bilgidir. Virgülleri atlayıp özneye ('proposal') bağlanan fiili ara.",
  },
  {
    id: "xr-b2-02",
    level: "B2",
    structureLabelTr: "Participle Kısaltması (Past Participle)",
    domainTr: "Mimari & Tarih",
    fullEn:
      "Built in the late nineteenth century to house textile workshops, the riverside warehouse now operates as a contemporary design museum.",
    fullTr:
      "On dokuzuncu yüzyılın sonlarında tekstil atölyelerine ev sahipliği yapmak için inşa edilen nehir kenarındaki depo, artık çağdaş bir tasarım müzesi olarak hizmet veriyor.",
    simpleB1En: "The warehouse operates as a design museum.",
    simpleB1Tr: "Depo bir tasarım müzesi olarak çalışıyor.",
    readingStrategyTr:
      "Cümle V3 ('Built...') ile başlıyorsa bu edilgen bir kısaltmadır ('Because it was built...'). Virgülden hemen sonra gelen ilk isim ('the riverside warehouse') her zaman hem kısaltmanın hem ana cümlenin öznesidir.",
    segments: [
      {
        id: "s1",
        text: "Built in the late nineteenth century",
        role: "clause",
        layer: 3,
        roleTitleTr: "Edilgen Participle Kısaltması",
        explanationTr:
          "'Which was built...' yapısının kısa ve akıcı hali. V3 ('Built') edilgen anlam taşır: kendisi inşa etmedi, inşa edildi.",
        ifRemovedTr: "Depo hâlâ müze olarak çalışır; yalnızca tarihi geçmişi silinir.",
      },
      {
        id: "s2",
        text: "to house textile workshops,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Amaç Öbeği (Infinitive of Purpose)",
        explanationTr:
          "'in order to house' (barındırmak amacıyla). Burada 'house' isim değil fiildir!",
        ifRemovedTr: "İnşa edilme amacı eksilir ama cümle sağlam kalır.",
      },
      {
        id: "s3",
        text: "the riverside warehouse",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr:
          "Virgülden sonra sahneye çıkan asıl özne. Hem 'Built' hem 'operates' bu özneye aittir.",
        ifRemovedTr: "Özne giderse baştaki 'Built...' havada kalır (dangling participle).",
      },
      {
        id: "s4",
        text: "now operates",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr:
          "Geçmişteki inşa ile bugünkü işlevi zıtlaştırmak için 'now' ile kurulan Present Simple ana fiil.",
        ifRemovedTr: "Cümle eylemsiz kalır.",
      },
      {
        id: "s5",
        text: "as a contemporary design museum.",
        role: "object",
        layer: 2,
        roleTitleTr: "İşlev Tamlayıcısı",
        explanationTr: "'operate as + rol/kimlik' kalıbıyla binanın yeni kimliğini verir.",
        ifRemovedTr: "Depo 'çalışıyor' denir ama ne olarak çalıştığı belirsizleşir.",
      },
    ],
    quizPromptTr:
      "Baştaki 'Built' tuzağına düşme: Bu cümlenin asıl ÖZNESİNİ (Subject) bul ve tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Harika! V3 ile başlayan kısaltmalarda asıl özne her zaman virgülden hemen sonra gelir: 'the riverside warehouse'.",
    quizDistractorNoteTr:
      "'Built...' ile başlayan giriş yalnızca özneyi tanımlayan bir hazırlık bloğudur; virgülden sonraki isme bak.",
  },
  {
    id: "xr-b2-03",
    level: "B2",
    structureLabelTr: "Zıtlık Bağlacı + Gerund (Despite + V-ing)",
    domainTr: "Teknoloji",
    fullEn:
      "Despite having received overwhelmingly positive beta reviews, the startup postponed its global launch until the payment bug was resolved.",
    fullTr:
      "Ezici çoğunlukla olumlu beta yorumları almış olmasına rağmen, girişim ödeme hatası çözülene kadar küresel lansmanını erteledi.",
    simpleB1En: "The startup postponed its launch.",
    simpleB1Tr: "Girişim lansmanını erteledi.",
    readingStrategyTr:
      "'Despite' asla tam bir cümle almaz; isim veya 'having + V3' (yapmış olmasına rağmen) alır. Beklenmedik ana sonuç virgülden sonra gelir.",
    segments: [
      {
        id: "s1",
        text: "Despite",
        role: "connector",
        layer: 3,
        roleTitleTr: "Zıtlık Edatı (Preposition)",
        explanationTr:
          "'In spite of' ile eş anlamlıdır; sonuna asla 'of' gelmez ve tam özne+fiil değil isim/gerund alır.",
        ifRemovedTr: "Olumlu yorumlar ile erteleme arasındaki şaşırtıcı zıtlık kaybolur.",
      },
      {
        id: "s2",
        text: "having received overwhelmingly positive beta reviews,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Perfect Gerund (Öncelik Vurgusu)",
        explanationTr:
          "Yorumların erteleme kararından DAHA ÖNCE alındığını göstermek için 'receiving' yerine 'having received' kullanılır.",
        ifRemovedTr: "Çekirdek erteleme cümlesi ayakta kalır.",
      },
      {
        id: "s3",
        text: "the startup",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Kararı alan ana aktör.",
        ifRemovedTr: "Kimin ertelediği belli olmaz.",
      },
      {
        id: "s4",
        text: "postponed",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Zıtlığın sonucunu bildiren tek ana eylem: erteledi.",
        ifRemovedTr: "Cümle yargısız kalır.",
      },
      {
        id: "s5",
        text: "its global launch",
        role: "object",
        layer: 1,
        roleTitleTr: "Doğrudan Nesne",
        explanationTr: "Ertelenen şey: küresel lansman.",
        ifRemovedTr: "'postpone' nesnesiz kullanılamaz.",
      },
      {
        id: "s6",
        text: "until the payment bug was resolved.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Sınırı Yan Cümlesi (Passive)",
        explanationTr:
          "Ertelemenin ne zamana kadar süreceğini edilgen geçmiş zaman ('was resolved') ile sınırlar.",
        ifRemovedTr: "Cümle tamdır ama ertelemenin bitiş koşulu görünmez.",
      },
    ],
    quizPromptTr:
      "Önceki olumlu yorumlara rağmen asıl sürpriz eylemi bildiren ANA FİİLİ tıkla.",
    quizTargetSegmentId: "s4",
    quizSuccessTr:
      "Doğru! 'having received' gerund, 'was resolved' ise 'until' yan cümlesinin fiiliydi; tek ana yüklem 'postponed'.",
    quizDistractorNoteTr:
      "'having received' isim-fiildir, 'was resolved' ise 'until' bağlacının içindedir. Ana özne ('the startup') ne yaptı?",
  },
  {
    id: "xr-b2-04",
    level: "B2",
    structureLabelTr: "Edilgen Aktarım (Passive Reporting + Perfect Infinitive)",
    domainTr: "Bilim & Arkeoloji",
    fullEn:
      "The bronze compass uncovered off the Aegean coast is widely believed to have been crafted by medieval navigators.",
    fullTr:
      "Ege kıyıları açıklarında ortaya çıkarılan bronz pusulanın, orta çağ denizcileri tarafından yapıldığına yaygın olarak inanılıyor.",
    simpleB1En: "People believe navigators made the compass.",
    simpleB1Tr: "İnsanlar pusulayı denizcilerin yaptığına inanıyor.",
    readingStrategyTr:
      "İki zamanı tek cümlede birleştiren şık bir akademik kalıp: Bugünkü inanış ('is believed') + geçmişteki üretim ('to have been crafted').",
    segments: [
      {
        id: "s1",
        text: "The bronze compass",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Hakkında tahminde bulunulan temel nesne.",
        ifRemovedTr: "Özne olmadan cümle kurulamaz.",
      },
      {
        id: "s2",
        text: "uncovered off the Aegean coast",
        role: "clause",
        layer: 3,
        roleTitleTr: "Reduced Relative Clause (V3)",
        explanationTr:
          "'which was uncovered...' kısaltması. Özne ile ana fiil arasına girerek pusulayı tanımlar.",
        ifRemovedTr: "Nerede bulunduğu bilgisi gider, ana yapı bozulmaz.",
      },
      {
        id: "s3",
        text: "is widely believed",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Edilgen Aktarım Fiili (Şimdiki Zaman)",
        explanationTr:
          "Akademik dilde 'People believe that...' yerine daha nesnel duran edilgen aktarım yüklemi.",
        ifRemovedTr: "Cümle ana fiilini kaybeder.",
      },
      {
        id: "s4",
        text: "to have been crafted",
        role: "object",
        layer: 1,
        roleTitleTr: "Perfect Passive Infinitive",
        explanationTr:
          "İnanış BUGÜN ('is believed'), ama yapım GEÇMİŞTE ve EDİLGEN olduğu için 'to be crafted' değil 'to have been crafted' kullanılır.",
        ifRemovedTr: "Neye inanıldığı eksik kalır.",
      },
      {
        id: "s5",
        text: "by medieval navigators.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Eylemi Yapan (Agent)",
        explanationTr: "Edilgen fiilin gerçek failini 'by' ile ekler.",
        ifRemovedTr: "Kimin yaptığı belirsiz kalır ama cümle doğru sürer.",
      },
    ],
    quizPromptTr:
      "‘uncovered’ fiiline kanma! Bu cümlenin bugünkü zamanı taşıyan ANA YÜKLEMİNİ tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Mükemmel! 'uncovered' kısaltılmış bir sıfat öbeğiydi; asıl ana yüklem 'is widely believed'.",
    quizDistractorNoteTr:
      "'uncovered' burada 'which was uncovered' kısaltmasıdır. Pusula hakkında BUGÜN ne söyleniyor?",
  },
  {
    id: "xr-b2-05",
    level: "B2",
    structureLabelTr: "It-Cleft (Vurgu Kalıbı)",
    domainTr: "Psikoloji & İletişim",
    fullEn:
      "It was not the complexity of the instructions, but the lack of clear examples, that confused most first-time users.",
    fullTr:
      "İlk kez kullananların çoğunu şaşırtan şey, talimatların karmaşıklığı değil, net örneklerin eksikliğiydi.",
    simpleB1En: "The lack of clear examples confused most users.",
    simpleB1Tr: "Net örneklerin eksikliği çoğu kullanıcıyı şaşırttı.",
    readingStrategyTr:
      "'It was X that Y' kalıbı X'e spot ışığı tutar. Burada 'not A, but B' kontrastıyla iki adaydan hangisinin gerçek sebep olduğu keskinleştirilmiş.",
    segments: [
      {
        id: "s1",
        text: "It was",
        role: "cleft",
        layer: 1,
        roleTitleTr: "Cleft Açılış Kalıbı",
        explanationTr:
          "Buradaki 'It' bir nesneyi göstermez; sadece vurgu çerçevesini başlatan yapısal öznedir.",
        ifRemovedTr: "Vurgu çerçevesi bozulur ve 'that' açıkta kalır.",
      },
      {
        id: "s2",
        text: "not the complexity of the instructions,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Elenen Yanlış Sebep",
        explanationTr:
          "'not A, but B' yapısıyla okuyucunun aklındaki ilk tahmini çürütür.",
        ifRemovedTr: "Kontrast gücü azalır ama ana vurgu ('the lack...') kalır.",
      },
      {
        id: "s3",
        text: "but the lack of clear examples,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Vurgulanan Gerçek Sebep",
        explanationTr: "Spot ışığının tam üzerine tutulduğu asıl odak öbeği.",
        ifRemovedTr: "Cümle odaklandığı sebebi kaybeder.",
      },
      {
        id: "s4",
        text: "that confused",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Cleft Bağlantısı + Eylem",
        explanationTr: "Vurgulanan sebebi sonuca bağlar ('...şaşırtan şey').",
        ifRemovedTr: "Sonuç eylemi kaybolur.",
      },
      {
        id: "s5",
        text: "most first-time users.",
        role: "object",
        layer: 1,
        roleTitleTr: "Etkilenen Nesne",
        explanationTr: "Şaşkınlık yaşayan hedef kitle.",
        ifRemovedTr: "Kimin kafasının karıştığı belirsizleşir.",
      },
    ],
    quizPromptTr:
      "Bu Cleft cümlede spot ışığının üzerine tutulduğu GERÇEK SEBEBİ tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Doğru okuma! 'not A, but B' ikilisinde vurgu her zaman 'but' sonrasında yer alan 'the lack of clear examples' üzerindedir.",
    quizDistractorNoteTr:
      "'not...' ile başlayan kısım elenen tahmindir; 'but...' ile öne çıkarılan asıl sebebe tıkla.",
  },
  {
    id: "xr-b2-06",
    level: "B2",
    structureLabelTr: "What-Cleft (Pseudo-Cleft Odak)",
    domainTr: "Kariyer & Liderlik",
    fullEn:
      "What sets seasoned editors apart from beginners is their instinct for cutting unnecessary words without losing emotional nuance.",
    fullTr:
      "Deneyimli editörleri yeni başlayanlardan ayıran şey, duygusal nüansı kaybetmeden gereksiz kelimeleri kesme içgüdüleridir.",
    simpleB1En: "Their instinct for cutting words sets experienced editors apart.",
    simpleB1Tr: "Kelime kesme içgüdüleri deneyimli editörleri ayırır.",
    readingStrategyTr:
      "Cümlenin tamamına bakınca 'What ... beginners' bloğunun TEK BİR DEV ÖZNE olduğunu gör. Bütün o 7 kelimeyi kafanda 'X' diye kodla: 'X is their instinct...'",
    segments: [
      {
        id: "s1",
        text: "What sets seasoned editors apart from beginners",
        role: "cleft",
        layer: 1,
        roleTitleTr: "Noun Clause Özne (What-Cleft)",
        explanationTr:
          "'The thing that sets...' anlamında tekil bir isim cümleciği. Bu yüzden arkasından tekil 'is' gelir.",
        ifRemovedTr: "Cümle öznesini kaybeder.",
      },
      {
        id: "s2",
        text: "is",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (Bağ Fiil)",
        explanationTr:
          "7 kelimelik özneyi tek bir eşittir (=) işareti gibi cevaba bağlayan ana fiil!",
        ifRemovedTr: "İki taraf arasındaki eşitlik kırılır.",
      },
      {
        id: "s3",
        text: "their instinct",
        role: "object",
        layer: 1,
        roleTitleTr: "Özneyi Tamamlayan Çekirdek",
        explanationTr: "Sorulan 'ne ayırır?' sorusunun bir kelimelik cevabı: içgüdüleri.",
        ifRemovedTr: "Cümle cevapsız kalır.",
      },
      {
        id: "s4",
        text: "for cutting unnecessary words",
        role: "modifier",
        layer: 2,
        roleTitleTr: "İçgüdünün Alanı (for + V-ing)",
        explanationTr: "Hangi konuda içgüdü sahibi olduklarını netleştirir.",
        ifRemovedTr: "İçgüdünün neyle ilgili olduğu soyut kalır.",
      },
      {
        id: "s5",
        text: "without losing emotional nuance.",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Koşul / Ustalık Nüansı",
        explanationTr:
          "Sadece kesmek değil, ruhu koruyarak kesmek ustalığını ekler.",
        ifRemovedTr: "Cümle tamdır ama editoryal incelik kaybolur.",
      },
    ],
    quizPromptTr:
      "Bu uzun cümleyi ikiye bölen ve '=' görevi gören tek kelimelik ANA FİİLİ tıkla.",
    quizTargetSegmentId: "s2",
    quizSuccessTr:
      "Keskin göz! 'sets' baştaki What-cümleciğinin içindeki fiildi; bütün cümleyi bağlayan ana yüklem yalnızca 'is'.",
    quizDistractorNoteTr:
      "'What sets...' tümüyle tek bir özne bloğudur; bu dev özneyi cevaba bağlayan fiili bul.",
  },

  // ── C1 (6 CÜMLE) ──
  {
    id: "xr-c1-01",
    level: "C1",
    structureLabelTr: "Olumsuz Devrik Yapı (Not only + Inversion)",
    domainTr: "Şehircilik & Ulaşım",
    fullEn:
      "Not only did the new tram line cut commute times in half, but it also revived dozens of struggling neighborhood cafés.",
    fullTr:
      "Yeni tramvay hattı yalnızca işe gidiş süresini yarıya indirmekle kalmadı, aynı zamanda zorlanan onlarca mahalle kafesini de canlandırdı.",
    simpleB1En: "The tram line cut commute times and helped local cafés.",
    simpleB1Tr: "Tramvay hattı ulaşım süresini kısalttı ve yerel kafelere yardım etti.",
    readingStrategyTr:
      "'Not only' cümle başına gelince İngilizce soru cümlesi gibi devrilir: 'did + özne + V1'. Soru değildir; retorik vurgu taşır!",
    segments: [
      {
        id: "s1",
        text: "Not only did",
        role: "inversion",
        layer: 2,
        roleTitleTr: "Olumsuz Devrik Açılış",
        explanationTr:
          "'Not only' cümle başına taşındığı için yardımcı fiil ('did') öznenin önüne çekildi. Soru işareti yoktur!",
        ifRemovedTr: "Devrik vurgu kalkar; standart 'The new tram line cut...' sırasına dönmek gerekir.",
      },
      {
        id: "s2",
        text: "the new tram line",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Yardımcı fiil 'did' ile ana fiil 'cut' arasına yerleşen özne.",
        ifRemovedTr: "Özne kaybolur.",
      },
      {
        id: "s3",
        text: "cut commute times in half,",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "1. Ana Yüklem (V1 — 'did' yüzünden yalın)",
        explanationTr:
          "Geçmiş zamanı 'did' taşıdığı için ana fiil yalın (cut) kalır.",
        ifRemovedTr: "İlk kazanım silinir.",
      },
      {
        id: "s4",
        text: "but it also",
        role: "connector",
        layer: 2,
        roleTitleTr: "Eşli Bağlaç (Correlative Pair)",
        explanationTr:
          "'Not only' yapısının zorunlu ikinci kanadı. İkinci bölümde devrik yapı YAPILMAZ, normal sıra döner.",
        ifRemovedTr: "'Not only' tek başına havada asılı kalır.",
      },
      {
        id: "s5",
        text: "revived dozens of struggling neighborhood cafés.",
        role: "object",
        layer: 2,
        roleTitleTr: "2. Yüklem ve Etki Alanı",
        explanationTr: "Normal geçmiş zaman ('revived') ile ikinci büyük faydayı ekler.",
        ifRemovedTr: "Cümlenin ikinci iddiası kaybolur.",
      },
    ],
    quizPromptTr:
      "Bu cümlede İngilizce kelime sırasını soru gibi ters çeviren DEVRİK VURGU bloğunu tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Tam isabet! 'Not only' başa geçtiği an 'did' öznenin önüne zıplar — buna Negative Inversion denir.",
    quizDistractorNoteTr:
      "Cümlenin en başında, soru olmadığı halde yardımcı fiili öznenin önüne çeken ifadeyi bul.",
  },
  {
    id: "xr-c1-02",
    level: "C1",
    structureLabelTr: "Devrik 3rd Conditional (Had + Özne + V3)",
    domainTr: "Finans & Risk Yönetimi",
    fullEn:
      "Had the auditors flagged the discrepancy during the spring review, the board would have avoided a costly regulatory penalty.",
    fullTr:
      "Denetçiler tutarsızlığı bahar incelemesinde işaretlemiş olsaydı, yönetim kurulu maliyetli bir düzenleyici cezadan kaçınmış olacaktı.",
    simpleB1En: "If the auditors had found the error, the board would have avoided the fine.",
    simpleB1Tr: "Denetçiler hatayı bulsaydı, kurul cezadan kaçınacaktı.",
    readingStrategyTr:
      "'If' kelimesini görmeden soru gibi başlayan ve sonunda soru işareti OLMAYAN 'Had + özne + V3' cümleleri her zaman resmi 3rd Conditional ('If ... had + V3') demektir.",
    segments: [
      {
        id: "s1",
        text: "Had the auditors flagged",
        role: "inversion",
        layer: 1,
        roleTitleTr: "'If'siz Devrik Koşul (3rd Conditional)",
        explanationTr:
          "'If the auditors had flagged' yerine 'If' atılıp 'Had' başa alınmıştır. C1–C2 resmi yazıların imzasıdır.",
        ifRemovedTr: "Koşul ortadan kalkar ve 'would have avoided' anlamsızlaşır.",
      },
      {
        id: "s2",
        text: "the discrepancy",
        role: "object",
        layer: 1,
        roleTitleTr: "Koşul Cümlesinin Nesnesi",
        explanationTr: "'discrepancy' = tutarsızlık / hesap farkı.",
        ifRemovedTr: "Neyi işaretlemeleri gerektiği kaybolur.",
      },
      {
        id: "s3",
        text: "during the spring review,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Zaman Çerçevesi",
        explanationTr: "Müdahale edilebilecek kritik zaman penceresini belirtir.",
        ifRemovedTr: "Koşul ve sonuç eksiksiz çalışmaya devam eder.",
      },
      {
        id: "s4",
        text: "the board",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Cümle Öznesi",
        explanationTr: "Sonuçtan etkilenecek ana aktör.",
        ifRemovedTr: "Ana cümle öznesiz kalır.",
      },
      {
        id: "s5",
        text: "would have avoided",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Geçmiş Hayali Sonuç Fiili",
        explanationTr:
          "3rd Conditional ana yüklemi: 'would have + V3' (kaçınmış olacaktı — ama gerçekte kaçınamadı).",
        ifRemovedTr: "Ana sonuç kaybolur.",
      },
      {
        id: "s6",
        text: "a costly regulatory penalty.",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Kaçınılabilecek ceza.",
        ifRemovedTr: "'avoid' geçişli fiildir; nesne ister.",
      },
    ],
    quizPromptTr:
      "'If' kelimesini gizleyerek resmi bir koşul kuran DEVRİK YAPIYI bul ve tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Harika! 'Had the auditors flagged' = 'If the auditors had flagged'. Resmi raporlarda sıkça karşına çıkar.",
    quizDistractorNoteTr:
      "Cümlenin başında soru gibi başlayıp aslında 'Eğer ... olsaydı' anlamı taşıyan parçaya tıkla.",
  },
  {
    id: "xr-c1-03",
    level: "C1",
    structureLabelTr: "İsim Cümleciği Özne (That-Clause Subject)",
    domainTr: "Kamu Politikası",
    fullEn:
      "That the policy failed to slow housing inflation despite record subsidies surprised neither economists nor local residents.",
    fullTr:
      "Politikanın rekor sübvansiyonlara rağmen konut enflasyonunu yavaşlatamaması, ne ekonomistleri ne de yerel sakinleri şaşırttı.",
    simpleB1En: "The policy's failure did not surprise anyone.",
    simpleB1Tr: "Politikanın başarısızlığı kimseyi şaşırtmadı.",
    readingStrategyTr:
      "Cümle 'That + tam cümle' ile başlıyorsa, o bloğun tamamını Türkçe '-ması / -mesi' isim-fiili olarak oku. Gerçek ana fiil ('surprised') o uzun blok bitince çıkar!",
    segments: [
      {
        id: "s1",
        text: "That the policy failed to slow housing inflation",
        role: "subject",
        layer: 1,
        roleTitleTr: "That-Clause (Dev Özne)",
        explanationTr:
          "'Politikanın konut enflasyonunu yavaşlatamaması' anlamında koskoca bir cümle TEK BİR ÖZNE gibi davranır.",
        ifRemovedTr: "Ana fiil 'surprised' öznesiz kalır.",
      },
      {
        id: "s2",
        text: "despite record subsidies",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Gömülü Zıtlık Öbeği",
        explanationTr:
          "Başarısızlığın ne kadar çarpıcı olduğunu vurgulayan ek katman ('rekor desteklere rağmen').",
        ifRemovedTr: "Cümle dilbilgisi olarak tamamen sağlam kalır.",
      },
      {
        id: "s3",
        text: "surprised",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr:
          "İşte bütün cümlenin beklediği gerçek ana fiil! 'failed' sadece 'That' bloğunun içindeki yan fiildi.",
        ifRemovedTr: "Cümle yargısız bir öbek olarak kalır.",
      },
      {
        id: "s4",
        text: "neither economists nor local residents.",
        role: "object",
        layer: 1,
        roleTitleTr: "Olumsuz Çift Nesne (neither ... nor)",
        explanationTr:
          "Fiil olumlu ('surprised') görünür ama 'neither...nor' cümleye zarif ve güçlü bir olumsuzluk katar.",
        ifRemovedTr: "Kimi şaşırtmadığı kaybolur.",
      },
    ],
    quizPromptTr:
      "'failed' fiiline aldanma! Tüm cümlenin gerçek ANA YÜKLEMİNİ bul ve tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Mükemmel ayrım! 'failed' yalnızca 'That...' özne cümleciğinin içindeydi; ana fiil 'surprised'.",
    quizDistractorNoteTr:
      "'That the policy failed...' tamamı bir özne bloğudur ('...başarısız olması'). Bu durum ne yaptı?",
  },
  {
    id: "xr-c1-04",
    level: "C1",
    structureLabelTr: "Resmi İstek Kipi (Mandative Subjunctive)",
    domainTr: "Hukuk & Uyum",
    fullEn:
      "Given the sensitivity of the patient records, it is imperative that every contractor sign a confidentiality agreement prior to onboarding.",
    fullTr:
      "Hasta kayıtlarının hassasiyeti göz önüne alındığında, her yüklenicinin işe başlamadan önce bir gizlilik sözleşmesi imzalaması zorunludur.",
    simpleB1En: "Every contractor must sign an agreement before starting.",
    simpleB1Tr: "Her yüklenici başlamadan önce sözleşme imzalamalıdır.",
    readingStrategyTr:
      "'every contractor sign' yazım hatası DEĞİLDİR! 'it is imperative/essential/vital that...' yapısından sonra fiil 3. tekil şahısta bile '-s' almaz (Subjunctive).",
    segments: [
      {
        id: "s1",
        text: "Given the sensitivity of the patient records,",
        role: "connector",
        layer: 3,
        roleTitleTr: "Gerekçe Açılışı ('Given + isim')",
        explanationTr:
          "'Considering...' anlamında şık C1 gerekçe kalıbı ('...göz önüne alındığında').",
        ifRemovedTr: "Zorunluluk kuralı geçerliliğini korur; yalnızca nedeni gizlenir.",
      },
      {
        id: "s2",
        text: "it is imperative",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yargı (Zorunluluk İfadesi)",
        explanationTr:
          "'imperative' (hayati/zorunlu) sıfatı, ardından gelen 'that' cümlesinde Subjunctive (yalın fiil) tetikler.",
        ifRemovedTr: "Zorunluluk derecesi kaybolur.",
      },
      {
        id: "s3",
        text: "that every contractor sign",
        role: "clause",
        layer: 1,
        roleTitleTr: "Mandative Subjunctive (Yalın V1)",
        explanationTr:
          "'every contractor' tekil olsa da 'signs' değil yalın 'sign' kullanılır (gizli 'should sign' mantığı).",
        ifRemovedTr: "Kimin ne yapması gerektiği gider.",
      },
      {
        id: "s4",
        text: "a confidentiality agreement",
        role: "object",
        layer: 1,
        roleTitleTr: "Nesne",
        explanationTr: "İmzalanması zorunlu belge.",
        ifRemovedTr: "Ne imzalanacağı belirsizleşir.",
      },
      {
        id: "s5",
        text: "prior to onboarding.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Resmi Zaman Edatı",
        explanationTr: "'before starting' ifadesinin kurumsal/hukuki karşılığı.",
        ifRemovedTr: "Zamanlama detayı eksilir.",
      },
    ],
    quizPromptTr:
      "3. tekil şahıs olmasına rağmen '-s' takısı almayan SUBJUNCTIVE (yalın fiil) bloğunu tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Süper! 'it is imperative that + subject + V1 (sign)' kalıbı IELTS/TOEFL ve hukuki İngilizcede çok değerlidir.",
    quizDistractorNoteTr:
      "'every contractor' öznesinin hemen yanında '-s' almadan duran fiil bloğunu ara.",
  },
  {
    id: "xr-c1-05",
    level: "C1",
    structureLabelTr: "Much as + Zıtlık (Concessive Fronting)",
    domainTr: "Sanat & Eleştiri",
    fullEn:
      "Much as critics praised the film's breathtaking cinematography, few felt that its rushed ending justified the three-hour runtime.",
    fullTr:
      "Eleştirmenler filmin nefes kesici sinematografisini ne kadar övseler de, çok azı aceleye getirilmiş finalinin üç saatlik süreyi haklı çıkardığını düşündü.",
    simpleB1En: "Critics liked the visuals, but very few liked the ending.",
    simpleB1Tr: "Eleştirmenler görselleri beğendi ama çok azı sonunu beğendi.",
    readingStrategyTr:
      "'Much as...' = 'Although ... very much'. İkinci bölümdeki 'few' kelimesi 'a few' DEĞİLDİR; 'neredeyse hiç kimse' şeklinde olumsuz ton taşır!",
    segments: [
      {
        id: "s1",
        text: "Much as critics praised the film's breathtaking cinematography,",
        role: "connector",
        layer: 3,
        roleTitleTr: "İleri Zıtlık Cümleciği ('Much as')",
        explanationTr:
          "'Although critics praised ... very much' yerine kullanılan zarif C1 açılışı.",
        ifRemovedTr: "Övgü kontrastı gider ama ana eleştiri ayakta kalır.",
      },
      {
        id: "s2",
        text: "few",
        role: "subject",
        layer: 1,
        roleTitleTr: "Olumsuz Tonlu Ana Özne",
        explanationTr:
          "Burada 'few (critics)' = 'neredeyse hiçbiri'. Tek kelimeyle tüm ana cümlenin öznesini ve olumsuz tonunu taşır.",
        ifRemovedTr: "Cümle öznesiz kalır.",
      },
      {
        id: "s3",
        text: "felt",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Eleştirmenlerin nihai yargısını bildiren ana fiil.",
        ifRemovedTr: "Ana yargı kaybolur.",
      },
      {
        id: "s4",
        text: "that its rushed ending justified",
        role: "clause",
        layer: 1,
        roleTitleTr: "İç İçe Nesne Cümleciği",
        explanationTr: "'felt' fiilinin içeriğini açan 'that' yan cümlesi.",
        ifRemovedTr: "Neyi hissettikleri eksik kalır.",
      },
      {
        id: "s5",
        text: "the three-hour runtime.",
        role: "object",
        layer: 1,
        roleTitleTr: "Yan Cümle Nesnesi",
        explanationTr: "Haklı çıkarılamayan uzun süre.",
        ifRemovedTr: "'justified' nesnesiz kalır.",
      },
    ],
    quizPromptTr:
      "Tek başına 'neredeyse hiç kimse' anlamı taşıyan ANA ÖZNEYİ tıkla.",
    quizTargetSegmentId: "s2",
    quizSuccessTr:
      "Bravo! 'few' (başında 'a' olmadan) burada hem 'few critics' yerine geçen ana özne hem de olumsuz vurgu taşıyıcısı.",
    quizDistractorNoteTr:
      "Virgülden hemen sonra gelen ve tek başına olumsuz miktar bildiren ana özneyi bul.",
  },
  {
    id: "xr-c1-06",
    level: "C1",
    structureLabelTr: "Preposition + Relative Pronoun (in which / by which)",
    domainTr: "Akademik & Sosyoloji",
    fullEn:
      "The framework through which urban planners evaluate walkability has evolved far beyond simple sidewalk width.",
    fullTr:
      "Şehir plancılarının yürünebilirliği değerlendirdiği çerçeve, basit kaldırım genişliğinin çok ötesine evrildi.",
    simpleB1En: "The way planners measure walkability has changed a lot.",
    simpleB1Tr: "Plancıların yürünebilirliği ölçme biçimi çok değişti.",
    readingStrategyTr:
      "'through which' = 'aracılığıyla ...-dığı'. 'The framework' öznesi 7 kelime boyunca bekler ve sonunda 'has evolved' fiiliyle birleşir.",
    segments: [
      {
        id: "s1",
        text: "The framework",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Tekil ana özne; 7 kelime sonraki 'has evolved' buna uyar.",
        ifRemovedTr: "Cümle öznesiz kalır.",
      },
      {
        id: "s2",
        text: "through which urban planners evaluate walkability",
        role: "clause",
        layer: 3,
        roleTitleTr: "Resmi Relative Clause (Prep + which)",
        explanationTr:
          "Günlük dildeki 'that urban planners evaluate walkability through' yapısının akademik versiyonu.",
        ifRemovedTr: "Çerçevenin ne işe yaradığı silinir, ama 'The framework has evolved' sapasağlam kalır.",
      },
      {
        id: "s3",
        text: "has evolved",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (Present Perfect)",
        explanationTr:
          "Geçmişten bugüne süren dönüşümü anlatır. 'planners' çoğul olsa da fiil tekil 'The framework' ile 'has' olur!",
        ifRemovedTr: "Ana yüklem kaybolur.",
      },
      {
        id: "s4",
        text: "far beyond simple sidewalk width.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Ölçü & Kapsam Tamlayıcısı",
        explanationTr: "'far beyond' evrimin ne kadar derin olduğunu güçlendirir.",
        ifRemovedTr: "Evrimin yönü ve boyutu belirsizleşir.",
      },
    ],
    quizPromptTr:
      "'planners' çoğul olmasına rağmen tekil 'has' ile çekimlenen ANA YÜKLEMİ tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Keskin analiz! Özne 'planners' değil 'The framework' olduğu için ana yüklem 'has evolved' oldu.",
    quizDistractorNoteTr:
      "'evaluate' yan cümlenin fiilidir. 'The framework' öznesine bağlanan Present Perfect ana yüklemini bul.",
  },

  // ── C2 (6 CÜMLE) ──
  {
    id: "xr-c2-01",
    level: "C2",
    structureLabelTr: "Devrik 2nd Conditional (Were it not for...)",
    domainTr: "Ekonomi & Politika",
    fullEn:
      "Were it not for the emergency liquidity reserve established after the previous crisis, several regional banks would face insolvency today.",
    fullTr:
      "Önceki krizden sonra oluşturulan acil likidite rezervi olmasaydı, birkaç bölgesel banka bugün ödeme güçlüğüyle karşı karşıya kalırdı.",
    simpleB1En: "Without the emergency reserve, several banks would fail today.",
    simpleB1Tr: "Acil rezerv olmasaydı birkaç banka bugün batardı.",
    readingStrategyTr:
      "'Were it not for X' = 'If it were not for X' = 'X olmasaydı'. İçerideki 'established after...' ise rezervi tanımlayan ikinci bir kısaltmadır.",
    segments: [
      {
        id: "s1",
        text: "Were it not for",
        role: "inversion",
        layer: 1,
        roleTitleTr: "C2 Devrik Koşul Kalıbı",
        explanationTr:
          "'If it weren't for' yapısının en üst düzey resmi hali ('...olmasaydı').",
        ifRemovedTr: "Hayali koşul çerçevesi kırılır.",
      },
      {
        id: "s2",
        text: "the emergency liquidity reserve",
        role: "object",
        layer: 1,
        roleTitleTr: "Kurtarıcı Etken",
        explanationTr: "Olmaması halinde kriz çıkacak olan temel dayanak.",
        ifRemovedTr: "Neyin eksikliğinden bahsedildiği kaybolur.",
      },
      {
        id: "s3",
        text: "established after the previous crisis,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Gömülü V3 Kısaltması",
        explanationTr:
          "'which was established...' kısaltması; rezervin geçmiş kökenini ekler.",
        ifRemovedTr: "Koşul ve sonuç sapasağlam kalır.",
      },
      {
        id: "s4",
        text: "several regional banks",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Sonuç cümlesinin öznesi.",
        ifRemovedTr: "Kimin etkileneceği kaybolur.",
      },
      {
        id: "s5",
        text: "would face",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (2nd Conditional)",
        explanationTr: "Bugüne dair hayali sonucu ('today' ile birlikte) kurar.",
        ifRemovedTr: "Ana yüklem kaybolur.",
      },
      {
        id: "s6",
        text: "insolvency today.",
        role: "object",
        layer: 1,
        roleTitleTr: "Nesne + Zaman Çapası",
        explanationTr: "'insolvency' = borcunu ödeyememe hali; 'today' şimdiki etkiyi kilitler.",
        ifRemovedTr: "'face' geçişli fiil olduğu için nesnesiz yarım kalır.",
      },
    ],
    quizPromptTr:
      "‘If it weren't for’ yerine kullanılan C2 DEVRİK KOŞUL kalıbını tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "C2 ustalık! 'Were it not for + isim' akademik ve diplomatik metinlerde 'Without' yerine güçlü bir etki yaratır.",
    quizDistractorNoteTr:
      "Cümlenin tam başındaki 'Were...' ile başlayan devrik açılış öbeğine tıkla.",
  },
  {
    id: "xr-c2-02",
    level: "C2",
    structureLabelTr: "Sadece + Devrik Yapı (Only by + V-ing + Inversion)",
    domainTr: "Bilim & İklim",
    fullEn:
      "Only by rethinking how cities store rainwater can municipalities prevent the flash floods that now strike every summer.",
    fullTr:
      "Belediyeler her yaz vuran ani selleri, ancak şehirlerin yağmur suyunu nasıl depoladığını yeniden düşünerek önleyebilir.",
    simpleB1En: "Cities can prevent floods only by changing how they store rain.",
    simpleB1Tr: "Şehirler selleri sadece yağmur depolamayı değiştirerek önleyebilir.",
    readingStrategyTr:
      "'Only by / Only when / Only after' cümle başına gelince devrik yapı HEMEN gelmez — yan öbek bittikten sonra ANA CÜMLEDE ('can municipalities prevent') patlar!",
    segments: [
      {
        id: "s1",
        text: "Only by rethinking",
        role: "connector",
        layer: 1,
        roleTitleTr: "Kısıtlayıcı Açılış ('Only by + V-ing')",
        explanationTr:
          "'Ancak ... yaparak' anlamı kurar ve ana cümlede devrik sırayı (inversion) zorunlu kılar.",
        ifRemovedTr: "'can municipalities' devrik yapısı gerekçesiz kalır.",
      },
      {
        id: "s2",
        text: "how cities store rainwater",
        role: "clause",
        layer: 1,
        roleTitleTr: "Gömülü Soru Cümleciği (Embedded Clause)",
        explanationTr:
          "'how do cities store' DEĞİL, düz sıra ('how cities store') kullanılır çünkü soru değil nesnedir.",
        ifRemovedTr: "Neyi yeniden düşünecekleri belirsiz kalır.",
      },
      {
        id: "s3",
        text: "can municipalities prevent",
        role: "inversion",
        layer: 1,
        roleTitleTr: "Devrik Ana Yüklem + Özne",
        explanationTr:
          "İşte 'Only by...' yüzünden devrilen kalp: 'municipalities can prevent' yerine 'can municipalities prevent'!",
        ifRemovedTr: "Ana özne ve ana fiil kaybolur.",
      },
      {
        id: "s4",
        text: "the flash floods",
        role: "object",
        layer: 1,
        roleTitleTr: "Doğrudan Nesne",
        explanationTr: "Önlenmek istenen tehlike: ani seller.",
        ifRemovedTr: "Neyi önleyecekleri eksik kalır.",
      },
      {
        id: "s5",
        text: "that now strike every summer.",
        role: "clause",
        layer: 3,
        roleTitleTr: "Defining Relative Clause",
        explanationTr: "Sellerin artık kronikleştiğini gösteren niteleyici yan cümle.",
        ifRemovedTr: "Cümle tamdır; yalnızca sellerin sıklığı eksilir.",
      },
    ],
    quizPromptTr:
      "'Only by...' yüzünden ana cümlede özne ile yardımcı fiilin yer değiştirdiği DEVRİK ANA YÜKLEMİ tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Muhteşem! Türk öğrencilerin %90'ı burada 'municipalities can prevent' yazar; C2 doğrusu 'can municipalities prevent'.",
    quizDistractorNoteTr:
      "Devrik yapı 'Only by' hemen yanında değil, ana cümle başlarken ('can + özne + fiil') gerçekleşir.",
  },
  {
    id: "xr-c2-03",
    level: "C2",
    structureLabelTr: "Albeit + Kısa Zıtlık + Absolute Construction",
    domainTr: "Ekonomi & Gazetecilik",
    fullEn:
      "The merger went ahead as planned, albeit at a markedly lower valuation, with both founders retaining seats on the advisory board.",
    fullTr:
      "Birleşme, belirgin biçimde daha düşük bir değerlemeyle de olsa planlandığı gibi ilerledi; her iki kurucu da danışma kurulundaki koltuklarını korudu.",
    simpleB1En: "The merger happened at a lower price, and both founders stayed on the board.",
    simpleB1Tr: "Birleşme daha düşük fiyata oldu ve iki kurucu kurulda kaldı.",
    readingStrategyTr:
      "İki üst düzey sıkıştırma tek cümlede: 'albeit' (= although it was, fiilsiz kullanılır!) ve 'with + özne + V-ing' (eş zamanlı ek durumu bağlayan absolute öbek).",
    segments: [
      {
        id: "s1",
        text: "The merger",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Şirket birleşmesi.",
        ifRemovedTr: "Özne kaybolur.",
      },
      {
        id: "s2",
        text: "went ahead",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Phrasal Verb",
        explanationTr: "'go ahead' = engellere rağmen planlandığı gibi yürürlüğe girmek.",
        ifRemovedTr: "Ana eylem kaybolur.",
      },
      {
        id: "s3",
        text: "as planned,",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Tarz Kısaltması",
        explanationTr: "'as it had been planned' yapısının iki kelimelik zarif kısaltması.",
        ifRemovedTr: "Plan uyumu vurgusu gider.",
      },
      {
        id: "s4",
        text: "albeit at a markedly lower valuation,",
        role: "connector",
        layer: 3,
        roleTitleTr: "Albeit Zıtlık Kısaltması",
        explanationTr:
          "'albeit' (= gerçi / -sa da) arkasından ASLA tam cümle almaz; sadece sıfat, zarf veya edat öbeği alır!",
        ifRemovedTr: "Değerleme düşüşü şerhi gider, cümle tam kalır.",
      },
      {
        id: "s5",
        text: "with both founders retaining seats on the advisory board.",
        role: "clause",
        layer: 3,
        roleTitleTr: "With-Absolute Yapısı",
        explanationTr:
          "İkinci bir 'and' cümlesi açmak yerine 'with + özne + V-ing' ile eş zamanlı sonucu tek nefeste bağlar.",
        ifRemovedTr: "Kurucuların rolü bilgisi çıkar ama ana cümle eksiksiz kalır.",
      },
    ],
    quizPromptTr:
      "Arkasından asla çekimli fiil almayan zarif C2 zıtlık öbeğini ('albeit...') tıkla.",
    quizTargetSegmentId: "s4",
    quizSuccessTr:
      "Tam isabet! 'albeit' + edat/sıfat öbeği, The Economist tarzı yoğun ve zarif yazıların vazgeçilmezidir.",
    quizDistractorNoteTr:
      "İki virgül arasında 'gerçi / -sa da' anlamıyla değerleme şerhi düşen parçayı bul.",
  },
  {
    id: "xr-c2-04",
    level: "C2",
    structureLabelTr: "Fronted Adjective + Though (Sıfat Başa Alınmış Zıtlık)",
    domainTr: "Strateji & Teknoloji",
    fullEn:
      "Compelling though the prototype appeared during the keynote, engineers quietly questioned whether its battery architecture could scale.",
    fullTr:
      "Prototip lansman konuşması sırasında ne kadar ikna edici görünse de, mühendisler batarya mimarisinin ölçeklenip ölçeklenemeyeceğini sessizce sorguladı.",
    simpleB1En: "Although the prototype looked great, engineers doubted its battery could scale.",
    simpleB1Tr: "Prototip harika görünse de mühendisler bataryanın ölçekleneceğinden şüphe etti.",
    readingStrategyTr:
      "'Sıfat + though/as + özne + fiil' = 'Although + özne + fiil + sıfat'. Sıfatı ('Compelling') en başa atarak zıtlığa dramatik bir gerilim verir.",
    segments: [
      {
        id: "s1",
        text: "Compelling though the prototype appeared",
        role: "inversion",
        layer: 3,
        roleTitleTr: "Sıfat Öne Almalı Zıtlık (Adj + though)",
        explanationTr:
          "'Although the prototype appeared compelling' yerine sıfat başa taşındı. Bu kalıpta 'although' değil yalnızca 'though' veya 'as' kullanılır!",
        ifRemovedTr: "Lansman etkileyiciliği zıtlığı çıkar, ana cümle sağlam kalır.",
      },
      {
        id: "s2",
        text: "during the keynote,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Bağlam Zarfı",
        explanationTr: "Göz alıcı etkinin yalnızca sunum sahnesinde olduğunu ima eder.",
        ifRemovedTr: "Sunum zamanı detayı gider.",
      },
      {
        id: "s3",
        text: "engineers",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Gerçekçi sorgulamayı yapan asıl özne.",
        ifRemovedTr: "Özne kaybolur.",
      },
      {
        id: "s4",
        text: "quietly questioned",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "'quietly' zarfı sunumdaki coşku ile perde arkasındaki kuşku arasında ince kontrast yaratır.",
        ifRemovedTr: "Ana yargı kaybolur.",
      },
      {
        id: "s5",
        text: "whether its battery architecture could scale.",
        role: "object",
        layer: 1,
        roleTitleTr: "Dolaylı Soru Nesnesi ('whether')",
        explanationTr: "Sorgulanan teknik çekirdek: '...ölçeklenip ölçeklenemeyeceği'.",
        ifRemovedTr: "'question' fiili neyin sorgulandığını kaybeder.",
      },
    ],
    quizPromptTr:
      "Sıfatı en başa taşıyarak 'Although...' anlamı kuran C2 ZITLIK bloğunu tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Harika! 'Adj + though + S + V' (Compelling though it appeared) C2 yazım ve konuşmada çok rafine bir kontrast verir.",
    quizDistractorNoteTr:
      "Cümlenin başında sıfat ('Compelling') + 'though' ile kurulan devrik kontrast öbeğine tıkla.",
  },
  {
    id: "xr-c2-05",
    level: "C2",
    structureLabelTr: "Rarely / Little Devrik Başlangıç + Özne Kısaltması",
    domainTr: "Bilim & Tıp",
    fullEn:
      "Seldom have researchers observed a neural pathway adapt so rapidly to sensory deprivation outside laboratory conditions.",
    fullTr:
      "Araştırmacılar, bir sinir yolunun laboratuvar koşulları dışında duyusal yoksunluğa bu denli hızlı uyum sağladığını nadiren gözlemlemiştir.",
    simpleB1En: "Researchers have rarely seen a brain pathway adapt so fast.",
    simpleB1Tr: "Araştırmacılar bir beyin yolunun bu kadar hızlı uyum sağladığını nadiren gördü.",
    readingStrategyTr:
      "İki ince nokta: 1) 'Seldom' başa gelince 'have researchers observed' devrilir. 2) Algı fiili 'observe + nesne + yalın V1 (adapt)' kullanır ('to adapt' değil!).",
    segments: [
      {
        id: "s1",
        text: "Seldom have",
        role: "inversion",
        layer: 1,
        roleTitleTr: "Sıklık Zarfı Devrik Açılışı",
        explanationTr:
          "'Seldom / Rarely / Never' başa gelince Present Perfect yardımcı fiili 'have' öznenin önüne geçer.",
        ifRemovedTr: "Devrik yapı bozulur.",
      },
      {
        id: "s2",
        text: "researchers",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Yardımcı fiil 'have' ile V3 'observed' arasına yerleşen özne.",
        ifRemovedTr: "Özne gider.",
      },
      {
        id: "s3",
        text: "observed",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (Algı Fiili V3)",
        explanationTr:
          "'observe' algı fiilidir; arkasından nesne + yalın fiil ('adapt') alarak olayın bütününü gördüklerini belirtir.",
        ifRemovedTr: "Ana eylem kaybolur.",
      },
      {
        id: "s4",
        text: "a neural pathway adapt so rapidly",
        role: "object",
        layer: 1,
        roleTitleTr: "Nesne + Bare Infinitive",
        explanationTr:
          "'adapt' burada 'to adapt' değil yalın fiildir — algı fiillerinin (see/hear/observe) özel yapısı.",
        ifRemovedTr: "Neyi gözlemledikleri kaybolur.",
      },
      {
        id: "s5",
        text: "to sensory deprivation",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Edat Tamlayıcısı ('adapt to')",
        explanationTr: "'adapt' fiilinin sabit edatı 'to' ile neye uyum sağlandığını belirtir.",
        ifRemovedTr: "Neye uyum sağladığı belirsizleşir.",
      },
      {
        id: "s6",
        text: "outside laboratory conditions.",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Koşul / Yer Sınırı",
        explanationTr: "Bulguların gerçek dünyada nadir olduğunu vurgular.",
        ifRemovedTr: "Cümle tamdır ama doğal ortam vurgusu gider.",
      },
    ],
    quizPromptTr:
      "Algı fiilinin ('observed') ardından 'to' almadan yalın fiille kurulan NESNE bloğunu tıkla.",
    quizTargetSegmentId: "s4",
    quizSuccessTr:
      "Keskin C2 farkındalığı! 'observe + object + bare infinitive (adapt)' yapısı akademik İngilizcede çok temiz akar.",
    quizDistractorNoteTr:
      "'observed' fiilinden hemen sonra gelen ve içinde yalın 'adapt' fiilini barındıran bloğa tıkla.",
  },
  {
    id: "xr-c2-06",
    level: "C2",
    structureLabelTr: "Gömülü Appositive + Çift Katmanlı Neden",
    domainTr: "Felsefe & Eğitim",
    fullEn:
      "Fluency, far from being an effortless gift reserved for prodigies, emerges through thousands of deliberate micro-corrections made under real pressure.",
    fullTr:
      "Akıcılık, dahiler için ayrılmış zahmetsiz bir yetenek olmaktan çok uzak biçimde, gerçek baskı altında yapılan binlerce bilinçli mikro düzeltmeyle ortaya çıkar.",
    simpleB1En: "Fluency comes from thousands of careful corrections.",
    simpleB1Tr: "Akıcılık binlerce dikkatli düzeltmeden gelir.",
    readingStrategyTr:
      "Tek kelimelik özne ('Fluency') ile ana fiil ('emerges') arasına 10 kelimelik 'far from being...' bloğu girmiş! İki virgülü atlayınca cümle 2 kelimeye iner: 'Fluency emerges...'",
    segments: [
      {
        id: "s1",
        text: "Fluency,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Tek Kelimelik Ana Özne",
        explanationTr:
          "Soyut tekil özne. 10 kelime sonraki 'emerges' fiiline '-s' takısıyla bağlanır.",
        ifRemovedTr: "Özne olmadan cümle çöker.",
      },
      {
        id: "s2",
        text: "far from being an effortless gift reserved for prodigies,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Far From + Gerund Ara Bloğu",
        explanationTr:
          "Yaygın bir yanılgıyı ('zahmetsiz bir dahi hediyesi') daha ana fiil gelmeden zarifçe reddeder. İçinde ikinci bir kısaltma ('reserved for...') barındırır.",
        ifRemovedTr:
          "Bu 10 kelimenin tamamı çıksa bile 'Fluency emerges...' dilbilgisel olarak kusursuz çalışır!",
      },
      {
        id: "s3",
        text: "emerges",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr:
          "10 kelimelik ara bloğun ardından gelen tek ana fiil ('ortaya çıkar / doğar').",
        ifRemovedTr: "Cümle yargısız kalır.",
      },
      {
        id: "s4",
        text: "through thousands of deliberate micro-corrections",
        role: "object",
        layer: 1,
        roleTitleTr: "Yöntem Tamlayıcısı ('through')",
        explanationTr: "Akıcılığın gerçek kaynağını somutlaştırır.",
        ifRemovedTr: "Nasıl ortaya çıktığı eksik kalır.",
      },
      {
        id: "s5",
        text: "made under real pressure.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "V3 Kısaltma Niteleyici",
        explanationTr:
          "'which are made under real pressure' kısaltması; pasif değil gerçek kullanım vurgusu ekler.",
        ifRemovedTr: "Cümle tamdır ama gerçek hayat baskısı vurgusu eksilir.",
      },
    ],
    quizPromptTr:
      "10 kelimelik ara bloğu zihninde kapat ve 'Fluency' öznesinin bağlandığı ANA FİİLİ tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Mükemmel! Uzun akademik cümleleri okumanın sırrı tam budur: iki virgülü atla, özneyi ('Fluency') ana fiille ('emerges') birleştir.",
    quizDistractorNoteTr:
      "'being' ve 'reserved' iki virgül arasındaki yan bloğun içindedir; ikinci virgülden hemen sonraki ana fiile tıkla.",
  },
  // ── GENİŞLETİLMİŞ B2–C2 GAZETECİLİK & AKADEMİK RÖNTGEN KOLEKSİYONU (+10 -> 28) ──
  {
    id: "xr-b2-07",
    level: "B2",
    structureLabelTr: "Şimdiki Zaman Participle Girişi (V-ing Cause)",
    domainTr: "Sanayi & Enerji",
    fullEn:
      "Struggling to absorb surging electricity costs, several Midwest manufacturing plants announced temporary shutdowns last week.",
    fullTr:
      "Hızla artan elektrik maliyetlerini karşılamakta zorlanan birkaç Ortabatı üretim tesisi geçen hafta geçici durdurma kararı açıkladı.",
    simpleB1En:
      "Several Midwest factories announced temporary shutdowns last week because electricity costs were too high.",
    simpleB1Tr:
      "Elektrik maliyetleri çok yüksek olduğu için birkaç Ortabatı fabrikası geçen hafta geçici kapanma açıkladı.",
    readingStrategyTr:
      "Cümle başındaki 'Struggling to...' öbeği 'Because they were struggling...' neden cümleciğinin tek blokta sıkıştırılmış hâlidir; ana özne virgülden sonra başlar.",
    segments: [
      {
        id: "s1",
        text: "Struggling to absorb surging electricity costs,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Neden Bildiren V-ing Participle",
        explanationTr:
          "'Because they were struggling...' yerine fiil-ing ile açılış yaparak gazetecilik temposu kazandırır.",
        ifRemovedTr: "Kapanmanın nedeni eksilir ama ana haber cümlesi ayakta kalır.",
      },
      {
        id: "s2",
        text: "several Midwest manufacturing plants",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Hem baştaki 'Struggling' eyleminin hem de ana fiilin ortak öznesi.",
        ifRemovedTr: "Kimin karar aldığı kaybolur.",
      },
      {
        id: "s3",
        text: "announced",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Cümlenin tek çekimli ana fiili ('duyurdu / açıkladı').",
        ifRemovedTr: "Cümle yargısız kalır.",
      },
      {
        id: "s4",
        text: "temporary shutdowns",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Açıklanan somut karar.",
        ifRemovedTr: "Ne açıklandığı belirsizleşir.",
      },
      {
        id: "s5",
        text: "last week.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Zarfı",
        explanationTr: "Past Simple zamanını kapatan net zaman çerçevesi.",
        ifRemovedTr: "Zaman bilgisi eksilir, çekirdek korunur.",
      },
    ],
    quizPromptTr:
      "Girişteki 'Struggling' kelimesine aldanma: cümlenin çekimli ANA FİİLİNİ bul ve tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Harika! 'Struggling' yalnızca neden açıklayan participle kısaltması; asıl yargı 'announced' fiilinde.",
    quizDistractorNoteTr:
      "'Struggling' ve 'surging' çekimli ana fiil değildir; özneden hemen sonraki Past Simple fiile tıkla.",
  },
  {
    id: "xr-b2-08",
    level: "B2",
    structureLabelTr: "Sıra Bildiren Perfect Participle (Having + V3)",
    domainTr: "Bilim & Yapay Zekâ",
    fullEn:
      "Having been validated across four independent clinical trials, the diagnostic algorithm entered hospital use this spring.",
    fullTr:
      "Dört bağımsız klinik deneyde doğrulandıktan sonra tanı algoritması bu bahar hastane kullanımına girdi.",
    simpleB1En:
      "After the diagnostic algorithm was tested in four clinical trials, hospitals started using it this spring.",
    simpleB1Tr:
      "Tanı algoritması dört klinik deneyde test edildikten sonra hastaneler onu bu bahar kullanmaya başladı.",
    readingStrategyTr:
      "'Having been + V3' iki şeyi tek nefeste söyler: (1) Önce gerçekleşti, (2) Edilgen olarak doğrulandı.",
    segments: [
      {
        id: "s1",
        text: "Having been validated",
        role: "clause",
        layer: 2,
        roleTitleTr: "Edilgen Perfect Participle",
        explanationTr:
          "'After it had been validated' yapısının akademik kısaltması; öncelik ve edilgenlik taşır.",
        ifRemovedTr: "Önceki doğrulama aşaması düşer.",
      },
      {
        id: "s2",
        text: "across four independent clinical trials,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Kapsam Niteleyicisi",
        explanationTr: "Doğrulamanın bilimsel güvenilirliğini somutlaştırır.",
        ifRemovedTr: "Deney sayısı ve bağımsızlık ayrıntısı eksilir.",
      },
      {
        id: "s3",
        text: "the diagnostic algorithm",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Hem doğrulanan hem de kullanıma giren ana özne.",
        ifRemovedTr: "Cümle öznesiz kalır.",
      },
      {
        id: "s4",
        text: "entered",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Ana zaman çizgisindeki eylem ('girdi').",
        ifRemovedTr: "Yargı kaybolur.",
      },
      {
        id: "s5",
        text: "hospital use",
        role: "object",
        layer: 1,
        roleTitleTr: "Nesne",
        explanationTr: "Algoritmanın geçtiği aşama.",
        ifRemovedTr: "Nereye girdiği belirsiz kalır.",
      },
      {
        id: "s6",
        text: "this spring.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Zarfı",
        explanationTr: "Kullanıma geçiş dönemini belirler.",
        ifRemovedTr: "Tarih ayrıntısı düşer.",
      },
    ],
    quizPromptTr:
      "Klinik doğrulamanın daha ÖNCE ve edilgen biçimde tamamlandığını gösteren participle bloğunu tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Tam isabet! 'Having been + V3' hem zaman önceliğini hem edilgen çatıyı tek yapıda toplar.",
    quizDistractorNoteTr:
      "'entered' ana fiildir; öncelik ve edilgenlik taşıyan 'Having been + V3' bloğuna tıkla.",
  },
  {
    id: "xr-b2-09",
    level: "B2",
    structureLabelTr: "Relative Clause + Edatlı Kısaltma (whose)",
    domainTr: "Girişimcilik & Hukuk",
    fullEn:
      "The startup, whose patent application had stalled for eighteen months, finally secured federal funding on Tuesday.",
    fullTr:
      "Patent başvurusu on sekiz aydır bekleyen girişim, salı günü nihayet federal fon sağladı.",
    simpleB1En:
      "The startup's patent application waited for eighteen months, and it finally got federal funding on Tuesday.",
    simpleB1Tr:
      "Girişimin patent başvurusu on sekiz ay bekledi ve salı günü sonunda federal fon aldı.",
    readingStrategyTr:
      "İki virgül arasındaki 'whose...' bloğu sahiplik kuran bir yan bilgi parantezidir; kapatıp 'The startup finally secured...' şeklinde oku.",
    segments: [
      {
        id: "s1",
        text: "The startup,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Cümlenin ana aktörü.",
        ifRemovedTr: "Kimin fon aldığı belirsizleşir.",
      },
      {
        id: "s2",
        text: "whose patent application had stalled for eighteen months,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Sahiplik Yan Cümleciği ('whose')",
        explanationTr:
          "'whose' yalnızca insanlar için değil şirket/nesne sahipliği için de kullanılır ('patent başvurusu... olan girişim').",
        ifRemovedTr: "18 aylık gecikme hikâyesi çıkar, çekirdek haber kusursuz kalır.",
      },
      {
        id: "s3",
        text: "finally secured",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "'finally' zarfıyla birlikte uzun bekleyişin mutlu sonucunu verir.",
        ifRemovedTr: "Ana yargı silinir.",
      },
      {
        id: "s4",
        text: "federal funding",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Elde edilen somut kaynak.",
        ifRemovedTr: "Ne elde edildiği eksik kalır.",
      },
      {
        id: "s5",
        text: "on Tuesday.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Gün Zarfı",
        explanationTr: "Belirli bir gün için 'on + gün' kuralı.",
        ifRemovedTr: "Gün bilgisi eksilir.",
      },
    ],
    quizPromptTr:
      "İki virgül arasında 'The startup' ile ana fiili birbirinden ayıran sahiplik yan cümleciğini tıkla.",
    quizTargetSegmentId: "s2",
    quizSuccessTr:
      "Süper! 'whose' ile başlayan bu parantezi zihinde kapattığında 'The startup finally secured federal funding' tertemiz ortaya çıkar.",
    quizDistractorNoteTr:
      "Sahiplik ('whose...') bildiren ve iki virgül arasında yer alan ara bloğa tıkla.",
  },
  {
    id: "xr-b2-10",
    level: "B2",
    structureLabelTr: "Karşılaştırmalı Zıtlık (Whereas + Clause)",
    domainTr: "Çalışma Hayatı & Sosyoloji",
    fullEn:
      "Whereas older commuters still favor downtown office leases, younger engineers increasingly prioritize flexible remote schedules.",
    fullTr:
      "Daha kıdemli çalışanlar hâlâ şehir merkezi ofis kiralarını tercih ederken, genç mühendisler giderek daha fazla esnek uzaktan çalışma programlarını önceliklendiriyor.",
    simpleB1En:
      "Older commuters still prefer downtown offices, but younger engineers prefer flexible remote work.",
    simpleB1Tr:
      "Daha kıdemli çalışanlar hâlâ şehir merkezi ofislerini severken genç mühendisler esnek uzaktan çalışmayı tercih ediyor.",
    readingStrategyTr:
      "'Whereas' cümle başında iki grubu keskin biçimde karşılaştırır; ilk yarı taban çizgisini verir, asıl vurgu virgülden sonraki ana cümlededir.",
    segments: [
      {
        id: "s1",
        text: "Whereas",
        role: "connector",
        layer: 3,
        roleTitleTr: "Karşılaştırma Bağlacı",
        explanationTr:
          "'...iken / buna karşılık' anlamıyla iki taraf arasındaki doğrudan farkı kurar.",
        ifRemovedTr: "İki grup arasındaki karşıtlık bağlantısı kopar.",
      },
      {
        id: "s2",
        text: "older commuters still favor downtown office leases,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Karşılaştırma Yan Cümlesi",
        explanationTr: "İlk grubun davranışını arka plan olarak verir.",
        ifRemovedTr: "Kıyaslama noktası kaybolur.",
      },
      {
        id: "s3",
        text: "younger engineers",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Ana cümlenin odak grubu.",
        ifRemovedTr: "Ana özne düşer.",
      },
      {
        id: "s4",
        text: "increasingly prioritize",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Yükselen eğilimi anlatan ana fiil ('giderek daha çok önceliklendiriyor').",
        ifRemovedTr: "Yargı kaybolur.",
      },
      {
        id: "s5",
        text: "flexible remote schedules.",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Öncelik verilen çalışma modeli.",
        ifRemovedTr: "Neyi önceliklendirdikleri eksilir.",
      },
    ],
    quizPromptTr:
      "İki kuşağın tercihini doğrudan karşıtlığa oturtan başlangıç bağlacını tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Doğru! 'Whereas' tam cümle alan akademik/iş İngilizcesi karşılaştırma köprüsüdür.",
    quizDistractorNoteTr:
      "Cümlenin en başında karşıtlığı başlatan tek kelimelik bağlaca tıkla.",
  },
  {
    id: "xr-c1-07",
    level: "C1",
    structureLabelTr: "Olumsuz Zarf Devrik Yapısı (Little did...)",
    domainTr: "Finans & Piyasalar",
    fullEn:
      "Little did Wall Street analysts anticipate that the central bank would announce such an aggressive rate cut before the holiday weekend.",
    fullTr:
      "Wall Street analistleri merkez bankasının tatil hafta sonundan önce bu kadar sert bir faiz indirimi açıklayacağını hiç tahmin etmiyordu.",
    simpleB1En:
      "Wall Street analysts did not expect the central bank to announce such a big rate cut before the holiday weekend.",
    simpleB1Tr:
      "Wall Street analistleri merkez bankasının tatil hafta sonundan önce bu kadar büyük bir faiz indirimi açıklamasını beklemiyordu.",
    readingStrategyTr:
      "'Little' burada 'küçük' değil, 'hiç / neredeyse hiç' anlamında olumsuz zarftır ve arkasından soru sırası ('did + özne + V1') zorunlu kılar.",
    segments: [
      {
        id: "s1",
        text: "Little did",
        role: "inversion",
        layer: 1,
        roleTitleTr: "Olumsuz Devrik Açılış",
        explanationTr:
          "'Little' cümle başına gelince 'did' yardımcı fiili öznenin önüne geçer; güçlü bir şaşkınlık ve dramatik etki yaratır.",
        ifRemovedTr: "Devrik vurgu ve 'hiç tahmin etmeme' tonu kaybolur.",
      },
      {
        id: "s2",
        text: "Wall Street analysts",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "'did' ile ana fiil arasına yerleşmiş özne.",
        ifRemovedTr: "Kimin yanıldığı belirsizleşir.",
      },
      {
        id: "s3",
        text: "anticipate",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (Yalın V1)",
        explanationTr: "'did' geçmiş zamanı üstlendiği için fiil yalın kalır ('anticipated' olmaz!).",
        ifRemovedTr: "Cümle yüklemsiz kalır.",
      },
      {
        id: "s4",
        text: "that the central bank would announce",
        role: "clause",
        layer: 1,
        roleTitleTr: "Nesne Cümleciği ('that' + future-in-past)",
        explanationTr: "Geçmişteki bir beklentiden ileriye bakıldığı için 'will' yerine 'would' kullanılır.",
        ifRemovedTr: "Beklenmeyen olayın içeriği kaybolur.",
      },
      {
        id: "s5",
        text: "such an aggressive rate cut",
        role: "object",
        layer: 1,
        roleTitleTr: "Derece Vurgulu Nesne ('such a/an')",
        explanationTr: "'such + a/an + sıfat + tekil isim' kalıbı kararın şiddetini vurgular.",
        ifRemovedTr: "Faiz indiriminin derecesi silinir.",
      },
      {
        id: "s6",
        text: "before the holiday weekend.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Zarfı Eki",
        explanationTr: "Sürpriz kararın piyasa açısından kritik zamanlamasını ekler.",
        ifRemovedTr: "Kararın hangi kritik döneme denk geldiği eksilir.",
      },
    ],
    quizPromptTr:
      "'Hiç tahmin etmiyorlardı' anlamını verip yardımcı fiili öznenin önüne çeken devrik açılışı tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Kusursuz! 'Little did + özne + V1' gazetecilik ve anlatı İngilizcesinin en etkili C1 kalıplarından biridir.",
    quizDistractorNoteTr:
      "Cümlenin en başındaki 'Little did' devrik bloğuna tıkla.",
  },
  {
    id: "xr-c1-08",
    level: "C1",
    structureLabelTr: "Ardışık Olay Devrik Yapısı (No sooner ... than)",
    domainTr: "Teknoloji & Siber Güvenlik",
    fullEn:
      "No sooner had the security patch gone live than automated bots began probing the updated login portal.",
    fullTr:
      "Güvenlik yaması yayına girer girmez otomatik botlar güncellenmiş giriş portalını yoklamaya başladı.",
    simpleB1En:
      "As soon as the security patch went live, automated bots started testing the updated login portal.",
    simpleB1Tr:
      "Güvenlik yaması yayına girer girmez otomatik botlar güncellenmiş giriş portalını test etmeye başladı.",
    readingStrategyTr:
      "'No sooner had + özne + V3' anında gerçekleşen ilk olayı, 'than + Past Simple' ise saniyeler sonra patlayan ikinci olayı bağlar.",
    segments: [
      {
        id: "s1",
        text: "No sooner had",
        role: "inversion",
        layer: 2,
        roleTitleTr: "Devrik Past Perfect Açılışı",
        explanationTr:
          "'No sooner' başa gelince 'had' öznenin önüne geçer; 'henüz bitmişti ki' gerilimi verir.",
        ifRemovedTr: "Anlık ardışıklık vurgusu kaybolur.",
      },
      {
        id: "s2",
        text: "the security patch gone live",
        role: "clause",
        layer: 2,
        roleTitleTr: "1. Olay (Özne + V3)",
        explanationTr: "Önce tamamlanan olay (go live → gone live).",
        ifRemovedTr: "Tetikleyici ilk olay silinir.",
      },
      {
        id: "s3",
        text: "than",
        role: "connector",
        layer: 2,
        roleTitleTr: "Zorunlu Eş Bağlaç ('than')",
        explanationTr:
          "'sooner' karşılaştırma derecesi taşıdığı için devamı asla 'when' değil daima 'than' olur.",
        ifRemovedTr: "İki olay arasındaki köprü kırılır.",
      },
      {
        id: "s4",
        text: "automated bots",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "İkinci olayı başlatan aktör.",
        ifRemovedTr: "Saldırıyı kimin yaptığı kaybolur.",
      },
      {
        id: "s5",
        text: "began probing",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem (Past Simple)",
        explanationTr: "Anında devreye giren ikinci eylem.",
        ifRemovedTr: "Cümlenin sonucu düşer.",
      },
      {
        id: "s6",
        text: "the updated login portal.",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Hedef alınan sistem noktası.",
        ifRemovedTr: "Nerenin yoklandığı belirsizleşir.",
      },
    ],
    quizPromptTr:
      "'No sooner' ile ayrılmaz çift oluşturan ve asla 'when' ile değiştirilemeyen bağlacı tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Aynen öyle! 'No sooner ... than' ve 'Hardly / Scarcely ... when' ayrımı C1 sınav ve yazımında altın kuraldır.",
    quizDistractorNoteTr:
      "İki olayı birleştiren tek kelimelik 'than' köprüsüne tıkla.",
  },
  {
    id: "xr-c1-09",
    level: "C1",
    structureLabelTr: "Vurgu Odaklı Devrik Sonuç (So + Sıfat + be + that)",
    domainTr: "Ulaşım & Altyapı",
    fullEn:
      "So severe was the winter ice storm that three regional airports suspended all departures until sunrise.",
    fullTr:
      "Kış buz fırtınası o kadar şiddetliydi ki üç bölgesel havalimanı gün doğumuna kadar tüm kalkışları askıya aldı.",
    simpleB1En:
      "The winter ice storm was so severe that three regional airports canceled all flights until morning.",
    simpleB1Tr:
      "Kış buz fırtınası o kadar şiddetliydi ki üç bölgesel havalimanı sabaha kadar tüm uçuşları iptal etti.",
    readingStrategyTr:
      "'So + sıfat' başa çekildiğinde 'be' fiili öznenin önüne geçer ('So severe was the storm') ve 'that' sonuç cümlesine köprü kurar.",
    segments: [
      {
        id: "s1",
        text: "So severe was",
        role: "inversion",
        layer: 2,
        roleTitleTr: "Sıfat Başı Devrik Vurgu",
        explanationTr:
          "Sıfatı ('severe') en başa alıp şiddeti okurun yüzüne çarpan yüksek düzey gazetecilik kalıbı.",
        ifRemovedTr: "Neden-sonuç yoğunluğu ve üslup gücü düşer.",
      },
      {
        id: "s2",
        text: "the winter ice storm",
        role: "clause",
        layer: 2,
        roleTitleTr: "Devrik Özne",
        explanationTr: "Şiddeti vurgulanan doğa olayı.",
        ifRemovedTr: "Neyin şiddetli olduğu kaybolur.",
      },
      {
        id: "s3",
        text: "that",
        role: "connector",
        layer: 2,
        roleTitleTr: "Sonuç Köprüsü ('so ... that')",
        explanationTr: "Sebebin doğurduğu somut sonucu bağlar.",
        ifRemovedTr: "Sonuç cümlesi havada kalır.",
      },
      {
        id: "s4",
        text: "three regional airports",
        role: "subject",
        layer: 1,
        roleTitleTr: "Sonuç Öznesi",
        explanationTr: "Önlem alan kurumlar.",
        ifRemovedTr: "Özne silinir.",
      },
      {
        id: "s5",
        text: "suspended",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Alınan acil karar ('askıya aldı').",
        ifRemovedTr: "Yargı kaybolur.",
      },
      {
        id: "s6",
        text: "all departures",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Durdurulan uçuşlar.",
        ifRemovedTr: "Neyin durdurulduğu eksilir.",
      },
      {
        id: "s7",
        text: "until sunrise.",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Süre Sınırı",
        explanationTr: "Askıya almanın bitiş zamanını belirtir.",
        ifRemovedTr: "Süre ayrıntısı çıkar, çekirdek korunur.",
      },
    ],
    quizPromptTr:
      "'The storm was so severe' düz sırasını yüksek üsluba çeviren devrik açılış bloğunu tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Mükemmel! 'So + sıfat + be + özne + that...' kalıbı C1 makale ve raporlarında etkiyi katlar.",
    quizDistractorNoteTr:
      "'So severe was' şeklinde sıfatı ve fiili öne alan devrik bloğa tıkla.",
  },
  {
    id: "xr-c2-07",
    level: "C2",
    structureLabelTr: "Edat Öbeği + Olumsuz Devrik Sentezi",
    domainTr: "Kurumsal Strateji",
    fullEn:
      "Amid persistent supply delays and growing investor skepticism, not only did the retailer cut its annual forecast, but it also overhauled its executive team.",
    fullTr:
      "Süregelen tedarik gecikmeleri ve artan yatırımcı kuşkuculuğu ortasında perakende devi, yalnızca yıllık tahminini düşürmekle kalmadı, aynı zamanda üst yönetimini de baştan aşağı yeniledi.",
    simpleB1En:
      "Because of supply delays and skeptical investors, the retailer cut its yearly forecast and changed its leadership team.",
    simpleB1Tr:
      "Tedarik gecikmeleri ve kuşkulu yatırımcılar yüzünden şirket yıllık tahminini düşürdü ve yönetim ekibini değiştirdi.",
    readingStrategyTr:
      "'Amid...' edat öbeği kriz atmosferini tek nefeste kurar; ardından 'not only did ... but it also ...' devrik yapısı ikili aksiyonu yüksek tempoyla patlatır.",
    segments: [
      {
        id: "s1",
        text: "Amid persistent supply delays",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Bağlam Edat Öbeği ('Amid...')",
        explanationTr: "C2 gazetecilik dilinde dışsal baskı ortamını fiilsiz tek öbekte kurar.",
        ifRemovedTr: "Tedarik krizi arka planı çıkar.",
      },
      {
        id: "s2",
        text: "and growing investor skepticism,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Paralel İsim Öbeği",
        explanationTr: "Eşzamanlı finansal baskıyı ilk edat öbeğine paralel bağlar.",
        ifRemovedTr: "Yatırımcı baskısı eksilir.",
      },
      {
        id: "s3",
        text: "not only did",
        role: "inversion",
        layer: 2,
        roleTitleTr: "Olumsuz Devrik Açılış",
        explanationTr: "'Not only' başa geldiği için 'did' yardımcı fiili öznenin önüne alınır.",
        ifRemovedTr: "İkili vurgu dengesi bozulur.",
      },
      {
        id: "s4",
        text: "the retailer",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Tüm cümlenin ortak öznesi.",
        ifRemovedTr: "Cümle öznesiz kalır.",
      },
      {
        id: "s5",
        text: "cut its annual forecast,",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "1. Ana Eylem (Yalın V1)",
        explanationTr: "'did' geçmiş zamanı taşıdığı için 'cut' yalın kalır.",
        ifRemovedTr: "İlk büyük hamle kaybolur.",
      },
      {
        id: "s6",
        text: "but it also overhauled its executive team.",
        role: "object",
        layer: 2,
        roleTitleTr: "2. Doruk Eylem ('but ... also')",
        explanationTr: "İkinci yarı artık devrik değildir; normal 'özne + V2' sırasıyla zirveye çıkar.",
        ifRemovedTr: "Yönetim değişikliği düşer.",
      },
    ],
    quizPromptTr:
      "Bağlam girişinden sonra ilk ana cümleyi devrik yapan bloğa tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Şahane! C2 gazetecilik sentezini çözdün: ilk yarı 'not only did + özne + V1' ile devrik, 'but it also...' kısmı düz sıra.",
    quizDistractorNoteTr:
      "İkinci virgülden hemen sonra yardımcı fiili öne alan 'not only did' bloğuna tıkla.",
  },
  {
    id: "xr-c2-08",
    level: "C2",
    structureLabelTr: "Devrik 1st Conditional (Should + Özne + V1)",
    domainTr: "Sözleşme & Hukuk",
    fullEn:
      "Should any unexpected dispute arise during the lease term, both parties agree to pursue binding mediation before litigation.",
    fullTr:
      "Kira süresi boyunca beklenmedik bir uyuşmazlık doğacak olursa, her iki taraf da dava açmadan önce bağlayıcı arabuluculuğa başvurmayı kabul eder.",
    simpleB1En:
      "If any unexpected problem happens during the lease, both sides agree to try mediation before going to court.",
    simpleB1Tr:
      "Kira süresince beklenmedik bir sorun çıkarsa her iki taraf da mahkemeden önce arabuluculuk denemeyi kabul eder.",
    readingStrategyTr:
      "Resmî metinlerde cümle başındaki 'Should + özne + yalın fiil' bir soru değil, 'If ... should happen' (olası bir durumda) koşulunun 'if' olmadan devrik kurulmuş hâlidir.",
    segments: [
      {
        id: "s1",
        text: "Should any unexpected dispute arise",
        role: "inversion",
        layer: 2,
        roleTitleTr: "Devrik Koşul ('If' olmadan 'Should')",
        explanationTr:
          "'If any unexpected dispute should arise' yerine 'Should' başa alınır; hukuk ve iş İngilizcesinin en klasik C2 kalıbıdır.",
        ifRemovedTr: "Koşul çerçevesi kaybolur.",
      },
      {
        id: "s2",
        text: "during the lease term,",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Süre Sınırlayıcı",
        explanationTr: "Maddenin geçerli olduğu zaman aralığını netleştirir.",
        ifRemovedTr: "Kapsam dönemi eksilir.",
      },
      {
        id: "s3",
        text: "both parties",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Sözleşmedeki iki taraf.",
        ifRemovedTr: "Yükümlü taraflar kaybolur.",
      },
      {
        id: "s4",
        text: "agree to pursue",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Bağlayıcı taahhüdü veren ana fiil yapısı.",
        ifRemovedTr: "Hukuki yükümlülük silinir.",
      },
      {
        id: "s5",
        text: "binding mediation",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Başvurulacak çözüm yolu.",
        ifRemovedTr: "Çözüm yöntemi eksilir.",
      },
      {
        id: "s6",
        text: "before litigation.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Öncelik Sınırı",
        explanationTr: "Dava yolundan önceki zorunlu adımı vurgular.",
        ifRemovedTr: "Dava öncesi şartı düşer.",
      },
    ],
    quizPromptTr:
      "Soru işareti olmadığı hâlde 'If' kelimesini kaldırıp koşulu devrik kuran bloğa tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Harika! 'Should + özne + V1' sözleşmelerde, iş e-postalarında ve akademik metinlerde en sık karşılaşacağın resmî koşul kalıbıdır.",
    quizDistractorNoteTr:
      "Cümlenin başında 'Should' ile koşul başlatan devrik bloğa tıkla.",
  },
  {
    id: "xr-c2-09",
    level: "C2",
    structureLabelTr: "Akademik İsimleştirme + Zıtlık + Devrik Nadirlik",
    domainTr: "Sosyoloji & Demografi",
    fullEn:
      "Having tracked metropolitan migration over the past decade, demographers concluded that seldom had midsize cities absorbed talent at such a brisk pace.",
    fullTr:
      "Son on yıldaki metropol göçünü izleyen demografi uzmanları, orta ölçekli şehirlerin nadiren bu kadar hızlı bir tempoda yetenek çektiği sonucuna vardı.",
    simpleB1En:
      "After studying city migration for ten years, researchers concluded that midsize cities rarely attracted skilled workers so fast.",
    simpleB1Tr:
      "On yıl boyunca şehir göçünü inceledikten sonra araştırmacılar, orta ölçekli şehirlerin nadiren bu kadar hızlı nitelikli çalışan çektiği sonucuna vardı.",
    readingStrategyTr:
      "Girişteki 'Having tracked...' tamamlanan araştırmayı verir; 'that' içinde bile 'seldom had...' devrik yapısı kullanılarak bulgunun olağanüstülüğü vurgulanır.",
    segments: [
      {
        id: "s1",
        text: "Having tracked metropolitan migration over the past decade,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Perfect Participle Araştırma Girişi",
        explanationTr:
          "10 yıllık veri toplamanın sonuçtan önce tamamlandığını tek akıcı blokta özetler.",
        ifRemovedTr: "Araştırmanın kapsamı ve süresi çıkar.",
      },
      {
        id: "s2",
        text: "demographers",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Sonuca varan uzmanlar.",
        ifRemovedTr: "Özne kaybolur.",
      },
      {
        id: "s3",
        text: "concluded",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Akademik bulguyu aktaran ana fiil.",
        ifRemovedTr: "Ana yargı düşer.",
      },
      {
        id: "s4",
        text: "that seldom had",
        role: "inversion",
        layer: 2,
        roleTitleTr: "Yan Cümle İçi Devrik Yapı",
        explanationTr:
          "'that' bağlacından sonra bile 'seldom' öne alınıp 'had' öznenin önüne çekilebilir — üst düzey C2 üslubu.",
        ifRemovedTr: "Nadirlik vurgusu ve devrik yapı silinir.",
      },
      {
        id: "s5",
        text: "midsize cities absorbed talent",
        role: "object",
        layer: 1,
        roleTitleTr: "Gömülü Bulgu Çekirdeği",
        explanationTr: "Orta ölçekli şehirlerin nitelikli çalışan çekmesi.",
        ifRemovedTr: "Araştırmanın ana bulgusu kaybolur.",
      },
      {
        id: "s6",
        text: "at such a brisk pace.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Hız Niteleyicisi",
        explanationTr: "Hareketin olağanüstü temposunu belirtir.",
        ifRemovedTr: "Tempo vurgusu eksilir.",
      },
    ],
    quizPromptTr:
      "'that' yan cümlesinin İÇİNDE bile devrik yapı kuran nadirlik bloğunu tıkla.",
    quizTargetSegmentId: "s4",
    quizSuccessTr:
      "Muhteşem! C2 metinlerde 'seldom / rarely / never' yan cümle içinde de ('that seldom had...') devrik yapı tetikleyebilir.",
    quizDistractorNoteTr:
      "'that seldom had' şeklinde yardımcı fiili öznenin önüne çeken bloğa tıkla.",
  },
  // ── T-27 İLERİ MİMARİ ÇEŞİTLİLİK GENİŞLEMESİ (+8 → 36 · 12 B2 / 12 C1 / 12 C2) ──
  {
    id: "xr-b2-11",
    level: "B2",
    structureLabelTr: "What-Cleft Vurgusu (What ... was ...)",
    domainTr: "Ulaşım & Kent Yaşamı",
    fullEn:
      "What ultimately persuaded commuters to switch after years of frustrating delays was the reliability of five-minute departures during morning rush hour.",
    fullTr:
      "Yıllar süren sinir bozucu gecikmelerin ardından işe gidip gelenleri geçiş yapmaya nihayet ikna eden şey, sabah yoğun saatlerde beş dakikada bir kalkışların güvenilirliğiydi.",
    simpleB1En:
      "Reliable five-minute departures during morning rush hour finally convinced commuters to switch.",
    simpleB1Tr:
      "Sabah yoğun saatlerde güvenilir beş dakikalık kalkışlar sonunda yolcuları geçiş yapmaya ikna etti.",
    readingStrategyTr:
      "'What + tam öbek' koskoca bir tekil özne gibi davranır; ne kadar uzarsa uzasın sonunda tek bir 'was' ana fiiliyle asıl odak noktasına bağlanır.",
    segments: [
      {
        id: "s1",
        text: "What ultimately persuaded commuters to switch",
        role: "cleft",
        layer: 1,
        roleTitleTr: "What-Cleft Özne Bloğu",
        explanationTr:
          "'Yolcuları geçiş yapmaya nihayet ikna eden şey...' anlamında merak uyandıran tekil odak öznesi.",
        ifRemovedTr: "Cleft vurgu çerçevesi ve özne çöker.",
      },
      {
        id: "s2",
        text: "after years of frustrating delays",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Arka Plan Zaman Öbeği",
        explanationTr: "Önceki güvensizliği hatırlatarak ikna sürecinin zorluğunu vurgular.",
        ifRemovedTr: "Geçmiş gecikme hikâyesi çıkar ama ana cümle sapasağlam kalır.",
      },
      {
        id: "s3",
        text: "was",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Tekil Ana Yüklem",
        explanationTr:
          "İçeride 'commuters' ve 'years' çoğul olsa bile 'What...' bloğu tekil sayıldığı için fiil 'was' olur.",
        ifRemovedTr: "Özne ile vurgulanan neden arasındaki bağ kopar.",
      },
      {
        id: "s4",
        text: "the reliability of five-minute departures",
        role: "object",
        layer: 1,
        roleTitleTr: "Vurgulanan Asıl Neden",
        explanationTr: "Cümlenin bütün ağırlığını taşıyan yanıt bloğu.",
        ifRemovedTr: "İkna eden asıl sebep kaybolur.",
      },
      {
        id: "s5",
        text: "during morning rush hour.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Çerçevesi",
        explanationTr: "Güvenilirliğin en kritik olduğu saat dilimini daraltır.",
        ifRemovedTr: "Zaman detayı çıkar, ana fikir korunur.",
      },
    ],
    quizPromptTr:
      "İçindeki çoğul kelimelere rağmen bütün 'What...' bloğunu tekil bağlayan ANA YÜKLEMİ tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Keskin göz! 'What ...' öznesi tekil olduğu için aradaki çoğul isimlerden etkilenmeden 'was' alır.",
    quizDistractorNoteTr:
      "'persuaded' yan bloğun içindedir; iki yarıyı birbirine bağlayan kısa tekil 'be' fiiline tıkla.",
  },
  {
    id: "xr-b2-12",
    level: "B2",
    structureLabelTr: "Edilgen Beklenti + Sahiplik Ara Bloğu (is expected to)",
    domainTr: "Altyapı & Mühendislik",
    fullEn:
      "The coastal rail corridor, whose bridges have weathered five decades of salt air, is widely expected to require major reinforcement before next winter.",
    fullTr:
      "Köprüleri elli yıllık tuzlu havaya dayanmış olan kıyı demiryolu koridorunun gelecek kıştan önce kapsamlı bir güçlendirmeye ihtiyaç duyması yaygın biçimde bekleniyor.",
    simpleB1En:
      "Experts expect the coastal rail line to need major repairs before next winter.",
    simpleB1Tr:
      "Uzmanlar kıyı demiryolu hattının gelecek kıştan önce büyük onarıma ihtiyaç duymasını bekliyor.",
    readingStrategyTr:
      "İki virgül arasındaki 'whose...' bloğunu atla; 'The coastal rail corridor is widely expected to require...' ana omurgası anında netleşir.",
    segments: [
      {
        id: "s1",
        text: "The coastal rail corridor,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Hakkında beklenti bildirilen tekil altyapı öznesi.",
        ifRemovedTr: "Neyin güçlendirileceği kaybolur.",
      },
      {
        id: "s2",
        text: "whose bridges have weathered five decades of salt air,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Sahiplik Ara Cümleciği ('whose')",
        explanationTr:
          "'weather' fiil olarak 'zorlu koşullara dayanmak' demektir; güçlendirme ihtiyacının fiziksel geçmişini verir.",
        ifRemovedTr: "50 yıllık yıpranma geçmişi gider, ana haber cümlesi tertemiz kalır.",
      },
      {
        id: "s3",
        text: "is widely expected to require",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Edilgen Raporlama Yüklemi",
        explanationTr:
          "'People widely expect the corridor to require...' yerine haber dilinde çok sık kullanılan edilgen yapı.",
        ifRemovedTr: "Cümle yüklemsiz kalır.",
      },
      {
        id: "s4",
        text: "major reinforcement",
        role: "object",
        layer: 1,
        roleTitleTr: "Nesne",
        explanationTr: "Gereken mühendislik müdahalesi.",
        ifRemovedTr: "Neye ihtiyaç duyulduğu belirsizleşir.",
      },
      {
        id: "s5",
        text: "before next winter.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Son Tarih Zarfı",
        explanationTr: "Aciliyet sınırını belirler.",
        ifRemovedTr: "Zaman sınırı çıkar.",
      },
    ],
    quizPromptTr:
      "Haber dilinde 'insanlar bekliyor' demek yerine özneyi başa taşıyan EDİLGEN RAPORLAMA yüklemini tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Harika! 'is widely expected to + V1' gazetecilikte ve kurumsal raporlarda en doğal edilgen beklenti kalıbıdır.",
    quizDistractorNoteTr:
      "'have weathered' iki virgül arasındaki ara cümleciğin fiilidir; ikinci virgülden sonraki edilgen ana yükleme tıkla.",
  },
  {
    id: "xr-c1-10",
    level: "C1",
    structureLabelTr: "Devrik 1st Conditional (Should + Özne + V1)",
    domainTr: "Kamu Politikası & Sağlık",
    fullEn:
      "Should the municipal bond measure pass in November, regional hospitals will expand emergency trauma capacity across three rural counties.",
    fullTr:
      "Belediye tahvili tasarısı kasım ayında kabul edilirse, bölge hastaneleri üç kırsal ilçede acil travma kapasitesini genişletecek.",
    simpleB1En:
      "If the bond measure passes in November, regional hospitals will expand emergency care.",
    simpleB1Tr:
      "Tahvil tasarısı kasım ayında geçerse bölge hastaneleri acil bakımı genişletecek.",
    readingStrategyTr:
      "Cümle başındaki 'Should' burada 'yapmalı' tavsiyesi DEĞİLDİR! 'If the measure should pass' koşulunun resmi devrik hâlidir ('olur da geçerse').",
    segments: [
      {
        id: "s1",
        text: "Should the municipal bond measure pass",
        role: "inversion",
        layer: 1,
        roleTitleTr: "Devrik Resmi Koşul ('Should' = If)",
        explanationTr:
          "'If' kelimesi düşüp 'Should' başa gelerek resmi politika tonu kurar; 'pass' yalın kalır.",
        ifRemovedTr: "Genişlemenin bağlı olduğu seçim koşulu kaybolur.",
      },
      {
        id: "s2",
        text: "in November,",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Seçim Zamanı",
        explanationTr: "Oylama ayını netleştirir.",
        ifRemovedTr: "Ay bilgisi eksilir, koşul ve sonuç sağlam kalır.",
      },
      {
        id: "s3",
        text: "regional hospitals",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Sonuç eylemini gerçekleştirecek kurumlar.",
        ifRemovedTr: "Ana özne düşer.",
      },
      {
        id: "s4",
        text: "will expand",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "Koşul gerçekleştiğinde devreye girecek kesin plan.",
        ifRemovedTr: "Ana yüklem kaybolur.",
      },
      {
        id: "s5",
        text: "emergency trauma capacity",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Büyütülecek kritik sağlık hizmeti.",
        ifRemovedTr: "Neyin genişletileceği kaybolur.",
      },
      {
        id: "s6",
        text: "across three rural counties.",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Coğrafi Kapsam",
        explanationTr: "Yatırımın hizmet vereceği kırsal bölge kapsamı.",
        ifRemovedTr: "Bölgesel ayrıntı çıkar, çekirdek karar tam kalır.",
      },
    ],
    quizPromptTr:
      "Tavsiye vermek yerine 'If...' koşulu kuran DEVRİK KOŞUL bloğunu tıkla.",
    quizTargetSegmentId: "s1",
    quizSuccessTr:
      "Süper! 'Should + özne + V1' hukuk, finans ve kamu politikasında 'If ... happens to' yerine en sık kullanılan C1 devrik yapıdır.",
    quizDistractorNoteTr:
      "Cümlenin tam başındaki 'Should ... pass' bloğuna tıkla.",
  },
  {
    id: "xr-c1-11",
    level: "C1",
    structureLabelTr: "Yer Öbeğiyle Tam Devrik Yapı (Beneath ... lies)",
    domainTr: "Finans & İş Analizi",
    fullEn:
      "Beneath the polished quarterly earnings report lies a quiet surge in customer cancellations that leadership has yet to address.",
    fullTr:
      "Cilalı çeyrek dönem kâr raporunun altında, yönetimin henüz ele almadığı sessiz bir müşteri iptali artışı yatıyor.",
    simpleB1En:
      "Under the good earnings report, there is a hidden rise in customer cancellations.",
    simpleB1Tr:
      "İyi kâr raporunun altında müşteri iptallerinde gizli bir artış var.",
    readingStrategyTr:
      "Yer bildiren edat öbeği ('Beneath ...') cümle başına gelince fiil ('lies') öznenin ('a quiet surge') ÖNÜNE geçer; 'report' özne değildir!",
    segments: [
      {
        id: "s1",
        text: "Beneath the polished quarterly earnings report",
        role: "modifier",
        layer: 1,
        roleTitleTr: "Başa Taşınmış Yer Öbeği",
        explanationTr:
          "Yüzeydeki parlak tabloyu sahneye koyar ve ardından gelen tam devrik yapıyı tetikler.",
        ifRemovedTr: "Devrik 'lies' yükleminin mekansal dayanağı bozulur.",
      },
      {
        id: "s2",
        text: "lies",
        role: "inversion",
        layer: 1,
        roleTitleTr: "Devrik Ana Yüklem",
        explanationTr:
          "Özne olan 'a quiet surge' tekil olduğu için 'lies' fiili özneden önce gelerek dramatik gerilim yaratır.",
        ifRemovedTr: "Cümle yargısız kalır.",
      },
      {
        id: "s3",
        text: "a quiet surge",
        role: "subject",
        layer: 1,
        roleTitleTr: "Sona Ertelenmiş Gerçek Özne",
        explanationTr:
          "'lies' fiilinin asıl öznesi burada ortaya çıkar; tekil olduğu için fiille tam uyumludur.",
        ifRemovedTr: "Raporun altında neyin yattığı kaybolur.",
      },
      {
        id: "s4",
        text: "in customer cancellations",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Konu Tamlayıcısı",
        explanationTr: "Artışın hangi metrikte yaşandığını somutlaştırır.",
        ifRemovedTr: "Artışın türü gizlenir.",
      },
      {
        id: "s5",
        text: "that leadership has yet to address.",
        role: "clause",
        layer: 3,
        roleTitleTr: "Relative Clause ('has yet to')",
        explanationTr:
          "'has yet to address' = 'henüz ele almadı' anlamına gelen zarif C1 kalıbı.",
        ifRemovedTr: "Yönetimin tepkisizliği eleştirisi çıkar, ana bulgu ayakta kalır.",
      },
    ],
    quizPromptTr:
      "Gerçek özneden ('a quiet surge') ÖNCE gelerek dramatik vurgu kuran DEVRİK ANA YÜKLEMİ tıkla.",
    quizTargetSegmentId: "s2",
    quizSuccessTr:
      "Harika tespit! Yer öbeği başa taşındığında (Beneath X lies Y) ana fiil öznenin önüne geçer.",
    quizDistractorNoteTr:
      "'report' edat öbeğinin nesnesidir; ondan hemen sonra gelen tek kelimelik devrik fiile tıkla.",
  },
  {
    id: "xr-c1-12",
    level: "C1",
    structureLabelTr: "Gecikmeli Devrik Yapı (Not until ... did ...)",
    domainTr: "Çevre & Gazetecilik",
    fullEn:
      "Not until the independent lab published its raw water telemetry in early October did county officials acknowledge that aging treatment filters had failed across two northern districts.",
    fullTr:
      "İlçe yetkilileri eskiyen arıtma filtrelerinin iki kuzey bölgesinde arızalandığını, ancak bağımsız laboratuvar ekim başında ham su verilerini yayımladıktan sonra kabul etti.",
    simpleB1En:
      "County officials did not admit the old filters failed until the lab published its data in October.",
    simpleB1Tr:
      "İlçe yetkilileri laboratuvar ekimde verileri yayımlayana kadar eski filtrelerin bozulduğunu kabul etmedi.",
    readingStrategyTr:
      "'Not until...' başa geldiğinde devrik yapı HEMEN gelmez! Yan cümle ('published ...') bittikten sonra ANA CÜMLEDE ('did county officials acknowledge') devreye girer.",
    segments: [
      {
        id: "s1",
        text: "Not until the independent lab published",
        role: "connector",
        layer: 1,
        roleTitleTr: "Gecikmeli Kırılma Açılışı ('Not until')",
        explanationTr:
          "'...olana kadar değil / ancak ... olduktan sonra' gerilimini başlatır ve ana cümleyi devrik yapmaya zorlar.",
        ifRemovedTr: "'did county officials' devrik yapısının nedeni ortadan kalkar.",
      },
      {
        id: "s2",
        text: "its raw water telemetry",
        role: "object",
        layer: 1,
        roleTitleTr: "Yan Cümle Nesnesi",
        explanationTr: "Resmi kabule zorlayan somut kanıt.",
        ifRemovedTr: "'published' fiili nesnesiz kalır.",
      },
      {
        id: "s3",
        text: "in early October",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Zaman Zarfı",
        explanationTr: "Yayının takvim zamanlamasını ekler.",
        ifRemovedTr: "Tarih ayrıntısı çıkar, kırılma ilişkisi sağlam kalır.",
      },
      {
        id: "s4",
        text: "did county officials acknowledge",
        role: "inversion",
        layer: 1,
        roleTitleTr: "Devrik Ana Yüklem + Özne",
        explanationTr:
          "'Not until...' etkisi tam burada patlar: 'county officials acknowledged' yerine 'did county officials acknowledge'!",
        ifRemovedTr: "Ana özne ve ana fiil kaybolur.",
      },
      {
        id: "s5",
        text: "that aging treatment filters had failed",
        role: "clause",
        layer: 1,
        roleTitleTr: "İtiraf Edilen Gerçek (Past Perfect)",
        explanationTr: "Arızanın kabul edilmeden çok önce yaşandığını 'had failed' ile vurgular.",
        ifRemovedTr: "Neyi kabul ettikleri kaybolur.",
      },
      {
        id: "s6",
        text: "across two northern districts.",
        role: "modifier",
        layer: 3,
        roleTitleTr: "Etkilenen Alan",
        explanationTr: "Arızanın coğrafi ölçeğini ekler.",
        ifRemovedTr: "Bölge detayı düşer, çekirdek haber korunur.",
      },
    ],
    quizPromptTr:
      "'Not until...' yan cümlesi bittikten sonra yardımcı fiilin öznenin önüne geçtiği DEVRİK ANA YÜKLEMİ tıkla.",
    quizTargetSegmentId: "s4",
    quizSuccessTr:
      "Mükemmel! 'Not until + yan cümle + did/had + özne + fiil' C1 sınavlarının ve araştırmacı gazeteciliğin gözdesidir.",
    quizDistractorNoteTr:
      "Devrik yapı 'published' üzerinde değil, ana cümle başlarken ('did county officials acknowledge') gerçekleşir.",
  },
  {
    id: "xr-c2-10",
    level: "C2",
    structureLabelTr: "Sıfat Ara Bloğu + Mandative Subjunctive",
    domainTr: "Hukuk & Yargı",
    fullEn:
      "The appellate panel, mindful of how lower courts might stretch the ruling, insisted that the agency narrow its subpoena before seeking archived records.",
    fullTr:
      "Alt mahkemelerin kararı nasıl esnetebileceğinin bilincinde olan temyiz heyeti, kurumun arşiv kayıtlarını talep etmeden önce celbini daraltmasında ısrar etti.",
    simpleB1En:
      "The appeals court insisted that the agency make its request narrower before asking for old records.",
    simpleB1Tr:
      "Temyiz mahkemesi, kurumun eski kayıtları istemeden önce talebini daraltmasında ısrar etti.",
    readingStrategyTr:
      "İki C2 işaretini aynı anda gör: (1) İki virgül arasındaki 'mindful of...' sıfat ara bloğu, (2) 'insisted that + the agency + narrow' (-s almayan yalın Subjunctive fiil!).",
    segments: [
      {
        id: "s1",
        text: "The appellate panel,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Temyiz yargıçları heyeti.",
        ifRemovedTr: "Kararı kimin verdiği kaybolur.",
      },
      {
        id: "s2",
        text: "mindful of how lower courts might stretch the ruling,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Sıfat Temelli Ara Blok ('mindful of')",
        explanationTr:
          "'Because it was mindful of...' gerekçesini iki virgül arasında zarifçe sıkıştırır.",
        ifRemovedTr: "Emsal kaygısı çıkar ama ana hüküm kusursuz kalır.",
      },
      {
        id: "s3",
        text: "insisted",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Subjunctive Tetikleyen Ana Fiil",
        explanationTr: "'insist / demand / recommend that...' ardından yalın fiil (V1) ister.",
        ifRemovedTr: "Ana yargı kaybolur.",
      },
      {
        id: "s4",
        text: "that the agency narrow its subpoena",
        role: "clause",
        layer: 1,
        roleTitleTr: "Mandative Subjunctive ('narrow')",
        explanationTr:
          "Tekil 'the agency' öznesine rağmen 'narrows' veya 'narrowed' değil yalın 'narrow' kullanılır!",
        ifRemovedTr: "Heyetin ne talep ettiği kaybolur.",
      },
      {
        id: "s5",
        text: "before seeking archived records.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Ön Koşul Zaman Öbeği",
        explanationTr: "Daraltmanın hangi adımdan önce yapılması gerektiğini kilitler.",
        ifRemovedTr: "Zaman sırası eksilir.",
      },
    ],
    quizPromptTr:
      "Tekil 'the agency' öznesine rağmen geçmiş zaman veya '-s' almayan SUBJUNCTIVE bloğunu tıkla.",
    quizTargetSegmentId: "s4",
    quizSuccessTr:
      "C2 hukuki ustalık! Amerikan hukuk ve iş dilinde 'insisted that the agency narrow' yalın Subjunctive standarttır.",
    quizDistractorNoteTr:
      "'insisted' fiilinden hemen sonra gelen ve içinde yalın 'narrow' fiili geçen 'that...' bloğuna tıkla.",
  },
  {
    id: "xr-c2-11",
    level: "C2",
    structureLabelTr: "Çift Orantılı Yapı (The more ..., the less ...)",
    domainTr: "Medya & Teknoloji",
    fullEn:
      "The more aggressively platforms optimize feeds for instant outrage, the less patience readers retain for nuanced reporting that resists easy slogans.",
    fullTr:
      "Platformlar akışları anlık öfke için ne kadar agresif biçimde optimize ederse, okurların kolay sloganlara direnen nüanslı haberciliğe sabrı o kadar azalıyor.",
    simpleB1En:
      "When platforms push outrage harder, readers have less patience for careful news.",
    simpleB1Tr:
      "Platformlar öfkeyi daha çok öne çıkardıkça okurların özenli haberlere sabrı azalıyor.",
    readingStrategyTr:
      "'The + karşılaştırma ..., the + karşılaştırma ...' iki paralel yarıdan oluşur; ilk yarı yükseldikçe ikinci yarının nasıl tepki verdiğini anında ölç.",
    segments: [
      {
        id: "s1",
        text: "The more aggressively platforms optimize feeds",
        role: "connector",
        layer: 1,
        roleTitleTr: "1. Orantı Kutbu ('The more...')",
        explanationTr: "Neden tarafındaki artışı kuran paralel giriş.",
        ifRemovedTr: "Orantılı neden-sonuç dengesi bozulur.",
      },
      {
        id: "s2",
        text: "for instant outrage,",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Amaç Tamlayıcısı",
        explanationTr: "Algoritmik optimizasyonun hedefini sert biçimde adlandırır.",
        ifRemovedTr: "Optimizasyonun hedefi gizlenir ama ana orantı yürür.",
      },
      {
        id: "s3",
        text: "the less patience readers retain",
        role: "subject",
        layer: 1,
        roleTitleTr: "2. Orantı Kutbu ('the less...')",
        explanationTr: "Öne çekilmiş nesne ('the less patience') + özne ('readers') + ana fiil ('retain').",
        ifRemovedTr: "Sonuç yarısı kaybolur.",
      },
      {
        id: "s4",
        text: "for nuanced reporting",
        role: "object",
        layer: 1,
        roleTitleTr: "Edat Nesnesi",
        explanationTr: "Sabrın tükendiği alan: derinlikli habercilik.",
        ifRemovedTr: "Neye sabır kalmadığı belirsizleşir.",
      },
      {
        id: "s5",
        text: "that resists easy slogans.",
        role: "clause",
        layer: 3,
        roleTitleTr: "Niteleyici Relative Clause",
        explanationTr: "Nüanslı haberciliğin neden algoritmalarla çatıştığını derinleştirir.",
        ifRemovedTr: "Tanım detayı çıkar, ana denge tam kalır.",
      },
    ],
    quizPromptTr:
      "İlk yarıdaki artışın okurlar üzerindeki azalan sonucunu kuran İKİNCİ ORANTI KUTBUNU tıkla.",
    quizTargetSegmentId: "s3",
    quizSuccessTr:
      "Harika! 'The more ..., the less ...' deneme ve köşe yazılarında karmaşık sistem etkileşimlerini tek nefeste kurar.",
    quizDistractorNoteTr:
      "Virgülden hemen sonra 'the less...' ile başlayan sonuç bloğuna tıkla.",
  },
  {
    id: "xr-c2-12",
    level: "C2",
    structureLabelTr: "Lest + Yalın Subjunctive Ara Bloğu",
    domainTr: "Diplomasi & Uluslararası İlişkiler",
    fullEn:
      "The treaty negotiators, anxious lest a vague enforcement clause unravel years of quiet diplomacy, inserted binding verification timelines into the final annex.",
    fullTr:
      "Muğlak bir yaptırım maddesinin yıllar süren sessiz diplomasiyi boşa çıkarmasından endişe eden antlaşma müzakerecileri, nihai eke bağlayıcı doğrulama takvimleri yerleştirdi.",
    simpleB1En:
      "Worried that a weak rule could ruin years of talks, the negotiators added strict check dates to the final document.",
    simpleB1Tr:
      "Zayıf bir kuralın yıllarca süren görüşmeleri bozmasından endişelenen müzakereciler son belgeye kesin kontrol tarihleri ekledi.",
    readingStrategyTr:
      "'lest' = 'in case / for fear that' (...olmasın diye / ...korkusuyla) ve arkasından ASLA '-s' almayan yalın Subjunctive fiil ('unravel') getirir!",
    segments: [
      {
        id: "s1",
        text: "The treaty negotiators,",
        role: "subject",
        layer: 1,
        roleTitleTr: "Ana Özne",
        explanationTr: "Nihai hamleyi yapan diplomatik heyet.",
        ifRemovedTr: "Eylemin öznesi kaybolur.",
      },
      {
        id: "s2",
        text: "anxious lest a vague enforcement clause unravel years of quiet diplomacy,",
        role: "clause",
        layer: 3,
        roleTitleTr: "Lest + Subjunctive Ara Bloğu",
        explanationTr:
          "'lest' kendi içinde olumsuz korku taşır ve tekil 'clause' öznesine rağmen 'unravels' değil yalın 'unravel' ister.",
        ifRemovedTr: "Diplomatik kaygı çıkar, 'The treaty negotiators inserted...' kusursuz kalır.",
      },
      {
        id: "s3",
        text: "inserted",
        role: "main-verb",
        layer: 1,
        roleTitleTr: "Ana Yüklem",
        explanationTr: "12 kelimelik ara bloğun ardından gelen tek çekimli ana fiil.",
        ifRemovedTr: "Cümle yargısız kalır.",
      },
      {
        id: "s4",
        text: "binding verification timelines",
        role: "object",
        layer: 1,
        roleTitleTr: "Ana Nesne",
        explanationTr: "Antlaşmayı kilitleyen somut güvence.",
        ifRemovedTr: "Ne eklendiği kaybolur.",
      },
      {
        id: "s5",
        text: "into the final annex.",
        role: "modifier",
        layer: 2,
        roleTitleTr: "Hedef Yer Öbeği",
        explanationTr: "Maddenin belgedeki tam konumunu belirtir.",
        ifRemovedTr: "Belge bölümü çıkar.",
      },
    ],
    quizPromptTr:
      "‘...olmasın diye’ anlamıyla yalın fiil ('unravel') tetikleyen LEST ara bloğunu tıkla.",
    quizTargetSegmentId: "s2",
    quizSuccessTr:
      "C2 zirve! 'lest + subject + V1 (unravel)' üst düzey edebi, hukuki ve diplomatik İngilizcenin en seçkin yapılarındandır.",
    quizDistractorNoteTr:
      "İki virgül arasında 'anxious lest...' ile başlayan korku/tedbir bloğuna tıkla.",
  },
];

export interface XrayQuizEvaluation {
  correct: boolean;
  clickedSegment: XraySegment;
  targetSegment: XraySegment;
  feedbackTr: string;
}

/**
 * Seçili basitleştirme katmanına göre cümleyi temiz noktalama ile yeniden kurar.
 */
export function reconstructXraySentence(
  item: XraySentenceItem,
  maxLayer: 1 | 2 | 3 = 3
): string {
  if (maxLayer === 3) {
    return item.fullEn;
  }

  const activeIndices: number[] = [];
  item.segments.forEach((seg, idx) => {
    if (seg.layer <= maxLayer) activeIndices.push(idx);
  });
  if (activeIndices.length === 0) return item.fullEn;

  const pieces: string[] = [];
  for (let k = 0; k < activeIndices.length; k++) {
    const idx = activeIndices[k];
    const seg = item.segments[idx];
    let chunk = seg.text.trim();

    // Önceki segment "not X," gibi gizli bir kontrastsa baştaki yalnız "but " bağlacını temizle
    if (k > 0) {
      const prevOrigIdx = activeIndices[k - 1];
      const hasHiddenBetween = idx - prevOrigIdx > 1;
      if (hasHiddenBetween && /^but\s+/i.test(chunk)) {
        const hiddenSlice = item.segments.slice(prevOrigIdx + 1, idx);
        if (hiddenSlice.some((h) => /^not\s+/i.test(h.text.trim()))) {
          chunk = chunk.replace(/^but\s+/i, "");
        }
      }
    }

    // Bir sonraki aktif segment arada gizli parça bırakarak geliyorsa:
    if (k < activeIndices.length - 1) {
      const nextOrigIdx = activeIndices[k + 1];
      const nextSeg = item.segments[nextOrigIdx];
      const hiddenBetween = item.segments.slice(idx + 1, nextOrigIdx);

      if (hiddenBetween.length > 0) {
        const lastHidden = hiddenBetween[hiddenBetween.length - 1];
        const hiddenEndedWithComma = lastHidden.text.trim().endsWith(",");

        // Özne ile ana fiil arasına giren ara blok gizlendiyse özne sonundaki yalnız virgülü sil
        if (
          chunk.endsWith(",") &&
          seg.role === "subject" &&
          nextSeg.role === "main-verb"
        ) {
          chunk = chunk.replace(/,+$/, "");
        } else if (
          hiddenEndedWithComma &&
          !chunk.endsWith(",") &&
          seg.role !== "subject" &&
          seg.role !== "cleft" &&
          nextSeg.role === "subject"
        ) {
          // Ön koşul / devrik giriş cümlesi ('Had ... the discrepancy, the board...') virgülünü koru
          chunk = `${chunk},`;
        }
      }
    }

    // Cleft içinde "the lack of clear examples," + "that confused" gibi gereksiz tek virgülü temizle
    if (
      k < activeIndices.length - 1 &&
      chunk.endsWith(",") &&
      /^that\s+/i.test(item.segments[activeIndices[k + 1]].text.trim()) &&
      item.segments.some((s) => s.role === "cleft" && s.layer <= maxLayer)
    ) {
      chunk = chunk.replace(/,+$/, "");
    }

    pieces.push(chunk);
  }

  let text = pieces
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/,\s*,+/g, ",")
    .trim();

  text = text.replace(/,+\s*$/, "");
  if (!/[.!?]$/.test(text)) {
    text = `${text}.`;
  }
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function evaluateXraySelection(
  item: XraySentenceItem,
  clickedSegmentId: string
): XrayQuizEvaluation {
  const clicked =
    item.segments.find((s) => s.id === clickedSegmentId) ?? item.segments[0];
  const target =
    item.segments.find((s) => s.id === item.quizTargetSegmentId) ??
    item.segments[0];

  const correct = clicked.id === target.id;
  return {
    correct,
    clickedSegment: clicked,
    targetSegment: target,
    feedbackTr: correct
      ? item.quizSuccessTr
      : `Sen “${clicked.text.replace(/[,.;]+$/, "")}” (${clicked.roleTitleTr}) parçasına tıkladın. ${item.quizDistractorNoteTr}`,
  };
}

export function filterXraySentences(
  level: XrayLevel | "ALL"
): XraySentenceItem[] {
  if (level === "ALL") return XRAY_SENTENCES;
  return XRAY_SENTENCES.filter((s) => s.level === level);
}
