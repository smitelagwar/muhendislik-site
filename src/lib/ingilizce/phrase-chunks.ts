import { splitHighlightedExample } from "./highlight";
import { PARTICLE_INTUITION } from "./phrase-drill";
import {
  PHRASE_CATEGORY_LABELS,
  PHRASE_EXPRESSIONS,
  type PhraseCategory,
  type PhraseExpressionEntry,
} from "./phrase-expressions";
import { STAGE2_PHRASE_EXPRESSIONS } from "./phrase-expressions-stage2";
import { STAGE3_PHRASE_EXPRESSIONS } from "./phrase-expressions-stage3";
import { STAGE4_PHRASE_EXPRESSIONS } from "./phrase-expressions-stage4";
import type { LexiconBundle, LexiconItem, LexiconTrack } from "./types";
import {
  getNounBaseCandidates,
  getVerbBaseCandidates,
  lookupEnglishWord,
  tokenizeTextChunk,
  type SentenceToken,
  type WordComponentBreakdown,
  type WordLookupResult,
} from "./word-lookup";

export interface IndexedSentenceToken extends SentenceToken {
  /** Kelime olmayan ayraç/noktalama için -1, kelimeler için 0-tabanlı sıra */
  wordIndex: number;
  /** Çok kelimeli bir kalıba aitse o kalıbın kimliği */
  chunkId?: string;
}

export interface SentenceChunkSpan {
  /** Cümle içinde benzersiz kalıp kimliği */
  id: string;
  /** Kalıbı oluşturan kelimelerin 0-tabanlı wordIndex dizisi (bitişik veya ayrılabilir) */
  wordIndices: number[];
  /** Kalıbı oluşturan her bir kelimenin cümledeki tam yüzey metni (token kaymasını sıfırlar) */
  componentSurfaces: string[];
  /** Cümlede görünen biçim (örn. "burned out" veya ayrılabilir için "took … apart") */
  surface: string;
  /** Sözlükteki kanonik kalıp (örn. "burn out", "take apart", "a few") */
  canonical: string;
  /** Kalıbın doğal Türkçe anlamı */
  tr: string;
  /** Kategori */
  category: PhraseCategory;
  /** Türkçe kategori etiketi */
  categoryLabel: string;
  /** Sözlük destesi (PV, GK, ED, A1–C2 vb.) */
  track?: LexiconTrack;
  /** Seslendirilecek metin (ayrılabilir kalıplarda kanonik hâl) */
  speakText: string;
  /** Kısa öğrenme / bağlam notu */
  note?: string;
  /** Ayrılabilir phrasal verb gibi araya başka kelimeler girmişse true */
  isSeparable: boolean;
  /** Kartın kendi ana hedef ifadesinden geldiyse true */
  isCardTarget: boolean;
  /** Kalıp içindeki çekimli fiil geçmiş/ortaç sıfat gibi kullanıldıysa true */
  usedParticiple?: boolean;
}

export interface AnalyzedSentence {
  tokens: IndexedSentenceToken[];
  chunks: Map<string, SentenceChunkSpan>;
  /** wordIndex -> chunkId hızlı erişim tablosu */
  wordToChunkId: Map<number, string>;
}

interface CompiledPhraseEntry {
  canonical: string;
  words: string[];
  tr: string;
  participleTr?: string;
  note?: string;
  category: PhraseCategory;
  track?: LexiconTrack;
  verbInflect: boolean;
  nounPlural: boolean;
  separable: boolean;
  guardMode?: PhraseExpressionEntry["guardMode"];
  priority: number;
}

interface CompiledPhraseIndex {
  exactByKey: Map<string, CompiledPhraseEntry>;
  verbLedByKey: Map<string, CompiledPhraseEntry>;
  nounPluralByKey: Map<string, CompiledPhraseEntry>;
  separableByKey: Map<string, CompiledPhraseEntry>;
  maxLen: number;
}

function normalizeWord(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/’/g, "'")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .toLowerCase()
    .trim();
}

const KNOWN_LEAD_VERBS = new Set([
  "agree",
  "apologize",
  "apply",
  "arrive",
  "ask",
  "back",
  "be",
  "bear",
  "beat",
  "become",
  "belong",
  "bite",
  "blame",
  "blow",
  "break",
  "bring",
  "build",
  "burn",
  "buy",
  "call",
  "calm",
  "care",
  "carry",
  "catch",
  "cause",
  "change",
  "check",
  "chill",
  "clean",
  "clear",
  "close",
  "come",
  "compare",
  "complain",
  "concentrate",
  "consist",
  "contribute",
  "cool",
  "cope",
  "cost",
  "count",
  "cross",
  "cut",
  "deal",
  "decide",
  "depend",
  "do",
  "draw",
  "dream",
  "drink",
  "drive",
  "drop",
  "earn",
  "eat",
  "end",
  "enter",
  "face",
  "fall",
  "feel",
  "figure",
  "fill",
  "find",
  "finish",
  "fit",
  "focus",
  "follow",
  "forget",
  "form",
  "freak",
  "gain",
  "get",
  "give",
  "go",
  "grow",
  "hand",
  "hang",
  "have",
  "head",
  "hear",
  "help",
  "hit",
  "hold",
  "hurry",
  "insist",
  "join",
  "jump",
  "keep",
  "kick",
  "knock",
  "know",
  "laugh",
  "launch",
  "lay",
  "lead",
  "learn",
  "leave",
  "let",
  "lie",
  "listen",
  "live",
  "log",
  "look",
  "lose",
  "make",
  "manage",
  "meet",
  "mess",
  "miss",
  "mix",
  "move",
  "object",
  "open",
  "pack",
  "participate",
  "pass",
  "pay",
  "pick",
  "plan",
  "play",
  "plug",
  "point",
  "pop",
  "prepare",
  "prevent",
  "protect",
  "provide",
  "pull",
  "push",
  "put",
  "raise",
  "reach",
  "react",
  "read",
  "receive",
  "recover",
  "refer",
  "rely",
  "remind",
  "reply",
  "respond",
  "result",
  "ring",
  "roll",
  "run",
  "save",
  "say",
  "search",
  "see",
  "sell",
  "send",
  "set",
  "settle",
  "shake",
  "share",
  "show",
  "shut",
  "sign",
  "sit",
  "sleep",
  "slip",
  "slow",
  "smile",
  "solve",
  "sort",
  "speak",
  "spend",
  "split",
  "stand",
  "stare",
  "start",
  "stay",
  "step",
  "stick",
  "stop",
  "stress",
  "strike",
  "succeed",
  "suffer",
  "switch",
  "take",
  "talk",
  "tear",
  "tell",
  "think",
  "throw",
  "tidy",
  "touch",
  "try",
  "turn",
  "use",
  "wait",
  "wake",
  "walk",
  "warm",
  "warn",
  "wash",
  "watch",
  "wear",
  "win",
  "wipe",
  "work",
  "worry",
  "wrap",
  "write",
  "zone",
]);

const NON_NOUN_ENDINGS = new Set([
  "up",
  "down",
  "out",
  "off",
  "on",
  "in",
  "into",
  "onto",
  "over",
  "under",
  "back",
  "away",
  "through",
  "around",
  "by",
  "along",
  "for",
  "after",
  "with",
  "across",
  "apart",
  "ahead",
  "about",
  "to",
  "of",
  "from",
  "at",
  "it",
  "you",
  "me",
  "him",
  "her",
  "us",
  "them",
  "there",
  "here",
  "now",
  "then",
  "yet",
  "well",
  "good",
  "bad",
  "sure",
  "true",
  "real",
  "free",
  "better",
  "worse",
  "more",
  "less",
]);

/**
 * Bağlam dışı bırakıldığında sıradan cümlelerde aşırı yanlış eşleşme üreten
 * çok kısa sohbet parçaları (kendi kartlarında Priority 1 ile zaten seçilirler).
 */
const GLOBAL_INDEX_SKIP = new Set([
  "i'm in",
  "i see",
  "i know",
  "i mean",
  "i guess",
  "i bet",
  "you know",
  "it depends",
  "up to you",
  "to be",
  "not bad",
  "too bad",
  "no way",
  "for real",
  "of all",
  "at work",
  "at home",
  "in bed",
  "at school",
  "go home",
  "come home",
  "be good",
  "be careful",
  "be ready",
  "be late",
  "be sure",
  "be sorry",
  "be afraid",
  "get ready",
  "get home",
  "get here",
  "get there",
  "go to",
  "come to",
  "talk to",
  "speak to",
  "work on",
  "work out",
]);

/**
 * "work out" ve "no way" / "for real" gibi güçlü PV/deyimlerin atlanmaması için
 * yukarıdaki listeden emin olduklarımızı çıkaralım.
 */
GLOBAL_INDEX_SKIP.delete("work out");
GLOBAL_INDEX_SKIP.delete("no way");
GLOBAL_INDEX_SKIP.delete("for real");

const FUTURE_GOING_TO_BLOCKERS = new Set([
  "the",
  "a",
  "an",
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
  "school",
  "work",
  "bed",
  "home",
  "town",
  "church",
  "hospital",
  "prison",
  "college",
  "university",
  "class",
  "sleep",
  "court",
  "war",
  "sea",
  "market",
  "lunch",
  "dinner",
  "breakfast",
  "london",
  "paris",
  "istanbul",
  "ankara",
  "izmir",
  "tokyo",
  "berlin",
  "rome",
  "madrid",
  "europe",
  "america",
  "turkey",
  "japan",
  "spain",
  "italy",
  "france",
  "germany",
]);

const MODAL_HAVE_TO_BLOCKERS = new Set([
  "the",
  "a",
  "an",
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
  "me",
  "you",
  "him",
  "us",
  "them",
  "it",
]);

const PARTICIPLE_PREV_TRIGGERS = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "'m",
  "'re",
  "'s",
  "i'm",
  "you're",
  "he's",
  "she's",
  "it's",
  "we're",
  "they're",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
  "feel",
  "feels",
  "felt",
  "feeling",
  "look",
  "looks",
  "looked",
  "looking",
  "seem",
  "seems",
  "seemed",
  "sound",
  "sounds",
  "sounded",
  "get",
  "gets",
  "got",
  "gotten",
  "getting",
  "become",
  "becomes",
  "became",
  "stay",
  "stayed",
  "completely",
  "totally",
  "utterly",
  "very",
  "so",
  "really",
  "pretty",
  "quite",
  "too",
  "already",
  "almost",
  "still",
  "nearly",
  "half",
  "a",
  "an",
  "the",
]);

const SEPARABLE_CLAUSE_BREAKERS = new Set([
  "and",
  "or",
  "but",
  "nor",
  "because",
  "when",
  "while",
  "if",
  "unless",
  "although",
  "though",
  "that",
  "which",
  "who",
  "whom",
  "whose",
  "where",
  "then",
  "so",
  "at",
  "to",
  "for",
  "with",
  "without",
  "from",
  "into",
  "onto",
  "about",
  "after",
  "before",
  "during",
  "until",
  "since",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "has",
  "have",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "can",
  "could",
  "should",
  "must",
  "may",
  "might",
  "shall",
]);

const AMBIGUOUS_SEPARABLE_PARTICLES = new Set([
  "in",
  "on",
  "over",
  "through",
  "by",
  "around",
  "into",
  "for",
  "with",
  "to",
  "across",
  "about",
]);

const AUX_DO_FORMS = new Set(["do", "does", "did"]);
const SUBJECT_STARTERS_AFTER_DO = new Set([
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "the",
  "a",
  "an",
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
  "anyone",
  "anybody",
  "everyone",
  "everybody",
  "someone",
  "somebody",
]);

const SEPARABLE_ADVERB_GAP_BLOCKERS = new Set([
  "straight",
  "right",
  "well",
  "fast",
  "hard",
  "far",
  "close",
  "near",
  "deep",
  "high",
  "low",
]);

const DOWN_PREPOSITION_NOUNS = new Set([
  "sink",
  "drain",
  "stairs",
  "steps",
  "staircase",
  "street",
  "road",
  "hill",
  "path",
  "river",
  "hall",
  "hallway",
  "aisle",
  "corridor",
  "slope",
  "pipe",
  "pipes",
  "mountain",
  "valley",
  "lane",
  "avenue",
]);

/**
 * Geçişsiz edatlı fiiller ("stay in", "walk in", "drop in") arkasına nesne değil;
 * bağlaç, zarf, başka bir edat, yardımcı fiil veya noktalama alır.
 */
const INTRANSITIVE_PARTICLE_ALLOWED_NEXT = new Set([
  "and",
  "or",
  "but",
  "so",
  "because",
  "if",
  "when",
  "while",
  "until",
  "till",
  "before",
  "after",
  "as",
  "than",
  "that",
  "unless",
  "though",
  "although",
  "to",
  "for",
  "with",
  "without",
  "from",
  "at",
  "on",
  "by",
  "during",
  "over",
  "through",
  "tonight",
  "today",
  "tomorrow",
  "now",
  "again",
  "instead",
  "alone",
  "together",
  "early",
  "late",
  "here",
  "there",
  "often",
  "usually",
  "always",
  "never",
  "just",
  "right",
  "straight",
  "anytime",
  "whenever",
  "please",
  "too",
  "either",
  "comes",
  "is",
  "was",
  "will",
  "would",
  "can",
  "could",
  "may",
  "might",
  "should",
  "must",
  "does",
  "did",
  "has",
  "have",
  "had",
]);

/** Sıfat görevindeki -ing sözcükleri ("walking in freezing snow") ortaç fiil değildir */
const INTRANSITIVE_ING_ADJ_BLOCKERS = new Set([
  "freezing",
  "pouring",
  "boiling",
  "blazing",
  "scorching",
  "raging",
  "drizzling",
  "driving",
  "biting",
  "howling",
  "streaming",
  "running",
  "flowing",
  "burning",
  "roaring",
  "sweeping",
  "swirling",
  "falling",
  "melting",
  "rising",
  "growing",
  "changing",
  "living",
  "working",
  "waiting",
  "opening",
  "closing",
  "starting",
  "ending",
]);

const BUILTIN_GUARD_BY_KEY: Record<string, PhraseExpressionEntry["guardMode"]> = {
  "go for": "go_for_choice",
  "go on": "go_on_continue",
  "run up": "literal_motion_guard",
  "take in": "literal_motion_guard",
  "break in": "intransitive_particle",
  "check in": "intransitive_particle",
  "keep on": "continue_on_guard",
  "carry on": "continue_on_guard",
  "take on": "take_on_guard",
  "back up": "back_up_guard",
};

const GO_FOR_HOLIDAY_NOUNS = new Set([
  "holiday",
  "holidays",
  "vacation",
  "weekend",
  "honeymoon",
]);

const GO_ON_NON_CONTINUE_NEXT = new Set([
  "a",
  "an",
  "the",
  "holiday",
  "vacation",
  "sale",
  "strike",
  "leave",
  "foot",
  "tour",
  "diet",
  "stage",
  "duty",
  "board",
  "patrol",
]);

const TAKE_ON_DAY_WORDS = new Set([
  "same",
  "next",
  "first",
  "second",
  "third",
  "last",
  "following",
  "previous",
]);

const WEEKDAY_WORDS = new Set([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]);

const BACK_UP_PREV_OBJECT_PRONOUNS = new Set([
  "it",
  "them",
  "him",
  "her",
  "this",
  "that",
  "me",
  "us",
  "you",
]);

const RUN_UP_LITERAL_NOUNS = new Set([
  "stairs",
  "steps",
  "staircase",
  "hill",
  "hills",
  "mountain",
  "slope",
  "street",
  "road",
  "path",
  "ladder",
  "flight",
  "flights",
]);

const TAKE_IN_DRINK_FOOD_NOUNS = new Set([
  "tea",
  "coffee",
  "milk",
  "water",
  "soup",
  "salad",
  "juice",
  "drink",
  "glass",
  "cup",
  "mug",
  "bowl",
]);

const INTERVENING_PARTICLE_BLOCKERS = new Set([
  "out",
  "up",
  "down",
  "off",
  "back",
  "away",
  "apart",
  "in",
  "on",
  "over",
  "through",
]);

const ATTRIB_ADJ_PREV_DETERMINERS = new Set([
  "a",
  "an",
  "the",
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
]);

const ALLOWED_AFTER_AMBIGUOUS_PARTICLE = new Set([
  "and",
  "or",
  "but",
  "so",
  "then",
  "because",
  "before",
  "after",
  "when",
  "while",
  "if",
  "unless",
  "although",
  "though",
  "until",
  "since",
  "at",
  "to",
  "for",
  "with",
  "without",
  "from",
  "into",
  "now",
  "today",
  "tomorrow",
  "yesterday",
  "again",
  "already",
  "yet",
  "right",
  "too",
  "either",
  "instead",
  "please",
  "here",
  "there",
  "first",
  "later",
  "soon",
  "tonight",
  "immediately",
  "quickly",
  "slowly",
  "carefully",
]);

function isSeparableFromTip(tip?: string): boolean {
  if (!tip) return false;
  const lower = tip.toLocaleLowerCase("tr-TR");
  if (lower.includes("3 parçalı")) return false;
  if (lower.includes("ayrılabilir") || lower.includes("ayrılır")) {
    return true;
  }
  return false;
}

function expandCleanHeadwords(rawHead: string): string[] {
  const trimmed = rawHead.trim();
  if (!trimmed) return [];
  // Formül veya yer tutucu içeren kalıpları global otomatik taramadan hariç tut
  if (
    /[+()…]|\.\.\.|\bvs\.?\b|\b(?:someone|something|somebody|oneself|someone's|one's|sb|sth)\b/i.test(
      trimmed
    )
  ) {
    return [];
  }

  const withoutEndPunct = trimmed.replace(/[?!.]+$/g, "").trim();
  if (!withoutEndPunct) return [];

  if (withoutEndPunct.includes(" / ")) {
    return withoutEndPunct
      .split(" / ")
      .map((p) => p.replace(/[?!.]+$/g, "").trim())
      .filter((p) => p.includes(" "));
  }

  if (withoutEndPunct.includes("/")) {
    const slashParts = withoutEndPunct.split("/").map((p) => p.trim()).filter(Boolean);
    if (slashParts.length >= 2 && slashParts.every((p) => p.includes(" "))) {
      return slashParts;
    }
    const tokens = withoutEndPunct.split(/\s+/);
    let variants: string[] = [""];
    for (const tok of tokens) {
      const alts = tok.includes("/") ? tok.split("/").filter(Boolean) : [tok];
      const next: string[] = [];
      for (const prefix of variants) {
        for (const alt of alts) {
          next.push(prefix ? `${prefix} ${alt}` : alt);
          if (next.length >= 6) break;
        }
        if (next.length >= 6) break;
      }
      variants = next;
    }
    return variants.filter((v) => v.includes(" "));
  }

  return withoutEndPunct.includes(" ") ? [withoutEndPunct] : [];
}

function registerCompiledEntry(
  index: CompiledPhraseIndex,
  entry: CompiledPhraseEntry
): void {
  const key = entry.words.join(" ");
  if (entry.words.length < 2 || entry.words.length > 5) return;

  const mergeInto = (map: Map<string, CompiledPhraseEntry>) => {
    const existing = map.get(key);
    if (!existing) {
      map.set(key, entry);
      return;
    }
    // Önceliği yüksek olan temel anlamı alır; diğeri eksik metadata'yı (track, participleTr, note, separable) tamamlar
    const winner = entry.priority >= existing.priority ? entry : existing;
    const loser = winner === entry ? existing : entry;
    map.set(key, {
      ...winner,
      track: winner.track ?? loser.track,
      participleTr: winner.participleTr ?? loser.participleTr,
      note: winner.note ?? loser.note,
      separable: winner.separable || loser.separable,
      verbInflect: winner.verbInflect || loser.verbInflect,
      nounPlural: winner.nounPlural || loser.nounPlural,
      guardMode: winner.guardMode ?? loser.guardMode,
    });
  };

  mergeInto(index.exactByKey);
  if (entry.verbInflect) {
    mergeInto(index.verbLedByKey);
  }
  if (entry.nounPlural) {
    mergeInto(index.nounPluralByKey);
  }
  if (entry.separable && entry.words.length === 2) {
    mergeInto(index.separableByKey);
  }
  if (entry.words.length > index.maxLen) {
    index.maxLen = entry.words.length;
  }
}

const phraseIndexCache = new WeakMap<LexiconBundle, CompiledPhraseIndex>();
let fallbackPhraseIndex: CompiledPhraseIndex | null = null;

export function warmPhraseIndex(bundle: LexiconBundle | null): void {
  if (bundle && phraseIndexCache.has(bundle)) return;
  buildPhraseIndex(bundle);
}

function buildPhraseIndex(bundle: LexiconBundle | null): CompiledPhraseIndex {
  if (bundle) {
    const cached = phraseIndexCache.get(bundle);
    if (cached) return cached;
  } else if (fallbackPhraseIndex) {
    return fallbackPhraseIndex;
  }

  const index: CompiledPhraseIndex = {
    exactByKey: new Map(),
    verbLedByKey: new Map(),
    nounPluralByKey: new Map(),
    separableByKey: new Map(),
    maxLen: 2,
  };

  // 1. Önce sözlükteki tüm çok kelimeli başlıkları (PV, GK, ED, A1–C2) otomatik dizinle
  if (bundle) {
    for (let i = 0; i < bundle.items.length; i += 1) {
      const item = bundle.items[i];
      if (!item.w.includes(" ")) continue;

      const expanded = expandCleanHeadwords(item.w);
      for (const variant of expanded) {
        const words = tokenizeTextChunk(variant, false)
          .filter((t) => t.isWord)
          .map((t) => normalizeWord(t.text));
        if (words.length < 2 || words.length > 5) continue;

        const key = words.join(" ");
        if (GLOBAL_INDEX_SKIP.has(key)) continue;

        let category: PhraseCategory = "compound";
        let verbInflect = false;
        let nounPlural = false;
        let separable = false;
        let priority = 50;

        if (item.t === "PV") {
          category = "phrasal_verb";
          verbInflect = true;
          separable = words.length === 2 && isSeparableFromTip(item.tip);
          priority = 90;
        } else if (item.t === "ED") {
          category = "collocation";
          verbInflect = KNOWN_LEAD_VERBS.has(words[0]);
          const lastWord = words[words.length - 1];
          nounPlural = !NON_NOUN_ENDINGS.has(lastWord);
          priority = 75;
        } else if (item.t === "GK") {
          category = "idiom";
          verbInflect = KNOWN_LEAD_VERBS.has(words[0]);
          priority = 70;
        } else {
          category = "compound";
          const lastWord = words[words.length - 1];
          nounPlural = !NON_NOUN_ENDINGS.has(lastWord);
          priority = 65;
        }

        registerCompiledEntry(index, {
          canonical: variant,
          words,
          tr: item.tr,
          category,
          track: item.t,
          verbInflect,
          nounPlural,
          separable,
          guardMode: BUILTIN_GUARD_BY_KEY[key],
          priority,
        });
      }
    }
  }

  // 2. Ardından küratörlü Aşama 1–4 ifade sözlüklerini ekle / birleştir
  const curatedLists: ReadonlyArray<readonly PhraseExpressionEntry[]> = [
    PHRASE_EXPRESSIONS,
    STAGE2_PHRASE_EXPRESSIONS,
    STAGE3_PHRASE_EXPRESSIONS,
    STAGE4_PHRASE_EXPRESSIONS,
  ];
  for (const list of curatedLists) {
    for (let i = 0; i < list.length; i += 1) {
      const raw: PhraseExpressionEntry = list[i];
      const words = tokenizeTextChunk(raw.phrase, false)
        .filter((t) => t.isWord)
        .map((t) => normalizeWord(t.text));
      if (words.length < 2 || words.length > 5) continue;

      registerCompiledEntry(index, {
        canonical: raw.phrase,
        words,
        tr: raw.tr,
        participleTr: raw.participleTr,
        note: raw.note,
        category: raw.category,
        verbInflect: Boolean(raw.verbInflect),
        nounPlural: Boolean(raw.nounPlural),
        separable: Boolean(raw.separable),
        guardMode: raw.guardMode,
        priority: 100,
      });
    }
  }

  if (bundle) {
    phraseIndexCache.set(bundle, index);
  } else {
    fallbackPhraseIndex = index;
  }

  return index;
}

function hasPunctuationBetween(
  tokens: IndexedSentenceToken[],
  tokenIdxA: number,
  tokenIdxB: number
): boolean {
  for (let k = tokenIdxA + 1; k < tokenIdxB; k += 1) {
    const t = tokens[k];
    if (!t.isWord && /[,.;:?!—–()[\]"“”]/.test(t.text)) {
      return true;
    }
  }
  return false;
}

function passesGuard(
  entry: CompiledPhraseEntry,
  startWordIndex: number,
  endWordIndex: number,
  wordTokens: Array<{ text: string; norm: string; tokenIdx: number }>,
  tokens: IndexedSentenceToken[]
): boolean {
  if (!entry.guardMode) return true;

  const nextWord = wordTokens[endWordIndex + 1];
  const lastWord = wordTokens[endWordIndex];

  if (entry.guardMode === "intransitive_particle") {
    // Öncesinde iyelik/belirteç varsa isim kullanımıdır ("your stay in Cappadocia")
    if (
      startWordIndex > 0 &&
      ATTRIB_ADJ_PREV_DETERMINERS.has(wordTokens[startWordIndex - 1].norm)
    ) {
      return false;
    }
    if (!nextWord) return true;
    if (hasPunctuationBetween(tokens, lastWord.tokenIdx, nextWord.tokenIdx)) {
      return true;
    }
    // Geçişsiz parçacık arkasından yalnızca bağlaç, edat, zarf (-ly), eylemsel -ing ortaç veya yardımcı fiil gelebilir
    if (INTRANSITIVE_PARTICLE_ALLOWED_NEXT.has(nextWord.norm)) return true;
    if (nextWord.norm.endsWith("ly")) return true;
    if (
      nextWord.norm.endsWith("ing") &&
      !INTRANSITIVE_ING_ADJ_BLOCKERS.has(nextWord.norm)
    ) {
      return true;
    }
    return false;
  }

  if (entry.guardMode === "go_for_choice") {
    // "Where did you go for your summer holiday?" gibi yer soruları "seçmek/canı çekmek" değildir
    for (let k = Math.max(0, startWordIndex - 12); k < startWordIndex; k += 1) {
      if (wordTokens[k].norm === "where") return false;
    }
    for (
      let k = endWordIndex + 1;
      k <= Math.min(wordTokens.length - 1, endWordIndex + 4);
      k += 1
    ) {
      if (GO_FOR_HOLIDAY_NOUNS.has(wordTokens[k].norm)) return false;
    }
    return true;
  }

  if (entry.guardMode === "go_on_continue") {
    if (!nextWord) return true;
    if (hasPunctuationBetween(tokens, lastWord.tokenIdx, nextWord.tokenIdx)) {
      return true;
    }
    if (GO_ON_NON_CONTINUE_NEXT.has(nextWord.norm)) return false;
    return true;
  }

  if (entry.guardMode === "continue_on_guard") {
    // "keep on your bookshelf" / "carry on an eighty-kilometre climb" devam etmek değil yer/taşıma edatıdır
    if (!nextWord) return true;
    if (hasPunctuationBetween(tokens, lastWord.tokenIdx, nextWord.tokenIdx)) {
      return true;
    }
    if (ATTRIB_ADJ_PREV_DETERMINERS.has(nextWord.norm)) return false;
    return true;
  }

  if (entry.guardMode === "take_on_guard") {
    // "take on foot", "taken on the same day", "taken on Monday" üstlenmek değildir
    if (!nextWord) return true;
    if (nextWord.norm === "foot" || WEEKDAY_WORDS.has(nextWord.norm)) {
      return false;
    }
    if (
      nextWord.norm === "the" &&
      endWordIndex + 2 < wordTokens.length &&
      TAKE_ON_DAY_WORDS.has(wordTokens[endWordIndex + 2].norm)
    ) {
      return false;
    }
    return true;
  }

  if (entry.guardMode === "back_up_guard") {
    // "hanging it back up" -> adverbial "back + up", "yedeklemek" fiili değildir
    if (
      startWordIndex > 0 &&
      BACK_UP_PREV_OBJECT_PRONOUNS.has(wordTokens[startWordIndex - 1].norm)
    ) {
      return false;
    }
    return true;
  }

  if (entry.guardMode === "literal_motion_guard") {
    const nounSet =
      entry.canonical === "run up" ? RUN_UP_LITERAL_NOUNS : TAKE_IN_DRINK_FOOD_NOUNS;
    for (
      let k = endWordIndex + 1;
      k <= Math.min(wordTokens.length - 1, endWordIndex + 4);
      k += 1
    ) {
      if (nounSet.has(wordTokens[k].norm)) return false;
    }
    return true;
  }

  if (!nextWord) return false;
  if (hasPunctuationBetween(tokens, lastWord.tokenIdx, nextWord.tokenIdx)) {
    return false;
  }

  if (entry.guardMode === "future_going_to") {
    if (FUTURE_GOING_TO_BLOCKERS.has(nextWord.norm)) return false;
    // Özel isim (büyük harfli yer adı: "going to London") gelecek zaman değil yönelmedir
    if (/^\p{Lu}/u.test(nextWord.text)) return false;
    return true;
  }

  if (entry.guardMode === "modal_have_to") {
    if (MODAL_HAVE_TO_BLOCKERS.has(nextWord.norm)) return false;
    return true;
  }

  return true;
}

function isParticipialContext(
  startWordIndex: number,
  wordTokens: Array<{ text: string; norm: string; tokenIdx: number }>
): boolean {
  const prev1 = startWordIndex > 0 ? wordTokens[startWordIndex - 1].norm : "";
  const prev2 = startWordIndex > 1 ? wordTokens[startWordIndex - 2].norm : "";
  if (PARTICIPLE_PREV_TRIGGERS.has(prev1)) return true;
  if (
    PARTICIPLE_PREV_TRIGGERS.has(prev2) &&
    (prev1.endsWith("ly") || PARTICIPLE_PREV_TRIGGERS.has(prev1))
  ) {
    return true;
  }
  return false;
}

function categoryForItem(item: LexiconItem): PhraseCategory {
  if (item.t === "PV") return "phrasal_verb";
  if (item.t === "GK") return "idiom";
  if (item.t === "ED") return "collocation";
  return "compound";
}

/**
 * Bir cümleyi tokenleştirir ve içindeki tüm çok kelimeli ifadeleri
 * (kartın kendi hedef kalıbı, deyimsel fiiller, deyimler, eşdizimler, bağlaçlar,
 * miktar kalıpları ve ayrılabilir phrasal verb'ler) ortak seçilebilir bloklara ayırır.
 */
const MAX_SENTENCE_CHUNK_CACHE = 128;
const sentenceChunkCacheByBundle = new WeakMap<
  LexiconBundle,
  Map<string, AnalyzedSentence>
>();
const sentenceChunkCacheNullBundle = new Map<string, AnalyzedSentence>();

function getSentenceChunkCache(
  bundle: LexiconBundle | null
): Map<string, AnalyzedSentence> {
  if (!bundle) return sentenceChunkCacheNullBundle;
  let cache = sentenceChunkCacheByBundle.get(bundle);
  if (!cache) {
    cache = new Map<string, AnalyzedSentence>();
    sentenceChunkCacheByBundle.set(bundle, cache);
  }
  return cache;
}

export function analyzeSentenceChunks(
  sentence: string,
  bundle: LexiconBundle | null,
  options?: {
    targetWord?: string;
    contextItem?: LexiconItem;
  }
): AnalyzedSentence {
  const targetWord = options?.targetWord;
  const contextItem = options?.contextItem;

  const cache = getSentenceChunkCache(bundle);
  const cacheKey = `${sentence}\u0000${targetWord ?? ""}\u0000${contextItem?.id ?? ""}\u0000${contextItem?.w ?? ""}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    // LRU tazeleme
    cache.delete(cacheKey);
    cache.set(cacheKey, cached);
    return cached;
  }

  const highlighted = targetWord
    ? splitHighlightedExample(sentence, targetWord)
    : null;
  const rawTokens = !highlighted
    ? tokenizeTextChunk(sentence, false)
    : [
        ...tokenizeTextChunk(highlighted.before, false),
        ...tokenizeTextChunk(highlighted.match, true),
        ...tokenizeTextChunk(highlighted.after, false),
      ];

  let wordCursor = 0;
  const tokens: IndexedSentenceToken[] = rawTokens.map((token) => ({
    ...token,
    wordIndex: token.isWord ? wordCursor++ : -1,
  }));

  const wordTokens: Array<{
    text: string;
    norm: string;
    wordIndex: number;
    tokenIdx: number;
    isHighlighted: boolean;
  }> = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.isWord) {
      wordTokens.push({
        text: t.text,
        norm: normalizeWord(t.text),
        wordIndex: t.wordIndex,
        tokenIdx: i,
        isHighlighted: t.isHighlighted,
      });
    }
  }

  const chunks = new Map<string, SentenceChunkSpan>();
  const wordToChunkId = new Map<number, string>();
  const index = buildPhraseIndex(bundle);

  const registerChunk = (chunk: SentenceChunkSpan) => {
    chunks.set(chunk.id, chunk);
    for (const wi of chunk.wordIndices) {
      wordToChunkId.set(wi, chunk.id);
    }
  };

  // --- ÖNCELİK 1: Kartın kendi çok kelimeli hedef ifadesi ---
  if (contextItem && contextItem.w.includes(" ")) {
    const highlightedWords = wordTokens.filter((w) => w.isHighlighted);
    if (highlightedWords.length >= 2) {
      const cleanCanonical = contextItem.w.replace(/[?!]+$/g, "").trim();
      const headWords = tokenizeTextChunk(cleanCanonical, false)
        .filter((t) => t.isWord)
        .map((t) => normalizeWord(t.text));

      const compiledOverride =
        headWords.length >= 2
          ? index.exactByKey.get(headWords.join(" "))
          : undefined;

      // Ayrılabilir 2 kelimelik PV (örn. "took the whole engine apart" -> [took, apart])
      const isSeparablePvMatch =
        contextItem.t === "PV" &&
        headWords.length === 2 &&
        highlightedWords.length > 2 &&
        getVerbBaseCandidates(highlightedWords[0].text).some(
          (c) => c.lemma === headWords[0]
        ) &&
        highlightedWords[highlightedWords.length - 1].norm === headWords[1];

      if (isSeparablePvMatch) {
        const firstW = highlightedWords[0];
        const lastW = highlightedWords[highlightedWords.length - 1];
        const chunkId = `chunk-target-${firstW.wordIndex}-${lastW.wordIndex}`;
        const category: PhraseCategory = "phrasal_verb";
        registerChunk({
          id: chunkId,
          wordIndices: [firstW.wordIndex, lastW.wordIndex],
          componentSurfaces: [firstW.text, lastW.text],
          surface: `${firstW.text} … ${lastW.text}`,
          canonical: cleanCanonical,
          tr: contextItem.tr,
          category,
          categoryLabel: PHRASE_CATEGORY_LABELS[category],
          track: contextItem.t,
          speakText: cleanCanonical,
          note: compiledOverride?.note,
          isSeparable: true,
          isCardTarget: true,
        });
      } else if (highlightedWords.length <= 6) {
        const firstW = highlightedWords[0];
        const lastW = highlightedWords[highlightedWords.length - 1];
        const surface = highlightedWords.map((w) => w.text).join(" ");
        const verbCand = getVerbBaseCandidates(firstW.text).find(
          (c) => headWords.length > 0 && c.lemma === headWords[0]
        );
        const usedParticiple = Boolean(
          verbCand?.isParticiple &&
            compiledOverride?.participleTr &&
            isParticipialContext(firstW.wordIndex, wordTokens)
        );
        const category = compiledOverride?.category ?? categoryForItem(contextItem);
        const chunkId = `chunk-target-${firstW.wordIndex}-${lastW.wordIndex}`;
        registerChunk({
          id: chunkId,
          wordIndices: highlightedWords.map((w) => w.wordIndex),
          componentSurfaces: highlightedWords.map((w) => w.text),
          surface,
          canonical: cleanCanonical,
          tr:
            usedParticiple && compiledOverride?.participleTr
              ? compiledOverride.participleTr
              : contextItem.tr,
          category,
          categoryLabel: PHRASE_CATEGORY_LABELS[category],
          track: contextItem.t,
          speakText: surface,
          note: compiledOverride?.note,
          isSeparable: false,
          isCardTarget: true,
          usedParticiple,
        });
      }
    }
  }

  // --- ÖNCELİK 2: Bitişik çok kelimeli ifadeler (en uzun eşleşme öncelikli: 5 → 2 kelime) ---
  for (let i = 0; i < wordTokens.length; i += 1) {
    if (wordToChunkId.has(i)) continue;

    const maxTry = Math.min(index.maxLen, wordTokens.length - i);
    let matchedEntry: CompiledPhraseEntry | null = null;
    let matchedLen = 0;
    let usedParticiple = false;

    for (let len = maxTry; len >= 2; len -= 1) {
      // Herhangi bir kelime zaten atanmışsa veya arada noktalama varsa atla
      let blocked = false;
      for (let k = 0; k < len; k += 1) {
        if (wordToChunkId.has(i + k)) {
          blocked = true;
          break;
        }
        if (
          k > 0 &&
          hasPunctuationBetween(
            tokens,
            wordTokens[i + k - 1].tokenIdx,
            wordTokens[i + k].tokenIdx
          )
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      const slice = wordTokens.slice(i, i + len);
      const norms = slice.map((w) => w.norm);
      const exactKey = norms.join(" ");

      // 2a. Birebir eşleşme
      const exactHit = index.exactByKey.get(exactKey);
      if (exactHit && passesGuard(exactHit, i, i + len - 1, wordTokens, tokens)) {
        matchedEntry = exactHit;
        matchedLen = len;
        usedParticiple = false;
        break;
      }

      // 2b. İlk kelime çekimli fiil eşleşmesi (burned out, ran out of, getting along with, made sure...)
      const tail = norms.slice(1).join(" ");
      const verbCands = getVerbBaseCandidates(slice[0].text);
      for (const cand of verbCands) {
        if (cand.lemma === norms[0]) continue;
        const hit = index.verbLedByKey.get(`${cand.lemma} ${tail}`);
        if (hit && passesGuard(hit, i, i + len - 1, wordTokens, tokens)) {
          matchedEntry = hit;
          matchedLen = len;
          usedParticiple = Boolean(
            cand.isParticiple &&
              hit.participleTr &&
              isParticipialContext(i, wordTokens)
          );
          break;
        }
      }
      if (matchedEntry) break;

      // 2c. Son kelime çoğul isim eşleşmesi (credit cards -> credit card, rush hours -> rush hour)
      const headPrefix = norms.slice(0, -1).join(" ");
      const nounCands = getNounBaseCandidates(slice[len - 1].text);
      for (const cand of nounCands) {
        if (cand === norms[len - 1]) continue;
        const hit = index.nounPluralByKey.get(`${headPrefix} ${cand}`);
        if (hit && passesGuard(hit, i, i + len - 1, wordTokens, tokens)) {
          matchedEntry = hit;
          matchedLen = len;
          usedParticiple = false;
          break;
        }
      }
      if (matchedEntry) break;

      // 2d. Hem ilk kelime fiil çekimli HEM son kelime çoğul (made decisions, broke records)
      if (len >= 2 && verbCands.length > 1 && nounCands.length > 1) {
        const middle = len > 2 ? `${norms.slice(1, -1).join(" ")} ` : "";
        let comboHit: CompiledPhraseEntry | null = null;
        for (const vc of verbCands) {
          for (const nc of nounCands) {
            if (vc.lemma === norms[0] && nc === norms[len - 1]) continue;
            const candidate = index.verbLedByKey.get(`${vc.lemma} ${middle}${nc}`);
            if (
              candidate &&
              candidate.nounPlural &&
              passesGuard(candidate, i, i + len - 1, wordTokens, tokens)
            ) {
              comboHit = candidate;
              break;
            }
          }
          if (comboHit) break;
        }
        if (comboHit) {
          matchedEntry = comboHit;
          matchedLen = len;
          usedParticiple = false;
          break;
        }
      }
    }

    if (matchedEntry && matchedLen >= 2) {
      const indices: number[] = [];
      const surfaceParts: string[] = [];
      for (let k = 0; k < matchedLen; k += 1) {
        indices.push(i + k);
        surfaceParts.push(wordTokens[i + k].text);
      }
      const surface = surfaceParts.join(" ");
      const chunkId = `chunk-mwe-${i}-${i + matchedLen - 1}`;
      registerChunk({
        id: chunkId,
        wordIndices: indices,
        componentSurfaces: surfaceParts,
        surface,
        canonical: matchedEntry.canonical,
        tr:
          usedParticiple && matchedEntry.participleTr
            ? matchedEntry.participleTr
            : matchedEntry.tr,
        category: matchedEntry.category,
        categoryLabel: PHRASE_CATEGORY_LABELS[matchedEntry.category],
        track: matchedEntry.track,
        speakText: surface,
        note: matchedEntry.note,
        isSeparable: false,
        isCardTarget: false,
        usedParticiple,
      });
      i += matchedLen - 1;
    }
  }

  // --- ÖNCELİK 3: Ayrılabilir deyimsel fiiller (arada 1–3 sözcük, sıfır noktalama/bağlaç) ---
  for (let i = 0; i < wordTokens.length; i += 1) {
    if (wordToChunkId.has(i)) continue;

    // Belirteç/iyelik önündeki sıfat-fiil (örn. "their broken flat tire in the rain") fiil değildir
    if (i > 0 && ATTRIB_ADJ_PREV_DETERMINERS.has(wordTokens[i - 1].norm)) {
      continue;
    }

    // Soru yardımcı fiili ("did you make it up?", "How did the speaker sum up...") ana fiil olan "do up" değildir!
    if (
      AUX_DO_FORMS.has(wordTokens[i].norm) &&
      i + 1 < wordTokens.length &&
      SUBJECT_STARTERS_AFTER_DO.has(wordTokens[i + 1].norm)
    ) {
      continue;
    }

    const verbCands = getVerbBaseCandidates(wordTokens[i].text);
    for (let gap = 1; gap <= 3; gap += 1) {
      const partIdx = i + gap + 1;
      if (partIdx >= wordTokens.length) break;
      if (wordToChunkId.has(partIdx)) continue;

      // Arada sadece tek bir zarf varsa ("ran quickly up", "ran straight over") bu nesneli ayrılabilir PV değildir
      if (
        gap === 1 &&
        (wordTokens[i + 1].norm.endsWith("ly") ||
          SEPARABLE_ADVERB_GAP_BLOCKERS.has(wordTokens[i + 1].norm))
      ) {
        continue;
      }

      // Arada noktalama veya cümlecik kırıcı sözcük varsa ayrılabilir eşleştirme yapma
      if (
        hasPunctuationBetween(
          tokens,
          wordTokens[i].tokenIdx,
          wordTokens[partIdx].tokenIdx
        )
      ) {
        break;
      }

      let hasBreaker = false;
      for (let m = i + 1; m < partIdx; m += 1) {
        const midNorm = wordTokens[m].norm;
        if (
          SEPARABLE_CLAUSE_BREAKERS.has(midNorm) ||
          INTERVENING_PARTICLE_BLOCKERS.has(midNorm)
        ) {
          hasBreaker = true;
          break;
        }
      }
      if (hasBreaker) break;

      const particleNorm = wordTokens[partIdx].norm;

      // "cooled cooking oil down the kitchen drain" gibi yönelme edatı "down the [path/drain]" ayrılabilir PV değildir
      if (
        particleNorm === "down" &&
        partIdx + 1 < wordTokens.length &&
        ATTRIB_ADJ_PREV_DETERMINERS.has(wordTokens[partIdx + 1].norm)
      ) {
        let isLiteralDownPath = false;
        for (
          let k = partIdx + 2;
          k <= Math.min(wordTokens.length - 1, partIdx + 4);
          k += 1
        ) {
          if (DOWN_PREPOSITION_NOUNS.has(wordTokens[k].norm)) {
            isLiteralDownPath = true;
            break;
          }
        }
        if (isLiteralDownPath) continue;
      }

      // Aradaki daha yakın bir fiil aynı edatla ayrılabilir PV oluşturabiliyorsa ("did you make it up"), daha yakın fiile bırak!
      let closerVerbMatchesParticle = false;
      for (let m = i + 1; m < partIdx - 1; m += 1) {
        const innerCands = getVerbBaseCandidates(wordTokens[m].text);
        if (
          innerCands.some((ic) =>
            index.separableByKey.has(`${ic.lemma} ${particleNorm}`)
          )
        ) {
          closerVerbMatchesParticle = true;
          break;
        }
      }
      if (closerVerbMatchesParticle) continue;

      // Belirsiz edatlar (in, on, over, through, by, across...) arkasında isim/belirteç varsa edat öbeğidir ("in May", "across the room"), ayrılabilir PV değildir!
      if (AMBIGUOUS_SEPARABLE_PARTICLES.has(particleNorm)) {
        const nextAfterPart = wordTokens[partIdx + 1];
        const endsWithPunct =
          !nextAfterPart ||
          hasPunctuationBetween(
            tokens,
            wordTokens[partIdx].tokenIdx,
            nextAfterPart.tokenIdx
          );
        if (
          !endsWithPunct &&
          nextAfterPart &&
          !ALLOWED_AFTER_AMBIGUOUS_PARTICLE.has(nextAfterPart.norm)
        ) {
          continue;
        }
      }

      let sepMatch: CompiledPhraseEntry | null = null;
      for (const vc of verbCands) {
        const hit = index.separableByKey.get(`${vc.lemma} ${particleNorm}`);
        if (hit) {
          sepMatch = hit;
          break;
        }
      }

      if (sepMatch) {
        const chunkId = `chunk-sep-${i}-${partIdx}`;
        registerChunk({
          id: chunkId,
          wordIndices: [i, partIdx],
          componentSurfaces: [wordTokens[i].text, wordTokens[partIdx].text],
          surface: `${wordTokens[i].text} … ${wordTokens[partIdx].text}`,
          canonical: sepMatch.canonical,
          tr: sepMatch.tr,
          category: sepMatch.category,
          categoryLabel: PHRASE_CATEGORY_LABELS[sepMatch.category],
          track: sepMatch.track,
          speakText: sepMatch.canonical,
          note: sepMatch.note,
          isSeparable: true,
          isCardTarget: false,
        });
        break;
      }
    }
  }

  // Tokenlara chunkId bilgisini işle
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.isWord) {
      t.chunkId = wordToChunkId.get(t.wordIndex);
    }
  }

  const result: AnalyzedSentence = { tokens, chunks, wordToChunkId };
  if (cache.size >= MAX_SENTENCE_CHUNK_CACHE) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(cacheKey, result);
  return result;
}

/**
 * Bir çok kelimeli kalıp için bütüncül Türkçe anlamı VE içindeki her bir kelimenin
 * ayrı ayrı Türkçe kırılımını (çekim + kök + phrasal edat sezgisi dahil) üretir.
 */
export function lookupPhraseChunk(
  chunk: SentenceChunkSpan,
  bundle: LexiconBundle | null,
  sentence: string
): WordLookupResult {
  const sentenceWords = tokenizeTextChunk(sentence, false).filter((t) => t.isWord);

  const components: WordComponentBreakdown[] = chunk.wordIndices.map(
    (wordIndex, posInChunk) => {
      const rawSurface =
        chunk.componentSurfaces[posInChunk] ?? sentenceWords[wordIndex]?.text ?? "";
      const norm = normalizeWord(rawSurface);
      const single = lookupEnglishWord(rawSurface, bundle, {
        sentence,
        wordIndex,
      });

      let roleNote: string | undefined;

      // Deyimsel fiillerde edat/zarf parçası (out, up, away, off...) için yön/anlam sezgisi
      if (
        chunk.category === "phrasal_verb" &&
        posInChunk > 0 &&
        PARTICLE_INTUITION[norm]
      ) {
        roleNote = `edat sezgisi: ${PARTICLE_INTUITION[norm]}`;
      } else if (
        single.isInflected &&
        single.lemma.toLowerCase() !== rawSurface.toLowerCase()
      ) {
        if (chunk.usedParticiple && posInChunk === 0) {
          roleNote = `'${single.lemma}' fiilinin geçmiş / sıfat-fiil hâli`;
        } else if (single.inflectionLabel) {
          roleNote = `'${single.lemma}' kökünün ${single.inflectionLabel} biçimi`;
        }
      }

      return {
        surface: rawSurface,
        lemma: single.lemma,
        tr: single.tr,
        pos: single.pos,
        track: single.track,
        isInflected: single.isInflected,
        inflectionLabel: single.inflectionLabel,
        roleNote,
      };
    }
  );

  const normalizedSurface = normalizeWord(chunk.surface.replace(/\s*…\s*/g, " "));
  const normalizedCanonical = normalizeWord(chunk.canonical);
  const isInflected = normalizedSurface !== normalizedCanonical;

  return {
    surface: chunk.surface,
    lemma: chunk.canonical,
    tr: chunk.tr,
    track: chunk.track,
    isInflected,
    alternatives: [],
    isPhrase: true,
    phraseCategoryLabel: chunk.categoryLabel,
    phraseNote: chunk.note,
    speakText: chunk.speakText,
    components,
    found: true,
  };
}

