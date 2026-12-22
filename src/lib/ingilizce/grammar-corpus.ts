import type { GrammarLevelId } from "./grammar-types";
import type { LexiconBundle, LexiconTrack } from "./types";

export interface GrammarCorpusExample {
  itemId: string;
  word: string;
  track: LexiconTrack;
  en: string;
  tr: string;
  matchedSpan: string;
}

interface CorpusRule {
  pattern: RegExp;
  preferredTracks: readonly LexiconTrack[];
}

const UNIT_CORPUS_RULES: Record<string, CorpusRule> = {
  "a1-01": {
    pattern: /\b(?:I am|I'm|She is|He is|It is|We are|They are|is not|isn't|aren't)\s+[a-z]+/i,
    preferredTracks: ["A1", "A2"],
  },
  "a1-02": {
    pattern: /\b(?:mine|yours|hers|theirs|ours|these|those)\b/i,
    preferredTracks: ["A1", "A2"],
  },
  "a1-03": {
    pattern: /\b(?:there is|there are|an hour|advice|information|furniture)\b/i,
    preferredTracks: ["A1", "A2"],
  },
  "a1-04": {
    pattern: /\b(?:always|usually|often|rarely|never|doesn't|don't)\s+[a-z]+/i,
    preferredTracks: ["A1", "A2"],
  },
  "a1-05": {
    pattern: /\b(?:on Monday|on Friday|at night|in winter|in summer|How much|How many|Don't)\b/i,
    preferredTracks: ["A1", "A2"],
  },
  "a2-01": {
    pattern: /\b(?:am|is|are|'m|'s|'re)\s+[a-z]{3,}ing\b/i,
    preferredTracks: ["A2", "A1", "B1"],
  },
  "a2-02": {
    pattern: /\b(?:yesterday|last week|last night|ago|didn't)\b/i,
    preferredTracks: ["A2", "A1", "B1"],
  },
  "a2-03": {
    pattern: /\b(?:going to|will\s+[a-z]+|won't\s+[a-z]+)\b/i,
    preferredTracks: ["A2", "B1"],
  },
  "a2-04": {
    pattern: /\b(?:mustn't|don't have to|have to|should|shouldn't|could)\s+[a-z]+/i,
    preferredTracks: ["A2", "B1"],
  },
  "a2-05": {
    pattern: /\b(?:more\s+[a-z]+\s+than|the most\s+[a-z]+|as\s+[a-z]+\s+as|enough\s+[a-z]+)\b/i,
    preferredTracks: ["A2", "B1"],
  },
  "b1-01": {
    pattern: /\b(?:have|has|'ve)\s+(?:already|just|never|ever|recently)?\s*(?:been|seen|made|done|worked|lived|finished|written|taken|known)\b/i,
    preferredTracks: ["B1", "A2", "B2"],
  },
  "b1-02": {
    pattern: /\b(?:have been|has been|was|were)\s+[a-z]{3,}ing\b/i,
    preferredTracks: ["B1", "B2"],
  },
  "b1-03": {
    pattern: /\b(?:If\s+[A-Za-z]+\s+[a-z]+|unless|in case|would\s+[a-z]+)\b/i,
    preferredTracks: ["B1", "B2"],
  },
  "b1-04": {
    pattern: /\b(?:was|were|is|are|has been|will be)\s+(?:built|made|designed|written|sent|taken|used|found|opened|held|given|known)\b/i,
    preferredTracks: ["B1", "B2"],
  },
  "b1-05": {
    pattern: /\b(?:who|which|whose|where)\s+[a-z]+|\b(?:avoid|enjoy|suggest|mind|without)\s+[a-z]+ing\b/i,
    preferredTracks: ["B1", "B2"],
  },
  "b2-01": {
    pattern: /\b(?:had already|had never|had been|by the time)\b/i,
    preferredTracks: ["B2", "B1", "C1"],
  },
  "b2-02": {
    pattern: /\b(?:will be\s+[a-z]+ing|will have\s+[a-z]+|by next|by the end)\b/i,
    preferredTracks: ["B2", "C1"],
  },
  "b2-03": {
    pattern: /\b(?:would have|could have|I wish|if only|had known)\b/i,
    preferredTracks: ["B2", "C1"],
  },
  "b2-04": {
    pattern: /\b(?:must have|can't have|might have|should have|shouldn't have|could have)\b/i,
    preferredTracks: ["B2", "C1"],
  },
  "b2-05": {
    pattern: /\b(?:despite|in spite of|although|even though|asked whether|asked if)\b/i,
    preferredTracks: ["B2", "C1"],
  },
  "c1-01": {
    pattern: /\b(?:Not only|Rarely|Seldom|Never before|Little did|No sooner|Hardly had|Under no circumstances)\b/i,
    preferredTracks: ["C1", "C2", "B2"],
  },
  "c1-02": {
    pattern: /\b(?:What\s+[a-z]+\s+[a-z]+\s+is|It was\s+[A-Za-z]+\s+(?:who|that)|All\s+[a-z]+\s+(?:need|want))\b/i,
    preferredTracks: ["C1", "C2", "B2"],
  },
  "c1-03": {
    pattern: /\b(?:Having\s+[a-z]+(?:ed|en)|Built\s+in|Designed\s+to|Exhausted\s+by|Not\s+knowing)\b/i,
    preferredTracks: ["C1", "C2", "B2"],
  },
  "c1-04": {
    pattern: /\b(?:Should you|Were\s+[a-z]+\s+to|Had\s+[a-z]+\s+known|essential that|vital that|high time|would rather)\b/i,
    preferredTracks: ["C1", "C2", "B2"],
  },
  "c1-05": {
    pattern: /\b(?:is believed to|is expected to|is thought to|tend to|tends to|appear to|appears to|is likely to|arguably)\b/i,
    preferredTracks: ["C1", "C2", "B2"],
  },
  "c2-01": {
    pattern: /\b(?:do so|did so|hope not|afraid so|rather not|if possible|ones)\b/i,
    preferredTracks: ["C2", "C1", "B2"],
  },
  "c2-02": {
    pattern: /\b(?:nevertheless|nonetheless|albeit|conversely|furthermore|whereas|thereby|in light of)\b/i,
    preferredTracks: ["C2", "C1", "B2"],
  },
  "c2-03": {
    pattern: /\b(?:the elderly|the unemployed|erosion of|adoption of|in school|in college|in prison|the Mediterranean|the Alps)\b/i,
    preferredTracks: ["C2", "C1", "B2"],
  },
  "c2-04": {
    pattern: /\b(?:might as well|may as well|may well|couldn't help|can't help|used to)\b/i,
    preferredTracks: ["C2", "C1", "B2"],
  },
  "c2-05": {
    pattern: /\b(?:Much as|Come what may|Such was|So\s+[a-z]+\s+was|provided that|whether or not)\b/i,
    preferredTracks: ["C2", "C1", "B2"],
  },
};

const corpusCache = new WeakMap<
  LexiconBundle,
  Map<string, GrammarCorpusExample[]>
>();

/**
 * Kullanıcının 9.528 kelimelik yerel sözlüğünden seçili gramer ünitesini
 * doğal bağlamda gösteren gerçek örnek cümleler çıkarır (çevrimdışı & önbellekli).
 */
export function findCorpusExamplesForUnit(
  bundle: LexiconBundle | null,
  unitId: string,
  level: GrammarLevelId,
  limit = 8
): GrammarCorpusExample[] {
  if (!bundle || bundle.items.length === 0) return [];

  let perBundle = corpusCache.get(bundle);
  if (!perBundle) {
    perBundle = new Map();
    corpusCache.set(bundle, perBundle);
  }
  const cacheKey = `${unitId}:${limit}`;
  const cached = perBundle.get(cacheKey);
  if (cached) return cached;

  const rule = UNIT_CORPUS_RULES[unitId];
  if (!rule) return [];

  const preferredSet = new Set<LexiconTrack>(rule.preferredTracks);
  const preferredHits: GrammarCorpusExample[] = [];
  const fallbackHits: GrammarCorpusExample[] = [];
  const seenSentences = new Set<string>();

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    const isPreferred = preferredSet.has(item.t) || item.t === level;

    // Yeterli öncelikli eşleşme toplandıysa taramayı erken bitir
    if (preferredHits.length >= limit * 2) break;

    const candidates: { en: string; tr: string }[] = [];
    if (item.ex && item.ext) {
      candidates.push({ en: item.ex, tr: item.ext });
    }
    if (item.exs) {
      for (const ex of item.exs) {
        if (ex.k !== "warn" && ex.k !== "dial" && ex.en && ex.tr) {
          candidates.push({ en: ex.en, tr: ex.tr });
        }
      }
    }

    for (const c of candidates) {
      if (c.en.length < 22 || c.en.length > 135) continue;
      const key = c.en.trim().toLowerCase();
      if (seenSentences.has(key)) continue;

      const match = rule.pattern.exec(c.en);
      if (!match) continue;

      seenSentences.add(key);
      const record: GrammarCorpusExample = {
        itemId: item.id,
        word: item.w,
        track: item.t,
        en: c.en.trim(),
        tr: c.tr.trim(),
        matchedSpan: match[0],
      };

      if (isPreferred) {
        preferredHits.push(record);
      } else if (fallbackHits.length < limit) {
        fallbackHits.push(record);
      }
      break;
    }
  }

  const combined = [...preferredHits, ...fallbackHits].slice(0, limit);
  perBundle.set(cacheKey, combined);
  return combined;
}
