/**
 * İnteraktif 12 Zaman Çizelgesi Simülatörü (12 Tense Görsel Laboratuvarı)
 *
 * 3 Zaman Bölgesi (Past / Present / Future) × 4 Görünüş (Simple / Continuous / Perfect / Perfect Continuous)
 * = 12 İngilizce zaman + 6 günlük senaryo (toplam 72 kusursuz cümle) + 6 karşılaştırma çifti.
 */

import type { GrammarLevelId } from "./grammar-types";

export type TenseTimeZone = "past" | "present" | "future";
export type TenseAspect =
  | "simple"
  | "continuous"
  | "perfect"
  | "perfect-continuous";

export type TenseId =
  | "past-simple"
  | "past-continuous"
  | "past-perfect"
  | "past-perfect-continuous"
  | "present-simple"
  | "present-continuous"
  | "present-perfect"
  | "present-perfect-continuous"
  | "future-simple"
  | "future-continuous"
  | "future-perfect"
  | "future-perfect-continuous";

export interface TimelineGeometry {
  /** Ana olayın türü */
  kind:
    | "point"
    | "habit"
    | "span"
    | "bridge-to-now"
    | "before-anchor"
    | "span-before-anchor";
  /** 0..100 ekseni (NOW = 50) */
  startX: number;
  endX: number;
  /** Varsa ikinci referans noktası (ör. "when she arrived" veya "by 2030") */
  anchorX?: number;
  anchorLabelTr?: string;
  /** Habit noktaları */
  habitPoints?: number[];
  /** Kesinti/odak etiketi */
  eventLabelTr: string;
}

export interface TenseDefinition {
  id: TenseId;
  timeZone: TenseTimeZone;
  aspect: TenseAspect;
  nameEn: string;
  nameTr: string;
  shortEn: string;
  cefr: GrammarLevelId;
  formulaPositive: string;
  formulaNegative: string;
  formulaQuestion: string;
  coreFeelingTr: string;
  turkishBridgeTr: string;
  signalWords: string[];
  trapTr: string;
  geometry: TimelineGeometry;
}

export interface TenseScenarioExample {
  en: string;
  tr: string;
  highlight: string;
  timeContextTr: string;
}

export interface TenseScenario {
  id: string;
  labelTr: string;
  verbThemeEn: string;
  examples: Record<TenseId, TenseScenarioExample>;
}

export interface TenseComparePreset {
  id: string;
  titleTr: string;
  tenseA: TenseId;
  tenseB: TenseId;
  differenceTr: string;
}

export const TIME_ZONES: { id: TenseTimeZone; labelTr: string; rangeLabel: string; centerX: number }[] = [
  { id: "past", labelTr: "Geçmiş", rangeLabel: "Past", centerX: 22 },
  { id: "present", labelTr: "Şimdi", rangeLabel: "Present", centerX: 50 },
  { id: "future", labelTr: "Gelecek", rangeLabel: "Future", centerX: 78 },
];

export const TENSE_ASPECTS: {
  id: TenseAspect;
  labelTr: string;
  shortEn: string;
  feelTr: string;
}[] = [
  {
    id: "simple",
    labelTr: "Basit / Nokta",
    shortEn: "Simple",
    feelTr: "Tek olay, genel gerçek veya rutin",
  },
  {
    id: "continuous",
    labelTr: "Süregelen / Akış",
    shortEn: "Continuous",
    feelTr: "O anın içinde canlı devam eden süreç",
  },
  {
    id: "perfect",
    labelTr: "Köprü / Sonuç",
    shortEn: "Perfect",
    feelTr: "Bir noktadan önce tamamlanıp etki bırakan",
  },
  {
    id: "perfect-continuous",
    labelTr: "Süreç Köprüsü",
    shortEn: "Perfect Cont.",
    feelTr: "Belli bir noktaya kadar ne zamandır sürdüğü",
  },
];

export const TENSE_DEFINITIONS: Record<TenseId, TenseDefinition> = {
  "past-simple": {
    id: "past-simple",
    timeZone: "past",
    aspect: "simple",
    nameEn: "Past Simple",
    nameTr: "Belirli Geçmiş Zaman",
    shortEn: "V2 / did",
    cefr: "A1",
    formulaPositive: "Subject + V2",
    formulaNegative: "Subject + didn't + V1",
    formulaQuestion: "Did + Subject + V1?",
    coreFeelingTr: "Geçmişte belirli bir noktada olup bitmiş, kapısı kapanmış olay.",
    turkishBridgeTr:
      "Türkçede 'yaptım' hem Past Simple hem Present Perfect olabilir. İngilizcede 'yesterday / last week / in 2022' gibi kapalı zaman varsa kesin Past Simple kullanılır.",
    signalWords: ["yesterday", "last night", "two days ago", "in 2021", "when I was a child"],
    trapTr: "Olumsuz ve soruda 'didn't went' değil, yalın 'didn't go' kullanılır.",
    geometry: {
      kind: "point",
      startX: 25,
      endX: 25,
      eventLabelTr: "Kapalı geçmiş an",
    },
  },
  "past-continuous": {
    id: "past-continuous",
    timeZone: "past",
    aspect: "continuous",
    nameEn: "Past Continuous",
    nameTr: "Geçmişte Süren Zaman",
    shortEn: "was/were + V-ing",
    cefr: "A2",
    formulaPositive: "Subject + was/were + V-ing",
    formulaNegative: "Subject + wasn't/weren't + V-ing",
    formulaQuestion: "Was/Were + Subject + V-ing?",
    coreFeelingTr: "Geçmişteki belirli bir anın içinde arka planda devam eden sahne.",
    turkishBridgeTr:
      "Türkçedeki '-yordu' karşılığıdır. Genellikle başka kısa bir Past Simple olayı (when...) bu uzun sahneyi ortasından böler.",
    signalWords: ["at 8 p.m. yesterday", "while", "when the phone rang", "all evening"],
    trapTr: "Tek başına zaman vurgusu olmadan kullanmak yerine arka plan veya kesişen an ver.",
    geometry: {
      kind: "span",
      startX: 14,
      endX: 36,
      anchorX: 28,
      anchorLabelTr: "Kesen olay",
      eventLabelTr: "Geçmişte akan süreç",
    },
  },
  "past-perfect": {
    id: "past-perfect",
    timeZone: "past",
    aspect: "perfect",
    nameEn: "Past Perfect",
    nameTr: "Geçmişin Geçmişi",
    shortEn: "had + V3",
    cefr: "B1",
    formulaPositive: "Subject + had + V3",
    formulaNegative: "Subject + hadn't + V3",
    formulaQuestion: "Had + Subject + V3?",
    coreFeelingTr: "Geçmişteki ikinci bir olaydan DAHA ÖNCE tamamlanmış olay.",
    turkishBridgeTr:
      "Türkçedeki '-mıştı' zamanının en net karşılığıdır. Tek bir geçmiş olay için değil, iki geçmiş olayın sırasını netleştirmek için kullanılır.",
    signalWords: ["before", "already", "by the time", "until then", "just"],
    trapTr: "Tek başına geçmiş zaman gibi kullanma; yanında mutlaka daha sonraki bir geçmiş çıpası olsun.",
    geometry: {
      kind: "before-anchor",
      startX: 12,
      endX: 34,
      anchorX: 34,
      anchorLabelTr: "2. geçmiş olay",
      eventLabelTr: "Daha önce bitti",
    },
  },
  "past-perfect-continuous": {
    id: "past-perfect-continuous",
    timeZone: "past",
    aspect: "perfect-continuous",
    nameEn: "Past Perfect Continuous",
    nameTr: "Geçmişte Süregelmiş Zaman",
    shortEn: "had been + V-ing",
    cefr: "B2",
    formulaPositive: "Subject + had been + V-ing",
    formulaNegative: "Subject + hadn't been + V-ing",
    formulaQuestion: "Had + Subject + been + V-ing?",
    coreFeelingTr: "Geçmişteki bir ana gelindiğinde eylemin ne zamandır sürdüğünü ve yorgunluk/etki bıraktığını gösterir.",
    turkishBridgeTr:
      "Türkçede '2 saattir çalışıyordum (ki elektrik kesildi)' dediğimizde İngilizce süreyi vurgulamak için 'was working' yerine 'had been working' ister.",
    signalWords: ["for two hours before...", "all morning until...", "how long... before"],
    trapTr: "know, love, own gibi durum fiilleriyle '-ing' kullanılmaz; onlar Past Perfect'te kalır.",
    geometry: {
      kind: "span-before-anchor",
      startX: 10,
      endX: 34,
      anchorX: 34,
      anchorLabelTr: "Geçmiş an",
      eventLabelTr: "O ana kadar sürdü",
    },
  },
  "present-simple": {
    id: "present-simple",
    timeZone: "present",
    aspect: "simple",
    nameEn: "Present Simple",
    nameTr: "Geniş Zaman",
    shortEn: "V1 / V-s",
    cefr: "A1",
    formulaPositive: "Subject + V1 (he/she/it + -s)",
    formulaNegative: "Subject + don't/doesn't + V1",
    formulaQuestion: "Do/Does + Subject + V1?",
    coreFeelingTr: "Alışkanlıklar, düzenli tekrarlar, değişmeyen gerçekler ve tarifeler.",
    turkishBridgeTr:
      "Türkçede 'İstanbul'da yaşıyorum' derken şimdiki zaman (-yor) kullansak da İngilizce kalıcı gerçeklerde mutlaka Present Simple ('I live') kullanır.",
    signalWords: ["every day", "usually", "always", "on Mondays", "never"],
    trapTr: "He/She/It olumlu cümlede '-s' takısını unutmak ve 'I am work' demek.",
    geometry: {
      kind: "habit",
      startX: 18,
      endX: 82,
      habitPoints: [22, 36, 50, 64, 78],
      eventLabelTr: "Düzenli tekrar / kalıcı gerçek",
    },
  },
  "present-continuous": {
    id: "present-continuous",
    timeZone: "present",
    aspect: "continuous",
    nameEn: "Present Continuous",
    nameTr: "Şimdiki Zaman",
    shortEn: "am/is/are + V-ing",
    cefr: "A1",
    formulaPositive: "Subject + am/is/are + V-ing",
    formulaNegative: "Subject + am/is/are not + V-ing",
    formulaQuestion: "Am/Is/Are + Subject + V-ing?",
    coreFeelingTr: "Tam şu anda gözünün önünde akan ya da bu haftalarda geçici olarak süren eylem.",
    turkishBridgeTr:
      "Hem tam şu an ('right now') hem de kesinleştirilmiş yakın gelecek planları ('tonight, tomorrow') için kullanılır.",
    signalWords: ["right now", "at the moment", "currently", "this week", "Look!"],
    trapTr: "know, want, believe, understand gibi zihin fiillerine '-ing' eklenmez.",
    geometry: {
      kind: "span",
      startX: 40,
      endX: 60,
      eventLabelTr: "Şu an canlı akışta",
    },
  },
  "present-perfect": {
    id: "present-perfect",
    timeZone: "present",
    aspect: "perfect",
    nameEn: "Present Perfect",
    nameTr: "Şimdiyle Bağlı Geçmiş",
    shortEn: "have/has + V3",
    cefr: "A2",
    formulaPositive: "Subject + have/has + V3",
    formulaNegative: "Subject + haven't/hasn't + V3",
    formulaQuestion: "Have/Has + Subject + V3?",
    coreFeelingTr: "Geçmişte başladı veya tamamlandı ama sonucu/deneyimi TAM ŞU AN hâlâ geçerli.",
    turkishBridgeTr:
      "Türkçede ayrı bir eki olmadığı için en çok karıştırılan zamandır. Soru basit: 'Zaman kapalı mı (yesterday)?' → Past Simple. 'Sonucu şu an masada mı?' → Present Perfect.",
    signalWords: ["already", "yet", "just", "ever / never", "since 2020", "so far"],
    trapTr: "'I have seen him yesterday' YANLIŞTIR; kapalı geçmiş zaman zarfı Present Perfect ile gelmez.",
    geometry: {
      kind: "bridge-to-now",
      startX: 24,
      endX: 50,
      eventLabelTr: "Geçmişten bugüne köprü",
    },
  },
  "present-perfect-continuous": {
    id: "present-perfect-continuous",
    timeZone: "present",
    aspect: "perfect-continuous",
    nameEn: "Present Perfect Continuous",
    nameTr: "Geçmişten Bugüne Süren",
    shortEn: "have/has been + V-ing",
    cefr: "B1",
    formulaPositive: "Subject + have/has been + V-ing",
    formulaNegative: "Subject + haven't/hasn't been + V-ing",
    formulaQuestion: "Have/Has + Subject + been + V-ing?",
    coreFeelingTr: "Geçmişte başlayıp hiç durmadan şu ana kadar süren eylemin SÜRESİNİ ve emeğini vurgular.",
    turkishBridgeTr:
      "Türkçede '2 saattir bekliyorum' dediğimizde şimdiki zaman kullanırız; İngilizcede 'I am waiting for 2 hours' yanlıştır, doğrusu 'I have been waiting for 2 hours'.",
    signalWords: ["for two hours", "since morning", "all day", "lately", "How long...?"],
    trapTr: "Sayı/miktar sonucu verirken ('3 pages') Simple Perfect; süre vurgusunda ('for 2 hours') Continuous kullanılır.",
    geometry: {
      kind: "bridge-to-now",
      startX: 20,
      endX: 54,
      eventLabelTr: "Başladı ve hâlâ sürüyor",
    },
  },
  "future-simple": {
    id: "future-simple",
    timeZone: "future",
    aspect: "simple",
    nameEn: "Future Simple",
    nameTr: "Gelecek Zaman (Will)",
    shortEn: "will + V1",
    cefr: "A1",
    formulaPositive: "Subject + will + V1",
    formulaNegative: "Subject + won't + V1",
    formulaQuestion: "Will + Subject + V1?",
    coreFeelingTr: "Anlık karar, söz verme, teklif veya kişisel tahmin.",
    turkishBridgeTr:
      "Önceden kesinleşmiş planlarda 'be going to', konuşma anında verilen kararlarda ve sözlerde 'will' kullanılır.",
    signalWords: ["tomorrow", "next week", "I think", "probably", "I promise"],
    trapTr: "'will' sonrasında fiile asla 'to' veya '-s' eklenmez ('will to go' yanlış).",
    geometry: {
      kind: "point",
      startX: 74,
      endX: 74,
      eventLabelTr: "Gelecek nokta / karar",
    },
  },
  "future-continuous": {
    id: "future-continuous",
    timeZone: "future",
    aspect: "continuous",
    nameEn: "Future Continuous",
    nameTr: "Gelecekte Sürecek Zaman",
    shortEn: "will be + V-ing",
    cefr: "B1",
    formulaPositive: "Subject + will be + V-ing",
    formulaNegative: "Subject + won't be + V-ing",
    formulaQuestion: "Will + Subject + be + V-ing?",
    coreFeelingTr: "Gelecekteki belirli bir saatte tam ortasında olacağın canlı sahne.",
    turkishBridgeTr:
      "'Yarın bu saatlerde uçakta oturuyor olacağım' — gelecekteki anlık bir fotoğraf karesini tarif eder.",
    signalWords: ["this time tomorrow", "at 9 p.m. tonight", "all next week"],
    trapTr: "'will' ile '-ing' arasındaki 'be' fiilini düşürme ('will working' yanlış).",
    geometry: {
      kind: "span",
      startX: 66,
      endX: 86,
      anchorX: 76,
      anchorLabelTr: "Gelecek saat",
      eventLabelTr: "O saatte devam ediyor olacak",
    },
  },
  "future-perfect": {
    id: "future-perfect",
    timeZone: "future",
    aspect: "perfect",
    nameEn: "Future Perfect",
    nameTr: "Gelecekte Bitmiş Olacak",
    shortEn: "will have + V3",
    cefr: "B2",
    formulaPositive: "Subject + will have + V3",
    formulaNegative: "Subject + won't have + V3",
    formulaQuestion: "Will + Subject + have + V3?",
    coreFeelingTr: "Gelecekteki bir teslim tarihinden ÖNCE tamamlanmış olacak iş.",
    turkishBridgeTr:
      "Türkçedeki 'Cuma gününe kadar bitirmiş olacağım' yapısıdır. Çoğunlukla 'by + gelecek zaman' ile eşleşir.",
    signalWords: ["by Friday", "by 2030", "by the time you arrive", "before noon"],
    trapTr: "Bitiş sınırı verirken 'until Friday' yerine tamamlama sınırı olan 'by Friday' kullan.",
    geometry: {
      kind: "before-anchor",
      startX: 56,
      endX: 82,
      anchorX: 82,
      anchorLabelTr: "Son tarih (by...)",
      eventLabelTr: "O tarihten önce biter",
    },
  },
  "future-perfect-continuous": {
    id: "future-perfect-continuous",
    timeZone: "future",
    aspect: "perfect-continuous",
    nameEn: "Future Perfect Continuous",
    nameTr: "Gelecekte Süregelmiş Olacak",
    shortEn: "will have been + V-ing",
    cefr: "C1",
    formulaPositive: "Subject + will have been + V-ing",
    formulaNegative: "Subject + won't have been + V-ing",
    formulaQuestion: "Will + Subject + have been + V-ing?",
    coreFeelingTr: "Gelecekteki bir dönüm noktasında bir sürecin toplamda kaç yıldır/saattir sürdüğünü gösterir.",
    turkishBridgeTr:
      "'Haziran ayında bu şirkette 5 yıldır çalışıyor olacağım' — hem geleceği hem toplam süre birikimini tek yapıda toplar.",
    signalWords: ["by next June, for 5 years", "by the end of the day, for 10 hours"],
    trapTr: "Hem bitiş noktası ('by...') hem toplam süre ('for...') birlikte verildiğinde en doğal durur.",
    geometry: {
      kind: "span-before-anchor",
      startX: 34,
      endX: 82,
      anchorX: 82,
      anchorLabelTr: "Dönüm noktası",
      eventLabelTr: "O noktada toplam süre",
    },
  },
};

export const TENSE_SCENARIOS: TenseScenario[] = [
  {
    id: "work",
    labelTr: "İş & Proje",
    verbThemeEn: "write a report",
    examples: {
      "past-simple": {
        en: "I wrote the quarterly report yesterday.",
        tr: "Üç aylık raporu dün yazdım.",
        highlight: "wrote",
        timeContextTr: "Dün tamamlandı ve kapandı; zaman çizelgesinde tek nokta.",
      },
      "past-continuous": {
        en: "I was writing the report when the power went out.",
        tr: "Elektrik kesildiğinde raporu yazıyordum.",
        highlight: "was writing",
        timeContextTr: "Yazma işi sürerken elektrik kesintisi sahneyi ortadan böldü.",
      },
      "past-perfect": {
        en: "I had already written the report before the manager called.",
        tr: "Müdür aramadan önce raporu çoktan yazmıştım.",
        highlight: "had already written",
        timeContextTr: "Müdürün araması geçmiş bir nokta; rapor ondan daha önce bitti.",
      },
      "past-perfect-continuous": {
        en: "I had been writing the report for four hours before I took a break.",
        tr: "Mola vermeden önce dört saattir raporu yazıyordum.",
        highlight: "had been writing",
        timeContextTr: "Mola anına kadar aralıksız süren 4 saatlik emeği vurgular.",
      },
      "present-simple": {
        en: "I write a progress report every Friday.",
        tr: "Her cuma bir ilerleme raporu yazarım.",
        highlight: "write",
        timeContextTr: "Geçmişte de, şimdi de, gelecekte de tekrarlanan düzenli rutin.",
      },
      "present-continuous": {
        en: "I am writing the final section of the report right now.",
        tr: "Şu anda raporun son bölümünü yazıyorum.",
        highlight: "am writing",
        timeContextTr: "Tam şu anda klavyenin başında gerçekleşen canlı süreç.",
      },
      "present-perfect": {
        en: "I have written the report, so you can review it now.",
        tr: "Raporu yazdım, şimdi inceleyebilirsin.",
        highlight: "have written",
        timeContextTr: "Ne zaman yazıldığı değil, şu an incelemeye hazır olması önemli.",
      },
      "present-perfect-continuous": {
        en: "I have been writing this report since nine o'clock.",
        tr: "Saat dokuzdan beri bu raporu yazıyorum.",
        highlight: "have been writing",
        timeContextTr: "Sabah 9'da başladı ve şu an hâlâ devam ediyor.",
      },
      "future-simple": {
        en: "I will write the summary right after lunch.",
        tr: "Özeti öğle yemeğinden hemen sonra yazacağım.",
        highlight: "will write",
        timeContextTr: "Şimdi verilen net bir söz ve gelecekteki karar.",
      },
      "future-continuous": {
        en: "At three o'clock tomorrow, I will be writing the client report.",
        tr: "Yarın saat üçte müşteri raporunu yazıyor olacağım.",
        highlight: "will be writing",
        timeContextTr: "Yarın 15:00 anında eylemin tam ortasında olacağını gösterir.",
      },
      "future-perfect": {
        en: "I will have written the entire report by Friday afternoon.",
        tr: "Cuma öğleden sonraya kadar tüm raporu yazmış olacağım.",
        highlight: "will have written",
        timeContextTr: "Cuma öğleden sonra geldiğinde iş çoktan bitmiş olacak.",
      },
      "future-perfect-continuous": {
        en: "By six o'clock, I will have been writing reports for eight hours straight.",
        tr: "Saat altıda aralıksız sekiz saattir rapor yazıyor olacağım.",
        highlight: "will have been writing",
        timeContextTr: "Gelecekteki saat 6 noktasında birikmiş toplam süreyi gösterir.",
      },
    },
  },
  {
    id: "travel",
    labelTr: "Şehir & Yaşam",
    verbThemeEn: "live in Berlin",
    examples: {
      "past-simple": {
        en: "She lived in Berlin for three years before moving back.",
        tr: "Geri dönmeden önce üç yıl Berlin'de yaşadı.",
        highlight: "lived",
        timeContextTr: "Artık Berlin'de yaşamıyor; o dönem tamamen kapandı.",
      },
      "past-continuous": {
        en: "She was living in Berlin when she met her business partner.",
        tr: "İş ortağıyla tanıştığında Berlin'de yaşıyordu.",
        highlight: "was living",
        timeContextTr: "Tanışma anının arka plan dönemini çizer.",
      },
      "past-perfect": {
        en: "She had lived in two other capitals before she settled in Berlin.",
        tr: "Berlin'e yerleşmeden önce iki başka başkentte yaşamıştı.",
        highlight: "had lived",
        timeContextTr: "Berlin'e yerleşme olayından önceki geçmiş deneyimi gösterir.",
      },
      "past-perfect-continuous": {
        en: "She had been living in Berlin for five years when she opened her studio.",
        tr: "Stüdyosunu açtığında beş yıldır Berlin'de yaşıyordu.",
        highlight: "had been living",
        timeContextTr: "Stüdyoyu açtığı ana kadar geçen 5 yıllık kesintisiz süreyi vurgular.",
      },
      "present-simple": {
        en: "She lives in a quiet neighborhood in Berlin.",
        tr: "Berlin'in sakin bir mahallesinde yaşıyor.",
        highlight: "lives",
        timeContextTr: "Kalıcı ikamet ve genel yaşam gerçeği.",
      },
      "present-continuous": {
        en: "She is living with her cousin in Berlin this month.",
        tr: "Bu ay Berlin'de kuzeniyle kalıyor.",
        highlight: "is living",
        timeContextTr: "Kalıcı değil, yalnızca bu aya özgü geçici bir düzen.",
      },
      "present-perfect": {
        en: "She has lived in Berlin since 2021.",
        tr: "2021'den beri Berlin'de yaşıyor.",
        highlight: "has lived",
        timeContextTr: "2021'de başladı ve bugün hâlâ Berlin'de yaşıyor.",
      },
      "present-perfect-continuous": {
        en: "She has been living in Berlin for four years and loves the rhythm.",
        tr: "Dört yıldır Berlin'de yaşıyor ve şehrin ritmini seviyor.",
        highlight: "has been living",
        timeContextTr: "4 yıllık süregiden yaşam deneyimini akış halinde vurgular.",
      },
      "future-simple": {
        en: "She will probably live in Berlin after graduation.",
        tr: "Mezuniyetten sonra muhtemelen Berlin'de yaşayacak.",
        highlight: "will probably live",
        timeContextTr: "Geleceğe dair tahmin ve olasılık.",
      },
      "future-continuous": {
        en: "This time next year, she will be living near the river in Berlin.",
        tr: "Gelecek yıl bu vakitlerde Berlin'de nehir kenarında yaşıyor olacak.",
        highlight: "will be living",
        timeContextTr: "Gelecekteki belirli bir zaman kesitinde sürecek yaşam sahnesi.",
      },
      "future-perfect": {
        en: "By October, she will have lived in four different countries.",
        tr: "Ekim ayına gelindiğinde dört farklı ülkede yaşamış olacak.",
        highlight: "will have lived",
        timeContextTr: "Ekim noktasında tamamlanmış toplam deneyim sayısı.",
      },
      "future-perfect-continuous": {
        en: "By next spring, she will have been living in Berlin for a full decade.",
        tr: "Gelecek baharda tam on yıldır Berlin'de yaşıyor olacak.",
        highlight: "will have been living",
        timeContextTr: "Gelecek bahar dönüm noktasında 10 yıllık kesintisiz süre.",
      },
    },
  },
  {
    id: "study",
    labelTr: "İngilizce Çalışma",
    verbThemeEn: "practice English",
    examples: {
      "past-simple": {
        en: "We practiced spoken English for forty minutes last night.",
        tr: "Dün gece kırk dakika konuşma İngilizcesi çalıştık.",
        highlight: "practiced",
        timeContextTr: "Dün gece olup biten kapalı bir çalışma oturumu.",
      },
      "past-continuous": {
        en: "We were practicing English dialogues when the teacher walked in.",
        tr: "Öğretmen içeri girdiğinde İngilizce diyalog çalışıyorduk.",
        highlight: "were practicing",
        timeContextTr: "Öğretmenin giriş anında devam etmekte olan sınıf aktivitesi.",
      },
      "past-perfect": {
        en: "He had practiced his speech ten times before the interview started.",
        tr: "Mülakat başlamadan önce konuşmasını on kez prova etmişti.",
        highlight: "had practiced",
        timeContextTr: "Mülakat başlangıcından önce tamamlanan hazırlık.",
      },
      "past-perfect-continuous": {
        en: "He had been practicing English for two years before he moved to Seattle.",
        tr: "Seattle'a taşınmadan önce iki yıldır İngilizce çalışıyordu.",
        highlight: "had been practicing",
        timeContextTr: "Taşınma anına kadar aralıksız süren 2 yıllık birikim.",
      },
      "present-simple": {
        en: "I practice pronunciation for fifteen minutes every morning.",
        tr: "Her sabah on beş dakika telaffuz çalışırım.",
        highlight: "practice",
        timeContextTr: "Günlük sabit alışkanlık.",
      },
      "present-continuous": {
        en: "I am practicing conditional sentences at the moment.",
        tr: "Şu anda koşul cümleleri çalışıyorum.",
        highlight: "am practicing",
        timeContextTr: "Tam şu anda aktif olarak yapılan egzersiz.",
      },
      "present-perfect": {
        en: "I have practiced all twelve tenses this week.",
        tr: "Bu hafta on iki zamanın tamamını çalıştım.",
        highlight: "have practiced",
        timeContextTr: "Bu hafta henüz bitmedi; kazanım şu an cebinde.",
      },
      "present-perfect-continuous": {
        en: "I have been practicing English every day since January.",
        tr: "Ocaktan beri her gün İngilizce çalışıyorum.",
        highlight: "have been practicing",
        timeContextTr: "Ocak ayında başlayan ve bugüne kadar kopmadan gelen düzen.",
      },
      "future-simple": {
        en: "I will practice those tricky phrases with you tonight.",
        tr: "Bu akşam o zor kalıpları seninle çalışacağım.",
        highlight: "will practice",
        timeContextTr: "Şimdi verilen gönüllü teklif / söz.",
      },
      "future-continuous": {
        en: "At eight tonight, I will be practicing listening exercises.",
        tr: "Bu akşam sekizde dinleme alıştırmaları yapıyor olacağım.",
        highlight: "will be practicing",
        timeContextTr: "Saat 20:00 noktasında aktif olacak çalışma.",
      },
      "future-perfect": {
        en: "By the end of the month, I will have practiced over three hundred sentences.",
        tr: "Ay sonuna kadar üç yüzden fazla cümle çalışmış olacağım.",
        highlight: "will have practiced",
        timeContextTr: "Ay sonu sınırından önce ulaşılacak toplam hedef.",
      },
      "future-perfect-continuous": {
        en: "By December, I will have been practicing daily for a whole year.",
        tr: "Aralıkta tam bir yıldır her gün çalışıyor olacağım.",
        highlight: "will have been practicing",
        timeContextTr: "Aralık ayında tamamlanacak 1 yıllık aralıksız zincir.",
      },
    },
  },
  {
    id: "coffee",
    labelTr: "Kafe & Bekleme",
    verbThemeEn: "wait at the café",
    examples: {
      "past-simple": {
        en: "We waited at the corner café for twenty minutes.",
        tr: "Köşedeki kafede yirmi dakika bekledik.",
        highlight: "waited",
        timeContextTr: "Geçmişte başladı ve bitti; artık orada değiliz.",
      },
      "past-continuous": {
        en: "I was waiting for my coffee when I noticed an old friend.",
        tr: "Kahvemi beklerken eski bir arkadaşımı fark ettim.",
        highlight: "was waiting",
        timeContextTr: "Bekleme akışının ortasında gerçekleşen sürpriz karşılaşma.",
      },
      "past-perfect": {
        en: "She had already ordered two coffees before I arrived.",
        tr: "Ben varmadan önce çoktan iki kahve sipariş etmişti.",
        highlight: "had already ordered",
        timeContextTr: "Benim varışımdan daha önce tamamlanmış jest.",
      },
      "past-perfect-continuous": {
        en: "They had been waiting for half an hour when the train finally pulled in.",
        tr: "Tren sonunda geldiğinde yarım saattir bekliyorlardı.",
        highlight: "had been waiting",
        timeContextTr: "Trenin geliş anına kadar süren bekleyişin uzunluğu.",
      },
      "present-simple": {
        en: "He always drinks a black coffee before work.",
        tr: "İşten önce her zaman sade kahve içer.",
        highlight: "drinks",
        timeContextTr: "Kişisel rutin ve alışkanlık.",
      },
      "present-continuous": {
        en: "I am waiting for you right outside the café.",
        tr: "Tam kafenin dışında seni bekliyorum.",
        highlight: "am waiting",
        timeContextTr: "Şu saniye kapıda gerçekleşen eylem.",
      },
      "present-perfect": {
        en: "I have already had two cups of coffee today.",
        tr: "Bugün şimdiden iki fincan kahve içtim.",
        highlight: "have already had",
        timeContextTr: "Bugün devam ediyor; gün içindeki toplam sonuç.",
      },
      "present-perfect-continuous": {
        en: "I have been waiting here for twenty minutes — where are you?",
        tr: "Yirmi dakikadır burada bekliyorum — neredesin?",
        highlight: "have been waiting",
        timeContextTr: "20 dakika önce başladı ve hâlâ ayakta bekliyor.",
      },
      "future-simple": {
        en: "I will wait for you by the main entrance.",
        tr: "Seni ana girişin yanında bekleyeceğim.",
        highlight: "will wait",
        timeContextTr: "Kararlaştırılan gelecek sözü.",
      },
      "future-continuous": {
        en: "When your bus arrives, I will be waiting across the street.",
        tr: "Otobüsün geldiğinde caddenin karşısında bekliyor olacağım.",
        highlight: "will be waiting",
        timeContextTr: "Otobüsün geliş anında hazır süren sahne.",
      },
      "future-perfect": {
        en: "By the time you finish, the café will have closed.",
        tr: "Sen bitirdiğinde kafe kapanmış olacak.",
        highlight: "will have closed",
        timeContextTr: "Bitirme anından daha önce gerçekleşmiş olacak kapanış.",
      },
      "future-perfect-continuous": {
        en: "In ten minutes, we will have been waiting for over an hour.",
        tr: "On dakika sonra bir saatten fazladır bekliyor olacağız.",
        highlight: "will have been waiting",
        timeContextTr: "10 dakika sonraki noktada aşılacak toplam bekleme süresi.",
      },
    },
  },
  {
    id: "rain",
    labelTr: "Hava & Doğa",
    verbThemeEn: "rain outside",
    examples: {
      "past-simple": {
        en: "It rained heavily all afternoon yesterday.",
        tr: "Dün bütün öğleden sonra şiddetli yağmur yağdı.",
        highlight: "rained",
        timeContextTr: "Düne ait bitmiş hava olayı.",
      },
      "past-continuous": {
        en: "It was still raining when we stepped out of the theater.",
        tr: "Tiyatrodan çıktığımızda hâlâ yağmur yağıyordu.",
        highlight: "was still raining",
        timeContextTr: "Çıkış anında dışarıdaki atmosferi anlatır.",
      },
      "past-perfect": {
        en: "The rain had stopped by the time we reached the coast.",
        tr: "Sahile ulaştığımızda yağmur durmuştu.",
        highlight: "had stopped",
        timeContextTr: "Sahile ulaşmadan önce yağmur bitmiş durumdaydı.",
      },
      "past-perfect-continuous": {
        en: "It had been raining for days, so the streets were completely flooded.",
        tr: "Günlerdir yağmur yağıyordu, bu yüzden sokaklar tamamen su altındaydı.",
        highlight: "had been raining",
        timeContextTr: "Sokakların su basmasının arkasındaki uzun süreli sebep.",
      },
      "present-simple": {
        en: "It rarely rains here in August.",
        tr: "Burada ağustosta nadiren yağmur yağar.",
        highlight: "rains",
        timeContextTr: "Genel iklim gerçeği.",
      },
      "present-continuous": {
        en: "Grab an umbrella — it is pouring outside.",
        tr: "Bir şemsiye al — dışarıda bardaktan boşanırcasına yağıyor.",
        highlight: "is pouring",
        timeContextTr: "Pencereden bakıldığında tam şu an yağan yağmur.",
      },
      "present-perfect": {
        en: "It has rained twice this week, so the garden looks fresh.",
        tr: "Bu hafta iki kez yağmur yağdı, bu yüzden bahçe taze görünüyor.",
        highlight: "has rained",
        timeContextTr: "Geçmiş yağışın şu an bahçede görünen canlı etkisi.",
      },
      "present-perfect-continuous": {
        en: "It has been raining nonstop since early morning.",
        tr: "Sabahın erken saatlerinden beri aralıksız yağmur yağıyor.",
        highlight: "has been raining",
        timeContextTr: "Sabahtan şimdiye kesintisiz devam eden yağış.",
      },
      "future-simple": {
        en: "The forecast says it will rain tomorrow evening.",
        tr: "Hava tahmini yarın akşam yağmur yağacağını söylüyor.",
        highlight: "will rain",
        timeContextTr: "Geleceğe yönelik hava tahmini.",
      },
      "future-continuous": {
        en: "It will probably be raining when we land in Seattle.",
        tr: "Seattle'a indiğimizde muhtemelen yağmur yağıyor olacak.",
        highlight: "will probably be raining",
        timeContextTr: "İniş anında devam etmesi beklenen durum.",
      },
      "future-perfect": {
        en: "Hopefully, the storm will have passed by sunrise.",
        tr: "Umarım gün doğumuna kadar fırtına geçmiş olacak.",
        highlight: "will have passed",
        timeContextTr: "Gün doğumundan önce tamamlanması umulan bitiş.",
      },
      "future-perfect-continuous": {
        en: "By midnight, it will have been raining for twelve hours straight.",
        tr: "Gece yarısında aralıksız on iki saattir yağmur yağıyor olacak.",
        highlight: "will have been raining",
        timeContextTr: "Gece yarısı noktasında ulaşılacak toplam yağış süresi.",
      },
    },
  },
  {
    id: "book",
    labelTr: "Kitap & Hedef",
    verbThemeEn: "read a novel",
    examples: {
      "past-simple": {
        en: "I read that novel on the flight to Rome.",
        tr: "O romanı Roma uçuşunda okudum.",
        highlight: "read",
        timeContextTr: "Geçmişteki uçuşta tamamlanmış okuma.",
      },
      "past-continuous": {
        en: "I was reading the last chapter when the lights dimmed.",
        tr: "Işıklar kısıldığında son bölümü okuyordum.",
        highlight: "was reading",
        timeContextTr: "Işıkların kısıldığı anda devam eden okuma.",
      },
      "past-perfect": {
        en: "I had already read the book before I watched the film.",
        tr: "Filmi izlemeden önce kitabı çoktan okumuştum.",
        highlight: "had already read",
        timeContextTr: "Filmi izleme anından önceki tamamlanmış eylem.",
      },
      "past-perfect-continuous": {
        en: "I had been reading for two hours when my eyes finally got tired.",
        tr: "Gözlerim sonunda yorulduğunda iki saattir okuyordum.",
        highlight: "had been reading",
        timeContextTr: "Yorgunluğun sebebi olan 2 saatlik kesintisiz okuma.",
      },
      "present-simple": {
        en: "I read twenty pages every night before bed.",
        tr: "Her gece uyumadan önce yirmi sayfa okurum.",
        highlight: "read",
        timeContextTr: "Her gece yinelenen düzenli alışkanlık.",
      },
      "present-continuous": {
        en: "I am reading a fascinating biography these days.",
        tr: "Bu aralar büyüleyici bir biyografi okuyorum.",
        highlight: "am reading",
        timeContextTr: "Şu haftalarda sürmekte olan geçici okuma süreci.",
      },
      "present-perfect": {
        en: "I have read three chapters today.",
        tr: "Bugün üç bölüm okudum.",
        highlight: "have read",
        timeContextTr: "Sayı/miktar sonucu vurgusu (3 bölüm bitti).",
      },
      "present-perfect-continuous": {
        en: "I have been reading all afternoon without checking my phone.",
        tr: "Bütün öğleden sonra telefonuma bakmadan kitap okuyorum.",
        highlight: "have been reading",
        timeContextTr: "Sayıya değil, aralıksız süren zamana odaklanır.",
      },
      "future-simple": {
        en: "I will read your draft carefully tonight.",
        tr: "Taslağını bu akşam dikkatlice okuyacağım.",
        highlight: "will read",
        timeContextTr: "Şimdi verilen samimi söz.",
      },
      "future-continuous": {
        en: "On Sunday morning, I will be reading on the balcony.",
        tr: "Pazar sabahı balkonda kitap okuyor olacağım.",
        highlight: "will be reading",
        timeContextTr: "Pazar sabahı anında sürecek huzurlu sahne.",
      },
      "future-perfect": {
        en: "I will have read the entire series by the end of summer.",
        tr: "Yaz sonuna kadar tüm seriyi okumuş olacağım.",
        highlight: "will have read",
        timeContextTr: "Yaz sonu hedefinden önce tamamlanmış olacak seri.",
      },
      "future-perfect-continuous": {
        en: "By ten o'clock, I will have been reading for three hours nonstop.",
        tr: "Saat onda aralıksız üç saattir okuyor olacağım.",
        highlight: "will have been reading",
        timeContextTr: "Saat 22:00 noktasındaki toplam kesintisiz okuma süresi.",
      },
    },
  },
  {
    id: "flight",
    labelTr: "Seyahat & Uçuş",
    verbThemeEn: "book a flight",
    examples: {
      "past-simple": {
        en: "We booked a nonstop flight to Denver last night.",
        tr: "Dün gece Denver'a aktarmasız bir uçuş ayırttık.",
        highlight: "booked",
        timeContextTr: "Dün gece tamamlanmış kesin rezervasyon.",
      },
      "past-continuous": {
        en: "We were booking our tickets when the fare suddenly dropped.",
        tr: "Bilet fiyatı aniden düştüğünde biletlerimizi ayırtıyorduk.",
        highlight: "were booking",
        timeContextTr: "Fiyatın düştüğü anda devam eden arka plan eylemi.",
      },
      "past-perfect": {
        en: "We had already booked the return flight before the hotel confirmed.",
        tr: "Otel onaylamadan önce dönüş uçuşunu çoktan ayırtmıştık.",
        highlight: "had already booked",
        timeContextTr: "Otel onayından daha önce bitmiş ilk adım.",
      },
      "past-perfect-continuous": {
        en: "We had been comparing flights for two hours before we picked one.",
        tr: "Birini seçmeden önce iki saattir uçuşları karşılaştırıyorduk.",
        highlight: "had been comparing",
        timeContextTr: "Seçim anına kadar süren 2 saatlik kesintisiz araştırma.",
      },
      "present-simple": {
        en: "She always books a window seat on morning flights.",
        tr: "Sabah uçuşlarında her zaman cam kenarı koltuk ayırtır.",
        highlight: "books",
        timeContextTr: "Her seyahatte tekrarlanan kalıcı tercih.",
      },
      "present-continuous": {
        en: "I am booking a shuttle to the airport right now.",
        tr: "Şu anda havalimanına bir servis ayırtıyorum.",
        highlight: "am booking",
        timeContextTr: "Tam şu anda telefon ekranında yürütülen işlem.",
      },
      "present-perfect": {
        en: "I have booked our seats and downloaded the boarding passes.",
        tr: "Koltuklarımızı ayırttım ve biniş kartlarını indirdim.",
        highlight: "have booked",
        timeContextTr: "İşlem bitti; biniş kartları şu an hazır durumda.",
      },
      "present-perfect-continuous": {
        en: "We have been tracking ticket prices since early January.",
        tr: "Ocak başından beri bilet fiyatlarını takip ediyoruz.",
        highlight: "have been tracking",
        timeContextTr: "Ocak başında başlayıp hâlâ süren takip.",
      },
      "future-simple": {
        en: "I will book an earlier flight if the meeting ends early.",
        tr: "Toplantı erken biterse daha erken bir uçuş ayırtacağım.",
        highlight: "will book",
        timeContextTr: "Koşula bağlı verilecek gelecek kararı.",
      },
      "future-continuous": {
        en: "At this time tomorrow, we will be boarding our flight to Boston.",
        tr: "Yarın bu saatte Boston uçağımıza biniyor olacağız.",
        highlight: "will be boarding",
        timeContextTr: "Yarın aynı saatte yaşanmakta olacak hareketli an.",
      },
      "future-perfect": {
        en: "By Friday evening, we will have booked every hotel along the route.",
        tr: "Cuma akşamına kadar güzergâhtaki her oteli ayırtmış olacağız.",
        highlight: "will have booked",
        timeContextTr: "Cuma akşamı sınırından önce bitmiş olacak plan.",
      },
      "future-perfect-continuous": {
        en: "By the time we land, we will have been flying for eleven hours.",
        tr: "İndiğimizde on bir saattir uçuyor olacağız.",
        highlight: "will have been flying",
        timeContextTr: "İniş noktasında tamamlanacak toplam uçuş süresi.",
      },
    },
  },
  {
    id: "fitness",
    labelTr: "Sağlık & Spor",
    verbThemeEn: "train for a race",
    examples: {
      "past-simple": {
        en: "He trained with a local running club all spring.",
        tr: "Bütün bahar yerel bir koşu kulübüyle antrenman yaptı.",
        highlight: "trained",
        timeContextTr: "Geçmiş bahar sezonunda tamamlanmış dönem.",
      },
      "past-continuous": {
        en: "He was stretching by the track when the coach blew the whistle.",
        tr: "Antrenör düdüğü çaldığında pistin kenarında esneme yapıyordu.",
        highlight: "was stretching",
        timeContextTr: "Düdük anında devam etmekte olan hazırlık.",
      },
      "past-perfect": {
        en: "He had trained for months before he entered his first half marathon.",
        tr: "İlk yarı maratonuna katılmadan önce aylarca antrenman yapmıştı.",
        highlight: "had trained",
        timeContextTr: "Yarıştan önce tamamlanmış hazırlık süreci.",
      },
      "past-perfect-continuous": {
        en: "She had been running uphill for forty minutes when her knee tightened.",
        tr: "Dizi kasıldığında kırk dakikadır yokuş yukarı koşuyordu.",
        highlight: "had been running",
        timeContextTr: "Kasılma anına kadar sürmüş olan yoğun efor.",
      },
      "present-simple": {
        en: "I jog five miles around the park every Tuesday morning.",
        tr: "Her salı sabahı parkın etrafında beş mil koşarım.",
        highlight: "jog",
        timeContextTr: "Haftalık düzenli egzersiz alışkanlığı.",
      },
      "present-continuous": {
        en: "She is training for the Chicago marathon this season.",
        tr: "Bu sezon Şikago maratonu için antrenman yapıyor.",
        highlight: "is training",
        timeContextTr: "Bu sezon boyunca aktif olan geçici hazırlık.",
      },
      "present-perfect": {
        en: "I have completed twelve strength workouts so far this month.",
        tr: "Bu ay şu ana kadar on iki güç antrenmanı tamamladım.",
        highlight: "have completed",
        timeContextTr: "Bu ayın içinde ulaşılan somut sayı sonucu.",
      },
      "present-perfect-continuous": {
        en: "They have been swimming together since last October.",
        tr: "Geçen ekimden beri birlikte yüzüyorlar.",
        highlight: "have been swimming",
        timeContextTr: "Ekimde başlayıp bugüne kesintisiz gelen rutin.",
      },
      "future-simple": {
        en: "I will join you at the gym right after work.",
        tr: "İşten hemen sonra spor salonunda sana katılacağım.",
        highlight: "will join",
        timeContextTr: "Şimdi verilen net katılım sözü.",
      },
      "future-continuous": {
        en: "At seven tomorrow morning, we will be cycling along the river trail.",
        tr: "Yarın sabah yedide nehir parkurunda bisiklet sürüyor olacağız.",
        highlight: "will be cycling",
        timeContextTr: "Yarın saat 07:00'de devam ediyor olacak aktivite.",
      },
      "future-perfect": {
        en: "By the end of August, she will have logged over two hundred miles.",
        tr: "Ağustos sonuna kadar iki yüz milden fazla koşmuş olacak.",
        highlight: "will have logged",
        timeContextTr: "Ağustos bitmeden ulaşılmış olacak toplam mesafe.",
      },
      "future-perfect-continuous": {
        en: "By next spring, I will have been lifting weights for three full years.",
        tr: "Gelecek baharda tam üç yıldır ağırlık çalışıyor olacağım.",
        highlight: "will have been lifting",
        timeContextTr: "Gelecek bahar noktasında dolacak toplam çalışma süresi.",
      },
    },
  },
];

export const TENSE_COMPARE_PRESETS: TenseComparePreset[] = [
  {
    id: "cmp-past-vs-pp",
    titleTr: "Past Simple vs. Present Perfect",
    tenseA: "past-simple",
    tenseB: "present-perfect",
    differenceTr:
      "Past Simple geçmişte kapısı kapanmış bir noktayı anlatır (dün, geçen yıl). Present Perfect ise geçmişten bugüne uzanan köprü kurar; sonucu şu an hâlâ masadadır.",
  },
  {
    id: "cmp-past-vs-pastcont",
    titleTr: "Past Simple vs. Past Continuous",
    tenseA: "past-simple",
    tenseB: "past-continuous",
    differenceTr:
      "Past Simple kısa, tamamlanmış ana olayı verir; Past Continuous ise o olayın içinde aktığı uzun arka plan sahnesini çizer.",
  },
  {
    id: "cmp-past-vs-pastperf",
    titleTr: "Past Simple vs. Past Perfect",
    tenseA: "past-simple",
    tenseB: "past-perfect",
    differenceTr:
      "Geçmişte iki olay olduğunda, daha ÖNCE tamamlananı Past Perfect (had + V3), daha sonra geleni Past Simple taşır.",
  },
  {
    id: "cmp-pres-vs-prescont",
    titleTr: "Present Simple vs. Present Continuous",
    tenseA: "present-simple",
    tenseB: "present-continuous",
    differenceTr:
      "Present Simple kalıcı gerçek ve rutinleri, Present Continuous ise tam şu an devam eden veya geçici olan eylemleri anlatır.",
  },
  {
    id: "cmp-pp-vs-ppc",
    titleTr: "Present Perfect vs. Present Perfect Cont.",
    tenseA: "present-perfect",
    tenseB: "present-perfect-continuous",
    differenceTr:
      "Present Perfect 'kaç tane / bitti mi?' sonucuna odaklanır; Present Perfect Continuous ise 'ne zamandır / kesintisiz süreç' duygusunu öne çıkarır.",
  },
  {
    id: "cmp-fut-vs-futperf",
    titleTr: "Future Simple vs. Future Perfect",
    tenseA: "future-simple",
    tenseB: "future-perfect",
    differenceTr:
      "Future Simple gelecekte yapılacak eylemi bildirir; Future Perfect ise gelecekteki belirli bir tarihten ÖNCE o işin bitmiş olacağını vurgular.",
  },
];

export function makeTenseId(
  timeZone: TenseTimeZone,
  aspect: TenseAspect
): TenseId {
  return `${timeZone}-${aspect}` as TenseId;
}

/**
 * Zaman çizelgesindeki 0..100 kaydırma koordinatını Past / Present / Future bölgesine eşler.
 */
export function coordinateToTimeZone(x: number): TenseTimeZone {
  if (x < 35) return "past";
  if (x > 65) return "future";
  return "present";
}

export function timeZoneToCoordinate(timeZone: TenseTimeZone): number {
  if (timeZone === "past") return 22;
  if (timeZone === "future") return 78;
  return 50;
}

export function getAllTenseIds(): TenseId[] {
  return Object.keys(TENSE_DEFINITIONS) as TenseId[];
}

export type TensePolarity = "positive" | "negative" | "question";
export type TenseComplexity = "core" | "advanced";

export type BlueprintSlotRole =
  | "anchor"
  | "subject"
  | "aux"
  | "verb"
  | "complement";

export interface TimelineBlueprintSlot {
  role: BlueprintSlotRole;
  labelTr: string;
  token: string;
}

export interface TensePolarityGuide {
  formula: string;
  howToTr: string;
  slots: TimelineBlueprintSlot[];
}

export interface TenseCorrectVsWrong {
  wrongEn: string;
  rightEn: string;
  whyTr: string;
}

export interface TenseConstructionGuide {
  positive: TensePolarityGuide;
  negative: TensePolarityGuide;
  question: TensePolarityGuide;
  correctVsWrong: TenseCorrectVsWrong;
}

export interface ChronologicalStopMeta {
  index: number;
  tenseId: TenseId;
  timeZone: TenseTimeZone;
  /** 0..100 eksenindeki kronolojik durak konumu (NOW = 50) */
  axisX: number;
  shortLabelEn: string;
  microTagTr: string;
}

/**
 * 12 İngilizce zamanın uzak geçmişten → şimdiye → uzak geleceğe kronolojik akış sırası.
 * Kaydırma çubuğu bu 12 durak boyunca kesintisiz ilerleyerek hem diyagramı hem cümleyi dönüştürür.
 */
export const CHRONOLOGICAL_TENSE_ORDER: readonly TenseId[] = [
  "past-perfect-continuous",
  "past-perfect",
  "past-continuous",
  "past-simple",
  "present-perfect-continuous",
  "present-perfect",
  "present-continuous",
  "present-simple",
  "future-simple",
  "future-continuous",
  "future-perfect",
  "future-perfect-continuous",
] as const;

export const CHRONOLOGICAL_STOP_META: readonly ChronologicalStopMeta[] = [
  {
    index: 0,
    tenseId: "past-perfect-continuous",
    timeZone: "past",
    axisX: 7,
    shortLabelEn: "Past Perf. Cont.",
    microTagTr: "Öncesinde sürdü",
  },
  {
    index: 1,
    tenseId: "past-perfect",
    timeZone: "past",
    axisX: 16,
    shortLabelEn: "Past Perfect",
    microTagTr: "Daha önce bitti",
  },
  {
    index: 2,
    tenseId: "past-continuous",
    timeZone: "past",
    axisX: 25,
    shortLabelEn: "Past Cont.",
    microTagTr: "Geçmişte akış",
  },
  {
    index: 3,
    tenseId: "past-simple",
    timeZone: "past",
    axisX: 34,
    shortLabelEn: "Past Simple",
    microTagTr: "Kapalı an",
  },
  {
    index: 4,
    tenseId: "present-perfect-continuous",
    timeZone: "present",
    axisX: 43,
    shortLabelEn: "Pres. Perf. Cont.",
    microTagTr: "Şimdiye sürdü",
  },
  {
    index: 5,
    tenseId: "present-perfect",
    timeZone: "present",
    axisX: 50,
    shortLabelEn: "Present Perfect",
    microTagTr: "Bugüne köprü",
  },
  {
    index: 6,
    tenseId: "present-continuous",
    timeZone: "present",
    axisX: 57,
    shortLabelEn: "Present Cont.",
    microTagTr: "Tam şu an",
  },
  {
    index: 7,
    tenseId: "present-simple",
    timeZone: "present",
    axisX: 65,
    shortLabelEn: "Present Simple",
    microTagTr: "Genel / Rutin",
  },
  {
    index: 8,
    tenseId: "future-simple",
    timeZone: "future",
    axisX: 74,
    shortLabelEn: "Future Simple",
    microTagTr: "Karar / Söz",
  },
  {
    index: 9,
    tenseId: "future-continuous",
    timeZone: "future",
    axisX: 82,
    shortLabelEn: "Future Cont.",
    microTagTr: "O saatte akış",
  },
  {
    index: 10,
    tenseId: "future-perfect",
    timeZone: "future",
    axisX: 90,
    shortLabelEn: "Future Perfect",
    microTagTr: "Tarihten önce",
  },
  {
    index: 11,
    tenseId: "future-perfect-continuous",
    timeZone: "future",
    axisX: 97,
    shortLabelEn: "Fut. Perf. Cont.",
    microTagTr: "Birikmiş süre",
  },
] as const;

export function tenseIdToChronologicalIndex(tenseId: TenseId): number {
  const idx = CHRONOLOGICAL_TENSE_ORDER.indexOf(tenseId);
  return idx >= 0 ? idx : 5;
}

export function chronologicalIndexToTenseId(index: number): TenseId {
  const clamped = Math.max(
    0,
    Math.min(CHRONOLOGICAL_TENSE_ORDER.length - 1, Math.round(index))
  );
  return CHRONOLOGICAL_TENSE_ORDER[clamped];
}

export function tenseIdToChronologicalCoordinate(tenseId: TenseId): number {
  return CHRONOLOGICAL_STOP_META[tenseIdToChronologicalIndex(tenseId)].axisX;
}

/**
 * 0..100 kaydırma koordinatını en yakın kronolojik zaman durağına (0..11) eşler.
 */
export function coordinateToChronologicalTenseId(x: number): TenseId {
  const clamped = Math.max(0, Math.min(100, x));
  let best = CHRONOLOGICAL_STOP_META[0];
  let bestDist = Math.abs(clamped - best.axisX);
  for (let i = 1; i < CHRONOLOGICAL_STOP_META.length; i++) {
    const candidate = CHRONOLOGICAL_STOP_META[i];
    const dist = Math.abs(clamped - candidate.axisX);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }
  return best.tenseId;
}

/**
 * 12 zamanın her biri için adım adım "Nasıl Kurulur?" mimari blokları ve "Nasıl Olmalı?" doğru/yanlış karşılaştırması.
 */
export const TENSE_GUIDANCE: Record<TenseId, TenseConstructionGuide> = {
  "past-simple": {
    positive: {
      formula: "Subject + V2",
      howToTr: "Özneden hemen sonra fiilin 2. hâlini (V2) kullan; tüm öznelerde tek biçimdir.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "verb", labelTr: "Fiil (V2)", token: "wrote / worked" },
        { role: "complement", labelTr: "Kapalı Zaman", token: "yesterday" },
      ],
    },
    negative: {
      formula: "Subject + didn't + V1",
      howToTr: "Olumsuzda 'didn't' geçmiş zamanı taşır; ana fiil mutlaka yalın (V1) hâle döner.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Yardımcı", token: "didn't" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write / work" },
        { role: "complement", labelTr: "Kapalı Zaman", token: "yesterday" },
      ],
    },
    question: {
      formula: "Did + Subject + V1?",
      howToTr: "'Did' öznenin başına gelir ve geçmişi üstlenir; fiil yalın (V1) kalır.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Did" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write / work" },
        { role: "complement", labelTr: "Kapalı Zaman", token: "yesterday?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I didn't wrote the report yesterday.",
      rightEn: "I didn't write the report yesterday.",
      whyTr: "'didn't' zaten geçmiş zamanı verdiği için fiil tekrar V2 yapılmaz, yalın V1 kalır.",
    },
  },
  "past-continuous": {
    positive: {
      formula: "Subject + was/were + V-ing",
      howToTr: "I/He/She/It ile 'was', You/We/They ile 'were' getirip fiile '-ing' ekle.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / We" },
        { role: "aux", labelTr: "was / were", token: "was / were" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Kesen Olay", token: "when the power went out" },
      ],
    },
    negative: {
      formula: "Subject + wasn't/weren't + V-ing",
      howToTr: "'wasn't / weren't' getir; ana fiildeki '-ing' eki aynen korunur.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / We" },
        { role: "aux", labelTr: "Olumsuz", token: "wasn't / weren't" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Zaman Çıpası", token: "when you called" },
      ],
    },
    question: {
      formula: "Was/Were + Subject + V-ing?",
      howToTr: "'Was / Were' öznenin önüne geçer; '-ing' yerinden oynamaz.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Were / Was" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Zaman Çıpası", token: "when the call came in?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I was writing the report while the power was going out.",
      rightEn: "I was writing the report when the power went out.",
      whyTr: "Uzun arka plan akışı Past Continuous, onu aniden bölen kısa olay ise Past Simple olur.",
    },
  },
  "past-perfect": {
    positive: {
      formula: "Subject + had + V3",
      howToTr: "Tüm öznelerde 'had + V3' kullan; bu olay diğer geçmiş çıpadan ÖNCE bitmiştir.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Önceki Geçmiş", token: "had (already)" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "anchor", labelTr: "2. Geçmiş Çıpa", token: "before the manager called" },
      ],
    },
    negative: {
      formula: "Subject + hadn't + V3",
      howToTr: "'hadn't + V3' ile ikinci geçmiş ana kadar eylemin henüz tamamlanmadığını belirt.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Olumsuz", token: "hadn't" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "anchor", labelTr: "2. Geçmiş Çıpa", token: "before the deadline hit" },
      ],
    },
    question: {
      formula: "Had + Subject + V3?",
      howToTr: "'Had' başa alınır, ardından özne ve fiilin 3. hâli (V3) gelir.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Had" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "anchor", labelTr: "2. Geçmiş Çıpa", token: "before the manager called?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "Before the manager called, I already wrote the report.",
      rightEn: "Before the manager called, I had already written the report.",
      whyTr: "İki geçmiş olay arasında daha önce tamamlananı netleştirmek için 'had + V3' kullanılır.",
    },
  },
  "past-perfect-continuous": {
    positive: {
      formula: "Subject + had been + V-ing",
      howToTr: "Tüm öznelerde 'had been + V-ing' kur; geçmiş bir ana kadar süren kesintisiz emeği göster.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / They" },
        { role: "aux", labelTr: "Süreç Köprüsü", token: "had been" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Süre + Çıpa", token: "for four hours before..." },
      ],
    },
    negative: {
      formula: "Subject + hadn't been + V-ing",
      howToTr: "'hadn't been + V-ing' ile o geçmiş ana kadar uzun bir sürecin yaşanmadığını ifade et.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / They" },
        { role: "aux", labelTr: "Olumsuz", token: "hadn't been" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Süre + Çıpa", token: "for long before..." },
      ],
    },
    question: {
      formula: "Had + Subject + been + V-ing?",
      howToTr: "Yalnızca 'Had' başa geçer; 'been + V-ing' özneden sonra birlikte kalır.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Had" },
        { role: "subject", labelTr: "Özne", token: "you / they" },
        { role: "verb", labelTr: "been + V-ing", token: "been writing" },
        { role: "anchor", labelTr: "Süre + Çıpa", token: "for hours before...?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I was writing for four hours before I took a break.",
      rightEn: "I had been writing for four hours before I took a break.",
      whyTr: "Geçmişteki bir noktaya kadar 'ne zamandır' sürdüğünü vurgularken 'was' yerine 'had been' gerekir.",
    },
  },
  "present-simple": {
    positive: {
      formula: "Subject + V1 (he/she/it + -s)",
      howToTr: "Rutin ve kalıcı gerçeklerde yalın V1 kullan; He/She/It öznesinde fiile '-s/-es' ekle.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "verb", labelTr: "Fiil (V1 / -s)", token: "write / lives" },
        { role: "complement", labelTr: "Rutin / Gerçek", token: "every Friday" },
      ],
    },
    negative: {
      formula: "Subject + don't/doesn't + V1",
      howToTr: "I/You/We/They ile 'don't', He/She/It ile 'doesn't' kullan; 'doesn't' geldiğinde '-s' düşer.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "don't / doesn't", token: "don't / doesn't" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write / live" },
        { role: "complement", labelTr: "Rutin / Gerçek", token: "on weekends" },
      ],
    },
    question: {
      formula: "Do/Does + Subject + V1?",
      howToTr: "'Do / Does' başa geçer; 'Does' varsa ana fiildeki '-s' takısı mutlaka kalkar.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Do / Does" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write / live" },
        { role: "complement", labelTr: "Rutin / Gerçek", token: "every Friday?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "She doesn't lives in Berlin, and I am write reports every Friday.",
      rightEn: "She doesn't live in Berlin, and I write reports every Friday.",
      whyTr: "'doesn't' sonrası '-s' düşer; rutinlerde fiilin önüne gereksiz 'am/is/are' konmaz.",
    },
  },
  "present-continuous": {
    positive: {
      formula: "Subject + am/is/are + V-ing",
      howToTr: "Özneye göre 'am / is / are' seç ve şu an akan eyleme '-ing' ekle.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "am / is / are", token: "am / is" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "complement", labelTr: "Şu An / Geçici", token: "right now" },
      ],
    },
    negative: {
      formula: "Subject + am/is/are not + V-ing",
      howToTr: "'am not / isn't / aren't' ile şu an gerçekleşmeyen eylemi kur; '-ing' korunur.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Olumsuz", token: "am not / isn't" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "complement", labelTr: "Şu An / Geçici", token: "right now" },
      ],
    },
    question: {
      formula: "Am/Is/Are + Subject + V-ing?",
      howToTr: "'Am / Is / Are' öznenin başına gelir; soru tonlamasıyla tamamlanır.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Are / Is" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "complement", labelTr: "Şu An / Geçici", token: "right now?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I am knowing the answer right now.",
      rightEn: "I know the answer right now.",
      whyTr: "know, want, believe gibi zihin/durum fiilleri şu an için bile '-ing' almaz, Present Simple kalır.",
    },
  },
  "present-perfect": {
    positive: {
      formula: "Subject + have/has + V3",
      howToTr: "I/You/We/They ile 'have', He/She/It ile 'has' getir; ardından fiilin 3. hâlini (V3) ekle.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "have / has", token: "have / has" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "complement", labelTr: "Bugünkü Etki", token: "the report, so it's ready" },
      ],
    },
    negative: {
      formula: "Subject + haven't/hasn't + V3",
      howToTr: "'haven't / hasn't + V3' kur; cümle sonundaki 'yet' bugüne kadar olmadığını vurgular.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Olumsuz", token: "haven't / hasn't" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "complement", labelTr: "Bugüne Kadar", token: "the report yet" },
      ],
    },
    question: {
      formula: "Have/Has + Subject + V3?",
      howToTr: "'Have / Has' öznenin önüne geçer; fiil mutlaka 3. hâlde (V3) kalır.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Have / Has" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "complement", labelTr: "Bugüne Kadar", token: "the report yet?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I have written the report yesterday.",
      rightEn: "I wrote the report yesterday. / I have written the report.",
      whyTr: "'yesterday' gibi kapalı geçmiş zaman zarfları Present Perfect ile birleşmez.",
    },
  },
  "present-perfect-continuous": {
    positive: {
      formula: "Subject + have/has been + V-ing",
      howToTr: "'have/has been + V-ing' kur; geçmişte başlayıp tam şimdiye dek kesintisiz süren zamanı vurgula.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Süreç Köprüsü", token: "have / has been" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Süre İşareti", token: "since nine o'clock" },
      ],
    },
    negative: {
      formula: "Subject + haven't/hasn't been + V-ing",
      howToTr: "'haven't / hasn't been + V-ing' ile son dönemdeki kesintiyi veya yokluğu anlat.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Olumsuz", token: "haven't / hasn't been" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "anchor", labelTr: "Süre İşareti", token: "all week" },
      ],
    },
    question: {
      formula: "Have/Has + Subject + been + V-ing?",
      howToTr: "'Have / Has' başa geçer ('How long have you been...?'); 'been + V-ing' özneden sonra gelir.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "How long have" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "been + V-ing", token: "been writing" },
        { role: "complement", labelTr: "Nesne", token: "this report?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I am waiting here since 9 o'clock.",
      rightEn: "I have been waiting here since 9 o'clock.",
      whyTr: "Türkçede '-dır bekliyorum' desek de İngilizce süre köprüsünde 'am waiting' değil 'have been waiting' ister.",
    },
  },
  "future-simple": {
    positive: {
      formula: "Subject + will + V1",
      howToTr: "Tüm öznelerde 'will + yalın V1' kullan; 'to' veya '-s' asla eklenmez.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Gelecek", token: "will" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write" },
        { role: "complement", labelTr: "Gelecek Zaman", token: "right after lunch" },
      ],
    },
    negative: {
      formula: "Subject + won't + V1",
      howToTr: "'will not' kısaltması 'won't' olur; ardından fiil yalın (V1) gelir.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Olumsuz", token: "won't" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write" },
        { role: "complement", labelTr: "Gelecek Zaman", token: "until tomorrow" },
      ],
    },
    question: {
      formula: "Will + Subject + V1?",
      howToTr: "'Will' öznenin başına geçer; ardından özne ve yalın fiil (V1) gelir.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Will" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "Yalın Fiil (V1)", token: "write" },
        { role: "complement", labelTr: "Gelecek Zaman", token: "after lunch?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "I will to send you the summary after lunch.",
      rightEn: "I will send you the summary after lunch.",
      whyTr: "Modal yardımcı fiil 'will' sonrası fiil doğrudan yalın (V1) gelir; araya 'to' konmaz.",
    },
  },
  "future-continuous": {
    positive: {
      formula: "Subject + will be + V-ing",
      howToTr: "'will' ile '-ing' arasına mutlaka 'be' koy; gelecekteki belirli bir saatte süren sahneyi çiz.",
      slots: [
        { role: "anchor", labelTr: "Gelecek Saat", token: "At 3 p.m. tomorrow," },
        { role: "subject", labelTr: "Özne", token: "I" },
        { role: "aux", labelTr: "will be", token: "will be" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
      ],
    },
    negative: {
      formula: "Subject + won't be + V-ing",
      howToTr: "'won't be + V-ing' ile gelecekteki o saatte meşgul olmayacağını belirt.",
      slots: [
        { role: "anchor", labelTr: "Gelecek Saat", token: "At 3 p.m. tomorrow," },
        { role: "subject", labelTr: "Özne", token: "I" },
        { role: "aux", labelTr: "Olumsuz", token: "won't be" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
      ],
    },
    question: {
      formula: "Will + Subject + be + V-ing?",
      howToTr: "Yalnızca 'Will' başa geçer; 'be + V-ing' özneden sonra birlikte kalır.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Will" },
        { role: "subject", labelTr: "Özne", token: "you" },
        { role: "verb", labelTr: "be + V-ing", token: "be writing" },
        { role: "anchor", labelTr: "Gelecek Saat", token: "at 3 p.m. tomorrow?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "At three o'clock tomorrow, I will writing the report.",
      rightEn: "At three o'clock tomorrow, I will be writing the report.",
      whyTr: "'will' doğrudan '-ing' alamaz; arada mutlaka 'be' yardımcı fiili bulunmalıdır.",
    },
  },
  "future-perfect": {
    positive: {
      formula: "Subject + will have + V3",
      howToTr: "Tüm öznelerde 'will have + V3' ('has' olmaz!) kur; 'by...' sınırından önce biteceğini söyle.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "will have", token: "will have" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "anchor", labelTr: "Son Tarih (by)", token: "by Friday afternoon" },
      ],
    },
    negative: {
      formula: "Subject + won't have + V3",
      howToTr: "'won't have + V3' ile o son tarihe kadar işin henüz bitmemiş olacağını bildir.",
      slots: [
        { role: "subject", labelTr: "Özne", token: "I / She" },
        { role: "aux", labelTr: "Olumsuz", token: "won't have" },
        { role: "verb", labelTr: "Fiil (V3)", token: "written" },
        { role: "anchor", labelTr: "Son Tarih (by)", token: "by Friday afternoon" },
      ],
    },
    question: {
      formula: "Will + Subject + have + V3?",
      howToTr: "'Will' başa geçer; 'have + V3' özneden sonra gelir (He/She için bile 'have' kalır).",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Will" },
        { role: "subject", labelTr: "Özne", token: "you / she" },
        { role: "verb", labelTr: "have + V3", token: "have written" },
        { role: "anchor", labelTr: "Son Tarih (by)", token: "by Friday?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "She will has finished the report until Friday.",
      rightEn: "She will have finished the report by Friday.",
      whyTr: "'will' sonrası daima 'have' gelir ('has' olmaz) ve tamamlama sınırı 'until' değil 'by' ile verilir.",
    },
  },
  "future-perfect-continuous": {
    positive: {
      formula: "Subject + will have been + V-ing",
      howToTr: "'will have been + V-ing' kur; gelecekteki dönüm noktasında birikmiş toplam süreyi ('by... for...') ver.",
      slots: [
        { role: "anchor", labelTr: "Dönüm Noktası", token: "By six o'clock," },
        { role: "subject", labelTr: "Özne", token: "I" },
        { role: "aux", labelTr: "will have been", token: "will have been" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "complement", labelTr: "Toplam Süre", token: "for eight hours" },
      ],
    },
    negative: {
      formula: "Subject + won't have been + V-ing",
      howToTr: "'won't have been + V-ing' ile o tarihte o kadar uzun süredir devam etmiyor olacağını belirt.",
      slots: [
        { role: "anchor", labelTr: "Dönüm Noktası", token: "By six o'clock," },
        { role: "subject", labelTr: "Özne", token: "I" },
        { role: "aux", labelTr: "Olumsuz", token: "won't have been" },
        { role: "verb", labelTr: "Akış Fiili (V-ing)", token: "writing" },
        { role: "complement", labelTr: "Toplam Süre", token: "for that long" },
      ],
    },
    question: {
      formula: "Will + Subject + have been + V-ing?",
      howToTr: "'Will' öznenin başına gelir; 'have been + V-ing' özneden sonra kesintisiz akar.",
      slots: [
        { role: "aux", labelTr: "Baş Yardımcı", token: "Will" },
        { role: "subject", labelTr: "Özne", token: "you" },
        { role: "verb", labelTr: "have been + V-ing", token: "have been writing" },
        { role: "anchor", labelTr: "Süre + Nokta", token: "for eight hours by six?" },
      ],
    },
    correctVsWrong: {
      wrongEn: "By next June, I will working here for five years.",
      rightEn: "By next June, I will have been working here for five years.",
      whyTr: "Gelecekteki bir tarihte toplam süreyi biriktirirken 'will have been + V-ing' tam zinciri kurulur.",
    },
  },
};

