import type { IndexedSentenceToken, SentenceChunkSpan } from "./phrase-chunks";
import { tokenizeTextChunk } from "./word-lookup";

export type ImportantWordTone = 0 | 1 | 2 | 3;

export type WordReadingState = "idle" | "spoken" | "active" | "upcoming";

export interface SentenceWordSpan {
  wordIndex: number;
  text: string;
  charStart: number;
  charEnd: number;
  startMs: number;
  endMs: number;
  weight: number;
  pauseAfterWeight: number;
}

export interface SentenceWordTimeline {
  text: string;
  words: SentenceWordSpan[];
  totalDurationMs: number;
  leadSilenceMs: number;
  voicedDurationMs: number;
}

export interface WordToneAssignment {
  role: "target" | "important" | "function";
  tone?: ImportantWordTone;
}

export interface DialogueTurnRange {
  startWordIndex: number;
  wordCount: number;
  endWordIndex: number;
}

/**
 * İngilizce işlev / bağlayıcı kelimeler (tanımlıklar, temel zamirler, yardımcı fiiller,
 * kısa edatlar ve bağlaçlar). Görsel okuma rehberinde arka planda sakin kalarak
 * anlamı taşıyan önemli kelimelerin göz tarafından anında ayırt edilmesini sağlar.
 */
const ENGLISH_FUNCTION_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "nor",
  "so",
  "yet",
  "for",
  "of",
  "in",
  "on",
  "at",
  "to",
  "from",
  "by",
  "with",
  "as",
  "into",
  "onto",
  "upon",
  "out",
  "up",
  "off",
  "over",
  "under",
  "about",
  "than",
  "then",
  "that",
  "this",
  "these",
  "those",
  "there",
  "here",
  "it",
  "its",
  "it's",
  "i",
  "i'm",
  "i've",
  "i'd",
  "i'll",
  "me",
  "my",
  "mine",
  "you",
  "you're",
  "you've",
  "you'd",
  "you'll",
  "your",
  "yours",
  "he",
  "he's",
  "he'd",
  "he'll",
  "him",
  "his",
  "she",
  "she's",
  "she'd",
  "she'll",
  "her",
  "hers",
  "we",
  "we're",
  "we've",
  "we'd",
  "we'll",
  "us",
  "our",
  "ours",
  "they",
  "they're",
  "they've",
  "they'd",
  "they'll",
  "them",
  "their",
  "theirs",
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
  "shall",
  "should",
  "can",
  "could",
  "may",
  "might",
  "must",
  "not",
  "no",
  "if",
  "when",
  "while",
  "where",
  "who",
  "whom",
  "whose",
  "which",
  "what",
  "how",
  "why",
  "some",
  "any",
  "each",
  "every",
  "all",
  "both",
  "many",
  "much",
  "more",
  "most",
  "few",
  "very",
  "too",
  "just",
  "also",
  "even",
  "still",
  "only",
  "such",
  "own",
  "other",
  "another",
  "into",
  "through",
  "during",
  "before",
  "after",
  "between",
  "without",
  "within",
  "against",
  "toward",
  "towards",
  "around",
  "across",
  "along",
  "since",
  "until",
  "because",
  "although",
  "though",
  "whether",
]);

function normalizeTokenWord(raw: string): string {
  return raw.replace(/’/g, "'").toLowerCase().trim();
}

/**
 * Bir İngilizce kelimenin yaklaşık hece sayısını çevrimdışı kural setiyle hesaplar.
 * Sesli okuma zaman çizelgesinde uzun çok heceli kelimelere ("contemporary",
 * "acrobatics") kısa işlev kelimelerinden ("the", "of") orantılı olarak daha
 * fazla süre ayrılmasını sağlar.
 */
export function estimateEnglishSyllables(word: string): number {
  const clean = normalizeTokenWord(word).replace(/[^a-z0-9]/g, "");
  if (!clean) return 1;
  if (/^\d+$/.test(clean)) {
    return Math.max(1, Math.min(4, Math.ceil(clean.length * 0.75)));
  }
  if (clean.length <= 2) return 1;

  let core = clean;
  // Sessiz sondaki "e" (ancak "le" ünsüz + le kombinasyonu bir hece taşır: table, subtle)
  if (core.endsWith("e") && !/[bcdfghjklmnpqrstvwxyz]le$/.test(core) && core.length > 3) {
    core = core.slice(0, -1);
  }
  // Düzenli -ed bitişi yalnızca t/d sonrası ekstra hece üretir (wanted, needed)
  if (core.endsWith("ed") && !/[td]ed$/.test(core) && core.length > 4) {
    core = core.slice(0, -2);
  }

  const vowelGroups = core.match(/[aeiouy]+/g);
  const count = vowelGroups ? vowelGroups.length : 1;
  return Math.max(1, Math.min(8, count));
}

/**
 * Bir kelimenin doğal İngilizce okunuşundaki görece süre ağırlığını hesaplar.
 */
export function estimateEnglishWordWeight(word: string): number {
  const lower = normalizeTokenWord(word);
  if (!lower) return 1;

  const isFunction = ENGLISH_FUNCTION_WORDS.has(lower);
  const syllables = estimateEnglishSyllables(lower);
  const letterCount = lower.replace(/[^a-z0-9]/g, "").length;

  if (isFunction && syllables === 1) {
    return 0.68 + Math.min(0.24, letterCount * 0.05);
  }

  // İçerik kelimeleri vurgu ve ünsüz kümeleri nedeniyle hece başına daha uzun sürer.
  const base = isFunction ? 0.78 : 0.92;
  return Number((base + syllables * 0.56 + Math.min(0.65, letterCount * 0.035)).toFixed(3));
}

function estimateGapPauseWeight(gapText: string, isLastWord: boolean): number {
  if (isLastWord || !gapText) return 0;
  if (/[.!?…]/.test(gapText)) {
    return 1.6;
  }
  if (/[;:,—–]/.test(gapText)) {
    return 0.85;
  }
  return 0;
}

/**
 * Verilen cümlenin hece + noktalama ağırlıklı tahmini okuma süresini (ms) döner.
 * Web Speech API'nin `onboundary` olayı desteklemediği tarayıcılar için güvenilir
 * geri dönüş saati olarak kullanılır.
 */
export function estimateSentenceDurationMs(text: string, rate: number): number {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return 0;

  const tokens = tokenizeTextChunk(clean, false);
  const wordTokens = tokens.filter((t) => t.isWord);
  if (wordTokens.length === 0) return 600;

  let totalWeight = 0;
  let wordCounter = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (!tok.isWord) continue;
    const isLast = wordCounter === wordTokens.length - 1;
    const nextGap = !tokens[i + 1]?.isWord ? tokens[i + 1]?.text ?? "" : "";
    totalWeight +=
      estimateEnglishWordWeight(tok.text) +
      estimateGapPauseWeight(nextGap, isLast);
    wordCounter += 1;
  }

  const safeRate = Math.max(0.55, Math.min(1.5, rate || 1));
  // Doğal İngilizce okuma hızı: birim ağırlık başına ~185 ms (1× hızda ~145–160 WPM)
  const rawMs = (totalWeight * 185 + 220) / safeRate;
  return Math.max(480, Math.round(rawMs));
}

/**
 * Cümleyi `InteractiveSentence` ile birebir aynı kelime indekslerine böler ve
 * verilen toplam/sesli süre üzerine hece + noktalama ağırlıklı zaman çizelgesi kurar.
 */
export function buildSentenceWordTimeline(
  text: string,
  options: {
    totalDurationMs: number;
    leadSilenceMs?: number;
    tailSilenceMs?: number;
  }
): SentenceWordTimeline {
  const leadSilenceMs = Math.max(0, Math.round(options.leadSilenceMs ?? 0));
  const tailSilenceMs = Math.max(0, Math.round(options.tailSilenceMs ?? 0));
  const totalDurationMs = Math.max(120, Math.round(options.totalDurationMs));
  const voicedDurationMs = Math.max(
    120,
    totalDurationMs - leadSilenceMs - tailSilenceMs
  );

  const rawTokens = tokenizeTextChunk(text, false);
  const extracted: Array<{
    wordIndex: number;
    text: string;
    charStart: number;
    charEnd: number;
    weight: number;
    pauseAfterWeight: number;
  }> = [];

  let cursor = 0;
  let wordIndex = 0;
  for (let i = 0; i < rawTokens.length; i += 1) {
    const tok = rawTokens[i];
    const start = cursor;
    const end = cursor + tok.text.length;
    cursor = end;

    if (!tok.isWord) continue;

    // Bu kelimeden sonraki bir sonraki kelimeye kadar olan tüm noktalama/boşluğu topla
    let gap = "";
    let j = i + 1;
    while (j < rawTokens.length && !rawTokens[j].isWord) {
      gap += rawTokens[j].text;
      j += 1;
    }
    const isLast = j >= rawTokens.length;

    extracted.push({
      wordIndex,
      text: tok.text,
      charStart: start,
      charEnd: end,
      weight: estimateEnglishWordWeight(tok.text),
      pauseAfterWeight: estimateGapPauseWeight(gap, isLast),
    });
    wordIndex += 1;
  }

  if (extracted.length === 0) {
    return {
      text,
      words: [],
      totalDurationMs,
      leadSilenceMs,
      voicedDurationMs,
    };
  }

  const totalWeight = extracted.reduce(
    (sum, w) => sum + w.weight + w.pauseAfterWeight,
    0
  );
  const safeTotalWeight = totalWeight > 0 ? totalWeight : extracted.length;

  let accWeight = 0;
  const words: SentenceWordSpan[] = extracted.map((item, idx) => {
    const startMs = leadSilenceMs + (accWeight / safeTotalWeight) * voicedDurationMs;
    accWeight += item.weight + item.pauseAfterWeight;
    const endMs =
      idx === extracted.length - 1
        ? leadSilenceMs + voicedDurationMs
        : leadSilenceMs + (accWeight / safeTotalWeight) * voicedDurationMs;

    return {
      ...item,
      startMs: Math.round(startMs),
      endMs: Math.round(endMs),
    };
  });

  return {
    text,
    words,
    totalDurationMs,
    leadSilenceMs,
    voicedDurationMs,
  };
}

/**
 * Oynatılan sesin anlık zaman damgasını (ms) cümledeki aktif kelime indeksine
 * ve 0..1 ilerleme oranına çevirir.
 */
export function findActiveWordAtTime(
  timeline: SentenceWordTimeline,
  elapsedMs: number
): { activeWordIndex: number; progress: number } {
  const { words, leadSilenceMs, voicedDurationMs } = timeline;
  if (words.length === 0) {
    return { activeWordIndex: -1, progress: 0 };
  }

  const safeElapsed = Math.max(0, elapsedMs);
  const progress = Math.max(
    0,
    Math.min(1, (safeElapsed - leadSilenceMs) / Math.max(1, voicedDurationMs))
  );

  // İlk kelime başlangıç sessizliği boyunca da hemen vurgulanır (gecikme hissi oluşmaz).
  if (safeElapsed <= words[0].endMs) {
    return { activeWordIndex: 0, progress: Math.max(progress, 0.02) };
  }

  for (let i = 1; i < words.length; i += 1) {
    const w = words[i];
    if (safeElapsed < w.endMs) {
      return { activeWordIndex: w.wordIndex, progress };
    }
  }

  return {
    activeWordIndex: words[words.length - 1].wordIndex,
    progress: 1,
  };
}

/**
 * Web Speech API `onboundary` olayından gelen karakter konumunu (`charIndex`)
 * kesin kelime indeksine ve ilerleme oranına eşler.
 */
export function findWordIndexByCharOffset(
  timeline: SentenceWordTimeline,
  charIndex: number
): { activeWordIndex: number; progress: number } {
  const { words } = timeline;
  if (words.length === 0) {
    return { activeWordIndex: -1, progress: 0 };
  }

  const safeChar = Math.max(0, Math.floor(charIndex));
  let matched = 0;

  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    if (safeChar >= w.charStart && safeChar < w.charEnd) {
      matched = w.wordIndex;
      break;
    }
    if (safeChar >= w.charStart) {
      matched = w.wordIndex;
    } else {
      break;
    }
  }

  const progress =
    words.length <= 1 ? 1 : (matched + 1) / words.length;

  return {
    activeWordIndex: matched,
    progress: Math.max(0.04, Math.min(1, progress)),
  };
}

/**
 * Bir kelimenin anlam taşıyan önemli (içerik) kelime olup olmadığını belirler.
 */
export function isImportantContentWord(rawWord: string): boolean {
  const lower = normalizeTokenWord(rawWord);
  if (!lower) return false;
  if (ENGLISH_FUNCTION_WORDS.has(lower)) return false;

  // Olumsuz kısaltmalar ("don't", "can't", "won't", "isn't", "never") anlamı tersine
  // çevirdiği için her zaman önemli kelime sayılır.
  if (lower.endsWith("n't") || lower === "never") return true;

  const letters = lower.replace(/[^a-z0-9]/g, "");
  if (letters.length <= 1) return false;
  if (/^\d+$/.test(letters)) return true;

  return letters.length >= 3 || /^(go|do|ok)$/i.test(letters);
}

/**
 * Cümledeki her kelime token'ına okuma rehberi rolü ve (önemli kelimeyse) ardışık
 * önemli kelimelerle çakışmayan dengeli 4 tonlu renk indeksi atar.
 *
 * Kurallar:
 * - Kartın hedef kelimesi (`token.isHighlighted`) daima `"target"` olarak ayrılır
 *   (altın vurgu + alt çizgi bozulmaz).
 * - Çok kelimeli bir kalıba (`chunkId`) ait kelimeler aynı tonu paylaşarak görsel
 *   bütünlük oluşturur.
 * - Bağlayıcı/işlev kelimeler (`the`, `of`, `have`, `in`...) `"function"` olur ve
 *   gözü yormadan geri çekilir.
 */
export function assignImportantWordTones(
  tokens: readonly IndexedSentenceToken[],
  chunks: ReadonlyMap<string, SentenceChunkSpan>
): Map<number, WordToneAssignment> {
  const result = new Map<number, WordToneAssignment>();
  const chunkToneCache = new Map<string, ImportantWordTone>();
  let nextTone = 0;

  const allocTone = (): ImportantWordTone => {
    const tone = (nextTone % 4) as ImportantWordTone;
    nextTone += 1;
    return tone;
  };

  for (const token of tokens) {
    if (!token.isWord || token.wordIndex < 0) continue;

    if (token.isHighlighted) {
      result.set(token.wordIndex, { role: "target" });
      continue;
    }

    if (token.chunkId && chunks.has(token.chunkId)) {
      const existing = chunkToneCache.get(token.chunkId);
      const tone = existing ?? allocTone();
      if (existing === undefined) {
        chunkToneCache.set(token.chunkId, tone);
      }
      result.set(token.wordIndex, { role: "important", tone });
      continue;
    }

    if (isImportantContentWord(token.text)) {
      result.set(token.wordIndex, { role: "important", tone: allocTone() });
    } else {
      result.set(token.wordIndex, { role: "function" });
    }
  }

  return result;
}

/**
 * Mini diyalog satırlarının (`A:`, `B:`...) birleşik okuma metni içindeki
 * başlangıç ve bitiş kelime indeks aralıklarını hesaplar.
 */
export function computeDialogueTurnWordOffsets(
  turns: ReadonlyArray<{ en: string }>
): DialogueTurnRange[] {
  const ranges: DialogueTurnRange[] = [];
  let offset = 0;

  for (const turn of turns) {
    const wordCount = tokenizeTextChunk(turn.en, false).filter(
      (t) => t.isWord
    ).length;
    ranges.push({
      startWordIndex: offset,
      wordCount,
      endWordIndex: offset + Math.max(0, wordCount - 1),
    });
    offset += wordCount;
  }

  return ranges;
}

/**
 * Verilen kelimenin aktif okuma oturumuna göre durumunu ("idle" | "spoken" |
 * "active" | "upcoming") belirler.
 */
export function resolveWordReadingState(
  globalWordIndex: number,
  activeWordIndex: number | null
): WordReadingState {
  if (activeWordIndex === null || activeWordIndex < 0) return "idle";
  if (globalWordIndex === activeWordIndex) return "active";
  if (globalWordIndex < activeWordIndex) return "spoken";
  return "upcoming";
}
