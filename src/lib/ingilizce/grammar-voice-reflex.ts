/**
 * Sesli Gramer Refleksi — Çevrimdışı Whisper ile "Dönüştür ve Söyle"
 *
 * 36 adet A1–C2 düzeyinde aktif sözlü dönüşüm görevi ve çift katmanlı
 * değerlendirme motoru:
 *   1. Gramer dönüşümü doğru mu? (odak yapı + kabul edilen doğal varyantlar + Turklish tuzak tespiti)
 *   2. Kelime kelime telaffuz analizi (pronunciation-evaluator.ts entegrasyonu)
 */

import type { GrammarLevelId } from "./grammar-types";
import {
  evaluateSpokenSentence,
  type SentencePronunciationReport,
} from "./pronunciation-evaluator";

export type VoiceReflexCategory =
  | "negation"
  | "question"
  | "tense-shift"
  | "passive"
  | "conditional"
  | "reported"
  | "modal"
  | "inversion";

export interface VoiceReflexCategoryMeta {
  id: VoiceReflexCategory;
  labelTr: string;
  shortTr: string;
}

export const VOICE_REFLEX_CATEGORIES: VoiceReflexCategoryMeta[] = [
  { id: "negation", labelTr: "Olumsuz Yap", shortTr: "Olumsuz" },
  { id: "question", labelTr: "Soruya Çevir", shortTr: "Soru" },
  { id: "tense-shift", labelTr: "Zaman Kaydır", shortTr: "Zaman" },
  { id: "passive", labelTr: "Edilgen Çatı", shortTr: "Passive" },
  { id: "conditional", labelTr: "Koşul & Pişmanlık", shortTr: "Koşul" },
  { id: "reported", labelTr: "Dolaylı Anlatım", shortTr: "Aktarım" },
  { id: "modal", labelTr: "Kip & Çıkarım", shortTr: "Modal" },
  { id: "inversion", labelTr: "Vurgu & Devrik", shortTr: "C1–C2" },
];

export interface VoiceReflexTrapPattern {
  /** Normalleştirilmiş küçük harf regex deseni */
  pattern: string;
  /** Kullanıcı bu tuzağa düştüyse gösterilecek Türkçe açıklama */
  feedbackTr: string;
}

export interface VoiceReflexDrill {
  id: string;
  level: GrammarLevelId;
  category: VoiceReflexCategory;
  sourceEn: string;
  sourceTr: string;
  instructionTr: string;
  targetEn: string;
  acceptedVariants: string[];
  focusStructure: string;
  /** Gramer dönüşümünün geçerli sayılması için konuşmada bulunması gereken alternatif odak parçaları */
  requiredAnyPatterns: string[];
  /** Çok parçalı yapılar için (örn. If I had + would join; hasn't sent + yet) her gruptan en az bir eşleşme zorunlu */
  requiredAllGroups?: string[][];
  hintChunks: string[];
  grammarRuleTr: string;
  commonMistakeTrapTr: string;
  traps?: VoiceReflexTrapPattern[];
}

export const VOICE_REFLEX_DRILLS: VoiceReflexDrill[] = [
  // ── 1. OLUMSUZ YAP (Negation) ──
  {
    id: "vr-neg-01",
    level: "A1",
    category: "negation",
    sourceEn: "She works in Berlin.",
    sourceTr: "O Berlin'de çalışır.",
    instructionTr: "Geçmiş zaman + olumsuz olarak söyle",
    targetEn: "She didn't work in Berlin.",
    acceptedVariants: [
      "She didn't work in Berlin.",
      "She did not work in Berlin.",
    ],
    focusStructure: "didn't work",
    requiredAnyPatterns: ["didn't work", "did not work"],
    hintChunks: ["She", "didn't", "work (yalın)", "in Berlin"],
    grammarRuleTr:
      "Geçmiş olumsuzda 'didn't' geçmiş zamanı tek başına taşır; ana fiil mutlaka yalın (work) kalır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'She didn't worked' — 'did' varken fiile ikinci kez '-ed' eklenmez.",
    traps: [
      {
        pattern: "did(n't| not)\\s+worked",
        feedbackTr:
          "'didn't worked' söyledin: 'didn't' zaten geçmiş zamanı taşır, fiili yalın 'work' olarak bırak.",
      },
      {
        pattern: "does(n't| not)\\s+work",
        feedbackTr:
          "Geniş zamanda (doesn't) kaldın; görev geçmiş zaman (didn't work) istiyordu.",
      },
    ],
  },
  {
    id: "vr-neg-02",
    level: "A1",
    category: "negation",
    sourceEn: "He plays tennis on Sundays.",
    sourceTr: "O pazarları tenis oynar.",
    instructionTr: "Geniş zaman olumsuz yap",
    targetEn: "He doesn't play tennis on Sundays.",
    acceptedVariants: [
      "He doesn't play tennis on Sundays.",
      "He does not play tennis on Sundays.",
    ],
    focusStructure: "doesn't play",
    requiredAnyPatterns: ["doesn't play", "does not play"],
    hintChunks: ["He", "doesn't", "play (-s yok)", "tennis on Sundays"],
    grammarRuleTr:
      "He/She/It olumsuzunda 'doesn't + V1' kullanılır; '-s' takısı yardımcı fiile geçtiği için fiilden düşer.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'He don't play' veya 'He doesn't plays'.",
    traps: [
      {
        pattern: "he\\s+don't\\s+play",
        feedbackTr:
          "'He don't' günlük argo hariç hatalıdır; üçüncü tekil şahısta 'He doesn't play' kullan.",
      },
      {
        pattern: "doesn't\\s+plays|does not\\s+plays",
        feedbackTr:
          "'doesn't' zaten -s takısını taşıyor; 'plays' değil yalın 'play' demelisin.",
      },
    ],
  },
  {
    id: "vr-neg-03",
    level: "A2",
    category: "negation",
    sourceEn: "They went to the concert last night.",
    sourceTr: "Dün gece konsere gittiler.",
    instructionTr: "Olumsuz cümleye çevir",
    targetEn: "They didn't go to the concert last night.",
    acceptedVariants: [
      "They didn't go to the concert last night.",
      "They did not go to the concert last night.",
    ],
    focusStructure: "didn't go",
    requiredAnyPatterns: ["didn't go", "did not go"],
    hintChunks: ["They", "didn't", "go (went değil)", "to the concert last night"],
    grammarRuleTr:
      "Düzensiz fiiller (went → go) geçmiş olumsuzda 'didn't' gelince tekrar yalın haline döner.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'They didn't went' — düzensiz V2 hali olumsuzda asla kalmaz.",
    traps: [
      {
        pattern: "did(n't| not)\\s+went",
        feedbackTr:
          "'didn't went' söyledin: 'didn't' gelince düzensiz 'went' hemen yalın 'go' olur.",
      },
    ],
  },
  {
    id: "vr-neg-04",
    level: "A2",
    category: "negation",
    sourceEn: "She has already sent the invoice.",
    sourceTr: "Faturayı çoktan gönderdi.",
    instructionTr: "Henüz göndermediğini söyle (yet ile olumsuz)",
    targetEn: "She hasn't sent the invoice yet.",
    acceptedVariants: [
      "She hasn't sent the invoice yet.",
      "She has not sent the invoice yet.",
    ],
    focusStructure: "hasn't sent ... yet",
    requiredAnyPatterns: ["hasn't sent", "has not sent"],
    requiredAllGroups: [["hasn't sent", "has not sent"], ["yet"]],
    hintChunks: ["She", "hasn't sent", "the invoice", "yet"],
    grammarRuleTr:
      "Olumlu 'already' olumsuz Present Perfect'te cümle sonundaki 'yet' ile yer değiştirir.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'She didn't sent yet' veya 'hasn't already sent'.",
    traps: [
      {
        pattern: "has(n't| not)\\s+already",
        feedbackTr:
          "Olumsuz cümlede 'already' yerine cümle sonunda 'yet' kullanılır.",
      },
    ],
  },
  {
    id: "vr-neg-05",
    level: "B1",
    category: "negation",
    sourceEn: "I used to drink a lot of coffee.",
    sourceTr: "Eskiden çok kahve içerdim.",
    instructionTr: "Eskiden içmediğini söyle (olumsuz)",
    targetEn: "I didn't use to drink a lot of coffee.",
    acceptedVariants: [
      "I didn't use to drink a lot of coffee.",
      "I did not use to drink a lot of coffee.",
    ],
    focusStructure: "didn't use to",
    requiredAnyPatterns: ["didn't use to", "did not use to", "didn't used to"],
    hintChunks: ["I", "didn't use to", "drink", "a lot of coffee"],
    grammarRuleTr:
      "Geçmiş alışkanlık olumsuzda 'didn't use to + V1' kalıbıyla kurulur.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'I wasn't used to drink' (be used to + -ing ile karışır).",
    traps: [
      {
        pattern: "was(n't| not)\\s+used to\\s+drink",
        feedbackTr:
          "'wasn't used to' alışık olmamak demektir; eski alışkanlığın olumsuzunda 'didn't use to drink' kullanılır.",
      },
    ],
  },

  // ── 2. SORUYA ÇEVİR (Questions) ──
  {
    id: "vr-q-01",
    level: "A1",
    category: "question",
    sourceEn: "She lives near the train station.",
    sourceTr: "O tren istasyonunun yakınında yaşıyor.",
    instructionTr: "Evet/Hayır sorusuna çevir",
    targetEn: "Does she live near the train station?",
    acceptedVariants: ["Does she live near the train station?"],
    focusStructure: "Does she live",
    requiredAnyPatterns: ["does she live"],
    hintChunks: ["Does", "she", "live (-s yok)", "near the train station?"],
    grammarRuleTr:
      "He/She/It sorularında başa 'Does' gelir ve ana fiil yalın (live) kalır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Is she live?' veya 'Does she lives?'.",
    traps: [
      {
        pattern: "is she live",
        feedbackTr:
          "Eylem fiili (live) varken soru 'Is' ile değil 'Does' ile açılır.",
      },
      {
        pattern: "does she lives",
        feedbackTr:
          "'Does' zaten üçüncü tekil ekini aldı; fiil 'live' olarak yalın kalmalı.",
      },
    ],
  },
  {
    id: "vr-q-02",
    level: "A1",
    category: "question",
    sourceEn: "You saw him at the airport yesterday.",
    sourceTr: "Onu dün havalimanında gördün.",
    instructionTr: "Geçmiş zaman sorusuna çevir",
    targetEn: "Did you see him at the airport yesterday?",
    acceptedVariants: ["Did you see him at the airport yesterday?"],
    focusStructure: "Did you see",
    requiredAnyPatterns: ["did you see"],
    hintChunks: ["Did", "you", "see (saw değil)", "him at the airport yesterday?"],
    grammarRuleTr:
      "Geçmiş zaman sorusu 'Did + Özne + V1' ile kurulur; 'saw' fiili 'see' olur.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Did you saw him?' — geçmiş soruda V2 kullanılmaz.",
    traps: [
      {
        pattern: "did you saw",
        feedbackTr:
          "'Did you saw' sık yapılan bir reflekstir; 'Did' varken fiil yalın 'see' olur.",
      },
    ],
  },
  {
    id: "vr-q-03",
    level: "A2",
    category: "question",
    sourceEn: "They have booked the hotel rooms.",
    sourceTr: "Otel odalarını ayırttılar.",
    instructionTr: "Present Perfect sorusuna çevir",
    targetEn: "Have they booked the hotel rooms?",
    acceptedVariants: [
      "Have they booked the hotel rooms?",
      "Have they booked the hotel rooms yet?",
    ],
    focusStructure: "Have they booked",
    requiredAnyPatterns: ["have they booked"],
    hintChunks: ["Have", "they", "booked", "the hotel rooms?"],
    grammarRuleTr:
      "Present Perfect sorusunda yardımcı fiil 'Have/Has' öznenin önüne geçer, V3 (booked) aynen kalır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Do they have booked?' — 'Do' eklenmez, 'Have' başa gelir.",
    traps: [
      {
        pattern: "do they have booked|did they have booked",
        feedbackTr:
          "Present Perfect'te 'Do/Did' getirilmez; doğrudan 'Have they booked...?' şeklinde sorulur.",
      },
    ],
  },
  {
    id: "vr-q-04",
    level: "B1",
    category: "question",
    sourceEn: "Where does the bus stop?",
    sourceTr: "Otobüs nerede duruyor?",
    instructionTr: "Kibar dolaylı soruya çevir ('Could you tell me...' ile)",
    targetEn: "Could you tell me where the bus stops?",
    acceptedVariants: [
      "Could you tell me where the bus stops?",
      "Can you tell me where the bus stops?",
    ],
    focusStructure: "where the bus stops",
    requiredAnyPatterns: ["where the bus stops"],
    hintChunks: ["Could you tell me", "where", "the bus stops (düz sıra)"],
    grammarRuleTr:
      "Dolaylı sorularda ('Could you tell me...') ikinci kısım düz cümle sırasına döner: 'where does the bus stop' değil 'where the bus stops'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Could you tell me where does the bus stop?'.",
    traps: [
      {
        pattern: "where does the bus stop",
        feedbackTr:
          "Dolaylı soru içinde ikinci kez soru sırası kurulmaz: 'where does the bus stop' yerine 'where the bus stops' de.",
      },
    ],
  },
  {
    id: "vr-q-05",
    level: "B1",
    category: "question",
    sourceEn: "She has been waiting for an hour.",
    sourceTr: "Bir saattir bekliyor.",
    instructionTr: "'Ne zamandır bekliyor?' diye sor (How long)",
    targetEn: "How long has she been waiting?",
    acceptedVariants: ["How long has she been waiting?"],
    focusStructure: "How long has she been waiting",
    requiredAnyPatterns: ["how long has she been waiting"],
    hintChunks: ["How long", "has she", "been waiting?"],
    grammarRuleTr:
      "Süregelen bir eylemin süresini sorarken 'How long + has/have + özne + been + V-ing' kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'How long is she waiting?' (Türkçedeki 'bekliyor' çevirisi).",
    traps: [
      {
        pattern: "how long is she waiting",
        feedbackTr:
          "Geçmişten şimdiye uzanan süre için 'is waiting' değil 'has she been waiting' gerekir.",
      },
    ],
  },

  // ── 3. ZAMAN KAYDIR (Tense Shift) ──
  {
    id: "vr-ts-01",
    level: "A2",
    category: "tense-shift",
    sourceEn: "I live in Istanbul.",
    sourceTr: "İstanbul'da yaşıyorum.",
    instructionTr: "5 yıldır hâlâ yaşadığını söyle (Present Perfect)",
    targetEn: "I have lived in Istanbul for five years.",
    acceptedVariants: [
      "I have lived in Istanbul for five years.",
      "I've lived in Istanbul for five years.",
      "I have lived in Istanbul for 5 years.",
      "I've lived in Istanbul for 5 years.",
      "I have been living in Istanbul for five years.",
      "I've been living in Istanbul for five years.",
      "I have been living in Istanbul for 5 years.",
      "I've been living in Istanbul for 5 years.",
    ],
    focusStructure: "have lived ... for five years",
    requiredAnyPatterns: [
      "have lived",
      "i've lived",
      "have been living",
      "i've been living",
    ],
    requiredAllGroups: [
      ["have lived", "i've lived", "have been living", "i've been living"],
      ["for five years", "for 5 years"],
    ],
    hintChunks: ["I have lived", "in Istanbul", "for five years"],
    grammarRuleTr:
      "Geçmişte başlayıp hâlâ süren durumlarda Present Simple/Continuous değil 'have/has + V3' ve süre için 'for' kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'I am living in Istanbul since 5 years'.",
    traps: [
      {
        pattern: "since\\s+(five|5)\\s+years",
        feedbackTr:
          "Süre miktarı (5 yıl) ile 'since' değil 'for five years' kullanılır.",
      },
      {
        pattern: "i am living.*(for|since)",
        feedbackTr:
          "Geçmişten bugüne uzanan süreçte 'I am living' yerine 'I have lived / have been living' kullan.",
      },
    ],
  },
  {
    id: "vr-ts-02",
    level: "A2",
    category: "tense-shift",
    sourceEn: "She reads a book every evening.",
    sourceTr: "Her akşam bir kitap okur.",
    instructionTr: "Tam şu anda okuduğunu söyle (Present Continuous)",
    targetEn: "She is reading a book right now.",
    acceptedVariants: [
      "She is reading a book right now.",
      "She's reading a book right now.",
      "She is reading a book now.",
      "She's reading a book now.",
    ],
    focusStructure: "is reading",
    requiredAnyPatterns: ["is reading", "she's reading"],
    hintChunks: ["She is", "reading", "a book", "right now"],
    grammarRuleTr:
      "Konuşma anında devam eden eylemler 'am/is/are + V-ing' ile kurulur.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'She reading a book' ('is' yardımcı fiilini yutmak).",
    traps: [
      {
        pattern: "she\\s+reading",
        feedbackTr:
          "'is' yardımcı fiilini yuttun: 'She is reading' şeklinde kur.",
      },
    ],
  },
  {
    id: "vr-ts-03",
    level: "B1",
    category: "tense-shift",
    sourceEn: "We finish the report at five.",
    sourceTr: "Raporu saat beşte bitiririz.",
    instructionTr: "Saat beşten ÖNCE bitirmiş olacağımızı söyle (Future Perfect)",
    targetEn: "We will have finished the report by five.",
    acceptedVariants: [
      "We will have finished the report by five.",
      "We'll have finished the report by five.",
      "We will have finished the report by 5.",
      "We'll have finished the report by 5.",
    ],
    focusStructure: "will have finished ... by five",
    requiredAnyPatterns: ["will have finished", "we'll have finished"],
    requiredAllGroups: [
      ["will have finished", "we'll have finished"],
      ["by five", "by 5"],
    ],
    hintChunks: ["We will have", "finished", "the report", "by five"],
    grammarRuleTr:
      "Gelecekteki belirli bir noktadan ('by five') önce tamamlanacak işler 'will have + V3' ile ifade edilir.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'We will finished' ('have' yardımcı fiilini atlamak).",
    traps: [
      {
        pattern: "will\\s+finished",
        feedbackTr:
          "'will' ardından 'V3' tek başına gelmez; 'will have finished' kullan.",
      },
    ],
  },
  {
    id: "vr-ts-04",
    level: "B1",
    category: "tense-shift",
    sourceEn: "The train left. Then we arrived at the station.",
    sourceTr: "Tren ayrıldı. Sonra istasyona vardık.",
    instructionTr: "Biz vardığımızda trenin ÇOKTAN gittiğini tek cümlede söyle (Past Perfect)",
    targetEn: "The train had already left when we arrived.",
    acceptedVariants: [
      "The train had already left when we arrived.",
      "The train had left when we arrived.",
      "When we arrived, the train had already left.",
      "When we arrived, the train had left.",
    ],
    focusStructure: "had already left",
    requiredAnyPatterns: ["had already left", "had left"],
    hintChunks: ["The train", "had already left", "when we arrived"],
    grammarRuleTr:
      "Geçmişteki iki olaydan DAHA ÖNCE olanı vurgulamak için 'had + V3' (Past Perfect) kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: İki olayı da Past Simple ile bırakmak veya 'was left' demek.",
    traps: [
      {
        pattern: "was\\s+(already\\s+)?left",
        feedbackTr:
          "'was left' edilgen (bırakıldı) anlamı verir; 'ayrılmıştı' için 'had already left' kullan.",
      },
    ],
  },
  {
    id: "vr-ts-05",
    level: "B1",
    category: "tense-shift",
    sourceEn: "I cook dinner every night.",
    sourceTr: "Her gece akşam yemeği pişiririm.",
    instructionTr: "Dün telefon çaldığında yemek pişirmekte olduğunu söyle",
    targetEn: "I was cooking dinner when the phone rang.",
    acceptedVariants: [
      "I was cooking dinner when the phone rang.",
      "When the phone rang, I was cooking dinner.",
    ],
    focusStructure: "was cooking ... when ... rang",
    requiredAnyPatterns: ["was cooking"],
    requiredAllGroups: [["was cooking"], ["rang"]],
    hintChunks: ["I was cooking dinner", "when", "the phone rang"],
    grammarRuleTr:
      "Arka planda süren uzun eylem 'was/were + V-ing', onu bölen ani olay ise 'Past Simple (rang)' olur.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'I cooked dinner when the phone was ringing'.",
    traps: [
      {
        pattern: "i cooked dinner when",
        feedbackTr:
          "Arka planda devam eden uzun eylem (yemek pişirme) Past Continuous ('was cooking') olmalı.",
      },
      {
        pattern: "phone was ringing",
        feedbackTr:
          "Süreci bölen ani olay (telefonun çalması) Past Simple olur: 'when the phone rang'.",
      },
    ],
  },
  {
    id: "vr-ts-06",
    level: "B2",
    category: "tense-shift",
    sourceEn: "They build the new bridge this year.",
    sourceTr: "Yeni köprüyü bu yıl inşa ediyorlar.",
    instructionTr: "Gelecek yıl bu vakitlerde inşa ediyor olacaklarını söyle (Future Continuous)",
    targetEn: "They will be building the new bridge this time next year.",
    acceptedVariants: [
      "They will be building the new bridge this time next year.",
      "They'll be building the new bridge this time next year.",
    ],
    focusStructure: "will be building",
    requiredAnyPatterns: ["will be building", "they'll be building"],
    hintChunks: ["They will be", "building", "the new bridge", "this time next year"],
    grammarRuleTr:
      "Gelecekteki belirli bir anda devam ediyor olacak süreçler 'will be + V-ing' ile anlatılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'They will building' ('be' fiilini unutmak).",
    traps: [
      {
        pattern: "will\\s+building",
        feedbackTr:
          "'will' ile '-ing' arasında mutlaka 'be' bulunmalı: 'will be building'.",
      },
    ],
  },

  // ── 4. EDİLGEN ÇATI (Passive) ──
  {
    id: "vr-pas-01",
    level: "A2",
    category: "passive",
    sourceEn: "The architect designed this museum.",
    sourceTr: "Bu müzeyi mimar tasarladı.",
    instructionTr: "Edilgen (Passive) yap — 'This museum' ile başla",
    targetEn: "This museum was designed by the architect.",
    acceptedVariants: [
      "This museum was designed by the architect.",
      "This museum was designed.",
    ],
    focusStructure: "was designed",
    requiredAnyPatterns: ["was designed"],
    hintChunks: ["This museum", "was designed", "by the architect"],
    grammarRuleTr:
      "Geçmiş zaman edilgen çatı: Nesne başa geçer + 'was/were + V3 (designed)'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'This museum designed by the architect' ('was' olmadan etken kalır).",
    traps: [
      {
        pattern: "museum\\s+designed",
        feedbackTr:
          "Edilgen çatıda 'was' olmadan müze kendi kendini tasarlamış gibi duyulur: 'was designed'.",
      },
    ],
  },
  {
    id: "vr-pas-02",
    level: "B1",
    category: "passive",
    sourceEn: "Workers are repairing the main road.",
    sourceTr: "İşçiler ana yolu onarıyor.",
    instructionTr: "Şimdiki zaman edilgen yap — 'The main road' ile başla",
    targetEn: "The main road is being repaired.",
    acceptedVariants: [
      "The main road is being repaired.",
      "The main road is being repaired by workers.",
    ],
    focusStructure: "is being repaired",
    requiredAnyPatterns: ["is being repaired"],
    hintChunks: ["The main road", "is being", "repaired"],
    grammarRuleTr:
      "Şu an yapılmakta olan edilgen eylem: 'am/is/are + being + V3'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'The main road is repairing' veya 'is been repaired'.",
    traps: [
      {
        pattern: "is\\s+repairing",
        feedbackTr:
          "'is repairing' yol kendi kendini onarıyor demektir; edilgen için 'is being repaired' kullan.",
      },
      {
        pattern: "is\\s+been\\s+repaired",
        feedbackTr:
          "Şimdiki zaman edilgende 'been' değil 'being' kullanılır: 'is being repaired'.",
      },
    ],
  },
  {
    id: "vr-pas-03",
    level: "B1",
    category: "passive",
    sourceEn: "Someone has stolen my laptop.",
    sourceTr: "Birisi dizüstü bilgisayarımı çaldı.",
    instructionTr: "Edilgen (Present Perfect Passive) yap — 'My laptop' ile başla",
    targetEn: "My laptop has been stolen.",
    acceptedVariants: [
      "My laptop has been stolen.",
      "My laptop's been stolen.",
    ],
    focusStructure: "has been stolen",
    requiredAnyPatterns: ["has been stolen", "laptop's been stolen"],
    hintChunks: ["My laptop", "has been", "stolen"],
    grammarRuleTr:
      "Present Perfect Passive: 'has/have + been + V3 (stolen)'. Yapan belirsiz olduğu için 'by someone' eklenmez.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'My laptop has stolen' ('been' atlanırsa etken olur).",
    traps: [
      {
        pattern: "has\\s+stolen",
        feedbackTr:
          "'been' eksik kaldı: 'My laptop has been stolen' demelisin.",
      },
    ],
  },
  {
    id: "vr-pas-04",
    level: "B2",
    category: "passive",
    sourceEn: "They must approve the budget before Friday.",
    sourceTr: "Bütçeyi cumadan önce onaylamalılar.",
    instructionTr: "Modal Passive yap — 'The budget' ile başla",
    targetEn: "The budget must be approved before Friday.",
    acceptedVariants: ["The budget must be approved before Friday."],
    focusStructure: "must be approved",
    requiredAnyPatterns: ["must be approved"],
    hintChunks: ["The budget", "must be", "approved", "before Friday"],
    grammarRuleTr:
      "Modal fiillerle edilgen çatı her zaman 'modal + be + V3' şeklindedir.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'The budget must approved' ('be' yutulur).",
    traps: [
      {
        pattern: "must\\s+approved",
        feedbackTr:
          "Modal edilgende 'be' mutlaka söylenir: 'must be approved'.",
      },
    ],
  },
  {
    id: "vr-pas-05",
    level: "C1",
    category: "passive",
    sourceEn: "People believe that the company hid the data.",
    sourceTr: "İnsanlar şirketin veriyi gizlediğine inanıyor.",
    instructionTr: "Akademik edilgen kalıba çevir ('The company is believed...')",
    targetEn: "The company is believed to have hidden the data.",
    acceptedVariants: ["The company is believed to have hidden the data."],
    focusStructure: "is believed to have hidden",
    requiredAnyPatterns: ["is believed to have hidden"],
    hintChunks: ["The company", "is believed", "to have hidden", "the data"],
    grammarRuleTr:
      "Geçmişteki bir eyleme dair şimdiki inancı raporlarken 'is believed + to have + V3' (perfect infinitive) kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'is believed to hide' (gizlediğini değil, şu an gizlediğini söyler).",
    traps: [
      {
        pattern: "is believed to hide",
        feedbackTr:
          "Olay geçmişte olduğu için 'to hide' yerine 'to have hidden' (perfect infinitive) gerekir.",
      },
    ],
  },

  // ── 5. KOŞUL & PİŞMANLIK (Conditionals) ──
  {
    id: "vr-cond-01",
    level: "B1",
    category: "conditional",
    sourceEn: "I don't have enough time, so I can't join you.",
    sourceTr: "Yeterli vaktim yok, bu yüzden sana katılamıyorum.",
    instructionTr: "Hayali koşul yap (2nd Conditional: 'If I had...')",
    targetEn: "If I had enough time, I would join you.",
    acceptedVariants: [
      "If I had enough time, I would join you.",
      "If I had enough time, I'd join you.",
      "If I had enough time, I could join you.",
    ],
    focusStructure: "If I had ... I would join",
    requiredAnyPatterns: ["if i had", "would join", "i'd join", "could join"],
    requiredAllGroups: [
      ["if i had"],
      ["would join", "i'd join", "could join"],
    ],
    hintChunks: ["If I had", "enough time,", "I would join you"],
    grammarRuleTr:
      "Şu anki gerçeğin tersini hayal ederken: 'If + Past Simple (had), ... would + V1 (join)'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'If I would have time, I would join you'.",
    traps: [
      {
        pattern: "if i would have",
        feedbackTr:
          "'If' cümleciğinin içine 'would' girmez: 'If I had enough time, I would join you'.",
      },
      {
        pattern: "if i have enough time",
        feedbackTr:
          "2nd Conditional hayali koşulda 'If I have' değil bir derece geçmiş 'If I had' kullanılır.",
      },
    ],
  },
  {
    id: "vr-cond-02",
    level: "B1",
    category: "conditional",
    sourceEn: "If you don't hurry, we will miss the flight.",
    sourceTr: "Acele etmezsen uçağı kaçıracağız.",
    instructionTr: "'Unless' kullanarak yeniden söyle",
    targetEn: "Unless you hurry, we will miss the flight.",
    acceptedVariants: [
      "Unless you hurry, we will miss the flight.",
      "Unless you hurry, we'll miss the flight.",
    ],
    focusStructure: "Unless you hurry",
    requiredAnyPatterns: ["unless you hurry"],
    hintChunks: ["Unless you hurry", "(olumlu fiil),", "we will miss the flight"],
    grammarRuleTr:
      "'Unless' kendi içinde '-mezsen' olumsuzluğunu taşır; ardından mutlaka OLUMLU fiil (hurry) gelir.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Unless you don't hurry' (çift olumsuzluk).",
    traps: [
      {
        pattern: "unless you don't",
        feedbackTr:
          "'Unless' zaten olumsuz anlam taşır; 'don't' ekleme: 'Unless you hurry'.",
      },
    ],
  },
  {
    id: "vr-cond-03",
    level: "B2",
    category: "conditional",
    sourceEn: "I didn't know your number, so I didn't call you.",
    sourceTr: "Numaranı bilmiyordum, bu yüzden seni aramadım.",
    instructionTr: "Geçmiş pişmanlık koşulu yap (3rd Conditional)",
    targetEn: "If I had known your number, I would have called you.",
    acceptedVariants: [
      "If I had known your number, I would have called you.",
      "If I'd known your number, I would have called you.",
      "If I'd known your number, I'd have called you.",
    ],
    focusStructure: "If I had known ... would have called",
    requiredAnyPatterns: ["if i had known", "if i'd known"],
    requiredAllGroups: [
      ["if i had known", "if i'd known"],
      ["would have called", "i'd have called"],
    ],
    hintChunks: ["If I had known", "your number,", "I would have called you"],
    grammarRuleTr:
      "Geçmişte yaşanmış bir durumun tersini hayal ederken: 'If + had + V3, ... would have + V3'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'If I would have known, I would have called'.",
    traps: [
      {
        pattern: "if i would have known",
        feedbackTr:
          "'If' yan cümlesinde 'would have' kullanılmaz: 'If I had known' de.",
      },
      {
        pattern: "if i knew your number",
        feedbackTr:
          "Geçmiş pişmanlık (3rd Conditional) için 'If I knew' değil 'If I had known' kullanılır.",
      },
    ],
  },
  {
    id: "vr-cond-04",
    level: "B2",
    category: "conditional",
    sourceEn: "I live far from work, and I hate it.",
    sourceTr: "İşten uzak yaşıyorum ve bundan nefret ediyorum.",
    instructionTr: "'Keşke daha yakın yaşasam' de (I wish)",
    targetEn: "I wish I lived closer to work.",
    acceptedVariants: [
      "I wish I lived closer to work.",
      "I wish I lived nearer to work.",
    ],
    focusStructure: "I wish I lived",
    requiredAnyPatterns: ["i wish i lived"],
    hintChunks: ["I wish", "I lived (Past Simple)", "closer to work"],
    grammarRuleTr:
      "Şimdiki zamana dair dileklerde 'I wish + Past Simple (lived)' kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'I wish I live closer' (gerçek şimdiki zaman değil, bir derece geçmiş kullanılır).",
    traps: [
      {
        pattern: "i wish i live\\b",
        feedbackTr:
          "'I wish' ardından şimdiki zaman dileği için bir derece geçmiş (lived) kullanılır.",
      },
    ],
  },
  {
    id: "vr-cond-05",
    level: "C1",
    category: "conditional",
    sourceEn: "If I had known about the delay, I would have taken the train.",
    sourceTr: "Gecikmeyi bilseydim trene binerdim.",
    instructionTr: "'If' olmadan devrik (resmi C1) söyle ('Had I known...')",
    targetEn: "Had I known about the delay, I would have taken the train.",
    acceptedVariants: [
      "Had I known about the delay, I would have taken the train.",
      "Had I known about the delay, I'd have taken the train.",
    ],
    focusStructure: "Had I known",
    requiredAnyPatterns: ["had i known"],
    hintChunks: ["Had I known", "about the delay,", "I would have taken the train"],
    grammarRuleTr:
      "3rd Conditional'da 'If' atılıp 'Had' öznenin önüne alınarak şık bir resmi vurgu yapılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'If had I known' (devrik yapıda 'If' kesinlikle düşer).",
    traps: [
      {
        pattern: "if had i",
        feedbackTr:
          "'Had' başa alındığında 'If' tamamen kaldırılır: 'Had I known...'.",
      },
    ],
  },

  // ── 6. DOLAYLI ANLATIM (Reported Speech) ──
  {
    id: "vr-rep-01",
    level: "B1",
    category: "reported",
    sourceEn: "“I am working on a new design,” she said.",
    sourceTr: "“Yeni bir tasarım üzerinde çalışıyorum,” dedi.",
    instructionTr: "Dolaylı anlatımla aktar ('She said...')",
    targetEn: "She said she was working on a new design.",
    acceptedVariants: [
      "She said she was working on a new design.",
      "She said that she was working on a new design.",
    ],
    focusStructure: "she was working",
    requiredAnyPatterns: ["she was working"],
    hintChunks: ["She said", "(that) she was working", "on a new design"],
    grammarRuleTr:
      "Geçmiş fiille ('said') aktarımda şimdiki zaman bir derece geriye kayar: 'am working' → 'was working'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'She said me she is working' ('say' doğrudan kişi nesnesi almaz).",
    traps: [
      {
        pattern: "she said me",
        feedbackTr:
          "'said me' yanlıştır: Kişi eklemeden 'She said...' veya kişiyle 'She told me...' kullan.",
      },
    ],
  },
  {
    id: "vr-rep-02",
    level: "B1",
    category: "reported",
    sourceEn: "“I will call you tomorrow,” he promised.",
    sourceTr: "“Seni yarın arayacağım,” diye söz verdi.",
    instructionTr: "Dolaylı anlatımla aktar ('He promised...')",
    targetEn: "He promised he would call me the next day.",
    acceptedVariants: [
      "He promised he would call me the next day.",
      "He promised that he would call me the next day.",
      "He promised to call me the next day.",
      "He promised he would call me tomorrow.",
    ],
    focusStructure: "would call me",
    requiredAnyPatterns: ["would call", "to call me"],
    hintChunks: ["He promised", "he would call me", "the next day"],
    grammarRuleTr:
      "Dolaylı aktarımda 'will' → 'would', 'you' → 'me', 'tomorrow' → 'the next day' biçimine dönüşür.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'He promised he will call you' (zaman ve zamir kaydırmamak).",
  },
  {
    id: "vr-rep-03",
    level: "B2",
    category: "reported",
    sourceEn: "“Don't touch the wet paint,” the guard warned us.",
    sourceTr: "“Islak boyaya dokunmayın,” diye uyardı güvenlik görevlisi.",
    instructionTr: "Emri dolaylı aktar ('The guard warned us...')",
    targetEn: "The guard warned us not to touch the wet paint.",
    acceptedVariants: ["The guard warned us not to touch the wet paint."],
    focusStructure: "warned us not to touch",
    requiredAnyPatterns: ["not to touch"],
    hintChunks: ["The guard warned us", "not to touch", "the wet paint"],
    grammarRuleTr:
      "Olumsuz emir/uyarı aktarılırken 'warn/tell/ask + kişi + not to + V1' kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'warned us to not touch' veya 'warned us don't touch'.",
    traps: [
      {
        pattern: "warned us don't",
        feedbackTr:
          "Dolaylı uyarıda 'don't' yerine 'not to + V1' kullanılır: 'warned us not to touch'.",
      },
    ],
  },

  // ── 7. KİP & ÇIKARIM (Modals) ──
  {
    id: "vr-mod-01",
    level: "B1",
    category: "modal",
    sourceEn: "I am sure she is at home right now.",
    sourceTr: "Şu an evde olduğuna eminim.",
    instructionTr: "Güçlü çıkarım kipiyle kısaca söyle (must)",
    targetEn: "She must be at home right now.",
    acceptedVariants: [
      "She must be at home right now.",
      "She must be at home now.",
      "She must be at home.",
    ],
    focusStructure: "must be",
    requiredAnyPatterns: ["must be"],
    hintChunks: ["She must be", "at home", "right now"],
    grammarRuleTr:
      "Güçlü mantıksal çıkarım ('eminim öyledir') için 'must + V1 (be)' kullanılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: Olumsuz çıkarımda 'mustn't be' demek (doğrusu 'can't be').",
  },
  {
    id: "vr-mod-02",
    level: "B2",
    category: "modal",
    sourceEn: "It was a mistake to buy that expensive jacket.",
    sourceTr: "O pahalı ceketi almak hataydı.",
    instructionTr: "Geçmiş pişmanlık olarak söyle (shouldn't have)",
    targetEn: "I shouldn't have bought that expensive jacket.",
    acceptedVariants: [
      "I shouldn't have bought that expensive jacket.",
      "I should not have bought that expensive jacket.",
    ],
    focusStructure: "shouldn't have bought",
    requiredAnyPatterns: ["shouldn't have bought", "should not have bought"],
    hintChunks: ["I shouldn't have", "bought (V3)", "that expensive jacket"],
    grammarRuleTr:
      "Geçmişteki bir hareketten pişmanlık duymak: 'shouldn't have + V3 (bought)'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'I shouldn't buy' (geçmiş pişmanlığı değil, genel tavsiye verir).",
    traps: [
      {
        pattern: "should(n't| not)\\s+buy",
        feedbackTr:
          "Geçmişte yapılmış bir hataya pişmanlık için 'shouldn't buy' değil 'shouldn't have bought' gerekir.",
      },
    ],
  },
  {
    id: "vr-mod-03",
    level: "B2",
    category: "modal",
    sourceEn: "Maybe he forgot about the meeting.",
    sourceTr: "Belki toplantıyı unuttu.",
    instructionTr: "Geçmiş olasılık kipiyle söyle (might have)",
    targetEn: "He might have forgotten about the meeting.",
    acceptedVariants: [
      "He might have forgotten about the meeting.",
      "He may have forgotten about the meeting.",
      "He might have forgotten the meeting.",
    ],
    focusStructure: "might have forgotten",
    requiredAnyPatterns: ["might have forgotten", "may have forgotten"],
    hintChunks: ["He might have", "forgotten (V3)", "about the meeting"],
    grammarRuleTr:
      "Geçmişe dönük olasılık ('unutmuş olabilir') 'might/may + have + V3' ile kurulur.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'He might forgot' ('have + V3' yerine doğrudan V2 koymak).",
    traps: [
      {
        pattern: "(might|may)\\s+forgot\\b",
        feedbackTr:
          "Modal ardından geçmiş olasılık için doğrudan V2 gelmez: 'might have forgotten' de.",
      },
    ],
  },
  {
    id: "vr-mod-04",
    level: "B1",
    category: "modal",
    sourceEn: "It is not necessary for you to wear a tie.",
    sourceTr: "Kravat takman gerekli değil.",
    instructionTr: "Zorunluluk yokluğunu söyle (don't have to)",
    targetEn: "You don't have to wear a tie.",
    acceptedVariants: [
      "You don't have to wear a tie.",
      "You do not have to wear a tie.",
      "You needn't wear a tie.",
    ],
    focusStructure: "don't have to wear",
    requiredAnyPatterns: ["don't have to wear", "do not have to wear", "needn't wear"],
    hintChunks: ["You", "don't have to", "wear a tie"],
    grammarRuleTr:
      "'don't have to' = gerek yok (serbest); 'mustn't' = kesinlikle yasak! İkisi zıt anlamlıdır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'You mustn't wear a tie' (kravat takmak YASAK anlamına kayar!).",
    traps: [
      {
        pattern: "must(n't| not)\\s+wear",
        feedbackTr:
          "Dikkat! 'mustn't wear' = 'takman yasak' demektir. 'Gerek yok' için 'don't have to wear' kullan.",
      },
    ],
  },

  // ── 8. VURGU & DEVRİK (C1–C2 Inversion & Cleft) ──
  {
    id: "vr-inv-01",
    level: "C1",
    category: "inversion",
    sourceEn: "I have never seen such a clear night sky.",
    sourceTr: "Hiç bu kadar berrak bir gece gökyüzü görmedim.",
    instructionTr: "'Never' ile başlayan devrik vurgu yap",
    targetEn: "Never have I seen such a clear night sky.",
    acceptedVariants: ["Never have I seen such a clear night sky."],
    focusStructure: "Never have I seen",
    requiredAnyPatterns: ["never have i seen"],
    hintChunks: ["Never", "have I seen (soru sırası)", "such a clear night sky"],
    grammarRuleTr:
      "Olumsuz zarf ('Never, Rarely, Seldom') cümle başına gelince yardımcı fiil ile özne yer değiştirir: 'Never have I seen'.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Never I have seen...' (devrik sırayı unutmak).",
    traps: [
      {
        pattern: "never i have",
        feedbackTr:
          "'Never' başa geldiğinde özne ile yardımcı fiil yer değiştirir: 'Never have I seen'.",
      },
    ],
  },
  {
    id: "vr-inv-02",
    level: "C1",
    category: "inversion",
    sourceEn: "She not only speaks fluent French, she also writes poetry.",
    sourceTr: "Sadece akıcı Fransızca konuşmakla kalmıyor, şiir de yazıyor.",
    instructionTr: "'Not only' ile başlayan devrik cümle kur",
    targetEn: "Not only does she speak fluent French, but she also writes poetry.",
    acceptedVariants: [
      "Not only does she speak fluent French, but she also writes poetry.",
      "Not only does she speak fluent French, she also writes poetry.",
    ],
    focusStructure: "Not only does she speak",
    requiredAnyPatterns: ["not only does she speak"],
    hintChunks: ["Not only", "does she speak", "fluent French, but she also writes poetry"],
    grammarRuleTr:
      "'Not only' cümle başında olunca ilk kısım devrik (does she speak) olur; ana fiil yalın kalır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Not only she speaks...' veya 'Not only does she speaks...'.",
    traps: [
      {
        pattern: "not only she speaks",
        feedbackTr:
          "'Not only' başa gelince 'does she speak' şeklinde devrik yapı zorunludur.",
      },
    ],
  },
  {
    id: "vr-inv-03",
    level: "C2",
    category: "inversion",
    sourceEn: "I only realized the mistake after the meeting ended.",
    sourceTr: "Hatayı ancak toplantı bittikten sonra fark ettim.",
    instructionTr: "'Only after the meeting ended...' ile devrik kur",
    targetEn: "Only after the meeting ended did I realize the mistake.",
    acceptedVariants: [
      "Only after the meeting ended did I realize the mistake.",
      "Only after the meeting did I realize the mistake.",
    ],
    focusStructure: "did I realize",
    requiredAnyPatterns: ["did i realize", "did i realise"],
    hintChunks: ["Only after the meeting ended", "did I realize", "the mistake"],
    grammarRuleTr:
      "'Only after + yan cümle' başa geçtiğinde devrik yapı YAN cümlede değil, ANA cümlede ('did I realize') yapılır.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'Only after did the meeting end, I realized'.",
    traps: [
      {
        pattern: "only after.*i realized",
        feedbackTr:
          "Ana cümleyi devrik yapmayı unuttun: 'did I realize the mistake' şeklinde bitir.",
      },
    ],
  },
];

export type VoiceReflexVerdict =
  | "mastered"
  | "grammar-ok-pronunciation-weak"
  | "grammar-missed"
  | "no-speech";

export interface VoiceReflexEvaluation {
  verdict: VoiceReflexVerdict;
  grammarPassed: boolean;
  headlineTr: string;
  guidanceTr: string;
  detectedTrapTr: string | null;
  matchedTargetEn: string;
  pronunciation: SentencePronunciationReport;
}

function normalizeForPattern(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Kullanıcının söylediği (veya yazdığı) dönüşümü hem gramer hem telaffuz açısından değerlendirir.
 * Birden fazla doğal varyant (kısaltma / açık biçim) arasından en yüksek puanı vereni seçer.
 */
export function evaluateVoiceReflexAttempt(
  drill: VoiceReflexDrill,
  spokenTranscript: string
): VoiceReflexEvaluation {
  const cleaned = spokenTranscript.trim();
  if (!cleaned) {
    const emptyReport = evaluateSpokenSentence(
      drill.targetEn,
      "",
      drill.focusStructure
    );
    return {
      verdict: "no-speech",
      grammarPassed: false,
      headlineTr: "Konuşma algılanmadı",
      guidanceTr:
        "Mikrofona biraz daha yakın konuşup hedef dönüşümü tek nefeste söyle.",
      detectedTrapTr: null,
      matchedTargetEn: drill.targetEn,
      pronunciation: emptyReport,
    };
  }

  // Tüm kabul edilen doğal varyantlar içinde en yüksek eşleşeni seç
  const candidates =
    drill.acceptedVariants.length > 0
      ? drill.acceptedVariants
      : [drill.targetEn];

  let bestTarget = candidates[0];
  let bestReport = evaluateSpokenSentence(
    bestTarget,
    cleaned,
    drill.focusStructure
  );

  for (let i = 1; i < candidates.length; i++) {
    const candidate = candidates[i];
    const report = evaluateSpokenSentence(
      candidate,
      cleaned,
      drill.focusStructure
    );
    if (report.score > bestReport.score) {
      bestReport = report;
      bestTarget = candidate;
    }
  }

  const normalizedSpoken = normalizeForPattern(cleaned);

  // Bilinen Turklish / refleks tuzağı kontrolü
  let detectedTrapTr: string | null = null;
  if (drill.traps) {
    for (const trap of drill.traps) {
      try {
        const re = new RegExp(trap.pattern, "i");
        if (re.test(normalizedSpoken)) {
          detectedTrapTr = trap.feedbackTr;
          break;
        }
      } catch {
        // Geçersiz regex varsa atla
      }
    }
  }

  // Gramer odak kalıbı yakalandı mı?
  const allGroupsMatched =
    drill.requiredAllGroups && drill.requiredAllGroups.length > 0
      ? drill.requiredAllGroups.every((group) =>
          group.some((pat) =>
            normalizedSpoken.includes(normalizeForPattern(pat))
          )
        )
      : null;

  const patternMatched =
    allGroupsMatched !== null
      ? allGroupsMatched
      : drill.requiredAnyPatterns.some((pat) => {
          const normPat = normalizeForPattern(pat);
          return normalizedSpoken.includes(normPat);
        });

  const grammarPassed =
    !detectedTrapTr &&
    (patternMatched ||
      (allGroupsMatched === null &&
        bestReport.grammarFocusMatched === true &&
        bestReport.score >= 70));

  if (grammarPassed && bestReport.score >= 82) {
    return {
      verdict: "mastered",
      grammarPassed: true,
      headlineTr: "Gramer refleksi ve telaffuz harika!",
      guidanceTr: drill.grammarRuleTr,
      detectedTrapTr: null,
      matchedTargetEn: bestTarget,
      pronunciation: bestReport,
    };
  }

  if (grammarPassed) {
    return {
      verdict: "grammar-ok-pronunciation-weak",
      grammarPassed: true,
      headlineTr: "Gramer dönüşümü doğru — bazı kelimeleri netleştir",
      guidanceTr:
        bestReport.summaryTipTr ||
        "Hedef gramer yapısını doğru kurdun; sarı veya kırmızı kelimelere dokunup yavaş dinle.",
      detectedTrapTr: null,
      matchedTargetEn: bestTarget,
      pronunciation: bestReport,
    };
  }

  const primaryReport =
    bestTarget === drill.targetEn
      ? bestReport
      : evaluateSpokenSentence(drill.targetEn, cleaned, drill.focusStructure);

  return {
    verdict: "grammar-missed",
    grammarPassed: false,
    headlineTr: detectedTrapTr
      ? "Klasik refleks tuzağına takıldın"
      : "Hedef gramer yapısı tam oturmadı",
    guidanceTr: detectedTrapTr ?? drill.grammarRuleTr,
    detectedTrapTr,
    matchedTargetEn: drill.targetEn,
    pronunciation: primaryReport,
  };
}

export function filterVoiceReflexDrills(
  level: GrammarLevelId | "ALL",
  category: VoiceReflexCategory | "ALL"
): VoiceReflexDrill[] {
  return VOICE_REFLEX_DRILLS.filter((d) => {
    if (level !== "ALL" && d.level !== level) return false;
    if (category !== "ALL" && d.category !== category) return false;
    return true;
  });
}
