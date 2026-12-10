import type { DeckId, LexiconBundle, LexiconItem, ProgressRecord } from "./types";

export type AudioQuizDifficulty = "similar" | "mixed";
export type AudioQuizLength = 10 | 20 | 0; // 0 = sınırsız

export interface AudioQuizOption {
  item: LexiconItem;
  isCorrect: boolean;
  similarityScore: number;
}

export interface AudioQuizQuestion {
  target: LexiconItem;
  options: AudioQuizOption[];
  correctIndex: number;
}

export interface AudioQuizStats {
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  lastDeckId: DeckId;
}

const STATS_STORAGE_KEY = "ingilizce.audioQuiz.stats.v1";

/**
 * Sadece sesten ayırt edilmesi imkânsız olan İngilizce eşsesli (homophone)
 * kelime grupları. Aynı gruptaki iki kelime aynı soruda şık olarak yer almaz.
 */
const ENGLISH_HOMOPHONE_GROUPS: readonly (readonly string[])[] = [
  ["sea", "see"],
  ["hear", "here"],
  ["write", "right", "rite"],
  ["their", "there", "they're"],
  ["two", "too", "to"],
  ["no", "know"],
  ["one", "won"],
  ["sun", "son"],
  ["weak", "week"],
  ["meet", "meat"],
  ["wait", "weight"],
  ["peace", "piece"],
  ["break", "brake"],
  ["buy", "by", "bye"],
  ["for", "four", "fore"],
  ["hour", "our"],
  ["mail", "male"],
  ["pair", "pear", "pare"],
  ["plain", "plane"],
  ["principal", "principle"],
  ["sail", "sale"],
  ["scene", "seen"],
  ["some", "sum"],
  ["stair", "stare"],
  ["steal", "steel"],
  ["tail", "tale"],
  ["wear", "where"],
  ["weather", "whether"],
  ["whole", "hole"],
  ["wood", "would"],
  ["flower", "flour"],
  ["blew", "blue"],
  ["board", "bored"],
  ["cell", "sell"],
  ["cent", "scent", "sent"],
  ["dear", "deer"],
  ["die", "dye"],
  ["fair", "fare"],
  ["feat", "feet"],
  ["flew", "flu", "flue"],
  ["heal", "heel"],
  ["knight", "night"],
  ["knot", "not"],
  ["loan", "lone"],
  ["made", "maid"],
  ["main", "mane"],
  ["morning", "mourning"],
  ["none", "nun"],
  ["pail", "pale"],
  ["pain", "pane"],
  ["passed", "past"],
  ["patience", "patients"],
  ["peak", "peek", "pique"],
  ["pray", "prey"],
  ["presence", "presents"],
  ["rain", "reign", "rein"],
  ["read", "red"],
  ["road", "rode", "rowed"],
  ["role", "roll"],
  ["root", "route"],
  ["seam", "seem"],
  ["sight", "site", "cite"],
  ["sole", "soul"],
  ["stationary", "stationery"],
  ["suite", "sweet"],
  ["throne", "thrown"],
  ["tide", "tied"],
  ["vain", "vein", "vane"],
  ["waist", "waste"],
  ["way", "weigh"],
  ["allowed", "aloud"],
  ["altar", "alter"],
  ["bare", "bear"],
  ["be", "bee"],
  ["bean", "been"],
  ["beat", "beet"],
  ["berry", "bury"],
  ["birth", "berth"],
  ["bread", "bred"],
  ["bridal", "bridle"],
  ["capital", "capitol"],
  ["cereal", "serial"],
  ["coarse", "course"],
  ["complement", "compliment"],
  ["council", "counsel"],
  ["creak", "creek"],
  ["currant", "current"],
  ["dual", "duel"],
  ["earn", "urn"],
  ["faint", "feint"],
  ["foul", "fowl"],
  ["grate", "great"],
  ["groan", "grown"],
  ["guessed", "guest"],
  ["hall", "haul"],
  ["hay", "hey"],
  ["higher", "hire"],
  ["idle", "idol"],
  ["in", "inn"],
  ["jeans", "genes"],
  ["lessen", "lesson"],
  ["medal", "meddle"],
  ["miner", "minor"],
  ["missed", "mist"],
  ["moan", "mown"],
  ["muscle", "mussel"],
  ["naval", "navel"],
  ["oar", "or", "ore"],
  ["overdo", "overdue"],
  ["pause", "paws"],
  ["pedal", "peddle"],
  ["peer", "pier"],
  ["pie", "pi"],
  ["pole", "poll"],
  ["pore", "pour"],
  ["profit", "prophet"],
  ["raise", "rays", "raze"],
  ["rap", "wrap"],
  ["real", "reel"],
  ["ring", "wring"],
  ["rye", "wry"],
  ["sauce", "source"],
  ["sew", "so", "sow"],
  ["shear", "sheer"],
  ["shoe", "shoo"],
  ["soar", "sore"],
  ["stake", "steak"],
  ["taut", "taught"],
  ["tea", "tee"],
  ["team", "teem"],
  ["threw", "through"],
  ["toad", "towed"],
  ["toe", "tow"],
  ["vary", "very"],
  ["vial", "vile"],
  ["wail", "whale"],
  ["warn", "worn"],
  ["we", "wee"],
  ["yoke", "yolk"],
  ["owe", "oh"],
  ["eye", "i"],
  ["you", "ewe"],
  ["know", "no"],
  ["new", "knew"],
  ["ate", "eight"],
  ["hair", "hare"],
  ["air", "heir"],
  ["aisle", "isle"],
  ["ant", "aunt"],
  ["band", "banned"],
  ["base", "bass"],
  ["billed", "build"],
  ["bite", "byte"],
  ["bough", "bow"],
  ["boy", "buoy"],
  ["chews", "choose"],
  ["chili", "chilly"],
  ["chord", "cord"],
  ["clause", "claws"],
  ["close", "clothes"],
  ["days", "daze"],
  ["dew", "due", "do"],
  ["doe", "dough"],
  ["find", "fined"],
  ["fir", "fur"],
  ["gene", "jean"],
  ["gilt", "guilt"],
  ["gorilla", "guerrilla"],
  ["hymn", "him"],
  ["its", "it's"],
  ["jam", "jamb"],
  ["knead", "need"],
  ["leak", "leek"],
  ["links", "lynx"],
  ["marshal", "martial"],
  ["maze", "maize"],
  ["might", "mite"],
  ["mind", "mined"],
  ["mode", "mowed"],
  ["mousse", "moose"],
  ["mustard", "mustered"],
  ["night", "knight"],
  ["packed", "pact"],
  ["paced", "paste"],
  ["plum", "plumb"],
  ["praise", "prays", "preys"],
  ["pride", "pried"],
  ["prince", "prints"],
  ["rapped", "wrapped"],
  ["red", "read"],
  ["rest", "wrest"],
  ["retch", "wretch"],
  ["review", "revue"],
  ["rose", "rows"],
  ["rote", "wrote"],
  ["rung", "wrung"],
  ["scull", "skull"],
  ["side", "sighed"],
  ["slay", "sleigh"],
  ["some", "sum"],
  ["son", "sun"],
  ["staid", "stayed"],
  ["style", "stile"],
  ["symbol", "cymbal"],
  ["tacks", "tax"],
  ["tense", "tents"],
  ["tern", "turn"],
  ["told", "tolled"],
  ["tracked", "tract"],
  ["troop", "troupe"],
  ["wade", "weighed"],
  ["waive", "wave"],
  ["ware", "wear", "where"],
  ["watt", "what"],
  ["wax", "whacks"],
  ["which", "witch"],
  ["whine", "wine"],
  ["who's", "whose"],
  ["your", "you're"],
];

const homophoneGroupMap = new Map<string, number>();
ENGLISH_HOMOPHONE_GROUPS.forEach((group, groupId) => {
  for (const w of group) {
    homophoneGroupMap.set(w.toLowerCase(), groupId);
  }
});

export function normalizeWordKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
}

export function areEnglishHomophones(a: string, b: string): boolean {
  const na = normalizeWordKey(a);
  const nb = normalizeWordKey(b);
  if (na === nb) return true;
  const ga = homophoneGroupMap.get(na);
  if (ga === undefined) return false;
  return ga === homophoneGroupMap.get(nb);
}

/**
 * İngilizce yazımı hafif bir fonetik iskelete dönüştürür (table -> tebl,
 * cable -> kebl, stable -> stebl, label -> lebl). Böylece kulağa yakın
 * çeldiriciler anında ve %100 çevrimdışı puanlanır.
 */
export function toEnglishPhoneticKey(raw: string): string {
  let s = normalizeWordKey(raw).replace(/[^a-z\s]/g, "");
  if (!s) return "";

  s = s
    .replace(/^kn/g, "n")
    .replace(/^wr/g, "r")
    .replace(/^ps/g, "s")
    .replace(/^wh/g, "w")
    .replace(/tion\b/g, "shn")
    .replace(/sion\b/g, "zhn")
    .replace(/igh/g, "ai")
    .replace(/eigh/g, "ei")
    .replace(/ough/g, "o")
    .replace(/gh/g, "")
    .replace(/ph/g, "f")
    .replace(/tch/g, "ch")
    .replace(/ck/g, "k")
    .replace(/qu/g, "kw")
    .replace(/x/g, "ks")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/ee|ea/g, "i")
    .replace(/oo/g, "u")
    .replace(/ou|ow/g, "au")
    .replace(/ai|ay/g, "ei")
    .replace(/oi|oy/g, "oi")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/e\b/g, "");

  return s.trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  let prev = new Uint16Array(lb + 1);
  let curr = new Uint16Array(lb + 1);
  for (let j = 0; j <= lb; j += 1) prev[j] = j;

  for (let i = 1; i <= la; i += 1) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j += 1) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      curr[j] = del < ins ? (del < sub ? del : sub) : ins < sub ? ins : sub;
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lb];
}

function commonPrefixLen(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (i < max && a.charCodeAt(i) === b.charCodeAt(i)) {
    i += 1;
  }
  return i;
}

function commonSuffixLen(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (
    i < max &&
    a.charCodeAt(a.length - 1 - i) === b.charCodeAt(b.length - 1 - i)
  ) {
    i += 1;
  }
  return i;
}

function createMulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * İki kelime/kalıp arasındaki işitsel ve görsel karıştırılabilirlik puanını
 * hesaplar (yüksek puan = kulak testi için daha kaliteli çeldirici).
 */
export function scoreAudioDistractorSimilarity(
  target: LexiconItem,
  candidate: LexiconItem
): number {
  const tw = normalizeWordKey(target.w);
  const cw = normalizeWordKey(candidate.w);
  if (!tw || !cw || tw === cw) return -1;
  if (areEnglishHomophones(tw, cw)) return -1;

  const tTokens = tw.split(" ");
  const cTokens = cw.split(" ");

  // Çok kelimeli kalıplar için aynı fiil veya aynı edatı paylaşan kalıpları öne çıkar
  if (tTokens.length > 1 || cTokens.length > 1) {
    if (tTokens.length !== cTokens.length) {
      // Tek kelimeye karşı 3 kelimelik deyim koyma
      if (tTokens.length === 1 || cTokens.length === 1) return -1;
    }

    let phraseScore = 0;
    if (tTokens[0] === cTokens[0]) phraseScore += 55; // "break down" vs "break up"
    if (tTokens[tTokens.length - 1] === cTokens[cTokens.length - 1]) {
      phraseScore += 32; // "break down" vs "take down"
    }
    const overlap = tTokens.filter((tk) => cTokens.includes(tk)).length;
    phraseScore += overlap * 18;
    const dist = levenshtein(tw, cw);
    const maxLen = Math.max(tw.length, cw.length);
    phraseScore += Math.max(0, (1 - dist / maxLen) * 35);
    if (candidate.t === target.t) phraseScore += 10;
    return Math.round(phraseScore * 10) / 10;
  }

  // Tekil kelimeler: fonetik iskelet + uyak (son ek) + başlangıç + uzunluk yakınlığı
  const tp = toEnglishPhoneticKey(tw);
  const cp = toEnglishPhoneticKey(cw);
  if (tp && cp && tp === cp) {
    // Aynı fonetik anahtara düşen aşırı belirsiz çiftleri ele (ör. homofon kaçkını)
    const rawDist = levenshtein(tw, cw);
    if (rawDist <= 1 && commonPrefixLen(tw, cw) >= 2) {
      return -1;
    }
  }

  const maxWordLen = Math.max(tw.length, cw.length);
  const maxPhonLen = Math.max(1, tp.length, cp.length);

  const wordDist = levenshtein(tw, cw);
  const phonDist = levenshtein(tp, cp);

  const wordSim = Math.max(0, 1 - wordDist / maxWordLen);
  const phonSim = Math.max(0, 1 - phonDist / maxPhonLen);

  const suffix = commonSuffixLen(tw, cw);
  const prefix = commonPrefixLen(tw, cw);
  const phonSuffix = commonSuffixLen(tp, cp);
  const lenDiff = Math.abs(tw.length - cw.length);

  let score = phonSim * 52 + wordSim * 34;

  // Uyak / son hece benzerliği (table -> cable, stable, label, fable)
  if (suffix >= 3) {
    score += Math.min(28, suffix * 6.5);
  } else if (suffix === 2 && tw.length <= 5) {
    score += 12;
  }
  if (phonSuffix >= 2) {
    score += Math.min(18, phonSuffix * 5.5);
  }

  // Başlangıç sesi benzerliği (table -> tablet, tail, take)
  if (prefix >= 2) {
    score += Math.min(20, prefix * 5.5);
  } else if (prefix === 1) {
    score += 4;
  }

  // Uzunluk farkı cezası
  if (lenDiff === 0) score += 8;
  else if (lenDiff === 1) score += 4;
  else if (lenDiff >= 3) score -= lenDiff * 5;

  // Aynı seviye/grup hafif bonusu
  if (candidate.t === target.t) score += 5;
  if (target.p && candidate.p && target.p === candidate.p) score += 3;

  return Math.round(score * 10) / 10;
}

/**
 * Verilen hedef kelime için kulağa yakın (veya karışık) 3 benzersiz çeldirici
 * seçip toplam 4 şıklı kulak testi sorusu üretir.
 */
export function buildAudioQuizQuestion(
  target: LexiconItem,
  allItems: readonly LexiconItem[],
  opts: {
    difficulty?: AudioQuizDifficulty;
    seed?: number;
    preferredDeckItems?: readonly LexiconItem[];
  } = {}
): AudioQuizQuestion {
  const difficulty = opts.difficulty ?? "similar";
  const rng = createMulberry32(opts.seed ?? 1337);
  const targetKey = normalizeWordKey(target.w);
  const isMultiWord = targetKey.includes(" ");

  const seenKeys = new Set<string>([targetKey]);
  const chosen: AudioQuizOption[] = [];

  const isEligible = (cand: LexiconItem): boolean => {
    const key = normalizeWordKey(cand.w);
    if (!key || seenKeys.has(key)) return false;
    if (areEnglishHomophones(targetKey, key)) return false;
    for (const existing of chosen) {
      if (areEnglishHomophones(existing.item.w, key)) return false;
    }
    return true;
  };

  if (difficulty === "similar") {
    // Tek kelime için tüm 9.452 kayıttan en yakın sesli/uyaklı adayları puanla
    const scored: { item: LexiconItem; score: number }[] = [];
    for (const item of allItems) {
      if (item.id === target.id) continue;
      const key = normalizeWordKey(item.w);
      if (!key || key === targetKey) continue;
      if (isMultiWord !== key.includes(" ")) continue;

      // Hızlı ön eleme: tek kelimede çok uzak uzunlukları atla
      if (!isMultiWord && Math.abs(key.length - targetKey.length) > 4) {
        continue;
      }

      const s = scoreAudioDistractorSimilarity(target, item);
      if (s > 0) {
        scored.push({ item, score: s });
      }
    }

    scored.sort((a, b) => b.score - a.score);

    // En yüksek puanlı ilk 14 aday içinden çeşitlilikle 3 çeldirici seç
    // (ilk 2'si en yakın uyak/ses benzerlerinden, 3.sü en yakın ilk 12'den).
    const topPool = scored.slice(0, 14);
    const shuffledTop = [
      ...shuffleWithRng(topPool.slice(0, 6), rng),
      ...shuffleWithRng(topPool.slice(6), rng),
    ];

    for (const entry of shuffledTop) {
      if (chosen.length >= 3) break;
      if (!isEligible(entry.item)) continue;
      seenKeys.add(normalizeWordKey(entry.item.w));
      chosen.push({
        item: entry.item,
        isCorrect: false,
        similarityScore: entry.score,
      });
    }
  } else {
    // "mixed" (Karışık): Önce aynı desteden, yetmezse tüm sözlükten aynı türde şıklar
    const primaryPool =
      opts.preferredDeckItems && opts.preferredDeckItems.length >= 8
        ? opts.preferredDeckItems
        : allItems;
    const shuffledPrimary = shuffleWithRng(primaryPool, rng);

    for (const item of shuffledPrimary) {
      if (chosen.length >= 3) break;
      const key = normalizeWordKey(item.w);
      if (isMultiWord !== key.includes(" ")) continue;
      if (!isEligible(item)) continue;
      seenKeys.add(key);
      chosen.push({
        item,
        isCorrect: false,
        similarityScore: Math.max(0, scoreAudioDistractorSimilarity(target, item)),
      });
    }
  }

  // Güvenli yedek: 3 çeldirici tamamlanmadıysa tüm sözlükten doldur
  if (chosen.length < 3) {
    const fallback = shuffleWithRng(allItems, rng);
    for (const item of fallback) {
      if (chosen.length >= 3) break;
      if (!isEligible(item)) continue;
      seenKeys.add(normalizeWordKey(item.w));
      chosen.push({
        item,
        isCorrect: false,
        similarityScore: 0,
      });
    }
  }

  const rawOptions: AudioQuizOption[] = [
    { item: target, isCorrect: true, similarityScore: 100 },
    ...chosen.slice(0, 3),
  ];
  const options = shuffleWithRng(rawOptions, rng);
  const correctIndex = options.findIndex((o) => o.isCorrect);

  return {
    target,
    options,
    correctIndex,
  };
}

/**
 * Seçilen deste için (veya hızlı başlangıçta A1-B2 havuzundan) karıştırılmış
 * kulak testi hedef kuyruğu oluşturur.
 */
export function buildAudioQuizQueue(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  deckId: DeckId | "QUICK",
  length: AudioQuizLength,
  seed: number
): LexiconItem[] {
  let pool: LexiconItem[];
  if (deckId === "QUICK") {
    pool = bundle.items.filter(
      (i) => i.t === "A1" || i.t === "A2" || i.t === "B1" || i.t === "B2"
    );
  } else if (deckId === "WEAK") {
    pool = bundle.items.filter((i) => progress[i.id]?.status === "bilmiyorum");
  } else {
    pool = bundle.items.filter((i) => i.t === deckId);
  }

  if (pool.length === 0) return [];

  const rng = createMulberry32(seed);
  const shuffled = shuffleWithRng(pool, rng);
  if (length > 0 && shuffled.length > length) {
    return shuffled.slice(0, length);
  }
  return shuffled;
}

export function loadAudioQuizStats(): AudioQuizStats {
  const fallback: AudioQuizStats = {
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    lastDeckId: "A2",
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AudioQuizStats>;
    return {
      totalAnswered:
        typeof parsed.totalAnswered === "number" && parsed.totalAnswered >= 0
          ? parsed.totalAnswered
          : 0,
      totalCorrect:
        typeof parsed.totalCorrect === "number" && parsed.totalCorrect >= 0
          ? parsed.totalCorrect
          : 0,
      bestStreak:
        typeof parsed.bestStreak === "number" && parsed.bestStreak >= 0
          ? parsed.bestStreak
          : 0,
      lastDeckId:
        typeof parsed.lastDeckId === "string"
          ? (parsed.lastDeckId as DeckId)
          : "A2",
    };
  } catch {
    return fallback;
  }
}

export function saveAudioQuizStats(stats: AudioQuizStats): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Depolama doluysa sessiz geçilir.
  }
}
