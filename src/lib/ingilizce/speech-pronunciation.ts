import type { TtsSpeechLang } from "./tts-catalog";

export type UtteranceKind =
  | "ultra-short-word"
  | "word"
  | "short-phrase"
  | "sentence";

export type SpeechDeliveryStyle = "natural" | "articulated";

export interface VitsScalePlanInput {
  baseNoiseScale: number;
  baseLengthScale: number;
  baseNoiseW: number;
  utteranceKind: UtteranceKind;
  phonemeCount: number;
  requestedRate: number;
  lang: TtsSpeechLang;
  delivery?: SpeechDeliveryStyle;
}

export interface VitsScalePlan {
  noiseScale: number;
  lengthScale: number;
  noiseW: number;
}

export interface AudioMasterOptions {
  leadSilenceMs?: number;
  tailSilenceMs?: number;
  targetRms?: number;
  maxGain?: number;
}

export interface AudioMasterResult {
  wavBuffer: ArrayBuffer;
  totalDurationMs: number;
  voicedDurationMs: number;
  leadSilenceMs: number;
  tailSilenceMs: number;
  appliedGain: number;
  peakAfter: number;
}

export interface BrowserSpeechPlan {
  text: string;
  rate: number;
  utteranceKind: UtteranceKind;
}

const TERMINAL_PUNCT_RE = /[.!?…]$/;
const SENTENCE_INTERNAL_PUNCT_RE = /[,;:]/;
const ABBREVIATION_TOKEN_RE = /^(?:[a-zA-Z]\.){2,}$/;
const VOWEL_PHONEMES = new Set([
  "a",
  "e",
  "i",
  "o",
  "u",
  "æ",
  "ɑ",
  "ɒ",
  "ɔ",
  "ɐ",
  "ə",
  "ɚ",
  "ɝ",
  "ɛ",
  "ɜ",
  "ɪ",
  "ᵻ",
  "ʊ",
  "ʌ",
]);

/**
 * Sözlükteki slash'lı, kısaltmalı veya Türkçe dilbilgisi yer tutuculu başlıkların
 * her iki çevrimdışı ses motorunda (Piper + Cihaz Sesi) doğal İngilizce olarak
 * okunması için doğrulanmış karşılıkları.
 */
const EXACT_LEXICON_SPEECH_OVERRIDES: Readonly<Record<string, string>> = {
  "a.m./a.m./am/am": "A.M.",
  "p.m./p.m./pm/pm": "P.M.",
  "mr./mr": "Mister",
  "mrs./mrs": "Missus",
  "ms./ms": "Miz",
  "doctor/dr./dr": "doctor",
  "ok/okay": "okay",
  "cafe/café": "café",
  "cybercafe/cybercafé": "cybercafé",
  "wornout/worn out/worn-out": "worn out",
  "email/e-mail/e-mail": "email",
  "yogurt/yoghurt/yoghourt": "yogurt",
  "hip hop/hip-hop/hiphop": "hip-hop",
  "check-in counter/check-in desk/check-in": "check-in counter",
  "internet/internet": "Internet",
  "t-shirt/tee-shirt": "T-shirt",
  "kind of / sort of": "Kind of, sort of",
  "might have / should have / could have": "might have, should have, could have",
  "have a shower/bath": "have a shower, or bath",
  "catch a bus/flight": "catch a bus, or flight",
  "miss a chance/opportunity": "miss a chance, or opportunity",
  "miss a flight/bus": "miss a flight, or bus",
  "spend money/time on": "spend money or time on",
  "arrive at/in": "arrive at, or in",
  "agree with / agree on": "agree with, or agree on",
  "compare with/to": "compare with, or to",
  "care about / care for": "care about, or care for",
  "want + isim vs want to + fiil": "want something, or want to do something",
  "afford + şey / afford to + fiil":
    "afford something, or afford to do something",
  "stop + -ing vs stop to + fiil": "stop doing, or stop to do",
  "remember + -ing vs remember to + fiil": "remember doing, or remember to do",
  "before/after + -ing": "before or after doing",
  "despite / in spite of + isim/-ing": "despite, or in spite of",
  "due to / because of + isim": "due to, or because of",
  "unless + olumlu fiil": "unless",
  "even though + cümle": "even though",
  "in case + cümle": "in case",
  "whether ... or": "whether, or",
  "used to vs be used to": "used to, versus, be used to",
  "although vs despite": "although, versus, despite",
  "since vs for": "since, versus, for",
  "during vs while": "during, versus, while",
};

/**
 * Tek başına okunduğunda eSpeak-ng'nin yanlış veya zayıf bağlam formuyla
 * fonemleştirdiği İngilizce kelimeler için doğrulanmış öğretmen telaffuzları.
 *
 * Örneğin:
 * - "ow" -> baskılı /ˈaːʊ/ ("cow"/"now" ile uyaklı),
 * - "apt" -> kesinlikle /ˈæpt/ veya /ˈapt/ ("apartment" değil),
 * - "Ms."/"Miz" -> /mˈɪz/ ("M-S" değil),
 * - "than" -> güçlü /ðˈæn/, "gonna" -> /ɡˈɑːnə/.
 */
const STANDALONE_ENGLISH_PHONEME_OVERRIDES: Record<
  string,
  (lang: TtsSpeechLang) => readonly string[]
> = {
  ow: () => ["ˈ", "a", "ː", "ʊ", "."],
  the: () => ["ð", "ˈ", "i", "ː", "."],
  than: (lang) =>
    lang === "en-GB" ? ["ð", "ˈ", "a", "n", "."] : ["ð", "ˈ", "æ", "n", "."],
  gonna: (lang) =>
    lang === "en-GB"
      ? ["ɡ", "ˈ", "ɒ", "n", "ə", "."]
      : ["ɡ", "ˈ", "ɑ", "ː", "n", "ə", "."],
  apt: (lang) =>
    lang === "en-GB" ? ["ˈ", "a", "p", "t", "."] : ["ˈ", "æ", "p", "t", "."],
  ms: () => ["m", "ˈ", "ɪ", "z", "."],
  "ms.": () => ["m", "ˈ", "ɪ", "z", "."],
  miz: () => ["m", "ˈ", "ɪ", "z", "."],
  "'re": (lang) =>
    lang === "en-GB" ? ["ˈ", "ɑ", "ː", "."] : ["ˈ", "ɑ", "ː", "ɹ", "."],
  "'m": () => ["ˈ", "æ", "m", "."],
  "'s": () => ["ˈ", "ɪ", "z", "."],
};

type PosCategory = "verb" | "noun" | "adj";

/**
 * Yazılışı aynı, sözcük türüne göre telaffuzu değişen (homograph) kelimeler.
 * Karttaki `partOfSpeech` (`fiil`, `isim`, `sıfat`) bilgisine göre doğru telaffuz
 * seçilir (ör. "live" fiil -> /lɪv/, "use" fiil -> /juːz/, "close" fiil -> /kloʊz/).
 */
const POS_AWARE_ENGLISH_PHONEME_OVERRIDES: Record<
  string,
  Partial<Record<PosCategory, (lang: TtsSpeechLang) => readonly string[]>>
> = {
  live: {
    verb: () => ["l", "ˈ", "ɪ", "v", "."],
    adj: () => ["l", "ˈ", "a", "ɪ", "v", "."],
  },
  use: {
    verb: () => ["j", "ˈ", "u", "ː", "z", "."],
    noun: () => ["j", "ˈ", "u", "ː", "s", "."],
  },
  close: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["k", "l", "ˈ", "ə", "ʊ", "z", "."]
        : ["k", "l", "ˈ", "o", "ʊ", "z", "."],
    adj: (lang) =>
      lang === "en-GB"
        ? ["k", "l", "ˈ", "ə", "ʊ", "s", "."]
        : ["k", "l", "ˈ", "o", "ʊ", "s", "."],
  },
  record: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["ɹ", "ɪ", "k", "ˈ", "ɔ", "ː", "d", "."]
        : ["ɹ", "ɪ", "k", "ˈ", "ɔ", "ː", "ɹ", "d", "."],
  },
  permit: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["p", "ə", "m", "ˈ", "ɪ", "t", "."]
        : ["p", "ɚ", "m", "ˈ", "ɪ", "t", "."],
  },
  console: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["k", "ə", "n", "s", "ˈ", "ə", "ʊ", "l", "."]
        : ["k", "ə", "n", "s", "ˈ", "o", "ʊ", "l", "."],
  },
  construct: {
    verb: () => ["k", "ə", "n", "s", "t", "ɹ", "ˈ", "ʌ", "k", "t", "."],
  },
  exploit: {
    verb: () => ["ɪ", "k", "s", "p", "l", "ˈ", "ɔ", "ɪ", "t", "."],
  },
  increase: {
    verb: () => ["ɪ", "ŋ", "k", "ɹ", "ˈ", "i", "ː", "s", "."],
  },
  transfer: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["t", "ɹ", "a", "n", "s", "f", "ˈ", "ɜ", "ː", "."]
        : ["t", "ɹ", "æ", "n", "s", "f", "ˈ", "ɜ", "ː", "."],
  },
  graduate: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["ɡ", "ɹ", "ˈ", "a", "d", "j", "u", "ː", "ˌ", "e", "ɪ", "t", "."]
        : ["ɡ", "ɹ", "ˈ", "æ", "d", "ʒ", "u", "ː", "ˌ", "e", "ɪ", "t", "."],
  },
  estimate: {
    verb: () => ["ˈ", "ɛ", "s", "t", "ɪ", "m", "ˌ", "e", "ɪ", "t", "."],
  },
  alternate: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["ˈ", "ɔ", "ː", "l", "t", "ə", "n", "ˌ", "e", "ɪ", "t", "."]
        : ["ˈ", "ɔ", "ː", "l", "t", "ɚ", "n", "ˌ", "e", "ɪ", "t", "."],
  },
  convict: {
    verb: () => ["k", "ə", "n", "v", "ˈ", "ɪ", "k", "t", "."],
  },
  duplicate: {
    noun: (lang) =>
      lang === "en-GB"
        ? ["d", "j", "ˈ", "u", "ː", "p", "l", "ɪ", "k", "ə", "t", "."]
        : ["d", "ˈ", "u", "ː", "p", "l", "ɪ", "k", "ə", "t", "."],
  },
  digest: {
    noun: () => ["d", "ˈ", "a", "ɪ", "d", "ʒ", "ɛ", "s", "t", "."],
  },
  refund: {
    noun: () => ["ɹ", "ˈ", "i", "ː", "f", "ʌ", "n", "d", "."],
  },
  present: {
    verb: () => ["p", "ɹ", "ɪ", "z", "ˈ", "ɛ", "n", "t", "."],
  },
  object: {
    verb: () => ["ə", "b", "d", "ʒ", "ˈ", "ɛ", "k", "t", "."],
  },
  desert: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["d", "ɪ", "z", "ˈ", "ɜ", "ː", "t", "."]
        : ["d", "ɪ", "z", "ˈ", "ɜ", "ː", "ɹ", "t", "."],
  },
  tear: {
    verb: (lang) =>
      lang === "en-GB"
        ? ["t", "ˈ", "ɛ", "ə", "."]
        : ["t", "ˈ", "ɛ", "ɹ", "."],
  },
  wind: {
    verb: () => ["w", "ˈ", "a", "ɪ", "n", "d", "."],
  },
  minute: {
    adj: (lang) =>
      lang === "en-GB"
        ? ["m", "a", "ɪ", "n", "j", "ˈ", "u", "ː", "t", "."]
        : ["m", "a", "ɪ", "n", "ˈ", "u", "ː", "t", "."],
  },
  bow: {
    verb: () => ["b", "ˈ", "a", "ʊ", "."],
  },
};

function resolvePrimaryPosCategory(partOfSpeech?: string): PosCategory | null {
  if (!partOfSpeech) return null;
  const primary = partOfSpeech.split("/")[0]?.trim().toLowerCase() ?? "";
  if (primary === "fiil" || primary === "verb") return "verb";
  // Çok türlü "isim / fiil" kartlarında (ör. refuse) yalnızca saf "isim" ise noun override uygula.
  if ((primary === "isim" || primary === "noun") && !partOfSpeech.includes("/")) {
    return "noun";
  }
  if (primary === "sıfat" || primary === "adj" || primary === "adjective") {
    return "adj";
  }
  return null;
}

function stripEdgeQuotesAndPunct(token: string): string {
  return token
    .replace(/^[\s"'“”‘’()[\]{}]+|[\s"'“”‘’()[\]{}.,!?;:…]+$/g, "")
    .trim();
}

/**
 * Sözlük başlıklarını (slash'lı US/UK çiftleri, "+ -ing", "+ fiil", "(something)",
 * "Mr./Mr", "a.m./A.M./am/AM", "whether ... or" vb.) her iki ses motorunun da
 * doğal ve hatasız okuyabileceği temiz İngilizce biçime dönüştürür.
 * Normal örnek cümlelere dokunmaz (yalnızca başlık kalıplarına uygulanır).
 */
export function prepareLexiconTextForSpeech(
  rawText: string,
  lang: TtsSpeechLang
): string {
  const clean = rawText.replace(/\s+/g, " ").trim();
  if (!clean || lang === "tr-TR") return clean;

  const exact = EXACT_LEXICON_SPEECH_OVERRIDES[clean.toLowerCase()];
  if (exact) {
    return exact;
  }

  let text = clean;

  // Dilbilgisi şablonları ve yer tutucular ("can't help + -ing", "decide to + fiil", "explain (something) to (someone)")
  const hasGrammarPattern =
    /\+\s*(?:-ing|(?:yalın\s+|olumlu\s+)?fiil|isim|şey|cümle)\b/i.test(text) ||
    /\((?:something|someone|to)\)/i.test(text);

  if (hasGrammarPattern) {
    text = text
      .replace(/\(([^()]+)\)/g, "$1")
      .replace(/\+\s*-ing\b/gi, "doing")
      .replace(/\+\s*(?:yalın|olumlu)\s+fiil\b/gi, "do something")
      .replace(/\+\s*fiil\b/gi, "do something")
      .replace(/\+\s*(?:isim|şey)\b/gi, "something")
      .replace(/\+\s*cümle\b/gi, "")
      .replace(/\bvs\.?\b/gi, ", versus,")
      .replace(/\.{3}|…/g, ", ");
  } else if (
    text.includes("/") &&
    !TERMINAL_PUNCT_RE.test(text) &&
    text.split(" ").length <= 5
  ) {
    // US / UK veya yazım varyantı çiftleri ("color/colour", "airplane/aeroplane", "driver's license/driving licence")
    const parts = text
      .split("/")
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 2) {
      text = lang === "en-GB" ? parts[1] : parts[0];
    } else if (parts.length > 2) {
      text = parts[0];
    }
  } else if (/\bvs\b/i.test(text) && !TERMINAL_PUNCT_RE.test(text) && text.split(" ").length <= 6) {
    text = text.replace(/\bvs\b/gi, ", versus,");
  }

  return text
    .replace(/\s*,\s*,\s*/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/^,\s*|\s*,\s*$/g, "")
    .trim();
}

/**
 * Metni öğretim bağlamına göre sınıflandırır: çok kısa tek kelime ("ow", "at", "go"),
 * tek kelime ("abound"), kısa kalıp ("let out") veya tam cümle.
 */
export function classifyUtterance(rawText: string): UtteranceKind {
  const clean = rawText.replace(/\s+/g, " ").trim();
  if (!clean) return "word";

  const tokens = clean.split(" ").filter(Boolean);
  if (tokens.length === 1 && ABBREVIATION_TOKEN_RE.test(tokens[0])) {
    return "ultra-short-word";
  }

  if (
    tokens.length >= 4 ||
    TERMINAL_PUNCT_RE.test(clean) ||
    SENTENCE_INTERNAL_PUNCT_RE.test(clean)
  ) {
    return "sentence";
  }

  if (tokens.length >= 2) {
    return "short-phrase";
  }

  const core = stripEdgeQuotesAndPunct(tokens[0]);
  const letters = core.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ]/g, "");
  if (letters.length > 0 && letters.length <= 3) {
    return "ultra-short-word";
  }
  return "word";
}

/**
 * eSpeak fonemleştiricisine gidecek metni hazırlar:
 * - Sözlük başlıklarındaki slash/dilbilgisi kalıplarını temiz İngilizceye çevirir.
 * - Örnek cümlelerde eSpeak'in "M-S" diye hecelediği "Ms." unvanını "Miz" yapar.
 * - Metnin sonuna ASLA yapay nokta (".") eklemez; böylece "apt" -> "apt." -> "apartment"
 *   gibi kısaltma genişletme hataları kökten engellenir. (Düşen öğretmen entonasyonu
 *   noktası fonemleştirme SONRASINDA `refinePhonemesForTeaching` içinde eklenir.)
 */
export function prepareTextForPhonemizer(
  rawText: string,
  utteranceKind: UtteranceKind,
  lang: TtsSpeechLang = "en-US"
): string {
  const clean = rawText.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  if (lang === "tr-TR") {
    return clean;
  }

  const normalized = prepareLexiconTextForSpeech(clean, lang);
  // eSpeak-ng hem cümlede hem tekil kullanımda "Ms." unvanını "M-S" olarak heceler.
  const msFixed = normalized.replace(/\bMs\.(?=\s|$|['"”’])/g, "Miz");
  if (utteranceKind === "sentence") {
    return msFixed;
  }
  return msFixed;
}

/**
 * Tek başına okunan İngilizce kelimelerde:
 * 1) Sözcük türüne göre telaffuzu değişen eşyazımlı (homograph) kelimeleri
 *    ("live" fiil -> /lɪv/, "use" fiil -> /juːz/, "close" fiil -> /kloʊz/, "record" fiil -> /rɪˈkɔːrd/...)
 *    kartın `partOfSpeech` bilgisine göre doğru fonemleştirir.
 * 2) eSpeak'in yanlış veya zayıf okuduğu özel kelimeleri ("ow", "the", "than", "gonna", "apt", "Ms.") düzeltir.
 * 3) Vurgusuz bırakılmış edat/zamir/yardımcı fiillere ("at", "of", "he", "for", "was"...)
 *    birincil sözlük vurgusu ("ˈ") kazandırır ki yutulmuş milisaniyelik ses çıkmasın.
 * 4) Tekil kelime/kısa kalıp sonuna düşen entonasyon noktası (".") ekler.
 */
export function refinePhonemesForTeaching(
  rawText: string,
  lang: TtsSpeechLang,
  rawPhonemes: readonly string[],
  utteranceKind: UtteranceKind,
  partOfSpeech?: string
): string[] {
  const clean = rawText.replace(/\s+/g, " ").trim();

  if (
    lang !== "tr-TR" &&
    (utteranceKind === "ultra-short-word" || utteranceKind === "word")
  ) {
    const lookupKey = clean
      .replace(/^[“”"()[\]{}]+|[“”"()[\]{}.,!?;:…]+$/g, "")
      .replace(/’/g, "'")
      .toLowerCase();

    const posCategory = resolvePrimaryPosCategory(partOfSpeech);
    const posEntry = posCategory
      ? POS_AWARE_ENGLISH_PHONEME_OVERRIDES[lookupKey]?.[posCategory]
      : undefined;
    if (posEntry) {
      return [...posEntry(lang)];
    }

    const override = STANDALONE_ENGLISH_PHONEME_OVERRIDES[lookupKey];
    if (override) {
      return [...override(lang)];
    }
  }

  const result = [...rawPhonemes];

  // Tek başına okunan İngilizce kelimede birincil vurgu (ˈ) hiç yoksa ekle.
  if (
    lang !== "tr-TR" &&
    (utteranceKind === "ultra-short-word" || utteranceKind === "word") &&
    !result.includes("ˈ")
  ) {
    const secondaryIdx = result.indexOf("ˌ");
    if (secondaryIdx !== -1) {
      result[secondaryIdx] = "ˈ";
    } else {
      const firstVowelIdx = result.findIndex((p) => VOWEL_PHONEMES.has(p));
      if (firstVowelIdx !== -1) {
        result.splice(firstVowelIdx, 0, "ˈ");
      }
    }
  }

  // Tekil kelime veya kısa kalıpta son düşüş entonasyonu (".") yoksa ekle.
  if (utteranceKind !== "sentence" && result.length > 0) {
    const last = result[result.length - 1];
    if (last !== "." && last !== "!" && last !== "?") {
      result.push(".");
    }
  }

  return result;
}

const PHONEME_PAUSE_PUNCT = new Set([
  ",",
  ";",
  ":",
  ".",
  "!",
  "?",
  "—",
  "–",
  "…",
]);

const PHONEME_THOUGHT_GROUP_PUNCT = new Set([",", ";", ":", "—", "–"]);
const GROUP_END_PUNCT_RE = /[,;:—–.!?…]$/;

/**
 * Ana dili İngilizce olan bir konuşmacının cümleyi ayırdığı anlam/nefes
 * öbeklerini (`Thought Groups`) her iki çevrimdışı ses motorunun (Piper VITS
 * ve Cihaz Sesi) doğal devam tonlaması + hafif nefes boşluğuyla okuyabileceği
 * temiz metne dönüştürür. Mevcut noktalama işaretlerini asla çiftlemez.
 */
export function formatThoughtGroupsForSpeech(
  breathGroups: readonly string[]
): string {
  const cleaned = breathGroups
    .map((g) => g.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (cleaned.length === 0) return "";
  if (cleaned.length === 1) return cleaned[0];

  let out = cleaned[0];
  for (let i = 1; i < cleaned.length; i += 1) {
    const next = cleaned[i];
    if (GROUP_END_PUNCT_RE.test(out) || /^[—–,.;:!?…]/.test(next)) {
      out = `${out} ${next}`;
    } else {
      out = `${out}, ${next}`;
    }
  }

  return out
    .replace(/\s*,\s*,\s*/g, ", ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Önceden anlam öbeklerine (`Thought Groups`) ayrılıp tek bütün hâlinde
 * fonemleştirilmiş İngilizce cümlede:
 * 1) Öbek içi akışı doğal bırakır; artikel ("a", "the") gibi 1–2 fonemli
 *    kısa kelimeleri robotlaştırmaz, ancak tamamen vurgusuz kalıp yutulma
 *    riski taşıyan 3+ fonemli bağlaç/edat/yardımcı fiillere yumuşak ikincil
 *    vurgu (`ˌ`) ekleyerek her kelimenin net duyulmasını sağlar.
 * 2) Öbek sınırlarındaki nefes duraklarına (`, ; : — –`) kalibre edilmiş
 *    temiz mikro-nefes boşluğu ekler; mevcut boşlukları asla üçlemez.
 */
export function applyThoughtGroupPhonemeBreaths(
  phonemes: readonly string[],
  phonemeIdMap: Readonly<Record<string, readonly number[]>>,
  lang: TtsSpeechLang
): string[] {
  if (lang === "tr-TR" || phonemes.length === 0 || !phonemeIdMap[" "]) {
    return [...phonemes];
  }

  const supportsSecondaryStress = Boolean(phonemeIdMap["ˌ"]);

  // Kelime boşluğu (" ") sınırlarından segmentlere ayırarak 3+ fonemli tamamen
  // vurgusuz sözcüklere yumuşak ikincil vurgu (ˌ) ver; 1-2 fonemli artikelleri
  // ("a", "the") doğal bağlı akışında bırak.
  const lifted: string[] = [];
  let segStart = 0;
  for (let i = 0; i <= phonemes.length; i += 1) {
    const isEnd = i === phonemes.length;
    const isSpace = !isEnd && phonemes[i] === " ";
    if (!isEnd && !isSpace) continue;

    const seg = phonemes.slice(segStart, i);
    if (seg.length > 0) {
      const corePhonemeCount = seg.filter(
        (p) => !PHONEME_PAUSE_PUNCT.has(p) && p !== "ː"
      ).length;
      if (
        supportsSecondaryStress &&
        corePhonemeCount >= 3 &&
        !seg.includes("ˈ") &&
        !seg.includes("ˌ")
      ) {
        const firstVowelIdx = seg.findIndex((p) => VOWEL_PHONEMES.has(p));
        if (firstVowelIdx !== -1) {
          const copy = [...seg];
          copy.splice(firstVowelIdx, 0, "ˌ");
          lifted.push(...copy);
        } else {
          lifted.push(...seg);
        }
      } else {
        lifted.push(...seg);
      }
    }

    if (isSpace) {
      lifted.push(" ");
    }
    segStart = i + 1;
  }

  const out: string[] = [];
  for (let i = 0; i < lifted.length; i += 1) {
    const sym = lifted[i];
    out.push(sym);

    if (PHONEME_THOUGHT_GROUP_PUNCT.has(sym) && i < lifted.length - 1) {
      if (lifted[i + 1] === " " && lifted[i + 2] === " ") {
        // Zaten çift nefes boşluğu varsa ekleme yapma.
        continue;
      }
      if (lifted[i + 1] === " ") {
        out.push(" ");
      } else {
        out.push(" ", " ");
      }
    }
  }

  return out;
}

/**
 * Özel anlam öbeği (`breathGroups`) verilmediğinde kullanılan yedek fonem
 * nefesleyici: doğal cümle ezgisini bozmadan kelime boşluklarına hafif nefes
 * ve vurgusuz işlev kelimelerine yumuşak ikincil vurgu (`ˌ`) ekler.
 */
export function applyArticulatedPhonemeBreaths(
  phonemes: readonly string[],
  phonemeIdMap: Readonly<Record<string, readonly number[]>>,
  lang: TtsSpeechLang
): string[] {
  if (lang === "tr-TR" || phonemes.length === 0 || !phonemeIdMap[" "]) {
    return [...phonemes];
  }

  const supportsSecondaryStress = Boolean(phonemeIdMap["ˌ"]);

  // Önce fonem dizisini kelime boşluğu (" ") sınırlarından segmentlere ayır.
  const segments: string[][] = [[]];
  for (const sym of phonemes) {
    if (sym === " ") {
      segments.push([]);
    } else {
      segments[segments.length - 1].push(sym);
    }
  }

  const nonEmptySegments = segments.filter((seg) => seg.length > 0);
  if (nonEmptySegments.length <= 1) {
    return [...phonemes];
  }

  // Tamamen vurgusuz kalan çok-fonemli kelimelere hafif ikincil vurgu (ˌ) ver;
  // cümlenin ana vurgularını (ˈ) koruduğu için doğal entonasyon bozulmaz.
  const liftedSegments = nonEmptySegments.map((seg) => {
    if (
      !supportsSecondaryStress ||
      seg.length < 2 ||
      seg.includes("ˈ") ||
      seg.includes("ˌ")
    ) {
      return seg;
    }
    const firstVowelIdx = seg.findIndex((p) => VOWEL_PHONEMES.has(p));
    if (firstVowelIdx === -1) {
      return seg;
    }
    const copy = [...seg];
    copy.splice(firstVowelIdx, 0, "ˌ");
    return copy;
  });

  // Kelime sınırlarına mevcut noktalama duraksamasını çiftlemeden hafif nefes ekle.
  const out: string[] = [];
  for (let i = 0; i < liftedSegments.length; i += 1) {
    const seg = liftedSegments[i];
    out.push(...seg);

    if (i < liftedSegments.length - 1) {
      const prevLast = seg[seg.length - 1];
      const nextFirst = liftedSegments[i + 1][0];
      const hasPunctBoundary =
        PHONEME_PAUSE_PUNCT.has(prevLast) || PHONEME_PAUSE_PUNCT.has(nextFirst);

      if (hasPunctBoundary) {
        out.push(" ");
      } else {
        out.push(" ", " ", " ");
      }
    }
  }

  return out;
}

/**
 * Fonem dizisini Piper VITS modelinin phoneme_id_map sözlüğüyle BOS/PAD/EOS
 * çerçeveli int64 indeks dizisine dönüştürür.
 */
export function encodePhonemesToIds(
  phonemes: readonly string[],
  phonemeIdMap: Readonly<Record<string, readonly number[]>>
): number[] {
  const bos = phonemeIdMap["^"] ?? [1];
  const pad = phonemeIdMap["_"] ?? [0];
  const eos = phonemeIdMap["$"] ?? [2];

  const ids: number[] = [...bos, ...pad];
  for (const symbol of phonemes) {
    const mapped = phonemeIdMap[symbol];
    if (!mapped || mapped.length === 0) {
      continue;
    }
    ids.push(...mapped, ...pad);
  }
  ids.push(...eos);
  return ids;
}

/**
 * VITS sinir ağının kendi süre (length_scale) ve telaffuz kararlılığı (noise_w)
 * ölçeklerini hesaplar. Böylece:
 * - Kısa kelimeler ("ow", "at", "go") hızlıca yutulmaz, öğretmen gibi tane tane okunur.
 * - Yavaş telaffuz (2. tıklama) tarayıcı zaman-germe bozulması olmadan doğrudan
 *   yapay zekâ modelinin içinden doğal olarak üretilir.
 */
export function planVitsScales(input: VitsScalePlanInput): VitsScalePlan {
  const baseLength =
    Number.isFinite(input.baseLengthScale) && input.baseLengthScale > 0
      ? input.baseLengthScale
      : 1;
  const baseNoise =
    Number.isFinite(input.baseNoiseScale) && input.baseNoiseScale > 0
      ? input.baseNoiseScale
      : 0.667;
  const baseNoiseW =
    Number.isFinite(input.baseNoiseW) && input.baseNoiseW > 0
      ? input.baseNoiseW
      : 0.8;

  const isTurkish = input.lang === "tr-TR";
  const effectiveKind: UtteranceKind =
    input.utteranceKind === "word" && input.phonemeCount <= 4
      ? "ultra-short-word"
      : input.utteranceKind;

  let citationBoost = 1;
  if (effectiveKind === "ultra-short-word") {
    citationBoost = isTurkish ? 1.22 : 1.44;
  } else if (effectiveKind === "word") {
    citationBoost = isTurkish ? 1.08 : 1.16;
  } else if (effectiveKind === "short-phrase") {
    citationBoost = isTurkish ? 1.05 : 1.1;
  }

  const clampedRate = Math.max(0.55, Math.min(1.35, input.requestedRate || 1));
  const isArticulated =
    input.delivery === "articulated" &&
    !isTurkish &&
    (effectiveKind === "sentence" || effectiveKind === "short-phrase");

  // İstenen hız 1.0'dan düşükse (ör. yavaş 0.68× veya dinleme 0.78×), modelin
  // kendi süre ölçeğini yumuşak biçimde artır; doğal üst sınırı aşma.
  let rateScale = 1;
  if (clampedRate < 0.99) {
    const slowness = (1 - clampedRate) / 0.32; // 0.68 -> 1.0, 0.78 -> 0.69, 0.86 -> 0.44
    const extraStep = isArticulated
      ? 0.36
      : effectiveKind === "ultra-short-word"
        ? 0.42
        : effectiveKind === "word"
          ? 0.42
          : effectiveKind === "short-phrase"
            ? 0.4
            : 0.4;
    rateScale = 1 + slowness * extraStep;
  } else if (clampedRate > 1.01) {
    rateScale = 1 / clampedRate;
  }

  const maxLengthScale =
    effectiveKind === "ultra-short-word" ? 1.94 : 1.72;
  const lengthScale =
    Math.round(
      Math.max(
        0.75,
        Math.min(maxLengthScale, baseLength * citationBoost * rateScale)
      ) * 100
    ) / 100;

  // Tekil kelimelerde veya nefesli-net cümle okumasında süre varyansını hafifçe
  // daraltarak yutulmayan, kararlı ve doğal öğretmen telaffuzu elde et.
  const noiseW = isArticulated
    ? Math.round(baseNoiseW * 0.82 * 1000) / 1000
    : effectiveKind === "ultra-short-word" || effectiveKind === "word"
      ? Math.round(baseNoiseW * 0.85 * 1000) / 1000
      : baseNoiseW;

  const noiseScale = isArticulated
    ? Math.round(baseNoise * 0.94 * 1000) / 1000
    : baseNoise;

  return {
    noiseScale,
    lengthScale,
    noiseW,
  };
}

const ARTICULATED_LEADING_GLUE = new Set([
  "a",
  "an",
  "the",
  "to",
  "of",
  "in",
  "on",
  "at",
  "by",
  "for",
  "with",
  "from",
  "into",
  "onto",
  "along",
  "until",
  "and",
  "but",
  "or",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "this",
  "that",
  "these",
  "those",
  "some",
  "any",
  "every",
  "each",
  "no",
]);

const ARTICULATED_BREATH_BEFORE = new Set([
  "to",
  "in",
  "on",
  "at",
  "by",
  "for",
  "of",
  "with",
  "from",
  "into",
  "onto",
  "along",
  "until",
  "before",
  "after",
  "during",
  "through",
  "across",
  "around",
  "between",
  "without",
  "because",
  "although",
  "though",
  "while",
  "whereas",
  "unless",
  "since",
  "when",
  "where",
  "and",
  "but",
  "or",
  "so",
  "yet",
  "than",
  "which",
  "who",
]);

const ARTICULATED_PREP_STARTERS = new Set([
  "of",
  "in",
  "on",
  "at",
  "by",
  "for",
  "with",
  "from",
  "into",
  "onto",
  "along",
  "until",
  "during",
  "through",
  "across",
  "around",
  "between",
  "without",
]);

function normalizeArticulatedWordKey(token: string): string {
  return token
    .replace(/^[^a-zA-Z']+|[^a-zA-Z']+$/g, "")
    .replace(/’/g, "'")
    .toLowerCase();
}

/**
 * Cihaz Sesi (Web Speech API) çoklu boşlukları yok saydığı için, "Nefesli"
 * okuma modunda İngilizce cümleyi sözdizimine saygılı 2–3 kelimelik doğal
 * nefes öbeklerine ayırır. Hiçbir zaman her kelimeden sonra robotik virgül
 * koymaz ve artikel/edatları ("the", "to", "of"...) öbek sonunda yalnız bırakmaz.
 */
export function formatArticulatedBrowserSentence(sentence: string): string {
  const clean = sentence.replace(/\s+/g, " ").trim();
  if (!clean) return "";

  // Mevcut noktalama sınırlarını (virgül, noktalı virgül, iki nokta, tire) koru.
  const parts = clean.split(/([,;:—–]\s*)/);
  const formattedParts = parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return part;
    }
    const trimmed = part.trim();
    if (!trimmed) return "";

    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length <= 2) {
      return words.join(" ");
    }

    const groups: string[][] = [];
    let current: string[] = [];

    for (let i = 0; i < words.length; i += 1) {
      const word = words[i];
      const lower = normalizeArticulatedWordKey(word);
      const remainingAfterThis = words.length - i;

      if (current.length > 0) {
        const firstLower = normalizeArticulatedWordKey(current[0]);
        const prevLower = normalizeArticulatedWordKey(
          current[current.length - 1]
        );
        const prevIsGlue = ARTICULATED_LEADING_GLUE.has(prevLower);
        const isNaturalBoundary = ARTICULATED_BREATH_BEFORE.has(lower);
        const waitingForPrepNoun =
          current.length === 2 &&
          ARTICULATED_PREP_STARTERS.has(firstLower) &&
          !isNaturalBoundary;

        const shouldBreak =
          !prevIsGlue &&
          !waitingForPrepNoun &&
          ((current.length >= 2 && isNaturalBoundary && remainingAfterThis >= 2) ||
            (current.length >= 2 &&
              remainingAfterThis >= 2 &&
              !ARTICULATED_LEADING_GLUE.has(lower)) ||
            (current.length >= 3 && remainingAfterThis >= 2));

        if (shouldBreak) {
          groups.push(current);
          current = [];
        }
      }

      current.push(word);
    }

    if (current.length > 0) {
      groups.push(current);
    }

    return groups.map((g) => g.join(" ")).join(", ");
  });

  return formattedParts
    .join("")
    .replace(/\s*,\s*,\s*/g, ", ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Cihaz Sesi (Web Speech API) için telaffuz planı üretir:
 * - Sözlük başlıklarındaki slash/dilbilgisi kalıplarını temiz İngilizceye çevirir.
 * - Kısa kısaltmaları ("'m", "'re", "'s") ve "ow" ünlemini net okunur biçime çevirir.
 * - Metnin sonuna ASLA yapay nokta (".") eklemez; böylece "apt." -> "apartment",
 *   "fig." -> "figure", "sun." -> "Sunday", "no." -> "number" gibi işletim sistemi
 *   kısaltma genişletmeleri kesin olarak önlenir.
 * - "articulated" modunda cümlelere doğal 2–3 kelimelik nefes öbekleri uygular.
 */
export function prepareBrowserSpeech(
  rawText: string,
  lang: TtsSpeechLang,
  requestedRate: number,
  delivery: SpeechDeliveryStyle = "natural",
  breathGroups?: readonly string[]
): BrowserSpeechPlan {
  const clean = rawText.replace(/\s+/g, " ").trim();
  const clampedRate = Math.max(0.5, Math.min(1.5, requestedRate || 1));

  if (lang === "tr-TR") {
    return {
      text: clean,
      rate: clampedRate,
      utteranceKind: classifyUtterance(clean),
    };
  }

  const normalized = prepareLexiconTextForSpeech(clean, lang);
  const utteranceKind = classifyUtterance(normalized);

  const hasExplicitGroups = Boolean(breathGroups && breathGroups.length > 1);
  if (
    utteranceKind === "sentence" ||
    (utteranceKind === "short-phrase" &&
      delivery === "articulated" &&
      hasExplicitGroups)
  ) {
    if (delivery === "articulated") {
      const balancedRate =
        Math.round(Math.max(0.8, Math.min(0.92, clampedRate)) * 100) / 100;
      const phrasedText = hasExplicitGroups
        ? formatThoughtGroupsForSpeech(breathGroups!)
        : formatArticulatedBrowserSentence(normalized);
      return {
        text: phrasedText,
        rate: balancedRate,
        utteranceKind,
      };
    }
    return { text: normalized, rate: clampedRate, utteranceKind };
  }

  const lowerCore = normalized
    .replace(/^[“”"()[\]{}]+|[“”"()[\]{}.,!?;:…]+$/g, "")
    .replace(/’/g, "'")
    .toLowerCase();

  let preparedText = normalized;
  if (lowerCore === "ow") {
    preparedText = "Ow!";
  } else if (lowerCore === "'m") {
    preparedText = "am";
  } else if (lowerCore === "'re") {
    preparedText = "are";
  } else if (lowerCore === "'s") {
    preparedText = "is";
  }

  let effectiveRate = clampedRate;
  if (utteranceKind === "ultra-short-word") {
    effectiveRate = clampedRate < 0.8 ? 0.58 : Math.min(clampedRate, 0.82);
  } else if (utteranceKind === "word") {
    effectiveRate = clampedRate < 0.8 ? 0.64 : Math.min(clampedRate, 0.92);
  }

  return {
    text: preparedText,
    rate: Math.round(effectiveRate * 100) / 100,
    utteranceKind,
  };
}

function encodeMonoInt16Wav(
  samples: Float32Array,
  sampleRate: number
): ArrayBuffer {
  const headerLength = 44;
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(headerLength + dataBytes);
  const view = new DataView(buffer);

  // "RIFF"
  view.setUint32(0, 0x46464952, true);
  view.setUint32(4, buffer.byteLength - 8, true);
  // "WAVE"
  view.setUint32(8, 0x45564157, true);
  // "fmt "
  view.setUint32(12, 0x20746d66, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  // "data"
  view.setUint32(36, 0x61746164, true);
  view.setUint32(40, dataBytes, true);

  let offset = headerLength;
  for (let i = 0; i < samples.length; i += 1) {
    const v = samples[i];
    const clamped = v >= 1 ? 1 : v <= -1 ? -1 : v;
    const int16 =
      clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return buffer;
}

/**
 * Sinir ağından çıkan ham Float32 PCM verisini stüdyo kalitesinde işler:
 * 1) Aşırı başlangıç/bitiş ölü sessizliğini temizler,
 * 2) Kısa kelimelerin dolgun ve net duyulması için yumuşak RMS normalizasyonu
 *    ve tanh yumuşak sınırlayıcı (soft-limiter) uygular,
 * 3) Tıklama önleyici yumuşak giriş/çıkış (fade-in/out) ekler,
 * 4) Hoparlör/Bluetooth/tarayıcı açılış gecikmesinin ilk heceyi yutmaması için
 *    başa 95 ms ve sona 175 ms temiz sessizlik yastığı ekler.
 */
export function masterPcmToWav(
  rawPcm: Float32Array,
  sampleRate: number,
  options: AudioMasterOptions = {}
): AudioMasterResult {
  const safeRate = Math.max(8000, Math.round(sampleRate || 22050));
  const leadSilenceMs = options.leadSilenceMs ?? 95;
  const tailSilenceMs = options.tailSilenceMs ?? 175;
  const targetRms = options.targetRms ?? 0.19;
  const maxGain = options.maxGain ?? 2.6;

  // 1) Etkin ses bölgesini bul (-44 dBFS eşiği)
  const silenceThreshold = 0.006;
  let firstActive = -1;
  let lastActive = -1;
  for (let i = 0; i < rawPcm.length; i += 1) {
    if (Math.abs(rawPcm[i]) >= silenceThreshold) {
      if (firstActive === -1) firstActive = i;
      lastActive = i;
    }
  }

  const preKeepSamples = Math.round((15 / 1000) * safeRate);
  const postKeepSamples = Math.round((30 / 1000) * safeRate);
  const trimStart =
    firstActive === -1 ? 0 : Math.max(0, firstActive - preKeepSamples);
  const trimEnd =
    lastActive === -1
      ? rawPcm.length
      : Math.min(rawPcm.length, lastActive + 1 + postKeepSamples);

  const voicedLen = Math.max(0, trimEnd - trimStart);

  // 2) Etkin RMS ses yüksekliğini hesapla
  let sumSq = 0;
  let activeCount = 0;
  for (let i = trimStart; i < trimEnd; i += 1) {
    const s = rawPcm[i];
    if (Math.abs(s) >= silenceThreshold) {
      sumSq += s * s;
      activeCount += 1;
    }
  }
  const rms = activeCount > 0 ? Math.sqrt(sumSq / activeCount) : 0;
  const appliedGain =
    rms > 0.002
      ? Math.max(0.75, Math.min(maxGain, targetRms / rms))
      : 1;

  // 3) Baş/son sessizlik yastığı + yumuşak sınırlayıcı + fade
  const leadSamples = Math.round((leadSilenceMs / 1000) * safeRate);
  const tailSamples = Math.round((tailSilenceMs / 1000) * safeRate);
  const output = new Float32Array(leadSamples + voicedLen + tailSamples);

  const fadeInSamples = Math.min(
    Math.round((4 / 1000) * safeRate),
    Math.floor(voicedLen / 4)
  );
  const fadeOutSamples = Math.min(
    Math.round((14 / 1000) * safeRate),
    Math.floor(voicedLen / 3)
  );

  let peakAfter = 0;
  const knee = 0.84;
  const headroom = 0.95 - knee;

  for (let i = 0; i < voicedLen; i += 1) {
    let v = rawPcm[trimStart + i] * appliedGain;

    // Yumuşak tanh sınırlayıcı (dijital kırpma olmadan dolgun ses)
    const absV = Math.abs(v);
    if (absV > knee) {
      const shaped = knee + headroom * Math.tanh((absV - knee) / headroom);
      v = v < 0 ? -shaped : shaped;
    }

    // Tıklama önleyici yumuşak giriş/çıkış
    if (fadeInSamples > 0 && i < fadeInSamples) {
      v *= i / fadeInSamples;
    }
    const distFromEnd = voicedLen - 1 - i;
    if (fadeOutSamples > 0 && distFromEnd < fadeOutSamples) {
      v *= distFromEnd / fadeOutSamples;
    }

    const finalAbs = Math.abs(v);
    if (finalAbs > peakAfter) {
      peakAfter = finalAbs;
    }
    output[leadSamples + i] = v;
  }

  const wavBuffer = encodeMonoInt16Wav(output, safeRate);
  return {
    wavBuffer,
    totalDurationMs: Math.round((output.length / safeRate) * 1000),
    voicedDurationMs: Math.round((voicedLen / safeRate) * 1000),
    leadSilenceMs,
    tailSilenceMs,
    appliedGain: Math.round(appliedGain * 100) / 100,
    peakAfter: Math.round(peakAfter * 1000) / 1000,
  };
}
