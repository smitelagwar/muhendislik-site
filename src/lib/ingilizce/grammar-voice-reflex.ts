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
  // ── GENİŞLETİLMİŞ GERÇEK HAYAT US ENGLISH GÖREVLERİ (+12 -> 48) ──
  {
    id: "vr-neg-06",
    level: "A2",
    category: "negation",
    sourceEn: "We booked a rental car at the airport.",
    sourceTr: "Havalimanında bir kiralık araba ayırttık.",
    instructionTr: "Geçmiş zaman olumsuz olarak söyle",
    targetEn: "We didn't book a rental car at the airport.",
    acceptedVariants: [
      "We didn't book a rental car at the airport.",
      "We did not book a rental car at the airport.",
    ],
    focusStructure: "didn't book",
    requiredAnyPatterns: ["didn't book", "did not book"],
    hintChunks: ["We", "didn't", "book (yalın)", "a rental car at the airport"],
    grammarRuleTr:
      "Geçmiş olumsuzda 'didn't + V1' kullanılır; 'booked' yalın hâline ('book') döner.",
    commonMistakeTrapTr:
      "Sık refleks hatası: 'We didn't booked' — geçmiş zaman zaten 'didn't' içindedir.",
    traps: [
      {
        pattern: "did(n't| not)\\s+booked",
        feedbackTr:
          "'didn't booked' dedin; 'didn't' sonrası fiil yalın ('book') kalmalı.",
      },
    ],
  },
  {
    id: "vr-neg-07",
    level: "B1",
    category: "negation",
    sourceEn: "She used to commute by train every morning.",
    sourceTr: "Eskiden her sabah trenle işe giderdi.",
    instructionTr: "Eski alışkanlığı olumsuz yap (didn't use to)",
    targetEn: "She didn't use to commute by train every morning.",
    acceptedVariants: [
      "She didn't use to commute by train every morning.",
      "She did not use to commute by train every morning.",
    ],
    focusStructure: "didn't use to",
    requiredAnyPatterns: ["didn't use to", "did not use to"],
    hintChunks: ["She", "didn't", "use to (d yok)", "commute by train every morning"],
    grammarRuleTr:
      "'used to' olumsuzda 'didn't' aldığı için 'd' düşer ve 'didn't use to + V1' olur.",
    commonMistakeTrapTr:
      "Sık hata: 'She wasn't used to commute' (alışık değildi anlamıyla karışır).",
    traps: [
      {
        pattern: "wasn't used to commute",
        feedbackTr:
          "'wasn't used to' alışık olmamak demektir; eski alışkanlık olumsuzunda 'didn't use to commute' kullanılır.",
      },
    ],
  },
  {
    id: "vr-q-06",
    level: "A2",
    category: "question",
    sourceEn: "The pharmacy closes at nine tonight.",
    sourceTr: "Eczane bu akşam dokuzda kapanıyor.",
    instructionTr: "'What time...' ile soru sor",
    targetEn: "What time does the pharmacy close tonight?",
    acceptedVariants: [
      "What time does the pharmacy close tonight?",
      "What time does the pharmacy close?",
    ],
    focusStructure: "does the pharmacy close",
    requiredAnyPatterns: ["does the pharmacy close"],
    requiredAllGroups: [
      ["what time"],
      ["does the pharmacy close"],
    ],
    hintChunks: ["What time", "does", "the pharmacy", "close (-s yok) tonight?"],
    grammarRuleTr:
      "Tekil öznede geniş zaman sorusu 'What time + does + özne + V1' düzeniyle kurulur; '-s' düşer.",
    commonMistakeTrapTr:
      "Sık hata: 'What time the pharmacy closes?' — 'does' yardımcı fiili unutulur.",
    traps: [
      {
        pattern: "what time the pharmacy closes",
        feedbackTr:
          "Soru cümlesinde yardımcı fiili öznenin önüne al: 'What time does the pharmacy close?'",
      },
      {
        pattern: "does the pharmacy closes",
        feedbackTr:
          "'does' varken fiil yalın kalır: 'closes' değil 'close'.",
      },
    ],
  },
  {
    id: "vr-q-07",
    level: "B2",
    category: "question",
    sourceEn: "Where does the shuttle bus stop?",
    sourceTr: "Servis otobüsü nerede duruyor?",
    instructionTr: "'Could you tell me...' ile kibar dolaylı soru yap",
    targetEn: "Could you tell me where the shuttle bus stops?",
    acceptedVariants: [
      "Could you tell me where the shuttle bus stops?",
      "Can you tell me where the shuttle bus stops?",
    ],
    focusStructure: "where the shuttle bus stops",
    requiredAnyPatterns: ["where the shuttle bus stops"],
    requiredAllGroups: [
      ["could you tell me", "can you tell me"],
      ["where the shuttle bus stops"],
    ],
    hintChunks: ["Could you tell me", "where", "the shuttle bus stops (düz sıra)"],
    grammarRuleTr:
      "Dolaylı kibar sorularda ('Could you tell me...') ikinci bölüm soru sırasıyla değil, düz cümle sırasıyla ('where the shuttle bus stops') devam eder.",
    commonMistakeTrapTr:
      "Sık hata: 'Could you tell me where does the shuttle bus stop?'",
    traps: [
      {
        pattern: "where does the shuttle bus stop",
        feedbackTr:
          "Dolaylı soruda ikinci 'does' düşer ve düz sıra kullanılır: 'where the shuttle bus stops'.",
      },
    ],
  },
  {
    id: "vr-ts-07",
    level: "B2",
    category: "tense-shift",
    sourceEn: "We started troubleshooting the outage three hours ago, and we are still working on it.",
    sourceTr: "Kesintiyi üç saat önce incelemeye başladık ve hâlâ üstünde çalışıyoruz.",
    instructionTr: "'for three hours' ile Present Perfect Continuous kur",
    targetEn: "We have been troubleshooting the outage for three hours.",
    acceptedVariants: [
      "We have been troubleshooting the outage for three hours.",
      "We've been troubleshooting the outage for three hours.",
      "We have been troubleshooting the outage for 3 hours.",
      "We've been troubleshooting the outage for 3 hours.",
    ],
    focusStructure: "have been troubleshooting",
    requiredAnyPatterns: ["have been troubleshooting", "ve been troubleshooting"],
    requiredAllGroups: [
      ["have been troubleshooting", "ve been troubleshooting"],
      ["for three hours", "for 3 hours"],
    ],
    hintChunks: ["We", "have been", "troubleshooting", "the outage for three hours"],
    grammarRuleTr:
      "Geçmişte başlayıp tam şu an hâlâ süren aktif çabayı 'have/has been + V-ing + for/since' taşır.",
    commonMistakeTrapTr:
      "Sık Turklish hatası: 'We are troubleshooting since three hours.'",
    traps: [
      {
        pattern: "are troubleshooting",
        feedbackTr:
          "Süre ('for three hours') geçmişten bugüne uzandığı için 'are' değil 'have been troubleshooting' gerekir.",
      },
      {
        pattern: "since (three|3) hours",
        feedbackTr:
          "Süre uzunluğunda 'since' değil 'for three hours' kullanılır.",
      },
    ],
  },
  {
    id: "vr-ts-08",
    level: "C1",
    category: "tense-shift",
    sourceEn: "By December, she will finish leading the clinic for ten years.",
    sourceTr: "Aralık ayına gelindiğinde kliniği on yıldır yönetiyor olacak.",
    instructionTr: "Future Perfect Continuous ('will have been leading') ile söyle",
    targetEn: "By December, she will have been leading the clinic for ten years.",
    acceptedVariants: [
      "By December, she will have been leading the clinic for ten years.",
      "By December, she'll have been leading the clinic for ten years.",
      "By December, she will have been leading the clinic for 10 years.",
      "She will have been leading the clinic for ten years by December.",
    ],
    focusStructure: "will have been leading",
    requiredAnyPatterns: ["will have been leading", "ll have been leading"],
    requiredAllGroups: [
      ["will have been leading", "ll have been leading"],
      ["for ten years", "for 10 years"],
    ],
    hintChunks: ["By December,", "she will have been", "leading the clinic", "for ten years"],
    grammarRuleTr:
      "Gelecekteki belirli bir tarihte ne kadar süredir devam ediyor olacağını 'will have been + V-ing' anlatır.",
    commonMistakeTrapTr:
      "Sık hata: 'will be leading for ten years' — süreç birikimini 'have been' taşır.",
    traps: [
      {
        pattern: "will be leading",
        feedbackTr:
          "'for ten years' birikimini göstermek için 'will be' yerine 'will have been leading' kullan.",
      },
    ],
  },
  {
    id: "vr-pas-06",
    level: "B2",
    category: "passive",
    sourceEn: "They had already shipped the replacement parts before we called.",
    sourceTr: "Biz aramadan önce yedek parçaları çoktan kargolamışlardı.",
    instructionTr: "'The replacement parts...' ile Past Perfect Passive yap",
    targetEn: "The replacement parts had already been shipped before we called.",
    acceptedVariants: [
      "The replacement parts had already been shipped before we called.",
      "The replacement parts had been shipped before we called.",
    ],
    focusStructure: "had already been shipped",
    requiredAnyPatterns: ["had already been shipped", "had been shipped"],
    hintChunks: ["The replacement parts", "had already been", "shipped", "before we called"],
    grammarRuleTr:
      "Past Perfect Passive 'had + been + V3' ile kurulur; 'been' atlanırsa etken anlama döner.",
    commonMistakeTrapTr:
      "Sık hata: 'The replacement parts had already shipped' — 'been' unutulur.",
    traps: [
      {
        pattern: "had (already )?shipped",
        feedbackTr:
          "Edilgen çatıda 'been' şarttır: 'had already been shipped'.",
      },
    ],
  },
  {
    id: "vr-cond-06",
    level: "C1",
    category: "conditional",
    sourceEn: "She didn't take the Boston job, so she isn't living near her sister now.",
    sourceTr: "Boston'daki işi kabul etmedi, bu yüzden şimdi ablasına yakın yaşamıyor.",
    instructionTr: "Karma Koşul (Mixed Conditional: geçmiş koşul → şimdiki sonuç) kur",
    targetEn: "If she had taken the Boston job, she would be living near her sister now.",
    acceptedVariants: [
      "If she had taken the Boston job, she would be living near her sister now.",
      "If she'd taken the Boston job, she'd be living near her sister now.",
      "If she had taken the Boston job, she would live near her sister now.",
    ],
    focusStructure: "had taken ... would be living",
    requiredAnyPatterns: ["had taken", "d taken"],
    requiredAllGroups: [
      ["if she had taken", "if she'd taken"],
      ["would be living", "d be living", "would live", "d live"],
    ],
    hintChunks: ["If she had taken", "the Boston job,", "she would be living", "near her sister now"],
    grammarRuleTr:
      "Geçmişteki bir kararın BUGÜNKÜ sonucunu anlatırken 'If + had V3, would (be) + V1/V-ing' (Mixed Conditional) kullanılır.",
    commonMistakeTrapTr:
      "Sık hata: sonuç tarafına 'would have lived now' diyerek şimdiki zamanı geçmişe kilitlemek.",
    traps: [
      {
        pattern: "would have lived.*now",
        feedbackTr:
          "Sonuç ŞU AN ('now') olduğu için 'would have lived' değil 'would be living' kullan.",
      },
    ],
  },
  {
    id: "vr-rep-04",
    level: "B2",
    category: "reported",
    sourceEn: "The barista asked me, 'Do you want oat milk in your latte?'",
    sourceTr: "Barista bana 'Lattende yulaf sütü ister misin?' diye sordu.",
    instructionTr: "Dolaylı evet/hayır sorusu ('if / whether') olarak aktar",
    targetEn: "The barista asked me if I wanted oat milk in my latte.",
    acceptedVariants: [
      "The barista asked me if I wanted oat milk in my latte.",
      "The barista asked me whether I wanted oat milk in my latte.",
      "The barista asked if I wanted oat milk in my latte.",
    ],
    focusStructure: "if I wanted",
    requiredAnyPatterns: ["if i wanted", "whether i wanted"],
    requiredAllGroups: [
      ["asked"],
      ["if i wanted", "whether i wanted"],
    ],
    hintChunks: ["The barista asked me", "if / whether", "I wanted (düz sıra)", "oat milk in my latte"],
    grammarRuleTr:
      "Evet/hayır soruları dolaylı anlatıma geçerken 'if/whether + düz cümle + bir zaman geri' (want → wanted) olur; 'did' kullanılmaz.",
    commonMistakeTrapTr:
      "Sık hata: 'asked me if did I want' veya 'asked me if I want'.",
    traps: [
      {
        pattern: "(if|whether)\\s+did\\s+i",
        feedbackTr:
          "Dolaylı soruda 'did' kullanılmaz; düz cümle sırasıyla 'if I wanted' de.",
      },
    ],
  },
  {
    id: "vr-mod-05",
    level: "B2",
    category: "modal",
    sourceEn: "It's impossible that David wrote that code; he was offline all weekend.",
    sourceTr: "O kodu David'in yazmış olması imkânsız; tüm hafta sonu çevrimdışıydı.",
    instructionTr: "Geçmişe dair kesin olumsuz çıkarım ('can't have + V3') kur",
    targetEn: "David can't have written that code.",
    acceptedVariants: [
      "David can't have written that code.",
      "David cannot have written that code.",
      "David couldn't have written that code.",
    ],
    focusStructure: "can't have written",
    requiredAnyPatterns: [
      "can't have written",
      "cannot have written",
      "couldn't have written",
    ],
    hintChunks: ["David", "can't have", "written (V3)", "that code"],
    grammarRuleTr:
      "Geçmişte bir şeyin OLAMAYACAĞINA dair güçlü çıkarım 'mustn't have' değil, 'can't have / couldn't have + V3' ile yapılır.",
    commonMistakeTrapTr:
      "Sık hata: 'David mustn't have written' — olumsuz çıkarımda 'mustn't' kullanılmaz.",
    traps: [
      {
        pattern: "must(n't| not) have written",
        feedbackTr:
          "Olumsuz geçmiş çıkarımında 'mustn't have' yerine 'can't have written' kullanılır.",
      },
    ],
  },
  {
    id: "vr-mod-06",
    level: "B1",
    category: "modal",
    sourceEn: "We need to leave now or we'll miss the last ferry.",
    sourceTr: "Şimdi çıkmamız lazım yoksa son feribotu kaçıracağız.",
    instructionTr: "'had better' ile güçlü tavsiye/uyarı cümlesi kur",
    targetEn: "We had better leave now or we will miss the last ferry.",
    acceptedVariants: [
      "We had better leave now or we will miss the last ferry.",
      "We'd better leave now or we'll miss the last ferry.",
      "We had better leave now.",
      "We'd better leave now.",
    ],
    focusStructure: "had better leave",
    requiredAnyPatterns: ["had better leave", "d better leave"],
    hintChunks: ["We'd better", "leave (to yok!)", "now or we'll miss the last ferry"],
    grammarRuleTr:
      "'had better + V1' acil ve somut sonucu olan durumlarda güçlü tavsiyedir; ardından asla 'to' gelmez.",
    commonMistakeTrapTr:
      "Sık hata: 'We had better to leave now' — 'had better' sonrası yalın fiil gelir.",
    traps: [
      {
        pattern: "better to leave",
        feedbackTr:
          "'had better' sonrası 'to' kullanılmaz: 'We'd better leave now'.",
      },
    ],
  },
  {
    id: "vr-inv-04",
    level: "C2",
    category: "inversion",
    sourceEn: "The flight had barely landed when my phone started ringing nonstop.",
    sourceTr: "Uçak iner inmez telefonum durmaksızın çalmaya başladı.",
    instructionTr: "'No sooner ... than' ile devrik cümle kur",
    targetEn: "No sooner had the flight landed than my phone started ringing.",
    acceptedVariants: [
      "No sooner had the flight landed than my phone started ringing.",
      "No sooner had the flight landed than my phone started ringing nonstop.",
    ],
    focusStructure: "No sooner had ... than",
    requiredAnyPatterns: ["no sooner had the flight landed"],
    requiredAllGroups: [
      ["no sooner had the flight landed"],
      ["than my phone started"],
    ],
    hintChunks: ["No sooner", "had the flight landed", "than", "my phone started ringing"],
    grammarRuleTr:
      "'No sooner + had + özne + V3 + than + Past Simple' ardışık iki olayı dramatik biçimde bağlar; bağlacı 'when' değil 'than' olur.",
    commonMistakeTrapTr:
      "Sık hata: 'No sooner had the flight landed when...' ('when' değil 'than'!).",
    traps: [
      {
        pattern: "no sooner.*when",
        feedbackTr:
          "'No sooner' çifti 'when' değil 'than' ile tamamlanır: '...landed than my phone started'.",
      },
      {
        pattern: "no sooner the flight had",
        feedbackTr:
          "'No sooner' başa gelince 'had' öznenin önüne geçer: 'No sooner had the flight landed'.",
      },
    ],
  },
  // ── T-27 ÇEŞİTLİLİK GENİŞLEMESİ (+12 → 60 KONUŞMA DÖNÜŞÜMÜ) ──
  {
    id: "vr-neg-08",
    level: "A2",
    category: "negation",
    sourceEn: "There are some seats left on the express bus.",
    sourceTr: "Ekspres otobüste hâlâ birkaç boş koltuk var.",
    instructionTr: "'any' kullanarak olumsuz cümle kur",
    targetEn: "There aren't any seats left on the express bus.",
    acceptedVariants: [
      "There aren't any seats left on the express bus.",
      "There are not any seats left on the express bus.",
    ],
    focusStructure: "aren't any seats",
    requiredAnyPatterns: ["aren't any seats", "are not any seats"],
    hintChunks: ["There aren't", "any seats", "left on the express bus"],
    grammarRuleTr:
      "Olumlu cümledeki 'some', olumsuz cümleye dönerken 'any' olur: 'There aren't any seats left.'",
    commonMistakeTrapTr:
      "Sık hata: 'There aren't some seats left' — olumsuzda 'some' yerine 'any' kullanılır.",
    traps: [
      {
        pattern: "(aren't|are not)\\s+some\\b",
        feedbackTr:
          "Olumsuz cümlede 'some' kullanılmaz: 'There aren't any seats left' de.",
      },
    ],
  },
  {
    id: "vr-q-08",
    level: "B1",
    category: "question",
    sourceEn: "You haven't heard back from the recruiter yet.",
    sourceTr: "İşe alım uzmanından henüz geri dönüş almadın.",
    instructionTr: "Sonuna onay sorusu (tag question: ', have you?') ekle",
    targetEn: "You haven't heard back from the recruiter yet, have you?",
    acceptedVariants: [
      "You haven't heard back from the recruiter yet, have you?",
      "You have not heard back from the recruiter yet, have you?",
    ],
    focusStructure: "haven't heard ... have you",
    requiredAnyPatterns: ["have you"],
    requiredAllGroups: [
      ["haven't heard", "have not heard"],
      ["have you"],
    ],
    hintChunks: ["You haven't heard back", "from the recruiter yet,", "have you? (olumlu kuyruk)"],
    grammarRuleTr:
      "Ana cümle olumsuzsa ('haven't'), sondaki tag question OLUMLU ('have you?') olur.",
    commonMistakeTrapTr:
      "Sık hata: 'You haven't heard back yet, isn't it?' — Türkçedeki 'değil mi' her zaman 'isn't it' olmaz!",
    traps: [
      {
        pattern: "isn't it",
        feedbackTr:
          "Tag question ana cümlenin yardımcı fiilini ('haven't' → 'have you?') tersine çevirir; 'isn't it' kullanılmaz.",
      },
      {
        pattern: "haven't you",
        feedbackTr:
          "Ana cümle zaten olumsuz ('haven't') olduğu için kuyruk olumlu olmalı: 'have you?'.",
      },
    ],
  },
  {
    id: "vr-q-09",
    level: "B2",
    category: "question",
    sourceEn: "Is the downtown branch open on Sundays?",
    sourceTr: "Şehir merkezi şubesi pazar günleri açık mı?",
    instructionTr: "'Do you know if...' ile kibar dolaylı soru sor",
    targetEn: "Do you know if the downtown branch is open on Sundays?",
    acceptedVariants: [
      "Do you know if the downtown branch is open on Sundays?",
      "Do you know whether the downtown branch is open on Sundays?",
    ],
    focusStructure: "if the downtown branch is open",
    requiredAnyPatterns: [
      "if the downtown branch is open",
      "whether the downtown branch is open",
    ],
    requiredAllGroups: [
      ["do you know"],
      ["if the downtown branch is open", "whether the downtown branch is open"],
    ],
    hintChunks: ["Do you know", "if / whether", "the downtown branch is open (düz sıra)", "on Sundays?"],
    grammarRuleTr:
      "Evet/hayır sorusu 'Do you know if/whether...' içine girdiğinde 'is' öznenin arkasına geçerek düz sıraya döner.",
    commonMistakeTrapTr:
      "Sık hata: 'Do you know is the downtown branch open?' veya 'if is the branch open'.",
    traps: [
      {
        pattern: "(if|whether)\\s+is\\s+the",
        feedbackTr:
          "Dolaylı soruda soru sırası bozulur: 'if the downtown branch is open' şeklinde düz sıra kullan.",
      },
    ],
  },
  {
    id: "vr-ts-09",
    level: "B1",
    category: "tense-shift",
    sourceEn: "The freezing Chicago winters don't bother me anymore.",
    sourceTr: "Chicago'nun dondurucu kışları artık beni rahatsız etmiyor.",
    instructionTr: "'be used to' (alışkın olmak) kalıbıyla söyle",
    targetEn: "I am used to the freezing Chicago winters.",
    acceptedVariants: [
      "I am used to the freezing Chicago winters.",
      "I'm used to the freezing Chicago winters.",
      "I am used to freezing Chicago winters.",
      "I'm used to freezing Chicago winters.",
    ],
    focusStructure: "am used to",
    requiredAnyPatterns: ["am used to", "m used to"],
    hintChunks: ["I'm", "used to (be + used to)", "the freezing Chicago winters"],
    grammarRuleTr:
      "'be used to + isim / V-ing' = bir şeye alışkın olmak. 'be' fiili olmadan 'I used to' derseniz 'eskiden yapardım' anlamına kayar!",
    commonMistakeTrapTr:
      "Sık hata: 'I used to the freezing winters' ('am' fiilini unutmak).",
    traps: [
      {
        pattern: "^i used to\\b",
        feedbackTr:
          "Alışkın olmak için 'be' şarttır: 'I'm used to the freezing Chicago winters' de.",
      },
    ],
  },
  {
    id: "vr-ts-10",
    level: "B2",
    category: "tense-shift",
    sourceEn: "I regret not backing up my photos before my phone broke.",
    sourceTr: "Telefonum bozulmadan önce fotoğraflarımı yedeklemediğime pişmanım.",
    instructionTr: "'I wish...' ile geçmiş pişmanlığı kur (had + V3)",
    targetEn: "I wish I had backed up my photos before my phone broke.",
    acceptedVariants: [
      "I wish I had backed up my photos before my phone broke.",
      "I wish I'd backed up my photos before my phone broke.",
      "I wish I had backed up my photos.",
      "I wish I'd backed up my photos.",
    ],
    focusStructure: "wish I had backed up",
    requiredAnyPatterns: ["wish i had backed up", "wish i'd backed up"],
    hintChunks: ["I wish", "I had backed up (Past Perfect)", "my photos before my phone broke"],
    grammarRuleTr:
      "Geçmişte yapılmamış bir şeye pişmanlık 'I wish + özne + had + V3' ile anlatılır.",
    commonMistakeTrapTr:
      "Sık hata: 'I wish I backed up' (şimdiki zaman dileği olur) veya 'I wish I would have backed up'.",
    traps: [
      {
        pattern: "wish i backed up",
        feedbackTr:
          "Geçmiş pişmanlığı için Past Simple yetmez; 'I wish I had backed up' (Past Perfect) kullan.",
      },
    ],
  },
  {
    id: "vr-pas-07",
    level: "B1",
    category: "passive",
    sourceEn: "A mechanic is going to replace my brake pads tomorrow.",
    sourceTr: "Yarın bir tamirci fren balatalarımı değiştirecek.",
    instructionTr: "Ettirgen yapı ('have/get ... replaced') ile ben öznesiyle söyle",
    targetEn: "I am going to have my brake pads replaced tomorrow.",
    acceptedVariants: [
      "I am going to have my brake pads replaced tomorrow.",
      "I'm going to have my brake pads replaced tomorrow.",
      "I am going to get my brake pads replaced tomorrow.",
      "I'm going to get my brake pads replaced tomorrow.",
    ],
    focusStructure: "have my brake pads replaced",
    requiredAnyPatterns: [
      "have my brake pads replaced",
      "get my brake pads replaced",
    ],
    hintChunks: ["I'm going to", "have / get", "my brake pads", "replaced (V3) tomorrow"],
    grammarRuleTr:
      "Bir hizmeti başkasına yaptırmak 'have/get + nesne + V3' kalıbıyla söylenir; 'replaced' nesneden sonra gelir.",
    commonMistakeTrapTr:
      "Sık hata: 'have replaced my brake pads' (kelime sırası Present Perfect gibi kayar!).",
    traps: [
      {
        pattern: "(have|get)\\s+replaced\\s+my",
        feedbackTr:
          "Ettirgen yapıda nesne ortaya girer: 'have my brake pads replaced' şeklinde sırala.",
      },
    ],
  },
  {
    id: "vr-pas-08",
    level: "C1",
    category: "passive",
    sourceEn: "People believe the stone bridge was built over a century ago.",
    sourceTr: "İnsanlar taş köprünün bir asırdan fazla zaman önce inşa edildiğine inanıyor.",
    instructionTr: "'The stone bridge is believed...' ile Perfect Passive Infinitive kur",
    targetEn: "The stone bridge is believed to have been built over a century ago.",
    acceptedVariants: [
      "The stone bridge is believed to have been built over a century ago.",
      "The bridge is believed to have been built over a century ago.",
    ],
    focusStructure: "is believed to have been built",
    requiredAnyPatterns: ["is believed to have been built"],
    hintChunks: ["The stone bridge", "is believed", "to have been built", "over a century ago"],
    grammarRuleTr:
      "İnanış şimdi ('is believed') ama olay geçmişte edilgen gerçekleştiyse 'to have been + V3' kullanılır.",
    commonMistakeTrapTr:
      "Sık hata: 'is believed to be built a century ago' (zaman farkını siler).",
    traps: [
      {
        pattern: "believed to be built",
        feedbackTr:
          "İnşaat bir asır önce bittiği için 'to be built' yerine 'to have been built' gerekir.",
      },
    ],
  },
  {
    id: "vr-cond-07",
    level: "B2",
    category: "conditional",
    sourceEn: "If the fog doesn't clear, we won't hike the ridge.",
    sourceTr: "Sis dağılmazsa sırt yürüyüşüne çıkmayacağız.",
    instructionTr: "'unless' kullanarak (çift olumsuzluk yapmadan) yeniden kur",
    targetEn: "We won't hike the ridge unless the fog clears.",
    acceptedVariants: [
      "We won't hike the ridge unless the fog clears.",
      "We will not hike the ridge unless the fog clears.",
      "Unless the fog clears, we won't hike the ridge.",
      "Unless the fog clears, we will not hike the ridge.",
    ],
    focusStructure: "unless the fog clears",
    requiredAnyPatterns: ["unless the fog clears"],
    hintChunks: ["We won't hike the ridge", "unless", "the fog clears (olumlu fiil!)"],
    grammarRuleTr:
      "'unless' = 'if ... not' anlamını zaten içinde taşır; bu yüzden ardından OLUMLU fiil ('clears') gelir.",
    commonMistakeTrapTr:
      "Sık hata: 'unless the fog doesn't clear' (çift olumsuzluk tuzağı!).",
    traps: [
      {
        pattern: "unless the fog does(n't| not)",
        feedbackTr:
          "'unless' zaten olumsuzdur; ardından 'doesn't' gelmez: 'unless the fog clears' de.",
      },
    ],
  },
  {
    id: "vr-cond-08",
    level: "C1",
    category: "conditional",
    sourceEn: "I'd prefer for us to leave before rush hour starts.",
    sourceTr: "Yoğun saat başlamadan önce çıkmamızı tercih ederim.",
    instructionTr: "'I'd rather we...' kalıbıyla (Past Simple) söyle",
    targetEn: "I'd rather we left before rush hour starts.",
    acceptedVariants: [
      "I'd rather we left before rush hour starts.",
      "I would rather we left before rush hour starts.",
      "I'd rather we left before rush hour.",
      "I would rather we left before rush hour.",
    ],
    focusStructure: "rather we left",
    requiredAnyPatterns: ["rather we left"],
    hintChunks: ["I'd rather", "we left (Past Simple!)", "before rush hour starts"],
    grammarRuleTr:
      "'would rather' arkasından FARKLI bir özne ('we') geldiğinde şimdiki/gelecek tercih için Past Simple ('left') kullanılır.",
    commonMistakeTrapTr:
      "Sık hata: 'I'd rather we leave' yerine 'I'd rather we left' akademik/standart doğrudur; 'to leave' ise tamamen yanlıştır.",
    traps: [
      {
        pattern: "rather we to leave",
        feedbackTr:
          "'would rather + özne' yapısında 'to' kullanılmaz: 'I'd rather we left' de.",
      },
    ],
  },
  {
    id: "vr-rep-05",
    level: "B2",
    category: "reported",
    sourceEn: "My doctor told me, 'Don't skip breakfast before the blood test.'",
    sourceTr: "Doktorum bana 'Kan tahlilinden önce kahvaltıyı atlama' dedi.",
    instructionTr: "Dolaylı olumsuz uyarı ('told me not to...') olarak aktar",
    targetEn: "My doctor told me not to skip breakfast before the blood test.",
    acceptedVariants: [
      "My doctor told me not to skip breakfast before the blood test.",
      "The doctor told me not to skip breakfast before the blood test.",
    ],
    focusStructure: "told me not to skip",
    requiredAnyPatterns: ["told me not to skip"],
    hintChunks: ["My doctor told me", "not to skip ('not' önce!)", "breakfast before the blood test"],
    grammarRuleTr:
      "Olumsuz emir ve uyarılar dolaylı anlatımda 'told/asked + kişi + not to + V1' düzeniyle aktarılır.",
    commonMistakeTrapTr:
      "Sık hata: 'told me to not skip' veya 'told me don't skip'.",
    traps: [
      {
        pattern: "told me don't skip",
        feedbackTr:
          "Dolaylı anlatımda 'don't' düşer ve 'not to skip' kullanılır.",
      },
    ],
  },
  {
    id: "vr-mod-07",
    level: "B2",
    category: "modal",
    sourceEn: "I'm almost certain you left your sunglasses at the diner.",
    sourceTr: "Güneş gözlüğünü lokantada bıraktığından neredeyse eminim.",
    instructionTr: "Geçmişe dair güçlü çıkarım ('must have + V3') ile söyle",
    targetEn: "You must have left your sunglasses at the diner.",
    acceptedVariants: [
      "You must have left your sunglasses at the diner.",
      "You must've left your sunglasses at the diner.",
    ],
    focusStructure: "must have left",
    requiredAnyPatterns: ["must have left", "must've left"],
    hintChunks: ["You", "must have", "left (V3)", "your sunglasses at the diner"],
    grammarRuleTr:
      "Geçmişte neredeyse kesin olmuş bir çıkarım 'must have + V3' ile kurulur; burada zorunluluk değil mantıksal kesinlik taşır.",
    commonMistakeTrapTr:
      "Sık hata: 'You must left' veya 'You had to leave' (anlamı 'bırakmak zorundaydın'a kayar!).",
    traps: [
      {
        pattern: "must left",
        feedbackTr:
          "Geçmiş çıkarımında 'have' atlanmaz: 'You must have left your sunglasses at the diner.'",
      },
      {
        pattern: "had to leave",
        feedbackTr:
          "'had to leave' zorunluluk anlatır; güçlü geçmiş tahmin için 'must have left' kullan.",
      },
    ],
  },
  {
    id: "vr-inv-05",
    level: "C2",
    category: "inversion",
    sourceEn: "She had barely sat down at her desk when the fire alarm went off.",
    sourceTr: "Masasına yeni oturmuştu ki yangın alarmı çaldı.",
    instructionTr: "'Hardly had ... when' ile devrik cümle kur",
    targetEn: "Hardly had she sat down at her desk when the fire alarm went off.",
    acceptedVariants: [
      "Hardly had she sat down at her desk when the fire alarm went off.",
      "Hardly had she sat down when the fire alarm went off.",
    ],
    focusStructure: "Hardly had she sat down ... when",
    requiredAnyPatterns: ["hardly had she sat down"],
    requiredAllGroups: [
      ["hardly had she sat down"],
      ["when the fire alarm went off"],
    ],
    hintChunks: ["Hardly", "had she sat down", "at her desk", "when the fire alarm went off"],
    grammarRuleTr:
      "'Hardly / Scarcely + had + özne + V3 + when + Past Simple' ardışık ani olayları vurgular ('No sooner ... than' ile eş kardeştir ama bağlacı 'when' olur!).",
    commonMistakeTrapTr:
      "Sık hata: 'Hardly had she sat down than...' ('than' yalnızca 'No sooner' ile kullanılır!).",
    traps: [
      {
        pattern: "hardly.*than",
        feedbackTr:
          "'Hardly' çifti 'than' değil 'when' ile tamamlanır: '...sat down when the fire alarm went off'.",
      },
      {
        pattern: "hardly she had",
        feedbackTr:
          "'Hardly' başa gelince 'had' öznenin önüne geçer: 'Hardly had she sat down'.",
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
