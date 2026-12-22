import type {
  CustomWeakWord,
  LexiconBundle,
  LexiconItem,
  LexiconTrack,
} from "./types";
import type { WordLookupResult } from "./word-lookup";
import { resolveLexiconCardForLookup } from "./word-network";

export const CUSTOM_WEAK_WORD_PREFIX = "custom:";

export function isCustomWeakWordId(id: string): boolean {
  return id.startsWith(CUSTOM_WEAK_WORD_PREFIX);
}

export function buildCustomWeakWordId(lemma: string): string {
  const clean = lemma
    .toLowerCase()
    .replace(/’/g, "'")
    .trim()
    .replace(/\s+/g, "-");
  return `${CUSTOM_WEAK_WORD_PREFIX}${clean}`;
}

/**
 * Şehir, ülke, bölge, milliyet, dil, gün/ay ve özel bayram adları:
 * Kelime kartı olarak ezberlenecek genel sözcük dağarcığı değildir.
 * (Örn. London, Turkish, Paris, Ankara, Monday, January, Ramadan.)
 */
const NON_STUDY_PROPER_OR_CALENDAR_WORDS = new Set<string>([
  // Diller, uluslar, kıta ve bölge sıfatları
  "english",
  "turkish",
  "european",
  "american",
  "british",
  "french",
  "german",
  "italian",
  "spanish",
  "greek",
  "japanese",
  "chinese",
  "korean",
  "russian",
  "arabic",
  "dutch",
  "portuguese",
  "swedish",
  "norwegian",
  "danish",
  "finnish",
  "polish",
  "czech",
  "hungarian",
  "romanian",
  "bulgarian",
  "ukrainian",
  "irish",
  "scottish",
  "welsh",
  "swiss",
  "austrian",
  "belgian",
  "canadian",
  "australian",
  "indian",
  "mexican",
  "brazilian",
  "argentinian",
  "egyptian",
  "moroccan",
  "persian",
  "iranian",
  "asian",
  "african",
  "roman",
  "ottoman",
  "anatolian",
  "aegean",
  "mediterranean",
  "byzantine",
  // Ülkeler, şehirler, bölgeler, kısaltmalar
  "london",
  "paris",
  "istanbul",
  "ankara",
  "izmir",
  "antalya",
  "bursa",
  "eskisehir",
  "rize",
  "rome",
  "berlin",
  "vienna",
  "munich",
  "lisbon",
  "tokyo",
  "kyoto",
  "seoul",
  "athens",
  "madrid",
  "barcelona",
  "prague",
  "amsterdam",
  "venice",
  "florence",
  "milan",
  "zurich",
  "oslo",
  "stockholm",
  "dublin",
  "edinburgh",
  "oxford",
  "cambridge",
  "boston",
  "york",
  "chicago",
  "cairo",
  "europe",
  "asia",
  "africa",
  "america",
  "anatolia",
  "bosphorus",
  "cappadocia",
  "ephesus",
  "turkey",
  "turkiye",
  "england",
  "britain",
  "scotland",
  "ireland",
  "spain",
  "italy",
  "france",
  "germany",
  "greece",
  "japan",
  "china",
  "korea",
  "russia",
  "canada",
  "australia",
  "india",
  "mexico",
  "brazil",
  "colombia",
  "egypt",
  "uk",
  "us",
  "usa",
  "eu",
  // Günler, aylar ve özel günler
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
  "january",
  "february",
  "march",
  "april",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
  "ramadan",
  "bayram",
  "christmas",
  "easter",
]);

/**
 * Temel kapalı sınıf işlev kelimeleri (artikel, kişi/iyelik zamirleri,
 * en temel edat/bağlaç/yardımcı fiiller ve temel sayılar):
 * Cümle içinde tıklandığında anlamları gösterilir, ancak "Bilmediklerime ekle"
 * ile kelime hazinesine kart olarak yığılması pedagojik gürültü yaratır.
 */
const TRIVIAL_FUNCTION_WORDS = new Set<string>([
  "a",
  "an",
  "the",
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "me",
  "him",
  "her",
  "us",
  "them",
  "my",
  "your",
  "his",
  "its",
  "our",
  "their",
  "mine",
  "yours",
  "hers",
  "ours",
  "theirs",
  "myself",
  "yourself",
  "himself",
  "herself",
  "itself",
  "ourselves",
  "themselves",
  "this",
  "that",
  "these",
  "those",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "by",
  "from",
  "as",
  "into",
  "onto",
  "about",
  "up",
  "out",
  "off",
  "down",
  "and",
  "or",
  "but",
  "if",
  "so",
  "than",
  "then",
  "not",
  "no",
  "yes",
  "be",
  "am",
  "is",
  "are",
  "was",
  "were",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "can",
  "could",
  "may",
  "might",
  "shall",
  "should",
  "must",
  "cannot",
  "there",
  "here",
  "what",
  "who",
  "whom",
  "whose",
  "which",
  "where",
  "when",
  "why",
  "how",
  "all",
  "some",
  "any",
  "each",
  "every",
  "both",
  "very",
  "just",
  "too",
  "also",
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
  "twenty",
  "thirty",
  "forty",
  "fifty",
  "hundred",
  "thousand",
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
  "twentieth",
  "ok",
  "okay",
  "hi",
  "hello",
  "bye",
  "goodbye",
  "oh",
  "wow",
  "yeah",
  "yep",
  "nope",
  "oops",
  "phew",
  "hm",
  "hmm",
]);

const CLOSED_CLASS_POS_TOKENS = new Set<string>([
  "özel isim",
  "kısaltma",
  "ünlem",
  "sayı",
  "zamir",
  "belirleyici",
  "yardımcı fiil",
]);

function isStrictlyClosedClassPos(pos?: string): boolean {
  if (!pos) return false;
  const parts = pos
    .toLowerCase()
    .split(/[/,]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;
  return parts.every((part) => CLOSED_CLASS_POS_TOKENS.has(part));
}

function hasProperNounPos(pos?: string): boolean {
  if (!pos) return false;
  return pos.toLowerCase().includes("özel isim");
}

export type LookupWeakRejectionReason =
  | "not-found"
  | "range-selection"
  | "active-card"
  | "proper-noun"
  | "function-word"
  | "synthetic-compound"
  | "invalid";

export type LookupWeakEligibility =
  | {
      eligible: false;
      reason: LookupWeakRejectionReason;
    }
  | {
      eligible: true;
      kind: "lexicon";
      targetId: string;
      card: LexiconItem;
      headword: string;
      tr: string;
      pos?: string;
      track: LexiconTrack;
    }
  | {
      eligible: true;
      kind: "custom";
      targetId: string;
      customWord: CustomWeakWord;
      headword: string;
      tr: string;
      pos?: string;
    };

export interface EvaluateLookupWeakParams {
  result: WordLookupResult;
  bundle: LexiconBundle | null;
  contextItem?: LexiconItem;
  sentence?: string;
  turkishSentence?: string;
  wordIndex?: number;
  isRangeSelection?: boolean;
  now?: number;
}

/**
 * Sözlük popover'ında açılan bir kelimenin "Bilmediklerime ekle" seçeneğini
 * gösterip göstermeyeceğini ve hangi türde (ana sözlük kartı mı yoksa
 * cümleden eklenen özel kelime kartı mı) kaydedileceğini saf biçimde belirler.
 */
export function evaluateLookupWeakEligibility(
  params: EvaluateLookupWeakParams
): LookupWeakEligibility {
  const {
    result,
    bundle,
    contextItem,
    sentence,
    turkishSentence,
    wordIndex,
    isRangeSelection,
  } = params;

  if (isRangeSelection) {
    return { eligible: false, reason: "range-selection" };
  }
  if (!result.found || !result.tr.trim()) {
    return { eligible: false, reason: "not-found" };
  }

  const rawLemma = (result.lemma || result.surface || "").trim();
  const normalized = rawLemma.toLowerCase().replace(/’/g, "'");
  const normalizedSurface = (result.surface || "")
    .trim()
    .toLowerCase()
    .replace(/’/g, "'");

  if (!normalized || normalized.length < 2) {
    return { eligible: false, reason: "invalid" };
  }

  // Sentetik otomatik bileşik/önek ayrıştırmaları ("water + front", "re- + start") kart yapma
  if (rawLemma.includes(" + ")) {
    return { eligible: false, reason: "synthetic-compound" };
  }

  // Rakam, nokta kısaltması (a.m., e.g.) veya kesmeli kısaltmalar (don't, I'm, sister's)
  if (
    /\d/.test(normalized) ||
    normalized.includes(".") ||
    normalized.includes("'")
  ) {
    return { eligible: false, reason: "function-word" };
  }

  // Özel isimler, şehir/ülke/milliyet/dil/gün/ay adları
  if (
    hasProperNounPos(result.pos) ||
    NON_STUDY_PROPER_OR_CALENDAR_WORDS.has(normalized) ||
    NON_STUDY_PROPER_OR_CALENDAR_WORDS.has(normalizedSurface)
  ) {
    return { eligible: false, reason: "proper-noun" };
  }

  // Temel işlev kelimeleri ve kapalı sınıflar (the, in, for, her, zero, wow...)
  if (
    TRIVIAL_FUNCTION_WORDS.has(normalized) ||
    TRIVIAL_FUNCTION_WORDS.has(normalizedSurface) ||
    isStrictlyClosedClassPos(result.pos)
  ) {
    return { eligible: false, reason: "function-word" };
  }

  // 1) Ana 9.528 kartlık sözlükte doğrudan veya kök/yazım varyantı eşleşmesi var mı?
  const matchedCard = bundle
    ? resolveLexiconCardForLookup(result, bundle)
    : null;

  if (matchedCard) {
    // Kullanıcı zaten bu kartın kendisini çalışıyorsa popover'da ikinci buton kalabalığı yapma
    if (contextItem && matchedCard.id === contextItem.id) {
      return { eligible: false, reason: "active-card" };
    }
    return {
      eligible: true,
      kind: "lexicon",
      targetId: matchedCard.id,
      card: matchedCard,
      headword: matchedCard.w,
      tr: matchedCard.tr,
      pos: matchedCard.p,
      track: matchedCard.t,
    };
  }

  // 2) Ana sözlükte yoksa (örn. acclaim, tragicomedy, hallway, homemade):
  // Kısaltma (GPS, CEO) veya cümle ortasında büyük harfle başlayan özel isimleri ele
  const surfaceTrimmed = result.surface.trim();
  if (/^[A-Z]{2,}$/.test(surfaceTrimmed)) {
    return { eligible: false, reason: "proper-noun" };
  }
  if (
    wordIndex !== undefined &&
    wordIndex > 0 &&
    /^\p{Lu}/u.test(surfaceTrimmed)
  ) {
    return { eligible: false, reason: "proper-noun" };
  }

  // Katalog dışı çok kelimeli parçaları özel kart olarak oluşturma
  if (normalized.includes(" ")) {
    return { eligible: false, reason: "invalid" };
  }

  const customId = buildCustomWeakWordId(normalized);
  if (contextItem && contextItem.id === customId) {
    return { eligible: false, reason: "active-card" };
  }

  const customWord: CustomWeakWord = {
    id: customId,
    w: normalized,
    tr: result.tr.trim(),
    p: result.pos?.trim() || undefined,
    ex: sentence?.trim() || undefined,
    ext: turkishSentence?.trim() || undefined,
    sourceWord: contextItem?.w,
    addedAt: params.now ?? Date.now(),
  };

  return {
    eligible: true,
    kind: "custom",
    targetId: customId,
    customWord,
    headword: customWord.w,
    tr: customWord.tr,
    pos: customWord.p,
  };
}

/**
 * Cümleden eklenen bir `CustomWeakWord` kaydını yalnızca "Bilmediklerim" (WEAK)
 * destesinde çalışılacak gerçek bir `LexiconItem` kartına dönüştürür.
 * Ana CEFR/kalıp destelerinin sayılarına asla karışmaz.
 */
export function customWeakWordToLexiconItem(word: CustomWeakWord): LexiconItem {
  return {
    id: word.id,
    t: "C2",
    c: "Cümleden eklenen",
    w: word.w,
    tr: word.tr,
    p: word.p,
    s: word.sourceWord ? `Cümleden · ${word.sourceWord}` : "Cümleden eklendi",
    ex: word.ex,
    ext: word.ext,
  };
}
