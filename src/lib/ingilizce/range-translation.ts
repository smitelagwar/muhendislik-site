import {
  analyzeSentenceChunks,
  lookupPhraseChunk,
  type IndexedSentenceToken,
} from "./phrase-chunks";
import {
  analyzeSentenceBlocks,
  canAnalyzeSentenceBlocks,
} from "./sentence-blocks";
import {
  buildBidirectionalSentenceAlignment,
  normalizeTurkish,
  tokenizeTurkishSentence,
  type TurkishSentenceToken,
} from "./turkish-alignment";
import type { LexiconBundle, LexiconItem } from "./types";
import { lookupEnglishWord } from "./word-lookup";

/** Basılı tutarak aralık seçimini otomatik aktifleştirme süresi (ms). */
export const RANGE_LONG_PRESS_MS = 220;

/** Basılı tutma süresi dolmadan parmak bu mesafeden (px) fazla oynarsa kart/sayfa kaydırmaya bırakılır. */
export const RANGE_LONG_PRESS_CANCEL_PX = 14;

export interface NormalizedTokenRange {
  start: number;
  end: number;
  indices: number[];
  count: number;
}

export function normalizeTokenRange(
  anchorIndex: number,
  currentIndex: number
): NormalizedTokenRange {
  const start = Math.min(anchorIndex, currentIndex);
  const end = Math.max(anchorIndex, currentIndex);
  const indices: number[] = [];
  for (let i = start; i <= end; i += 1) {
    indices.push(i);
  }
  return { start, end, indices, count: indices.length };
}

export interface RangeTranslationResult {
  direction: "en-to-tr" | "tr-to-en";
  /** Seçilen veya eşleşen İngilizce ifade (başlık ve telaffuz kaynağı) */
  enText: string;
  /** Yalnızca seçilen/eşleşen İngilizce ifadenin seslendirme metni */
  speakText: string;
  /** Cümledeki 0-tabanlı İngilizce kelime indeksleri (artan sırada) */
  enWordIndices: number[];
  /** Bağlamsal veya seçilen Türkçe karşılık */
  trText: string;
  /** Türkçe çevirideki 0-tabanlı kelime indeksleri (artan sırada) */
  trWordIndices: number[];
  /** Bağlamsal çevirinin cümle hizalamasından gelip gelmediği */
  found: boolean;
}

const ENGLISH_BRIDGE_WORDS = new Set([
  "a",
  "an",
  "the",
  "of",
  "to",
  "in",
  "on",
  "at",
  "by",
  "for",
  "with",
  "from",
  "into",
  "onto",
  "out",
  "up",
  "down",
  "about",
  "over",
  "under",
  "through",
  "after",
  "before",
  "between",
  "during",
  "without",
  "as",
  "and",
  "or",
  "but",
  "nor",
  "so",
  "very",
  "not",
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
  "is",
  "am",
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
]);

const ENGLISH_LEADING_DETERMINERS = new Set([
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

const ENGLISH_LEADING_PREPOSITIONS = new Set([
  "from",
  "in",
  "on",
  "at",
  "to",
  "for",
  "with",
  "by",
  "of",
  "into",
  "onto",
  "about",
  "as",
  "through",
  "during",
  "without",
  "under",
  "over",
  "after",
  "before",
  "between",
  "around",
  "near",
  "against",
  "toward",
  "towards",
]);

const TURKISH_CASE_SUFFIX_RE =
  /(?:dan|den|tan|ten|da|de|ta|te|daki|deki|taki|teki|ki|yla|yle|la|le|nın|nin|nun|nün|ın|in|un|ün|ya|ye|a|e)$/;

const TURKISH_POSTPOSITIONS = new Set([
  "için",
  "ile",
  "gibi",
  "kadar",
  "hakkında",
  "boyunca",
  "sonra",
  "önce",
  "altında",
  "üstünde",
  "üzerinde",
  "içinde",
  "dışında",
  "yanında",
  "kenarında",
  "kenarındaki",
  "karşı",
  "doğru",
  "göre",
  "boyu",
  "beri",
  "itibaren",
  "rağmen",
  "dolayı",
]);

const EN_TO_TR_FUNCTION_HINTS: ReadonlyArray<{
  en: ReadonlySet<string>;
  tr: ReadonlySet<string>;
}> = [
  { en: new Set(["a", "an"]), tr: new Set(["bir"]) },
  { en: new Set(["this", "these"]), tr: new Set(["bu", "bunlar"]) },
  { en: new Set(["that", "those"]), tr: new Set(["şu", "o", "şunlar", "onlar"]) },
  { en: new Set(["my"]), tr: new Set(["benim"]) },
  { en: new Set(["your"]), tr: new Set(["senin", "sizin"]) },
  { en: new Set(["his", "her", "its"]), tr: new Set(["onun"]) },
  { en: new Set(["our"]), tr: new Set(["bizim"]) },
  { en: new Set(["their"]), tr: new Set(["onların"]) },
  { en: new Set(["for"]), tr: new Set(["için"]) },
  { en: new Set(["with"]), tr: new Set(["ile", "birlikte"]) },
  { en: new Set(["without"]), tr: new Set(["olmadan", "sız", "siz"]) },
  { en: new Set(["like", "as"]), tr: new Set(["gibi", "olarak"]) },
  { en: new Set(["very", "so", "really", "too"]), tr: new Set(["çok", "oldukça", "gerçekten", "fazla"]) },
  { en: new Set(["many", "much", "lot", "lots"]), tr: new Set(["fazla", "çok", "birçok", "pek"]) },
  { en: new Set(["more"]), tr: new Set(["daha"]) },
  { en: new Set(["most"]), tr: new Set(["en"]) },
  { en: new Set(["all", "whole", "entire"]), tr: new Set(["bütün", "tüm", "tümü", "hepsi"]) },
  { en: new Set(["every", "each"]), tr: new Set(["her"]) },
  { en: new Set(["not", "never", "no"]), tr: new Set(["değil", "hiç", "asla"]) },
  { en: new Set(["and"]), tr: new Set(["ve"]) },
  { en: new Set(["or"]), tr: new Set(["veya", "ya", "yada"]) },
  { en: new Set(["but"]), tr: new Set(["ama", "fakat", "ancak"]) },
  { en: new Set(["in", "inside"]), tr: new Set(["içinde", "içindeki"]) },
  { en: new Set(["on", "above", "over"]), tr: new Set(["üstünde", "üzerinde", "üzerindeki"]) },
  { en: new Set(["under", "below"]), tr: new Set(["altında", "altındaki"]) },
  { en: new Set(["after"]), tr: new Set(["sonra", "sonraki"]) },
  { en: new Set(["before"]), tr: new Set(["önce", "önceki"]) },
  { en: new Set(["about"]), tr: new Set(["hakkında", "yaklaşık"]) },
];

export function cleanTextForRangeSpeech(raw: string): string {
  return raw
    .replace(/^[\s"'“”‘’()[\]—–\-.,;:!?]+/, "")
    .replace(/[\s"'“”‘’()[\]—–\-.,;:!?]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractContiguousTokenRun(
  tokens: ReadonlyArray<{ text: string; isWord: boolean; wordIndex: number }>,
  startWordIndex: number,
  endWordIndex: number
): string {
  let firstTokIdx = -1;
  let lastTokIdx = -1;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (!t.isWord) continue;
    if (t.wordIndex === startWordIndex && firstTokIdx === -1) {
      firstTokIdx = i;
    }
    if (t.wordIndex === endWordIndex) {
      lastTokIdx = i;
    }
  }
  if (firstTokIdx === -1 || lastTokIdx === -1 || lastTokIdx < firstTokIdx) {
    return "";
  }
  let out = "";
  for (let i = firstTokIdx; i <= lastTokIdx; i += 1) {
    out += tokens[i].text;
  }
  return out.replace(/\s+/g, " ").trim();
}

function extractRunsText(
  tokens: ReadonlyArray<{ text: string; isWord: boolean; wordIndex: number }>,
  sortedWordIndices: readonly number[]
): string {
  if (sortedWordIndices.length === 0) return "";
  const runs: Array<[number, number]> = [];
  let runStart = sortedWordIndices[0];
  let runEnd = sortedWordIndices[0];

  for (let i = 1; i < sortedWordIndices.length; i += 1) {
    const idx = sortedWordIndices[i];
    if (idx === runEnd + 1) {
      runEnd = idx;
    } else {
      runs.push([runStart, runEnd]);
      runStart = idx;
      runEnd = idx;
    }
  }
  runs.push([runStart, runEnd]);

  return runs
    .map(([s, e]) => extractContiguousTokenRun(tokens, s, e))
    .filter(Boolean)
    .join(" … ");
}

function buildFallbackTurkishGloss(
  enTokens: readonly IndexedSentenceToken[],
  startWordIndex: number,
  endWordIndex: number,
  englishSentence: string,
  bundle: LexiconBundle | null,
  contextItem?: LexiconItem
): string {
  const parts: string[] = [];
  const seen = new Set<string>();

  for (const tok of enTokens) {
    if (!tok.isWord) continue;
    if (tok.wordIndex < startWordIndex || tok.wordIndex > endWordIndex) continue;
    const lookup = lookupEnglishWord(tok.text, bundle, {
      sentence: englishSentence,
      wordIndex: tok.wordIndex,
      contextItem,
    });
    if (!lookup.found || !lookup.tr) continue;
    const primary = lookup.tr.split(/[,;]/)[0]?.trim();
    if (!primary) continue;
    const key = normalizeTurkish(primary);
    if (seen.has(key)) continue;
    seen.add(key);
    parts.push(primary);
  }

  return parts.join(" · ");
}

function hasTurkishCaseOrPostposition(
  trTokens: readonly TurkishSentenceToken[],
  trIndices: readonly number[]
): boolean {
  const indexSet = new Set(trIndices);
  for (const tok of trTokens) {
    if (!tok.isWord || !indexSet.has(tok.wordIndex)) continue;
    if (TURKISH_POSTPOSITIONS.has(tok.normalized)) return true;
    if (tok.normalized.length >= 4 && TURKISH_CASE_SUFFIX_RE.test(tok.normalized)) {
      return true;
    }
  }
  return false;
}

export interface TranslateEnglishRangeParams {
  englishSentence: string;
  turkishSentence?: string;
  startWordIndex: number;
  endWordIndex: number;
  bundle: LexiconBundle | null;
  targetWord?: string;
  contextItem?: LexiconItem;
}

/**
 * İngilizce cümlede kullanıcının sürükleyerek seçtiği serbest [start..end]
 * kelime aralığını %100 çevrimdışı olarak bağlamsal Türkçe çevirisiyle eşleştirir.
 */
export function translateEnglishRange(
  params: TranslateEnglishRangeParams
): RangeTranslationResult {
  const {
    englishSentence,
    turkishSentence,
    bundle,
    targetWord,
    contextItem,
  } = params;

  const analyzed = analyzeSentenceChunks(englishSentence, bundle, {
    targetWord,
    contextItem,
  });
  const enTokens = analyzed.tokens;
  const wordTokens = enTokens.filter((t) => t.isWord);
  const maxEnIdx =
    wordTokens.length > 0 ? wordTokens[wordTokens.length - 1].wordIndex : 0;

  const clampedStart = Math.max(
    0,
    Math.min(params.startWordIndex, params.endWordIndex, maxEnIdx)
  );
  const clampedEnd = Math.max(
    0,
    Math.min(Math.max(params.startWordIndex, params.endWordIndex), maxEnIdx)
  );
  const { indices: enWordIndices } = normalizeTokenRange(
    clampedStart,
    clampedEnd
  );
  const enSelectedSet = new Set(enWordIndices);

  const enText = extractContiguousTokenRun(enTokens, clampedStart, clampedEnd);
  const speakText = cleanTextForRangeSpeech(enText);

  // 1) Eğer seçim tam olarak tanınan tek bir çok kelimeli kalıpsa onun kesin anlamını da hazırla
  let exactChunkTr: string | null = null;
  for (const chunk of analyzed.chunks.values()) {
    if (
      chunk.wordIndices.length === enWordIndices.length &&
      chunk.wordIndices.every((wi) => enSelectedSet.has(wi))
    ) {
      const chunkLookup = lookupPhraseChunk(chunk, bundle, englishSentence);
      if (chunkLookup.found && chunkLookup.tr) {
        exactChunkTr = chunkLookup.tr;
      }
      break;
    }
  }

  let matchedTrIndices: number[] = [];
  let contextualTrText = "";

  if (turkishSentence && turkishSentence.trim().length > 0) {
    const trTokens = tokenizeTurkishSentence(turkishSentence);
    const trWordTokens = trTokens.filter((t) => t.isWord);
    const trWordMap = new Map<number, TurkishSentenceToken>();
    for (const t of trWordTokens) {
      trWordMap.set(t.wordIndex, t);
    }

    // Tam cümle seçildiyse (0..maxEnIdx) Türkçe çevirinin tamamını eksiksiz döndür
    if (clampedStart === 0 && clampedEnd === maxEnIdx && trWordTokens.length > 0) {
      return {
        direction: "en-to-tr",
        enText,
        speakText,
        enWordIndices,
        trText: turkishSentence.trim(),
        trWordIndices: trWordTokens.map((t) => t.wordIndex),
        found: true,
      };
    }

    const bidir = buildBidirectionalSentenceAlignment({
      englishSentence,
      turkishSentence,
      bundle,
      targetWord,
      contextItem,
    });

    // A) Çift yönlü kelime/kalıp hizalama birimlerinden seçili İngilizce aralığın kesin Türkçe karşılıklarını topla
    const matchedTrSet = new Set<number>();
    const claimedByOutsideTr = new Set<number>();

    for (const unit of bidir.englishUnits) {
      if (unit.matchedTurkishWordIndices.length === 0) continue;
      const overlapCount = unit.enWordIndices.filter((wi) =>
        enSelectedSet.has(wi)
      ).length;
      if (overlapCount === 0) {
        for (const ti of unit.matchedTurkishWordIndices) {
          claimedByOutsideTr.add(ti);
        }
        continue;
      }
      // Birimin tamamı veya yarıdan fazlası seçiliyse karşılıklarını ekle
      if (overlapCount * 2 >= unit.enWordIndices.length) {
        for (const ti of unit.matchedTurkishWordIndices) {
          matchedTrSet.add(ti);
        }
      }
    }

    // Ters haritada seçili İngilizce birime bağlanan Türkçe kelimeleri de koru
    for (const [trIdx, target] of bidir.turkishToEnglish.entries()) {
      const overlapCount = target.enWordIndices.filter((wi) =>
        enSelectedSet.has(wi)
      ).length;
      if (overlapCount === 0) {
        claimedByOutsideTr.add(trIdx);
      } else if (overlapCount * 2 >= target.enWordIndices.length) {
        matchedTrSet.add(trIdx);
        claimedByOutsideTr.delete(trIdx);
      }
    }

    // B) Bitişik eşleşmeler arasındaki sahipsiz 1–2 kelimelik Türkçe dilbilgisi boşluklarını köprüle
    const sortedInitial = Array.from(matchedTrSet).sort((a, b) => a - b);
    for (let i = 0; i < sortedInitial.length - 1; i += 1) {
      const left = sortedInitial[i];
      const right = sortedInitial[i + 1];
      if (right - left > 1 && right - left <= 3) {
        let allUnclaimed = true;
        for (let g = left + 1; g < right; g += 1) {
          if (claimedByOutsideTr.has(g)) {
            allUnclaimed = false;
            break;
          }
        }
        if (allUnclaimed) {
          for (let g = left + 1; g < right; g += 1) {
            matchedTrSet.add(g);
          }
        }
      }
    }

    // C) Seçili İngilizce aralıkta işlev/miktar/belirleyici kelimeler varsa bitişik sahipsiz Türkçe karşılıklarını (en fazla 2 kelime) ekle
    if (matchedTrSet.size > 0) {
      const selectedEnLower = new Set(
        wordTokens
          .filter((t) => enSelectedSet.has(t.wordIndex))
          .map((t) => t.text.toLowerCase())
      );
      const allowedAdjacentTr = new Set<string>();
      for (const hint of EN_TO_TR_FUNCTION_HINTS) {
        for (const w of hint.en) {
          if (selectedEnLower.has(w)) {
            for (const trW of hint.tr) allowedAdjacentTr.add(trW);
            break;
          }
        }
      }

      if (allowedAdjacentTr.size > 0) {
        let minTr = Math.min(...matchedTrSet);
        let maxTr = Math.max(...matchedTrSet);

        for (let step = 0; step < 2; step += 1) {
          const prevTok = trWordMap.get(minTr - 1);
          if (
            prevTok &&
            !claimedByOutsideTr.has(prevTok.wordIndex) &&
            allowedAdjacentTr.has(prevTok.normalized)
          ) {
            matchedTrSet.add(prevTok.wordIndex);
            minTr = prevTok.wordIndex;
          } else {
            break;
          }
        }

        for (let step = 0; step < 2; step += 1) {
          const nextTok = trWordMap.get(maxTr + 1);
          if (
            nextTok &&
            !claimedByOutsideTr.has(nextTok.wordIndex) &&
            allowedAdjacentTr.has(nextTok.normalized)
          ) {
            matchedTrSet.add(nextTok.wordIndex);
            maxTr = nextTok.wordIndex;
          } else {
            break;
          }
        }
      }
    }

    // D) Kelime hizalaması hiç sonuç vermediyse (tam blok seçimi vb.) cümle blokları yedeğine bak
    if (
      matchedTrSet.size === 0 &&
      canAnalyzeSentenceBlocks(englishSentence, turkishSentence)
    ) {
      const analysis = analyzeSentenceBlocks({
        englishSentence,
        turkishSentence,
        bundle,
        targetWord,
        contextItem,
      });
      if (analysis && analysis.blocks.length > 0) {
        const coveredBlocks = analysis.blocks.filter(
          (b) =>
            b.enWordIndices.length > 0 &&
            b.enWordIndices.every((wi) => enSelectedSet.has(wi))
        );
        const coveredEnCount = coveredBlocks.reduce(
          (acc, b) => acc + b.enWordIndices.length,
          0
        );
        if (coveredBlocks.length > 0 && coveredEnCount === enWordIndices.length) {
          for (const b of coveredBlocks) {
            for (const ti of b.trWordIndices) matchedTrSet.add(ti);
          }
        }
      }
    }

    matchedTrIndices = Array.from(matchedTrSet).sort((a, b) => a - b);

    if (matchedTrIndices.length > 0) {
      contextualTrText = extractRunsText(trTokens, matchedTrIndices);
    }
  }

  // Eğer cümlede bağlamsal Türkçe karşılık çıktıysa onu önceliklendir; yoksa tam kalıp veya sözlük özeti
  const finalTrText =
    contextualTrText ||
    exactChunkTr ||
    buildFallbackTurkishGloss(
      enTokens,
      clampedStart,
      clampedEnd,
      englishSentence,
      bundle,
      contextItem
    ) ||
    "Bu kısım cümlenin akışından geliyor.";

  return {
    direction: "en-to-tr",
    enText,
    speakText,
    enWordIndices,
    trText: finalTrText,
    trWordIndices: matchedTrIndices,
    found: Boolean(contextualTrText || exactChunkTr),
  };
}

export interface TranslateTurkishRangeParams {
  englishSentence: string;
  turkishSentence: string;
  startTrWordIndex: number;
  endTrWordIndex: number;
  bundle: LexiconBundle | null;
  targetWord?: string;
  contextItem?: LexiconItem;
}

/**
 * Türkçe çeviri cümlesinde kullanıcının sürükleyerek seçtiği [start..end]
 * aralığını üstteki İngilizce cümledeki doğal karşılığıyla eşleştirir.
 */
export function translateTurkishRange(
  params: TranslateTurkishRangeParams
): RangeTranslationResult {
  const {
    englishSentence,
    turkishSentence,
    bundle,
    targetWord,
    contextItem,
  } = params;

  const trTokens = tokenizeTurkishSentence(turkishSentence);
  const trWordTokens = trTokens.filter((t) => t.isWord);
  const maxTrIdx =
    trWordTokens.length > 0
      ? trWordTokens[trWordTokens.length - 1].wordIndex
      : 0;

  const clampedStart = Math.max(
    0,
    Math.min(params.startTrWordIndex, params.endTrWordIndex, maxTrIdx)
  );
  const clampedEnd = Math.max(
    0,
    Math.min(
      Math.max(params.startTrWordIndex, params.endTrWordIndex),
      maxTrIdx
    )
  );
  const { indices: trWordIndices } = normalizeTokenRange(
    clampedStart,
    clampedEnd
  );
  const trSelectedSet = new Set(trWordIndices);
  const trText = extractContiguousTokenRun(trTokens, clampedStart, clampedEnd);

  const analyzed = analyzeSentenceChunks(englishSentence, bundle, {
    targetWord,
    contextItem,
  });
  const enTokens = analyzed.tokens;
  const enWordTokens = enTokens.filter((t) => t.isWord);
  const enWordMap = new Map<number, IndexedSentenceToken>();
  for (const t of enWordTokens) {
    enWordMap.set(t.wordIndex, t);
  }

  // Tam Türkçe cümle seçildiyse (0..maxTrIdx) İngilizce cümlenin tamamını eksiksiz döndür
  if (
    clampedStart === 0 &&
    clampedEnd === maxTrIdx &&
    enWordTokens.length > 0
  ) {
    const fullEnIndices = enWordTokens.map((t) => t.wordIndex);
    const fullEnText = extractContiguousTokenRun(
      enTokens,
      fullEnIndices[0],
      fullEnIndices[fullEnIndices.length - 1]
    );
    return {
      direction: "tr-to-en",
      enText: fullEnText || englishSentence.trim(),
      speakText: cleanTextForRangeSpeech(fullEnText || englishSentence.trim()),
      enWordIndices: fullEnIndices,
      trText: turkishSentence.trim(),
      trWordIndices,
      found: true,
    };
  }

  const bidir = buildBidirectionalSentenceAlignment({
    englishSentence,
    turkishSentence,
    bundle,
    targetWord,
    contextItem,
  });

  const matchedEnSet = new Set<number>();
  const claimedByOutsideEn = new Set<number>();

  // 1) Ters haritadan seçili Türkçe kelimelerin İngilizce karşılıklarını topla
  for (const [trIdx, target] of bidir.turkishToEnglish.entries()) {
    if (trSelectedSet.has(trIdx)) {
      for (const ei of target.enWordIndices) {
        matchedEnSet.add(ei);
      }
    } else {
      for (const ei of target.enWordIndices) {
        claimedByOutsideEn.add(ei);
      }
    }
  }

  // 2) Çift yönlü birimlerden de seçili Türkçe aralığıyla örtüşenleri doğrula
  for (const unit of bidir.englishUnits) {
    if (unit.matchedTurkishWordIndices.length === 0) continue;
    const overlap = unit.matchedTurkishWordIndices.filter((ti) =>
      trSelectedSet.has(ti)
    ).length;
    if (overlap > 0 && overlap * 2 >= unit.matchedTurkishWordIndices.length) {
      for (const ei of unit.enWordIndices) {
        matchedEnSet.add(ei);
        claimedByOutsideEn.delete(ei);
      }
    }
  }

  // 3) Cümle blokları seçili Türkçe aralığın tamamen içindeyse bloğun tam İngilizce öbeğini ekle
  if (canAnalyzeSentenceBlocks(englishSentence, turkishSentence)) {
    const analysis = analyzeSentenceBlocks({
      englishSentence,
      turkishSentence,
      bundle,
      targetWord,
      contextItem,
    });
    if (analysis) {
      for (const b of analysis.blocks) {
        if (
          b.trWordIndices.length > 0 &&
          b.trWordIndices.every((ti) => trSelectedSet.has(ti))
        ) {
          for (const ei of b.enWordIndices) {
            matchedEnSet.add(ei);
            claimedByOutsideEn.delete(ei);
          }
        }
      }
    }
  }

  // Seçili olan indeksler dışarıda sahiplenilmiş sayılamaz
  for (const ei of matchedEnSet) {
    claimedByOutsideEn.delete(ei);
  }

  // 4) Eşleşen İngilizce kelimeler arasındaki sahipsiz işlev kelimelerini (the, of, my, in...) köprüle
  const sortedEnInitial = Array.from(matchedEnSet).sort((a, b) => a - b);
  for (let i = 0; i < sortedEnInitial.length - 1; i += 1) {
    const left = sortedEnInitial[i];
    const right = sortedEnInitial[i + 1];
    if (right - left > 1 && right - left <= 4) {
      let allBridgeable = true;
      for (let g = left + 1; g < right; g += 1) {
        const tok = enWordMap.get(g);
        if (
          !tok ||
          claimedByOutsideEn.has(g) ||
          !ENGLISH_BRIDGE_WORDS.has(tok.text.toLowerCase())
        ) {
          allBridgeable = false;
          break;
        }
      }
      if (allBridgeable) {
        for (let g = left + 1; g < right; g += 1) {
          matchedEnSet.add(g);
        }
      }
    }
  }

  // 5) Türkçe hal/iyelik eklerinin (örn. "-um-dan") karşılığı olan öndeki İngilizce edat/iyelikleri ekle
  //    Örn. "Deniz kenarındaki çocukluğumdan" -> "from my childhood by the sea"
  if (matchedEnSet.size > 0) {
    const hasCaseOrPost = hasTurkishCaseOrPostposition(trTokens, trWordIndices);
    let minEn = Math.min(...matchedEnSet);
    let absorbed = 0;

    while (minEn > 0 && absorbed < 3) {
      const prevIdx = minEn - 1;
      if (claimedByOutsideEn.has(prevIdx)) break;
      const prevTok = enWordMap.get(prevIdx);
      if (!prevTok) break;
      const lower = prevTok.text.toLowerCase();

      if (ENGLISH_LEADING_DETERMINERS.has(lower)) {
        matchedEnSet.add(prevIdx);
        minEn = prevIdx;
        absorbed += 1;
        continue;
      }
      if (hasCaseOrPost && ENGLISH_LEADING_PREPOSITIONS.has(lower)) {
        matchedEnSet.add(prevIdx);
        minEn = prevIdx;
        absorbed += 1;
        // Edatı aldıktan sonra önceki belirleyiciyi (örn. "from" öncesi kelime) alma
        break;
      }
      break;
    }
  }

  const enWordIndices = Array.from(matchedEnSet).sort((a, b) => a - b);
  const enText = extractRunsText(enTokens, enWordIndices);
  const speakText = cleanTextForRangeSpeech(enText.replace(/\s*…\s*/g, " "));

  return {
    direction: "tr-to-en",
    enText,
    speakText,
    enWordIndices,
    trText,
    trWordIndices,
    found: enWordIndices.length > 0 && enText.length > 0,
  };
}
