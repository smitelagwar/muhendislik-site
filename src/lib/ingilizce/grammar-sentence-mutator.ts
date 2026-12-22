/**
 * Canlı Cümle Mutasyon Makinesi — Tek Cümle · 6 Dönüşüm Ekseni
 *
 * 10 zengin çekirdek cümle üzerinde 6 etkileşimli eksen:
 *   1. Zaman (Present / Present Continuous / Past / Past Continuous / Present Perfect / Future)
 *   2. Çatı (Active / Passive)
 *   3. Kip (Olumlu / Olumsuz / Soru)
 *   4. Modal (Düz / can / should / must)
 *   5. Koşul (Gerçek / Hayali 2nd Cond / Pişmanlık 3rd Cond)
 *   6. Üslup (Günlük / Resmi)
 *
 * Morfolojik olarak %100 doğru Amerikan İngilizcesi üreteci + doğal Türkçe çeviri +
 * LCS kelime farkı + adım adım cümle mimarisi + bağlamsal Doğru/Yanlış + aktif tahmin denetleyici.
 */

export type MutatorTense =
  | "present"
  | "present-continuous"
  | "past"
  | "past-continuous"
  | "present-perfect"
  | "future";
export type MutatorVoice = "active" | "passive";
export type MutatorPolarity = "positive" | "negative" | "question";
export type MutatorModal = "none" | "can" | "should" | "must";
export type MutatorCondition = "real" | "second" | "third";
export type MutatorRegister = "casual" | "formal";

export interface MutatorState {
  tense: MutatorTense;
  voice: MutatorVoice;
  polarity: MutatorPolarity;
  condition: MutatorCondition;
  register: MutatorRegister;
  /** İsteğe bağlı 6. eksen (geriye dönük uyumluluk için varsayılan "none") */
  modal?: MutatorModal;
}

export const DEFAULT_MUTATOR_STATE: MutatorState = {
  tense: "present",
  voice: "active",
  polarity: "positive",
  condition: "real",
  register: "casual",
  modal: "none",
};

export interface VerbForms {
  base: string;
  third: string;
  ing: string;
  past: string;
  pp: string;
  /** Türkçe mastar biçimleri (ör. "oluşturmak" / "oluşturulmak") — sürekli olumsuz & modal üretimi için */
  trInfActive: string;
  trInfPassive: string;
  trStemPresent: string;
  trStemPresentCont: string;
  trStemPast: string;
  trStemPerfect: string;
  trStemFuture: string;
  trPassivePresent: string;
  trPassivePresentCont: string;
  trPassivePast: string;
  trPassivePerfect: string;
  trPassiveFuture: string;
}

export interface MutatorCoreSentence {
  id: string;
  labelTr: string;
  level: "A2" | "B1" | "B2" | "C1";
  /** Etken özne */
  subjectEn: string;
  subjectPlural: boolean;
  subjectTr: string;
  /** Edilgen nesne */
  objectEn: string;
  objectPlural: boolean;
  objectTr: string;
  /** Nesnenin Türkçe belirtme eki almış hali (Etken cümle için) */
  objectAccTr: string;
  /** Günlük ve resmi fiil eşleşmeleri */
  casualVerb: VerbForms;
  formalVerb: VerbForms;
  /** İsteğe bağlı kısa zarf/yer */
  tailEn: string;
  tailTr: string;
  /** 2nd & 3rd Conditional yan cümlecikleri (doğal bağlam) */
  ifSecondEn: string;
  ifSecondTr: string;
  ifThirdEn: string;
  ifThirdTr: string;
}

export type MutatorSlotRole =
  | "condition"
  | "aux"
  | "subject"
  | "verb"
  | "object"
  | "agent"
  | "tail";

export interface MutatorBlueprintSlot {
  role: MutatorSlotRole;
  labelTr: string;
  tokenEn: string;
  /** Active ↔ Passive değişiminde rol değiştiren ögeyi işaretler */
  swapped?: boolean;
}

export interface MutatorCommonMistake {
  wrongEn: string;
  rightEn: string;
  whyTr: string;
}

export interface MutatorCuratedRecipe {
  id: string;
  labelTr: string;
  patternEn: string;
  state: MutatorState;
}

export const MUTATOR_CURATED_RECIPES: MutatorCuratedRecipe[] = [
  {
    id: "recipe-passive-cont",
    labelTr: "Şu An Edilgen",
    patternEn: "is being + V3",
    state: {
      tense: "present-continuous",
      voice: "passive",
      polarity: "positive",
      modal: "none",
      condition: "real",
      register: "casual",
    },
  },
  {
    id: "recipe-past-passive-q",
    labelTr: "Edilgen Geçmiş Soru",
    patternEn: "Was ... + V3?",
    state: {
      tense: "past",
      voice: "passive",
      polarity: "question",
      modal: "none",
      condition: "real",
      register: "formal",
    },
  },
  {
    id: "recipe-third-cond",
    labelTr: "3rd Cond. Pişmanlık",
    patternEn: "would have + V3",
    state: {
      tense: "past",
      voice: "active",
      polarity: "positive",
      modal: "none",
      condition: "third",
      register: "casual",
    },
  },
  {
    id: "recipe-modal-passive",
    labelTr: "Resmi Zorunluluk",
    patternEn: "must be + V3",
    state: {
      tense: "present",
      voice: "passive",
      polarity: "positive",
      modal: "must",
      condition: "real",
      register: "formal",
    },
  },
  {
    id: "recipe-past-cont-q",
    labelTr: "Geçmiş Süreç Sorusu",
    patternEn: "Were/Was + V-ing (?)",
    state: {
      tense: "past-continuous",
      voice: "active",
      polarity: "question",
      modal: "none",
      condition: "real",
      register: "casual",
    },
  },
  {
    id: "recipe-future-passive-neg",
    labelTr: "Gelecek Edilgen Olumsuz",
    patternEn: "won't be + V3",
    state: {
      tense: "future",
      voice: "passive",
      polarity: "negative",
      modal: "none",
      condition: "real",
      register: "casual",
    },
  },
];

export const MUTATOR_CORE_SENTENCES: MutatorCoreSentence[] = [
  {
    id: "mut-prototype",
    labelTr: "Tasarım & Prototip",
    level: "B1",
    subjectEn: "the designer",
    subjectPlural: false,
    subjectTr: "Tasarımcı",
    objectEn: "the prototype",
    objectPlural: false,
    objectTr: "Prototip",
    objectAccTr: "prototipi",
    casualVerb: {
      base: "build",
      third: "builds",
      ing: "building",
      past: "built",
      pp: "built",
      trInfActive: "oluşturmak",
      trInfPassive: "oluşturulmak",
      trStemPresent: "oluşturur",
      trStemPresentCont: "oluşturuyor",
      trStemPast: "oluşturdu",
      trStemPerfect: "oluşturmuş durumda",
      trStemFuture: "oluşturacak",
      trPassivePresent: "oluşturulur",
      trPassivePresentCont: "oluşturuluyor",
      trPassivePast: "oluşturuldu",
      trPassivePerfect: "oluşturulmuş durumda",
      trPassiveFuture: "oluşturulacak",
    },
    formalVerb: {
      base: "develop",
      third: "develops",
      ing: "developing",
      past: "developed",
      pp: "developed",
      trInfActive: "geliştirmek",
      trInfPassive: "geliştirilmek",
      trStemPresent: "geliştirir",
      trStemPresentCont: "geliştiriyor",
      trStemPast: "geliştirdi",
      trStemPerfect: "geliştirmiş durumda",
      trStemFuture: "geliştirecek",
      trPassivePresent: "geliştirilir",
      trPassivePresentCont: "geliştiriliyor",
      trPassivePast: "geliştirildi",
      trPassivePerfect: "geliştirilmiş durumda",
      trPassiveFuture: "geliştirilecek",
    },
    tailEn: "on schedule",
    tailTr: "takvime uygun olarak",
    ifSecondEn: "if we had more budget",
    ifSecondTr: "Daha fazla bütçemiz olsaydı",
    ifThirdEn: "if we had approved the plan earlier",
    ifThirdTr: "Planı daha erken onaylasaydık",
  },
  {
    id: "mut-report",
    labelTr: "Rapor & Analiz",
    level: "A2",
    subjectEn: "the analyst",
    subjectPlural: false,
    subjectTr: "Analist",
    objectEn: "the report",
    objectPlural: false,
    objectTr: "Rapor",
    objectAccTr: "raporu",
    casualVerb: {
      base: "write",
      third: "writes",
      ing: "writing",
      past: "wrote",
      pp: "written",
      trInfActive: "yazmak",
      trInfPassive: "yazılmak",
      trStemPresent: "yazar",
      trStemPresentCont: "yazıyor",
      trStemPast: "yazdı",
      trStemPerfect: "yazmış durumda",
      trStemFuture: "yazacak",
      trPassivePresent: "yazılır",
      trPassivePresentCont: "yazılıyor",
      trPassivePast: "yazıldı",
      trPassivePerfect: "yazılmış durumda",
      trPassiveFuture: "yazılacak",
    },
    formalVerb: {
      base: "compile",
      third: "compiles",
      ing: "compiling",
      past: "compiled",
      pp: "compiled",
      trInfActive: "derlemek",
      trInfPassive: "derlenmek",
      trStemPresent: "derler",
      trStemPresentCont: "derliyor",
      trStemPast: "derledi",
      trStemPerfect: "derlemiş durumda",
      trStemFuture: "derleyecek",
      trPassivePresent: "derlenir",
      trPassivePresentCont: "derleniyor",
      trPassivePast: "derlendi",
      trPassivePerfect: "derlenmiş durumda",
      trPassiveFuture: "derlenecek",
    },
    tailEn: "before the deadline",
    tailTr: "son tarihten önce",
    ifSecondEn: "if the data were ready",
    ifSecondTr: "Veriler hazır olsaydı",
    ifThirdEn: "if the data had arrived on time",
    ifThirdTr: "Veriler zamanında ulaşsaydı",
  },
  {
    id: "mut-server",
    labelTr: "Mühendislik & Sistem",
    level: "B1",
    subjectEn: "the engineers",
    subjectPlural: true,
    subjectTr: "Mühendisler",
    objectEn: "the server",
    objectPlural: false,
    objectTr: "Sunucu",
    objectAccTr: "sunucuyu",
    casualVerb: {
      base: "fix",
      third: "fixes",
      ing: "fixing",
      past: "fixed",
      pp: "fixed",
      trInfActive: "onarmak",
      trInfPassive: "onarılmak",
      trStemPresent: "onarır",
      trStemPresentCont: "onarıyor",
      trStemPast: "onardı",
      trStemPerfect: "onarmış durumda",
      trStemFuture: "onaracak",
      trPassivePresent: "onarılır",
      trPassivePresentCont: "onarılıyor",
      trPassivePast: "onarıldı",
      trPassivePerfect: "onarılmış durumda",
      trPassiveFuture: "onarılacak",
    },
    formalVerb: {
      base: "restore",
      third: "restores",
      ing: "restoring",
      past: "restored",
      pp: "restored",
      trInfActive: "eski haline getirmek",
      trInfPassive: "eski haline getirilmek",
      trStemPresent: "eski haline getirir",
      trStemPresentCont: "eski haline getiriyor",
      trStemPast: "eski haline getirdi",
      trStemPerfect: "eski haline getirmiş durumda",
      trStemFuture: "eski haline getirecek",
      trPassivePresent: "eski haline getirilir",
      trPassivePresentCont: "eski haline getiriliyor",
      trPassivePast: "eski haline getirildi",
      trPassivePerfect: "eski haline getirilmiş durumda",
      trPassiveFuture: "eski haline getirilecek",
    },
    tailEn: "within an hour",
    tailTr: "bir saat içinde",
    ifSecondEn: "if we had remote access",
    ifSecondTr: "Uzaktan erişimimiz olsaydı",
    ifThirdEn: "if the alert had triggered sooner",
    ifThirdTr: "Uyarı daha erken tetiklenseydi",
  },
  {
    id: "mut-package",
    labelTr: "Lojistik & Teslimat",
    level: "A2",
    subjectEn: "the courier",
    subjectPlural: false,
    subjectTr: "Kurye",
    objectEn: "the packages",
    objectPlural: true,
    objectTr: "Paketler",
    objectAccTr: "paketleri",
    casualVerb: {
      base: "drop off",
      third: "drops off",
      ing: "dropping off",
      past: "dropped off",
      pp: "dropped off",
      trInfActive: "bırakmak",
      trInfPassive: "bırakılmak",
      trStemPresent: "bırakır",
      trStemPresentCont: "bırakıyor",
      trStemPast: "bıraktı",
      trStemPerfect: "bırakmış durumda",
      trStemFuture: "bırakacak",
      trPassivePresent: "bırakılır",
      trPassivePresentCont: "bırakılıyor",
      trPassivePast: "bırakıldı",
      trPassivePerfect: "bırakılmış durumda",
      trPassiveFuture: "bırakılacak",
    },
    formalVerb: {
      base: "deliver",
      third: "delivers",
      ing: "delivering",
      past: "delivered",
      pp: "delivered",
      trInfActive: "teslim etmek",
      trInfPassive: "teslim edilmek",
      trStemPresent: "teslim eder",
      trStemPresentCont: "teslim ediyor",
      trStemPast: "teslim etti",
      trStemPerfect: "teslim etmiş durumda",
      trStemFuture: "teslim edecek",
      trPassivePresent: "teslim edilir",
      trPassivePresentCont: "teslim ediliyor",
      trPassivePast: "teslim edildi",
      trPassivePerfect: "teslim edilmiş durumda",
      trPassiveFuture: "teslim edilecek",
    },
    tailEn: "before noon",
    tailTr: "öğleden önce",
    ifSecondEn: "if traffic were lighter",
    ifSecondTr: "Trafik daha sakin olsaydı",
    ifThirdEn: "if the address had been correct",
    ifThirdTr: "Adres doğru olsaydı",
  },
  {
    id: "mut-article",
    labelTr: "Yayın & Editörlük",
    level: "B2",
    subjectEn: "the editor",
    subjectPlural: false,
    subjectTr: "Editör",
    objectEn: "the articles",
    objectPlural: true,
    objectTr: "Makaleler",
    objectAccTr: "makaleleri",
    casualVerb: {
      base: "check",
      third: "checks",
      ing: "checking",
      past: "checked",
      pp: "checked",
      trInfActive: "kontrol etmek",
      trInfPassive: "kontrol edilmek",
      trStemPresent: "kontrol eder",
      trStemPresentCont: "kontrol ediyor",
      trStemPast: "kontrol etti",
      trStemPerfect: "kontrol etmiş durumda",
      trStemFuture: "kontrol edecek",
      trPassivePresent: "kontrol edilir",
      trPassivePresentCont: "kontrol ediliyor",
      trPassivePast: "kontrol edildi",
      trPassivePerfect: "kontrol edilmiş durumda",
      trPassiveFuture: "kontrol edilecek",
    },
    formalVerb: {
      base: "review",
      third: "reviews",
      ing: "reviewing",
      past: "reviewed",
      pp: "reviewed",
      trInfActive: "incelemek",
      trInfPassive: "incelenmek",
      trStemPresent: "inceler",
      trStemPresentCont: "inceliyor",
      trStemPast: "inceledi",
      trStemPerfect: "incelemiş durumda",
      trStemFuture: "inceleyecek",
      trPassivePresent: "incelenir",
      trPassivePresentCont: "inceleniyor",
      trPassivePast: "incelendi",
      trPassivePerfect: "incelenmiş durumda",
      trPassiveFuture: "incelenecek",
    },
    tailEn: "before publication",
    tailTr: "yayından önce",
    ifSecondEn: "if we had extra staff",
    ifSecondTr: "Ek ekibimiz olsaydı",
    ifThirdEn: "if the writers had submitted earlier",
    ifThirdTr: "Yazarlar daha erken teslim etseydi",
  },
  {
    id: "mut-contract",
    labelTr: "Hukuk & Sözleşme",
    level: "B2",
    subjectEn: "the board",
    subjectPlural: false,
    subjectTr: "Yönetim kurulu",
    objectEn: "the contract",
    objectPlural: false,
    objectTr: "Sözleşme",
    objectAccTr: "sözleşmeyi",
    casualVerb: {
      base: "sign",
      third: "signs",
      ing: "signing",
      past: "signed",
      pp: "signed",
      trInfActive: "imzalamak",
      trInfPassive: "imzalanmak",
      trStemPresent: "imzalar",
      trStemPresentCont: "imzalıyor",
      trStemPast: "imzaladı",
      trStemPerfect: "imzalamış durumda",
      trStemFuture: "imzalayacak",
      trPassivePresent: "imzalanır",
      trPassivePresentCont: "imzalanıyor",
      trPassivePast: "imzalandı",
      trPassivePerfect: "imzalanmış durumda",
      trPassiveFuture: "imzalanacak",
    },
    formalVerb: {
      base: "ratify",
      third: "ratifies",
      ing: "ratifying",
      past: "ratified",
      pp: "ratified",
      trInfActive: "resmen onaylamak",
      trInfPassive: "resmen onaylanmak",
      trStemPresent: "resmen onaylar",
      trStemPresentCont: "resmen onaylıyor",
      trStemPast: "resmen onayladı",
      trStemPerfect: "resmen onaylamış durumda",
      trStemFuture: "resmen onaylayacak",
      trPassivePresent: "resmen onaylanır",
      trPassivePresentCont: "resmen onaylanıyor",
      trPassivePast: "resmen onaylandı",
      trPassivePerfect: "resmen onaylanmış durumda",
      trPassiveFuture: "resmen onaylanacak",
    },
    tailEn: "this quarter",
    tailTr: "bu çeyrekte",
    ifSecondEn: "if both sides agreed on the terms",
    ifSecondTr: "İki taraf da şartlarda anlaşsaydı",
    ifThirdEn: "if the lawyers had finalized the draft",
    ifThirdTr: "Avukatlar taslağı bitirseydi",
  },
  {
    id: "mut-meal",
    labelTr: "Mutfak & Günlük",
    level: "A2",
    subjectEn: "the chef",
    subjectPlural: false,
    subjectTr: "Şef",
    objectEn: "the fresh pasta",
    objectPlural: false,
    objectTr: "Taze makarna",
    objectAccTr: "taze makarnayı",
    casualVerb: {
      base: "make",
      third: "makes",
      ing: "making",
      past: "made",
      pp: "made",
      trInfActive: "yapmak",
      trInfPassive: "yapılmak",
      trStemPresent: "yapar",
      trStemPresentCont: "yapıyor",
      trStemPast: "yaptı",
      trStemPerfect: "yapmış durumda",
      trStemFuture: "yapacak",
      trPassivePresent: "yapılır",
      trPassivePresentCont: "yapılıyor",
      trPassivePast: "yapıldı",
      trPassivePerfect: "yapılmış durumda",
      trPassiveFuture: "yapılacak",
    },
    formalVerb: {
      base: "prepare",
      third: "prepares",
      ing: "preparing",
      past: "prepared",
      pp: "prepared",
      trInfActive: "hazırlamak",
      trInfPassive: "hazırlanmak",
      trStemPresent: "hazırlar",
      trStemPresentCont: "hazırlıyor",
      trStemPast: "hazırladı",
      trStemPerfect: "hazırlamış durumda",
      trStemFuture: "hazırlayacak",
      trPassivePresent: "hazırlanır",
      trPassivePresentCont: "hazırlanıyor",
      trPassivePast: "hazırlandı",
      trPassivePerfect: "hazırlanmış durumda",
      trPassiveFuture: "hazırlanacak",
    },
    tailEn: "from scratch",
    tailTr: "sıfırdan",
    ifSecondEn: "if we had Italian flour",
    ifSecondTr: "İtalyan unumuz olsaydı",
    ifThirdEn: "if the guests had arrived earlier",
    ifThirdTr: "Misafirler daha erken gelseydi",
  },
  {
    id: "mut-museum",
    labelTr: "Mimari & Kültür",
    level: "B1",
    subjectEn: "the studio",
    subjectPlural: false,
    subjectTr: "Stüdyo",
    objectEn: "the exhibition hall",
    objectPlural: false,
    objectTr: "Sergi salonu",
    objectAccTr: "sergi salonunu",
    casualVerb: {
      base: "redesign",
      third: "redesigns",
      ing: "redesigning",
      past: "redesigned",
      pp: "redesigned",
      trInfActive: "yeniden tasarlamak",
      trInfPassive: "yeniden tasarlanmak",
      trStemPresent: "yeniden tasarlar",
      trStemPresentCont: "yeniden tasarlıyor",
      trStemPast: "yeniden tasarladı",
      trStemPerfect: "yeniden tasarlamış durumda",
      trStemFuture: "yeniden tasarlayacak",
      trPassivePresent: "yeniden tasarlanır",
      trPassivePresentCont: "yeniden tasarlanıyor",
      trPassivePast: "yeniden tasarlandı",
      trPassivePerfect: "yeniden tasarlanmış durumda",
      trPassiveFuture: "yeniden tasarlanacak",
    },
    formalVerb: {
      base: "renovate",
      third: "renovates",
      ing: "renovating",
      past: "renovated",
      pp: "renovated",
      trInfActive: "restore etmek",
      trInfPassive: "restore edilmek",
      trStemPresent: "restore eder",
      trStemPresentCont: "restore ediyor",
      trStemPast: "restore etti",
      trStemPerfect: "restore etmiş durumda",
      trStemFuture: "restore edecek",
      trPassivePresent: "restore edilir",
      trPassivePresentCont: "restore ediliyor",
      trPassivePast: "restore edildi",
      trPassivePerfect: "restore edilmiş durumda",
      trPassiveFuture: "restore edilecek",
    },
    tailEn: "for the opening",
    tailTr: "açılış için",
    ifSecondEn: "if the city funded the project",
    ifSecondTr: "Belediye projeyi destekleseydi",
    ifThirdEn: "if the permit had been granted",
    ifThirdTr: "İzin verilmiş olsaydı",
  },
  {
    id: "mut-policy",
    labelTr: "Politika & Akademik",
    level: "C1",
    subjectEn: "the committee",
    subjectPlural: false,
    subjectTr: "Komite",
    objectEn: "the new guidelines",
    objectPlural: true,
    objectTr: "Yeni yönergeler",
    objectAccTr: "yeni yönergeleri",
    casualVerb: {
      base: "put out",
      third: "puts out",
      ing: "putting out",
      past: "put out",
      pp: "put out",
      trInfActive: "yayımlamak",
      trInfPassive: "yayımlanmak",
      trStemPresent: "yayımlar",
      trStemPresentCont: "yayımlıyor",
      trStemPast: "yayımladı",
      trStemPerfect: "yayımlamış durumda",
      trStemFuture: "yayımlayacak",
      trPassivePresent: "yayımlanır",
      trPassivePresentCont: "yayımlanıyor",
      trPassivePast: "yayımlandı",
      trPassivePerfect: "yayımlanmış durumda",
      trPassiveFuture: "yayımlanacak",
    },
    formalVerb: {
      base: "publish",
      third: "publishes",
      ing: "publishing",
      past: "published",
      pp: "published",
      trInfActive: "resmen yayımlamak",
      trInfPassive: "resmen yayımlanmak",
      trStemPresent: "resmen yayımlar",
      trStemPresentCont: "resmen yayımlıyor",
      trStemPast: "resmen yayımladı",
      trStemPerfect: "resmen yayımlamış durumda",
      trStemFuture: "resmen yayımlayacak",
      trPassivePresent: "resmen yayımlanır",
      trPassivePresentCont: "resmen yayımlanıyor",
      trPassivePast: "resmen yayımlandı",
      trPassivePerfect: "resmen yayımlanmış durumda",
      trPassiveFuture: "resmen yayımlanacak",
    },
    tailEn: "after the summit",
    tailTr: "zirveden sonra",
    ifSecondEn: "if members reached consensus",
    ifSecondTr: "Üyeler uzlaşmaya varsaydı",
    ifThirdEn: "if the vote had passed",
    ifThirdTr: "Oylama geçseydi",
  },
  {
    id: "mut-lesson",
    labelTr: "Eğitim & Öğretim",
    level: "A2",
    subjectEn: "the teacher",
    subjectPlural: false,
    subjectTr: "Öğretmen",
    objectEn: "the grammar rule",
    objectPlural: false,
    objectTr: "Gramer kuralı",
    objectAccTr: "gramer kuralını",
    casualVerb: {
      base: "break down",
      third: "breaks down",
      ing: "breaking down",
      past: "broke down",
      pp: "broken down",
      trInfActive: "sadeleştirip anlatmak",
      trInfPassive: "sadeleştirilip anlatılmak",
      trStemPresent: "sadeleştirip anlatır",
      trStemPresentCont: "sadeleştirip anlatıyor",
      trStemPast: "sadeleştirip anlattı",
      trStemPerfect: "sadeleştirip anlatmış durumda",
      trStemFuture: "sadeleştirip anlatacak",
      trPassivePresent: "sadeleştirilip anlatılır",
      trPassivePresentCont: "sadeleştirilip anlatılıyor",
      trPassivePast: "sadeleştirilip anlatıldı",
      trPassivePerfect: "sadeleştirilip anlatılmış durumda",
      trPassiveFuture: "sadeleştirilip anlatılacak",
    },
    formalVerb: {
      base: "illustrate",
      third: "illustrates",
      ing: "illustrating",
      past: "illustrated",
      pp: "illustrated",
      trInfActive: "ayrıntılı açıklamak",
      trInfPassive: "ayrıntılı açıklanmak",
      trStemPresent: "ayrıntılı açıklar",
      trStemPresentCont: "ayrıntılı açıklıyor",
      trStemPast: "ayrıntılı açıkladı",
      trStemPerfect: "ayrıntılı açıklamış durumda",
      trStemFuture: "ayrıntılı açıklayacak",
      trPassivePresent: "ayrıntılı açıklanır",
      trPassivePresentCont: "ayrıntılı açıklanıyor",
      trPassivePast: "ayrıntılı açıklandı",
      trPassivePerfect: "ayrıntılı açıklanmış durumda",
      trPassiveFuture: "ayrıntılı açıklanacak",
    },
    tailEn: "with clear examples",
    tailTr: "net örneklerle",
    ifSecondEn: "if students had more questions",
    ifSecondTr: "Öğrencilerin daha çok sorusu olsaydı",
    ifThirdEn: "if we had had extra class time",
    ifThirdTr: "Ek ders süremiz olsaydı",
  },
  {
    id: "mut-app",
    labelTr: "Teknoloji & Ürün",
    level: "B1",
    subjectEn: "the product team",
    subjectPlural: false,
    subjectTr: "Ürün ekibi",
    objectEn: "the mobile update",
    objectPlural: false,
    objectTr: "Mobil güncelleme",
    objectAccTr: "mobil güncellemeyi",
    casualVerb: {
      base: "roll out",
      third: "rolls out",
      ing: "rolling out",
      past: "rolled out",
      pp: "rolled out",
      trInfActive: "yayına almak",
      trInfPassive: "yayına alınmak",
      trStemPresent: "yayına alır",
      trStemPresentCont: "yayına alıyor",
      trStemPast: "yayına aldı",
      trStemPerfect: "yayına almış durumda",
      trStemFuture: "yayına alacak",
      trPassivePresent: "yayına alınır",
      trPassivePresentCont: "yayına alınıyor",
      trPassivePast: "yayına alındı",
      trPassivePerfect: "yayına alınmış durumda",
      trPassiveFuture: "yayına alınacak",
    },
    formalVerb: {
      base: "deploy",
      third: "deploys",
      ing: "deploying",
      past: "deployed",
      pp: "deployed",
      trInfActive: "dağıtmak",
      trInfPassive: "dağıtılmak",
      trStemPresent: "dağıtır",
      trStemPresentCont: "dağıtıyor",
      trStemPast: "dağıttı",
      trStemPerfect: "dağıtmış durumda",
      trStemFuture: "dağıtacak",
      trPassivePresent: "dağıtılır",
      trPassivePresentCont: "dağıtılıyor",
      trPassivePast: "dağıtıldı",
      trPassivePerfect: "dağıtılmış durumda",
      trPassiveFuture: "dağıtılacak",
    },
    tailEn: "across all devices",
    tailTr: "tüm cihazlara",
    ifSecondEn: "if the crash rate were lower",
    ifSecondTr: "Çökme oranı daha düşük olsaydı",
    ifThirdEn: "if the security audit had passed on Friday",
    ifThirdTr: "Güvenlik denetimi cuma günü geçseydi",
  },
  {
    id: "mut-clinic",
    labelTr: "Sağlık & Klinik",
    level: "B1",
    subjectEn: "the doctor",
    subjectPlural: false,
    subjectTr: "Doktor",
    objectEn: "the test results",
    objectPlural: true,
    objectTr: "Test sonuçları",
    objectAccTr: "test sonuçlarını",
    casualVerb: {
      base: "review",
      third: "reviews",
      ing: "reviewing",
      past: "reviewed",
      pp: "reviewed",
      trInfActive: "gözden geçirmek",
      trInfPassive: "gözden geçirilmek",
      trStemPresent: "gözden geçirir",
      trStemPresentCont: "gözden geçiriyor",
      trStemPast: "gözden geçirdi",
      trStemPerfect: "gözden geçirmiş durumda",
      trStemFuture: "gözden geçirecek",
      trPassivePresent: "gözden geçirilir",
      trPassivePresentCont: "gözden geçiriliyor",
      trPassivePast: "gözden geçirildi",
      trPassivePerfect: "gözden geçirilmiş durumda",
      trPassiveFuture: "gözden geçirilecek",
    },
    formalVerb: {
      base: "evaluate",
      third: "evaluates",
      ing: "evaluating",
      past: "evaluated",
      pp: "evaluated",
      trInfActive: "değerlendirmek",
      trInfPassive: "değerlendirilmek",
      trStemPresent: "değerlendirir",
      trStemPresentCont: "değerlendiriyor",
      trStemPast: "değerlendirdi",
      trStemPerfect: "değerlendirmiş durumda",
      trStemFuture: "değerlendirecek",
      trPassivePresent: "değerlendirilir",
      trPassivePresentCont: "değerlendiriliyor",
      trPassivePast: "değerlendirildi",
      trPassivePerfect: "değerlendirilmiş durumda",
      trPassiveFuture: "değerlendirilecek",
    },
    tailEn: "during the appointment",
    tailTr: "randevu sırasında",
    ifSecondEn: "if the lab sent the files earlier",
    ifSecondTr: "Laboratuvar dosyaları daha erken gönderseydi",
    ifThirdEn: "if the patient had arrived ten minutes earlier",
    ifThirdTr: "Hasta on dakika daha erken gelseydi",
  },
  {
    id: "mut-loan",
    labelTr: "Finans & Yatırım",
    level: "B2",
    subjectEn: "the bank",
    subjectPlural: false,
    subjectTr: "Banka",
    objectEn: "the business loan",
    objectPlural: false,
    objectTr: "İşletme kredisi",
    objectAccTr: "işletme kredisini",
    casualVerb: {
      base: "approve",
      third: "approves",
      ing: "approving",
      past: "approved",
      pp: "approved",
      trInfActive: "onaylamak",
      trInfPassive: "onaylanmak",
      trStemPresent: "onaylar",
      trStemPresentCont: "onaylıyor",
      trStemPast: "onayladı",
      trStemPerfect: "onaylamış durumda",
      trStemFuture: "onaylayacak",
      trPassivePresent: "onaylanır",
      trPassivePresentCont: "onaylanıyor",
      trPassivePast: "onaylandı",
      trPassivePerfect: "onaylanmış durumda",
      trPassiveFuture: "onaylanacak",
    },
    formalVerb: {
      base: "authorize",
      third: "authorizes",
      ing: "authorizing",
      past: "authorized",
      pp: "authorized",
      trInfActive: "yetkilendirmek",
      trInfPassive: "yetkilendirilmek",
      trStemPresent: "yetkilendirir",
      trStemPresentCont: "yetkilendiriyor",
      trStemPast: "yetkilendirdi",
      trStemPerfect: "yetkilendirmiş durumda",
      trStemFuture: "yetkilendirecek",
      trPassivePresent: "yetkilendirilir",
      trPassivePresentCont: "yetkilendiriliyor",
      trPassivePast: "yetkilendirildi",
      trPassivePerfect: "yetkilendirilmiş durumda",
      trPassiveFuture: "yetkilendirilecek",
    },
    tailEn: "within five business days",
    tailTr: "beş iş günü içinde",
    ifSecondEn: "if the credit score were higher",
    ifSecondTr: "Kredi notu daha yüksek olsaydı",
    ifThirdEn: "if the founders had submitted the tax forms",
    ifThirdTr: "Kurucular vergi formlarını teslim etseydi",
  },
  {
    id: "mut-booking",
    labelTr: "Seyahat & Otel",
    level: "A2",
    subjectEn: "the hotel",
    subjectPlural: false,
    subjectTr: "Otel",
    objectEn: "the reservation",
    objectPlural: false,
    objectTr: "Rezervasyon",
    objectAccTr: "rezervasyonu",
    casualVerb: {
      base: "hold",
      third: "holds",
      ing: "holding",
      past: "held",
      pp: "held",
      trInfActive: "tutmak",
      trInfPassive: "tutulmak",
      trStemPresent: "tutar",
      trStemPresentCont: "tutuyor",
      trStemPast: "tuttu",
      trStemPerfect: "tutmuş durumda",
      trStemFuture: "tutacak",
      trPassivePresent: "tutulur",
      trPassivePresentCont: "tutuluyor",
      trPassivePast: "tutuldu",
      trPassivePerfect: "tutulmuş durumda",
      trPassiveFuture: "tutulacak",
    },
    formalVerb: {
      base: "guarantee",
      third: "guarantees",
      ing: "guaranteeing",
      past: "guaranteed",
      pp: "guaranteed",
      trInfActive: "güvence altına almak",
      trInfPassive: "güvence altına alınmak",
      trStemPresent: "güvence altına alır",
      trStemPresentCont: "güvence altına alıyor",
      trStemPast: "güvence altına aldı",
      trStemPerfect: "güvence altına almış durumda",
      trStemFuture: "güvence altına alacak",
      trPassivePresent: "güvence altına alınır",
      trPassivePresentCont: "güvence altına alınıyor",
      trPassivePast: "güvence altına alındı",
      trPassivePerfect: "güvence altına alınmış durumda",
      trPassiveFuture: "güvence altına alınacak",
    },
    tailEn: "until midnight",
    tailTr: "gece yarısına kadar",
    ifSecondEn: "if we called the front desk",
    ifSecondTr: "Resepsiyonu arasaydık",
    ifThirdEn: "if the flight had not been delayed",
    ifThirdTr: "Uçuş rötar yapmasaydı",
  },
];

export interface MutatedSentenceResult {
  en: string;
  tr: string;
  formulaEn: string;
  highlightEn: string;
  explanationTr: string;
  /** Koşul seçiliyse zaman & modal kilidi bilgisi */
  tenseLockedByCondition: boolean;
  /** Modal (can/should/must) seçiliyse zaman kilidi bilgisi */
  tenseLockedByModal: boolean;
  /** Adım adım cümle mimarisi blokları */
  slots: MutatorBlueprintSlot[];
  /** Seçili dönüşüme özel Doğru vs. Yanlış karşılaştırması */
  commonMistake: MutatorCommonMistake;
}

export interface DiffToken {
  word: string;
  kind: "same" | "changed";
}

export interface MutatorPredictionToken {
  word: string;
  status: "match" | "missing" | "extra";
}

export interface MutatorPredictionEvaluation {
  isExact: boolean;
  isRegisterOnlyMismatch: boolean;
  matchedCount: number;
  targetCount: number;
  tokens: MutatorPredictionToken[];
  feedbackTr: string;
}

function resolveModal(state: MutatorState): MutatorModal {
  return state.modal ?? "none";
}

function capitalizeFirst(text: string): string {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function cleanSpaces(text: string): string {
  return text.replace(/\s+/g, " ").replace(/\s+([?.!,])/g, "$1").trim();
}

function getLastTurkishVowel(text: string): string {
  const matches = text.toLocaleLowerCase("tr").match(/[aeıioöuü]/g);
  return matches ? matches[matches.length - 1] : "a";
}

function getNarrowVowel(lastVowel: string): string {
  if (lastVowel === "e" || lastVowel === "i") return "i";
  if (lastVowel === "o" || lastVowel === "u") return "u";
  if (lastVowel === "ö" || lastVowel === "ü") return "ü";
  return "ı";
}

function getTurkishQuestionParticle(phrase: string): string {
  const v = getLastTurkishVowel(phrase);
  if (v === "e" || v === "i") return "mi?";
  if (v === "o" || v === "u") return "mu?";
  if (v === "ö" || v === "ü") return "mü?";
  return "mı?";
}

function getTurkishPastQuestionParticle(phrase: string): string {
  const v = getLastTurkishVowel(phrase);
  if (v === "e" || v === "i") return "miydi?";
  if (v === "o" || v === "u") return "muydu?";
  if (v === "ö" || v === "ü") return "müydü?";
  return "mıydı?";
}

function appendTurkishPastCopula(phrase: string): string {
  const v = getLastTurkishVowel(phrase);
  if (v === "e" || v === "i") return `${phrase}di`;
  if (v === "o" || v === "u") return `${phrase}du`;
  if (v === "ö" || v === "ü") return `${phrase}dü`;
  return `${phrase}dı`;
}

function negateTurkishPresent(phrase: string): string {
  if (phrase.endsWith("eder")) return phrase.replace(/eder$/, "etmez");
  if (phrase.endsWith("edilir")) return phrase.replace(/edilir$/, "edilmez");
  if (/(?:der|ince)ler$/.test(phrase)) return phrase.replace(/r$/, "mez");
  if (/lar$/.test(phrase)) return phrase.replace(/r$/, "maz");
  if (/(?:ar|ır|ur)$/.test(phrase))
    return phrase.replace(/(?:ar|ır|ur)$/, "maz");
  if (/(?:er|ir|ür)$/.test(phrase))
    return phrase.replace(/(?:er|ir|ür)$/, "mez");
  return `${phrase} değil`;
}

function negateTurkishPast(phrase: string): string {
  if (phrase.endsWith("etti")) return phrase.replace(/etti$/, "etmedi");
  if (phrase.endsWith("edildi")) return phrase.replace(/edildi$/, "edilmedi");
  if (/(?:dı|du|tı|tu)$/.test(phrase)) {
    return phrase.replace(/(?:dı|du|tı|tu)$/, "madı");
  }
  if (/(?:di|dü|ti|tü)$/.test(phrase)) {
    return phrase.replace(/(?:di|dü|ti|tü)$/, "medi");
  }
  return `${phrase} değil`;
}

function negateTurkishFuture(phrase: string): string {
  if (phrase.endsWith("edecek")) return phrase.replace(/edecek$/, "etmeyecek");
  if (phrase.endsWith("edilecek"))
    return phrase.replace(/edilecek$/, "edilmeyecek");
  if (phrase.endsWith("yacak")) return phrase.replace(/yacak$/, "mayacak");
  if (phrase.endsWith("yecek")) return phrase.replace(/yecek$/, "meyecek");
  if (phrase.endsWith("acak")) return phrase.replace(/acak$/, "mayacak");
  if (phrase.endsWith("ecek")) return phrase.replace(/ecek$/, "meyecek");
  return `${phrase} değil`;
}

function negateTurkishPerfect(phrase: string): string {
  if (phrase.endsWith("durumda")) {
    return phrase.replace(/durumda$/, "değil");
  }
  return `${phrase} değil`;
}

/** Türkçe mastardan ("oluşturmak" / "derlemek") 100% uyumlu sürekli olumsuz üretir */
function buildTurkishContinuousNegative(infinitive: string): string {
  const root = infinitive.slice(0, -3);
  const v = getLastTurkishVowel(root);
  return `${root}m${getNarrowVowel(v)}yor`;
}

/** Türkçe mastardan can/should/must kiplerini doğal ses uyumuyla üretir */
function buildTurkishModalVerb(
  infinitive: string,
  modal: Exclude<MutatorModal, "none">,
  polarity: MutatorPolarity
): string {
  const isFront = infinitive.endsWith("mek");
  const root = infinitive.slice(0, -3);

  if (modal === "can") {
    const endsWithVowel = /[aeıioöuü]$/i.test(root);
    const softenedRoot = /(?:^|\s)et$/.test(root)
      ? `${root.slice(0, -1)}d`
      : root;
    const bridge = endsWithVowel ? "y" : "";
    const pos = `${softenedRoot}${bridge}${isFront ? "ebilir" : "abilir"}`;
    const neg = `${softenedRoot}${bridge}${isFront ? "emez" : "amaz"}`;
    if (polarity === "negative") return `${neg}.`;
    if (polarity === "question") return `${pos} ${getTurkishQuestionParticle(pos)}`;
    return `${pos}.`;
  }

  if (modal === "should") {
    const pos = `${root}${isFront ? "meli" : "malı"}`;
    const neg = `${root}${isFront ? "memeli" : "mamalı"}`;
    if (polarity === "negative") return `${neg}.`;
    if (polarity === "question") return `${pos} ${getTurkishQuestionParticle(pos)}`;
    return `${pos}.`;
  }

  // must (zorunluluk / yasak)
  const pos = `${infinitive} zorunda`;
  const neg = `kesinlikle ${root}${isFront ? "memeli" : "mamalı"}`;
  if (polarity === "negative") return `${neg}.`;
  if (polarity === "question") return `${pos} mı?`;
  return `${pos}.`;
}

interface ClauseBuildOutput {
  clauseEn: string;
  highlightEn: string;
  formulaEn: string;
  /** Cümle mimarisi için yapısal parçalar */
  frontAuxEn?: string;
  midAuxEn?: string;
  mainVerbEn: string;
  verbTagTr: string;
}

function buildMainClauseEnglish(
  core: MutatorCoreSentence,
  state: MutatorState
): ClauseBuildOutput {
  const verb = state.register === "formal" ? core.formalVerb : core.casualVerb;
  const formal = state.register === "formal";
  const modal = resolveModal(state);
  const subj = state.voice === "active" ? core.subjectEn : core.objectEn;
  const isPlural =
    state.voice === "active" ? core.subjectPlural : core.objectPlural;
  const rest =
    state.voice === "active"
      ? `${core.objectEn} ${core.tailEn}`
      : `by ${core.subjectEn} ${core.tailEn}`;

  // ── 1. KOŞUL KİPLERİ (2nd & 3rd Conditional) ──
  if (state.condition === "second") {
    const negAux = formal ? "would not" : "wouldn't";
    if (state.voice === "active") {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would ${verb.base} ${rest}`,
          highlightEn: `would ${verb.base}`,
          formulaEn: "If + V2, Subject + would + V1",
          midAuxEn: "would",
          mainVerbEn: verb.base,
          verbTagTr: "Fiil (V1)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} ${verb.base} ${rest}`,
          highlightEn: `${negAux} ${verb.base}`,
          formulaEn: `If + V2, Subject + ${negAux} + V1`,
          midAuxEn: negAux,
          mainVerbEn: verb.base,
          verbTagTr: "Fiil (V1)",
        };
      }
      return {
        clauseEn: `would ${subj} ${verb.base} ${rest}`,
        highlightEn: `would ${subj} ${verb.base}`,
        formulaEn: "If + V2, would + Subject + V1?",
        frontAuxEn: "would",
        mainVerbEn: verb.base,
        verbTagTr: "Fiil (V1)",
      };
    } else {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would be ${verb.pp} ${rest}`,
          highlightEn: `would be ${verb.pp}`,
          formulaEn: "If + V2, Object + would be + V3",
          midAuxEn: "would be",
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} be ${verb.pp} ${rest}`,
          highlightEn: `${negAux} be ${verb.pp}`,
          formulaEn: `If + V2, Object + ${negAux} be + V3`,
          midAuxEn: `${negAux} be`,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      return {
        clauseEn: `would ${subj} be ${verb.pp} ${rest}`,
        highlightEn: `would ${subj} be ${verb.pp}`,
        formulaEn: "If + V2, would + Object + be + V3?",
        frontAuxEn: "would",
        midAuxEn: "be",
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
  }

  if (state.condition === "third") {
    const negAux = formal ? "would not have" : "wouldn't have";
    if (state.voice === "active") {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would have ${verb.pp} ${rest}`,
          highlightEn: `would have ${verb.pp}`,
          formulaEn: "If + had + V3, Subject + would have + V3",
          midAuxEn: "would have",
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} ${verb.pp} ${rest}`,
          highlightEn: `${negAux} ${verb.pp}`,
          formulaEn: `If + had + V3, Subject + ${negAux} + V3`,
          midAuxEn: negAux,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      return {
        clauseEn: `would ${subj} have ${verb.pp} ${rest}`,
        highlightEn: `would ${subj} have ${verb.pp}`,
        formulaEn: "If + had + V3, would + Subject + have + V3?",
        frontAuxEn: "would",
        midAuxEn: "have",
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    } else {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would have been ${verb.pp} ${rest}`,
          highlightEn: `would have been ${verb.pp}`,
          formulaEn: "If + had + V3, Object + would have been + V3",
          midAuxEn: "would have been",
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} been ${verb.pp} ${rest}`,
          highlightEn: `${negAux} been ${verb.pp}`,
          formulaEn: `If + had + V3, Object + ${negAux} been + V3`,
          midAuxEn: `${negAux} been`,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      return {
        clauseEn: `would ${subj} have been ${verb.pp} ${rest}`,
        highlightEn: `would ${subj} have been ${verb.pp}`,
        formulaEn: "If + had + V3, would + Object + have been + V3?",
        frontAuxEn: "would",
        midAuxEn: "have been",
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
  }

  // ── 2. MODAL KİPLERİ (can / should / must) × 2 ÇATI × 3 KİP ──
  if (modal !== "none") {
    const negModal =
      modal === "can"
        ? formal
          ? "cannot"
          : "can't"
        : modal === "should"
          ? formal
            ? "should not"
            : "shouldn't"
          : formal
            ? "must not"
            : "mustn't";

    if (state.voice === "active") {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${modal} ${verb.base} ${rest}`,
          highlightEn: `${modal} ${verb.base}`,
          formulaEn: `Subject + ${modal} + V1`,
          midAuxEn: modal,
          mainVerbEn: verb.base,
          verbTagTr: "Fiil (V1)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negModal} ${verb.base} ${rest}`,
          highlightEn: `${negModal} ${verb.base}`,
          formulaEn: `Subject + ${negModal} + V1`,
          midAuxEn: negModal,
          mainVerbEn: verb.base,
          verbTagTr: "Fiil (V1)",
        };
      }
      return {
        clauseEn: `${modal} ${subj} ${verb.base} ${rest}`,
        highlightEn: `${modal} ${subj} ${verb.base}`,
        formulaEn: `${capitalizeFirst(modal)} + Subject + V1?`,
        frontAuxEn: modal,
        mainVerbEn: verb.base,
        verbTagTr: "Fiil (V1)",
      };
    } else {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${modal} be ${verb.pp} ${rest}`,
          highlightEn: `${modal} be ${verb.pp}`,
          formulaEn: `Object + ${modal} be + V3`,
          midAuxEn: `${modal} be`,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negModal} be ${verb.pp} ${rest}`,
          highlightEn: `${negModal} be ${verb.pp}`,
          formulaEn: `Object + ${negModal} be + V3`,
          midAuxEn: `${negModal} be`,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      return {
        clauseEn: `${modal} ${subj} be ${verb.pp} ${rest}`,
        highlightEn: `${modal} ${subj} be ${verb.pp}`,
        formulaEn: `${capitalizeFirst(modal)} + Object + be + V3?`,
        frontAuxEn: modal,
        midAuxEn: "be",
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
  }

  // ── 3. GERÇEK KİP × 6 ZAMAN × ETKEN ÇATI × 3 KİP ──
  if (state.voice === "active") {
    if (state.tense === "present") {
      const doAux = isPlural ? "do" : "does";
      const doNeg = formal
        ? isPlural
          ? "do not"
          : "does not"
        : isPlural
          ? "don't"
          : "doesn't";
      if (state.polarity === "positive") {
        const v = isPlural ? verb.base : verb.third;
        return {
          clauseEn: `${subj} ${v} ${rest}`,
          highlightEn: v,
          formulaEn: "Subject + V1 / V-s",
          mainVerbEn: v,
          verbTagTr: isPlural ? "Fiil (V1)" : "Fiil (V-s)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${doNeg} ${verb.base} ${rest}`,
          highlightEn: `${doNeg} ${verb.base}`,
          formulaEn: `Subject + ${doNeg} + V1`,
          midAuxEn: doNeg,
          mainVerbEn: verb.base,
          verbTagTr: "Fiil (V1)",
        };
      }
      return {
        clauseEn: `${doAux} ${subj} ${verb.base} ${rest}`,
        highlightEn: `${doAux} ${subj} ${verb.base}`,
        formulaEn: `${capitalizeFirst(doAux)} + Subject + V1?`,
        frontAuxEn: doAux,
        mainVerbEn: verb.base,
        verbTagTr: "Fiil (V1)",
      };
    }

    if (state.tense === "present-continuous") {
      const beAux = isPlural ? "are" : "is";
      const beNeg = formal
        ? isPlural
          ? "are not"
          : "is not"
        : isPlural
          ? "aren't"
          : "isn't";
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${beAux} ${verb.ing} ${rest}`,
          highlightEn: `${beAux} ${verb.ing}`,
          formulaEn: `Subject + ${beAux} + V-ing`,
          midAuxEn: beAux,
          mainVerbEn: verb.ing,
          verbTagTr: "Fiil (V-ing)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${beNeg} ${verb.ing} ${rest}`,
          highlightEn: `${beNeg} ${verb.ing}`,
          formulaEn: `Subject + ${beNeg} + V-ing`,
          midAuxEn: beNeg,
          mainVerbEn: verb.ing,
          verbTagTr: "Fiil (V-ing)",
        };
      }
      return {
        clauseEn: `${beAux} ${subj} ${verb.ing} ${rest}`,
        highlightEn: `${beAux} ${subj} ${verb.ing}`,
        formulaEn: `${capitalizeFirst(beAux)} + Subject + V-ing?`,
        frontAuxEn: beAux,
        mainVerbEn: verb.ing,
        verbTagTr: "Fiil (V-ing)",
      };
    }

    if (state.tense === "past") {
      const didNeg = formal ? "did not" : "didn't";
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${verb.past} ${rest}`,
          highlightEn: verb.past,
          formulaEn: "Subject + V2",
          mainVerbEn: verb.past,
          verbTagTr: "Fiil (V2)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${didNeg} ${verb.base} ${rest}`,
          highlightEn: `${didNeg} ${verb.base}`,
          formulaEn: `Subject + ${didNeg} + V1`,
          midAuxEn: didNeg,
          mainVerbEn: verb.base,
          verbTagTr: "Fiil (V1)",
        };
      }
      return {
        clauseEn: `did ${subj} ${verb.base} ${rest}`,
        highlightEn: `did ${subj} ${verb.base}`,
        formulaEn: "Did + Subject + V1?",
        frontAuxEn: "did",
        mainVerbEn: verb.base,
        verbTagTr: "Fiil (V1)",
      };
    }

    if (state.tense === "past-continuous") {
      const beAux = isPlural ? "were" : "was";
      const beNeg = formal
        ? isPlural
          ? "were not"
          : "was not"
        : isPlural
          ? "weren't"
          : "wasn't";
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${beAux} ${verb.ing} ${rest}`,
          highlightEn: `${beAux} ${verb.ing}`,
          formulaEn: `Subject + ${beAux} + V-ing`,
          midAuxEn: beAux,
          mainVerbEn: verb.ing,
          verbTagTr: "Fiil (V-ing)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${beNeg} ${verb.ing} ${rest}`,
          highlightEn: `${beNeg} ${verb.ing}`,
          formulaEn: `Subject + ${beNeg} + V-ing`,
          midAuxEn: beNeg,
          mainVerbEn: verb.ing,
          verbTagTr: "Fiil (V-ing)",
        };
      }
      return {
        clauseEn: `${beAux} ${subj} ${verb.ing} ${rest}`,
        highlightEn: `${beAux} ${subj} ${verb.ing}`,
        formulaEn: `${capitalizeFirst(beAux)} + Subject + V-ing?`,
        frontAuxEn: beAux,
        mainVerbEn: verb.ing,
        verbTagTr: "Fiil (V-ing)",
      };
    }

    if (state.tense === "present-perfect") {
      const haveAux = isPlural ? "have" : "has";
      const haveNeg = formal
        ? isPlural
          ? "have not"
          : "has not"
        : isPlural
          ? "haven't"
          : "hasn't";
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${haveAux} ${verb.pp} ${rest}`,
          highlightEn: `${haveAux} ${verb.pp}`,
          formulaEn: `Subject + ${haveAux} + V3`,
          midAuxEn: haveAux,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${haveNeg} ${verb.pp} ${rest}`,
          highlightEn: `${haveNeg} ${verb.pp}`,
          formulaEn: `Subject + ${haveNeg} + V3`,
          midAuxEn: haveNeg,
          mainVerbEn: verb.pp,
          verbTagTr: "Fiil (V3)",
        };
      }
      return {
        clauseEn: `${haveAux} ${subj} ${verb.pp} ${rest}`,
        highlightEn: `${haveAux} ${subj} ${verb.pp}`,
        formulaEn: `${capitalizeFirst(haveAux)} + Subject + V3?`,
        frontAuxEn: haveAux,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }

    // future active
    const willNeg = formal ? "will not" : "won't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} will ${verb.base} ${rest}`,
        highlightEn: `will ${verb.base}`,
        formulaEn: "Subject + will + V1",
        midAuxEn: "will",
        mainVerbEn: verb.base,
        verbTagTr: "Fiil (V1)",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${willNeg} ${verb.base} ${rest}`,
        highlightEn: `${willNeg} ${verb.base}`,
        formulaEn: `Subject + ${willNeg} + V1`,
        midAuxEn: willNeg,
        mainVerbEn: verb.base,
        verbTagTr: "Fiil (V1)",
      };
    }
    return {
      clauseEn: `will ${subj} ${verb.base} ${rest}`,
      highlightEn: `will ${subj} ${verb.base}`,
      formulaEn: "Will + Subject + V1?",
      frontAuxEn: "will",
      mainVerbEn: verb.base,
      verbTagTr: "Fiil (V1)",
    };
  }

  // ── 4. EDİLGEN ÇATI (PASSIVE VOICE) × 6 ZAMAN × 3 KİP ──
  if (state.tense === "present") {
    const beAux = isPlural ? "are" : "is";
    const beNeg = formal
      ? isPlural
        ? "are not"
        : "is not"
      : isPlural
        ? "aren't"
        : "isn't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} ${beAux} ${verb.pp} ${rest}`,
        highlightEn: `${beAux} ${verb.pp}`,
        formulaEn: `Object + ${beAux} + V3`,
        midAuxEn: beAux,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${beNeg} ${verb.pp} ${rest}`,
        highlightEn: `${beNeg} ${verb.pp}`,
        formulaEn: `Object + ${beNeg} + V3`,
        midAuxEn: beNeg,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    return {
      clauseEn: `${beAux} ${subj} ${verb.pp} ${rest}`,
      highlightEn: `${beAux} ${subj} ${verb.pp}`,
      formulaEn: `${capitalizeFirst(beAux)} + Object + V3?`,
      frontAuxEn: beAux,
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }

  if (state.tense === "present-continuous") {
    const beAux = isPlural ? "are" : "is";
    const beNeg = formal
      ? isPlural
        ? "are not"
        : "is not"
      : isPlural
        ? "aren't"
        : "isn't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} ${beAux} being ${verb.pp} ${rest}`,
        highlightEn: `${beAux} being ${verb.pp}`,
        formulaEn: `Object + ${beAux} being + V3`,
        midAuxEn: `${beAux} being`,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${beNeg} being ${verb.pp} ${rest}`,
        highlightEn: `${beNeg} being ${verb.pp}`,
        formulaEn: `Object + ${beNeg} being + V3`,
        midAuxEn: `${beNeg} being`,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    return {
      clauseEn: `${beAux} ${subj} being ${verb.pp} ${rest}`,
      highlightEn: `${beAux} ${subj} being ${verb.pp}`,
      formulaEn: `${capitalizeFirst(beAux)} + Object + being + V3?`,
      frontAuxEn: beAux,
      midAuxEn: "being",
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }

  if (state.tense === "past") {
    const beAux = isPlural ? "were" : "was";
    const beNeg = formal
      ? isPlural
        ? "were not"
        : "was not"
      : isPlural
        ? "weren't"
        : "wasn't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} ${beAux} ${verb.pp} ${rest}`,
        highlightEn: `${beAux} ${verb.pp}`,
        formulaEn: `Object + ${beAux} + V3`,
        midAuxEn: beAux,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${beNeg} ${verb.pp} ${rest}`,
        highlightEn: `${beNeg} ${verb.pp}`,
        formulaEn: `Object + ${beNeg} + V3`,
        midAuxEn: beNeg,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    return {
      clauseEn: `${beAux} ${subj} ${verb.pp} ${rest}`,
      highlightEn: `${beAux} ${subj} ${verb.pp}`,
      formulaEn: `${capitalizeFirst(beAux)} + Object + V3?`,
      frontAuxEn: beAux,
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }

  if (state.tense === "past-continuous") {
    const beAux = isPlural ? "were" : "was";
    const beNeg = formal
      ? isPlural
        ? "were not"
        : "was not"
      : isPlural
        ? "weren't"
        : "wasn't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} ${beAux} being ${verb.pp} ${rest}`,
        highlightEn: `${beAux} being ${verb.pp}`,
        formulaEn: `Object + ${beAux} being + V3`,
        midAuxEn: `${beAux} being`,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${beNeg} being ${verb.pp} ${rest}`,
        highlightEn: `${beNeg} being ${verb.pp}`,
        formulaEn: `Object + ${beNeg} being + V3`,
        midAuxEn: `${beNeg} being`,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    return {
      clauseEn: `${beAux} ${subj} being ${verb.pp} ${rest}`,
      highlightEn: `${beAux} ${subj} being ${verb.pp}`,
      formulaEn: `${capitalizeFirst(beAux)} + Object + being + V3?`,
      frontAuxEn: beAux,
      midAuxEn: "being",
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }

  if (state.tense === "present-perfect") {
    const haveAux = isPlural ? "have" : "has";
    const haveNeg = formal
      ? isPlural
        ? "have not"
        : "has not"
      : isPlural
        ? "haven't"
        : "hasn't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} ${haveAux} been ${verb.pp} ${rest}`,
        highlightEn: `${haveAux} been ${verb.pp}`,
        formulaEn: `Object + ${haveAux} been + V3`,
        midAuxEn: `${haveAux} been`,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${haveNeg} been ${verb.pp} ${rest}`,
        highlightEn: `${haveNeg} been ${verb.pp}`,
        formulaEn: `Object + ${haveNeg} been + V3`,
        midAuxEn: `${haveNeg} been`,
        mainVerbEn: verb.pp,
        verbTagTr: "Fiil (V3)",
      };
    }
    return {
      clauseEn: `${haveAux} ${subj} been ${verb.pp} ${rest}`,
      highlightEn: `${haveAux} ${subj} been ${verb.pp}`,
      formulaEn: `${capitalizeFirst(haveAux)} + Object + been + V3?`,
      frontAuxEn: haveAux,
      midAuxEn: "been",
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }

  // future passive
  const willNeg = formal ? "will not" : "won't";
  if (state.polarity === "positive") {
    return {
      clauseEn: `${subj} will be ${verb.pp} ${rest}`,
      highlightEn: `will be ${verb.pp}`,
      formulaEn: "Object + will be + V3",
      midAuxEn: "will be",
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }
  if (state.polarity === "negative") {
    return {
      clauseEn: `${subj} ${willNeg} be ${verb.pp} ${rest}`,
      highlightEn: `${willNeg} be ${verb.pp}`,
      formulaEn: `Object + ${willNeg} be + V3`,
      midAuxEn: `${willNeg} be`,
      mainVerbEn: verb.pp,
      verbTagTr: "Fiil (V3)",
    };
  }
  return {
    clauseEn: `will ${subj} be ${verb.pp} ${rest}`,
    highlightEn: `will ${subj} be ${verb.pp}`,
    formulaEn: "Will + Object + be + V3?",
    frontAuxEn: "will",
    midAuxEn: "be",
    mainVerbEn: verb.pp,
    verbTagTr: "Fiil (V3)",
  };
}

function buildBlueprintSlots(
  core: MutatorCoreSentence,
  state: MutatorState,
  clause: ClauseBuildOutput
): MutatorBlueprintSlot[] {
  const slots: MutatorBlueprintSlot[] = [];
  const isPassive = state.voice === "passive";
  const hasCondition = state.condition !== "real";
  const punct = state.polarity === "question" ? "?" : ".";

  if (state.condition === "second") {
    slots.push({
      role: "condition",
      labelTr: "Koşul (If · V2)",
      tokenEn: `${capitalizeFirst(core.ifSecondEn)},`,
    });
  } else if (state.condition === "third") {
    slots.push({
      role: "condition",
      labelTr: "Koşul (If · had V3)",
      tokenEn: `${capitalizeFirst(core.ifThirdEn)},`,
    });
  }

  const startsSentence = !hasCondition;

  if (clause.frontAuxEn) {
    slots.push({
      role: "aux",
      labelTr: "Yardımcı (Soru)",
      tokenEn: startsSentence
        ? capitalizeFirst(clause.frontAuxEn)
        : clause.frontAuxEn,
    });
  }

  const headPhrase = isPassive ? core.objectEn : core.subjectEn;
  const shouldCapHead = startsSentence && !clause.frontAuxEn;
  slots.push({
    role: "subject",
    labelTr: isPassive ? "Nesne → Özne" : "Özne",
    tokenEn: shouldCapHead ? capitalizeFirst(headPhrase) : headPhrase,
    swapped: isPassive,
  });

  if (clause.midAuxEn) {
    slots.push({
      role: "aux",
      labelTr:
        resolveModal(state) !== "none" && !hasCondition
          ? isPassive
            ? "Modal + be"
            : "Modal"
          : "Yardımcı",
      tokenEn: clause.midAuxEn,
    });
  }

  slots.push({
    role: "verb",
    labelTr: clause.verbTagTr,
    tokenEn: clause.mainVerbEn,
  });

  if (isPassive) {
    slots.push({
      role: "agent",
      labelTr: "Yapan (by)",
      tokenEn: `by ${core.subjectEn}`,
      swapped: true,
    });
  } else {
    slots.push({
      role: "object",
      labelTr: "Nesne",
      tokenEn: core.objectEn,
    });
  }

  slots.push({
    role: "tail",
    labelTr: "Zaman · Bağlam",
    tokenEn: `${core.tailEn}${punct}`,
  });

  return slots;
}

function buildCommonMistake(
  core: MutatorCoreSentence,
  state: MutatorState,
  rightEn: string
): MutatorCommonMistake {
  const verb = state.register === "formal" ? core.formalVerb : core.casualVerb;
  const modal = resolveModal(state);
  const subj = state.voice === "active" ? core.subjectEn : core.objectEn;
  const isPlural =
    state.voice === "active" ? core.subjectPlural : core.objectPlural;
  const rest =
    state.voice === "active"
      ? `${core.objectEn} ${core.tailEn}`
      : `by ${core.subjectEn} ${core.tailEn}`;

  // 1. Conditionals: "If ... would" trap
  if (state.condition === "second") {
    const wrongIf = core.ifSecondEn.replace(
      /^if\s+([a-z\s]+?)\s+(had|were|agreed|funded|reached)\b/i,
      "If $1 would $2"
    );
    const wrongClause =
      wrongIf.toLowerCase() !== core.ifSecondEn.toLowerCase()
        ? `${capitalizeFirst(wrongIf)}, ${subj} would ${state.voice === "passive" ? `be ${verb.pp}` : verb.base} ${rest}.`
        : `${capitalizeFirst(core.ifSecondEn)}, ${subj} will ${state.voice === "passive" ? `be ${verb.pp}` : verb.base} ${rest}.`;
    return {
      wrongEn: cleanSpaces(wrongClause),
      rightEn,
      whyTr:
        "2nd Conditional yapısında 'if' yan cümleciğine 'would' konmaz; ana cümlede ise 'will' yerine 'would' kullanılır.",
    };
  }

  if (state.condition === "third") {
    const wrongIf = core.ifThirdEn.replace(/\bhad\b/i, "would have");
    return {
      wrongEn: cleanSpaces(
        `${capitalizeFirst(wrongIf)}, ${subj} would have ${state.voice === "passive" ? `been ${verb.pp}` : verb.pp} ${rest}.`
      ),
      rightEn,
      whyTr:
        "3rd Conditional'da 'if' tarafı mutlaka 'had + V3' kalır; 'would have' yalnızca sonuç cümlesinde kullanılır.",
    };
  }

  // 2. Modals: "modal + to" (active) or missing "be" (passive)
  if (modal !== "none") {
    if (state.voice === "passive") {
      return {
        wrongEn: cleanSpaces(
          `${capitalizeFirst(subj)} ${modal} ${verb.pp} ${rest}.`
        ),
        rightEn,
        whyTr:
          `Edilgen modal yapılarda '${modal}' sonrası 'be' asla atlanamaz: '${modal} be + V3' (${modal} be ${verb.pp}).`,
      };
    }
    return {
      wrongEn: cleanSpaces(
        `${capitalizeFirst(subj)} ${modal} to ${verb.base} ${rest}.`
      ),
      rightEn,
      whyTr:
        `Modal fiillerden (${modal}) sonra 'to' gelmez; fiil doğrudan yalın (V1: '${verb.base}') kullanılır.`,
    };
  }

  // 3. Passive Continuous: "is building by..." instead of "is being built"
  if (
    state.voice === "passive" &&
    (state.tense === "present-continuous" || state.tense === "past-continuous")
  ) {
    const beAux =
      state.tense === "present-continuous"
        ? isPlural
          ? "are"
          : "is"
        : isPlural
          ? "were"
          : "was";
    return {
      wrongEn: cleanSpaces(
        `${capitalizeFirst(subj)} ${beAux} ${verb.ing} ${rest}.`
      ),
      rightEn,
      whyTr:
        `Sürekli edilgen çatıda '${beAux} being + V3' (${beAux} being ${verb.pp}) gerekir; 'being' atlanırsa özne işi kendisi yapıyormuş gibi görünür.`,
    };
  }

  // 4. Other Passive tenses: missing be / using V1 instead of V3
  if (state.voice === "passive") {
    if (state.tense === "present-perfect") {
      const haveAux = isPlural ? "have" : "has";
      return {
        wrongEn: cleanSpaces(
          `${capitalizeFirst(subj)} ${haveAux} ${verb.pp} ${rest}.`
        ),
        rightEn,
        whyTr:
          `Present Perfect edilgen çatıda 'been' zorunludur: '${haveAux} been + V3' (${haveAux} been ${verb.pp}).`,
      };
    }
    if (state.tense === "future") {
      return {
        wrongEn: cleanSpaces(`${capitalizeFirst(subj)} will ${verb.pp} ${rest}.`),
        rightEn,
        whyTr:
          `Gelecek zaman edilgen yapıda 'will' ile V3 arasına mutlaka 'be' konur: 'will be + V3' (will be ${verb.pp}).`,
      };
    }
    const beAux =
      state.tense === "past"
        ? isPlural
          ? "were"
          : "was"
        : isPlural
          ? "are"
          : "is";
    const wrongVerb = verb.base !== verb.pp ? verb.base : verb.ing;
    return {
      wrongEn: cleanSpaces(
        `${capitalizeFirst(subj)} ${beAux} ${wrongVerb} ${rest}.`
      ),
      rightEn,
      whyTr:
        `Edilgen çatıda '${beAux}' sonrasında fiil mutlaka 3. hâlde (V3: '${verb.pp}') kullanılır.`,
    };
  }

  // 5. Active Polarity & Tense Traps
  if (state.tense === "past" && state.polarity !== "positive") {
    const wrongMain = verb.past !== verb.base ? verb.past : `${verb.base}s`;
    const wrongSentence =
      state.polarity === "negative"
        ? `${capitalizeFirst(subj)} didn't ${wrongMain} ${rest}.`
        : `Did ${subj} ${wrongMain} ${rest}?`;
    return {
      wrongEn: cleanSpaces(wrongSentence),
      rightEn,
      whyTr:
        "Geçmiş zamanı 'did / didn't' zaten taşır; ana fiil ikinci kez çekimlenmez, yalın hâle (V1) döner.",
    };
  }

  if (state.tense === "present" && state.polarity !== "positive") {
    const wrongSentence =
      state.polarity === "negative"
        ? `${capitalizeFirst(subj)} ${isPlural ? "don't" : "doesn't"} ${verb.third} ${rest}.`
        : `${isPlural ? "Do" : "Does"} ${subj} ${verb.third} ${rest}?`;
    return {
      wrongEn: cleanSpaces(wrongSentence),
      rightEn,
      whyTr:
        "'Do / Does' yardımcı fiili devredeyken ana fiil asla '-s' almaz; her zaman yalın (V1) kalır.",
    };
  }

  if (state.tense === "present" && state.polarity === "positive") {
    const wrongVerb = isPlural ? verb.third : verb.base;
    return {
      wrongEn: cleanSpaces(`${capitalizeFirst(subj)} ${wrongVerb} ${rest}.`),
      rightEn,
      whyTr: isPlural
        ? `Çoğul özne ('${subj}') ile geniş zamanda fiile '-s' eklenmez ('${verb.base}').`
        : `Tekil özne ('${subj}') ile olumlu geniş zamanda fiil mutlaka '-s' alır ('${verb.third}').`,
    };
  }

  if (state.tense === "present-continuous" || state.tense === "past-continuous") {
    return {
      wrongEn: cleanSpaces(`${capitalizeFirst(subj)} ${verb.ing} ${rest}.`),
      rightEn,
      whyTr:
        "Sürekli zamanlarda 'V-ing' tek başına yüklem olamaz; önüne mutlaka 'is/are' veya 'was/were' yardımcı fiili gelir.",
    };
  }

  if (state.tense === "present-perfect") {
    const wrongHave = isPlural ? "has" : "have";
    return {
      wrongEn: cleanSpaces(
        `${capitalizeFirst(subj)} ${wrongHave} ${verb.pp} ${rest}.`
      ),
      rightEn,
      whyTr: isPlural
        ? `Çoğul özne ('${subj}') Present Perfect'te 'has' değil 'have + V3' alır.`
        : `Tekil özne ('${subj}') Present Perfect'te 'have' değil 'has + V3' alır.`,
    };
  }

  if (state.tense === "past" && state.polarity === "positive") {
    const wrongVerb = verb.base !== verb.past ? verb.base : verb.ing;
    return {
      wrongEn: cleanSpaces(`${capitalizeFirst(subj)} ${wrongVerb} ${rest}.`),
      rightEn,
      whyTr: `Olumlu geçmiş zamanda fiil doğrudan 2. hâle (V2: '${verb.past}') geçer; yardımcı 'did' konmaz.`,
    };
  }

  // Future active
  return {
    wrongEn: cleanSpaces(
      `${capitalizeFirst(subj)} will to ${verb.base} ${rest}.`
    ),
    rightEn,
    whyTr: `'will' yardımcı fiilinden sonra 'to' konmaz; fiil doğrudan yalın (V1: '${verb.base}') gelir.`,
  };
}

function buildTurkishTranslation(
  core: MutatorCoreSentence,
  state: MutatorState
): string {
  const verb = state.register === "formal" ? core.formalVerb : core.casualVerb;
  const isActive = state.voice === "active";
  const modal = resolveModal(state);
  const prefix =
    state.condition === "second"
      ? `${core.ifSecondTr}, `
      : state.condition === "third"
        ? `${core.ifThirdTr}, `
        : "";

  const baseCore = isActive
    ? `${core.subjectTr} ${core.objectAccTr} ${core.tailTr}`
    : `${core.objectTr} ${core.subjectTr.toLocaleLowerCase("tr")} tarafından ${core.tailTr}`;

  let finalVerb: string;

  if (state.condition === "second") {
    const aorist = isActive ? verb.trStemPresent : verb.trPassivePresent;
    if (state.polarity === "negative") {
      const negAorist = negateTurkishPresent(aorist);
      finalVerb = `${appendTurkishPastCopula(negAorist)}.`;
    } else if (state.polarity === "question") {
      finalVerb = `${aorist} ${getTurkishPastQuestionParticle(aorist)}`;
    } else {
      finalVerb = `${appendTurkishPastCopula(aorist)}.`;
    }
  } else if (state.condition === "third") {
    const future = isActive ? verb.trStemFuture : verb.trPassiveFuture;
    if (state.polarity === "negative") {
      const negFut = negateTurkishFuture(future);
      finalVerb = `${negFut.endsWith("ecek") ? `${negFut}ti` : `${negFut}tı`}.`;
    } else if (state.polarity === "question") {
      finalVerb = `${future} ${getTurkishPastQuestionParticle(future)}`;
    } else {
      finalVerb = `${future.endsWith("ecek") ? `${future}ti` : `${future}tı`}.`;
    }
  } else if (modal !== "none") {
    const inf = isActive ? verb.trInfActive : verb.trInfPassive;
    finalVerb = buildTurkishModalVerb(inf, modal, state.polarity);
  } else if (state.tense === "present") {
    const pos = isActive ? verb.trStemPresent : verb.trPassivePresent;
    finalVerb =
      state.polarity === "negative"
        ? `${negateTurkishPresent(pos)}.`
        : state.polarity === "question"
          ? `${pos} ${getTurkishQuestionParticle(pos)}`
          : `${pos}.`;
  } else if (state.tense === "present-continuous") {
    const pos = isActive ? verb.trStemPresentCont : verb.trPassivePresentCont;
    const inf = isActive ? verb.trInfActive : verb.trInfPassive;
    finalVerb =
      state.polarity === "negative"
        ? `${buildTurkishContinuousNegative(inf)}.`
        : state.polarity === "question"
          ? `${pos} mu?`
          : `${pos}.`;
  } else if (state.tense === "past") {
    const pos = isActive ? verb.trStemPast : verb.trPassivePast;
    finalVerb =
      state.polarity === "negative"
        ? `${negateTurkishPast(pos)}.`
        : state.polarity === "question"
          ? `${pos} ${getTurkishQuestionParticle(pos)}`
          : `${pos}.`;
  } else if (state.tense === "past-continuous") {
    const pos = isActive ? verb.trStemPresentCont : verb.trPassivePresentCont;
    const inf = isActive ? verb.trInfActive : verb.trInfPassive;
    finalVerb =
      state.polarity === "negative"
        ? `${buildTurkishContinuousNegative(inf)}du.`
        : state.polarity === "question"
          ? `${pos} muydu?`
          : `${pos}du.`;
  } else if (state.tense === "present-perfect") {
    const pos = isActive ? verb.trStemPerfect : verb.trPassivePerfect;
    finalVerb =
      state.polarity === "negative"
        ? `${negateTurkishPerfect(pos)}.`
        : state.polarity === "question"
          ? `${pos} ${getTurkishQuestionParticle(pos)}`
          : `${pos}.`;
  } else {
    const pos = isActive ? verb.trStemFuture : verb.trPassiveFuture;
    finalVerb =
      state.polarity === "negative"
        ? `${negateTurkishFuture(pos)}.`
        : state.polarity === "question"
          ? `${pos} ${getTurkishQuestionParticle(pos)}`
          : `${pos}.`;
  }

  const raw = prefix
    ? `${prefix}${baseCore.charAt(0).toLocaleLowerCase("tr")}${baseCore.slice(1)} ${finalVerb}`
    : `${baseCore} ${finalVerb}`;

  return cleanSpaces(raw);
}

const TENSE_LABELS_TR: Record<MutatorTense, string> = {
  present: "Geniş Zaman (Present Simple)",
  "present-continuous": "Şimdiki Zaman (Present Continuous)",
  past: "Geçmiş Zaman (Past Simple)",
  "past-continuous": "Geçmiş Süren Zaman (Past Continuous)",
  "present-perfect": "Present Perfect",
  future: "Gelecek Zaman (Future Simple)",
};

const MODAL_LABELS_TR: Record<Exclude<MutatorModal, "none">, string> = {
  can: "can (yetenek / olasılık)",
  should: "should (öneri / beklenti)",
  must: "must (güçlü zorunluluk)",
};

function buildMutationExplanation(
  core: MutatorCoreSentence,
  state: MutatorState
): string {
  const verb = state.register === "formal" ? core.formalVerb : core.casualVerb;
  const modal = resolveModal(state);
  const parts: string[] = [];

  if (state.condition === "second") {
    parts.push(
      "2nd Conditional (hayali koşul) aktif olduğu için ana cümle 'would + V1 / would be + V3' kalıbına kilitlendi."
    );
  } else if (state.condition === "third") {
    parts.push(
      "3rd Conditional (geçmiş pişmanlık) aktif olduğu için ana cümle 'would have + V3 / would have been + V3' kalıbına kilitlendi."
    );
  } else if (modal !== "none") {
    parts.push(
      `${MODAL_LABELS_TR[modal]} kipi seçili: fiil ${
        state.voice === "passive"
          ? `'${modal} be + V3' (${verb.pp})`
          : `'${modal} + V1' (${verb.base})`
      } yapısında kuruldu.`
    );
  } else if (state.tense === "present-continuous") {
    parts.push(
      state.voice === "passive"
        ? `Şimdiki zaman edilgende eylemin tam şu an sürdüğünü göstermek için 'is/are being + V3' (${verb.pp}) kullanıldı.`
        : `Şimdiki zamanda eylem tam şu an sürdüğü için 'is/are + V-ing' (${verb.ing}) kuruldu.`
    );
  } else if (state.tense === "past-continuous") {
    parts.push(
      state.voice === "passive"
        ? `Geçmiş süren edilgende o anda sürmekte olan işlem 'was/were being + V3' (${verb.pp}) ile ifade edildi.`
        : `Geçmişte belirli bir anda süren eylem 'was/were + V-ing' (${verb.ing}) ile kuruldu.`
    );
  } else if (state.tense === "past") {
    parts.push(
      state.voice === "passive"
        ? `Geçmiş zaman edilgende 'was/were + V3' (${verb.pp}) kuruldu.`
        : state.polarity === "positive"
          ? `Geçmiş zaman olumlu cümlede fiil doğrudan V2 ('${verb.past}') biçimine geçti.`
          : `Geçmiş zaman olumsuz/soruda zamanı 'did' üstlendiği için ana fiil yalın V1 ('${verb.base}') kaldı.`
    );
  } else if (state.tense === "present-perfect") {
    parts.push(
      state.voice === "passive"
        ? `Present Perfect edilgende 'have/has been + V3' (${verb.pp}) ile geçmişten bugüne uzanan sonuç kuruldu.`
        : `Present Perfect geçmişte tamamlanıp sonucu şu an geçerli olan eylemi 'have/has + V3' (${verb.pp}) ile bağladı.`
    );
  } else if (state.tense === "future") {
    parts.push(
      state.voice === "passive"
        ? `Gelecek zaman edilgende 'will be + V3' (${verb.pp}) kuruldu.`
        : `Gelecek zamanda 'will + V1' (${verb.base}) kalıbı kuruldu.`
    );
  } else {
    parts.push(
      state.voice === "passive"
        ? `Geniş zaman edilgende 'is/are + V3' (${verb.pp}) kuruldu.`
        : `Geniş zamanda alışkanlık veya düzenli akış '${core.subjectPlural ? verb.base : verb.third}' ile ifade edildi.`
    );
  }

  if (state.voice === "passive") {
    parts.push(
      `Edilgen çatıda nesne (“${core.objectEn}”) özne koltuğuna geçti; işi yapan “by ${core.subjectEn}” ile sona taşındı.`
    );
  }

  if (state.polarity === "question") {
    parts.push(
      "Soru kipinde yardımcı fiil öznenin önüne taşınarak devrik soru sırası kuruldu."
    );
  } else if (state.polarity === "negative") {
    parts.push(
      state.register === "formal"
        ? "Resmi üslupta kısaltma yerine açık olumsuzluk ('not' / 'cannot') kullanıldı."
        : "Günlük üslupta doğal konuşma akışı için kısaltmalı olumsuzluk kullanıldı."
    );
  }

  if (state.register === "formal") {
    parts.push(
      `Resmi üslupta günlük “${core.casualVerb.base}” yerine “${core.formalVerb.base}” fiili seçildi.`
    );
  }

  return parts.join(" ");
}

/**
 * Kullanıcının son dokunuşunda TAM OLARAK hangi eksenin değiştiğini tespit edip
 * doğrudan o dönüşümü açıklayan odaklı Türkçe geri bildirim üretir.
 */
export function explainMutationDelta(
  core: MutatorCoreSentence,
  prevState: MutatorState | null,
  nextState: MutatorState
): string {
  if (!prevState) {
    return buildMutationExplanation(core, nextState);
  }

  const prevModal = resolveModal(prevState);
  const nextModal = resolveModal(nextState);
  const changedAxes: string[] = [];
  if (prevState.tense !== nextState.tense) changedAxes.push("tense");
  if (prevState.voice !== nextState.voice) changedAxes.push("voice");
  if (prevState.polarity !== nextState.polarity) changedAxes.push("polarity");
  if (prevModal !== nextModal) changedAxes.push("modal");
  if (prevState.condition !== nextState.condition) changedAxes.push("condition");
  if (prevState.register !== nextState.register) changedAxes.push("register");

  if (changedAxes.length === 0 || changedAxes.length > 1) {
    return buildMutationExplanation(core, nextState);
  }

  const axis = changedAxes[0];
  const verb = nextState.register === "formal" ? core.formalVerb : core.casualVerb;
  const nextClause = buildMainClauseEnglish(core, nextState);

  if (axis === "tense") {
    return `${TENSE_LABELS_TR[prevState.tense]} → ${TENSE_LABELS_TR[nextState.tense]}: Fiil bloğu '${nextClause.highlightEn}' biçimine dönüştü (${nextClause.formulaEn}).`;
  }

  if (axis === "voice") {
    if (nextState.voice === "passive") {
      return `Etken → Edilgen Çatı: Nesne (“${core.objectEn}”) cümle başına taşındı, işi yapan “by ${core.subjectEn}” ile sona alındı ve fiil V3 ('${verb.pp}') oldu.`;
    }
    return `Edilgen → Etken Çatı: İşi yapan (“${core.subjectEn}”) tekrar özne koltuğuna döndü ve nesne (“${core.objectEn}”) fiilden sonraya geçti.`;
  }

  if (axis === "polarity") {
    if (nextState.polarity === "question") {
      return `Soru Kipine Geçiş: Yardımcı fiil ('${nextClause.frontAuxEn}') öznenin önüne taşınarak İngilizce devrik soru sırası kuruldu.`;
    }
    if (nextState.polarity === "negative") {
      const contractionNote =
        nextState.register === "formal"
          ? "Resmi üslup açık olduğu için kısaltmasız 'not' biçimi kullanıldı."
          : "Günlük üslup açık olduğu için doğal kısaltmalı biçim kullanıldı.";
      return `Olumsuz Kipe Geçiş: Yardımcı fiile olumsuzluk eklendi ('${nextClause.midAuxEn}'). ${contractionNote}`;
    }
    return `Olumlu Kipe Dönüş: Olumsuzluk veya soru devriği kaldırılarak düz bildirim sırası (${nextClause.formulaEn}) kuruldu.`;
  }

  if (axis === "modal") {
    if (nextModal === "none") {
      return `Modal Kaldırıldı: Cümle yeniden zaman eksenine (${TENSE_LABELS_TR[nextState.tense]}) bağlandı.`;
    }
    return `Modal Eklendi (${MODAL_LABELS_TR[nextModal]}): ${
      nextState.voice === "passive"
        ? `Edilgen yapıda '${nextModal} be + V3' (${nextModal} be ${verb.pp}) kuruldu`
        : `Modal sonrası fiil yalın (V1: '${verb.base}') kaldı`
    }; zaman anahtarı bu nedenle kilitlendi.`;
  }

  if (axis === "condition") {
    if (nextState.condition === "second") {
      return "2nd Conditional (Hayali Şimdi): 'If + V2' yan cümleciği eklendi; ana cümle 'would' yapısına kilitlendi.";
    }
    if (nextState.condition === "third") {
      return "3rd Conditional (Geçmiş Pişmanlık): 'If + had + V3' yan cümleciği eklendi; ana cümle 'would have + V3' yapısına kilitlendi.";
    }
    return `Gerçek Kipe Dönüş: Koşul yan cümleciği kaldırıldı; zaman${nextModal !== "none" ? " (modal aktif)" : ""} kontrolü yeniden açıldı.`;
  }

  // register
  if (nextState.register === "formal") {
    return `Resmi / Akademik Üslup: Günlük “${core.casualVerb.base}” yerine daha güçlü “${core.formalVerb.base}” fiili seçildi${
      nextState.polarity === "negative"
        ? " ve olumsuzluk kısaltması açık ('not') yazıldı."
        : "."
    }`;
  }
  return `Günlük Üslup: Resmi “${core.formalVerb.base}” yerine doğal günlük “${core.casualVerb.base}” fiiline dönüldü${
    nextState.polarity === "negative"
      ? " ve doğal konuşma kısaltması kullanıldı."
      : "."
  }`;
}

/**
 * Verilen çekirdek cümle + 6 eksen durumundan morfolojik olarak tam cümle,
 * cümle mimarisi blokları ve Doğru/Yanlış rehberi üretir.
 */
export function mutateSentence(
  core: MutatorCoreSentence,
  state: MutatorState
): MutatedSentenceResult {
  const modal = resolveModal(state);
  const clause = buildMainClauseEnglish(core, state);
  const punctuation = state.polarity === "question" ? "?" : ".";

  let fullEn: string;
  if (state.condition === "second") {
    fullEn = `${capitalizeFirst(core.ifSecondEn)}, ${clause.clauseEn}${punctuation}`;
  } else if (state.condition === "third") {
    fullEn = `${capitalizeFirst(core.ifThirdEn)}, ${clause.clauseEn}${punctuation}`;
  } else {
    fullEn = `${capitalizeFirst(clause.clauseEn)}${punctuation}`;
  }

  const en = cleanSpaces(fullEn);
  const tenseLockedByCondition = state.condition !== "real";
  const tenseLockedByModal = !tenseLockedByCondition && modal !== "none";

  return {
    en,
    tr: buildTurkishTranslation(core, state),
    formulaEn: clause.formulaEn,
    highlightEn: clause.highlightEn,
    explanationTr: buildMutationExplanation(core, state),
    tenseLockedByCondition,
    tenseLockedByModal,
    slots: buildBlueprintSlots(core, state, clause),
    commonMistake: buildCommonMistake(core, state, en),
  };
}

/**
 * Önceki cümle ile yeni mutasyon arasındaki değişen, eklenen veya sırası kayan
 * kelimeleri LCS (Longest Common Subsequence) dizilim farkıyla işaretler.
 */
export function diffMutatedSentence(
  previousEn: string | null,
  currentEn: string
): DiffToken[] {
  const currentWords = currentEn.split(/\s+/).filter(Boolean);
  if (!previousEn) {
    return currentWords.map((word) => ({ word, kind: "same" }));
  }

  const prevWords = previousEn.split(/\s+/).filter(Boolean);
  const normalize = (w: string) =>
    w.toLowerCase().replace(/[^a-z0-9']/g, "");
  const prevNorm = prevWords.map(normalize);
  const currNorm = currentWords.map(normalize);

  const m = prevNorm.length;
  const n = currNorm.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (prevNorm[i] === currNorm[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const matchedCurr = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (prevNorm[i] === currNorm[j]) {
      matchedCurr.add(j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  return currentWords.map((word, idx) => {
    if (!matchedCurr.has(idx)) {
      return { word, kind: "changed" };
    }
    if (
      idx === currentWords.length - 1 &&
      prevWords.length > 0 &&
      word.slice(-1) !== prevWords[prevWords.length - 1].slice(-1) &&
      /[.?]$/.test(word)
    ) {
      return { word, kind: "changed" };
    }
    return { word, kind: "same" };
  });
}

function normalizePredictionWords(text: string): string[] {
  return text
    .replace(/[’‘`]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function expandContractionsForCompare(text: string): string {
  return text
    .replace(/[’‘`]/g, "'")
    .toLowerCase()
    .replace(/\bcan't\b/g, "cannot")
    .replace(/\bwon't\b/g, "will not")
    .replace(/\bdon't\b/g, "do not")
    .replace(/\bdoesn't\b/g, "does not")
    .replace(/\bdidn't\b/g, "did not")
    .replace(/\bisn't\b/g, "is not")
    .replace(/\baren't\b/g, "are not")
    .replace(/\bwasn't\b/g, "was not")
    .replace(/\bweren't\b/g, "were not")
    .replace(/\bhaven't\b/g, "have not")
    .replace(/\bhasn't\b/g, "has not")
    .replace(/\bwouldn't\b/g, "would not")
    .replace(/\bshouldn't\b/g, "should not")
    .replace(/\bmustn't\b/g, "must not");
}

/**
 * "Kendin Tahmin Et" modunda kullanıcının yazdığı İngilizce tahmini
 * hedef cümleyle kelime kelime karşılaştırır (sahte puan üretmez).
 */
export function evaluateMutatorPrediction(
  userInput: string,
  targetEn: string
): MutatorPredictionEvaluation {
  const targetRawWords = targetEn.split(/\s+/).filter(Boolean);
  const targetNorm = normalizePredictionWords(targetEn);
  const userNorm = normalizePredictionWords(userInput);

  const isExact =
    userNorm.length === targetNorm.length &&
    targetNorm.every((w, idx) => w === userNorm[idx]);

  const expandedTarget = normalizePredictionWords(
    expandContractionsForCompare(targetEn)
  );
  const expandedUser = normalizePredictionWords(
    expandContractionsForCompare(userInput)
  );
  const isRegisterOnlyMismatch =
    !isExact &&
    expandedUser.length === expandedTarget.length &&
    expandedTarget.every((w, idx) => w === expandedUser[idx]);

  // LCS üzerinden hedef cümledeki hangi kelimelerin tuttuğunu / eksik kaldığını bul
  const m = userNorm.length;
  const n = targetNorm.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (userNorm[i] === targetNorm[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const matchedTargetIdx = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (userNorm[i] === targetNorm[j]) {
      matchedTargetIdx.add(j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  const tokens: MutatorPredictionToken[] = targetRawWords.map((word, idx) => ({
    word,
    status: matchedTargetIdx.has(idx) ? "match" : "missing",
  }));

  const matchedCount = matchedTargetIdx.size;
  const targetCount = targetRawWords.length;

  let feedbackTr: string;
  if (isExact) {
    feedbackTr = "Tam isabet! Tüm yapı ve kelime sırası birebir doğru.";
  } else if (isRegisterOnlyMismatch) {
    feedbackTr =
      "Gramer yapısı doğru! Yalnızca seçili üslup (günlük kısaltma / resmi açık yazım) farkı var.";
  } else if (userNorm.length === 0) {
    feedbackTr = "Önce İngilizce tahminini yaz ya da ipucu al.";
  } else if (matchedCount >= Math.max(1, targetCount - 2)) {
    feedbackTr =
      "Çok yaklaştın! Kırmızı işaretli kelime(ler)e bakarak yapıyı hemen netleştirebilirsin.";
  } else {
    feedbackTr =
      "Aşağıdaki kelime karşılaştırmasında eşleşen ve eksik kalan parçaları inceleyip tekrar deneyebilirsin.";
  }

  return {
    isExact,
    isRegisterOnlyMismatch,
    matchedCount,
    targetCount,
    tokens,
    feedbackTr,
  };
}
