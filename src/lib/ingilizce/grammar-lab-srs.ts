import { GRAMMAR_UNITS } from "./grammar-curriculum";
import {
  PRODUCTION_ITEMS,
  SRS_VARIANT_BANK,
  TRANSFORMATION_CHAINS,
} from "./grammar-lab-data-active";
import {
  AUDIO_PATTERN_ITEMS,
  MEANING_FIRST_ITEMS,
  MINIMAL_PAIR_DRILLS,
} from "./grammar-lab-data-core";
import {
  getMeaningFirstExamples,
  getMinimalPairExamples,
} from "./grammar-lab-examples";
import { GRAMMAR_TOPIC_LABS } from "./grammar-lab-topics";
import type {
  GrammarErrorCategory,
  GrammarErrorCategoryMeta,
  GrammarLabCategorySummary,
  GrammarLabMethodId,
  GrammarLabMethodMeta,
  GrammarLabOverallStats,
  GrammarLabSnapshot,
  GrammarSrsEntry,
  SrsVariantQuestion,
} from "./grammar-lab-types";
import type { GrammarLevelId } from "./grammar-types";

export const DAY_MS = 86_400_000;

/**
 * Aralıklı tekrar (SRS) kutu gün aralıkları:
 * Kutu 1 → 1 gün · Kutu 2 → 3 gün · Kutu 3 → 7 gün · Kutu 4 → 14 gün · Kutu 5 → 30 gün (Ustalaşıldı)
 */
export const SRS_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;

export const GRAMMAR_LAB_METHODS: readonly GrammarLabMethodMeta[] = [
  {
    id: "meaning-first",
    order: 1,
    title: "Önce Anlam Farkı, Sonra Adı",
    shortTitle: "Anlam Farkı",
    promise: "Kural adını ezberlemeden önce iki cümlenin yarattığı anlam farkını sez.",
    pedagogyNote:
      "Dilbilgisi etiketi cevap sonrası açılır; beyin önce işlevi kavrar, sonra adı bağlar.",
  },
  {
    id: "minimal-pairs",
    order: 2,
    title: "Minimal Çiftler",
    shortTitle: "Minimal Çiftler",
    promise: "Tek bir kelime veya ek değişince anlamın nasıl kaydığını bağlamda gör.",
    pedagogyNote:
      "few / a few, on time / in time gibi yüksek karıştırılan nüansları yan yana kıyasla.",
  },
  {
    id: "transformation",
    order: 3,
    title: "Dönüştürme Laboratuvarı",
    shortTitle: "Dönüştürme",
    promise: "Aynı cümleyi olumsuz, soru, geçmiş, edilgen ve koşul biçimlerine çevir.",
    pedagogyNote:
      "Kuralı pasif okumak yerine aynı çekirdek cümleyi 4–5 farklı yapıya aktif olarak bük.",
  },
  {
    id: "production",
    order: 4,
    title: "Cümle İnşası",
    shortTitle: "Cümle İnşası",
    promise: "Türkçe bir niyeti sıfırdan ya da çeldiricili öbeklerle doğal İngilizceye kur.",
    pedagogyNote:
      "Boşluk doldurmak tanımayı ölçer; gerçek üretim konuşma ve yazma refleksini kurar.",
  },
  {
    id: "audio-pattern",
    order: 5,
    title: "Kulağa Yerleştirme",
    shortTitle: "Kulak Refleksi",
    promise: "Metni görmeden yalnızca dinleyerek doğal ve bozuk grameri kulakla ayırt et.",
    pedagogyNote:
      "“He don't” kulağa anında yanlış geldiğinde kural artık otomatikleşmiş demektir.",
  },
  {
    id: "srs-notebook",
    order: 6,
    title: "Kişisel Hata Defteri ve SRS",
    shortTitle: "Hata Defteri",
    promise: "Hata yaptığın yapılar 1, 3, 7 ve 14 gün sonra yepyeni cümlelerle tekrar sorulur.",
    pedagogyNote:
      "Cümleyi değil kuralı ezberden çıkar: her tekrar oturumu farklı bir bağlam cümlesi sunar.",
  },
];

export const GRAMMAR_ERROR_CATEGORY_IDS: readonly GrammarErrorCategory[] = [
  "tense",
  "preposition",
  "article",
  "modal",
  "clause",
  "voice",
  "verb-pattern",
  "style",
];

export const GRAMMAR_ERROR_CATEGORIES: Record<
  GrammarErrorCategory,
  GrammarErrorCategoryMeta
> = {
  tense: {
    id: "tense",
    label: "Zamanlar ve Görünüş",
    shortLabel: "Zamanlar",
    description: "Past Simple, Present Perfect, Past Perfect ve gelecek zaman ayrımları",
  },
  preposition: {
    id: "preposition",
    label: "Edatlar (Prepositions)",
    shortLabel: "Edatlar",
    description: "in/on/at, by/until, during/for ve fiil-edat eşleşmeleri",
  },
  article: {
    id: "article",
    label: "Tanımlık ve Miktarlar",
    shortLabel: "Article & Miktar",
    description: "a/an/the, sıfır tanımlık, few/a few, little/a little ve sayılamayanlar",
  },
  modal: {
    id: "modal",
    label: "Kipler (Modals)",
    shortLabel: "Kipler",
    description: "must/have to, mustn't/don't have to, geçmiş çıkarımlar ve pişmanlıklar",
  },
  clause: {
    id: "clause",
    label: "Koşul ve Yan Cümleler",
    shortLabel: "Yan Cümle",
    description: "If clauses, mixed conditionals, relative clauses ve bağlaçlar",
  },
  voice: {
    id: "voice",
    label: "Edilgen ve Ettirgen Çatı",
    shortLabel: "Çatı",
    description: "Passive voice, have something done ve raporlama pasifi",
  },
  "verb-pattern": {
    id: "verb-pattern",
    label: "Fiil Kalıpları ve İsim-Fiiller",
    shortLabel: "Fiil Kalıpları",
    description: "Gerund/infinitive anlam farkları, used to ve dolaylı soru düzeni",
  },
  style: {
    id: "style",
    label: "Vurgu, Devrik Yapı ve Üslup",
    shortLabel: "Vurgu & Üslup",
    description: "Negatif devrik yapılar, cleft cümleler, subjunctive ve eksiltme",
  },
};

export const GRAMMAR_LAB_METHOD_BY_ID: Record<
  GrammarLabMethodId,
  GrammarLabMethodMeta
> = Object.fromEntries(
  GRAMMAR_LAB_METHODS.map((m) => [m.id, m])
) as Record<GrammarLabMethodId, GrammarLabMethodMeta>;

export function getLabMethodTotalCount(
  methodId: GrammarLabMethodId,
  level: GrammarLevelId | "ALL" = "ALL"
): number {
  const match = (lvl: GrammarLevelId) => level === "ALL" || lvl === level;
  switch (methodId) {
    case "meaning-first":
      return MEANING_FIRST_ITEMS.filter((i) => match(i.level)).length;
    case "minimal-pairs":
      return MINIMAL_PAIR_DRILLS.filter((i) => match(i.level)).length;
    case "transformation":
      return TRANSFORMATION_CHAINS.filter((i) => match(i.level)).length;
    case "production":
      return PRODUCTION_ITEMS.filter((i) => match(i.level)).length;
    case "audio-pattern":
      return AUDIO_PATTERN_ITEMS.filter((i) => match(i.level)).length;
    case "srs-notebook":
      return SRS_VARIANT_BANK.filter((i) => match(i.level)).length;
  }
}

export function createEmptyGrammarLabSnapshot(): GrammarLabSnapshot {
  return {
    version: 1,
    completedIds: {
      "meaning-first": [],
      "minimal-pairs": [],
      transformation: [],
      production: [],
      "audio-pattern": [],
      "srs-notebook": [],
    },
    completedTopicDrillIds: {},
    srsEntries: {},
    categoryMistakes: {},
    lastMethodId: null,
  };
}

function isValidMethodId(val: unknown): val is GrammarLabMethodId {
  return (
    val === "meaning-first" ||
    val === "minimal-pairs" ||
    val === "transformation" ||
    val === "production" ||
    val === "audio-pattern" ||
    val === "srs-notebook"
  );
}

function isValidCategory(val: unknown): val is GrammarErrorCategory {
  return (
    typeof val === "string" &&
    (GRAMMAR_ERROR_CATEGORY_IDS as readonly string[]).includes(val)
  );
}

function isValidLevel(val: unknown): val is GrammarLevelId {
  return (
    val === "A1" ||
    val === "A2" ||
    val === "B1" ||
    val === "B2" ||
    val === "C1" ||
    val === "C2"
  );
}

export function normalizeGrammarLabSnapshot(raw: unknown): GrammarLabSnapshot {
  const empty = createEmptyGrammarLabSnapshot();
  if (!raw || typeof raw !== "object") return empty;
  const obj = raw as Record<string, unknown>;

  const completedRaw =
    obj.completedIds && typeof obj.completedIds === "object"
      ? (obj.completedIds as Record<string, unknown>)
      : {};

  for (const method of GRAMMAR_LAB_METHODS) {
    const arr = completedRaw[method.id];
    if (Array.isArray(arr)) {
      empty.completedIds[method.id] = Array.from(
        new Set(arr.filter((v): v is string => typeof v === "string" && v.length > 0))
      );
    }
  }

  const topicRaw =
    obj.completedTopicDrillIds &&
    typeof obj.completedTopicDrillIds === "object"
      ? (obj.completedTopicDrillIds as Record<string, unknown>)
      : {};

  for (const [topicId, arr] of Object.entries(topicRaw)) {
    if (Array.isArray(arr)) {
      const cleaned = Array.from(
        new Set(
          arr.filter((v): v is string => typeof v === "string" && v.length > 0)
        )
      );
      if (cleaned.length > 0) {
        empty.completedTopicDrillIds[topicId] = cleaned;
      }
    }
  }

  const srsRaw =
    obj.srsEntries && typeof obj.srsEntries === "object"
      ? (obj.srsEntries as Record<string, unknown>)
      : {};

  for (const [id, entryRaw] of Object.entries(srsRaw)) {
    if (!entryRaw || typeof entryRaw !== "object") continue;
    const e = entryRaw as Record<string, unknown>;
    if (!isValidCategory(e.category) || !isValidLevel(e.level)) continue;
    const boxNum = typeof e.box === "number" ? Math.round(e.box) : 1;
    const clampedBox = Math.max(1, Math.min(5, boxNum)) as 1 | 2 | 3 | 4 | 5;
    const sourceMethod =
      e.sourceMethod === "roadmap" ||
      e.sourceMethod === "topic-lab" ||
      isValidMethodId(e.sourceMethod)
        ? e.sourceMethod
        : "meaning-first";

    empty.srsEntries[id] = {
      id: typeof e.id === "string" && e.id ? e.id : id,
      sourceMethod,
      category: e.category,
      level: e.level,
      unitId: typeof e.unitId === "string" ? e.unitId : "a1-01",
      ruleTitleTr:
        typeof e.ruleTitleTr === "string" ? e.ruleTitleTr : "Gramer Yapısı",
      originalSentence:
        typeof e.originalSentence === "string" ? e.originalSentence : "",
      explanationTr:
        typeof e.explanationTr === "string" ? e.explanationTr : "",
      box: clampedBox,
      wrongCount:
        typeof e.wrongCount === "number" && e.wrongCount >= 1
          ? Math.floor(e.wrongCount)
          : 1,
      reviewCount:
        typeof e.reviewCount === "number" && e.reviewCount >= 0
          ? Math.floor(e.reviewCount)
          : 0,
      variantIndex:
        typeof e.variantIndex === "number" && e.variantIndex >= 0
          ? Math.floor(e.variantIndex)
          : 0,
      lastReviewedAt:
        typeof e.lastReviewedAt === "number" ? e.lastReviewedAt : Date.now(),
      nextDueAt:
        typeof e.nextDueAt === "number" ? e.nextDueAt : Date.now() + DAY_MS,
    };
  }

  const catRaw =
    obj.categoryMistakes && typeof obj.categoryMistakes === "object"
      ? (obj.categoryMistakes as Record<string, unknown>)
      : {};

  for (const [cat, count] of Object.entries(catRaw)) {
    if (isValidCategory(cat) && typeof count === "number" && count > 0) {
      empty.categoryMistakes[cat] = Math.floor(count);
    }
  }

  empty.lastMethodId = isValidMethodId(obj.lastMethodId)
    ? obj.lastMethodId
    : null;

  return empty;
}

/**
 * İngilizce cümleyi esnek karşılaştırma için sadeleştirir:
 * tırnak/apostrof normalizasyonu, küçük harf, noktalama temizliği ve isteğe bağlı kısaltma açılımı.
 */
export function normalizeEnglishSentence(
  input: string,
  mode: "raw" | "expand-primary" | "expand-perfect" = "expand-primary"
): string {
  let s = input
    .replace(/[’‘`]/g, "'")
    .replace(/[“”"]/g, " ")
    .replace(/[—–]/g, " ")
    .trim()
    .toLowerCase();

  s = s.replace(/\bcannot\b/g, "can not");

  if (mode !== "raw") {
    s = s
      .replace(/\bwon't\b/g, "will not")
      .replace(/\bshan't\b/g, "shall not")
      .replace(/\bcan't\b/g, "can not")
      .replace(/\bain't\b/g, "is not")
      .replace(/\blet's\b/g, "let us")
      .replace(/\b([a-z]+)n't\b/g, "$1 not")
      .replace(/\bi'm\b/g, "i am")
      .replace(/\b([a-z]+)'re\b/g, "$1 are")
      .replace(/\b([a-z]+)'ve\b/g, "$1 have")
      .replace(/\b([a-z]+)'ll\b/g, "$1 will");

    if (mode === "expand-primary") {
      s = s
        .replace(/\b(he|she|it|that|there|here|what|who|where|how)'s\b/g, "$1 is")
        .replace(/\b(i|you|he|she|it|we|they|there|who)'d\b/g, "$1 would");
    } else {
      // expand-perfect: "she'd left" -> "she had left", "he's been" -> "he has been"
      s = s
        .replace(/\b(he|she|it|that|there|here|what|who|where|how)'s\b/g, "$1 has")
        .replace(/\b(i|you|he|she|it|we|they|there|who)'d\b/g, "$1 had");
    }
  }

  return s
    .replace(/[.,!?;:()[\]]/g, " ")
    .replace(/'/g, mode === "raw" ? "'" : " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SentenceEvaluationResult {
  correct: boolean;
  matchedAnswer: string;
  wordDiff: { token: string; ok: boolean }[];
}

/**
 * Kullanıcının yazdığı ya da öbeklerle kurduğu İngilizce cümleyi tüm doğal
 * kabul edilen cevaplarla (kısaltmalı / kısaltmasız) kıyaslar ve kelime bazlı
 * geri bildirim üretir.
 */
export function evaluateSentenceProduction(
  userInput: string,
  acceptedAnswers: readonly string[],
  canonicalAnswer: string
): SentenceEvaluationResult {
  const candidates = Array.from(new Set([canonicalAnswer, ...acceptedAnswers]));
  const userRaw = normalizeEnglishSentence(userInput, "raw");
  const userPrimary = normalizeEnglishSentence(userInput, "expand-primary");
  const userPerfect = normalizeEnglishSentence(userInput, "expand-perfect");

  if (!userRaw) {
    return {
      correct: false,
      matchedAnswer: canonicalAnswer,
      wordDiff: [],
    };
  }

  for (const candidate of candidates) {
    const cRaw = normalizeEnglishSentence(candidate, "raw");
    const cPrimary = normalizeEnglishSentence(candidate, "expand-primary");
    const cPerfect = normalizeEnglishSentence(candidate, "expand-perfect");
    if (
      userRaw === cRaw ||
      userPrimary === cPrimary ||
      userPerfect === cPerfect ||
      userPrimary === cPerfect ||
      userPerfect === cPrimary
    ) {
      const tokens = userInput.trim().split(/\s+/).filter(Boolean);
      return {
        correct: true,
        matchedAnswer: candidate,
        wordDiff: tokens.map((token) => ({ token, ok: true })),
      };
    }
  }

  // En yakın kelime eşleşmesini kanonik cümle üzerinden işaretle
  const canonicalPrimaryTokens = normalizeEnglishSentence(
    canonicalAnswer,
    "expand-primary"
  )
    .split(" ")
    .filter(Boolean);
  const canonicalPerfectTokens = normalizeEnglishSentence(
    canonicalAnswer,
    "expand-perfect"
  )
    .split(" ")
    .filter(Boolean);
  const canonicalSet = new Set([
    ...canonicalPrimaryTokens,
    ...canonicalPerfectTokens,
  ]);
  const rawUserTokens = userInput.trim().split(/\s+/).filter(Boolean);

  const wordDiff = rawUserTokens.map((token) => {
    const primaryParts = normalizeEnglishSentence(token, "expand-primary")
      .split(" ")
      .filter(Boolean);
    const perfectParts = normalizeEnglishSentence(token, "expand-perfect")
      .split(" ")
      .filter(Boolean);
    const ok =
      (primaryParts.length > 0 &&
        primaryParts.every((part) => canonicalSet.has(part))) ||
      (perfectParts.length > 0 &&
        perfectParts.every((part) => canonicalSet.has(part)));
    return { token, ok };
  });

  return {
    correct: false,
    matchedAnswer: canonicalAnswer,
    wordDiff,
  };
}

/**
 * Öbekleri her zaman anlamlı biçimde karıştırır (deterministik; SSR ve tekrarlı
 * renderlarda sıçrama yapmaz, asla doğru sırayla birebir aynı çıkmaz).
 */
export function deterministicShuffle<T>(
  items: readonly T[],
  seed: string
): T[] {
  const arr = [...items];
  if (arr.length <= 1) return arr;

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextRand = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) / 4294967296;
  };

  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  // Eğer tesadüfen orijinal sırayla birebir aynıysa ilk iki elemanı değiştir
  const identical = arr.every((val, idx) => val === items[idx]);
  if (identical && arr.length >= 2) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }

  return arr;
}

export function recordLabMethodCompletion(
  snapshot: GrammarLabSnapshot,
  methodId: GrammarLabMethodId,
  itemId: string
): GrammarLabSnapshot {
  const prevList = snapshot.completedIds[methodId] ?? [];
  const nextList = prevList.includes(itemId) ? prevList : [...prevList, itemId];
  return {
    ...snapshot,
    lastMethodId: methodId,
    completedIds: {
      ...snapshot.completedIds,
      [methodId]: nextList,
    },
  };
}

export function recordTopicDrillCompletion(
  snapshot: GrammarLabSnapshot,
  topicId: string,
  drillId: string
): GrammarLabSnapshot {
  const prevList = snapshot.completedTopicDrillIds[topicId] ?? [];
  const nextList = prevList.includes(drillId) ? prevList : [...prevList, drillId];
  return {
    ...snapshot,
    completedTopicDrillIds: {
      ...snapshot.completedTopicDrillIds,
      [topicId]: nextList,
    },
  };
}

export interface RecordLabMistakePayload {
  id: string;
  sourceMethod: GrammarLabMethodId | "roadmap" | "topic-lab";
  category: GrammarErrorCategory;
  level: GrammarLevelId;
  unitId: string;
  ruleTitleTr: string;
  originalSentence: string;
  explanationTr: string;
}

export function recordLabMistake(
  snapshot: GrammarLabSnapshot,
  payload: RecordLabMistakePayload,
  now = Date.now()
): GrammarLabSnapshot {
  const existing = snapshot.srsEntries[payload.id];
  const nextEntry: GrammarSrsEntry = existing
    ? {
        ...existing,
        box: 1,
        wrongCount: existing.wrongCount + 1,
        variantIndex: existing.variantIndex + 1,
        lastReviewedAt: now,
        nextDueAt: now + SRS_INTERVAL_DAYS[0] * DAY_MS,
      }
    : {
        id: payload.id,
        sourceMethod: payload.sourceMethod,
        category: payload.category,
        level: payload.level,
        unitId: payload.unitId,
        ruleTitleTr: payload.ruleTitleTr,
        originalSentence: payload.originalSentence,
        explanationTr: payload.explanationTr,
        box: 1,
        wrongCount: 1,
        reviewCount: 0,
        variantIndex: 0,
        lastReviewedAt: now,
        nextDueAt: now + SRS_INTERVAL_DAYS[0] * DAY_MS,
      };

  const prevCatCount = snapshot.categoryMistakes[payload.category] ?? 0;

  return {
    ...snapshot,
    srsEntries: {
      ...snapshot.srsEntries,
      [payload.id]: nextEntry,
    },
    categoryMistakes: {
      ...snapshot.categoryMistakes,
      [payload.category]: prevCatCount + 1,
    },
  };
}

export function recordLabSrsReview(
  snapshot: GrammarLabSnapshot,
  entryId: string,
  correct: boolean,
  now = Date.now()
): GrammarLabSnapshot {
  const entry = snapshot.srsEntries[entryId];
  if (!entry) return snapshot;

  if (correct) {
    const nextBox = Math.min(5, entry.box + 1) as 1 | 2 | 3 | 4 | 5;
    const days = SRS_INTERVAL_DAYS[nextBox - 1];
    return {
      ...snapshot,
      lastMethodId: "srs-notebook",
      srsEntries: {
        ...snapshot.srsEntries,
        [entryId]: {
          ...entry,
          box: nextBox,
          reviewCount: entry.reviewCount + 1,
          variantIndex: entry.variantIndex + 1,
          lastReviewedAt: now,
          nextDueAt: now + days * DAY_MS,
        },
      },
    };
  }

  const prevCatCount = snapshot.categoryMistakes[entry.category] ?? 0;
  return {
    ...snapshot,
    lastMethodId: "srs-notebook",
    srsEntries: {
      ...snapshot.srsEntries,
      [entryId]: {
        ...entry,
        box: 1,
        wrongCount: entry.wrongCount + 1,
        reviewCount: entry.reviewCount + 1,
        variantIndex: entry.variantIndex + 1,
        lastReviewedAt: now,
        nextDueAt: now + SRS_INTERVAL_DAYS[0] * DAY_MS,
      },
    },
    categoryMistakes: {
      ...snapshot.categoryMistakes,
      [entry.category]: prevCatCount + 1,
    },
  };
}

export function removeLabSrsEntry(
  snapshot: GrammarLabSnapshot,
  entryId: string
): GrammarLabSnapshot {
  if (!snapshot.srsEntries[entryId]) return snapshot;
  const nextEntries = { ...snapshot.srsEntries };
  delete nextEntries[entryId];
  return {
    ...snapshot,
    srsEntries: nextEntries,
  };
}

export function getDueSrsEntries(
  snapshot: GrammarLabSnapshot,
  now = Date.now()
): GrammarSrsEntry[] {
  return Object.values(snapshot.srsEntries)
    .filter((e) => e.nextDueAt <= now)
    .sort((a, b) => a.nextDueAt - b.nextDueAt || b.wrongCount - a.wrongCount);
}

export function getAllActiveSrsEntries(
  snapshot: GrammarLabSnapshot
): GrammarSrsEntry[] {
  return Object.values(snapshot.srsEntries).sort(
    (a, b) => a.box - b.box || a.nextDueAt - b.nextDueAt || b.wrongCount - a.wrongCount
  );
}

export function formatSrsNextDueLabel(
  nextDueAt: number,
  now = Date.now()
): string {
  const diffMs = nextDueAt - now;
  if (diffMs <= 0) return "Bugün tekrar";
  const days = Math.ceil(diffMs / DAY_MS);
  if (days <= 1) return "1 gün sonra";
  return `${days} gün sonra`;
}

export function getSrsBoxIntervalDays(box: 1 | 2 | 3 | 4 | 5): number {
  return SRS_INTERVAL_DAYS[box - 1];
}

/**
 * SRS tekrarında aynı cümleyi ezberletmek yerine aynı zayıf gramer kategorisinden
 * farklı bir cümle seçer; her tekrarda `variantIndex` ile döner.
 */
export function pickFreshSrsVariant(entry: GrammarSrsEntry): SrsVariantQuestion {
  const sameCategory = SRS_VARIANT_BANK.filter(
    (q) => q.category === entry.category
  );
  const normOrig = normalizeEnglishSentence(entry.originalSentence, "raw");
  const distinct = sameCategory.filter(
    (q) => normalizeEnglishSentence(q.fullSentence, "raw") !== normOrig
  );
  const pool = distinct.length > 0 ? distinct : sameCategory;
  if (pool.length === 0) {
    return SRS_VARIANT_BANK[entry.variantIndex % SRS_VARIANT_BANK.length];
  }

  // Seviyeye yakın varyantları öne alarak deterministik rotasyon yap
  const levelOrder: GrammarLevelId[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const targetIdx = levelOrder.indexOf(entry.level);
  const sortedPool = [...pool].sort((a, b) => {
    const da = Math.abs(levelOrder.indexOf(a.level) - targetIdx);
    const db = Math.abs(levelOrder.indexOf(b.level) - targetIdx);
    if (da !== db) return da - db;
    return a.id.localeCompare(b.id);
  });

  return sortedPool[entry.variantIndex % sortedPool.length];
}

/**
 * Hata defteri boş olan yeni kullanıcılar için 60 saniyelik 6 soruluk zayıf nokta taraması.
 * 6 farklı ana kategoriyi (tense, preposition, article, modal, clause, verb-pattern) ölçer.
 */
export function buildQuickDiagnosticQueue(): SrsVariantQuestion[] {
  const diagnosticCategories: GrammarErrorCategory[] = [
    "tense",
    "preposition",
    "article",
    "modal",
    "clause",
    "verb-pattern",
  ];
  const preferredLevels: GrammarLevelId[] = ["B1", "A2", "B2", "C1", "A1", "C2"];
  const picked: SrsVariantQuestion[] = [];

  for (const cat of diagnosticCategories) {
    const candidates = SRS_VARIANT_BANK.filter((q) => q.category === cat);
    if (candidates.length === 0) continue;
    const sorted = [...candidates].sort(
      (a, b) =>
        preferredLevels.indexOf(a.level) - preferredLevels.indexOf(b.level)
    );
    picked.push(sorted[0]);
  }

  return picked;
}

export function computeLabOverallStats(
  snapshot: GrammarLabSnapshot,
  now = Date.now()
): GrammarLabOverallStats {
  const totalByMethod: Record<GrammarLabMethodId, number> = {
    "meaning-first": MEANING_FIRST_ITEMS.length,
    "minimal-pairs": MINIMAL_PAIR_DRILLS.length,
    transformation: TRANSFORMATION_CHAINS.length,
    production: PRODUCTION_ITEMS.length,
    "audio-pattern": AUDIO_PATTERN_ITEMS.length,
    "srs-notebook": SRS_VARIANT_BANK.length,
  };

  const validSets: Record<GrammarLabMethodId, Set<string>> = {
    "meaning-first": new Set(MEANING_FIRST_ITEMS.map((i) => i.id)),
    "minimal-pairs": new Set(MINIMAL_PAIR_DRILLS.map((i) => i.id)),
    transformation: new Set(TRANSFORMATION_CHAINS.map((i) => i.id)),
    production: new Set(PRODUCTION_ITEMS.map((i) => i.id)),
    "audio-pattern": new Set(AUDIO_PATTERN_ITEMS.map((i) => i.id)),
    "srs-notebook": new Set(SRS_VARIANT_BANK.map((i) => i.id)),
  };

  const completedByMethod = {} as Record<GrammarLabMethodId, number>;
  let totalCompleted = 0;
  let totalItems = 0;

  for (const method of GRAMMAR_LAB_METHODS) {
    const valid = validSets[method.id];
    const doneCount = (snapshot.completedIds[method.id] ?? []).filter((id) =>
      valid.has(id)
    ).length;
    completedByMethod[method.id] = doneCount;
    if (method.id !== "srs-notebook") {
      totalCompleted += doneCount;
      totalItems += totalByMethod[method.id];
    }
  }

  let completedTopicDrills = 0;
  let totalTopicDrills = 0;
  let completedTopicsCount = 0;

  for (const lab of GRAMMAR_TOPIC_LABS) {
    const validDrillIds = new Set(lab.drills.map((d) => d.id));
    const solved = (snapshot.completedTopicDrillIds[lab.id] ?? []).filter((id) =>
      validDrillIds.has(id)
    ).length;
    completedTopicDrills += solved;
    totalTopicDrills += lab.drills.length;
    if (lab.drills.length > 0 && solved >= lab.drills.length) {
      completedTopicsCount += 1;
    }
  }

  totalCompleted += completedTopicDrills;
  totalItems += totalTopicDrills;

  const allSrs = Object.values(snapshot.srsEntries);
  const dueSrsCount = allSrs.filter((e) => e.nextDueAt <= now).length;
  const masteredSrsCount = allSrs.filter((e) => e.box >= 5).length;
  const totalMistakeEvents = Object.values(snapshot.categoryMistakes).reduce(
    (sum, n) => sum + (typeof n === "number" ? n : 0),
    0
  );

  return {
    completedByMethod,
    totalByMethod,
    completedTopicDrills,
    totalTopicDrills,
    completedTopicsCount,
    totalTopicsCount: GRAMMAR_TOPIC_LABS.length,
    totalCompleted,
    totalItems,
    dueSrsCount,
    activeSrsCount: allSrs.length,
    masteredSrsCount,
    totalMistakeEvents,
  };
}

export function computeWeakCategoryBreakdown(
  snapshot: GrammarLabSnapshot,
  now = Date.now()
): GrammarLabCategorySummary[] {
  const entries = Object.values(snapshot.srsEntries);
  return GRAMMAR_ERROR_CATEGORY_IDS.map((category) => {
    const meta = GRAMMAR_ERROR_CATEGORIES[category];
    const catEntries = entries.filter((e) => e.category === category);
    return {
      category,
      label: meta.label,
      shortLabel: meta.shortLabel,
      mistakeCount: snapshot.categoryMistakes[category] ?? 0,
      activeSrsCount: catEntries.length,
      dueCount: catEntries.filter((e) => e.nextDueAt <= now).length,
    };
  }).sort(
    (a, b) =>
      b.mistakeCount - a.mistakeCount ||
      b.dueCount - a.dueCount ||
      b.activeSrsCount - a.activeSrsCount
  );
}

/**
 * Yol Haritası'ndaki 30 üniteyi 8 ana hata kategorisine eşler; böylece ünite
 * alıştırmalarında yapılan hatalar da Kişisel Hata Defteri & SRS sistemine akar.
 */
export function inferErrorCategoryFromUnitId(
  unitId: string
): GrammarErrorCategory {
  const map: Record<string, GrammarErrorCategory> = {
    "a1-01": "verb-pattern",
    "a1-02": "article",
    "a1-03": "article",
    "a1-04": "tense",
    "a1-05": "preposition",
    "a2-01": "tense",
    "a2-02": "tense",
    "a2-03": "tense",
    "a2-04": "modal",
    "a2-05": "style",
    "b1-01": "tense",
    "b1-02": "clause",
    "b1-03": "voice",
    "b1-04": "verb-pattern",
    "b1-05": "clause",
    "b2-01": "tense",
    "b2-02": "tense",
    "b2-03": "clause",
    "b2-04": "modal",
    "b2-05": "clause",
    "c1-01": "style",
    "c1-02": "style",
    "c1-03": "clause",
    "c1-04": "style",
    "c1-05": "modal",
    "c2-01": "style",
    "c2-02": "clause",
    "c2-03": "style",
    "c2-04": "modal",
    "c2-05": "style",
  };
  return map[unitId] ?? "tense";
}

function highlightMatchesSentence(sentence: string, highlight: string): boolean {
  const lower = sentence.toLowerCase();
  const parts = highlight
    .split("...")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  if (parts.length === 0) return false;
  return parts.every((part) => lower.includes(part));
}

/**
 * Tüm 6 yöntem içeriğinin yapısal bütünlüğünü test eder (unit testler için).
 */
export function validateGrammarLabCorpus(): string[] {
  const errors: string[] = [];
  const validUnitIds = new Set(GRAMMAR_UNITS.map((u) => u.id));
  const seenIds = new Set<string>();

  const checkUniqueId = (id: string, label: string) => {
    if (!id.trim()) {
      errors.push(`${label}: boş ID`);
      return;
    }
    if (seenIds.has(id)) {
      errors.push(`${label}: mükerrer ID "${id}"`);
    }
    seenIds.add(id);
  };

  for (const item of MEANING_FIRST_ITEMS) {
    checkUniqueId(item.id, "meaning-first");
    if (!validUnitIds.has(item.unitId)) {
      errors.push(`meaning-first ${item.id}: geçersiz unitId "${item.unitId}"`);
    }
    if (!highlightMatchesSentence(item.sentenceA, item.highlightA)) {
      errors.push(
        `meaning-first ${item.id}: highlightA "${item.highlightA}" sentenceA içinde yok`
      );
    }
    if (!highlightMatchesSentence(item.sentenceB, item.highlightB)) {
      errors.push(
        `meaning-first ${item.id}: highlightB "${item.highlightB}" sentenceB içinde yok`
      );
    }
    if (item.options.length !== 3) {
      errors.push(`meaning-first ${item.id}: 3 seçenek olmalı`);
    }
    const mfEx = getMeaningFirstExamples(item.id);
    if (!mfEx) {
      errors.push(`meaning-first ${item.id}: ek örnek seti eksik`);
    } else {
      if (mfEx.sideA.length < 4 || mfEx.sideB.length < 4) {
        errors.push(`meaning-first ${item.id}: her iki tarafta en az 4 ek örnek olmalı`);
      }
      for (const [sideLabel, list] of [
        ["sideA", mfEx.sideA],
        ["sideB", mfEx.sideB],
      ] as const) {
        const seenEn = new Set<string>();
        for (const ex of list) {
          if (!highlightMatchesSentence(ex.en, ex.highlight)) {
            errors.push(
              `meaning-first ${item.id} (${sideLabel}): highlight "${ex.highlight}" "${ex.en}" içinde yok`
            );
          }
          const key = ex.en.trim().toLowerCase();
          if (seenEn.has(key)) {
            errors.push(`meaning-first ${item.id} (${sideLabel}): mükerrer örnek "${ex.en}"`);
          }
          seenEn.add(key);
        }
      }
    }
  }

  for (const item of MINIMAL_PAIR_DRILLS) {
    checkUniqueId(item.id, "minimal-pairs");
    if (!validUnitIds.has(item.unitId)) {
      errors.push(`minimal-pairs ${item.id}: geçersiz unitId "${item.unitId}"`);
    }
    if (!item.templateSentence.includes("___")) {
      errors.push(`minimal-pairs ${item.id}: templateSentence içinde "___" yok`);
    }
    const mpEx = getMinimalPairExamples(item.id);
    if (!mpEx) {
      errors.push(`minimal-pairs ${item.id}: ek örnek seti eksik`);
    } else {
      if (mpEx.side0.length < 5 || mpEx.side1.length < 5) {
        errors.push(`minimal-pairs ${item.id}: her iki tarafta en az 5 ek örnek olmalı`);
      }
      for (const [sideLabel, list] of [
        ["side0", mpEx.side0],
        ["side1", mpEx.side1],
      ] as const) {
        const seenEn = new Set<string>();
        for (const ex of list) {
          if (!highlightMatchesSentence(ex.en, ex.highlight)) {
            errors.push(
              `minimal-pairs ${item.id} (${sideLabel}): highlight "${ex.highlight}" "${ex.en}" içinde yok`
            );
          }
          const key = ex.en.trim().toLowerCase();
          if (seenEn.has(key)) {
            errors.push(`minimal-pairs ${item.id} (${sideLabel}): mükerrer örnek "${ex.en}"`);
          }
          seenEn.add(key);
        }
      }
    }
  }

  for (const chain of TRANSFORMATION_CHAINS) {
    checkUniqueId(chain.id, "transformation-chain");
    if (!validUnitIds.has(chain.unitId)) {
      errors.push(
        `transformation ${chain.id}: geçersiz unitId "${chain.unitId}"`
      );
    }
    if (chain.steps.length < 3) {
      errors.push(`transformation ${chain.id}: en az 3 adım olmalı`);
    }
    for (const step of chain.steps) {
      checkUniqueId(step.id, `transformation-step(${chain.id})`);
      const joined = step.chunks.join(" ");
      const res = evaluateSentenceProduction(
        joined,
        step.acceptedAnswers,
        step.canonicalAnswer
      );
      if (!res.correct) {
        errors.push(
          `transformation ${step.id}: chunks birleşimi "${joined}" acceptedAnswers ile eşleşmiyor`
        );
      }
    }
  }

  for (const item of PRODUCTION_ITEMS) {
    checkUniqueId(item.id, "production");
    if (!validUnitIds.has(item.unitId)) {
      errors.push(`production ${item.id}: geçersiz unitId "${item.unitId}"`);
    }
    if (item.trapChunks.length < 1) {
      errors.push(`production ${item.id}: en az 1 tuzak öbek olmalı`);
    }
    const joined = item.correctChunks.join(" ");
    const res = evaluateSentenceProduction(
      joined,
      item.acceptedAnswers,
      item.canonicalAnswer
    );
    if (!res.correct) {
      errors.push(
        `production ${item.id}: correctChunks birleşimi "${joined}" acceptedAnswers ile eşleşmiyor`
      );
    }
  }

  for (const item of AUDIO_PATTERN_ITEMS) {
    checkUniqueId(item.id, "audio-pattern");
    if (!validUnitIds.has(item.unitId)) {
      errors.push(`audio-pattern ${item.id}: geçersiz unitId "${item.unitId}"`);
    }
    if (item.mode === "ab-compare" && !item.clipB) {
      errors.push(`audio-pattern ${item.id}: ab-compare modunda clipB zorunlu`);
    }
  }

  const srsCountsByCategory = new Map<GrammarErrorCategory, number>();
  for (const q of SRS_VARIANT_BANK) {
    checkUniqueId(q.id, "srs-variant");
    if (!validUnitIds.has(q.unitId)) {
      errors.push(`srs-variant ${q.id}: geçersiz unitId "${q.unitId}"`);
    }
    srsCountsByCategory.set(
      q.category,
      (srsCountsByCategory.get(q.category) ?? 0) + 1
    );
  }
  for (const cat of GRAMMAR_ERROR_CATEGORY_IDS) {
    if ((srsCountsByCategory.get(cat) ?? 0) < 4) {
      errors.push(`srs-variant: "${cat}" kategorisinde en az 4 soru olmalı`);
    }
  }

  for (const lab of GRAMMAR_TOPIC_LABS) {
    checkUniqueId(lab.id, "topic-lab");
    if (!validUnitIds.has(lab.unitId)) {
      errors.push(`topic-lab ${lab.id}: geçersiz unitId "${lab.unitId}"`);
    }
    if (lab.examples.length < 6) {
      errors.push(`topic-lab ${lab.id}: en az 6 hazır örnek olmalı`);
    }
    const seenTopicEx = new Set<string>();
    for (const ex of lab.examples) {
      if (!highlightMatchesSentence(ex.en, ex.highlight)) {
        errors.push(
          `topic-lab ${lab.id}: örnek highlight "${ex.highlight}" "${ex.en}" içinde yok`
        );
      }
      const key = ex.en.trim().toLowerCase();
      if (seenTopicEx.has(key)) {
        errors.push(`topic-lab ${lab.id}: mükerrer örnek "${ex.en}"`);
      }
      seenTopicEx.add(key);
    }
    if (lab.drills.length < 5) {
      errors.push(`topic-lab ${lab.id}: en az 5 alıştırma olmalı`);
    }
    for (const d of lab.drills) {
      checkUniqueId(d.id, `topic-lab-drill(${lab.id})`);
      if (!d.sentence.includes("___")) {
        errors.push(`topic-lab ${d.id}: sentence içinde "___" yok`);
      }
      if (d.options.length !== 3 || new Set(d.options).size !== 3) {
        errors.push(`topic-lab ${d.id}: 3 benzersiz seçenek olmalı`);
      }
      if (!highlightMatchesSentence(d.fullSentence, d.highlight)) {
        errors.push(
          `topic-lab ${d.id}: drill highlight "${d.highlight}" "${d.fullSentence}" içinde yok`
        );
      }
    }
  }

  return errors;
}
