import type { GrammarLevelId } from "./grammar-types";

export type GrammarLabMethodId =
  | "meaning-first"
  | "minimal-pairs"
  | "transformation"
  | "production"
  | "audio-pattern"
  | "srs-notebook";

export type GrammarErrorCategory =
  | "tense"
  | "preposition"
  | "article"
  | "modal"
  | "clause"
  | "voice"
  | "verb-pattern"
  | "style";

export interface GrammarErrorCategoryMeta {
  id: GrammarErrorCategory;
  label: string;
  shortLabel: string;
  description: string;
}

export interface GrammarLabMethodMeta {
  id: GrammarLabMethodId;
  order: number;
  title: string;
  shortTitle: string;
  promise: string;
  pedagogyNote: string;
}

/**
 * 1. Önce Anlam Farkı, Sonra Adı (Meaning-First Discovery)
 * Kural adı cevap verilene kadar gizli kalır; kullanıcı önce iki cümle arasındaki
 * anlam farkını sezer, ardından dilbilgisi adı ve zihin haritası açılır.
 */
export interface MeaningFirstItem {
  id: string;
  level: GrammarLevelId;
  category: GrammarErrorCategory;
  unitId: string;
  sentenceA: string;
  highlightA: string;
  sentenceB: string;
  highlightB: string;
  questionTr: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  /** Cevaptan SONRA açılan dilbilgisi adı */
  revealedRuleName: string;
  meaningATr: string;
  meaningBTr: string;
  /** İki cümle arasındaki anlam farkını tek cümlede netleştiren öğretmen özeti */
  ahaSummaryTr: string;
  /** Kısa görsel şema etiketi (ör. "Bitti (kapalı zaman)" vs. "Bugüne uzanıyor") */
  contrastTagA: string;
  contrastTagB: string;
}

/**
 * 2. Minimal Çiftler (Contrastive Micro-Shift)
 * Tek bir kelime/ek değişince anlamın nasıl kaydığını bağlam üzerinden öğretir.
 */
export interface MinimalPairDrillItem {
  id: string;
  level: GrammarLevelId;
  category: GrammarErrorCategory;
  unitId: string;
  /** Değişen tek odak parçasının başlığı (ör. "few vs. a few") */
  pairLabel: string;
  /** Boşluk "___" ile işaretlenir */
  templateSentence: string;
  /** İki zıt mikro seçenek */
  choices: [string, string];
  /** Kullanıcının hangi anlama uygun olanı seçeceğini anlatan Türkçe bağlam */
  scenarioTr: string;
  correctIndex: 0 | 1;
  sentence0En: string;
  sentence0Tr: string;
  sentence1En: string;
  sentence1Tr: string;
  shiftExplanationTr: string;
}

/**
 * 3. Dönüştürme Laboratuvarı (Multi-Form Transformation)
 * Tek bir temel cümleyi Olumsuz → Soru → Geçmiş → Edilgen → Koşul / Vurgu
 * biçimlerine adım adım dönüştürme zinciri.
 */
export interface TransformationStep {
  id: string;
  targetLabel: string;
  instructionTr: string;
  targetMeaningTr: string;
  /** Cümleyi oluşturmak için doğru öbekler + isteğe bağlı 1 çeldirici */
  chunks: string[];
  distractors?: string[];
  /** Kabul edilen tüm doğal cevaplar (kısaltmalı/kısaltmasız varyantlar dahil) */
  acceptedAnswers: string[];
  canonicalAnswer: string;
  /** Önceki cümleden hangi parçanın nasıl dönüştüğünü gösteren kısa kural */
  transformNoteTr: string;
}

export interface TransformationChain {
  id: string;
  level: GrammarLevelId;
  category: GrammarErrorCategory;
  unitId: string;
  title: string;
  baseSentenceEn: string;
  baseSentenceTr: string;
  steps: TransformationStep[];
}

/**
 * 4. Cümle İnşası (Active Production from Turkish Intent)
 * Türkçe bir niyeti gerçek İngilizce cümleye dönüştürme;
 * hem çeldiricili öbek inşası hem de sıfırdan yazma modunu destekler.
 */
export interface ProductionItem {
  id: string;
  level: GrammarLevelId;
  category: GrammarErrorCategory;
  unitId: string;
  register: "Günlük" | "İş" | "Akademik";
  intentTr: string;
  structureHintTr: string;
  /** Doğru sıradaki öbekler */
  correctChunks: string[];
  /** Kullanıcının elenmesi gereken 1–2 gerçekçi tuzak öbeği */
  trapChunks: string[];
  canonicalAnswer: string;
  acceptedAnswers: string[];
  whyTr: string;
}

/**
 * 5. Kulağa Yerleştirme (Audio Patterning)
 * Metin önce gizlenir; kullanıcı yalnızca dinleyerek doğru/yanlış veya A/B
 * arasında kulağa doğal geleni ayırt eder.
 */
export type AudioPatternMode = "judge" | "ab-compare";

export interface AudioPatternItem {
  id: string;
  level: GrammarLevelId;
  category: GrammarErrorCategory;
  unitId: string;
  mode: AudioPatternMode;
  promptTr: string;
  /** "judge" modunda dinletilen tek cümle */
  clipA: string;
  /** "ab-compare" modunda ikinci cümle */
  clipB?: string;
  /**
   * "judge": 0 = Kulağa Doğru, 1 = Kulağa Yanlış
   * "ab-compare": 0 = Ses A Doğru, 1 = Ses B Doğru
   */
  correctIndex: 0 | 1;
  /** Her zaman doğru doğal İngilizce cümle (cevap sonrası kulağı doğru ritimle bitirmek için) */
  correctSentence: string;
  /** Hatalı cümle varsa gösterilir */
  wrongSentence?: string;
  highlightFix: string;
  meaningTr: string;
  earTipTr: string;
}

/**
 * 6. Kişisel Hata Defteri ve SRS için farklı cümle varyantı
 * Aynı gramer yapısını 1 gün, 3 gün, 7 gün sonra FARKLI bir cümleyle sorar.
 */
export interface SrsVariantQuestion {
  id: string;
  category: GrammarErrorCategory;
  level: GrammarLevelId;
  unitId: string;
  ruleTitleTr: string;
  promptTr: string;
  sentence: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  fullSentence: string;
  explanationTr: string;
}

export interface GrammarPatternExample {
  en: string;
  tr: string;
  highlight: string;
  contextTr: string;
  noteTr?: string;
}

export interface GrammarTopicLabDrill {
  id: string;
  level: GrammarLevelId;
  promptTr: string;
  sentence: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  fullSentence: string;
  highlight: string;
  explanationTr: string;
}

export interface GrammarTopicLab {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  levelRange: string;
  primaryLevel: GrammarLevelId;
  category: GrammarErrorCategory;
  unitId: string;
  coreInsightTr: string;
  examples: GrammarPatternExample[];
  drills: GrammarTopicLabDrill[];
}

export interface GrammarSrsEntry {
  /** Tekil kavram / soru anahtarı */
  id: string;
  sourceMethod: GrammarLabMethodId | "roadmap" | "topic-lab";
  category: GrammarErrorCategory;
  level: GrammarLevelId;
  unitId: string;
  ruleTitleTr: string;
  /** Kullanıcının hata yaptığı orijinal örnek cümle */
  originalSentence: string;
  explanationTr: string;
  /** 1 = 1 gün, 2 = 3 gün, 3 = 7 gün, 4 = 14 gün, 5 = Ustalaşıldı (30 gün) */
  box: 1 | 2 | 3 | 4 | 5;
  wrongCount: number;
  reviewCount: number;
  /** Her tekrarda farklı cümle seçmek için artan sayaç */
  variantIndex: number;
  lastReviewedAt: number;
  nextDueAt: number;
}

export interface GrammarLabSnapshot {
  version: 1;
  /** Yöntem bazlı tamamlanan içerik kimlikleri */
  completedIds: Record<GrammarLabMethodId, string[]>;
  /** 24 Odak Konu Atölyesi içinde tamamlanan alıştırma kimlikleri */
  completedTopicDrillIds: Record<string, string[]>;
  /** Kişisel Hata Defteri & SRS kayıtları */
  srsEntries: Record<string, GrammarSrsEntry>;
  /** Kategori bazlı toplam hata sayacı (zayıf nokta haritası) */
  categoryMistakes: Partial<Record<GrammarErrorCategory, number>>;
  /** Son aktif çalışılan yöntem */
  lastMethodId: GrammarLabMethodId | null;
}

export interface GrammarLabCategorySummary {
  category: GrammarErrorCategory;
  label: string;
  shortLabel: string;
  mistakeCount: number;
  activeSrsCount: number;
  dueCount: number;
}

export interface GrammarLabOverallStats {
  completedByMethod: Record<GrammarLabMethodId, number>;
  totalByMethod: Record<GrammarLabMethodId, number>;
  completedTopicDrills: number;
  totalTopicDrills: number;
  completedTopicsCount: number;
  totalTopicsCount: number;
  totalCompleted: number;
  totalItems: number;
  dueSrsCount: number;
  activeSrsCount: number;
  masteredSrsCount: number;
  totalMistakeEvents: number;
}
