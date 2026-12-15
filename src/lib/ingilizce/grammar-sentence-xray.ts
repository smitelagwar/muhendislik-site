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
        layer: 1,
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
