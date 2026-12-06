const IRREGULAR_VERB_FORMS: Record<string, readonly string[]> = {
  be: ["be", "am", "is", "are", "was", "were", "been", "being"],
  beat: ["beat", "beats", "beaten", "beating"],
  become: ["become", "becomes", "became", "becoming"],
  begin: ["begin", "begins", "began", "begun", "beginning"],
  blow: ["blow", "blows", "blew", "blown", "blowing"],
  break: ["break", "breaks", "broke", "broken", "breaking"],
  bring: ["bring", "brings", "brought", "bringing"],
  build: ["build", "builds", "built", "building"],
  burn: ["burn", "burns", "burned", "burnt", "burning"],
  buy: ["buy", "buys", "bought", "buying"],
  catch: ["catch", "catches", "caught", "catching"],
  choose: ["choose", "chooses", "chose", "chosen", "choosing"],
  come: ["come", "comes", "came", "coming"],
  cost: ["cost", "costs", "costing"],
  cut: ["cut", "cuts", "cutting"],
  deal: ["deal", "deals", "dealt", "dealing"],
  do: ["do", "does", "did", "done", "doing"],
  draw: ["draw", "draws", "drew", "drawn", "drawing"],
  drink: ["drink", "drinks", "drank", "drunk", "drinking"],
  drive: ["drive", "drives", "drove", "driven", "driving"],
  eat: ["eat", "eats", "ate", "eaten", "eating"],
  fall: ["fall", "falls", "fell", "fallen", "falling"],
  feel: ["feel", "feels", "felt", "feeling"],
  fight: ["fight", "fights", "fought", "fighting"],
  find: ["find", "finds", "found", "finding"],
  fly: ["fly", "flies", "flew", "flown", "flying"],
  forget: ["forget", "forgets", "forgot", "forgotten", "forgetting"],
  get: ["get", "gets", "got", "gotten", "getting"],
  give: ["give", "gives", "gave", "given", "giving"],
  go: ["go", "goes", "went", "gone", "going"],
  grow: ["grow", "grows", "grew", "grown", "growing"],
  hang: ["hang", "hangs", "hung", "hanged", "hanging"],
  have: ["have", "has", "had", "having"],
  hear: ["hear", "hears", "heard", "hearing"],
  hide: ["hide", "hides", "hid", "hidden", "hiding"],
  hit: ["hit", "hits", "hitting"],
  hold: ["hold", "holds", "held", "holding"],
  keep: ["keep", "keeps", "kept", "keeping"],
  know: ["know", "knows", "knew", "known", "knowing"],
  lay: ["lay", "lays", "laid", "laying"],
  lead: ["lead", "leads", "led", "leading"],
  leave: ["leave", "leaves", "left", "leaving"],
  lend: ["lend", "lends", "lent", "lending"],
  let: ["let", "lets", "letting"],
  lie: ["lie", "lies", "lay", "lain", "lying"],
  light: ["light", "lights", "lit", "lighted", "lighting"],
  lose: ["lose", "loses", "lost", "losing"],
  make: ["make", "makes", "made", "making"],
  mean: ["mean", "means", "meant", "meaning"],
  meet: ["meet", "meets", "met", "meeting"],
  pay: ["pay", "pays", "paid", "paying"],
  put: ["put", "puts", "putting"],
  read: ["read", "reads", "reading"],
  ride: ["ride", "rides", "rode", "ridden", "riding"],
  ring: ["ring", "rings", "rang", "rung", "ringing"],
  rise: ["rise", "rises", "rose", "risen", "rising"],
  run: ["run", "runs", "ran", "running"],
  say: ["say", "says", "said", "saying"],
  see: ["see", "sees", "saw", "seen", "seeing"],
  sell: ["sell", "sells", "sold", "selling"],
  send: ["send", "sends", "sent", "sending"],
  set: ["set", "sets", "setting"],
  shake: ["shake", "shakes", "shook", "shaken", "shaking"],
  show: ["show", "shows", "showed", "shown", "showing"],
  shut: ["shut", "shuts", "shutting"],
  sit: ["sit", "sits", "sat", "sitting"],
  sleep: ["sleep", "sleeps", "slept", "sleeping"],
  speak: ["speak", "speaks", "spoke", "spoken", "speaking"],
  spend: ["spend", "spends", "spent", "spending"],
  split: ["split", "splits", "splitting"],
  spread: ["spread", "spreads", "spreading"],
  stand: ["stand", "stands", "stood", "standing"],
  steal: ["steal", "steals", "stole", "stolen", "stealing"],
  stick: ["stick", "sticks", "stuck", "sticking"],
  strike: ["strike", "strikes", "struck", "striking"],
  swear: ["swear", "swears", "swore", "sworn", "swearing"],
  take: ["take", "takes", "took", "taken", "taking"],
  teach: ["teach", "teaches", "taught", "teaching"],
  tear: ["tear", "tears", "tore", "torn", "tearing"],
  tell: ["tell", "tells", "told", "telling"],
  think: ["think", "thinks", "thought", "thinking"],
  throw: ["throw", "throws", "threw", "thrown", "throwing"],
  understand: ["understand", "understands", "understood", "understanding"],
  wake: ["wake", "wakes", "woke", "woken", "waking"],
  wear: ["wear", "wears", "wore", "worn", "wearing"],
  win: ["win", "wins", "won", "winning"],
  write: ["write", "writes", "wrote", "written", "writing"],
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildWordPattern(word: string, allowInflection: boolean): string {
  const lower = word.toLowerCase();
  if (!allowInflection) {
    return escapeRegExp(word);
  }
  const irregular = IRREGULAR_VERB_FORMS[lower];
  if (irregular) {
    return `(?:${irregular.map(escapeRegExp).join("|")})`;
  }
  if (/^[a-z]{3,}$/i.test(word)) {
    const escaped = escapeRegExp(word);
    if (lower.endsWith("e")) {
      const stem = escapeRegExp(word.slice(0, -1));
      return `(?:${escaped}(?:s|d)?|${stem}ing)`;
    }
    if (lower.endsWith("y") && !/[aeiou]y$/i.test(lower)) {
      const stem = escapeRegExp(word.slice(0, -1));
      return `(?:${escaped}(?:ing)?|${stem}(?:ies|ied))`;
    }
    return `(?:${escaped}(?:s|es|ed|ing)?)`;
  }
  return escapeRegExp(word);
}

function expandSlashVariants(raw: string): string[] {
  const cleaned = raw
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  // Tam eğik çizgi alternatifleri: "Kind of / Sort of"
  if (cleaned.includes(" / ")) {
    return cleaned
      .split(" / ")
      .map((part) => part.trim())
      .filter(Boolean);
  }

  // Satır içi eğik çizgi alternatifleri: "have a shower/bath" -> ["have a shower", "have a bath"]
  if (cleaned.includes("/")) {
    const tokens = cleaned.split(" ");
    let variants: string[] = [""];
    for (const token of tokens) {
      const parts = token.includes("/")
        ? token.split("/").filter(Boolean)
        : [token];
      const next: string[] = [];
      for (const prefix of variants) {
        for (const part of parts) {
          next.push(prefix ? `${prefix} ${part}` : part);
          if (next.length >= 12) break;
        }
        if (next.length >= 12) break;
      }
      variants = next;
    }
    return variants;
  }

  return [cleaned];
}

function sliceMatch(
  example: string,
  regex: RegExp
): { before: string; match: string; after: string } | null {
  const match = regex.exec(example);
  if (!match || match.index === undefined || match[0].length === 0) {
    return null;
  }
  const start = match.index;
  const end = start + match[0].length;
  return {
    before: example.slice(0, start),
    match: example.slice(start, end),
    after: example.slice(end),
  };
}

const PLACEHOLDER_WORDS = new Set([
  "someone",
  "something",
  "somebody",
  "oneself",
  "sb",
  "sth",
]);

function buildTokenPattern(word: string, isHead: boolean): string {
  const lower = word.toLowerCase();
  if (PLACEHOLDER_WORDS.has(lower)) {
    return "[A-Za-z'’-]+(?:\\s+[A-Za-z'’-]+){0,2}";
  }
  return buildWordPattern(word, isHead);
}

/**
 * Örnek cümle içindeki hedef ifadeyi (düzensiz fiil çekimleri ve ayrılabilir
 * phrasal verb yapıları dahil) güvenli biçimde bölümler.
 */
export function splitHighlightedExample(
  example: string,
  expr: string
): { before: string; match: string; after: string } | null {
  if (!example || !expr) return null;

  const variants = expandSlashVariants(expr);
  if (variants.length === 0) return null;

  // 1. geçiş: kelime sınırlarıyla tam eşleşme
  for (const variant of variants) {
    const escaped = escapeRegExp(variant);
    const exactRegex = new RegExp(`(?<!\\w)${escaped}(?!\\w)`, "i");
    const exactHit = sliceMatch(example, exactRegex);
    if (exactHit) return exactHit;
  }

  // 2. geçiş: çekimli baş fiil + yer tutucu destekli bitişik ifade eşleşmesi
  for (const variant of variants) {
    const words = variant.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const parts = words.map((w, idx) => buildTokenPattern(w, idx === 0));
    const joined = parts.join("\\s+");
    const inflectedRegex = new RegExp(`(?<!\\w)${joined}(?!\\w)`, "i");
    const hit = sliceMatch(example, inflectedRegex);
    if (hit) return hit;
  }

  // 3. geçiş: araya 1-3 sözcük giren ayrılabilir phrasal verb veya eşdizim eşleşmesi
  for (const variant of variants) {
    const words = variant.split(/\s+/).filter(Boolean);
    if (words.length < 2) continue;
    const parts = words.map((w, idx) => buildTokenPattern(w, idx === 0));
    const head = parts[0];
    const rest = parts.slice(1);
    const gap = "(?:\\s+[A-Za-z'’-]+){0,3}\\s+";
    const pattern =
      rest.length === 1
        ? `${head}${gap}${rest[0]}`
        : `${head}${gap}${rest.slice(0, -1).join("\\s+")}${gap}${rest[rest.length - 1]}`;
    const looseRegex = new RegExp(`(?<!\\w)${pattern}(?!\\w)`, "i");
    const hit = sliceMatch(example, looseRegex);
    if (hit) return hit;
  }

  return null;
}
