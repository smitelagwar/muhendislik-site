export type PronunciationWordStatus =
  | "correct"
  | "unclear"
  | "wrong"
  | "missing";

export type PronunciationGrade = "excellent" | "good" | "fair" | "retry";

export interface WordPronunciationResult {
  index: number;
  targetDisplay: string;
  targetClean: string;
  spokenDisplay: string | null;
  status: PronunciationWordStatus;
  similarity: number;
  inGrammarFocus: boolean;
  tipTr: string | null;
}

export interface SentencePronunciationCounts {
  total: number;
  correct: number;
  unclear: number;
  wrong: number;
  missing: number;
  extra: number;
}

export interface SentencePronunciationReport {
  targetSentence: string;
  spokenTranscript: string;
  score: number;
  grade: PronunciationGrade;
  headlineTr: string;
  summaryTipTr: string;
  grammarFocusMatched: boolean | null;
  grammarFocusWords: string[];
  words: WordPronunciationResult[];
  extraWords: string[];
  counts: SentencePronunciationCounts;
}

interface RawToken {
  display: string;
  clean: string;
}

/**
 * İngilizce kasılmaların (contractions) açık karşılıkları.
 * Konuşmada "I've" ile "I have" veya "don't" ile "do not" aynı geçerli ifadeyi taşır.
 */
const CONTRACTION_EXPANSIONS: Record<string, string[][]> = {
  "i'm": [["i", "am"]],
  "you're": [["you", "are"]],
  "we're": [["we", "are"]],
  "they're": [["they", "are"]],
  "he's": [
    ["he", "is"],
    ["he", "has"],
  ],
  "she's": [
    ["she", "is"],
    ["she", "has"],
  ],
  "it's": [
    ["it", "is"],
    ["it", "has"],
  ],
  "that's": [
    ["that", "is"],
    ["that", "has"],
  ],
  "there's": [
    ["there", "is"],
    ["there", "has"],
  ],
  "what's": [
    ["what", "is"],
    ["what", "has"],
  ],
  "who's": [
    ["who", "is"],
    ["who", "has"],
  ],
  "where's": [["where", "is"]],
  "here's": [["here", "is"]],
  "let's": [["let", "us"]],
  "i've": [["i", "have"]],
  "you've": [["you", "have"]],
  "we've": [["we", "have"]],
  "they've": [["they", "have"]],
  "i'll": [["i", "will"]],
  "you'll": [["you", "will"]],
  "he'll": [["he", "will"]],
  "she'll": [["she", "will"]],
  "it'll": [["it", "will"]],
  "we'll": [["we", "will"]],
  "they'll": [["they", "will"]],
  "i'd": [
    ["i", "would"],
    ["i", "had"],
  ],
  "you'd": [
    ["you", "would"],
    ["you", "had"],
  ],
  "he'd": [
    ["he", "would"],
    ["he", "had"],
  ],
  "she'd": [
    ["she", "would"],
    ["she", "had"],
  ],
  "we'd": [
    ["we", "would"],
    ["we", "had"],
  ],
  "they'd": [
    ["they", "would"],
    ["they", "had"],
  ],
  "don't": [["do", "not"]],
  "doesn't": [["does", "not"]],
  "didn't": [["did", "not"]],
  "won't": [["will", "not"]],
  "wouldn't": [["would", "not"]],
  "can't": [["can", "not"], ["cannot"]],
  cannot: [["can", "not"], ["can't"]],
  "couldn't": [["could", "not"]],
  "shouldn't": [["should", "not"]],
  "mustn't": [["must", "not"]],
  "isn't": [["is", "not"]],
  "aren't": [["are", "not"]],
  "wasn't": [["was", "not"]],
  "weren't": [["were", "not"]],
  "haven't": [["have", "not"]],
  "hasn't": [["has", "not"]],
  "hadn't": [["had", "not"]],
  "needn't": [["need", "not"]],
  "mightn't": [["might", "not"]],
  gonna: [["going", "to"]],
  wanna: [["want", "to"]],
  gotta: [["got", "to"]],
};

/**
 * Sesletimi İngilizcede birebir aynı olan eşsesli gruplar (homophones).
 * Whisper ses kaydında bağlam yerine eşsesli yazımı seçebilir; kullanıcı doğru telaffuz
 * ettiği hâlde haksız yere yanlış işaretlenmez.
 * NOT: Gramer anlamı/sesi gerçekten farklı çiftler (few/a few, lived/live, in/on, since/for)
 * kesinlikle burada yer ALMAZ.
 */
const EXACT_HOMOPHONE_GROUPS: readonly (readonly string[])[] = [
  ["there", "their", "they're"],
  ["to", "too", "two"],
  ["for", "four", "fore"],
  ["here", "hear"],
  ["sea", "see"],
  ["write", "right", "rite"],
  ["know", "no"],
  ["new", "knew"],
  ["our", "hour"],
  ["week", "weak"],
  ["by", "buy", "bye"],
  ["one", "won"],
  ["son", "sun"],
  ["wait", "weight"],
  ["piece", "peace"],
  ["break", "brake"],
  ["weather", "whether"],
  ["wear", "where"],
  ["wood", "would"],
  ["through", "threw"],
  ["meet", "meat"],
  ["read", "red"],
  ["road", "rode"],
  ["role", "roll"],
  ["sail", "sale"],
  ["scene", "seen"],
  ["sent", "cent", "scent"],
  ["sight", "site", "cite"],
  ["some", "sum"],
  ["stair", "stare"],
  ["steal", "steel"],
  ["tail", "tale"],
  ["ate", "eight"],
  ["blue", "blew"],
  ["made", "maid"],
  ["mail", "male"],
  ["plain", "plane"],
  ["principal", "principle"],
  ["rain", "reign", "rein"],
  ["bare", "bear"],
  ["pair", "pear", "pare"],
  ["flower", "flour"],
  ["allowed", "aloud"],
  ["bored", "board"],
  ["passed", "past"],
  ["whole", "hole"],
  ["morning", "mourning"],
  ["night", "knight"],
  ["waist", "waste"],
  ["way", "weigh"],
  ["which", "witch"],
  ["your", "you're"],
  ["its", "it's"],
  ["whose", "who's"],
];

const HOMOPHONE_MAP = new Map<string, number>();
EXACT_HOMOPHONE_GROUPS.forEach((group, groupId) => {
  for (const w of group) {
    HOMOPHONE_MAP.set(w, groupId);
  }
});

const NUMBER_WORD_TO_DIGIT: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  sixty: "60",
  seventy: "70",
  eighty: "80",
  ninety: "90",
  hundred: "100",
  thousand: "1000",
  first: "1st",
  second: "2nd",
  third: "3rd",
  fourth: "4th",
  fifth: "5th",
  sixth: "6th",
  seventh: "7th",
  eighth: "8th",
  ninth: "9th",
  tenth: "10th",
};

const DIGIT_TO_NUMBER_WORDS: Record<string, string[]> = {
  "0": ["zero"],
  "1": ["one"],
  "2": ["two"],
  "3": ["three"],
  "4": ["four"],
  "5": ["five"],
  "6": ["six"],
  "7": ["seven"],
  "8": ["eight"],
  "9": ["nine"],
  "10": ["ten"],
  "11": ["eleven"],
  "12": ["twelve"],
  "13": ["thirteen"],
  "14": ["fourteen"],
  "15": ["fifteen"],
  "16": ["sixteen"],
  "17": ["seventeen"],
  "18": ["eighteen"],
  "19": ["nineteen"],
  "20": ["twenty"],
  "30": ["thirty"],
  "40": ["forty"],
  "50": ["fifty"],
  "60": ["sixty"],
  "70": ["seventy"],
  "80": ["eighty"],
  "90": ["ninety"],
};

const SHORT_FUNCTION_WORDS = new Set([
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
  "as",
  "is",
  "am",
  "are",
  "was",
  "were",
  "be",
  "been",
  "has",
  "have",
  "had",
  "do",
  "does",
  "did",
  "it",
  "he",
  "she",
  "we",
  "they",
  "so",
  "or",
  "if",
  "no",
  "not",
]);

/**
 * Whisper çıktısındaki sessizlik/efekt belirteçlerini ([BLANK_AUDIO], (music) vb.) temizler.
 */
export function sanitizeWhisperTranscript(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[“”„]/g, '"')
    .replace(/[‘’`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanWordToken(token: string): string {
  return token
    .replace(/[‘’`´]/g, "'")
    .toLowerCase()
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "")
    .replace(/^'+|'+$/g, "");
}

function tokenizeDisplayWords(sentence: string): RawToken[] {
  const normalized = sentence
    .replace(/[‘’`´]/g, "'")
    .replace(/[—–]/g, " ")
    .trim();
  if (!normalized) return [];
  const pieces = normalized.split(/\s+/);
  const out: RawToken[] = [];
  for (const raw of pieces) {
    // Tireli birleşik kelimeleri ("twenty-eight", "check-in") tek hedef token olarak koru,
    // ancak sadece noktalama ise atla.
    const clean = cleanWordToken(raw.replace(/-/g, ""));
    if (!clean) continue;
    out.push({
      display: raw,
      clean: cleanWordToken(raw),
    });
  }
  return out;
}

/**
 * İki sayısal ifadeyi karşılaştırır (ör. "twenty-eight" ↔ "28", "5" ↔ "five").
 */
function canonicalNumberValue(raw: string): string | null {
  const c = raw.toLowerCase().replace(/-/g, " ").trim();
  if (/^\d+(st|nd|rd|th)?$/.test(c)) return c;
  if (NUMBER_WORD_TO_DIGIT[c]) return NUMBER_WORD_TO_DIGIT[c];

  // İki parçalı sayılar: "twenty eight" -> "28"
  const parts = c.split(/\s+/);
  if (parts.length === 2) {
    const tens = NUMBER_WORD_TO_DIGIT[parts[0]];
    const ones = NUMBER_WORD_TO_DIGIT[parts[1]];
    if (tens && ones && /^\d+$/.test(tens) && /^\d+$/.test(ones)) {
      const tVal = Number(tens);
      const oVal = Number(ones);
      if (tVal >= 20 && tVal % 10 === 0 && oVal >= 1 && oVal <= 9) {
        return String(tVal + oVal);
      }
    }
  }
  return null;
}

function numberToSpokenWords(token: string): string[] | null {
  const clean = token.toLowerCase();
  if (!/^\d+$/.test(clean)) return null;
  if (DIGIT_TO_NUMBER_WORDS[clean]) return DIGIT_TO_NUMBER_WORDS[clean];
  const n = Number(clean);
  if (n > 20 && n < 100) {
    const tens = Math.floor(n / 10) * 10;
    const ones = n % 10;
    const tWord = DIGIT_TO_NUMBER_WORDS[String(tens)]?.[0];
    const oWord = DIGIT_TO_NUMBER_WORDS[String(ones)]?.[0];
    if (tWord && oWord) return [tWord, oWord];
  }
  return null;
}

/**
 * İngilizce kaba fonetik anahtar (Double-Metaphone esinli + Türkçe öğrenen
 * ses yakınlıklarına duyarlı: ph->f, sh/ch/th ayrımı, sessiz e, çift harf daraltma).
 */
export function englishPhoneticKey(word: string): string {
  let w = cleanWordToken(word).replace(/'/g, "").replace(/-/g, "");
  if (!w) return "";
  if (w.length <= 2) return w;

  w = w
    .replace(/^kn/, "n")
    .replace(/^wr/, "r")
    .replace(/^wh/, "w")
    .replace(/^ps/, "s")
    .replace(/^gh/, "g")
    .replace(/igh/g, "ai")
    .replace(/ough/g, "o")
    .replace(/augh/g, "o")
    .replace(/ph/g, "f")
    .replace(/ck/g, "k")
    .replace(/qu/g, "kw")
    .replace(/tion/g, "shn")
    .replace(/sion/g, "zhn")
    .replace(/cious|tious/g, "shs")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/x/g, "ks")
    .replace(/dg(?=[eiy])/g, "j")
    .replace(/tch/g, "ch")
    .replace(/ch/g, "C")
    .replace(/sh/g, "S")
    .replace(/th/g, "T")
    .replace(/ng/g, "N")
    .replace(/ee|ea|ie/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/ai|ay|ei|ey/g, "e")
    .replace(/oa|ow/g, "o")
    .replace(/y$/g, "i");

  // Sondaki sessiz 'e' (tek heceli 'be/he/we/me/the' hariç)
  if (w.length > 3 && w.endsWith("e") && !w.endsWith("ee")) {
    w = w.slice(0, -1);
  }
  // Çift ünsüzleri tekilleştir
  w = w.replace(/(.)\1+/g, "$1");
  return w;
}

/**
 * Türkçe konuşurların sık kaydırdığı İngilizce sesleri (th↔t/d/s/z, w↔v)
 * birbirine yaklaştıran gevşek fonetik anahtar — "yanlış kelime" yerine
 * "zayıf/yakın telaffuz" tespiti için kullanılır.
 */
function looseTurkishAccentKey(word: string): string {
  return englishPhoneticKey(word)
    .replace(/T/g, "t")
    .replace(/d/g, "t")
    .replace(/v/g, "w")
    .replace(/z/g, "s")
    .replace(/[aeiou]/g, "a");
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function normalizedEditSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const maxLen = Math.max(a.length, b.length);
  return 1 - levenshteinDistance(a, b) / maxLen;
}

function areWordsExactMatch(targetClean: string, spokenClean: string): boolean {
  if (!targetClean || !spokenClean) return false;
  if (targetClean === spokenClean) return true;

  // Tire farkı: "twenty-eight" vs "twentyeight"
  const tNoHyphen = targetClean.replace(/-/g, "");
  const sNoHyphen = spokenClean.replace(/-/g, "");
  if (tNoHyphen === sNoHyphen) return true;

  // Sayı eşdeğerliği: "5" <-> "five", "28" <-> "twenty-eight"
  const tn = canonicalNumberValue(targetClean);
  const sn = canonicalNumberValue(spokenClean);
  if (tn && sn && tn === sn) return true;

  // Birebir eşsesli gruplar (there/their/they're, write/right vb.)
  const tg = HOMOPHONE_MAP.get(targetClean);
  const sg = HOMOPHONE_MAP.get(spokenClean);
  if (tg !== undefined && tg === sg) return true;

  // Tek kelimelik kasılma eşdeğeri: cannot <-> can't
  const tExp = CONTRACTION_EXPANSIONS[targetClean];
  if (tExp?.some((seq) => seq.length === 1 && seq[0] === spokenClean)) {
    return true;
  }
  const sExp = CONTRACTION_EXPANSIONS[spokenClean];
  if (sExp?.some((seq) => seq.length === 1 && seq[0] === targetClean)) {
    return true;
  }

  return false;
}

/**
 * İki kelime arasındaki telaffuz/yazım benzerliğini 0..1 arasında hesaplar.
 */
export function computeWordSimilarity(
  targetClean: string,
  spokenClean: string
): number {
  if (areWordsExactMatch(targetClean, spokenClean)) return 1;

  const tRaw = targetClean.replace(/-/g, "").replace(/'/g, "");
  const sRaw = spokenClean.replace(/-/g, "").replace(/'/g, "");
  if (!tRaw || !sRaw) return 0;

  // Kısa 1-2 harfli işlev kelimeleri (in/on, is/as, a/I) farklıysa yanlış sayılmalı
  if (tRaw.length <= 2 && sRaw.length <= 2 && tRaw !== sRaw) {
    return 0.2;
  }

  const orthoSim = normalizedEditSimilarity(tRaw, sRaw);
  const phonSim = normalizedEditSimilarity(
    englishPhoneticKey(targetClean),
    englishPhoneticKey(spokenClean)
  );
  const looseSim = normalizedEditSimilarity(
    looseTurkishAccentKey(targetClean),
    looseTurkishAccentKey(spokenClean)
  );

  // Kök + ek farkı (ör. lived/live, friends/friend, works/work, going/go)
  // Yüksek benzerlik verir ama tam 1.0 olmaz -> "unclear" olarak yakalanır.
  const suffixStemMatch =
    (tRaw.length >= 4 &&
      sRaw.length >= 3 &&
      (tRaw.startsWith(sRaw) || sRaw.startsWith(tRaw)) &&
      Math.abs(tRaw.length - sRaw.length) <= 3) ||
    (tRaw.endsWith("ed") && tRaw.slice(0, -2) === sRaw) ||
    (tRaw.endsWith("d") && tRaw.slice(0, -1) === sRaw) ||
    (tRaw.endsWith("s") && tRaw.slice(0, -1) === sRaw) ||
    (tRaw.endsWith("es") && tRaw.slice(0, -2) === sRaw);

  let combined = orthoSim * 0.42 + phonSim * 0.43 + looseSim * 0.15;
  if (suffixStemMatch) {
    combined = Math.max(combined, 0.72);
  }
  return Math.min(0.95, Math.max(0, combined));
}

/**
 * Konuşulan dizideki iki kelimeyi hedef kasılmayla ("do not" -> "don't") veya
 * tireli sayıyla ("twenty eight" -> "twenty-eight") eşleştirmek için ön-birleştirme yapar.
 */
function harmonizeSpokenTokensToTarget(
  targetTokens: RawToken[],
  spokenTokens: RawToken[]
): RawToken[] {
  // 1) Sayısal rakamları hedef kelimelere göre aç: hedef ["twenty", "eight"], konuşulan ["28"]
  const expanded: RawToken[] = [];
  const targetCleanSet = new Set(targetTokens.map((t) => t.clean));

  for (const st of spokenTokens) {
    // Eğer hedef birebir "28" veya "twenty-eight" değil de ayrı "twenty" + "eight" içeriyorsa
    const words = numberToSpokenWords(st.clean);
    if (
      words &&
      words.length === 2 &&
      !targetCleanSet.has(st.clean) &&
      !targetCleanSet.has(`${words[0]}-${words[1]}`) &&
      targetCleanSet.has(words[0])
    ) {
      expanded.push({ display: words[0], clean: words[0] });
      expanded.push({ display: words[1], clean: words[1] });
      continue;
    }

    // Hedef iki kelime ("do", "not") ama konuşulan tek kasılma ("don't") ise aç
    const contrExp = CONTRACTION_EXPANSIONS[st.clean];
    if (contrExp && !targetCleanSet.has(st.clean)) {
      const matchingTwoWord = contrExp.find(
        (seq) =>
          seq.length === 2 &&
          targetTokens.some(
            (t, idx) =>
              t.clean === seq[0] && targetTokens[idx + 1]?.clean === seq[1]
          )
      );
      if (matchingTwoWord) {
        expanded.push({
          display: `${st.display} (${matchingTwoWord[0]})`,
          clean: matchingTwoWord[0],
        });
        expanded.push({
          display: `${st.display} (${matchingTwoWord[1]})`,
          clean: matchingTwoWord[1],
        });
        continue;
      }
    }

    expanded.push(st);
  }

  // 2) Konuşulan iki kelimeyi hedef tek kasılma ("don't") veya tireli kelime ("twenty-eight") ile birleştir
  const merged: RawToken[] = [];
  for (let i = 0; i < expanded.length; i++) {
    const cur = expanded[i];
    const next = expanded[i + 1];
    if (next) {
      // Tireli birleşik veya sayı: "twenty" + "eight" -> "twenty-eight"
      const hyphenated = `${cur.clean}-${next.clean}`;
      const numPair = canonicalNumberValue(`${cur.clean} ${next.clean}`);
      const targetHasHyphenOrNum = targetTokens.some(
        (t) =>
          t.clean === hyphenated ||
          (numPair !== null && canonicalNumberValue(t.clean) === numPair)
      );
      if (targetHasHyphenOrNum) {
        merged.push({
          display: `${cur.display} ${next.display}`,
          clean: hyphenated,
        });
        i++;
        continue;
      }

      // Açık iki kelime -> hedef kasılma ("do" + "not" -> "don't")
      const matchingContraction = targetTokens.find((t) =>
        CONTRACTION_EXPANSIONS[t.clean]?.some(
          (seq) =>
            seq.length === 2 && seq[0] === cur.clean && seq[1] === next.clean
        )
      );
      if (matchingContraction) {
        merged.push({
          display: `${cur.display} ${next.display}`,
          clean: matchingContraction.clean,
        });
        i++;
        continue;
      }
    }
    merged.push(cur);
  }

  return merged;
}

/**
 * Hedef cümledeki gramer vurgusunun ("a few", "have lived", "the more ... the fewer")
 * hangi hedef kelime indekslerine karşılık geldiğini bulur.
 */
function resolveGrammarFocusIndices(
  targetTokens: RawToken[],
  highlight?: string
): Set<number> {
  const focus = new Set<number>();
  if (!highlight?.trim()) return focus;

  const segments = highlight
    .split(/\.\.\.|…/)
    .map((s) => tokenizeDisplayWords(s).map((t) => t.clean))
    .filter((seg) => seg.length > 0);

  for (const seg of segments) {
    for (let i = 0; i <= targetTokens.length - seg.length; i++) {
      let ok = true;
      for (let j = 0; j < seg.length; j++) {
        if (targetTokens[i + j].clean !== seg[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        for (let j = 0; j < seg.length; j++) focus.add(i + j);
        break;
      }
    }
  }
  return focus;
}

function buildWordTip(
  targetClean: string,
  spokenClean: string | null,
  status: PronunciationWordStatus
): string | null {
  if (status === "correct") return null;

  if (status === "missing") {
    if (SHORT_FUNCTION_WORDS.has(targetClean)) {
      return `“${targetClean}” gibi kısa yapılar hızlı okurken yutulabiliyor; ritimde hafifçe dokunarak söyle.`;
    }
    return `“${targetClean}” kelimesi algılanmadı; kelimeye tıklayıp yavaş dinledikten sonra tekrar dene.`;
  }

  const t = targetClean.replace(/'/g, "");
  const s = (spokenClean ?? "").replace(/'/g, "");

  // -ed / -s / -ing son ek yutulması
  if (
    (t.endsWith("ed") && (t.slice(0, -2) === s || t.slice(0, -1) === s)) ||
    (t.endsWith("d") && t.slice(0, -1) === s)
  ) {
    return `“${targetClean}” sonundaki geçmiş zaman (-ed) sesi duyulmadı; sondaki /t/ veya /d/ sesini hafifçe çıkar.`;
  }
  if (
    (t.endsWith("s") && t.slice(0, -1) === s) ||
    (t.endsWith("es") && t.slice(0, -2) === s)
  ) {
    return `“${targetClean}” sonundaki -s takısı yutulmuş olabilir; son sesi netleştirmeye çalış.`;
  }
  if (t.endsWith("ing") && s.endsWith("in")) {
    return `“-ing” sonunu yumuşak geniz sesiyle tamamla.`;
  }

  // Türkçe konuşurların sık takıldığı sesler
  if (t.includes("th")) {
    return `“${targetClean}” içindeki “th” sesini dil ucunu üst-alt dişlerin arasına hafifçe değdirerek çıkar.`;
  }
  if ((t.includes("w") && s.includes("v")) || (t.includes("v") && s.includes("w"))) {
    return `“w” dudakları yuvarlayarak, “v” ise üst dişleri alt dudağa değdirerek çıkar.`;
  }

  if (status === "unclear") {
    return `“${spokenClean}” olarak yaklaşıldı; hedef telaffuzu yavaş dinleyip ünlü/son ses farkına kulak ver.`;
  }

  return `“${targetClean}” yerine “${spokenClean}” algılandı; kelimeyi yavaş dinleyip netleştir.`;
}

function buildSummaryTip(
  words: WordPronunciationResult[],
  extraWords: string[],
  grammarFocusMatched: boolean | null,
  grade: PronunciationGrade
): string {
  const focusIssues = words.filter(
    (w) => w.inGrammarFocus && w.status !== "correct"
  );
  if (focusIssues.length > 0) {
    const names = focusIssues.map((w) => `“${w.targetClean}”`).join(", ");
    return `Bu cümlenin gramer odağındaki ${names} kısmına özellikle dikkat et; hedef yapıyı yavaş dinleyip vurgulu tekrar et.`;
  }

  const missingShort = words.filter(
    (w) => w.status === "missing" && SHORT_FUNCTION_WORDS.has(w.targetClean)
  );
  if (missingShort.length > 0) {
    const sample = missingShort
      .slice(0, 2)
      .map((w) => `“${w.targetClean}”`)
      .join(" / ");
    return `Kısa ama anlamı değiştiren ${sample} kelimeleri atlandı; cümleyi acele etmeden bütün olarak söyle.`;
  }

  const weakWords = words.filter((w) => w.status === "unclear");
  if (weakWords.length > 0) {
    const first = weakWords[0];
    return (
      first.tipTr ??
      `“${first.targetClean}” kelimesi zayıf algılandı; üzerine dokunup yavaş telaffuzunu dinle.`
    );
  }

  const wrongWords = words.filter((w) => w.status === "wrong");
  if (wrongWords.length > 0) {
    const first = wrongWords[0];
    return `“${first.targetClean}” yerine “${first.spokenDisplay}” algılandı; kırmızı işaretli kelimelere dokunup dinleyebilirsin.`;
  }

  if (extraWords.length > 0) {
    return `Tüm hedef kelimeler net! Yalnızca fazladan algılanan “${extraWords[0]}” kelimesini çıkararak daha temiz akış yakalayabilirsin.`;
  }

  if (grammarFocusMatched === true && grade === "excellent") {
    return "Hem gramer odağı hem tüm kelimeler çok net algılandı; ritmin gayet doğal!";
  }

  return "Tüm kelimeler yüksek doğrulukla algılandı. İstersen kendi kaydını örnek sesle yan yana dinleyip tonlamanı kıyaslayabilirsin.";
}

/**
 * Kullanıcının söylediği İngilizce cümleyi hedef gramer cümlesiyle kelime kelime hizalar
 * ve her kelime için net/zayıf/yanlış/atlandı teşhisi üretir.
 */
export function evaluateSpokenSentence(
  targetSentence: string,
  rawSpokenTranscript: string,
  highlight?: string
): SentencePronunciationReport {
  const spokenTranscript = sanitizeWhisperTranscript(rawSpokenTranscript);
  const targetTokens = tokenizeDisplayWords(targetSentence);
  const rawSpokenTokens = tokenizeDisplayWords(spokenTranscript);
  const spokenTokens = harmonizeSpokenTokensToTarget(
    targetTokens,
    rawSpokenTokens
  );

  const focusIndices = resolveGrammarFocusIndices(targetTokens, highlight);

  const n = targetTokens.length;
  const m = spokenTokens.length;

  // Hiç konuşma algılanmadıysa temiz sıfır raporu döndür
  if (n === 0 || m === 0) {
    const missingWords: WordPronunciationResult[] = targetTokens.map(
      (t, idx) => ({
        index: idx,
        targetDisplay: t.display,
        targetClean: t.clean,
        spokenDisplay: null,
        status: "missing",
        similarity: 0,
        inGrammarFocus: focusIndices.has(idx),
        tipTr: buildWordTip(t.clean, null, "missing"),
      })
    );
    return {
      targetSentence,
      spokenTranscript,
      score: 0,
      grade: "retry",
      headlineTr: "Konuşma algılanamadı",
      summaryTipTr:
        "Mikrofona biraz daha yakın ve net şekilde İngilizce cümleyi tekrar etmeyi dene.",
      grammarFocusMatched: focusIndices.size > 0 ? false : null,
      grammarFocusWords: targetTokens
        .filter((_, idx) => focusIndices.has(idx))
        .map((t) => t.display),
      words: missingWords,
      extraWords: [],
      counts: {
        total: n,
        correct: 0,
        unclear: 0,
        wrong: 0,
        missing: n,
        extra: 0,
      },
    };
  }

  // Needleman-Wunsch global hizalama tablosu
  // Match: +3.0, Unclear (>=0.58): +0.8..+2.2, Wrong substitution: -1.1, Gap (missing/extra): -1.45
  const GAP_PENALTY = -1.45;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0)
  );
  const back: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0)
  ); // 1 = diag, 2 = up (missing target), 3 = left (extra spoken)

  for (let i = 1; i <= n; i++) {
    dp[i][0] = i * GAP_PENALTY;
    back[i][0] = 2;
  }
  for (let j = 1; j <= m; j++) {
    dp[0][j] = j * GAP_PENALTY;
    back[0][j] = 3;
  }

  const simMatrix: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) =>
      computeWordSimilarity(targetTokens[i].clean, spokenTokens[j].clean)
    )
  );

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sim = simMatrix[i - 1][j - 1];
      let subScore: number;
      if (sim >= 0.999) {
        subScore = 3.2;
      } else if (sim >= 0.58) {
        subScore = 0.6 + (sim - 0.58) * 3.8;
      } else {
        subScore = -1.15 + sim * 0.4;
      }

      const diag = dp[i - 1][j - 1] + subScore;
      const up = dp[i - 1][j] + GAP_PENALTY;
      const left = dp[i][j - 1] + GAP_PENALTY;

      if (diag >= up && diag >= left) {
        dp[i][j] = diag;
        back[i][j] = 1;
      } else if (up >= left) {
        dp[i][j] = up;
        back[i][j] = 2;
      } else {
        dp[i][j] = left;
        back[i][j] = 3;
      }
    }
  }

  // Geri izleme (traceback)
  const alignedTarget: Array<{
    targetIdx: number;
    spokenToken: RawToken | null;
    sim: number;
  }> = [];
  const extraWordsReversed: string[] = [];

  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const dir = back[i][j];
    if (i > 0 && j > 0 && dir === 1) {
      alignedTarget.push({
        targetIdx: i - 1,
        spokenToken: spokenTokens[j - 1],
        sim: simMatrix[i - 1][j - 1],
      });
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === 2)) {
      alignedTarget.push({
        targetIdx: i - 1,
        spokenToken: null,
        sim: 0,
      });
      i--;
    } else {
      extraWordsReversed.push(spokenTokens[j - 1].display);
      j--;
    }
  }

  alignedTarget.reverse();
  const extraWords = extraWordsReversed.reverse();

  let correct = 0;
  let unclear = 0;
  let wrong = 0;
  let missing = 0;

  const words: WordPronunciationResult[] = alignedTarget.map((item) => {
    const target = targetTokens[item.targetIdx];
    const spoken = item.spokenToken;
    let status: PronunciationWordStatus;

    if (!spoken) {
      status = "missing";
      missing++;
    } else if (item.sim >= 0.999) {
      status = "correct";
      correct++;
    } else if (item.sim >= 0.58) {
      status = "unclear";
      unclear++;
    } else {
      status = "wrong";
      wrong++;
    }

    return {
      index: item.targetIdx,
      targetDisplay: target.display,
      targetClean: target.clean,
      spokenDisplay: spoken ? spoken.display : null,
      status,
      similarity: Math.round(item.sim * 100) / 100,
      inGrammarFocus: focusIndices.has(item.targetIdx),
      tipTr: buildWordTip(target.clean, spoken?.clean ?? null, status),
    };
  });

  // Ağırlıklı skor hesabı (0..100)
  const rawPoints = correct * 1.0 + unclear * 0.52;
  const extraPenalty = Math.min(0.18, extraWords.length * 0.045);
  const rawRatio = Math.max(0, rawPoints / Math.max(1, n) - extraPenalty);
  const score = Math.round(rawRatio * 100);

  let grade: PronunciationGrade;
  let headlineTr: string;
  if (score >= 92 && wrong === 0 && missing === 0) {
    grade = "excellent";
    headlineTr = "Kusursuz netlikte söyledin";
  } else if (score >= 82) {
    grade = "good";
    headlineTr = "Çok iyi, küçük ince ayarlar kaldı";
  } else if (score >= 58) {
    grade = "fair";
    headlineTr = "Anlaşılır ama bazı kelimeler kaçtı";
  } else {
    grade = "retry";
    headlineTr = "Bir kez daha deneyelim";
  }

  const grammarFocusMatched =
    focusIndices.size > 0
      ? words
          .filter((w) => w.inGrammarFocus)
          .every((w) => w.status === "correct")
      : null;

  const summaryTipTr = buildSummaryTip(
    words,
    extraWords,
    grammarFocusMatched,
    grade
  );

  return {
    targetSentence,
    spokenTranscript,
    score,
    grade,
    headlineTr,
    summaryTipTr,
    grammarFocusMatched,
    grammarFocusWords: targetTokens
      .filter((_, idx) => focusIndices.has(idx))
      .map((t) => t.display),
    words,
    extraWords,
    counts: {
      total: n,
      correct,
      unclear,
      wrong,
      missing,
      extra: extraWords.length,
    },
  };
}
