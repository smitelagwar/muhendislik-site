import { analyzeSentenceChunks, type IndexedSentenceToken } from "./phrase-chunks";
import {
  buildBidirectionalSentenceAlignment,
  normalizeTurkish,
  tokenizeTurkishSentence,
  type TurkishSentenceToken,
} from "./turkish-alignment";
import type { LexiconBundle, LexiconItem } from "./types";

export type BlockTone = "sky" | "emerald" | "violet" | "amber" | "rose" | "teal";

export const BLOCK_TONE_SEQUENCE: readonly BlockTone[] = [
  "sky",
  "emerald",
  "violet",
  "amber",
  "rose",
  "teal",
];

export type SentenceBlockRole =
  | "time"
  | "condition"
  | "contrast-reason"
  | "purpose"
  | "place"
  | "context"
  | "clause"
  | "subject-action"
  | "action"
  | "subject"
  | "complement";

export const BLOCK_ROLE_LABELS: Record<SentenceBlockRole, string> = {
  time: "Ne zaman?",
  condition: "Hangi durumda?",
  "contrast-reason": "Neden / Ama?",
  purpose: "Ne için?",
  place: "Nerede / Nereye?",
  context: "Nasıl / Neyle?",
  clause: "Ek bilgi",
  "subject-action": "Kim ne yapıyor?",
  action: "Ne oldu?",
  subject: "Kim / Ne?",
  complement: "Neyi / Kimi?",
};

export interface SentenceBlock {
  /** 0-tabanlı İngilizce okuma sırası */
  index: number;
  /** 1-tabanlı görsel numara */
  number: number;
  /** Renk tonu */
  tone: BlockTone;
  /** Kısa, anlaşılır Türkçe görev etiketi */
  role: SentenceBlockRole;
  roleLabel: string;
  /** İngilizce bloğun ham metni (noktalama dahil) */
  enText: string;
  /** Seslendirme için temizlenmiş İngilizce metin */
  speakText: string;
  /** Bu bloğa ait 0-tabanlı İngilizce kelime indeksleri */
  enWordIndices: number[];
  /** Kartın hedef kelimesini içeriyor mu */
  containsTarget: boolean;
  /** Bu bloğun Türkçe cümledeki eşleşen 0-tabanlı kelime indeksleri */
  trWordIndices: number[];
  /** Eşleşen Türkçe öbek metni (yoksa boş string) */
  trText: string;
  /** Bu İngilizce bloğun Türkçe cümledeki 1-tabanlı sırası (eşleşme yoksa null) */
  trOrderRank: number | null;
}

export interface TurkishBlockSegment {
  /** 0-tabanlı blok indeksi; hiçbir bloğa atanmayan ayraç/kelime için null */
  blockIndex: number | null;
  text: string;
  /** Bu segmentin temsil ettiği ilk Türkçe kelime indeksi (-1 ise yalnızca noktalama) */
  firstTrWordIndex: number;
}

export interface SentenceBlockAnalysis {
  englishSentence: string;
  turkishSentence: string;
  blocks: SentenceBlock[];
  /** Türkçe cümleyi blok sırasıyla kesintisiz boyamak için parçalanmış dilimler */
  turkishSegments: TurkishBlockSegment[];
  /** Türkçe okuma sırasına göre İngilizce blok numaraları (örn. [2, 1, 4, 3]) */
  turkishReadingOrder: number[];
  /** İngilizce ve Türkçe blok dizilişi birbirinden farklı (ters/devrik) ise true */
  hasInvertedOrder: boolean;
  /** En az bir bloğun Türkçe karşılığı güvenle eşleşti mi */
  hasTurkishAlignment: boolean;
}

export interface AnalyzeSentenceBlocksParams {
  englishSentence: string;
  turkishSentence: string;
  targetWord?: string;
  bundle: LexiconBundle | null;
  contextItem?: LexiconItem;
}

// ============================================================================
// Dilbilgisi ve Sözcük Sınıfı Tabloları (%100 Çevrimdışı)
// ============================================================================

const SUBORDINATING_CONJUNCTIONS = new Set([
  "when",
  "while",
  "whereas",
  "although",
  "though",
  "because",
  "since",
  "unless",
  "until",
  "till",
  "before",
  "after",
  "whenever",
  "wherever",
  "if",
  "whether",
  "once",
]);

const PRE_CONJUNCTION_MODIFIERS = new Set([
  "shortly",
  "right",
  "just",
  "soon",
  "long",
  "immediately",
  "moments",
  "even",
  "only",
  "especially",
  "particularly",
  "well",
]);

const TIME_DURATION_UNITS = new Set([
  "second",
  "seconds",
  "minute",
  "minutes",
  "hour",
  "hours",
  "day",
  "days",
  "week",
  "weeks",
  "month",
  "months",
  "year",
  "years",
  "decade",
  "decades",
  "moment",
  "moments",
]);

const TIME_QUANTITY_WORDS = new Set([
  "a",
  "an",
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
  "fifteen",
  "twenty",
  "thirty",
  "several",
  "few",
  "many",
  "couple",
  "half",
]);

const RELATIVE_OPENERS = new Set(["which", "who", "whom", "whose", "where"]);

const STRONG_COORDINATORS = new Set([
  "but",
  "yet",
  "so",
  "however",
  "therefore",
  "otherwise",
  "meanwhile",
  "instead",
]);

const PREPOSITIONS = new Set([
  "from",
  "in",
  "into",
  "inside",
  "on",
  "onto",
  "at",
  "by",
  "with",
  "without",
  "for",
  "about",
  "across",
  "against",
  "along",
  "among",
  "around",
  "behind",
  "below",
  "beneath",
  "beside",
  "between",
  "beyond",
  "despite",
  "during",
  "except",
  "near",
  "outside",
  "over",
  "through",
  "throughout",
  "toward",
  "towards",
  "under",
  "within",
  "above",
  "upon",
  "via",
]);

const TIME_PREPOSITIONS = new Set([
  "during",
  "before",
  "after",
  "until",
  "till",
  "since",
  "when",
  "while",
  "whenever",
  "once",
]);

const PLACE_PREPOSITIONS = new Set([
  "from",
  "to",
  "in",
  "into",
  "inside",
  "on",
  "onto",
  "at",
  "across",
  "along",
  "among",
  "around",
  "behind",
  "below",
  "beneath",
  "beside",
  "between",
  "beyond",
  "near",
  "outside",
  "over",
  "through",
  "throughout",
  "toward",
  "towards",
  "under",
  "above",
  "within",
]);

const CONDITION_OPENERS = new Set(["if", "unless", "whether", "provided"]);

const CONTRAST_REASON_OPENERS = new Set([
  "because",
  "although",
  "though",
  "despite",
  "whereas",
  "but",
  "yet",
  "however",
  "therefore",
  "so",
]);

const SUBJECT_PRONOUNS = new Set([
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "there",
  "everyone",
  "someone",
  "anyone",
  "nobody",
  "everybody",
  "somebody",
]);

const DETERMINERS = new Set([
  "a",
  "an",
  "the",
  "this",
  "that",
  "these",
  "those",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "some",
  "any",
  "no",
  "every",
  "each",
  "many",
  "much",
  "several",
  "few",
  "both",
  "all",
  "most",
  "another",
  "other",
  "such",
  "whose",
]);

const AUXILIARY_AND_MODAL_VERBS = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "can",
  "could",
  "will",
  "would",
  "shall",
  "should",
  "may",
  "might",
  "must",
  "cannot",
  "can't",
  "won't",
  "wouldn't",
  "couldn't",
  "shouldn't",
  "don't",
  "doesn't",
  "didn't",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
  "hasn't",
  "haven't",
  "hadn't",
  "mustn't",
]);

/**
 * Kendinden sonra gelen "to" ile tek bir yüklem bloğu oluşturan fiil ve yapılar
 * ("had to abandon", "want to leave", "offered to accompany", "used to live").
 */
const TIGHT_TO_GOVERNORS = new Set([
  "have",
  "has",
  "had",
  "need",
  "needs",
  "needed",
  "want",
  "wants",
  "wanted",
  "try",
  "tries",
  "tried",
  "used",
  "going",
  "able",
  "unable",
  "likely",
  "unlikely",
  "ready",
  "willing",
  "eager",
  "happy",
  "glad",
  "proud",
  "afraid",
  "free",
  "hard",
  "easy",
  "difficult",
  "important",
  "possible",
  "impossible",
  "necessary",
  "ought",
  "seem",
  "seems",
  "seemed",
  "appear",
  "appears",
  "appeared",
  "tend",
  "tends",
  "tended",
  "begin",
  "begins",
  "began",
  "start",
  "starts",
  "started",
  "continue",
  "continues",
  "continued",
  "decide",
  "decides",
  "decided",
  "plan",
  "plans",
  "planned",
  "hope",
  "hopes",
  "hoped",
  "expect",
  "expects",
  "expected",
  "promise",
  "promises",
  "promised",
  "agree",
  "agrees",
  "agreed",
  "refuse",
  "refuses",
  "refused",
  "offer",
  "offers",
  "offered",
  "manage",
  "manages",
  "managed",
  "fail",
  "fails",
  "failed",
  "learn",
  "learns",
  "learned",
  "learnt",
  "forget",
  "forgets",
  "forgot",
  "remember",
  "remembers",
  "remembered",
  "prefer",
  "prefers",
  "preferred",
  "love",
  "loves",
  "loved",
  "like",
  "likes",
  "liked",
  "hate",
  "hates",
  "hated",
  "choose",
  "chooses",
  "chose",
  "help",
  "helps",
  "helped",
  "ask",
  "asks",
  "asked",
  "tell",
  "tells",
  "told",
  "allow",
  "allows",
  "allowed",
  "adapt",
  "adapts",
  "adapted",
  "belong",
  "belongs",
  "belonged",
  "listen",
  "listens",
  "listened",
  "refer",
  "refers",
  "referred",
  "respond",
  "responds",
  "responded",
  "reply",
  "replies",
  "replied",
  "lead",
  "leads",
  "led",
  "contribute",
  "contributes",
  "contributed",
  "stick",
  "sticks",
  "stuck",
  "look",
  "looks",
  "looked",
  "pay",
  "pays",
  "paid",
  "close",
  "closer",
  "next",
  "similar",
  "due",
  "thanks",
  "according",
  "prior",
  "down",
  "up",
]);

const COMMON_FINITE_VERBS = new Set([
  "open",
  "opens",
  "opened",
  "close",
  "closes",
  "closed",
  "make",
  "makes",
  "made",
  "take",
  "takes",
  "took",
  "give",
  "gives",
  "gave",
  "get",
  "gets",
  "got",
  "go",
  "goes",
  "went",
  "come",
  "comes",
  "came",
  "see",
  "sees",
  "saw",
  "know",
  "knows",
  "knew",
  "think",
  "thinks",
  "thought",
  "find",
  "finds",
  "found",
  "keep",
  "keeps",
  "kept",
  "leave",
  "leaves",
  "left",
  "bring",
  "brings",
  "brought",
  "build",
  "builds",
  "built",
  "send",
  "sends",
  "sent",
  "spend",
  "spends",
  "spent",
  "feel",
  "feels",
  "felt",
  "hold",
  "holds",
  "held",
  "run",
  "runs",
  "ran",
  "set",
  "sets",
  "put",
  "puts",
  "show",
  "shows",
  "showed",
  "turn",
  "turns",
  "turned",
  "start",
  "starts",
  "started",
  "become",
  "becomes",
  "became",
  "demand",
  "demands",
  "demanded",
  "require",
  "requires",
  "required",
  "offer",
  "offers",
  "offered",
  "vote",
  "votes",
  "voted",
  "love",
  "loves",
  "loved",
  "absorb",
  "absorbs",
  "absorbed",
  "acquire",
  "acquires",
  "acquired",
  "cover",
  "covers",
  "covered",
  "stain",
  "stains",
  "stained",
  "clean",
  "cleans",
  "cleaned",
  "hear",
  "hears",
  "heard",
  "read",
  "reads",
  "write",
  "writes",
  "wrote",
  "work",
  "works",
  "worked",
  "play",
  "plays",
  "played",
  "use",
  "uses",
  "used",
  "call",
  "calls",
  "called",
  "ask",
  "asks",
  "asked",
  "say",
  "says",
  "said",
  "tell",
  "tells",
  "told",
  "move",
  "moves",
  "moved",
  "live",
  "lives",
  "lived",
  "believe",
  "believes",
  "believed",
  "create",
  "creates",
  "created",
  "change",
  "changes",
  "changed",
  "follow",
  "follows",
  "followed",
  "provide",
  "provides",
  "provided",
  "include",
  "includes",
  "included",
  "allow",
  "allows",
  "allowed",
  "cause",
  "causes",
  "caused",
  "help",
  "helps",
  "helped",
  "grow",
  "grows",
  "grew",
  "fall",
  "falls",
  "fell",
  "rise",
  "rises",
  "rose",
  "win",
  "wins",
  "won",
  "lose",
  "loses",
  "lost",
  "pay",
  "pays",
  "paid",
  "meet",
  "meets",
  "met",
  "buy",
  "buys",
  "bought",
  "sell",
  "sells",
  "sold",
  "speak",
  "speaks",
  "spoke",
  "learn",
  "learns",
  "learned",
  "watch",
  "watches",
  "watched",
  "listen",
  "listens",
  "listened",
  "wait",
  "waits",
  "waited",
  "stop",
  "stops",
  "stopped",
  "reach",
  "reaches",
  "reached",
  "remain",
  "remains",
  "remained",
  "suggest",
  "suggests",
  "suggested",
  "explain",
  "explains",
  "explained",
  "report",
  "reports",
  "reported",
  "support",
  "supports",
  "supported",
  "reduce",
  "reduces",
  "reduced",
  "increase",
  "increases",
  "increased",
  "improve",
  "improves",
  "improved",
  "protect",
  "protects",
  "protected",
  "prevent",
  "prevents",
  "prevented",
  "avoid",
  "avoids",
  "avoided",
  "enjoy",
  "enjoys",
  "enjoyed",
  "prefer",
  "prefers",
  "preferred",
]);

const PRE_VERB_ADVERBS = new Set([
  "quickly",
  "slowly",
  "always",
  "never",
  "often",
  "usually",
  "rarely",
  "seldom",
  "already",
  "still",
  "just",
  "also",
  "even",
  "only",
  "really",
  "actually",
  "finally",
  "suddenly",
  "gradually",
  "carefully",
  "easily",
  "clearly",
  "strongly",
  "briefly",
  "quietly",
  "directly",
  "frequently",
  "immediately",
  "eventually",
  "frequently",
  "constantly",
  "rapidly",
  "steadily",
  "simply",
  "merely",
  "barely",
  "hardly",
  "nearly",
  "almost",
  "completely",
  "fully",
  "partly",
  "acoustically",
  "financially",
  "politically",
  "socially",
  "culturally",
  "economically",
]);

const TURKISH_RIGHT_ATTACH_MODIFIERS = new Set([
  "bir",
  "bu",
  "şu",
  "o",
  "her",
  "tüm",
  "bütün",
  "pek",
  "çok",
  "daha",
  "en",
  "hiç",
  "kendi",
  "bazı",
  "birkaç",
  "birçok",
  "diğer",
  "başka",
  "aynı",
  "yeni",
  "eski",
  "son",
  "ilk",
  "tek",
  "iki",
  "üç",
  "dört",
  "beş",
  "on",
  "sadece",
  "yalnızca",
  "tam",
  "oldukça",
  "son",
  "derece",
  "şaşırtıcı",
  "derecede",
  "eğer",
  "ancak",
  "fakat",
  "ama",
  "çünkü",
  "oysa",
]);

const TURKISH_LEFT_ATTACH_POSTPOSITIONS = new Set([
  "için",
  "ile",
  "kadar",
  "gibi",
  "göre",
  "sonra",
  "önce",
  "rağmen",
  "karşın",
  "boyunca",
  "sırasında",
  "esnasında",
  "içinde",
  "içerisinde",
  "içine",
  "üzerinde",
  "üzerine",
  "üstünde",
  "altında",
  "arasında",
  "etrafında",
  "yakınında",
  "yanında",
  "arkasında",
  "karşısında",
  "doğru",
  "karşı",
  "beri",
  "itibaren",
  "dek",
  "olmadan",
  "olmaksızın",
  "zorunda",
  "kaldı",
  "kalıyor",
  "kalacak",
  "etti",
  "ediyor",
  "eder",
  "edecek",
  "etmek",
  "etmeyi",
  "etmeye",
  "oldu",
  "oluyor",
  "olur",
  "olacak",
  "olmak",
  "olduktan",
  "olduğundan",
  "haline",
  "geldi",
  "geliyor",
  "gelir",
  "değil",
  "yok",
  "yoktur",
  "yoktu",
  "var",
  "vardır",
  "vardı",
  "mı",
  "mi",
  "mu",
  "mü",
  "da",
  "de",
  "ki",
  "bile",
  "üzere",
  "yüzünden",
  "nedeniyle",
  "dolayı",
  "sayesinde",
  "aracılığıyla",
  "hakkında",
  "konusunda",
  "açısından",
  "açıdan",
  "süre",
  "zaman",
]);

const MIN_WORDS_FOR_XRAY = 6;
const BLOCK_CACHE_LIMIT = 96;
const blockAnalysisCache = new WeakMap<
  LexiconBundle,
  Map<string, SentenceBlockAnalysis>
>();
const fallbackBlockCache = new Map<string, SentenceBlockAnalysis>();

// ============================================================================
// Hızlı Uygunluk Kontrolü & Sözlük Tabanlı Fiil Tanıyıcı
// ============================================================================

const verbSetByBundle = new WeakMap<LexiconBundle, Set<string>>();

function getBundleVerbSet(bundle: LexiconBundle | null): Set<string> | null {
  if (!bundle) return null;
  let cached = verbSetByBundle.get(bundle);
  if (cached) return cached;

  cached = new Set<string>();
  for (const item of bundle.items) {
    const pos = (item.p ?? "").toLowerCase();
    if (!pos.includes("fiil")) continue;
    const raw = item.w.toLowerCase().trim();
    if (raw.includes(" ") || raw.includes("/")) continue;
    cached.add(raw);
  }
  verbSetByBundle.set(bundle, cached);
  return cached;
}

function normalizeEn(raw: string): string {
  return raw.toLowerCase().replace(/’/g, "'").trim();
}

function isLikelyVerbWord(
  rawWord: string,
  bundleVerbs: Set<string> | null
): boolean {
  const lower = normalizeEn(rawWord);
  if (!lower) return false;
  if (AUXILIARY_AND_MODAL_VERBS.has(lower)) return true;
  if (COMMON_FINITE_VERBS.has(lower)) return true;
  if (
    DETERMINERS.has(lower) ||
    PREPOSITIONS.has(lower) ||
    SUBORDINATING_CONJUNCTIONS.has(lower) ||
    SUBJECT_PRONOUNS.has(lower) ||
    STRONG_COORDINATORS.has(lower) ||
    lower === "to" ||
    lower === "of" ||
    lower === "and" ||
    lower === "or"
  ) {
    return false;
  }

  if (bundleVerbs) {
    if (bundleVerbs.has(lower)) return true;
    if (lower.endsWith("ed") && lower.length > 4) {
      const stem1 = lower.slice(0, -2);
      const stem2 = lower.slice(0, -1);
      if (bundleVerbs.has(stem1) || bundleVerbs.has(stem2)) return true;
      if (lower.endsWith("ied") && bundleVerbs.has(`${lower.slice(0, -3)}y`)) {
        return true;
      }
    }
    if (lower.endsWith("s") && !lower.endsWith("ss") && lower.length > 3) {
      const stem1 = lower.slice(0, -1);
      const stem2 = lower.endsWith("es") ? lower.slice(0, -2) : "";
      if (
        bundleVerbs.has(stem1) ||
        (stem2 && bundleVerbs.has(stem2)) ||
        (lower.endsWith("ies") && bundleVerbs.has(`${lower.slice(0, -3)}y`))
      ) {
        return true;
      }
    }
    if (lower.endsWith("ing") && lower.length > 5) {
      const stem1 = lower.slice(0, -3);
      if (bundleVerbs.has(stem1) || bundleVerbs.has(`${stem1}e`)) return true;
    }
  }

  return false;
}

/**
 * Bir cümlenin Blok Röntgeni için anlamlı uzunlukta olup olmadığını hızlıca kontrol eder.
 */
export function canAnalyzeSentenceBlocks(
  englishSentence: string | undefined,
  turkishSentence?: string | undefined
): boolean {
  if (!englishSentence) return false;
  const trimmed = englishSentence.trim();
  if (trimmed.length < 24) return false;
  const wordMatches = trimmed.match(/[A-Za-z][A-Za-z'’-]*|[0-9]+/g);
  if (!wordMatches || wordMatches.length < MIN_WORDS_FOR_XRAY) return false;
  if (turkishSentence !== undefined && turkishSentence.trim().length === 0) {
    return false;
  }
  return true;
}

// ============================================================================
// Aşama 1: İngilizce Cümleyi Anlam Bloklarına Bölme
// ============================================================================

interface WordSlot {
  wordIndex: number;
  tokenIndex: number;
  text: string;
  lower: string;
  chunkId?: string;
  isHighlighted: boolean;
  /** Bu kelimeden hemen sonra virgül/noktalı virgül/tire gibi durak işareti var mı */
  followedByPunctuation: "" | "," | ";" | ":" | "dash";
}

function extractWordSlots(tokens: readonly IndexedSentenceToken[]): WordSlot[] {
  const slots: WordSlot[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok.isWord) continue;

    // Sonraki kelimeye kadar olan ayraçlarda durak işareti ara
    let punct: WordSlot["followedByPunctuation"] = "";
    for (let j = i + 1; j < tokens.length; j += 1) {
      if (tokens[j].isWord) break;
      const sep = tokens[j].text;
      if (sep.includes(";")) {
        punct = ";";
        break;
      }
      if (sep.includes(":")) {
        punct = ":";
        break;
      }
      if (sep.includes("—") || sep.includes("–")) {
        punct = "dash";
        break;
      }
      if (sep.includes(",")) {
        punct = ",";
        break;
      }
    }

    slots.push({
      wordIndex: tok.wordIndex,
      tokenIndex: i,
      text: tok.text,
      lower: normalizeEn(tok.text),
      chunkId: tok.chunkId,
      isHighlighted: tok.isHighlighted,
      followedByPunctuation: punct,
    });
  }
  return slots;
}

interface CandidateSplit {
  /** Bölünme noktası: slots[index] yeni bloğun ilk kelimesi olur */
  index: number;
  score: number;
  kind:
    | "punct"
    | "subord"
    | "relative"
    | "coord"
    | "prep"
    | "infinitive"
    | "verb-obj"
    | "subj-verb";
}

function buildAtomicSpanMap(
  slots: readonly WordSlot[],
  chunks: ReadonlyMap<string, { wordIndices: number[]; isSeparable: boolean }>,
  tokens: readonly IndexedSentenceToken[]
): Set<number> {
  /** İçinden bölünmemesi gereken sınır indeksleri (splitIndex) */
  const forbiddenSplits = new Set<number>();

  // 1) Çok kelimeli kalıpların bitişik parçaları bölünmez
  for (const chunk of chunks.values()) {
    if (chunk.wordIndices.length < 2) continue;
    if (chunk.isSeparable) continue;
    const minWi = Math.min(...chunk.wordIndices);
    const maxWi = Math.max(...chunk.wordIndices);
    for (let wi = minWi + 1; wi <= maxWi; wi += 1) {
      forbiddenSplits.add(wi);
    }
  }

  // 2) Zarflı bağlaç öbekleri, tireli/eğik çizgili bileşikler ve sayı aralıkları bölünmez
  for (let i = 1; i < slots.length; i += 1) {
    const betweenText = tokens
      .slice(slots[i - 1].tokenIndex + 1, slots[i].tokenIndex)
      .map((t) => t.text)
      .join("");
    if (
      betweenText === "-" ||
      betweenText === "/" ||
      /\d/.test(betweenText)
    ) {
      forbiddenSplits.add(i);
    }

    const prev = slots[i - 1].lower;
    const curr = slots[i].lower;
    const prev2 = i >= 2 ? slots[i - 2].lower : "";
    if (
      PRE_CONJUNCTION_MODIFIERS.has(prev) &&
      (SUBORDINATING_CONJUNCTIONS.has(curr) ||
        PREPOSITIONS.has(curr) ||
        curr === "as" ||
        curr === "to")
    ) {
      forbiddenSplits.add(i);
    }
    // "ten minutes before", "two hours after", "a few days before" zaman ölçüsü bağlaçtan kopmaz
    if (
      (curr === "before" || curr === "after" || curr === "until" || curr === "since") &&
      TIME_DURATION_UNITS.has(prev)
    ) {
      forbiddenSplits.add(i);
      if (
        i >= 2 &&
        (TIME_QUANTITY_WORDS.has(prev2) || /^\d+$/.test(prev2))
      ) {
        forbiddenSplits.add(i - 1);
      }
    }
    if (
      (prev === "so" && curr === "that") ||
      (prev === "in" && curr === "order") ||
      (prev === "order" && curr === "to") ||
      (prev === "as" && curr === "soon") ||
      (prev === "soon" && curr === "as") ||
      (prev === "due" && curr === "to") ||
      (prev === "according" && curr === "to") ||
      (prev === "instead" && curr === "of") ||
      (prev === "because" && curr === "of") ||
      (prev === "in" && curr === "spite") ||
      (prev === "spite" && curr === "of") ||
      (prev === "in" && curr === "front") ||
      (prev === "front" && curr === "of") ||
      (prev === "out" && curr === "of") ||
      (prev === "away" && curr === "from") ||
      (prev === "apart" && curr === "from") ||
      (prev === "next" && curr === "to") ||
      (prev === "prior" && curr === "to") ||
      (prev === "thanks" && curr === "to") ||
      (prev === "as" && curr === "well") ||
      (prev === "well" && curr === "as") ||
      (prev === "at" && curr === "least") ||
      (prev === "rather" && curr === "than") ||
      (prev === "more" && curr === "than") ||
      (prev === "less" && curr === "than") ||
      (prev === "down" && curr === "to") ||
      (prev === "up" && curr === "to")
    ) {
      forbiddenSplits.add(i);
    }

    // Determiner veya iyelik zamirinden hemen sonra bölünmez ("the | renovated", "her | retirement")
    if (DETERMINERS.has(prev)) {
      forbiddenSplits.add(i);
    }
    // Yardımcı fiil / modal ile asıl fiil veya zarfı bölünmez ("had | to", "can | quickly", "is | acoustically")
    if (AUXILIARY_AND_MODAL_VERBS.has(prev)) {
      forbiddenSplits.add(i);
    }
    // "not" yardımcı fiilden kopmaz
    if (curr === "not" || curr === "n't") {
      forbiddenSplits.add(i);
    }
    // Sıkı "to" yöneten fiil/sıfatlardan sonra "to" bölünmez ("had to", "offered to", "adapt to")
    if (curr === "to" && TIGHT_TO_GOVERNORS.has(prev)) {
      forbiddenSplits.add(i);
    }
    // "to + fiil" mastar yapısı kendi içinden bölünmez
    if (prev === "to") {
      forbiddenSplits.add(i);
    }
    // Edat kendi nesnesinden bölünmez ("from | civil", "in | the")
    if (PREPOSITIONS.has(prev) || prev === "of") {
      forbiddenSplits.add(i);
    }
    // Bağlaç kendi yan cümlesinden bölünmez ("when | thick", "if | you")
    if (SUBORDINATING_CONJUNCTIONS.has(prev) || RELATIVE_OPENERS.has(prev)) {
      forbiddenSplits.add(i);
    }
  }

  return forbiddenSplits;
}

function collectCandidateSplits(
  slots: readonly WordSlot[],
  forbidden: ReadonlySet<number>,
  bundleVerbs: Set<string> | null
): CandidateSplit[] {
  const candidates = new Map<number, CandidateSplit>();
  const n = slots.length;

  const push = (index: number, score: number, kind: CandidateSplit["kind"]) => {
    if (index <= 1 || index >= n - 1) return;
    if (forbidden.has(index)) return;
    const prev = candidates.get(index);
    if (!prev || score > prev.score) {
      candidates.set(index, { index, score, kind });
    }
  };

  for (let i = 1; i < n; i += 1) {
    const prev = slots[i - 1];
    const curr = slots[i];
    const next = i + 1 < n ? slots[i + 1] : null;

    // 1) Güçlü noktalama sınırları (, ; : —)
    if (prev.followedByPunctuation) {
      const isSimpleListComma =
        prev.followedByPunctuation === "," &&
        (curr.lower === "and" || curr.lower === "or") &&
        n - i <= 2;
      if (!isSimpleListComma && i >= 2 && n - i >= 2) {
        push(i, prev.followedByPunctuation === "," ? 98 : 100, "punct");
      }
    }

    // 2) Yan cümle açıcı bağlaçlar (öncesinde zarf veya "ten minutes" gibi süre ölçüsü varsa onun önünden böl!)
    if (SUBORDINATING_CONJUNCTIONS.has(curr.lower)) {
      let openerStart = i;
      if (i >= 2 && PRE_CONJUNCTION_MODIFIERS.has(prev.lower)) {
        openerStart = i - 1;
      } else if (
        (curr.lower === "before" || curr.lower === "after" || curr.lower === "until") &&
        TIME_DURATION_UNITS.has(prev.lower)
      ) {
        openerStart = i - 1;
        if (
          i >= 2 &&
          (TIME_QUANTITY_WORDS.has(slots[i - 2].lower) || /^\d+$/.test(slots[i - 2].lower))
        ) {
          openerStart = i - 2;
          if (i >= 3 && (slots[i - 3].lower === "a" || slots[i - 3].lower === "an")) {
            openerStart = i - 3;
          }
        }
      }
      if (openerStart >= 2 && n - openerStart >= 2) {
        push(openerStart, 92, "subord");
      }
    }

    // "so that", "in order to", "as soon as" çok kelimeli bağlaç açıcıları
    if (
      (curr.lower === "so" && next?.lower === "that") ||
      (curr.lower === "in" && next?.lower === "order") ||
      (curr.lower === "as" && next?.lower === "soon")
    ) {
      push(i, 92, "subord");
    }

    // 3) İlgi cümleciği açıcıları (which / who / whose / where / that)
    if (RELATIVE_OPENERS.has(curr.lower)) {
      push(i, 85, "relative");
    } else if (
      curr.lower === "that" &&
      i >= 3 &&
      n - i >= 3 &&
      !isLikelyVerbWord(prev.lower, bundleVerbs) &&
      next &&
      (SUBJECT_PRONOUNS.has(next.lower) ||
        AUXILIARY_AND_MODAL_VERBS.has(next.lower) ||
        isLikelyVerbWord(next.lower, bundleVerbs) ||
        DETERMINERS.has(next.lower))
    ) {
      push(i, 80, "relative");
    }

    // 4) Güçlü koordinatör bağlaçlar (but, yet, however, therefore, so)
    if (STRONG_COORDINATORS.has(curr.lower) && curr.lower !== "so") {
      push(i, 84, "coord");
    } else if (curr.lower === "so" && next && SUBJECT_PRONOUNS.has(next.lower)) {
      push(i, 84, "coord");
    } else if (
      (curr.lower === "and" || curr.lower === "or") &&
      i >= 3 &&
      n - i >= 3 &&
      next &&
      (SUBJECT_PRONOUNS.has(next.lower) ||
        AUXILIARY_AND_MODAL_VERBS.has(next.lower) ||
        (isLikelyVerbWord(next.lower, bundleVerbs) &&
          !DETERMINERS.has(prev.lower)))
    ) {
      push(i, 76, "coord");
    }

    // 5) Edat öbekleri (from, in, on, inside, with, without, by, for, across, during...)
    // + çok kelimeli edat öbeklerinin başı ("down to", "up to", "out of", "due to", "instead of", "because of", "in front of")
    if (PREPOSITIONS.has(curr.lower)) {
      const openerStart =
        i >= 2 && PRE_CONJUNCTION_MODIFIERS.has(prev.lower) ? i - 1 : i;
      if (openerStart >= 2 && n - openerStart >= 2) {
        push(openerStart, 74, "prep");
      }
    } else if (
      next &&
      ((curr.lower === "down" && next.lower === "to") ||
        (curr.lower === "up" && next.lower === "to") ||
        (curr.lower === "out" && next.lower === "of") ||
        (curr.lower === "away" && next.lower === "from") ||
        (curr.lower === "apart" && next.lower === "from") ||
        (curr.lower === "due" && next.lower === "to") ||
        (curr.lower === "thanks" && next.lower === "to") ||
        (curr.lower === "instead" && next.lower === "of") ||
        (curr.lower === "according" && next.lower === "to") ||
        (curr.lower === "prior" && next.lower === "to"))
    ) {
      push(i, 74, "prep");
    }

    // "to + ..." — amaç mastarı ("to abolish...", "to acknowledge...") veya yön edatı ("to the upper balcony")
    if (curr.lower === "to" && !TIGHT_TO_GOVERNORS.has(prev.lower)) {
      if (next && (DETERMINERS.has(next.lower) || isLikelyVerbWord(next.lower, bundleVerbs))) {
        push(i, 73, next && DETERMINERS.has(next.lower) ? "prep" : "infinitive");
      }
    }

    // "of" edatı — yalnızca her iki taraf da dolgun bir isim öbeği olduğunda böl
    // (örn. "have become the centerpiece | of many contemporary stage productions")
    if (curr.lower === "of" && i >= 4 && n - i >= 3) {
      push(i, 66, "prep");
    }

    // 6) Yüklem | Uzun Nesne sınırı ("she opened | a community woodworking studio", "Photographers love exploring | the abandoned stone lighthouse")
    if (
      DETERMINERS.has(curr.lower) &&
      i >= 2 &&
      n - i >= 3 &&
      isLikelyVerbWord(prev.lower, bundleVerbs) &&
      !AUXILIARY_AND_MODAL_VERBS.has(prev.lower)
    ) {
      push(i, 62, "verb-obj");
    }

    // 7) Özne | Yüklem sınırı ("The renovated theater | is acoustically balanced", "Aerial acrobatics | have become...")
    if (
      i >= 2 &&
      n - i >= 3 &&
      !SUBJECT_PRONOUNS.has(prev.lower) &&
      !PREPOSITIONS.has(prev.lower) &&
      !DETERMINERS.has(prev.lower) &&
      !SUBORDINATING_CONJUNCTIONS.has(prev.lower) &&
      !PRE_VERB_ADVERBS.has(prev.lower) &&
      !isLikelyVerbWord(prev.lower, bundleVerbs)
    ) {
      const startsVerbPhrase =
        AUXILIARY_AND_MODAL_VERBS.has(curr.lower) ||
        (PRE_VERB_ADVERBS.has(curr.lower) &&
          next !== null &&
          isLikelyVerbWord(next.lower, bundleVerbs)) ||
        isLikelyVerbWord(curr.lower, bundleVerbs);

      if (startsVerbPhrase) {
        push(i, 58, "subj-verb");
      }
    }
  }

  return Array.from(candidates.values()).sort((a, b) => a.index - b.index);
}

/**
 * Aday bölme noktalarını kullanarak her bloğun tek nefeste okunabilir (2–5 kelime),
 * dengeli ve dilsel olarak bütün olmasını sağlayan bölümleyici.
 */
function selectBalancedSplits(
  wordCount: number,
  candidates: readonly CandidateSplit[]
): number[] {
  if (candidates.length === 0) return [];

  // Hedef blok sayısı: 6-8 kelime -> 2 blok, 9-12 -> 3 blok, 13-17 -> 4 blok, 18+ -> 5-6 blok
  const maxBlocks = Math.min(6, Math.max(2, Math.round(wordCount / 3.4)));

  const chosen: number[] = [];

  // 1) Yüksek öncelikli doğal sınırlar (noktalama, bağlaç, ilgi cümlesi, güçlü edat)
  const sortedByScore = [...candidates].sort((a, b) => b.score - a.score);

  const canInsert = (idx: number, minSpan: number): boolean => {
    const boundaries = [0, ...chosen, wordCount].sort((a, b) => a - b);
    for (let b = 0; b < boundaries.length - 1; b += 1) {
      const start = boundaries[b];
      const end = boundaries[b + 1];
      if (idx > start && idx < end) {
        return idx - start >= minSpan && end - idx >= minSpan;
      }
    }
    return false;
  };

  // İlk geçiş: güçlü yapısal sınırlar (score >= 72)
  for (const cand of sortedByScore) {
    if (chosen.length + 1 >= maxBlocks) break;
    if (cand.score < 72) break;
    if (canInsert(cand.index, 2)) {
      chosen.push(cand.index);
    }
  }

  // İkinci geçiş: hâlâ 6+ kelimelik uzun blok varsa ikincil sınırlarla (of / verb-obj / subj-verb) böl;
  // ayrıca 5 kelimelik "Özne + Eylem" bloklarında net bir Özne | Eylem sınırı varsa ayır
  // (Türkçede özne başta, yüklem sonda yer aldığı için araya giren yer/zaman bloğu "…" kırılması yaratmasın).
  for (let pass = 0; pass < 3; pass += 1) {
    if (chosen.length + 1 >= maxBlocks) break;
    const boundaries = [0, ...chosen, wordCount].sort((a, b) => a - b);
    let longestSpan = { start: 0, end: wordCount, len: 0 };
    for (let b = 0; b < boundaries.length - 1; b += 1) {
      const len = boundaries[b + 1] - boundaries[b];
      if (len > longestSpan.len) {
        longestSpan = { start: boundaries[b], end: boundaries[b + 1], len };
      }
    }
    const allowFiveWordSubjVerb = chosen.length <= 1;
    if (longestSpan.len < (allowFiveWordSubjVerb ? 5 : 6)) break;

    const mid = (longestSpan.start + longestSpan.end) / 2;
    const inner = candidates
      .filter(
        (c) =>
          c.index >= longestSpan.start + 2 &&
          c.index <= longestSpan.end - 2 &&
          (longestSpan.len >= 6 ||
            (allowFiveWordSubjVerb && c.kind === "subj-verb"))
      )
      .sort((a, b) => {
        const balanceA = a.score - Math.abs(a.index - mid) * 2.5;
        const balanceB = b.score - Math.abs(b.index - mid) * 2.5;
        return balanceB - balanceA;
      });

    if (inner.length === 0) break;
    chosen.push(inner[0].index);
  }

  // Son güvenlik: uzun (8+ kelimelik) bir cümlede hiç sınır seçilemediyse en yüksek adaydan 1 kez böl
  if (chosen.length === 0 && wordCount >= 7 && sortedByScore.length > 0) {
    const best = sortedByScore.find((c) => canInsert(c.index, 2));
    if (best) chosen.push(best.index);
  }

  return chosen.sort((a, b) => a - b);
}

function classifyBlockRole(
  blockSlots: readonly WordSlot[],
  blockIndex: number,
  bundleVerbs: Set<string> | null
): SentenceBlockRole {
  if (blockSlots.length === 0) return "complement";

  const first = blockSlots[0].lower;
  const second = blockSlots[1]?.lower ?? "";

  if (
    TIME_PREPOSITIONS.has(first) ||
    (PRE_CONJUNCTION_MODIFIERS.has(first) && TIME_PREPOSITIONS.has(second)) ||
    (first === "as" && second === "soon") ||
    ((TIME_QUANTITY_WORDS.has(first) || /^\d+$/.test(first)) &&
      blockSlots.some((s, idx) => idx >= 1 && idx <= 3 && TIME_PREPOSITIONS.has(s.lower)))
  ) {
    return "time";
  }

  if (
    CONDITION_OPENERS.has(first) ||
    (PRE_CONJUNCTION_MODIFIERS.has(first) && CONDITION_OPENERS.has(second))
  ) {
    return "condition";
  }

  if (
    CONTRAST_REASON_OPENERS.has(first) ||
    (PRE_CONJUNCTION_MODIFIERS.has(first) &&
      CONTRAST_REASON_OPENERS.has(second))
  ) {
    return "contrast-reason";
  }

  if (
    (first === "to" && second && isLikelyVerbWord(second, bundleVerbs)) ||
    (first === "in" && second === "order") ||
    (first === "so" && second === "that")
  ) {
    return "purpose";
  }

  if (RELATIVE_OPENERS.has(first) || first === "that") {
    return "clause";
  }

  if (
    PLACE_PREPOSITIONS.has(first) ||
    (PRE_CONJUNCTION_MODIFIERS.has(first) && PLACE_PREPOSITIONS.has(second))
  ) {
    return "place";
  }

  if (PREPOSITIONS.has(first) || first === "of") {
    return "context";
  }

  // Determiner ile başlayan isim öbeklerindeki "-ed/-ing" sıfat ortaçlarını ("the abandoned lighthouse", "an automated email")
  // sonlu fiil sayma! Gerçek yüklem ya yardımcı/modal fiil ya da isim öbeği dışındaki çekimli fiildir.
  const startsWithDet = DETERMINERS.has(first);
  const hasFiniteVerb = blockSlots.some((s, idx) => {
    if (AUXILIARY_AND_MODAL_VERBS.has(s.lower)) return true;
    if (startsWithDet && idx === 1 && (s.lower.endsWith("ed") || s.lower.endsWith("ing"))) {
      return false;
    }
    if (startsWithDet && idx < blockSlots.length - 1 && !COMMON_FINITE_VERBS.has(s.lower)) {
      // "the new train app", "a community woodworking studio" -> ortadaki sözcükler niteleyicidir
      return false;
    }
    if (
      startsWithDet &&
      idx === blockSlots.length - 1 &&
      blockSlots.length >= 2 &&
      !COMMON_FINITE_VERBS.has(s.lower)
    ) {
      // Determiner ile başlayan bir bloğun son kelimesi (çekimli fiil değilse) isim başıdır ("their climb", "the mountain trail", "the wooden table")
      return false;
    }
    return isLikelyVerbWord(s.lower, bundleVerbs);
  });

  const startsWithSubjectPronoun = SUBJECT_PRONOUNS.has(first);

  if (startsWithSubjectPronoun && hasFiniteVerb) {
    return "subject-action";
  }

  const startsWithVerb =
    AUXILIARY_AND_MODAL_VERBS.has(first) ||
    isLikelyVerbWord(first, bundleVerbs) ||
    (PRE_VERB_ADVERBS.has(first) &&
      Boolean(second) &&
      isLikelyVerbWord(second, bundleVerbs));

  if (startsWithVerb) {
    return "action";
  }

  if (blockIndex === 0 && !hasFiniteVerb) {
    return "subject";
  }

  if (hasFiniteVerb && blockSlots.length >= 2) {
    return "subject-action";
  }

  return "complement";
}

function sliceEnglishBlockText(
  tokens: readonly IndexedSentenceToken[],
  firstSlot: WordSlot,
  lastSlot: WordSlot,
  isLastBlock: boolean
): string {
  const startTi = firstSlot.tokenIndex;
  const endTi = lastSlot.tokenIndex;

  let prefix = "";
  if (startTi > 0 && !tokens[startTi - 1].isWord) {
    const prevSep = tokens[startTi - 1].text;
    const openMatch =
      startTi === 1
        ? prevSep.trimStart()
        : (prevSep.match(/\s+(['"“‘(\[]+)$/)?.[1] ?? "");
    if (openMatch) {
      prefix = openMatch;
    }
  }

  let suffix = "";
  if (endTi + 1 < tokens.length && !tokens[endTi + 1].isWord) {
    const nextSep = tokens[endTi + 1].text;
    if (isLastBlock) {
      suffix = nextSep.trimEnd();
    } else {
      const closeMatch =
        nextSep.match(/^[,;:—–.!?)”’"'\]]*(?:\s+[—–])?/)?.[0] ?? "";
      if (closeMatch) {
        suffix = closeMatch;
      }
    }
  }

  const core = tokens
    .slice(startTi, endTi + 1)
    .map((t) => t.text)
    .join("");

  return `${prefix}${core}${suffix}`.trim();
}

// ============================================================================
// Aşama 2: İngilizce Blokları Türkçe Cümle Bloklarıyla Hizalama
// ============================================================================

function alignBlocksToTurkish(
  blocks: Array<{
    enWordIndices: number[];
    enText: string;
    role: SentenceBlockRole;
    containsTarget: boolean;
  }>,
  englishSentence: string,
  turkishSentence: string,
  targetWord: string | undefined,
  bundle: LexiconBundle | null,
  contextItem?: LexiconItem
): {
  trIndicesByBlock: number[][];
  trTextByBlock: string[];
  turkishSegments: TurkishBlockSegment[];
} {
  const trTokens = tokenizeTurkishSentence(turkishSentence);
  const trWords = trTokens.filter((t) => t.isWord);

  if (trWords.length === 0 || blocks.length === 0) {
    return {
      trIndicesByBlock: blocks.map(() => []),
      trTextByBlock: blocks.map(() => ""),
      turkishSegments: turkishSentence
        ? [{ blockIndex: null, text: turkishSentence, firstTrWordIndex: -1 }]
        : [],
    };
  }

  const bidir = buildBidirectionalSentenceAlignment({
    englishSentence,
    turkishSentence,
    targetWord,
    bundle,
    contextItem,
  });

  // İngilizce kelime -> blok indeksi haritası
  const enWordToBlock = new Map<number, number>();
  for (let b = 0; b < blocks.length; b += 1) {
    for (const wi of blocks[b].enWordIndices) {
      enWordToBlock.set(wi, b);
    }
  }

  // 1) Çift yönlü haritadan doğrudan Türkçe kelime -> blok oylaması
  const ownerOfTr = new Map<number, number>();
  const scoreOfTr = new Map<number, number>();

  for (const unit of bidir.englishUnits) {
    if (unit.matchedTurkishWordIndices.length === 0) continue;
    // Bu birimin hangi bloğa ait olduğunu bul (çoğunluk oyu)
    const votes = new Map<number, number>();
    for (const enWi of unit.enWordIndices) {
      const bi = enWordToBlock.get(enWi);
      if (bi === undefined) continue;
      votes.set(bi, (votes.get(bi) ?? 0) + 1);
    }
    let bestBlock: number | null = null;
    let bestVotes = 0;
    for (const [bi, count] of votes.entries()) {
      if (count > bestVotes) {
        bestVotes = count;
        bestBlock = bi;
      }
    }
    if (bestBlock === null) continue;

    const unitScore = unit.confidence + (unit.chunk ? 0.08 : 0);
    for (const trWi of unit.matchedTurkishWordIndices) {
      const prevScore = scoreOfTr.get(trWi) ?? -1;
      if (unitScore > prevScore) {
        ownerOfTr.set(trWi, bestBlock);
        scoreOfTr.set(trWi, unitScore);
      }
    }
  }

  // Türkçe kelimeler arasında virgül / noktalı virgül sınırı var mı takip et
  const hasCommaBetween = (leftWordIdx: number, rightWordIdx: number): boolean => {
    let seenLeft = false;
    for (const tok of trTokens) {
      if (tok.isWord && tok.wordIndex === leftWordIdx) {
        seenLeft = true;
        continue;
      }
      if (!seenLeft) continue;
      if (tok.isWord && tok.wordIndex === rightWordIdx) {
        return false;
      }
      if (!tok.isWord && /[,;:—–]/.test(tok.text)) {
        return true;
      }
    }
    return false;
  };

  // 2) Aynı bloğun iki Türkçe kelimesi arasındaki 1–3 kelimelik sahipsiz boşlukları köprüle
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < trWords.length; i += 1) {
      const leftOwner = ownerOfTr.get(i);
      if (leftOwner === undefined) continue;
      for (let gap = 1; gap <= 3 && i + gap + 1 < trWords.length; gap += 1) {
        const rightIdx = i + gap + 1;
        if (ownerOfTr.get(rightIdx) !== leftOwner) continue;
        let allFree = true;
        for (let k = i + 1; k < rightIdx; k += 1) {
          if (ownerOfTr.has(k) || hasCommaBetween(k - 1, k)) {
            allFree = false;
            break;
          }
        }
        if (allFree) {
          for (let k = i + 1; k < rightIdx; k += 1) {
            ownerOfTr.set(k, leftOwner);
          }
          break;
        }
      }
    }
  }

  // 2B) Hiç Türkçe eşleşme alamamış İngilizce blok varsa, sahipsiz Türkçe içerik adacığını ona kurtar
  // (örn. "My older sister" <-> "Ablam", "that you cannot touch." <-> "dokunamayacağın")
  const matchedBlocks = new Set(ownerOfTr.values());
  const emptyBlockIndices: number[] = [];
  for (let b = 0; b < blocks.length; b += 1) {
    if (!matchedBlocks.has(b) && blocks[b].enWordIndices.length >= 2) {
      emptyBlockIndices.push(b);
    }
  }
  if (emptyBlockIndices.length === 1) {
    const emptyBlockIdx = emptyBlockIndices[0];
    // Sahipsiz Türkçe içerik adacıklarını bul (yalnızca saf edat/belirteç olmayan en az 1 kelime içeren)
    const islands: number[][] = [];
    let curIsland: number[] = [];
    for (let i = 0; i < trWords.length; i += 1) {
      if (!ownerOfTr.has(i)) {
        curIsland.push(i);
      } else if (curIsland.length > 0) {
        islands.push(curIsland);
        curIsland = [];
      }
    }
    if (curIsland.length > 0) islands.push(curIsland);

    const contentIslands = islands.filter((isl) =>
      isl.some((idx) => {
        const norm = normalizeTurkish(trWords[idx].stemBeforeApostrophe);
        return (
          norm.length >= 4 &&
          !TURKISH_RIGHT_ATTACH_MODIFIERS.has(norm) &&
          !TURKISH_LEFT_ATTACH_POSTPOSITIONS.has(norm)
        );
      })
    );

    if (contentIslands.length === 1) {
      for (const idx of contentIslands[0]) {
        ownerOfTr.set(idx, emptyBlockIdx);
      }
    }
  }

  // 3A) Sağdan sola geçiş: Türkçe ön belirteç ve derece zarfları ("çok daha yüksek", "bir mahalle", "pek çok")
  // sağdaki baş kelimenin bloğuna zincirleme bağlanır
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = trWords.length - 2; i >= 0; i -= 1) {
      if (ownerOfTr.has(i)) continue;
      if (hasCommaBetween(i, i + 1)) continue;
      const rightOwner = ownerOfTr.get(i + 1);
      if (rightOwner === undefined) continue;
      const norm = normalizeTurkish(trWords[i].stemBeforeApostrophe);
      if (TURKISH_RIGHT_ATTACH_MODIFIERS.has(norm)) {
        ownerOfTr.set(i, rightOwner);
      }
    }
  }

  // 3B) Soldan sağa geçiş: Türkçe son çekim edatları ve yardımcı fiiller ("için", "kadar", "zorunda kaldı", "haline geldi")
  // soldaki tümlecin bloğuna bağlanır
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 1; i < trWords.length; i += 1) {
      if (ownerOfTr.has(i)) continue;
      if (hasCommaBetween(i - 1, i)) continue;
      const leftOwner = ownerOfTr.get(i - 1);
      if (leftOwner === undefined) continue;
      const norm = normalizeTurkish(trWords[i].stemBeforeApostrophe);
      if (TURKISH_LEFT_ATTACH_POSTPOSITIONS.has(norm)) {
        ownerOfTr.set(i, leftOwner);
      }
    }
  }

  // 3C) Kalan tek tük sahipsiz Türkçe kelimeleri virgül sınırını aşmadan en doğal komşu bloğa bağla
  for (let pass = 0; pass < 3; pass += 1) {
    let changed = false;
    for (let i = 0; i < trWords.length; i += 1) {
      if (ownerOfTr.has(i)) continue;
      const tok = trWords[i];
      const norm = normalizeTurkish(tok.stemBeforeApostrophe);

      const leftOwner =
        i > 0 && !hasCommaBetween(i - 1, i) ? ownerOfTr.get(i - 1) : undefined;
      const rightOwner =
        i + 1 < trWords.length && !hasCommaBetween(i, i + 1)
          ? ownerOfTr.get(i + 1)
          : undefined;

      if (leftOwner === undefined && rightOwner === undefined) continue;

      if (leftOwner !== undefined && leftOwner === rightOwner) {
        ownerOfTr.set(i, leftOwner);
        changed = true;
        continue;
      }

      if (rightOwner !== undefined && leftOwner === undefined) {
        ownerOfTr.set(i, rightOwner);
        changed = true;
      } else if (leftOwner !== undefined && rightOwner === undefined) {
        ownerOfTr.set(i, leftOwner);
        changed = true;
      } else if (leftOwner !== undefined && rightOwner !== undefined) {
        const looksFiniteTurkishVerb =
          /(?:ıyor|iyor|uyor|üyor|dı|di|du|dü|tı|ti|tu|tü|mış|miş|muş|müş|acak|ecek|malı|meli|abilir|ebilir|ır|ir|ur|ür|ar|er)$/.test(
            norm
          );
        const rightNorm =
          i + 1 < trWords.length
            ? normalizeTurkish(trWords[i + 1].stemBeforeApostrophe)
            : "";
        // Sağdaki kelime yeni bir Türkçe öbek başlatıyorsa ("bu", "o", "her", "bir", "tüm"...)
        // veya mevcut kelime Türkçe belirtisiz isim tamlaması başıysa ("ötleğen kuşları", "sulak alanları")
        // solundaki tamlama bloğuna bağlanır, sonraki bloğa çalınmaz.
        const rightStartsNewPhrase =
          TURKISH_RIGHT_ATTACH_MODIFIERS.has(rightNorm);
        const looksTurkishCompoundHead =
          norm.length >= 5 &&
          /(?:ları|leri|sını|sini|sunu|sünü|sına|sine|sında|sinde|sından|sinden|ları?n|leri?n|sı|si|su|sü)$/.test(
            norm
          );
        const attachLeft =
          looksFiniteTurkishVerb ||
          rightStartsNewPhrase ||
          looksTurkishCompoundHead;
        ownerOfTr.set(i, attachLeft ? leftOwner : rightOwner);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // 4) Her blok için sıralı Türkçe indeksleri ve kesintisiz okunabilir metni oluştur
  const trIndicesByBlock: number[][] = blocks.map(() => []);
  for (let i = 0; i < trWords.length; i += 1) {
    const owner = ownerOfTr.get(i);
    if (owner !== undefined) {
      trIndicesByBlock[owner].push(i);
    }
  }

  const trTextByBlock = trIndicesByBlock.map((indices) =>
    buildReadableTurkishSpan(trTokens, indices)
  );

  // 5) Türkçe cümleyi kesintisiz görsel segmentlere ayır (renkli blok görünümü için)
  const turkishSegments = buildTurkishSegments(trTokens, ownerOfTr);

  return { trIndicesByBlock, trTextByBlock, turkishSegments };
}

function buildReadableTurkishSpan(
  trTokens: readonly TurkishSentenceToken[],
  wordIndices: readonly number[]
): string {
  if (wordIndices.length === 0) return "";

  const owned = new Set(wordIndices);
  const parts: string[] = [];
  let currentGroup: string[] = [];

  for (let i = 0; i < trTokens.length; i += 1) {
    const tok = trTokens[i];
    if (tok.isWord) {
      if (owned.has(tok.wordIndex)) {
        currentGroup.push(tok.text);
      } else if (currentGroup.length > 0) {
        parts.push(currentGroup.join(""));
        currentGroup = [];
      }
    } else if (currentGroup.length > 0) {
      // Sonraki kelime de bu bloğa aitse aradaki boşluk/noktalamayı koru
      let nextWordIdx = -1;
      for (let j = i + 1; j < trTokens.length; j += 1) {
        if (trTokens[j].isWord) {
          nextWordIdx = trTokens[j].wordIndex;
          break;
        }
      }
      if (nextWordIdx !== -1 && owned.has(nextWordIdx)) {
        currentGroup.push(tok.text);
      } else {
        parts.push(currentGroup.join(""));
        currentGroup = [];
      }
    }
  }

  if (currentGroup.length > 0) {
    parts.push(currentGroup.join(""));
  }

  return parts
    .map((p) => p.replace(/^[,;:\s]+|[,;:\s]+$/g, "").trim())
    .filter(Boolean)
    .join(" … ");
}

function buildTurkishSegments(
  trTokens: readonly TurkishSentenceToken[],
  ownerOfTr: ReadonlyMap<number, number>
): TurkishBlockSegment[] {
  const segments: TurkishBlockSegment[] = [];

  for (let i = 0; i < trTokens.length; i += 1) {
    const tok = trTokens[i];
    let blockIdx: number | null = null;

    if (tok.isWord) {
      blockIdx = ownerOfTr.get(tok.wordIndex) ?? null;
    } else {
      // Boşluk veya kesme: yalnızca iki tarafı aynı bloğa aitse o bloğa dahil et
      let prevOwner: number | null = null;
      for (let p = i - 1; p >= 0; p -= 1) {
        if (trTokens[p].isWord) {
          prevOwner = ownerOfTr.get(trTokens[p].wordIndex) ?? null;
          break;
        }
      }
      let nextOwner: number | null = null;
      for (let n = i + 1; n < trTokens.length; n += 1) {
        if (trTokens[n].isWord) {
          nextOwner = ownerOfTr.get(trTokens[n].wordIndex) ?? null;
          break;
        }
      }
      if (
        prevOwner !== null &&
        prevOwner === nextOwner &&
        !/[,;:.!?]/.test(tok.text)
      ) {
        blockIdx = prevOwner;
      } else {
        blockIdx = null;
      }
    }

    const last = segments[segments.length - 1];
    if (last && last.blockIndex === blockIdx) {
      last.text += tok.text;
    } else {
      segments.push({
        blockIndex: blockIdx,
        text: tok.text,
        firstTrWordIndex: tok.isWord ? tok.wordIndex : -1,
      });
    }
  }

  return segments;
}

// ============================================================================
// Ana Dışa Aktarılan Giriş Noktası (LRU Önbellekli)
// ============================================================================

export function analyzeSentenceBlocks(
  params: AnalyzeSentenceBlocksParams
): SentenceBlockAnalysis {
  const {
    englishSentence,
    turkishSentence,
    targetWord,
    bundle,
    contextItem,
  } = params;

  const cacheKey = `${contextItem?.id ?? ""}|${targetWord ?? ""}|${englishSentence}|${turkishSentence}`;
  const cache = bundle
    ? (blockAnalysisCache.get(bundle) ??
      (() => {
        const m = new Map<string, SentenceBlockAnalysis>();
        blockAnalysisCache.set(bundle, m);
        return m;
      })())
    : fallbackBlockCache;

  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const analyzed = analyzeSentenceChunks(englishSentence, bundle, {
    targetWord,
    contextItem,
  });
  const slots = extractWordSlots(analyzed.tokens);
  const bundleVerbs = getBundleVerbSet(bundle);

  let rawBlocks: Array<{
    enWordIndices: number[];
    enText: string;
    role: SentenceBlockRole;
    containsTarget: boolean;
  }>;

  if (slots.length < MIN_WORDS_FOR_XRAY) {
    rawBlocks =
      slots.length > 0
        ? [
            {
              enWordIndices: slots.map((s) => s.wordIndex),
              enText: englishSentence.trim(),
              role: "subject-action",
              containsTarget: slots.some((s) => s.isHighlighted),
            },
          ]
        : [];
  } else {
    const forbidden = buildAtomicSpanMap(slots, analyzed.chunks, analyzed.tokens);
    const candidates = collectCandidateSplits(slots, forbidden, bundleVerbs);
    const splits = selectBalancedSplits(slots.length, candidates);

    const boundaries = [0, ...splits, slots.length];
    rawBlocks = [];
    for (let b = 0; b < boundaries.length - 1; b += 1) {
      const start = boundaries[b];
      const end = boundaries[b + 1];
      const slice = slots.slice(start, end);
      if (slice.length === 0) continue;

      const enText = sliceEnglishBlockText(
        analyzed.tokens,
        slice[0],
        slice[slice.length - 1],
        b === boundaries.length - 2
      );
      rawBlocks.push({
        enWordIndices: slice.map((s) => s.wordIndex),
        enText,
        role: classifyBlockRole(slice, b, bundleVerbs),
        containsTarget: slice.some((s) => s.isHighlighted),
      });
    }
  }

  const { trIndicesByBlock, trTextByBlock, turkishSegments } =
    alignBlocksToTurkish(
      rawBlocks,
      englishSentence,
      turkishSentence,
      targetWord,
      bundle,
      contextItem
    );

  // Türkçe okuma sırasını hesapla (her bloğun Türkçe cümledeki ilk/ortanca konumuna göre)
  const blockPositions = rawBlocks
    .map((_, idx) => {
      const trIdx = trIndicesByBlock[idx];
      if (!trIdx || trIdx.length === 0) return null;
      const medianPos = trIdx[Math.floor(trIdx.length / 2)];
      return { idx, firstPos: trIdx[0], medianPos };
    })
    .filter((entry): entry is { idx: number; firstPos: number; medianPos: number } =>
      entry !== null
    )
    .sort((a, b) => a.medianPos - b.medianPos || a.firstPos - b.firstPos);

  const trOrderRankByBlock = new Map<number, number>();
  const turkishReadingOrder: number[] = [];
  blockPositions.forEach((entry, rank) => {
    trOrderRankByBlock.set(entry.idx, rank + 1);
    turkishReadingOrder.push(entry.idx + 1);
  });

  const blocks: SentenceBlock[] = rawBlocks.map((raw, idx) => {
    const cleanSpeak = raw.enText
      .replace(/^["“‘(]+|["”’)]+$/g, "")
      .replace(/[,;:—–]+$/g, "")
      .trim();
    return {
      index: idx,
      number: idx + 1,
      tone: BLOCK_TONE_SEQUENCE[idx % BLOCK_TONE_SEQUENCE.length],
      role: raw.role,
      roleLabel: BLOCK_ROLE_LABELS[raw.role],
      enText: raw.enText,
      speakText: cleanSpeak || raw.enText,
      enWordIndices: raw.enWordIndices,
      containsTarget: raw.containsTarget,
      trWordIndices: trIndicesByBlock[idx] ?? [],
      trText: trTextByBlock[idx] ?? "",
      trOrderRank: trOrderRankByBlock.get(idx) ?? null,
    };
  });

  const hasInvertedOrder =
    turkishReadingOrder.length >= 2 &&
    turkishReadingOrder.some((num, i) => i > 0 && num < turkishReadingOrder[i - 1]);

  const result: SentenceBlockAnalysis = {
    englishSentence,
    turkishSentence,
    blocks,
    turkishSegments,
    turkishReadingOrder,
    hasInvertedOrder,
    hasTurkishAlignment: blockPositions.length > 0,
  };

  if (cache.size >= BLOCK_CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(cacheKey, result);
  return result;
}
