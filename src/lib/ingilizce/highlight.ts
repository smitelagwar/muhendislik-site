const IRREGULAR_VERB_FORMS: Record<string, readonly string[]> = {
  be: ["be", "am", "is", "are", "was", "were", "been", "being", "isn't", "aren't", "wasn't", "weren't"],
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
  do: ["do", "does", "did", "done", "doing", "don't", "doesn't", "didn't"],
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
  have: ["have", "has", "had", "having", "haven't", "hasn't", "hadn't"],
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
  lie: ["lie", "lies", "lay", "lain", "lied", "lying"],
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
  sing: ["sing", "sings", "sang", "sung", "singing"],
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
  // Düzensiz çoğul isimler, sıfat dereceleri, yardımcı fiiller ve özel formlar
  analysis: ["analysis", "analyses"],
  anchorman: ["anchorman", "anchormen"],
  are: ["are", "aren't"],
  arise: ["arise", "arises", "arose", "arisen", "arising"],
  axis: ["axis", "axes"],
  babysit: ["babysit", "babysits", "babysat", "babysitting"],
  bad: ["bad", "worse", "worst"],
  barman: ["barman", "barmen"],
  basis: ["basis", "bases"],
  bend: ["bend", "bends", "bent", "bending"],
  bind: ["bind", "binds", "bound", "binding"],
  bleed: ["bleed", "bleeds", "bled", "bleeding"],
  bookshelf: ["bookshelf", "bookshelves"],
  breed: ["breed", "breeds", "bred", "breeding"],
  "brother-in-law": ["brother-in-law", "brothers-in-law"],
  businessman: ["businessman", "businessmen"],
  businesswoman: ["businesswoman", "businesswomen"],
  cactus: ["cactus", "cacti", "cactuses"],
  calf: ["calf", "calves"],
  can: ["can", "cannot", "can't", "could", "couldn't"],
  child: ["child", "children", "child's", "children's"],
  could: ["could", "couldn't"],
  countryman: ["countryman", "countrymen"],
  craftsman: ["craftsman", "craftsmen"],
  crisis: ["crisis", "crises"],
  curriculum: ["curriculum", "curricula", "curriculums"],
  "cybercafé": ["cybercafé", "cybercafés"],
  "daughter-in-law": ["daughter-in-law", "daughters-in-law"],
  diagnosis: ["diagnosis", "diagnoses"],
  did: ["did", "didn't"],
  die: ["die", "dies", "died", "dying"],
  dig: ["dig", "digs", "dug", "digging"],
  does: ["does", "doesn't"],
  dwarf: ["dwarf", "dwarfs", "dwarves"],
  englishman: ["englishman", "englishmen"],
  equilibrium: ["equilibrium", "equilibria", "equilibriums"],
  equip: ["equip", "equips", "equipped", "equipping"],
  far: ["far", "farther", "further", "farthest", "furthest"],
  "father-in-law": ["father-in-law", "fathers-in-law"],
  feed: ["feed", "feeds", "fed", "feeding"],
  fisherman: ["fisherman", "fishermen"],
  flee: ["flee", "flees", "fled", "fleeing"],
  foot: ["foot", "feet"],
  forbid: ["forbid", "forbids", "forbade", "forbidden", "forbidding"],
  foreman: ["foreman", "foremen"],
  foresee: ["foresee", "foresees", "foresaw", "foreseen", "foreseeing"],
  forgive: ["forgive", "forgives", "forgave", "forgiven", "forgiving"],
  formula: ["formula", "formulas", "formulae"],
  freeze: ["freeze", "freezes", "froze", "frozen", "freezing"],
  freshman: ["freshman", "freshmen"],
  frolic: ["frolic", "frolics", "frolicked", "frolicking"],
  gentleman: ["gentleman", "gentlemen"],
  good: ["good", "better", "best"],
  goose: ["goose", "geese"],
  grandchild: ["grandchild", "grandchildren"],
  had: ["had", "hadn't"],
  half: ["half", "halves"],
  has: ["has", "hasn't"],
  hero: ["hero", "heroes"],
  housewife: ["housewife", "housewives"],
  hypothesis: ["hypothesis", "hypotheses"],
  iceman: ["iceman", "icemen"],
  index: ["index", "indexes", "indices"],
  indiscrete: ["indiscrete", "indiscreet"],
  interweave: ["interweave", "interweaves", "interwove", "interwoven", "interweaving"],
  is: ["is", "isn't"],
  kneel: ["kneel", "kneels", "knelt", "kneeled", "kneeling"],
  knife: ["knife", "knives"],
  leaf: ["leaf", "leaves"],
  leap: ["leap", "leaps", "leaped", "leapt", "leaping"],
  life: ["life", "lives"],
  little: ["little", "less", "least"],
  loaf: ["loaf", "loaves"],
  man: ["man", "men", "man's", "men's"],
  many: ["many", "more", "most"],
  medium: ["medium", "mediums", "media"],
  midwife: ["midwife", "midwives"],
  minster: ["minster", "minsters", "minister", "ministers", "ministered", "ministering"],
  mislead: ["mislead", "misleads", "misled", "misleading"],
  misunderstand: ["misunderstand", "misunderstands", "misunderstood", "misunderstanding"],
  "mother-in-law": ["mother-in-law", "mothers-in-law"],
  mouse: ["mouse", "mice"],
  much: ["much", "more", "most"],
  must: ["must", "mustn't"],
  need: ["need", "needs", "needed", "needing", "needn't"],
  neurosis: ["neurosis", "neuroses"],
  nobleman: ["nobleman", "noblemen"],
  nucleus: ["nucleus", "nuclei", "nucleuses"],
  oasis: ["oasis", "oases"],
  outdo: ["outdo", "outdoes", "outdid", "outdone", "outdoing"],
  outgrow: ["outgrow", "outgrows", "outgrew", "outgrown", "outgrowing"],
  outshine: ["outshine", "outshines", "outshone", "outshining"],
  overcome: ["overcome", "overcomes", "overcame", "overcoming"],
  overhear: ["overhear", "overhears", "overheard", "overhearing"],
  overlay: ["overlay", "overlays", "overlaid", "overlaying"],
  oversee: ["oversee", "oversees", "oversaw", "overseen", "overseeing"],
  overtake: ["overtake", "overtakes", "overtook", "overtaken", "overtaking"],
  ox: ["ox", "oxen"],
  parenthesis: ["parenthesis", "parentheses"],
  person: ["person", "people", "persons", "person's"],
  phenomenon: ["phenomenon", "phenomena"],
  policeman: ["policeman", "policemen"],
  policewoman: ["policewoman", "policewomen"],
  porten: ["portent", "portents", "porten"],
  quit: ["quit", "quits", "quitted", "quitting"],
  radius: ["radius", "radii", "radiuses"],
  rebuild: ["rebuild", "rebuilds", "rebuilt", "rebuilding"],
  redo: ["redo", "redoes", "redid", "redone", "redoing"],
  repay: ["repay", "repays", "repaid", "repaying"],
  retell: ["retell", "retells", "retold", "retelling"],
  rethink: ["rethink", "rethinks", "rethought", "rethinking"],
  rewrite: ["rewrite", "rewrites", "rewrote", "rewritten", "rewriting"],
  salesman: ["salesman", "salesmen"],
  scarf: ["scarf", "scarfs", "scarves"],
  schoolchild: ["schoolchild", "schoolchildren"],
  seek: ["seek", "seeks", "sought", "seeking"],
  self: ["self", "selves"],
  sew: ["sew", "sews", "sewed", "sewn", "sewing"],
  sheaf: ["sheaf", "sheaves"],
  shelf: ["shelf", "shelves"],
  shine: ["shine", "shines", "shone", "shined", "shining"],
  shoot: ["shoot", "shoots", "shot", "shooting"],
  should: ["should", "shouldn't"],
  shrink: ["shrink", "shrinks", "shrank", "shrunk", "shrinking"],
  singe: ["singe", "singes", "singed", "singeing"],
  sink: ["sink", "sinks", "sank", "sunk", "sinking"],
  "sister-in-law": ["sister-in-law", "sisters-in-law"],
  slide: ["slide", "slides", "slid", "sliding"],
  snowman: ["snowman", "snowmen"],
  "son-in-law": ["son-in-law", "sons-in-law"],
  sow: ["sow", "sows", "sowed", "sown", "sowing"],
  spin: ["spin", "spins", "spun", "spinning"],
  spit: ["spit", "spits", "spat", "spitting"],
  spoil: ["spoil", "spoils", "spoiled", "spoilt", "spoiling"],
  spokesman: ["spokesman", "spokesmen"],
  spring: ["spring", "springs", "sprang", "sprung", "springing"],
  statesman: ["statesman", "statesmen"],
  stimulus: ["stimulus", "stimuli"],
  sting: ["sting", "stings", "stung", "stinging"],
  stink: ["stink", "stinks", "stank", "stunk", "stinking"],
  stride: ["stride", "strides", "strode", "striding"],
  strive: ["strive", "strives", "strove", "striven", "striving"],
  sweep: ["sweep", "sweeps", "swept", "sweeping"],
  swell: ["swell", "swells", "swelled", "swollen", "swelling"],
  swim: ["swim", "swims", "swam", "swum", "swimming"],
  swing: ["swing", "swings", "swung", "swinging"],
  synopsis: ["synopsis", "synopses"],
  synthesis: ["synthesis", "syntheses"],
  thesis: ["thesis", "theses"],
  thief: ["thief", "thieves"],
  thrust: ["thrust", "thrusts", "thrusting"],
  tie: ["tie", "ties", "tied", "tying"],
  tiptoe: ["tiptoe", "tiptoes", "tiptoed", "tiptoeing"],
  tooth: ["tooth", "teeth"],
  tradesman: ["tradesman", "tradesmen"],
  tread: ["tread", "treads", "trod", "trodden", "treading"],
  undergo: ["undergo", "undergoes", "underwent", "undergone", "undergoing"],
  undertake: ["undertake", "undertakes", "undertook", "undertaken", "undertaking"],
  undo: ["undo", "undoes", "undid", "undone", "undoing"],
  upset: ["upset", "upsets", "upsetting"],
  vortex: ["vortex", "vortexes", "vortices"],
  was: ["was", "wasn't"],
  watchman: ["watchman", "watchmen"],
  weave: ["weave", "weaves", "wove", "woven", "weaving"],
  weep: ["weep", "weeps", "wept", "weeping"],
  were: ["were", "weren't"],
  wife: ["wife", "wives"],
  will: ["will", "won't"],
  wind: ["wind", "winds", "wound", "winding"],
  withdraw: ["withdraw", "withdraws", "withdrew", "withdrawn", "withdrawing"],
  withstand: ["withstand", "withstands", "withstood", "withstanding"],
  wolf: ["wolf", "wolves"],
  woman: ["woman", "women", "woman's", "women's"],
  workman: ["workman", "workmen"],
  would: ["would", "wouldn't"],
  wring: ["wring", "wrings", "wrung", "wringing"],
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
  if (word.includes("-")) {
    const segments = word.split("-");
    const last = segments[segments.length - 1];
    if (last && /^[a-z]{2,}$/i.test(last)) {
      const prefix = segments.slice(0, -1).map(escapeRegExp).join("-");
      return `${prefix}-${buildWordPattern(last, true)}`;
    }
  }
  if (/^[a-z]{2,}$/i.test(word)) {
    const escaped = escapeRegExp(word);
    if (lower.endsWith("ies") && lower.length > 4) {
      const baseY = lower.slice(0, -3) + "y";
      if (IRREGULAR_VERB_FORMS[baseY]) {
        return `(?:${IRREGULAR_VERB_FORMS[baseY].map(escapeRegExp).join("|")})`;
      }
      const stem = escapeRegExp(lower.slice(0, -3));
      return `(?:${stem}(?:y|ies|ied|ying))`;
    }
    if (lower.endsWith("s") && !lower.endsWith("ss") && lower.length > 3) {
      const baseNoS = lower.slice(0, -1);
      if (IRREGULAR_VERB_FORMS[baseNoS]) {
        return `(?:${IRREGULAR_VERB_FORMS[baseNoS].map(escapeRegExp).join("|")})`;
      }
      if (/^(?:depends|explains|makes|takes|comes|goes|runs|turns|looks|gets|gives|keeps|holds|works|calls|stands|sticks|counts|deals|moves|speaks|shows|falls|cuts|drops|hangs|backs|pays|blows|freaks|zones|burns|messes|calms|carries|breaks|brings|picks|pulls|checks|figures|finds|ends|sorts|points|rings|costs|beats|hits|misses|draws|plays|reads|jumps)$/.test(lower)) {
        return buildWordPattern(baseNoS, true);
      }
    }
    if (lower.endsWith("ee")) {
      return `(?:${escaped}(?:s|d|ing)?)`;
    }
    if (lower.endsWith("e")) {
      const stem = escapeRegExp(word.slice(0, -1));
      return `(?:${escaped}(?:s|d|r|st)?|${stem}ing)`;
    }
    if (lower.endsWith("y") && !/[aeiou]y$/i.test(lower)) {
      const stem = escapeRegExp(word.slice(0, -1));
      return `(?:${escaped}(?:ing)?|${stem}(?:ies|ied|ier|iest))`;
    }
    // CVC çift ünsüzlü düzenli çekimler (big -> bigger, stop -> stopped, plan -> planning, quip -> quipped)
    if (/(?:qu|[bcdfghjklmnpqrstvwxyz])[aeiou][bdgklmnprt]$/i.test(lower)) {
      const doubled = escapeRegExp(word + word.slice(-1));
      return `(?:${escaped}(?:s|es|ed|ing|er|est)?|${doubled}(?:ed|ing|er|est))`;
    }
    return `(?:${escaped}(?:s|es|ed|ing|er|est)?)`;
  }
  return escapeRegExp(word);
}

function stripGrammarMeta(raw: string): string {
  return raw
    .replace(/\s*\+\s*(?:-ing|to\b|yalın fiil|olumlu fiil|fiil|isim\/-ing|isim|şey|cümle|inf|noun|adj)/gi, "")
    .replace(/[?!]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function expandSlashVariants(expr: string): string[] {
  const cleaned = expr
    .replace(/\((?!someone\)|something\)|somebody\)|to\))[^)]*\)/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  // Karşılaştırmalı başlıklar: "used to vs be used to", "although vs despite", "stop + -ing vs stop to + fiil"
  if (/\s+vs\.?\s+/i.test(cleaned)) {
    const out: string[] = [];
    for (const part of cleaned.split(/\s+vs\.?\s+/i)) {
      const sub = expandSlashVariants(part);
      for (const s of sub) {
        if (s && !out.includes(s)) out.push(s);
      }
    }
    return out;
  }

  // Gramer meta eklerini temizle: "avoid + -ing" -> "avoid", "manage to + fiil" -> "manage to"
  const metaStripped = stripGrammarMeta(cleaned);
  if (metaStripped !== cleaned && metaStripped.length > 0) {
    return expandSlashVariants(metaStripped);
  }

  const lowerCleaned = cleaned.toLowerCase();
  const specialVariants: Record<string, string[]> = {
    "used to": ["used to", "use to"],
    "had better": ["had better", "'d better", "’d better", "hadn't better"],
    "can't help": ["can't help", "couldn't help", "cannot help", "can help"],
    "i'd rather": ["I'd rather", "would rather", "'d rather", "’d rather"],
    "i couldn't care less": ["I couldn't care less", "couldn't care less", "could care less"],
    "that's beside the point": ["that's beside the point", "beside the point"],
    "get the hang of it": ["get the hang of it", "get the hang of"],
    "it depends": ["it depends", "depend on"],
    "up to you": ["up to you", "up to"],
    "i'm in": ["I'm in", "are you in", "you in"],
    "what's the catch": ["what's the catch", "no catch", "the catch"],
    "that explains it": ["that explains it", "that explain it"],
  };
  if (specialVariants[lowerCleaned]) {
    return specialVariants[lowerCleaned];
  }

  // Tam eğik çizgi alternatifleri: "Kind of / Sort of", "despite / in spite of"
  if (cleaned.includes(" / ")) {
    const out: string[] = [];
    for (const part of cleaned.split(" / ")) {
      const trimmed = stripGrammarMeta(part.trim());
      if (trimmed && !out.includes(trimmed)) out.push(trimmed);
    }
    return out;
  }

  // Satır içi eğik çizgi alternatifleri
  if (cleaned.includes("/")) {
    const slashParts = cleaned
      .split("/")
      .map((part) => stripGrammarMeta(part.trim()))
      .filter(Boolean);

    // Çok kelimeli tam ifade alternatifleri: "driver's license/driving licence", "sports center/sports centre"
    const allMultiWord = slashParts.length >= 2 && slashParts.every((p) => p.includes(" "));
    // Yazım/boşluk varyantları: "penfriend/pen friend", "hip hop/hip-hop/hiphop"
    const compactForms = slashParts.map((p) => p.toLowerCase().replace(/[\s-]+/g, ""));
    const isSpacingVariant =
      slashParts.length >= 2 && new Set(compactForms).size === 1;
    // Ortak ilk sözcüklü kısaltma alternatifleri: "modal verb/modal", "check-in counter/check-in desk/check-in"
    const sharesLeadToken =
      slashParts.length >= 2 &&
      new Set(slashParts.map((p) => p.toLowerCase().split(/\s+/)[0])).size === 1;

    if (allMultiWord || isSpacingVariant || sharesLeadToken) {
      return slashParts;
    }

    // Tekil sözcük alternatifleri: "have a shower/bath" -> ["have a shower", "have a bath"]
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
  "(someone)",
  "(something)",
  "(somebody)",
]);

const POSSESSIVE_PLACEHOLDERS = new Set([
  "someone's",
  "someone’s",
  "one's",
  "one’s",
  "your",
  "my",
]);

const POSSESSIVE_PATTERN =
  "(?:my|your|his|her|its|our|their|[A-Za-z]+['’]s?)";

function buildTokenPattern(word: string, isHead: boolean, isMultiWord = false): string {
  const lower = word.toLowerCase();
  if (lower === "..." || lower === "…") {
    return "[A-Za-z0-9'’,;-]+(?:\\s+[A-Za-z0-9'’,;-]+){0,6}";
  }
  if (PLACEHOLDER_WORDS.has(lower)) {
    return "[A-Za-z'’-]+(?:\\s+[A-Za-z'’-]+){0,3}";
  }
  if (isMultiWord && POSSESSIVE_PLACEHOLDERS.has(lower)) {
    return POSSESSIVE_PATTERN;
  }
  if (isMultiWord && (lower === "a" || lower === "an")) {
    return "(?:(?:a|an|the|some|any|no|every|this|that|my|your|his|her|its|our|their)\\s+)?(?:[A-Za-z'-]+\\s+){0,2}";
  }
  if (isMultiWord && lower === "(to)") {
    return "(?:to\\s+)?";
  }
  if (isMultiWord && lower === "be") {
    return "(?:be|am|is|are|was|were|been|being|['’]m|['’]s|['’]re|isn['’]t|aren['’]t|wasn['’]t|weren['’]t)";
  }
  if (isMultiWord && (lower === "it's" || lower === "it’s")) {
    return "(?:it['’]s|it\\s+is|that['’]s|that\\s+is|it\\s+was|it\\s+wasn['’]t|it\\s+isn['’]t|is\\s+it)";
  }
  if (isMultiWord && (lower === "i'd" || lower === "i’d")) {
    return "(?:[A-Za-z]+['’]d|(?:i|you|we|they|he|she)\\s+would)";
  }
  if (isMultiWord && (lower === "i'm" || lower === "i’m")) {
    return "(?:[A-Za-z]+['’](?:m|re|s)|(?:i|you|we|they|he|she)\\s+(?:am|are|is|was|were))";
  }
  if (isMultiWord && lower === "i") {
    return "(?:i|you|we|they|he|she)";
  }
  return buildWordPattern(word, isHead);
}

/**
 * Çok kelimeli ifadelerde isteğe bağlı tanımlık/yer tutucu içeren bir regex üretir.
 */
function buildFlexibleMultiWordPattern(words: string[]): string {
  const pieces: string[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const raw = words[i];
    const lower = raw.toLowerCase();
    const isFirst = i === 0;
    const isLast = i === words.length - 1;

    if (lower === "(to)") {
      pieces.push("(?:\\s+to)?");
      continue;
    }

    if (lower === "a" || lower === "an") {
      // "make an excuse" -> "making excuses" veya "make a great impression"
      pieces.push(
        "(?:\\s+(?:a|an|the|some|any|no|every|this|that|my|your|his|her|its|our|their|such\\s+a|one|two|three))?(?:\\s+[A-Za-z'-]+){0,2}"
      );
      continue;
    }

    if (lower === "the" && !isFirst && !isLast) {
      pieces.push(
        "(?:\\s+(?:the|a|an|some|any|no|my|your|his|her|our|their|this|that))?(?:\\s+[A-Za-z0-9'’/-]+,?){0,2}"
      );
      continue;
    }

    const tokenPat = buildTokenPattern(raw, isFirst || isLast, true);
    if (pieces.length === 0) {
      pieces.push(tokenPat);
    } else if (lower === "..." || lower === "…") {
      pieces.push(`\\s+${tokenPat}`);
    } else if (lower.startsWith("(") && lower.endsWith(")")) {
      pieces.push(`(?:\\s+${tokenPat})?`);
    } else {
      pieces.push(`[\\s-]+${tokenPat}`);
    }
  }
  return pieces.join("");
}

/**
 * Örnek cümle içindeki hedef ifadeyi (düzensiz fiil çekimleri, ayrılabilir
 * phrasal verb yapıları, iyelik değişimleri ve eşdizim sıfatları dahil)
 * güvenli biçimde bölümler.
 */
export function splitHighlightedExample(
  example: string,
  expr: string
): { before: string; match: string; after: string } | null {
  if (!example || !expr) return null;

  const variants = expandSlashVariants(expr);
  if (variants.length === 0) return null;

  const wrapBoundary = (pattern: string, rawStart: string): string =>
    /^['’]/.test(rawStart) ? `${pattern}(?!\\w)` : `(?<!\\w)${pattern}(?!\\w)`;

  // 1. geçiş: kelime sınırlarıyla tam eşleşme
  for (const variant of variants) {
    if (/[()…]|\.\.\./.test(variant)) continue;
    const escaped = escapeRegExp(variant);
    const exactRegex = new RegExp(wrapBoundary(escaped, variant), "i");
    const exactHit = sliceMatch(example, exactRegex);
    if (exactHit) return exactHit;
  }

  // 2. geçiş: çekimli baş fiil/son isim + iyelik/tanımlık/yer tutucu destekli eşleşme
  for (const variant of variants) {
    const words = variant.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    const pattern =
      words.length === 1
        ? buildTokenPattern(words[0], true, false)
        : buildFlexibleMultiWordPattern(words);
    const startsWithContracted =
      /^['’]/.test(variant) ||
      (words.length > 1 && words[0].toLowerCase() === "be");
    const inflectedRegex = new RegExp(
      startsWithContracted ? `(?:(?<!\\w)|(?<=\\w))${pattern}(?!\\w)` : wrapBoundary(pattern, variant),
      "i"
    );
    const hit = sliceMatch(example, inflectedRegex);
    if (hit) return hit;
  }

  // 3. geçiş: araya 1-6 sözcük giren ayrılabilir phrasal verb veya eşdizim eşleşmesi
  for (const variant of variants) {
    const rawWords = variant
      .split(/\s+/)
      .filter(
        (w) =>
          Boolean(w) &&
          w !== "..." &&
          w !== "…" &&
          !/^(?:a|an|the)$/i.test(w) &&
          !PLACEHOLDER_WORDS.has(w.toLowerCase())
      );
    const words =
      rawWords.length >= 3 && rawWords[1].toLowerCase() === "it"
        ? [rawWords[0], ...rawWords.slice(2)]
        : rawWords;
    if (words.length < 2) continue;
    const parts = words.map((w, idx) => {
      if (idx === words.length - 1 && w.toLowerCase() === "time" && words[0].toLowerCase() === "spend") {
        return "(?:time|minutes?|hours?|days?|weeks?|months?|years?)";
      }
      return buildTokenPattern(w, idx === 0 || idx === words.length - 1, true);
    });
    const head = parts[0];
    const rest = parts.slice(1);
    const gap = "(?:\\s+[A-Za-z0-9'’/-]+,?){0,6}\\s+";
    const pattern =
      rest.length === 1
        ? `${head}${gap}${rest[0]}`
        : `${head}${gap}${rest.slice(0, -1).join("(?:\\s+[A-Za-z0-9'’/-]+,?){0,2}\\s+")}${gap}${rest[rest.length - 1]}`;
    const startsWithContracted = words[0].toLowerCase() === "be";
    const looseRegex = new RegExp(
      startsWithContracted ? `(?:(?<!\\w)|(?<=\\w))${pattern}(?!\\w)` : `(?<!\\w)${pattern}(?!\\w)`,
      "i"
    );
    const hit = sliceMatch(example, looseRegex);
    if (hit) return hit;
  }

  // 4. geçiş: pasif/ters sıra eşdizimler ("a flight to catch", "a decision was made")
  for (const variant of variants) {
    const words = variant
      .split(/\s+/)
      .filter(
        (w) =>
          Boolean(w) &&
          !/^(?:a|an|the|to|in|on|at|of|for|with|from|by|about|\(someone\)|\(something\)|someone|something|your|one's|someone's)$/i.test(
            w
          )
      );
    if (words.length !== 2) continue;
    const first = buildWordPattern(words[0], true);
    const last = buildWordPattern(words[1], true);
    const reversedRegex = new RegExp(
      `(?<!\\w)${last}(?:\\s+[A-Za-z'’-]+){0,4}\\s+${first}(?!\\w)`,
      "i"
    );
    const hit = sliceMatch(example, reversedRegex);
    if (hit) return hit;
  }

  return null;
}

/**
 * TR → EN kartının ön yüzünde parantez içinde geçen İngilizce örnekleri
 * (ör. "bir (a book: bir kitap)" veya "çok miktar (a lot of)") cevabı
 * açık etmemesi için temizler; saf Türkçe açıklamaları (ör. "(birini)") korur.
 */
export function formatTurkishPrompt(tr: string, targetWord: string): string {
  const original = tr.trim();
  if (!original || !targetWord.trim()) return original;

  const variants = expandSlashVariants(targetWord);
  if (variants.length === 0) return original;

  const matchers: RegExp[] = [];
  for (const variant of variants) {
    const escaped = escapeRegExp(variant);
    matchers.push(new RegExp(`(?<!\\w)${escaped}(?!\\w)`, "i"));

    const words = variant.split(/\s+/).filter(Boolean);
    if (words.length > 0) {
      const joined = words
        .map((w, idx) => buildTokenPattern(w, idx === 0))
        .join("\\s+");
      matchers.push(new RegExp(`(?<!\\w)${joined}(?!\\w)`, "i"));
    }
  }

  const containsTarget = (text: string): boolean =>
    matchers.some((regex) => regex.test(text));

  let changed = false;
  const cleaned = original.replace(/\s*\(([^()]+)\)/g, (full, inner: string) => {
    const trimmedInner = inner.trim();
    if (!trimmedInner) return full;

    // İki dilli örnek parantezleri: "(a book: bir kitap)" veya "(... → ...)"
    const hasBilingualSep = trimmedInner.includes(":") || trimmedInner.includes("→");
    if (hasBilingualSep && containsTarget(trimmedInner)) {
      changed = true;
      return "";
    }

    // Parantez içi saf İngilizce kalıp hedef kelimeyi içeriyorsa: "(a lot of)"
    const hasTurkishChars = /[çğıöşüÇĞİÖŞÜ]/.test(trimmedInner);
    if (!hasTurkishChars && containsTarget(trimmedInner)) {
      changed = true;
      return "";
    }

    return full;
  });

  if (!changed) return original;

  const normalized = cleaned
    .replace(/\s+([,.;!?])/g, "$1")
    .replace(/,\s*,+/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/^[,\s;]+|[,\s;]+$/g, "")
    .trim();

  return normalized || original;
}

