/**
 * Canlı Cümle Mutasyon Makinesi — Tek Cümle · 8 Dönüşüm Anahtarı
 *
 * 10 zengin çekirdek cümle üzerinde 5 eksen (8 etkileşimli anahtar durumu):
 *   1. Zaman (Present / Past / Present Perfect / Future)
 *   2. Çatı (Active / Passive)
 *   3. Kip (Olumlu / Olumsuz / Soru)
 *   4. Koşul (Gerçek / Hayali 2nd Cond / Pişmanlık 3rd Cond)
 *   5. Üslup (Günlük / Resmi)
 *
 * Morfolojik olarak %100 doğru İngilizce cümle üreteci + Türkçe çeviri + kelime kelime değişim (diff) motoru.
 */

export type MutatorTense = "present" | "past" | "present-perfect" | "future";
export type MutatorVoice = "active" | "passive";
export type MutatorPolarity = "positive" | "negative" | "question";
export type MutatorCondition = "real" | "second" | "third";
export type MutatorRegister = "casual" | "formal";

export interface MutatorState {
  tense: MutatorTense;
  voice: MutatorVoice;
  polarity: MutatorPolarity;
  condition: MutatorCondition;
  register: MutatorRegister;
}

export const DEFAULT_MUTATOR_STATE: MutatorState = {
  tense: "present",
  voice: "active",
  polarity: "positive",
  condition: "real",
  register: "casual",
};

interface VerbForms {
  base: string;
  third: string;
  past: string;
  pp: string;
  trStemPresent: string;
  trStemPast: string;
  trStemPerfect: string;
  trStemFuture: string;
  trPassivePresent: string;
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
      past: "built",
      pp: "built",
      trStemPresent: "oluşturur",
      trStemPast: "oluşturdu",
      trStemPerfect: "oluşturmuş durumda",
      trStemFuture: "oluşturacak",
      trPassivePresent: "oluşturulur",
      trPassivePast: "oluşturuldu",
      trPassivePerfect: "oluşturulmuş durumda",
      trPassiveFuture: "oluşturulacak",
    },
    formalVerb: {
      base: "develop",
      third: "develops",
      past: "developed",
      pp: "developed",
      trStemPresent: "geliştirir",
      trStemPast: "geliştirdi",
      trStemPerfect: "geliştirmiş durumda",
      trStemFuture: "geliştirecek",
      trPassivePresent: "geliştirilir",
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
      past: "wrote",
      pp: "written",
      trStemPresent: "yazar",
      trStemPast: "yazdı",
      trStemPerfect: "yazmış durumda",
      trStemFuture: "yazacak",
      trPassivePresent: "yazılır",
      trPassivePast: "yazıldı",
      trPassivePerfect: "yazılmış durumda",
      trPassiveFuture: "yazılacak",
    },
    formalVerb: {
      base: "compile",
      third: "compiles",
      past: "compiled",
      pp: "compiled",
      trStemPresent: "derler",
      trStemPast: "derledi",
      trStemPerfect: "derlemiş durumda",
      trStemFuture: "derleyecek",
      trPassivePresent: "derlenir",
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
      past: "fixed",
      pp: "fixed",
      trStemPresent: "onarır",
      trStemPast: "onardı",
      trStemPerfect: "onarmış durumda",
      trStemFuture: "onaracak",
      trPassivePresent: "onarılır",
      trPassivePast: "onarıldı",
      trPassivePerfect: "onarılmış durumda",
      trPassiveFuture: "onarılacak",
    },
    formalVerb: {
      base: "restore",
      third: "restores",
      past: "restored",
      pp: "restored",
      trStemPresent: "eski haline getirir",
      trStemPast: "eski haline getirdi",
      trStemPerfect: "eski haline getirmiş durumda",
      trStemFuture: "eski haline getirecek",
      trPassivePresent: "eski haline getirilir",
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
      past: "dropped off",
      pp: "dropped off",
      trStemPresent: "bırakır",
      trStemPast: "bıraktı",
      trStemPerfect: "bırakmış durumda",
      trStemFuture: "bırakacak",
      trPassivePresent: "bırakılır",
      trPassivePast: "bırakıldı",
      trPassivePerfect: "bırakılmış durumda",
      trPassiveFuture: "bırakılacak",
    },
    formalVerb: {
      base: "deliver",
      third: "delivers",
      past: "delivered",
      pp: "delivered",
      trStemPresent: "teslim eder",
      trStemPast: "teslim etti",
      trStemPerfect: "teslim etmiş durumda",
      trStemFuture: "teslim edecek",
      trPassivePresent: "teslim edilir",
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
      past: "checked",
      pp: "checked",
      trStemPresent: "kontrol eder",
      trStemPast: "kontrol etti",
      trStemPerfect: "kontrol etmiş durumda",
      trStemFuture: "kontrol edecek",
      trPassivePresent: "kontrol edilir",
      trPassivePast: "kontrol edildi",
      trPassivePerfect: "kontrol edilmiş durumda",
      trPassiveFuture: "kontrol edilecek",
    },
    formalVerb: {
      base: "review",
      third: "reviews",
      past: "reviewed",
      pp: "reviewed",
      trStemPresent: "inceler",
      trStemPast: "inceledi",
      trStemPerfect: "incelemiş durumda",
      trStemFuture: "inceleyecek",
      trPassivePresent: "incelenir",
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
      past: "signed",
      pp: "signed",
      trStemPresent: "imzalar",
      trStemPast: "imzaladı",
      trStemPerfect: "imzalamış durumda",
      trStemFuture: "imzalayacak",
      trPassivePresent: "imzalanır",
      trPassivePast: "imzalandı",
      trPassivePerfect: "imzalanmış durumda",
      trPassiveFuture: "imzalanacak",
    },
    formalVerb: {
      base: "ratify",
      third: "ratifies",
      past: "ratified",
      pp: "ratified",
      trStemPresent: "resmen onaylar",
      trStemPast: "resmen onayladı",
      trStemPerfect: "resmen onaylamış durumda",
      trStemFuture: "resmen onaylayacak",
      trPassivePresent: "resmen onaylanır",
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
      past: "made",
      pp: "made",
      trStemPresent: "yapar",
      trStemPast: "yaptı",
      trStemPerfect: "yapmış durumda",
      trStemFuture: "yapacak",
      trPassivePresent: "yapılır",
      trPassivePast: "yapıldı",
      trPassivePerfect: "yapılmış durumda",
      trPassiveFuture: "yapılacak",
    },
    formalVerb: {
      base: "prepare",
      third: "prepares",
      past: "prepared",
      pp: "prepared",
      trStemPresent: "hazırlar",
      trStemPast: "hazırladı",
      trStemPerfect: "hazırlamış durumda",
      trStemFuture: "hazırlayacak",
      trPassivePresent: "hazırlanır",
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
      past: "redesigned",
      pp: "redesigned",
      trStemPresent: "yeniden tasarlar",
      trStemPast: "yeniden tasarladı",
      trStemPerfect: "yeniden tasarlamış durumda",
      trStemFuture: "yeniden tasarlayacak",
      trPassivePresent: "yeniden tasarlanır",
      trPassivePast: "yeniden tasarlandı",
      trPassivePerfect: "yeniden tasarlanmış durumda",
      trPassiveFuture: "yeniden tasarlanacak",
    },
    formalVerb: {
      base: "renovate",
      third: "renovates",
      past: "renovated",
      pp: "renovated",
      trStemPresent: "restore eder",
      trStemPast: "restore etti",
      trStemPerfect: "restore etmiş durumda",
      trStemFuture: "restore edecek",
      trPassivePresent: "restore edilir",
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
      past: "put out",
      pp: "put out",
      trStemPresent: "yayımlar",
      trStemPast: "yayımladı",
      trStemPerfect: "yayımlamış durumda",
      trStemFuture: "yayımlayacak",
      trPassivePresent: "yayımlanır",
      trPassivePast: "yayımlandı",
      trPassivePerfect: "yayımlanmış durumda",
      trPassiveFuture: "yayımlanacak",
    },
    formalVerb: {
      base: "publish",
      third: "publishes",
      past: "published",
      pp: "published",
      trStemPresent: "resmen yayımlar",
      trStemPast: "resmen yayımladı",
      trStemPerfect: "resmen yayımlamış durumda",
      trStemFuture: "resmen yayımlayacak",
      trPassivePresent: "resmen yayımlanır",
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
      past: "broke down",
      pp: "broken down",
      trStemPresent: "sadeleştirip anlatır",
      trStemPast: "sadeleştirip anlattı",
      trStemPerfect: "sadeleştirip anlatmış durumda",
      trStemFuture: "sadeleştirip anlatacak",
      trPassivePresent: "sadeleştirilip anlatılır",
      trPassivePast: "sadeleştirilip anlatıldı",
      trPassivePerfect: "sadeleştirilip anlatılmış durumda",
      trPassiveFuture: "sadeleştirilip anlatılacak",
    },
    formalVerb: {
      base: "illustrate",
      third: "illustrates",
      past: "illustrated",
      pp: "illustrated",
      trStemPresent: "ayrıntılı açıklar",
      trStemPast: "ayrıntılı açıkladı",
      trStemPerfect: "ayrıntılı açıklamış durumda",
      trStemFuture: "ayrıntılı açıklayacak",
      trPassivePresent: "ayrıntılı açıklanır",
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
];

export interface MutatedSentenceResult {
  en: string;
  tr: string;
  formulaEn: string;
  highlightEn: string;
  explanationTr: string;
  /** Koşul seçiliyse zaman kilidi bilgisi */
  tenseLockedByCondition: boolean;
}

export interface DiffToken {
  word: string;
  kind: "same" | "changed";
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
  if (/(?:ar|ır|ur)$/.test(phrase)) return phrase.replace(/(?:ar|ır|ur)$/, "maz");
  if (/(?:er|ir|ür)$/.test(phrase)) return phrase.replace(/(?:er|ir|ür)$/, "mez");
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
  if (phrase.endsWith("edilecek")) return phrase.replace(/edilecek$/, "edilmeyecek");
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

function buildMainClauseEnglish(
  core: MutatorCoreSentence,
  state: MutatorState
): { clauseEn: string; highlightEn: string; formulaEn: string } {
  const verb = state.register === "formal" ? core.formalVerb : core.casualVerb;
  const formal = state.register === "formal";
  const subj = state.voice === "active" ? core.subjectEn : core.objectEn;
  const isPlural =
    state.voice === "active" ? core.subjectPlural : core.objectPlural;
  const rest =
    state.voice === "active"
      ? `${core.objectEn} ${core.tailEn}`
      : `by ${core.subjectEn} ${core.tailEn}`;

  // ── KOŞUL KİPLERİ (2nd & 3rd Conditional) ──
  if (state.condition === "second") {
    const negAux = formal ? "would not" : "wouldn't";
    if (state.voice === "active") {
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would ${verb.base} ${rest}`,
          highlightEn: `would ${verb.base}`,
          formulaEn: "If + V2, Subject + would + V1",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} ${verb.base} ${rest}`,
          highlightEn: `${negAux} ${verb.base}`,
          formulaEn: `If + V2, Subject + ${negAux} + V1`,
        };
      }
      return {
        clauseEn: `would ${subj} ${verb.base} ${rest}`,
        highlightEn: `would ${subj} ${verb.base}`,
        formulaEn: "If + V2, would + Subject + V1?",
      };
    } else {
      // Passive 2nd Conditional
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would be ${verb.pp} ${rest}`,
          highlightEn: `would be ${verb.pp}`,
          formulaEn: "If + V2, Object + would be + V3",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} be ${verb.pp} ${rest}`,
          highlightEn: `${negAux} be ${verb.pp}`,
          formulaEn: `If + V2, Object + ${negAux} be + V3`,
        };
      }
      return {
        clauseEn: `would ${subj} be ${verb.pp} ${rest}`,
        highlightEn: `would ${subj} be ${verb.pp}`,
        formulaEn: "If + V2, would + Object + be + V3?",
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
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} ${verb.pp} ${rest}`,
          highlightEn: `${negAux} ${verb.pp}`,
          formulaEn: `If + had + V3, Subject + ${negAux} + V3`,
        };
      }
      return {
        clauseEn: `would ${subj} have ${verb.pp} ${rest}`,
        highlightEn: `would ${subj} have ${verb.pp}`,
        formulaEn: "If + had + V3, would + Subject + have + V3?",
      };
    } else {
      // Passive 3rd Conditional
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} would have been ${verb.pp} ${rest}`,
          highlightEn: `would have been ${verb.pp}`,
          formulaEn: "If + had + V3, Object + would have been + V3",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${negAux} been ${verb.pp} ${rest}`,
          highlightEn: `${negAux} been ${verb.pp}`,
          formulaEn: `If + had + V3, Object + ${negAux} been + V3`,
        };
      }
      return {
        clauseEn: `would ${subj} have been ${verb.pp} ${rest}`,
        highlightEn: `would ${subj} have been ${verb.pp}`,
        formulaEn: "If + had + V3, would + Object + have been + V3?",
      };
    }
  }

  // ── GERÇEK KİP × 4 ZAMAN × 2 ÇATI × 3 KİP ──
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
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${doNeg} ${verb.base} ${rest}`,
          highlightEn: `${doNeg} ${verb.base}`,
          formulaEn: `Subject + ${doNeg} + V1`,
        };
      }
      return {
        clauseEn: `${doAux} ${subj} ${verb.base} ${rest}`,
        highlightEn: `${doAux} ${subj} ${verb.base}`,
        formulaEn: `${capitalizeFirst(doAux)} + Subject + V1?`,
      };
    }

    if (state.tense === "past") {
      const didNeg = formal ? "did not" : "didn't";
      if (state.polarity === "positive") {
        return {
          clauseEn: `${subj} ${verb.past} ${rest}`,
          highlightEn: verb.past,
          formulaEn: "Subject + V2",
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${didNeg} ${verb.base} ${rest}`,
          highlightEn: `${didNeg} ${verb.base}`,
          formulaEn: `Subject + ${didNeg} + V1`,
        };
      }
      return {
        clauseEn: `did ${subj} ${verb.base} ${rest}`,
        highlightEn: `did ${subj} ${verb.base}`,
        formulaEn: "Did + Subject + V1?",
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
        };
      }
      if (state.polarity === "negative") {
        return {
          clauseEn: `${subj} ${haveNeg} ${verb.pp} ${rest}`,
          highlightEn: `${haveNeg} ${verb.pp}`,
          formulaEn: `Subject + ${haveNeg} + V3`,
        };
      }
      return {
        clauseEn: `${haveAux} ${subj} ${verb.pp} ${rest}`,
        highlightEn: `${haveAux} ${subj} ${verb.pp}`,
        formulaEn: `${capitalizeFirst(haveAux)} + Subject + V3?`,
      };
    }

    // future active
    const willNeg = formal ? "will not" : "won't";
    if (state.polarity === "positive") {
      return {
        clauseEn: `${subj} will ${verb.base} ${rest}`,
        highlightEn: `will ${verb.base}`,
        formulaEn: "Subject + will + V1",
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${willNeg} ${verb.base} ${rest}`,
        highlightEn: `${willNeg} ${verb.base}`,
        formulaEn: `Subject + ${willNeg} + V1`,
      };
    }
    return {
      clauseEn: `will ${subj} ${verb.base} ${rest}`,
      highlightEn: `will ${subj} ${verb.base}`,
      formulaEn: "Will + Subject + V1?",
    };
  }

  // ── PASSIVE VOICE × 4 ZAMAN × 3 KİP ──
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
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${beNeg} ${verb.pp} ${rest}`,
        highlightEn: `${beNeg} ${verb.pp}`,
        formulaEn: `Object + ${beNeg} + V3`,
      };
    }
    return {
      clauseEn: `${beAux} ${subj} ${verb.pp} ${rest}`,
      highlightEn: `${beAux} ${subj} ${verb.pp}`,
      formulaEn: `${capitalizeFirst(beAux)} + Object + V3?`,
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
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${beNeg} ${verb.pp} ${rest}`,
        highlightEn: `${beNeg} ${verb.pp}`,
        formulaEn: `Object + ${beNeg} + V3`,
      };
    }
    return {
      clauseEn: `${beAux} ${subj} ${verb.pp} ${rest}`,
      highlightEn: `${beAux} ${subj} ${verb.pp}`,
      formulaEn: `${capitalizeFirst(beAux)} + Object + V3?`,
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
      };
    }
    if (state.polarity === "negative") {
      return {
        clauseEn: `${subj} ${haveNeg} been ${verb.pp} ${rest}`,
        highlightEn: `${haveNeg} been ${verb.pp}`,
        formulaEn: `Object + ${haveNeg} been + V3`,
      };
    }
    return {
      clauseEn: `${haveAux} ${subj} been ${verb.pp} ${rest}`,
      highlightEn: `${haveAux} ${subj} been ${verb.pp}`,
      formulaEn: `${capitalizeFirst(haveAux)} + Object + been + V3?`,
    };
  }

  // future passive
  const willNeg = formal ? "will not" : "won't";
  if (state.polarity === "positive") {
    return {
      clauseEn: `${subj} will be ${verb.pp} ${rest}`,
      highlightEn: `will be ${verb.pp}`,
      formulaEn: "Object + will be + V3",
    };
  }
  if (state.polarity === "negative") {
    return {
      clauseEn: `${subj} ${willNeg} be ${verb.pp} ${rest}`,
      highlightEn: `${willNeg} be ${verb.pp}`,
      formulaEn: `Object + ${willNeg} be + V3`,
    };
  }
  return {
    clauseEn: `will ${subj} be ${verb.pp} ${rest}`,
    highlightEn: `will ${subj} be ${verb.pp}`,
    formulaEn: "Will + Object + be + V3?",
  };
}

function buildTurkishTranslation(
  core: MutatorCoreSentence,
  state: MutatorState
): string {
  const verb = state.register === "formal" ? core.formalVerb : core.casualVerb;
  const isActive = state.voice === "active";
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
  } else if (state.tense === "present") {
    const pos = isActive ? verb.trStemPresent : verb.trPassivePresent;
    finalVerb =
      state.polarity === "negative"
        ? `${negateTurkishPresent(pos)}.`
        : state.polarity === "question"
          ? `${pos} ${getTurkishQuestionParticle(pos)}`
          : `${pos}.`;
  } else if (state.tense === "past") {
    const pos = isActive ? verb.trStemPast : verb.trPassivePast;
    finalVerb =
      state.polarity === "negative"
        ? `${negateTurkishPast(pos)}.`
        : state.polarity === "question"
          ? `${pos} ${getTurkishQuestionParticle(pos)}`
          : `${pos}.`;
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

function buildMutationExplanation(
  core: MutatorCoreSentence,
  state: MutatorState
): string {
  const parts: string[] = [];

  if (state.voice === "passive") {
    parts.push(
      `Edilgen çatıda nesne (“${core.objectEn}”) cümle başına geçti ve fiil V3 biçimine (${
        (state.register === "formal" ? core.formalVerb : core.casualVerb).pp
      }) dönüştü.`
    );
  } else {
    parts.push(`Etken çatıda işi yapan (“${core.subjectEn}”) özne konumunda.`);
  }

  if (state.condition === "second") {
    parts.push(
      "2nd Conditional (hayali koşul) aktif olduğu için ana cümle 'would + V1 / would be + V3' kalıbına kilitlendi."
    );
  } else if (state.condition === "third") {
    parts.push(
      "3rd Conditional (geçmiş pişmanlık) aktif olduğu için ana cümle 'would have + V3' kalıbına kilitlendi."
    );
  } else if (state.tense === "present-perfect") {
    parts.push(
      "Present Perfect geçmişte başlayıp sonucu şu an geçerli olan durumu 'have/has + V3' ile bağlar."
    );
  }

  if (state.polarity === "question") {
    parts.push("Soru kipinde yardımcı fiil öznenin önüne taşınarak devrik soru sırası kuruldu.");
  } else if (state.polarity === "negative") {
    parts.push(
      state.register === "formal"
        ? "Resmi üslupta kısaltma (didn't/won't) yerine açık olumsuzluk ('not') kullanıldı."
        : "Günlük üslupta doğal akış için kısaltmalı olumsuzluk kullanıldı."
    );
  }

  if (state.register === "formal") {
    parts.push(
      `Resmi üslupta günlük “${core.casualVerb.base}” yerine daha güçlü “${core.formalVerb.base}” fiili seçildi.`
    );
  }

  return parts.join(" ");
}

/**
 * Verilen çekirdek cümle + 5 eksen durumundan morfolojik olarak tam cümle üretir.
 */
export function mutateSentence(
  core: MutatorCoreSentence,
  state: MutatorState
): MutatedSentenceResult {
  const { clauseEn, highlightEn, formulaEn } = buildMainClauseEnglish(
    core,
    state
  );
  const punctuation = state.polarity === "question" ? "?" : ".";

  let fullEn: string;
  if (state.condition === "second") {
    fullEn = `${capitalizeFirst(core.ifSecondEn)}, ${clauseEn}${punctuation}`;
  } else if (state.condition === "third") {
    fullEn = `${capitalizeFirst(core.ifThirdEn)}, ${clauseEn}${punctuation}`;
  } else {
    fullEn = `${capitalizeFirst(clauseEn)}${punctuation}`;
  }

  return {
    en: cleanSpaces(fullEn),
    tr: buildTurkishTranslation(core, state),
    formulaEn,
    highlightEn,
    explanationTr: buildMutationExplanation(core, state),
    tenseLockedByCondition: state.condition !== "real",
  };
}

/**
 * Önceki cümle ile yeni mutasyon arasındaki değişen, eklenen veya sırası kayan
 * kelimeleri LCS (Longest Common Subsequence) dizilim farkıyla işaretler.
 * Böylece Olumlu → Soru ("Will the designer...") veya Active → Passive geçişlerinde
 * başa taşınan yardımcı fiil ve yer değiştiren ögeler mutlaka vurgulanır.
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
    // Son kelimede noktalama değiştiyse (. ↔ ?) onu da fark olarak işaretle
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
