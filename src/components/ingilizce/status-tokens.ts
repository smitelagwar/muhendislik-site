import type {
  LexiconItem,
  LexiconTrack,
  MasteryStatus,
} from "@/lib/ingilizce/types";

export interface StatusMetaItem {
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  buttonClass: string;
  activeButtonClass: string;
}

export const STATUS_META: Record<MasteryStatus, StatusMetaItem> = {
  none: {
    label: "Bakılmadı",
    shortLabel: "—",
    description: "Henüz değerlendirilmedi",
    badgeClass:
      "border-stone-300/90 bg-stone-100 text-stone-700 dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-300",
    dotClass: "bg-stone-400 dark:bg-neutral-500",
    buttonClass:
      "border-border bg-card text-muted-foreground hover:border-stone-400 hover:bg-muted/70 hover:text-foreground dark:hover:border-neutral-600",
    activeButtonClass:
      "border-stone-600 bg-stone-700 text-white dark:border-neutral-400 dark:bg-neutral-200 dark:text-neutral-950",
  },
  bilmiyorum: {
    label: "Bilmiyorum",
    shortLabel: "Bilmiyorum",
    description: "Hemen akıllı tekrar kuyruğuna alınır",
    badgeClass:
      "border-rose-300/90 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-950/60 dark:text-rose-200",
    dotClass: "bg-rose-600 dark:bg-rose-400",
    buttonClass:
      "border-rose-200/90 bg-rose-50/75 text-rose-800 hover:border-rose-400 hover:bg-rose-100/85 active:scale-[0.98] dark:border-rose-500/30 dark:bg-rose-950/35 dark:text-rose-200 dark:hover:border-rose-400/60 dark:hover:bg-rose-950/65",
    activeButtonClass:
      "border-rose-700 bg-rose-700 text-white shadow-xs dark:border-rose-400 dark:bg-rose-600 dark:text-white",
  },
  "emin-degilim": {
    label: "Emin Değilim",
    shortLabel: "Emin Değilim",
    description: "Kısa aralıkla yeniden hatırlatılır",
    badgeClass:
      "border-amber-300/90 bg-amber-50 text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/60 dark:text-amber-200",
    dotClass: "bg-amber-600 dark:bg-amber-400",
    buttonClass:
      "border-amber-200/90 bg-amber-50/80 text-amber-900 hover:border-amber-400 hover:bg-amber-100/85 active:scale-[0.98] dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200 dark:hover:border-amber-400/60 dark:hover:bg-amber-950/65",
    activeButtonClass:
      "border-amber-700 bg-amber-700 text-white shadow-xs dark:border-amber-400 dark:bg-amber-500 dark:text-neutral-950",
  },
  biliyorum: {
    label: "Biliyorum",
    shortLabel: "Biliyorum",
    description: "Okuduğumda ve duyduğumda tanıyorum",
    badgeClass:
      "border-emerald-300/90 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-200",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
    buttonClass:
      "border-emerald-200/90 bg-emerald-50/75 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-100/85 active:scale-[0.98] dark:border-emerald-500/30 dark:bg-emerald-950/35 dark:text-emerald-200 dark:hover:border-emerald-400/60 dark:hover:bg-emerald-950/65",
    activeButtonClass:
      "border-emerald-700 bg-emerald-700 text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-600 dark:text-white",
  },
  aktif: {
    label: "Aktif Kullanıyorum",
    shortLabel: "Aktif",
    description: "Konuşma ve yazmada akıcı kullanıyorum",
    badgeClass:
      "border-sky-300/90 bg-sky-50 text-sky-800 dark:border-sky-500/35 dark:bg-sky-950/60 dark:text-sky-200",
    dotClass: "bg-sky-600 dark:bg-sky-400",
    buttonClass:
      "border-sky-200/90 bg-sky-50/75 text-sky-800 hover:border-sky-400 hover:bg-sky-100/85 active:scale-[0.98] dark:border-sky-500/30 dark:bg-sky-950/35 dark:text-sky-200 dark:hover:border-sky-400/60 dark:hover:bg-sky-950/65",
    activeButtonClass:
      "border-sky-700 bg-sky-700 text-white shadow-xs dark:border-sky-400 dark:bg-sky-600 dark:text-white",
  },
};

export const TRACK_PILL_CLASSES: Record<LexiconTrack, string> = {
  A1: "border-emerald-300/80 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/55 dark:text-emerald-200",
  A2: "border-teal-300/80 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-950/55 dark:text-teal-200",
  B1: "border-sky-300/80 bg-sky-50 text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/55 dark:text-sky-200",
  B2: "border-indigo-300/80 bg-indigo-50 text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/55 dark:text-indigo-200",
  C1: "border-violet-300/80 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-950/55 dark:text-violet-200",
  C2: "border-amber-300/80 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/55 dark:text-amber-200",
  PV: "border-rose-300/80 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/55 dark:text-rose-200",
  GK: "border-cyan-300/80 bg-cyan-50 text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-950/55 dark:text-cyan-200",
  ED: "border-orange-300/80 bg-orange-50 text-orange-900 dark:border-orange-500/30 dark:bg-orange-950/55 dark:text-orange-200",
};

const MASTERY_CYCLE: readonly MasteryStatus[] = [
  "none",
  "biliyorum",
  "emin-degilim",
  "bilmiyorum",
  "aktif",
];

export function cycleMasteryStatus(current: MasteryStatus): MasteryStatus {
  const index = MASTERY_CYCLE.indexOf(current);
  if (index === -1) return "biliyorum";
  return MASTERY_CYCLE[(index + 1) % MASTERY_CYCLE.length];
}

export function formatItemCode(item: LexiconItem): string {
  if (item.t === "PV" || item.t === "GK" || item.t === "ED") {
    return item.c;
  }
  return `${item.t} · ${item.c}`;
}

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

  // Full slash alternatives like "Kind of / Sort of"
  if (cleaned.includes(" / ")) {
    return cleaned
      .split(" / ")
      .map((part) => part.trim())
      .filter(Boolean);
  }

  // Inline slash alternatives like "have a shower/bath" -> ["have a shower", "have a bath"]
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
 * Safely finds the target expression (or its inflected/separable verb phrase)
 * inside an example sentence without using dangerouslySetInnerHTML.
 */
export function splitHighlightedExample(
  example: string,
  expr: string
): { before: string; match: string; after: string } | null {
  if (!example || !expr) return null;

  const variants = expandSlashVariants(expr);
  if (variants.length === 0) return null;

  // Pass 1: exact case-insensitive match with word boundaries
  for (const variant of variants) {
    const escaped = escapeRegExp(variant);
    const exactRegex = new RegExp(`(?<!\\w)${escaped}(?!\\w)`, "i");
    const exactHit = sliceMatch(example, exactRegex);
    if (exactHit) return exactHit;
  }

  // Pass 2: inflected leading verb + placeholder-aware contiguous phrase match
  for (const variant of variants) {
    const words = variant.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const parts = words.map((w, idx) => buildTokenPattern(w, idx === 0));
    const joined = parts.join("\\s+");
    const inflectedRegex = new RegExp(`(?<!\\w)${joined}(?!\\w)`, "i");
    const hit = sliceMatch(example, inflectedRegex);
    if (hit) return hit;
  }

  // Pass 3: separable phrasal verb or collocation with 1-3 intervening words
  // e.g. "took the whole engine apart", "have a hot bath", "putting that IKEA wardrobe together"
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
