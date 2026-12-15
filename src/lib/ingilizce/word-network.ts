import { splitHighlightedExample } from "./highlight";
import type {
  LexiconBundle,
  LexiconExample,
  LexiconItem,
  LexiconTrack,
} from "./types";
import type { WordLookupResult } from "./word-lookup";

export type NetworkJumpReason =
  | "family"
  | "same-headword"
  | "phrase"
  | "core-word"
  | "context"
  | "lookup"
  | "sibling";

export type WordFamilyRelation = "same-headword" | "direct" | "sibling";

export interface WordFamilyLink {
  item: LexiconItem;
  relation: WordFamilyRelation;
  shortTr: string;
}

export interface WordContextExample {
  id: string;
  sourceItem: LexiconItem;
  en: string;
  tr: string;
  kind: LexiconExample["k"] | "primary";
  matchText: string;
  isExact: boolean;
}

export interface WordNetworkResult {
  /** Aynı yazımlı farklı türdeki kartlar + aynı kökten türemiş akrabalar */
  family: WordFamilyLink[];
  /** CEFR kelimesi için ilgili PV/ED/GK kalıpları; PV/ED/GK için çekirdek CEFR kelimeleri */
  relatedPhrases: LexiconItem[];
  /** PV/ED/GK kartları için aynı fiil/bölüm ailesinden kardeş kalıplar */
  phraseSiblings: LexiconItem[];
  /** Başka kartların örnek cümlelerinde bu kelimenin gerçek kullanımları */
  contextExamples: WordContextExample[];
  /** Başka kartlarda bulunan toplam bağlam cümlesi sayısı */
  totalContextCount: number;
  /** Bulunan toplam ilgili kalıp sayısı */
  totalRelatedPhraseCount: number;
  /** Özet toplam bağlantı sayısı */
  totalLinks: number;
}

export interface NetworkTrailNode {
  item: LexiconItem;
  via: NetworkJumpReason;
}

export interface NetworkTrailState {
  anchor: LexiconItem;
  stack: NetworkTrailNode[];
}

export const MAX_NETWORK_TRAIL_DEPTH = 20;

const TRACK_ORDER: Record<LexiconTrack, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
  PV: 7,
  ED: 8,
  GK: 9,
};

const TRACK_CEFR_RANK: Record<LexiconTrack, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
  PV: 3,
  ED: 3,
  GK: 3,
};

function isPhraseTrack(track: LexiconTrack): boolean {
  return track === "PV" || track === "GK" || track === "ED";
}

type PosTag = "verb" | "noun" | "adj" | "adv" | "other";

function parsePosTags(pos?: string): Set<PosTag> {
  const tags = new Set<PosTag>();
  if (!pos) return tags;
  const low = pos.toLowerCase();
  if (low.includes("fiil")) tags.add("verb");
  if (low.includes("isim")) tags.add("noun");
  if (low.includes("sıfat") || low.includes("sifat")) tags.add("adj");
  if (low.includes("zarf")) tags.add("adv");
  if (tags.size === 0) tags.add("other");
  return tags;
}

function hasAnyPos(pos: string | undefined, allowed: readonly PosTag[]): boolean {
  const tags = parsePosTags(pos);
  for (const t of allowed) {
    if (tags.has(t)) return true;
  }
  return false;
}

function shareMajorPos(posA?: string, posB?: string): boolean {
  const a = parsePosTags(posA);
  const b = parsePosTags(posB);
  for (const tag of a) {
    if (tag !== "other" && b.has(tag)) return true;
  }
  return false;
}

export function formatShortGloss(tr: string, maxLen = 40): string {
  const cleaned = tr
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const parts = cleaned
    .split(/[,;/]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return cleaned.slice(0, maxLen);
  let out = parts[0];
  if (parts[1] && out.length + parts[1].length + 2 <= maxLen) {
    out = `${out}, ${parts[1]}`;
  }
  return out.length > maxLen ? `${out.slice(0, maxLen - 1).trim()}…` : out;
}

function normalizeHeadwordVariants(rawWord: string): string[] {
  const noParens = rawWord
    .replace(/\s*\([^)]*\)/g, " ")
    .replace(/\s*\+\s*(?:-ing|to\b|yalın fiil|olumlu fiil|fiil|isim\/-ing|isim|şey|cümle|inf|noun|adj)/gi, "")
    .replace(/[?!]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!noParens) return [];

  const parts = noParens.includes("/")
    ? noParens.split("/").map((p) => p.trim()).filter(Boolean)
    : [noParens];

  const out: string[] = [];
  for (const p of parts) {
    const low = p.toLowerCase().replace(/’/g, "'").trim();
    if (low && !out.includes(low)) {
      out.push(low);
    }
  }
  return out;
}

function isSimpleSingleWord(w: string): boolean {
  return /^[a-z]{2,}$/.test(w);
}

/**
 * Klasik, düzensiz ses değişimli ve pedagojik olarak yüksek değerli İngilizce kelime aileleri.
 * Her küme yalnızca sözlükte gerçekten var olan kartları birbirine bağlar.
 */
const CURATED_FAMILY_CLUSTERS: readonly (readonly string[])[] = [
  ["retire", "retired", "retirement"],
  ["decide", "decision", "decisive", "decisively", "indecisive", "undecided"],
  ["employ", "employee", "employer", "employment", "unemployed", "unemployment", "self-employed"],
  ["strong", "strongly", "strength", "strengthen"],
  ["long", "length", "lengthen", "lengthy"],
  ["wide", "widely", "width", "widen"],
  ["deep", "deeply", "depth", "deepen"],
  ["high", "highly", "height", "heighten"],
  ["broad", "broadly", "breadth", "broaden"],
  ["warm", "warmly", "warmth"],
  ["true", "truly", "truth", "truthful", "truthfully", "untrue"],
  ["young", "youth", "youthful"],
  ["grow", "growth", "outgrow", "overgrown", "growing"],
  ["know", "knowledge", "knowledgeable", "unknown", "well-known", "known", "knowingly"],
  ["choose", "choice", "chosen"],
  ["lose", "loss", "lost", "loser"],
  ["die", "dead", "death", "deadly", "dying"],
  ["live", "life", "alive", "lively", "living", "lifetime", "lifestyle", "livelihood"],
  ["speak", "speech", "speaker", "spoken", "unspoken", "outspoken", "speechless"],
  ["think", "thought", "thoughtful", "thoughtless", "thinker", "unthinkable", "rethink"],
  ["see", "sight", "vision", "visual", "visible", "invisible", "visibility", "foresee", "oversee"],
  ["hear", "hearing", "overhear", "unheard"],
  ["write", "writer", "writing", "written", "rewrite", "handwriting"],
  ["read", "reader", "reading", "readable", "unreadable", "reread"],
  ["succeed", "success", "successful", "successfully", "unsuccessful"],
  ["fail", "failure"],
  ["explain", "explanation", "explanatory"],
  ["describe", "description", "descriptive"],
  ["receive", "receipt", "reception", "receptionist", "receptive", "recipient"],
  ["perceive", "perception", "perceptive"],
  ["conceive", "concept", "conception", "conceptual", "conceivable", "inconceivable"],
  ["deceive", "deception", "deceptive"],
  ["produce", "product", "production", "productive", "productivity", "producer", "reproduce", "unproductive"],
  ["reduce", "reduction"],
  ["introduce", "introduction", "introductory"],
  ["consume", "consumer", "consumption"],
  ["assume", "assumption"],
  ["presume", "presumption"],
  ["destroy", "destruction", "destructive"],
  ["construct", "construction", "constructive", "reconstruct", "constructor"],
  ["instruct", "instruction", "instructor", "instructive"],
  ["solve", "solution", "resolve", "resolution", "unresolved", "dissolve"],
  ["evolve", "evolution", "evolutionary"],
  ["involve", "involvement", "involved"],
  ["revolve", "revolution", "revolutionary"],
  ["pronounce", "pronunciation"],
  ["announce", "announcement", "announcer"],
  ["respond", "response", "responsive", "responsible", "responsibility", "irresponsible"],
  ["correspond", "correspondence", "correspondent", "corresponding"],
  ["defend", "defense", "defence", "defensive", "defendant", "defender"],
  ["offend", "offense", "offence", "offensive", "offender"],
  ["extend", "extension", "extensive", "extent"],
  ["expand", "expansion", "expansive"],
  ["comprehend", "comprehension", "comprehensive"],
  ["depend", "dependent", "dependence", "independent", "independence", "dependable"],
  ["suspend", "suspension"],
  ["tend", "tendency"],
  ["intend", "intention", "intentional", "intentionally", "unintentional"],
  ["attend", "attention", "attentive", "attendance", "attendant"],
  ["pretend", "pretense", "pretence", "pretentious"],
  ["compare", "comparison", "comparative", "comparable", "incomparable"],
  ["prepare", "preparation", "prepared", "unprepared"],
  ["repeat", "repetition", "repetitive", "repeatedly"],
  ["compete", "competition", "competitive", "competitor"],
  ["complete", "completion", "completely", "incomplete"],
  ["divide", "division", "divisive"],
  ["provide", "provision", "provider"],
  ["conclude", "conclusion", "conclusive", "inconclusive"],
  ["include", "inclusion", "inclusive", "including"],
  ["exclude", "exclusion", "exclusive", "exclusively"],
  ["explode", "explosion", "explosive"],
  ["persuade", "persuasion", "persuasive"],
  ["invade", "invasion", "invasive"],
  ["evade", "evasion", "evasive"],
  ["permit", "permission", "permissible"],
  ["admit", "admission", "admittedly"],
  ["submit", "submission", "submissive"],
  ["commit", "commitment", "committed"],
  ["omit", "omission"],
  ["transmit", "transmission"],
  ["emit", "emission"],
  ["believe", "belief", "believable", "unbelievable", "believer", "disbelief"],
  ["relieve", "relief"],
  ["grieve", "grief"],
  ["prove", "proof", "proven", "disprove"],
  ["approve", "approval", "disapprove", "disapproval"],
  ["move", "movement", "moving", "movable", "remove", "removal"],
  ["behave", "behavior", "behaviour", "behavioral", "behavioural", "misbehave"],
  ["vary", "variety", "various", "variable", "variation", "invariable", "invariably"],
  ["marry", "marriage", "married", "unmarried"],
  ["bury", "burial"],
  ["deny", "denial", "undeniable"],
  ["rely", "reliable", "reliability", "unreliable", "reliance"],
  ["apply", "application", "applicant", "applicable", "appliance"],
  ["comply", "compliance", "compliant"],
  ["imply", "implication", "implicit"],
  ["occupy", "occupation", "occupational", "occupant", "preoccupied"],
  ["satisfy", "satisfaction", "satisfactory", "unsatisfactory", "satisfied", "dissatisfied", "satisfying"],
  ["justify", "justification", "justified", "unjustified"],
  ["identify", "identification", "identity", "identifiable"],
  ["clarify", "clarification", "clarity", "clear", "clearly", "unclear"],
  ["classify", "classification"],
  ["modify", "modification"],
  ["notify", "notification"],
  ["qualify", "qualification", "qualified", "unqualified", "disqualify"],
  ["simplify", "simplification", "simple", "simply", "simplicity"],
  ["verify", "verification"],
  ["specify", "specification", "specific", "specifically"],
  ["signify", "significance", "significant", "significantly", "insignificant"],
  ["terrify", "terror", "terrible", "terribly", "terrifying", "terrified"],
  ["horrify", "horror", "horrible", "horribly", "horrifying", "horrified"],
  ["economy", "economic", "economical", "economics", "economist"],
  ["nation", "national", "nationality", "international", "nationwide"],
  ["nature", "natural", "naturally", "unnatural", "supernatural"],
  ["science", "scientific", "scientifically", "scientist"],
  ["history", "historic", "historical", "historically", "historian"],
  ["politics", "political", "politically", "politician"],
  ["music", "musical", "musician"],
  ["magic", "magical", "magician"],
  ["electric", "electrical", "electricity", "electronic", "electronics"],
  ["energy", "energetic"],
  ["sympathy", "sympathetic", "sympathize"],
  ["empathy", "empathetic"],
  ["enthusiasm", "enthusiastic", "enthusiastically", "enthusiast"],
  ["drama", "dramatic", "dramatically"],
  ["system", "systematic", "systematically"],
  ["symbol", "symbolic", "symbolize"],
  ["strategy", "strategic", "strategically"],
  ["academy", "academic", "academically"],
  ["democracy", "democratic", "democrat"],
  ["bureaucracy", "bureaucratic"],
  ["diplomacy", "diplomatic", "diplomat"],
  ["philosophy", "philosophical", "philosopher"],
  ["psychology", "psychological", "psychologist"],
  ["biology", "biological", "biologist"],
  ["technology", "technological"],
  ["ecology", "ecological"],
  ["geography", "geographical"],
  ["photograph", "photography", "photographer", "photographic", "photo"],
  ["analyze", "analyse", "analysis", "analyst", "analytical"],
  ["critic", "critical", "critically", "criticism", "criticize", "criticise"],
  ["able", "ability", "unable", "inability", "enable", "disable", "disabled", "disability"],
  ["capable", "capability", "incapable"],
  ["possible", "possibly", "possibility", "impossible", "impossibility"],
  ["probable", "probably", "probability", "improbable"],
  ["stable", "stability", "stabilize", "unstable", "instability"],
  ["mobile", "mobility", "immobile", "mobilize"],
  ["flexible", "flexibility", "inflexible"],
  ["available", "availability", "unavailable"],
  ["similar", "similarly", "similarity", "dissimilar"],
  ["familiar", "familiarity", "unfamiliar", "familiarize"],
  ["popular", "popularity", "unpopular", "popularize"],
  ["regular", "regularly", "regularity", "irregular", "irregularity"],
  ["equal", "equally", "equality", "unequal", "inequality"],
  ["real", "really", "reality", "realistic", "unrealistic", "realize", "realise", "realization"],
  ["legal", "legally", "legality", "illegal", "illegally"],
  ["moral", "morally", "morality", "immoral"],
  ["formal", "formally", "formality", "informal"],
  ["normal", "normally", "normality", "abnormal"],
  ["pure", "purely", "purity", "purify", "impure"],
  ["secure", "securely", "security", "insecure", "insecurity"],
  ["curious", "curiously", "curiosity"],
  ["generous", "generously", "generosity"],
  ["anxious", "anxiously", "anxiety"],
  ["conscious", "consciously", "consciousness", "unconscious", "subconscious"],
  ["ambitious", "ambition"],
  ["cautious", "caution", "cautiously", "precaution"],
  ["suspicious", "suspicion", "suspect"],
  ["nutritious", "nutrition", "nutrient"],
  ["religious", "religion"],
  ["mysterious", "mystery"],
  ["furious", "fury"],
  ["glorious", "glory"],
  ["luxurious", "luxury"],
  ["victorious", "victory"],
  ["courage", "courageous", "encourage", "encouragement", "encouraging", "discourage"],
  ["outrage", "outrageous"],
  ["advantage", "advantageous", "disadvantage"],
  ["disaster", "disastrous"],
  ["humor", "humour", "humorous"],
  ["prosper", "prosperous", "prosperity"],
  ["angry", "angrily", "anger"],
  ["hungry", "hungrily", "hunger"],
  ["thirsty", "thirst"],
  ["guilty", "guilt"],
  ["healthy", "health", "unhealthy"],
  ["wealthy", "wealth"],
  ["proud", "proudly", "pride"],
  ["wise", "wisely", "wisdom", "unwise"],
  ["free", "freely", "freedom"],
  ["bore", "bored", "boring", "boredom"],
  ["poor", "poorly", "poverty"],
  ["hot", "heat", "heater", "heating", "overheat"],
  ["fly", "flight"],
  ["weigh", "weight", "overweight", "underweight", "outweigh"],
  ["laugh", "laughter"],
  ["sell", "sale", "seller", "bestseller", "resell"],
  ["sing", "song", "singer", "singing"],
  ["sit", "seat", "seated", "seating"],
  ["feed", "food"],
  ["bleed", "blood", "bloody"],
  ["breathe", "breath", "breathless", "breathing"],
  ["bathe", "bath", "bathroom"],
  ["clothe", "cloth", "clothes", "clothing"],
  ["advise", "advice", "adviser", "advisor", "advisable", "advisory"],
  ["practice", "practise", "practical", "practically", "impractical"],
  ["maintain", "maintenance"],
  ["sustain", "sustainable", "sustainability", "unsustainable"],
  ["contain", "container", "content", "contents"],
  ["retain", "retention"],
  ["complain", "complaint"],
  ["memory", "memorize", "memorable", "memorial"],
  ["imagine", "imagination", "imaginative", "imaginary", "unimaginable"],
  ["determine", "determination", "determined"],
  ["examine", "examination", "examiner"],
  ["combine", "combination"],
  ["define", "definition", "definite", "definitely", "indefinite"],
  ["incline", "inclination", "inclined"],
  ["recognize", "recognise", "recognition", "recognizable"],
  ["organize", "organise", "organization", "organisation", "organized", "disorganized", "organizer"],
  ["civil", "civilian", "civilization", "civilize"],
  ["social", "socially", "society", "socialize", "socialist"],
  ["special", "specially", "specialist", "specialize", "specialty", "especially"],
  ["office", "official", "officially", "unofficial", "officer"],
  ["commerce", "commercial", "commercially"],
  ["finance", "financial", "financially"],
  ["industry", "industrial", "industrialize"],
  ["agriculture", "agricultural"],
  ["culture", "cultural", "culturally", "multicultural"],
  ["medicine", "medical", "medically", "medication"],
  ["crime", "criminal"],
  ["origin", "original", "originally", "originate"],
  ["margin", "marginal", "marginally"],
  ["person", "personal", "personally", "personality", "personnel", "interpersonal"],
  ["profession", "professional", "professionally", "unprofessional"],
  ["tradition", "traditional", "traditionally"],
  ["emotion", "emotional", "emotionally"],
  ["occasion", "occasional", "occasionally"],
  ["exception", "exceptional", "exceptionally", "except"],
  ["condition", "conditional", "unconditional"],
  ["environment", "environmental", "environmentally", "environmentalist"],
  ["govern", "government", "governmental", "governor"],
  ["experiment", "experimental"],
  ["document", "documentary", "documentation"],
  ["instrument", "instrumental"],
  ["continent", "continental"],
  ["accident", "accidental", "accidentally"],
  ["incident", "incidental", "incidentally"],
  ["reside", "resident", "residence", "residential"],
  ["preside", "president", "presidential", "presidency"],
  ["evident", "evidence", "evidently"],
  ["confident", "confidence", "confidently", "confidential"],
  ["differ", "different", "difference", "differently", "differentiate"],
  ["silent", "silence", "silently"],
  ["patient", "patience", "patiently", "impatient", "impatience"],
  ["violent", "violence", "violently", "nonviolent"],
  ["absent", "absence"],
  ["present", "presence", "presentation"],
  ["represent", "representative", "representation"],
  ["frequent", "frequency", "frequently", "infrequent"],
  ["urgent", "urgency", "urgently"],
  ["fluent", "fluency", "fluently"],
  ["efficient", "efficiency", "efficiently", "inefficient", "inefficiency"],
  ["sufficient", "sufficiency", "sufficiently", "insufficient"],
  ["convenient", "convenience", "conveniently", "inconvenient", "inconvenience"],
  ["intelligent", "intelligence"],
  ["diligent", "diligence"],
  ["neglect", "negligent", "negligence"],
  ["obey", "obedient", "obedience", "disobey", "disobedient"],
  ["transparent", "transparency"],
  ["apparent", "apparently"],
  ["consistent", "consistency", "consistently", "inconsistent"],
  ["persist", "persistent", "persistence"],
  ["resist", "resistant", "resistance"],
  ["assist", "assistant", "assistance"],
  ["distant", "distance"],
  ["important", "importance", "importantly", "unimportant"],
  ["relevant", "relevance", "irrelevant"],
  ["tolerate", "tolerant", "tolerance", "intolerant"],
  ["ignore", "ignorant", "ignorance"],
  ["arrogant", "arrogance"],
  ["elegant", "elegance", "elegantly"],
  ["abundant", "abundance"],
  ["reluctant", "reluctance", "reluctantly"],
  ["hesitate", "hesitation", "hesitant"],
  ["dominate", "dominant", "dominance", "domination"],
  ["brilliant", "brilliance", "brilliantly"],
  ["fragile", "fragility"],
  ["hostile", "hostility"],
  ["fertile", "fertility", "fertilize"],
  ["humble", "humility", "humiliate", "humiliation"],
  ["noble", "nobility"],
  ["cruel", "cruelty"],
  ["loyal", "loyalty", "disloyal"],
  ["royal", "royalty"],
  ["honest", "honestly", "honesty", "dishonest", "dishonesty"],
  ["modest", "modestly", "modesty"],
  ["accurate", "accurately", "accuracy", "inaccurate", "inaccuracy"],
  ["adequate", "adequately", "adequacy", "inadequate"],
  ["private", "privately", "privacy"],
  ["intimate", "intimacy"],
  ["literate", "literacy", "illiterate", "literature", "literary"],
  ["delicate", "delicacy", "delicately"],
  ["desperate", "desperately", "desperation"],
  ["moderate", "moderately", "moderation"],
  ["separate", "separately", "separation"],
  ["celebrate", "celebration"],
  ["cooperate", "cooperation", "cooperative"],
  ["operate", "operation", "operational", "operator"],
  ["generate", "generation", "generator"],
  ["educate", "education", "educational", "educator", "educated"],
  ["communicate", "communication", "communicative"],
  ["create", "creation", "creative", "creativity", "creator", "recreate"],
  ["innovate", "innovation", "innovative", "innovator"],
  ["motivate", "motivation", "motivated", "motive"],
  ["act", "action", "active", "actively", "activity", "inactive", "activate", "actor", "actress", "activist"],
  ["react", "reaction", "reactive"],
  ["interact", "interaction", "interactive"],
  ["demonstrate", "demonstration"],
  ["illustrate", "illustration", "illustrative"],
  ["concentrate", "concentration"],
  ["appreciate", "appreciation", "appreciative"],
  ["negotiate", "negotiation", "negotiator"],
  ["investigate", "investigation", "investigator"],
  ["participate", "participation", "participant"],
  ["anticipate", "anticipation"],
  ["evaluate", "evaluation"],
  ["graduate", "graduation", "undergraduate", "postgraduate"],
  ["estimate", "estimation", "underestimate", "overestimate"],
  ["decorate", "decoration", "decorative"],
  ["pollute", "pollution", "pollutant"],
  ["distribute", "distribution", "distributor"],
  ["contribute", "contribution", "contributor"],
  ["attribute", "attribution"],
  ["substitute", "substitution"],
  ["constitute", "constitution", "constitutional"],
  ["execute", "execution", "executive"],
  ["prosecute", "prosecution", "prosecutor"],
  ["acquire", "acquisition"],
  ["require", "requirement"],
  ["inquire", "inquiry", "enquiry"],
  ["inspire", "inspiration", "inspirational", "inspiring"],
  ["admire", "admiration", "admirable"],
  ["desire", "desirable", "undesirable"],
  ["expire", "expiration"],
  ["acoustic", "acoustical", "acoustically", "acoustics"],
  ["happy", "happily", "happiness", "unhappy", "unhappily", "unhappiness"],
  ["forgive", "forgiveness", "forgiving", "unforgiving"],
  ["hate", "hatred", "hateful"],
  ["unite", "unity", "united", "reunite", "union"],
  ["sense", "sensible", "sensitive", "sensitivity", "nonsense", "sensory", "sensation"],
  ["serve", "service", "servant", "server"],
  ["observe", "observation", "observer", "observant"],
  ["preserve", "preservation"],
  ["conserve", "conservation", "conservative"],
  ["reserve", "reservation", "reserved"],
  ["deserve", "deserving"],
  ["effect", "effective", "effectively", "effectiveness", "ineffective"],
  ["affect", "affection", "affectionate"],
  ["infect", "infection", "infectious"],
  ["perfect", "perfectly", "perfection", "imperfect"],
  ["protect", "protection", "protective", "protector"],
  ["detect", "detection", "detective", "detector"],
  ["collect", "collection", "collective", "collector"],
  ["select", "selection", "selective"],
  ["elect", "election", "electoral"],
  ["reflect", "reflection", "reflective"],
  ["connect", "connection", "connected", "disconnect", "reconnect"],
  ["direct", "direction", "directly", "director", "indirect", "redirect"],
  ["correct", "correction", "correctly", "incorrect"],
  ["attract", "attraction", "attractive", "unattractive"],
  ["distract", "distraction", "distracted"],
  ["contract", "contractor", "contraction"],
  ["extract", "extraction"],
  ["predict", "prediction", "predictable", "unpredictable"],
  ["addict", "addiction", "addicted", "addictive"],
  ["contradict", "contradiction", "contradictory"],
  ["invent", "invention", "inventor", "inventive"],
  ["prevent", "prevention", "preventive"],
  ["invest", "investment", "investor"],
  ["suggest", "suggestion"],
  ["digest", "digestion", "digestive"],
  ["express", "expression", "expressive"],
  ["impress", "impression", "impressive"],
  ["depress", "depression", "depressed", "depressing"],
  ["oppress", "oppression", "oppressive"],
  ["suppress", "suppression"],
  ["possess", "possession", "possessive"],
  ["obsess", "obsession", "obsessed", "obsessive"],
  ["confess", "confession"],
  ["discuss", "discussion"],
  ["confuse", "confusion", "confused", "confusing"],
  ["refuse", "refusal"],
  ["accuse", "accusation"],
  ["excuse", "excusable"],
  ["amuse", "amusement", "amused", "amusing"],
  ["abuse", "abusive"],
  ["use", "useful", "useless", "user", "usage", "usable", "reuse", "reusable", "misuse", "unused"],
  ["care", "careful", "carefully", "careless", "carelessly", "caring", "caregiver"],
  ["help", "helpful", "helpless", "helper", "helping"],
  ["hope", "hopeful", "hopefully", "hopeless"],
  ["comfort", "comfortable", "comfortably", "uncomfortable", "discomfort"],
  ["enjoy", "enjoyable", "enjoyment"],
  ["agree", "agreement", "agreeable", "disagree", "disagreement"],
  ["argue", "argument", "arguable", "arguably"],
  ["judge", "judgment", "judgement", "judicial", "prejudice"],
  ["measure", "measurement", "measurable"],
  ["develop", "development", "developer", "developed", "developing"],
  ["achieve", "achievement", "achiever"],
  ["manage", "management", "manager", "manageable"],
  ["arrange", "arrangement", "rearrange"],
  ["engage", "engagement", "engaged", "engaging"],
  ["treat", "treatment"],
  ["invest", "investment", "investor"],
  ["improve", "improvement"],
  ["equip", "equipment", "equipped"],
  ["punish", "punishment"],
  ["establish", "establishment"],
  ["accomplish", "accomplishment", "accomplished"],
  ["astonish", "astonishment", "astonished", "astonishing"],
  ["embarrass", "embarrassment", "embarrassed", "embarrassing"],
  ["amaze", "amazement", "amazed", "amazing"],
  ["excite", "excitement", "excited", "exciting"],
  ["disappoint", "disappointment", "disappointed", "disappointing"],
  ["entertain", "entertainment", "entertainer", "entertaining"],
  ["advertise", "advertisement", "advertising", "advertiser"],
  ["require", "requirement"],
  ["acquire", "acquisition"],
  ["replace", "replacement"],
  ["invest", "investment"],
  ["assign", "assignment"],
  ["assess", "assessment"],
  ["adjust", "adjustment"],
  ["attach", "attachment", "attached"],
  ["commit", "commitment"],
  ["state", "statement"],
  ["settle", "settlement", "settler"],
  ["govern", "government"],
  ["pay", "payment", "payable", "repay", "overpay", "underpay"],
  ["argue", "argument"],
  ["friend", "friendly", "unfriendly", "friendship", "friendliness"],
  ["neighbor", "neighbour", "neighborhood", "neighbourhood"],
  ["child", "childhood", "childish", "childlike"],
  ["adult", "adulthood"],
  ["parent", "parental", "parenthood", "parenting"],
  ["partner", "partnership"],
  ["leader", "lead", "leadership", "leading"],
  ["member", "membership"],
  ["owner", "own", "ownership"],
  ["citizen", "citizenship"],
  ["scholar", "scholarship", "scholarly"],
  ["champion", "championship"],
  ["relation", "relate", "related", "relationship", "relative", "relatively", "unrelated"],
];

/**
 * Yanlış türetim kenarı oluşturabilecek tuzak sözcük çiftleri (sıra bağımsız).
 */
const RAW_FALSE_DERIVATION_PAIRS: readonly (readonly [string, string])[] = [
  ["act", "actual"],
  ["act", "actually"],
  ["al", "ally"],
  ["apart", "apartment"],
  ["app", "apply"],
  ["arm", "army"],
  ["author", "authority"],
  ["awe", "awful"],
  ["ban", "banal"],
  ["ban", "banner"],
  ["bar", "barrier"],
  ["base", "basic"],
  ["bit", "bitter"],
  ["bit", "bitty"],
  ["both", "bother"],
  ["broth", "brother"],
  ["bus", "busy"],
  ["but", "butter"],
  ["butt", "butter"],
  ["cab", "cable"],
  ["can", "canal"],
  ["cap", "capable"],
  ["cap", "capital"],
  ["care", "career"],
  ["care", "scare"],
  ["casual", "casualty"],
  ["cave", "cavity"],
  ["cent", "center"],
  ["char", "charity"],
  ["coast", "coaster"],
  ["comm", "comment"],
  ["cop", "copper"],
  ["corn", "corner"],
  ["count", "counter"],
  ["count", "discount"],
  ["course", "discourse"],
  ["cover", "discover"],
  ["cover", "recover"],
  ["dent", "dental"],
  ["dent", "dentist"],
  ["depart", "department"],
  ["different", "indifferent"],
  ["din", "dinner"],
  ["disease", "ease"],
  ["dismiss", "miss"],
  ["dispatch", "patch"],
  ["display", "play"],
  ["dispose", "pose"],
  ["disgust", "gust"],
  ["district", "strict"],
  ["doc", "document"],
  ["draw", "drawer"],
  ["ear", "early"],
  ["even", "evening"],
  ["fab", "fable"],
  ["fact", "factor"],
  ["fan", "fancy"],
  ["fin", "finish"],
  ["fine", "final"],
  ["fine", "refine"],
  ["flow", "flower"],
  ["form", "former"],
  ["front", "frontier"],
  ["fun", "funeral"],
  ["fund", "refund"],
  ["gene", "general"],
  ["gene", "generous"],
  ["grave", "gravity"],
  ["ham", "hammer"],
  ["host", "hospital"],
  ["intern", "internal"],
  ["iron", "irony"],
  ["it", "unit"],
  ["kind", "kindred"],
  ["lab", "label"],
  ["lab", "labor"],
  ["lad", "ladder"],
  ["late", "relate"],
  ["lay", "relay"],
  ["lease", "release"],
  ["leg", "legal"],
  ["let", "letter"],
  ["lit", "litter"],
  ["liter", "literal"],
  ["live", "liver"],
  ["main", "remain"],
  ["man", "manage"],
  ["man", "manner"],
  ["man", "mansion"],
  ["mark", "remark"],
  ["mast", "master"],
  ["mat", "matter"],
  ["matter", "material"],
  ["may", "mayor"],
  ["med", "medal"],
  ["member", "remember"],
  ["men", "mention"],
  ["met", "metal"],
  ["mind", "remind"],
  ["mine", "mineral"],
  ["mine", "undermine"],
  ["miss", "mission"],
  ["moth", "mother"],
  ["mote", "motion"],
  ["note", "notion"],
  ["numb", "number"],
  ["off", "offer"],
  ["on", "only"],
  ["organ", "organize"],
  ["organ", "organise"],
  ["pair", "repair"],
  ["part", "party"],
  ["partial", "party"],
  ["pass", "passion"],
  ["pass", "passive"],
  ["ped", "pedal"],
  ["pen", "pension"],
  ["pep", "pepper"],
  ["pet", "petal"],
  ["pet", "petty"],
  ["port", "portable"],
  ["port", "portal"],
  ["port", "portion"],
  ["port", "report"],
  ["post", "poster"],
  ["prop", "proper"],
  ["proper", "property"],
  ["pun", "puny"],
  ["quest", "question"],
  ["rate", "ration"],
  ["read", "ready"],
  ["rep", "reply"],
  ["retire", "tire"],
  ["retreat", "treat"],
  ["review", "view"],
  ["reward", "ward"],
  ["resign", "sign"],
  ["resort", "sort"],
  ["resound", "sound"],
  ["resource", "source"],
  ["restore", "store"],
  ["restrain", "strain"],
  ["retail", "tail"],
  ["rub", "rubber"],
  ["sand", "sandal"],
  ["search", "research"],
  ["sect", "sector"],
  ["sent", "resent"],
  ["serve", "reserve"],
  ["sever", "several"],
  ["show", "shower"],
  ["shut", "shutter"],
  ["slip", "slipper"],
  ["sold", "soldier"],
  ["stab", "stable"],
  ["stand", "understand"],
  ["state", "station"],
  ["sum", "summer"],
  ["tab", "table"],
  ["tail", "tailor"],
  ["take", "mistake"],
  ["take", "undertake"],
  ["ten", "tension"],
  ["tend", "tender"],
  ["term", "terminal"],
  ["tin", "tiny"],
  ["unit", "united"],
  ["universe", "university"],
  ["virtue", "virtual"],
  ["war", "wary"],
  ["wick", "wicked"],
  ["will", "willing"],
  ["win", "winter"],
  ["wit", "witness"],
];

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

const FALSE_DERIVATION_PAIRS = new Set<string>(
  RAW_FALSE_DERIVATION_PAIRS.map(([a, b]) => pairKey(a, b))
);

/**
 * Yalnızca gerçekten "tekrar / yeniden" anlamlı birleşik `re-` kelimeleri.
 * (`retire ≠ tire`, `report ≠ port`, `retreat ≠ treat` gibi tuzakları sıfırlar.)
 */
const COMPOSITIONAL_RE_WORDS = new Set<string>([
  "reappear",
  "rearrange",
  "reassess",
  "reassure",
  "reborn",
  "rebuild",
  "recharge",
  "reconnect",
  "reconsider",
  "reconstruct",
  "recreate",
  "redesign",
  "redirect",
  "rediscover",
  "redistribute",
  "redo",
  "reenter",
  "reevaluate",
  "refill",
  "refresh",
  "refuel",
  "regain",
  "regroup",
  "reheat",
  "rehire",
  "rejoin",
  "relocate",
  "remake",
  "remarry",
  "rename",
  "renegotiate",
  "renew",
  "reopen",
  "reorganize",
  "reorganise",
  "repack",
  "repaint",
  "repay",
  "replay",
  "reproduce",
  "reread",
  "reschedule",
  "resell",
  "reset",
  "reshape",
  "restart",
  "restate",
  "retell",
  "rethink",
  "retrain",
  "reunite",
  "reusable",
  "reuse",
  "revisit",
  "rewind",
  "rework",
  "rewrite",
]);

const NON_AGENT_ER_OR_WORDS = new Set<string>([
  "after",
  "anchor",
  "anger",
  "another",
  "armor",
  "armour",
  "author",
  "banner",
  "barrier",
  "barter",
  "bitter",
  "blister",
  "border",
  "bother",
  "brother",
  "butter",
  "cancer",
  "canister",
  "career",
  "caster",
  "center",
  "centre",
  "chamber",
  "chapter",
  "character",
  "charter",
  "cluster",
  "clutter",
  "coaster",
  "color",
  "colour",
  "copper",
  "corner",
  "counter",
  "cover",
  "danger",
  "dinner",
  "disaster",
  "doctor",
  "drawer",
  "either",
  "error",
  "factor",
  "father",
  "favor",
  "favour",
  "feather",
  "fender",
  "fiber",
  "fibre",
  "filter",
  "finger",
  "flavor",
  "flavour",
  "flower",
  "flutter",
  "former",
  "foster",
  "frontier",
  "gender",
  "glitter",
  "gutter",
  "hammer",
  "harbor",
  "harbour",
  "horror",
  "humor",
  "humour",
  "hunger",
  "labor",
  "labour",
  "ladder",
  "leather",
  "letter",
  "litter",
  "liver",
  "lobster",
  "major",
  "manner",
  "master",
  "matter",
  "mayor",
  "member",
  "mentor",
  "minister",
  "minor",
  "mirror",
  "monitor",
  "monster",
  "mother",
  "motor",
  "murder",
  "mutter",
  "neighbor",
  "neighbour",
  "neither",
  "number",
  "odor",
  "odour",
  "offer",
  "order",
  "other",
  "oyster",
  "paper",
  "partner",
  "pepper",
  "plaster",
  "poster",
  "powder",
  "power",
  "premier",
  "proper",
  "quarter",
  "rather",
  "razor",
  "register",
  "river",
  "rooster",
  "roster",
  "rubber",
  "rumor",
  "rumour",
  "sector",
  "semester",
  "shelter",
  "shower",
  "shutter",
  "silver",
  "sinister",
  "slender",
  "slipper",
  "sober",
  "soldier",
  "sponsor",
  "stutter",
  "summer",
  "super",
  "tailor",
  "tender",
  "terror",
  "thunder",
  "timber",
  "tower",
  "tumor",
  "tumour",
  "under",
  "vector",
  "water",
  "weather",
  "whether",
  "winter",
  "wonder",
]);

const NON_ADJECTIVE_Y_DERIVATIVES = new Set<string>([
  "busy",
  "bitty",
  "clumsy",
  "cosy",
  "cozy",
  "crazy",
  "dizzy",
  "early",
  "easy",
  "empty",
  "fancy",
  "haughty",
  "heavy",
  "holy",
  "jolly",
  "lazy",
  "merry",
  "naughty",
  "only",
  "petty",
  "phony",
  "pretty",
  "puny",
  "ready",
  "shabby",
  "silly",
  "sorry",
  "steady",
  "tiny",
  "ugly",
  "wary",
]);

const NON_DERIVED_ED_ING_WORDS = new Set<string>([
  "anything",
  "ceiling",
  "cunning",
  "darling",
  "during",
  "evening",
  "everything",
  "hundred",
  "kindred",
  "morning",
  "naked",
  "nothing",
  "pudding",
  "sacred",
  "shilling",
  "sibling",
  "something",
  "sterling",
  "wicked",
  "willing",
]);

const NON_DERIVED_MENT_WORDS = new Set<string>([
  "apartment",
  "basement",
  "cement",
  "comment",
  "complement",
  "department",
  "document",
  "element",
  "experiment",
  "filament",
  "fragment",
  "garment",
  "implement",
  "instrument",
  "ligament",
  "moment",
  "monument",
  "ointment",
  "ornament",
  "parliament",
  "pigment",
  "segment",
  "sentiment",
  "supplement",
  "tournament",
]);

const PHRASE_STOPWORDS = new Set<string>([
  "a",
  "an",
  "the",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "with",
  "by",
  "from",
  "as",
  "be",
  "is",
  "are",
  "am",
  "was",
  "were",
  "it",
  "it's",
  "its",
  "i",
  "i'm",
  "i'd",
  "i'll",
  "i've",
  "you",
  "your",
  "you're",
  "he",
  "she",
  "we",
  "they",
  "me",
  "my",
  "his",
  "her",
  "our",
  "their",
  "us",
  "them",
  "this",
  "that",
  "these",
  "those",
  "someone",
  "something",
  "somebody",
  "oneself",
  "someone's",
  "one's",
  "sb",
  "sth",
  "not",
  "no",
  "or",
  "and",
  "but",
  "if",
  "so",
  "up",
  "out",
  "off",
  "down",
  "over",
  "away",
  "back",
  "into",
  "onto",
  "about",
  "through",
  "around",
  "after",
  "before",
  "against",
  "along",
  "between",
  "without",
  "under",
  "can't",
  "don't",
  "doesn't",
  "didn't",
  "won't",
  "wouldn't",
  "couldn't",
  "what's",
  "that's",
  "there's",
  "here's",
  "vs",
]);

const IRREGULAR_INFLECTIONS: Record<string, readonly string[]> = {
  be: ["am", "is", "are", "was", "were", "been", "being"],
  beat: ["beats", "beaten", "beating"],
  become: ["becomes", "became", "becoming"],
  begin: ["begins", "began", "begun", "beginning"],
  bend: ["bends", "bent", "bending"],
  bite: ["bites", "bit", "bitten", "biting"],
  bleed: ["bleeds", "bled", "bleeding"],
  blow: ["blows", "blew", "blown", "blowing"],
  break: ["breaks", "broke", "broken", "breaking"],
  breed: ["breeds", "bred", "breeding"],
  bring: ["brings", "brought", "bringing"],
  build: ["builds", "built", "building"],
  burn: ["burns", "burned", "burnt", "burning"],
  buy: ["buys", "bought", "buying"],
  catch: ["catches", "caught", "catching"],
  choose: ["chooses", "chose", "chosen", "choosing"],
  come: ["comes", "came", "coming"],
  cost: ["costs", "costing"],
  cut: ["cuts", "cutting"],
  deal: ["deals", "dealt", "dealing"],
  dig: ["digs", "dug", "digging"],
  do: ["does", "did", "done", "doing"],
  draw: ["draws", "drew", "drawn", "drawing"],
  dream: ["dreams", "dreamed", "dreamt", "dreaming"],
  drink: ["drinks", "drank", "drunk", "drinking"],
  drive: ["drives", "drove", "driven", "driving"],
  eat: ["eats", "ate", "eaten", "eating"],
  fall: ["falls", "fell", "fallen", "falling"],
  feed: ["feeds", "fed", "feeding"],
  feel: ["feels", "felt", "feeling"],
  fight: ["fights", "fought", "fighting"],
  find: ["finds", "found", "finding"],
  flee: ["flees", "fled", "fleeing"],
  fly: ["flies", "flew", "flown", "flying"],
  forbid: ["forbids", "forbade", "forbidden", "forbidding"],
  forget: ["forgets", "forgot", "forgotten", "forgetting"],
  forgive: ["forgives", "forgave", "forgiven", "forgiving"],
  freeze: ["freezes", "froze", "frozen", "freezing"],
  get: ["gets", "got", "gotten", "getting"],
  give: ["gives", "gave", "given", "giving"],
  go: ["goes", "went", "gone", "going"],
  grow: ["grows", "grew", "grown", "growing"],
  hang: ["hangs", "hung", "hanged", "hanging"],
  have: ["has", "had", "having"],
  hear: ["hears", "heard", "hearing"],
  hide: ["hides", "hid", "hidden", "hiding"],
  hit: ["hits", "hitting"],
  hold: ["holds", "held", "holding"],
  keep: ["keeps", "kept", "keeping"],
  kneel: ["kneels", "knelt", "kneeled", "kneeling"],
  know: ["knows", "knew", "known", "knowing"],
  lay: ["lays", "laid", "laying"],
  lead: ["leads", "led", "leading"],
  lean: ["leans", "leaned", "leant", "leaning"],
  leap: ["leaps", "leaped", "leapt", "leaping"],
  learn: ["learns", "learned", "learnt", "learning"],
  leave: ["leaves", "left", "leaving"],
  lend: ["lends", "lent", "lending"],
  let: ["lets", "letting"],
  lie: ["lies", "lay", "lain", "lied", "lying"],
  light: ["lights", "lit", "lighted", "lighting"],
  lose: ["loses", "lost", "losing"],
  make: ["makes", "made", "making"],
  mean: ["means", "meant", "meaning"],
  meet: ["meets", "met", "meeting"],
  overcome: ["overcomes", "overcame", "overcoming"],
  oversee: ["oversees", "oversaw", "overseen", "overseeing"],
  overtake: ["overtakes", "overtook", "overtaken", "overtaking"],
  pay: ["pays", "paid", "paying"],
  put: ["puts", "putting"],
  read: ["reads", "reading"],
  rebuild: ["rebuilds", "rebuilt", "rebuilding"],
  repay: ["repays", "repaid", "repaying"],
  rewrite: ["rewrites", "rewrote", "rewritten", "rewriting"],
  ride: ["rides", "rode", "ridden", "riding"],
  ring: ["rings", "rang", "rung", "ringing"],
  rise: ["rises", "rose", "risen", "rising"],
  run: ["runs", "ran", "running"],
  say: ["says", "said", "saying"],
  see: ["sees", "saw", "seen", "seeing"],
  seek: ["seeks", "sought", "seeking"],
  sell: ["sells", "sold", "selling"],
  send: ["sends", "sent", "sending"],
  set: ["sets", "setting"],
  shake: ["shakes", "shook", "shaken", "shaking"],
  shine: ["shines", "shone", "shined", "shining"],
  shoot: ["shoots", "shot", "shooting"],
  show: ["shows", "showed", "shown", "showing"],
  shrink: ["shrinks", "shrank", "shrunk", "shrinking"],
  shut: ["shuts", "shutting"],
  sing: ["sings", "sang", "sung", "singing"],
  sink: ["sinks", "sank", "sunk", "sinking"],
  sit: ["sits", "sat", "sitting"],
  sleep: ["sleeps", "slept", "sleeping"],
  slide: ["slides", "slid", "sliding"],
  speak: ["speaks", "spoke", "spoken", "speaking"],
  spend: ["spends", "spent", "spending"],
  spin: ["spins", "spun", "spinning"],
  split: ["splits", "splitting"],
  spread: ["spreads", "spreading"],
  spring: ["springs", "sprang", "sprung", "springing"],
  stand: ["stands", "stood", "standing"],
  steal: ["steals", "stole", "stolen", "stealing"],
  stick: ["sticks", "stuck", "sticking"],
  sting: ["stings", "stung", "stinging"],
  strike: ["strikes", "struck", "striking"],
  strive: ["strives", "strove", "striven", "striving"],
  swear: ["swears", "swore", "sworn", "swearing"],
  sweep: ["sweeps", "swept", "sweeping"],
  swim: ["swims", "swam", "swum", "swimming"],
  swing: ["swings", "swung", "swinging"],
  take: ["takes", "took", "taken", "taking"],
  teach: ["teaches", "taught", "teaching"],
  tear: ["tears", "tore", "torn", "tearing"],
  tell: ["tells", "told", "telling"],
  think: ["thinks", "thought", "thinking"],
  throw: ["throws", "threw", "thrown", "throwing"],
  undergo: ["undergoes", "underwent", "undergone", "undergoing"],
  understand: ["understands", "understood", "understanding"],
  undertake: ["undertakes", "undertook", "undertaken", "undertaking"],
  undo: ["undoes", "undid", "undone", "undoing"],
  wake: ["wakes", "woke", "woken", "waking"],
  wear: ["wears", "wore", "worn", "wearing"],
  weave: ["weaves", "wove", "woven", "weaving"],
  win: ["wins", "won", "winning"],
  wind: ["winds", "wound", "winding"],
  withdraw: ["withdraws", "withdrew", "withdrawn", "withdrawing"],
  withstand: ["withstands", "withstood", "withstanding"],
  write: ["writes", "wrote", "written", "writing"],
  // Düzensiz çoğullar ve sıfatlar
  child: ["children"],
  man: ["men"],
  woman: ["women"],
  person: ["people", "persons"],
  foot: ["feet"],
  tooth: ["teeth"],
  mouse: ["mice"],
  goose: ["geese"],
  life: ["lives"],
  knife: ["knives"],
  wife: ["wives"],
  leaf: ["leaves"],
  half: ["halves"],
  shelf: ["shelves"],
  wolf: ["wolves"],
  thief: ["thieves"],
  loaf: ["loaves"],
  analysis: ["analyses"],
  crisis: ["crises"],
  basis: ["bases"],
  thesis: ["theses"],
  phenomenon: ["phenomena"],
  criterion: ["criteria"],
  curriculum: ["curricula"],
  good: ["better", "best"],
  bad: ["worse", "worst"],
  far: ["farther", "farthest", "further", "furthest"],
  little: ["less", "least"],
  many: ["more", "most"],
  much: ["more", "most"],
};

function generateSearchTokensForWord(word: string): string[] {
  const low = word.toLowerCase().replace(/’/g, "'").trim();
  if (!low) return [];
  const out = new Set<string>([low]);

  const irr = IRREGULAR_INFLECTIONS[low];
  if (irr) {
    for (const f of irr) out.add(f);
  }

  if (/^[a-z]{2,}$/.test(low)) {
    out.add(`${low}s`);
    out.add(`${low}'s`);
    if (/(?:s|x|z|ch|sh|o)$/.test(low)) {
      out.add(`${low}es`);
    }
    if (low.endsWith("ee")) {
      out.add(`${low}d`);
      out.add(`${low}ing`);
    } else if (low.endsWith("ie")) {
      out.add(`${low}d`);
      out.add(`${low.slice(0, -2)}ying`);
    } else if (low.endsWith("e")) {
      out.add(`${low}d`);
      out.add(`${low}r`);
      out.add(`${low}st`);
      out.add(`${low.slice(0, -1)}ing`);
    } else if (low.endsWith("y") && !/[aeiou]y$/.test(low)) {
      const stem = low.slice(0, -1);
      out.add(`${stem}ies`);
      out.add(`${stem}ied`);
      out.add(`${stem}ier`);
      out.add(`${stem}iest`);
      out.add(`${low}ing`);
    } else {
      out.add(`${low}ed`);
      out.add(`${low}ing`);
      out.add(`${low}er`);
      out.add(`${low}est`);
      if (/(?:qu|[bcdfghjklmnpqrstvwxyz])[aeiou][bdgklmnprt]$/.test(low)) {
        const dbl = `${low}${low[low.length - 1]}`;
        out.add(`${dbl}ed`);
        out.add(`${dbl}ing`);
        out.add(`${dbl}er`);
        out.add(`${dbl}est`);
      }
      if (low.endsWith("c")) {
        out.add(`${low}ked`);
        out.add(`${low}king`);
      }
    }
  } else if (low.includes("-")) {
    out.add(`${low}s`);
    const parts = low.split("-");
    const last = parts[parts.length - 1];
    if (last && /^[a-z]{2,}$/.test(last)) {
      const prefix = parts.slice(0, -1).join("-");
      for (const inf of generateSearchTokensForWord(last)) {
        out.add(`${prefix}-${inf}`);
      }
    }
  }

  return Array.from(out);
}

interface IndexedSentenceRef {
  sourceItem: LexiconItem;
  en: string;
  tr: string;
  kind: LexiconExample["k"] | "primary";
  exIndex: number;
}

interface WordNetworkCoreIndex {
  byId: Map<string, LexiconItem>;
  byHeadword: Map<string, LexiconItem[]>;
  phrasesByWord: Map<string, LexiconItem[]>;
  familyAdjacency: Map<string, Set<string>>;
}

interface WordContextIndex {
  sentenceRefs: IndexedSentenceRef[];
  tokenToSentences: Map<string, number[]>;
}

const coreIndexCache = new WeakMap<LexiconBundle, WordNetworkCoreIndex>();
const contextIndexCache = new WeakMap<LexiconBundle, WordContextIndex>();

function addFamilyEdge(
  adj: Map<string, Set<string>>,
  a: string,
  b: string
): void {
  if (!a || !b || a === b) return;
  if (FALSE_DERIVATION_PAIRS.has(pairKey(a, b))) return;
  let setA = adj.get(a);
  if (!setA) {
    setA = new Set<string>();
    adj.set(a, setA);
  }
  setA.add(b);

  let setB = adj.get(b);
  if (!setB) {
    setB = new Set<string>();
    adj.set(b, setB);
  }
  setB.add(a);
}

function buildFamilyGraph(
  byHeadword: Map<string, LexiconItem[]>
): Map<string, Set<string>> {
  const adj = new Map<string, Set<string>>();

  // 1. Önce sözlükte gerçekten var olan tek kelimelik CEFR başlıkları topla
  const singleWordItems = new Map<string, LexiconItem[]>();
  for (const [key, list] of byHeadword.entries()) {
    if (!isSimpleSingleWord(key)) continue;
    const cefrOnly = list.filter((it) => !isPhraseTrack(it.t));
    if (cefrOnly.length > 0) {
      singleWordItems.set(key, cefrOnly);
    }
  }

  const hasWord = (w: string): boolean => singleWordItems.has(w);
  const wordHasPos = (w: string, allowed: readonly PosTag[]): boolean => {
    const list = singleWordItems.get(w);
    if (!list) return false;
    return list.some((it) => hasAnyPos(it.p, allowed));
  };
  const wordsSharePos = (a: string, b: string): boolean => {
    const listA = singleWordItems.get(a);
    const listB = singleWordItems.get(b);
    if (!listA || !listB) return false;
    for (const ia of listA) {
      for (const ib of listB) {
        if (shareMajorPos(ia.p, ib.p)) return true;
      }
    }
    return false;
  };

  // 2. Küratörlü klasik / düzensiz aile kümeleri (yalnızca sözlükte var olanlar!)
  for (const cluster of CURATED_FAMILY_CLUSTERS) {
    const present = cluster.filter((w) => byHeadword.has(w));
    if (present.length < 2) continue;
    const hub = present[0];
    for (let i = 1; i < present.length; i += 1) {
      addFamilyEdge(adj, hub, present[i]);
    }
  }

  // 3. Sözlük doğrulamalı sistematik ek (suffix / prefix) türetimleri
  const tryBase = (
    word: string,
    candidates: readonly string[],
    basePosAllowed: readonly PosTag[],
    minBaseLen = 3
  ): boolean => {
    for (const base of candidates) {
      if (base.length < minBaseLen || base === word) continue;
      if (!hasWord(base)) continue;
      if (basePosAllowed.length > 0 && !wordHasPos(base, basePosAllowed)) {
        continue;
      }
      addFamilyEdge(adj, word, base);
      return true;
    }
    return false;
  };

  const restoreStemCandidates = (stem: string): string[] => {
    const out: string[] = [stem];
    if (!stem.endsWith("e")) out.push(`${stem}e`);
    if (stem.endsWith("i") && stem.length >= 3) {
      out.push(`${stem.slice(0, -1)}y`);
    }
    if (
      stem.length >= 4 &&
      stem[stem.length - 1] === stem[stem.length - 2] &&
      /[bdgklmnprt]/.test(stem[stem.length - 1])
    ) {
      out.push(stem.slice(0, -1));
    }
    return out;
  };

  for (const [w] of singleWordItems.entries()) {
    if (w.length < 4) continue;
    const isAdv = wordHasPos(w, ["adv"]);
    const isAdj = wordHasPos(w, ["adj"]);
    const isNoun = wordHasPos(w, ["noun"]);
    const isVerb = wordHasPos(w, ["verb"]);

    // -ly (zarf/sıfat -> sıfat)
    if (w.endsWith("ly") && w.length >= 5 && (isAdv || isAdj)) {
      if (w.endsWith("ically") && w.length >= 8) {
        tryBase(w, [w.slice(0, -4), w.slice(0, -2)], ["adj"], 4);
      } else if (w.endsWith("ily") && w.length >= 5) {
        tryBase(w, [`${w.slice(0, -3)}y`], ["adj"], 3);
      } else if (w.endsWith("bly") && w.length >= 6) {
        tryBase(w, [`${w.slice(0, -1)}e`], ["adj"], 4);
      } else {
        const stem = w.slice(0, -2);
        tryBase(w, [stem, `${stem}e`], ["adj"], 3);
      }
    }

    // -ness (isim -> sıfat)
    if (w.endsWith("ness") && w.length >= 7 && isNoun) {
      const stem = w.slice(0, -4);
      const cands = stem.endsWith("i") ? [`${stem.slice(0, -1)}y`, stem] : [stem];
      tryBase(w, cands, ["adj"], 3);
    }

    // -ment (isim -> fiil)
    if (
      w.endsWith("ment") &&
      w.length >= 7 &&
      isNoun &&
      !NON_DERIVED_MENT_WORDS.has(w)
    ) {
      const stem = w.slice(0, -4);
      const cands = stem.endsWith("i")
        ? [`${stem.slice(0, -1)}y`, stem, `${stem}e`]
        : [stem, `${stem}e`];
      tryBase(w, cands, ["verb"], 3);
    }

    // -ation / -ition / -tion / -sion (isim -> fiil)
    if (w.endsWith("ation") && w.length >= 8 && isNoun) {
      const stem = w.slice(0, -5);
      const cands = [
        `${stem}ate`,
        `${stem}e`,
        stem,
        ...(stem.endsWith("ific") ? [`${stem.slice(0, -4)}ify`, `${stem.slice(0, -2)}y`] : []),
        ...(stem.endsWith("ic") ? [`${stem.slice(0, -2)}y`] : []),
        ...(stem.endsWith("iz") ? [`${stem}e`] : []),
        ...(stem.endsWith("is") ? [`${stem}e`] : []),
      ];
      tryBase(w, cands, ["verb"], 3);
    } else if (w.endsWith("tion") && w.length >= 7 && isNoun) {
      const stem = w.slice(0, -4);
      const cands = [`${stem}te`, `${stem}t`, `${stem}e`, stem];
      tryBase(w, cands, ["verb"], 3);
    } else if (w.endsWith("sion") && w.length >= 7 && isNoun) {
      const stem = w.slice(0, -4);
      const cands = [`${stem}de`, `${stem}d`, `${stem}se`, `${stem}s`, `${stem}t`];
      tryBase(w, cands, ["verb"], 3);
    }

    // -ity / -ety (isim -> sıfat)
    if (w.endsWith("ity") && w.length >= 6 && isNoun) {
      const stem = w.slice(0, -3);
      const cands = [
        stem,
        `${stem}e`,
        ...(stem.endsWith("ibil") ? [`${stem.slice(0, -4)}ible`] : []),
        ...(stem.endsWith("abil") ? [`${stem.slice(0, -4)}able`] : []),
        ...(stem.endsWith("il") ? [`${stem.slice(0, -2)}le`] : []),
        ...(stem.endsWith("os") ? [`${stem.slice(0, -2)}ous`] : []),
      ];
      tryBase(w, cands, ["adj"], 4);
    }

    // -able / -ible (sıfat -> fiil / isim)
    if ((w.endsWith("able") || w.endsWith("ible")) && w.length >= 7 && isAdj) {
      const stem = w.slice(0, -4);
      tryBase(w, restoreStemCandidates(stem), ["verb", "noun"], 4);
    }

    // -ful / -less (sıfat -> isim / fiil)
    if (w.endsWith("ful") && w.length >= 6 && isAdj) {
      const stem = w.slice(0, -3);
      const cands = stem.endsWith("i") ? [`${stem.slice(0, -1)}y`, stem] : [stem];
      tryBase(w, cands, ["noun", "verb"], 3);
    }
    if (w.endsWith("less") && w.length >= 7 && isAdj) {
      const stem = w.slice(0, -4);
      const cands = stem.endsWith("i") ? [`${stem.slice(0, -1)}y`, stem] : [stem];
      tryBase(w, cands, ["noun", "verb"], 3);
    }

    // -ical / -ial / -al (sıfat -> isim; fiilden türemiş -al isim -> fiil)
    if (w.endsWith("ical") && w.length >= 7 && isAdj) {
      const stem = w.slice(0, -4);
      tryBase(w, [`${stem}ic`, `${stem}ics`, `${stem}y`, stem], ["noun", "adj"], 4);
    } else if (w.endsWith("ial") && w.length >= 6 && isAdj) {
      const stem = w.slice(0, -3);
      // Önce yalın kök ("partial" -> "part"), sonra -e, en son -y ("colonial" -> "colony")
      tryBase(w, [stem, `${stem}e`, `${stem}y`], ["noun"], 4);
    } else if (w.endsWith("al") && w.length >= 6) {
      const stem = w.slice(0, -2);
      if (isAdj) {
        tryBase(w, [stem, `${stem}e`], ["noun"], 4);
      } else if (isNoun) {
        const cands = stem.endsWith("i")
          ? [`${stem.slice(0, -1)}y`, `${stem}e`, stem]
          : [`${stem}e`, stem];
        tryBase(w, cands, ["verb"], 4);
      }
    }

    // -ous (sıfat -> isim)
    if (w.endsWith("ous") && w.length >= 6 && isAdj) {
      const stem = w.slice(0, -3);
      const cands = [
        stem,
        `${stem}e`,
        ...(stem.endsWith("i") ? [`${stem.slice(0, -1)}y`, `${stem.slice(0, -1)}ion`] : []),
      ];
      tryBase(w, cands, ["noun"], 4);
    }

    // -ive (sıfat -> fiil / isim)
    if (w.endsWith("ive") && w.length >= 6 && isAdj) {
      const stem = w.slice(0, -3);
      const cands = [
        stem,
        `${stem}e`,
        ...(stem.endsWith("at") ? [`${stem}e`] : []),
      ];
      tryBase(w, cands, ["verb", "noun"], 4);
    }

    // -ship / -hood / -dom (isim -> isim / sıfat)
    if (w.endsWith("ship") && w.length >= 8 && isNoun) {
      tryBase(w, [w.slice(0, -4)], ["noun", "adj"], 4);
    } else if (w.endsWith("hood") && w.length >= 8 && isNoun) {
      const stem = w.slice(0, -4);
      tryBase(w, stem.endsWith("i") ? [`${stem.slice(0, -1)}y`, stem] : [stem], ["noun", "adj"], 4);
    } else if (w.endsWith("dom") && w.length >= 7 && isNoun) {
      const stem = w.slice(0, -3);
      tryBase(w, [stem, `${stem}e`], ["noun", "adj", "verb"], 3);
    }

    // -ist / -ism
    if (w.endsWith("ist") && w.length >= 6 && isNoun) {
      const stem = w.slice(0, -3);
      tryBase(w, [stem, `${stem}e`, `${stem}y`, `${stem}ism`], ["noun", "adj"], 4);
    } else if (w.endsWith("ism") && w.length >= 6 && isNoun) {
      const stem = w.slice(0, -3);
      tryBase(w, [stem, `${stem}e`, `${stem}y`, `${stem}ist`], ["noun", "adj"], 4);
    }

    // -ery / -ry (discovery -> discover, delivery -> deliver, recovery -> recover, bakery -> bake, bravery -> brave)
    if (w.endsWith("ery") && w.length >= 6 && isNoun) {
      const stemEr = w.slice(0, -1); // discover, deliver, recover, flatter, master
      const stemNoEry = w.slice(0, -3); // bak(e), brav(e), rob, brew, mock, nurs(e), scen(e)
      if (!tryBase(w, [stemEr], ["verb", "noun"], 5)) {
        tryBase(w, restoreStemCandidates(stemNoEry), ["verb", "adj"], 3);
      }
    }

    // -er / -or (yalnızca saf isim -> fiil, tuzak listesi korumalı)
    if (
      (w.endsWith("er") || w.endsWith("or")) &&
      w.length >= 5 &&
      isNoun &&
      !isVerb &&
      !isAdj &&
      !NON_AGENT_ER_OR_WORDS.has(w)
    ) {
      const stem = w.slice(0, -2);
      tryBase(w, restoreStemCandidates(stem), ["verb"], 3);
    }

    // -ee (employee -> employ, trainee -> train)
    if (w.endsWith("ee") && w.length >= 6 && isNoun) {
      const stem = w.slice(0, -2);
      tryBase(w, [stem, `${stem}e`], ["verb"], 4);
    }

    // -ed / -ing (sözlükteki sıfat/isim kartları -> önce fiil kökü, yoksa isim kökü)
    if (
      w.endsWith("ed") &&
      w.length >= 5 &&
      isAdj &&
      !isVerb &&
      !NON_DERIVED_ED_ING_WORDS.has(w)
    ) {
      const stem = w.slice(0, -2);
      const cands = restoreStemCandidates(stem);
      if (!tryBase(w, cands, ["verb"], 3)) {
        tryBase(w, cands, ["noun"], 4);
      }
    } else if (
      w.endsWith("ing") &&
      w.length >= 6 &&
      (isAdj || isNoun) &&
      !isVerb &&
      !NON_DERIVED_ED_ING_WORDS.has(w)
    ) {
      const stem = w.slice(0, -3);
      tryBase(w, restoreStemCandidates(stem), ["verb"], 3);
    }

    // -y (sıfat -> isim, tuzak listesi korumalı)
    if (
      w.endsWith("y") &&
      !w.endsWith("ly") &&
      w.length >= 4 &&
      isAdj &&
      !isNoun &&
      !isVerb &&
      !NON_ADJECTIVE_Y_DERIVATIVES.has(w)
    ) {
      const stem = w.slice(0, -1);
      tryBase(w, restoreStemCandidates(stem), ["noun"], 3);
    }

    // -ize / -ise (fiil -> sıfat/isim)
    if ((w.endsWith("ize") || w.endsWith("ise")) && w.length >= 7 && isVerb) {
      const stem = w.slice(0, -3);
      tryBase(w, [stem, `${stem}y`, `${stem}e`], ["adj", "noun"], 4);
    }

    // -en (fiil -> sıfat/isim, veya malzeme sıfatı -> isim)
    if (w.endsWith("en") && w.length >= 5) {
      const stem = w.slice(0, -2);
      if (isVerb) {
        tryBase(w, restoreStemCandidates(stem), ["adj", "noun"], 3);
      } else if (
        isAdj &&
        (w === "wooden" || w === "golden" || w === "woolen" || w === "silken" || w === "earthen")
      ) {
        tryBase(w, [stem], ["noun"], 4);
      }
    }

    // Ön ekler (sıkı tür ve anlam uyumlu)
    if (w.startsWith("un") && w.length >= 5) {
      const base = w.slice(2);
      if (base.length >= 3 && hasWord(base) && wordsSharePos(w, base)) {
        addFamilyEdge(adj, w, base);
      }
    } else if (w.startsWith("dis") && w.length >= 7) {
      const base = w.slice(3);
      if (base.length >= 4 && hasWord(base) && wordsSharePos(w, base)) {
        addFamilyEdge(adj, w, base);
      }
    } else if (w.startsWith("non") && w.length >= 7) {
      const base = w.slice(3);
      if (base.length >= 4 && hasWord(base) && wordsSharePos(w, base)) {
        addFamilyEdge(adj, w, base);
      }
    } else if (w.startsWith("mis") && w.length >= 7) {
      const base = w.slice(3);
      if (base.length >= 4 && hasWord(base) && wordsSharePos(w, base)) {
        addFamilyEdge(adj, w, base);
      }
    } else if (COMPOSITIONAL_RE_WORDS.has(w)) {
      const base = w.slice(2);
      if (base.length >= 2 && hasWord(base)) {
        addFamilyEdge(adj, w, base);
      }
    } else if (
      (w.startsWith("in") ||
        w.startsWith("im") ||
        w.startsWith("il") ||
        w.startsWith("ir")) &&
      w.length >= 6 &&
      !isVerb
    ) {
      const base = w.slice(2);
      const validPrefixLetter =
        (w.startsWith("im") && /^[bmp]/.test(base)) ||
        (w.startsWith("il") && base.startsWith("l")) ||
        (w.startsWith("ir") && base.startsWith("r")) ||
        w.startsWith("in");
      if (
        validPrefixLetter &&
        base.length >= 4 &&
        hasWord(base) &&
        !wordHasPos(base, ["verb"]) &&
        wordsSharePos(w, base) &&
        (wordHasPos(base, ["adj", "adv"]) ||
          /(?:ity|ance|ence|justice|balance|equality|security|accuracy|efficiency|ability)$/.test(
            base
          ))
      ) {
        addFamilyEdge(adj, w, base);
      }
    }
  }

  return adj;
}

const TOKEN_SCAN_RE = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;

function indexSentenceTokensIntoMap(
  sentence: string,
  sentIdx: number,
  tokenToSentences: Map<string, number[]>,
  reusableSeen: Set<string>
): void {
  reusableSeen.clear();
  const pushTok = (tok: string) => {
    if (reusableSeen.has(tok)) return;
    reusableSeen.add(tok);
    let postings = tokenToSentences.get(tok);
    if (!postings) {
      postings = [sentIdx];
      tokenToSentences.set(tok, postings);
    } else {
      postings.push(sentIdx);
    }
  };

  TOKEN_SCAN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_SCAN_RE.exec(sentence)) !== null) {
    const raw = m[0].toLowerCase().replace(/’/g, "'");
    pushTok(raw);
    if (raw.includes("-")) {
      const parts = raw.split("-");
      for (let p = 0; p < parts.length; p += 1) {
        if (parts[p].length >= 2) pushTok(parts[p]);
      }
    }
    if (raw.endsWith("'s") && raw.length >= 4) {
      pushTok(raw.slice(0, -2));
    }
  }
}

function buildCoreIndex(bundle: LexiconBundle): WordNetworkCoreIndex {
  const cached = coreIndexCache.get(bundle);
  if (cached) return cached;

  const byId = new Map<string, LexiconItem>();
  const byHeadword = new Map<string, LexiconItem[]>();
  const phrasesByWord = new Map<string, LexiconItem[]>();

  const pushHeadword = (key: string, item: LexiconItem) => {
    let list = byHeadword.get(key);
    if (!list) {
      list = [];
      byHeadword.set(key, list);
    }
    if (!list.includes(item)) list.push(item);
  };

  const pushPhraseWord = (word: string, item: LexiconItem) => {
    let list = phrasesByWord.get(word);
    if (!list) {
      list = [];
      phrasesByWord.set(word, list);
    }
    if (!list.includes(item)) list.push(item);
  };

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    byId.set(item.id, item);

    const variants = normalizeHeadwordVariants(item.w);
    for (const v of variants) {
      pushHeadword(v, item);
    }

    if (isPhraseTrack(item.t)) {
      const phraseWords = new Set<string>();
      for (const v of variants) {
        const toks = v.split(/[\s/]+/);
        for (const raw of toks) {
          const clean = raw.replace(/^[^a-z]+|[^a-z']+$/g, "");
          if (clean.length >= 2 && !PHRASE_STOPWORDS.has(clean)) {
            phraseWords.add(clean);
          }
        }
      }
      for (const pw of phraseWords) {
        pushPhraseWord(pw, item);
      }
    }
  }

  for (const list of byHeadword.values()) {
    if (list.length > 1) {
      list.sort((a, b) => TRACK_ORDER[a.t] - TRACK_ORDER[b.t]);
    }
  }

  const familyAdjacency = buildFamilyGraph(byHeadword);

  const built: WordNetworkCoreIndex = {
    byId,
    byHeadword,
    phrasesByWord,
    familyAdjacency,
  };
  coreIndexCache.set(bundle, built);
  return built;
}

function* indexContextSentences(bundle: LexiconBundle): Generator<void, WordContextIndex> {
  const sentenceRefs: IndexedSentenceRef[] = [];
  const tokenToSentences = new Map<string, number[]>();
  const reusableSeen = new Set<string>();

  const addSentence = (
    sourceItem: LexiconItem,
    en: string | undefined,
    tr: string | undefined,
    kind: LexiconExample["k"] | "primary",
    exIndex: number
  ) => {
    if (!en || !tr) return;
    const cleanEn = en.trim();
    const cleanTr = tr.trim();
    if (!cleanEn || !cleanTr) return;
    const sentIdx = sentenceRefs.length;
    sentenceRefs.push({
      sourceItem,
      en: cleanEn,
      tr: cleanTr,
      kind,
      exIndex,
    });
    indexSentenceTokensIntoMap(cleanEn, sentIdx, tokenToSentences, reusableSeen);
  };

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    const seenEn = new Set<string>();
    if (item.ex && item.ext) {
      const k = item.ex.trim().toLowerCase();
      seenEn.add(k);
      addSentence(item, item.ex, item.ext, "primary", -1);
    }
    if (item.exs && item.exs.length > 0) {
      for (let e = 0; e < item.exs.length; e += 1) {
        const ex = item.exs[e];
        const k = ex.en.trim().toLowerCase();
        if (seenEn.has(k)) continue;
        seenEn.add(k);
        addSentence(item, ex.en, ex.tr, ex.k, e);
      }
    }
    yield;
  }
  return { sentenceRefs, tokenToSentences };
}

function buildContextIndex(bundle: LexiconBundle): WordContextIndex {
  const cached = contextIndexCache.get(bundle);
  if (cached) return cached;
  const work = indexContextSentences(bundle);
  let step = work.next();
  while (!step.done) step = work.next();
  contextIndexCache.set(bundle, step.value);
  return step.value;
}

const pendingContextIndex = new WeakMap<LexiconBundle, Promise<void>>();

export function isWordNetworkReady(bundle: LexiconBundle): boolean {
  return contextIndexCache.has(bundle);
}

export async function prepareWordNetwork(bundle: LexiconBundle): Promise<void> {
  if (contextIndexCache.has(bundle)) return;
  const pending = pendingContextIndex.get(bundle);
  if (pending) return pending;

  const work = indexContextSentences(bundle);
  const channel = new MessageChannel();
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  const yieldToBrowser = () => scheduler?.yield?.() ?? new Promise<void>((resolve) => {
    channel.port1.onmessage = () => resolve();
    channel.port2.postMessage(null);
  });
  const prepare = (async () => {
    // Let React render the opened panel before starting the first slice.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    for (;;) {
      if (contextIndexCache.has(bundle)) return;
      const until = performance.now() + 6;
      do {
        const step = work.next();
        if (step.done) {
          contextIndexCache.set(bundle, step.value);
          return;
        }
      } while (performance.now() < until);
      await yieldToBrowser();
    }
  })().finally(() => {
    channel.port1.close();
    channel.port2.close();
    pendingContextIndex.delete(bundle);
  });
  pendingContextIndex.set(bundle, prepare);
  return prepare;
}

function getCandidateSentenceIndices(
  item: LexiconItem,
  contextIndex: WordContextIndex
): number[] {
  const variants = normalizeHeadwordVariants(item.w);
  if (variants.length === 0) return [];

  const isMultiWord = variants.every((v) => v.includes(" "));
  if (!isMultiWord) {
    const seen = new Set<number>();
    const out: number[] = [];
    for (const v of variants) {
      if (v.includes(" ")) continue;
      const tokens = generateSearchTokensForWord(v);
      for (const tok of tokens) {
        const postings = contextIndex.tokenToSentences.get(tok);
        if (!postings) continue;
        for (let i = 0; i < postings.length; i += 1) {
          const idx = postings[i];
          if (!seen.has(idx)) {
            seen.add(idx);
            out.push(idx);
          }
        }
      }
    }
    return out;
  }

  const unionOut = new Set<number>();
  for (const variant of variants) {
    const rawWords = variant
      .split(/\s+/)
      .map((w) => w.replace(/^[^a-z']+|[^a-z']+$/g, ""))
      .filter(
        (w) =>
          w.length >= 2 &&
          w !== "someone" &&
          w !== "something" &&
          w !== "somebody" &&
          w !== "oneself" &&
          w !== "someone's" &&
          w !== "one's" &&
          w !== "a" &&
          w !== "an" &&
          w !== "the" &&
          w !== "to" &&
          w !== "it"
      );

    if (rawWords.length === 0) continue;

    const tokenSets: Set<number>[] = [];
    for (const w of rawWords) {
      const forms = generateSearchTokensForWord(w);
      const set = new Set<number>();
      for (const f of forms) {
        const postings = contextIndex.tokenToSentences.get(f);
        if (!postings) continue;
        for (let i = 0; i < postings.length; i += 1) {
          set.add(postings[i]);
        }
      }
      if (set.size === 0) {
        tokenSets.length = 0;
        break;
      }
      tokenSets.push(set);
    }

    if (tokenSets.length === 0) continue;
    tokenSets.sort((a, b) => a.size - b.size);
    const smallest = tokenSets[0];
    for (const sentIdx of smallest) {
      let inAll = true;
      for (let k = 1; k < tokenSets.length; k += 1) {
        if (!tokenSets[k].has(sentIdx)) {
          inAll = false;
          break;
        }
      }
      if (inAll) {
        unionOut.add(sentIdx);
      }
    }
  }

  return Array.from(unionOut);
}

function isCleanContextMatch(
  item: LexiconItem,
  matchText: string
): boolean {
  const trimmed = matchText.trim();
  if (!trimmed) return false;
  if (item.w.includes(" ")) {
    if (/[.!?;:]/.test(trimmed)) return false;
    const targetWords = item.w.trim().split(/\s+/).length;
    const matchedWords = trimmed.split(/\s+/).length;
    if (matchedWords > targetWords + 3) return false;
    if (trimmed.length > item.w.length + 26) return false;
  }
  return true;
}

/**
 * Verilen kart için Sözlük İçi Canlı Kelime Ağı verilerini hesaplar:
 * 1. Kelime ailesi (aynı yazım farklı tür + 1-2 adım türetim akrabaları)
 * 2. İlgili kalıplar (CEFR -> PV/ED/GK) veya çekirdek kelimeler + kardeş kalıplar (PV/ED/GK)
 * 3. Başka kartların örnek cümlelerinde gerçek kullanımları (bağlam köprüsü)
 */
export function getWordNetwork(
  item: LexiconItem,
  bundle: LexiconBundle,
  options?: { maxContext?: number; maxFamily?: number; maxPhrases?: number }
): WordNetworkResult {
  const index = buildCoreIndex(bundle);
  const contextIndex = buildContextIndex(bundle);
  const maxContext = options?.maxContext ?? 16;
  const maxFamily = options?.maxFamily ?? 12;
  const maxPhrases = options?.maxPhrases ?? 8;

  const variants = normalizeHeadwordVariants(item.w);
  const primaryHead = variants[0] ?? item.w.trim().toLowerCase();

  // --- 1. KELİME AİLESİ ---
  const family: WordFamilyLink[] = [];
  const seenFamilyIds = new Set<string>([item.id]);

  // 1a. Aynı yazımlı farklı tür/seviye CEFR kartları (örn. close sıfat / close fiil)
  if (!isPhraseTrack(item.t)) {
    for (const v of variants) {
      const sameList = index.byHeadword.get(v);
      if (!sameList) continue;
      for (const other of sameList) {
        if (isPhraseTrack(other.t)) continue;
        if (seenFamilyIds.has(other.id)) continue;
        seenFamilyIds.add(other.id);
        family.push({
          item: other,
          relation: "same-headword",
          shortTr: formatShortGloss(other.tr),
        });
      }
    }
  }

  // 1b. Türetim grafiğinde 1 ve 2 adım BFS (yalnızca tek kelimelik CEFR kartları)
  const directHeads = new Set<string>();
  const siblingHeads = new Set<string>();
  if (!isPhraseTrack(item.t)) {
    const selfHeads = new Set(variants.filter(isSimpleSingleWord));
    for (const head of selfHeads) {
      const neighbors = index.familyAdjacency.get(head);
      if (!neighbors) continue;
      for (const n1 of neighbors) {
        if (!selfHeads.has(n1)) {
          directHeads.add(n1);
        }
      }
    }
    for (const n1 of directHeads) {
      const neighbors2 = index.familyAdjacency.get(n1);
      if (!neighbors2) continue;
      for (const n2 of neighbors2) {
        if (!selfHeads.has(n2) && !directHeads.has(n2)) {
          siblingHeads.add(n2);
        }
      }
    }

    const pushHeads = (heads: Set<string>, relation: WordFamilyRelation) => {
      const candidates: LexiconItem[] = [];
      for (const h of heads) {
        const list = index.byHeadword.get(h);
        if (!list) continue;
        for (const other of list) {
          if (isPhraseTrack(other.t)) continue;
          if (seenFamilyIds.has(other.id)) continue;
          candidates.push(other);
        }
      }
      candidates.sort(
        (a, b) =>
          TRACK_ORDER[a.t] - TRACK_ORDER[b.t] ||
          a.w.localeCompare(b.w, "en")
      );
      for (const cand of candidates) {
        if (seenFamilyIds.has(cand.id)) continue;
        seenFamilyIds.add(cand.id);
        family.push({
          item: cand,
          relation,
          shortTr: formatShortGloss(cand.tr),
        });
      }
    };

    pushHeads(directHeads, "direct");
    pushHeads(siblingHeads, "sibling");
  }

  const trimmedFamily = family.slice(0, maxFamily);

  // --- 2. İLGİLİ KALIPLAR / ÇEKİRDEK KELİMELER ---
  const relatedPhrases: LexiconItem[] = [];
  const phraseSiblings: LexiconItem[] = [];
  let totalRelatedPhraseCount = 0;

  if (!isPhraseTrack(item.t)) {
    const scoredPhrases = new Map<string, { phrase: LexiconItem; score: number }>();
    const considerWord = (wordKey: string, bonus: number) => {
      const list = index.phrasesByWord.get(wordKey);
      if (!list) return;
      for (const p of list) {
        if (p.id === item.id) continue;
        const baseScore =
          bonus +
          (p.t === "PV" ? 12 : p.t === "ED" ? 10 : 6) -
          Math.min(10, p.w.length * 0.25);
        // Aynı başlığa sahip PV/ED/GK çiftlerini tekilleştir (örn. "miss the point")
        const phraseKey = p.w.trim().toLowerCase();
        const existing = scoredPhrases.get(phraseKey);
        if (!existing || baseScore > existing.score) {
          scoredPhrases.set(phraseKey, { phrase: p, score: baseScore });
        }
      }
    };

    for (const v of variants) {
      if (isSimpleSingleWord(v)) {
        considerWord(v, 40);
      }
    }
    for (const dh of directHeads) {
      considerWord(dh, 18);
    }

    const sortedPhrases = Array.from(scoredPhrases.values()).sort(
      (a, b) =>
        b.score - a.score ||
        TRACK_ORDER[a.phrase.t] - TRACK_ORDER[b.phrase.t] ||
        a.phrase.w.localeCompare(b.phrase.w, "en")
    );
    totalRelatedPhraseCount = sortedPhrases.length;
    for (let i = 0; i < Math.min(maxPhrases, sortedPhrases.length); i += 1) {
      relatedPhrases.push(sortedPhrases[i].phrase);
    }
  } else {
    const seenCore = new Set<string>([item.id]);
    const leadWord = primaryHead.split(/\s+/)[0] ?? "";
    const contentWords: string[] = [];
    for (const v of variants) {
      for (const raw of v.split(/[\s/]+/)) {
        const clean = raw.replace(/^[^a-z']+|[^a-z']+$/g, "");
        if (
          clean.length >= 2 &&
          !PHRASE_STOPWORDS.has(clean) &&
          !contentWords.includes(clean)
        ) {
          contentWords.push(clean);
        }
      }
    }

    for (const cw of contentWords) {
      const matches = index.byHeadword.get(cw);
      if (!matches) continue;
      const cefr = matches.find((m) => !isPhraseTrack(m.t));
      if (cefr && !seenCore.has(cefr.id)) {
        seenCore.add(cefr.id);
        relatedPhrases.push(cefr);
      }
    }
    totalRelatedPhraseCount = relatedPhrases.length;

    const seenSibs = new Set<string>([item.id]);
    if (leadWord && !PHRASE_STOPWORDS.has(leadWord)) {
      const sameLead = index.phrasesByWord.get(leadWord) ?? [];
      for (const cand of sameLead) {
        if (seenSibs.has(cand.id)) continue;
        if (cand.t !== item.t) continue;
        const candLead =
          normalizeHeadwordVariants(cand.w)[0]?.split(/\s+/)[0] ?? "";
        if (candLead === leadWord) {
          seenSibs.add(cand.id);
          phraseSiblings.push(cand);
          if (phraseSiblings.length >= 6) break;
        }
      }
    }
  }

  // --- 3. BAŞKA KARTLARDA KULLANIMI (BAĞLAM KÖPRÜSÜ) ---
  const candidateIndices = getCandidateSentenceIndices(item, contextIndex);
  const itemLevel = TRACK_CEFR_RANK[item.t];
  const scoredContexts: Array<{
    ctx: WordContextExample;
    score: number;
  }> = [];

  const seenSourceCardIds = new Set<string>([item.id]);
  const seenSentenceKeys = new Set<string>();
  const lowerVariants = new Set(variants);

  if (item.ex) seenSentenceKeys.add(item.ex.trim().toLowerCase());
  if (item.exs) {
    for (const e of item.exs) {
      seenSentenceKeys.add(e.en.trim().toLowerCase());
    }
  }

  const bestBySourceCard = new Map<
    string,
    { ctx: WordContextExample; score: number }
  >();

  for (let i = 0; i < candidateIndices.length; i += 1) {
    const ref = contextIndex.sentenceRefs[candidateIndices[i]];
    if (seenSourceCardIds.has(ref.sourceItem.id)) continue;
    const sentKey = ref.en.toLowerCase();
    if (seenSentenceKeys.has(sentKey)) continue;

    const split = splitHighlightedExample(ref.en, item.w);
    if (!split) continue;
    if (!isCleanContextMatch(item, split.match)) continue;

    const matchLower = split.match.trim().toLowerCase();
    const isExact = lowerVariants.has(matchLower);

    let score = 0;
    if (isExact) score += 18;
    else score += 9;

    if (ref.kind === "ex" || ref.kind === "primary" || ref.kind === "sense") {
      score += 12;
    } else if (ref.kind === "q") {
      score += 8;
    } else if (ref.kind === "dial") {
      score += 2;
    } else if (ref.kind === "warn") {
      score -= 6;
    }

    const len = ref.en.length;
    if (len >= 38 && len <= 115) score += 14;
    else if (len >= 24 && len <= 145) score += 8;
    else if (len > 180) score -= 6;

    const levelDiff = Math.abs(TRACK_CEFR_RANK[ref.sourceItem.t] - itemLevel);
    score += Math.max(0, 10 - levelDiff * 3);

    const ctx: WordContextExample = {
      id: `${ref.sourceItem.id}:${ref.exIndex}`,
      sourceItem: ref.sourceItem,
      en: ref.en,
      tr: ref.tr,
      kind: ref.kind,
      matchText: split.match.trim(),
      isExact,
    };

    const prev = bestBySourceCard.get(ref.sourceItem.id);
    if (!prev || score > prev.score) {
      bestBySourceCard.set(ref.sourceItem.id, { ctx, score });
    }
  }

  for (const entry of bestBySourceCard.values()) {
    const key = entry.ctx.en.toLowerCase();
    if (seenSentenceKeys.has(key)) continue;
    seenSentenceKeys.add(key);
    scoredContexts.push(entry);
  }

  scoredContexts.sort(
    (a, b) =>
      b.score - a.score ||
      TRACK_ORDER[a.ctx.sourceItem.t] - TRACK_ORDER[b.ctx.sourceItem.t] ||
      a.ctx.sourceItem.id.localeCompare(b.ctx.sourceItem.id)
  );

  const totalContextCount = scoredContexts.length;
  const contextExamples = scoredContexts
    .slice(0, maxContext)
    .map((e) => e.ctx);

  const totalLinks =
    trimmedFamily.length +
    relatedPhrases.length +
    phraseSiblings.length +
    totalContextCount;

  return {
    family: trimmedFamily,
    relatedPhrases,
    phraseSiblings,
    contextExamples,
    totalContextCount,
    totalRelatedPhraseCount,
    totalLinks,
  };
}

export interface SerializedWordNetworkCoreIndex {
  byHeadword: [string, number[]][];
  phrasesByWord: [string, number[]][];
  familyAdjacency: [string, string[]][];
}

export function isWordNetworkCoreIndexReady(bundle: LexiconBundle): boolean {
  return coreIndexCache.has(bundle);
}

export function warmWordNetworkCoreIndex(bundle: LexiconBundle): void {
  if (!coreIndexCache.has(bundle)) {
    buildCoreIndex(bundle);
  }
}

/**
 * Web Worker üzerinde çalışan çekirdek kelime ağı derleyicisi.
 * LexiconItem referanslarını kompakt tamsayı indekslerine çevirir;
 * ana iş parçacığı regex/kök analizi yapmadan ~3ms'de hidrate eder.
 */
export function serializeWordNetworkCoreIndex(
  bundle: LexiconBundle
): SerializedWordNetworkCoreIndex {
  const core = buildCoreIndex(bundle);
  const indexById = new Map<string, number>();
  for (let i = 0; i < bundle.items.length; i += 1) {
    indexById.set(bundle.items[i].id, i);
  }

  const byHeadword: [string, number[]][] = [];
  for (const [key, list] of core.byHeadword.entries()) {
    const idxs = new Array<number>(list.length);
    for (let i = 0; i < list.length; i += 1) {
      idxs[i] = indexById.get(list[i].id) ?? 0;
    }
    byHeadword.push([key, idxs]);
  }

  const phrasesByWord: [string, number[]][] = [];
  for (const [key, list] of core.phrasesByWord.entries()) {
    const idxs = new Array<number>(list.length);
    for (let i = 0; i < list.length; i += 1) {
      idxs[i] = indexById.get(list[i].id) ?? 0;
    }
    phrasesByWord.push([key, idxs]);
  }

  const familyAdjacency: [string, string[]][] = [];
  for (const [key, set] of core.familyAdjacency.entries()) {
    familyAdjacency.push([key, Array.from(set)]);
  }

  return { byHeadword, phrasesByWord, familyAdjacency };
}

export function hydrateWordNetworkCoreIndex(
  bundle: LexiconBundle,
  serialized: SerializedWordNetworkCoreIndex
): void {
  if (coreIndexCache.has(bundle)) return;
  const items = bundle.items;
  const byId = new Map<string, LexiconItem>();
  for (let i = 0; i < items.length; i += 1) {
    byId.set(items[i].id, items[i]);
  }

  const byHeadword = new Map<string, LexiconItem[]>();
  for (let i = 0; i < serialized.byHeadword.length; i += 1) {
    const [key, idxs] = serialized.byHeadword[i];
    const list = new Array<LexiconItem>(idxs.length);
    for (let j = 0; j < idxs.length; j += 1) {
      list[j] = items[idxs[j]];
    }
    byHeadword.set(key, list);
  }

  const phrasesByWord = new Map<string, LexiconItem[]>();
  for (let i = 0; i < serialized.phrasesByWord.length; i += 1) {
    const [key, idxs] = serialized.phrasesByWord[i];
    const list = new Array<LexiconItem>(idxs.length);
    for (let j = 0; j < idxs.length; j += 1) {
      list[j] = items[idxs[j]];
    }
    phrasesByWord.set(key, list);
  }

  const familyAdjacency = new Map<string, Set<string>>();
  for (let i = 0; i < serialized.familyAdjacency.length; i += 1) {
    const [key, neighbors] = serialized.familyAdjacency[i];
    familyAdjacency.set(key, new Set(neighbors));
  }

  coreIndexCache.set(bundle, {
    byId,
    byHeadword,
    phrasesByWord,
    familyAdjacency,
  });
}

/**
 * Kartın yalnızca çekirdek ağ özetini (aile + kalıp sayısı) 0 ms'ye yakın maliyetle döndürür;
 * cümle ters dizinini henüz kurmadan tetikleyici düğmenin görünürlüğünü belirler.
 */
export function getWordNetworkPreviewCount(
  item: LexiconItem,
  bundle: LexiconBundle
): { hasFamilyOrPhrases: boolean; quickCount: number } {
  const index = buildCoreIndex(bundle);
  const variants = normalizeHeadwordVariants(item.w);
  const primaryHead = variants[0] ?? item.w.trim().toLowerCase();

  if (!isPhraseTrack(item.t)) {
    const familyIds = new Set<string>();
    const selfHeads = new Set<string>(variants);
    const directHeads = new Set<string>();
    const siblingHeads = new Set<string>();

    for (const v of variants) {
      const same = index.byHeadword.get(v);
      if (same) {
        for (const s of same) {
          if (!isPhraseTrack(s.t) && s.id !== item.id) familyIds.add(s.id);
        }
      }
      if (isSimpleSingleWord(v)) {
        const neighbors = index.familyAdjacency.get(v);
        if (neighbors) {
          for (const n1 of neighbors) {
            if (!selfHeads.has(n1)) directHeads.add(n1);
          }
        }
      }
    }

    for (const n1 of directHeads) {
      const neighbors2 = index.familyAdjacency.get(n1);
      if (!neighbors2) continue;
      for (const n2 of neighbors2) {
        if (!selfHeads.has(n2) && !directHeads.has(n2)) {
          siblingHeads.add(n2);
        }
      }
    }

    for (const headSet of [directHeads, siblingHeads]) {
      for (const h of headSet) {
        const list = index.byHeadword.get(h);
        if (!list) continue;
        for (const other of list) {
          if (!isPhraseTrack(other.t) && other.id !== item.id) {
            familyIds.add(other.id);
          }
        }
      }
    }

    const phraseKeys = new Set<string>();
    const addPhrases = (wordKey: string) => {
      const list = index.phrasesByWord.get(wordKey);
      if (!list) return;
      for (const p of list) {
        if (p.id === item.id) continue;
        phraseKeys.add(p.w.trim().toLowerCase());
      }
    };
    for (const v of variants) {
      if (isSimpleSingleWord(v)) addPhrases(v);
    }
    for (const dh of directHeads) {
      addPhrases(dh);
    }

    const count = Math.min(10, familyIds.size) + Math.min(8, phraseKeys.size);
    return { hasFamilyOrPhrases: count > 0, quickCount: count };
  }

  // PV / ED / GK için çekirdek kelimeler + kardeş kalıplar
  const coreIds = new Set<string>();
  const contentWords: string[] = [];
  for (const v of variants) {
    for (const raw of v.split(/[\s/]+/)) {
      const clean = raw.replace(/^[^a-z']+|[^a-z']+$/g, "");
      if (
        clean.length >= 2 &&
        !PHRASE_STOPWORDS.has(clean) &&
        !contentWords.includes(clean)
      ) {
        contentWords.push(clean);
      }
    }
  }
  for (const cw of contentWords) {
    const matches = index.byHeadword.get(cw);
    const cefr = matches?.find((m) => !isPhraseTrack(m.t));
    if (cefr && cefr.id !== item.id) coreIds.add(cefr.id);
  }

  const sibIds = new Set<string>();
  const leadWord = primaryHead.split(/\s+/)[0] ?? "";
  if (leadWord && !PHRASE_STOPWORDS.has(leadWord)) {
    const sameLead = index.phrasesByWord.get(leadWord) ?? [];
    for (const cand of sameLead) {
      if (cand.id === item.id || cand.t !== item.t) continue;
      const candLead =
        normalizeHeadwordVariants(cand.w)[0]?.split(/\s+/)[0] ?? "";
      if (candLead === leadWord) sibIds.add(cand.id);
    }
  }

  const count = coreIds.size + Math.min(6, sibIds.size);
  return { hasFamilyOrPhrases: count > 0, quickCount: count };
}

/**
 * Cümle içi sözlük popover'ında bulunan bir kelimenin 9.452 kartlık sözlükteki
 * gerçek kartına eşleştiricisi (mevcut kartın kendisi hariç).
 * Yalnızca hafif çekirdek dizini kullanır (~12 ms ilk seferde, sonra < 0.1 ms).
 */
export function resolveLexiconCardForLookup(
  result: WordLookupResult,
  bundle: LexiconBundle,
  excludeItemId?: string
): LexiconItem | null {
  if (!result.found) return null;
  const index = buildCoreIndex(bundle);

  const rawKeys = [
    result.lemma,
    result.speakText,
    result.surface,
  ].filter((k): k is string => Boolean(k && k.trim()));

  const candidates: LexiconItem[] = [];
  const seenIds = new Set<string>();

  for (const raw of rawKeys) {
    const normalized = raw.toLowerCase().replace(/’/g, "'").trim();
    const hits = index.byHeadword.get(normalized);
    if (!hits) continue;
    for (const h of hits) {
      if (excludeItemId && h.id === excludeItemId) continue;
      if (seenIds.has(h.id)) continue;
      seenIds.add(h.id);
      candidates.push(h);
    }
    if (candidates.length > 0) break;
  }

  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  const scored = candidates.map((cand) => {
    let score = 0;
    if (result.track && cand.t === result.track) score += 20;
    if (result.pos && cand.p && shareMajorPos(result.pos, cand.p)) score += 16;
    if (result.tr && cand.tr.toLowerCase().includes(result.tr.toLowerCase().slice(0, 12))) {
      score += 10;
    }
    score -= TRACK_ORDER[cand.t];
    return { cand, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.cand ?? candidates[0];
}

// --- SAF KEŞİF GEÇMİŞİ (GERİYE DÖNME & KALINAN YER) YARDIMCILARI ---

export function createNetworkTrail(anchor: LexiconItem): NetworkTrailState {
  return {
    anchor,
    stack: [],
  };
}

export function getActiveTrailItem(trail: NetworkTrailState): LexiconItem {
  if (trail.stack.length === 0) return trail.anchor;
  return trail.stack[trail.stack.length - 1].item;
}

/**
 * Keşif yığınına yeni bir kart ekler:
 * - Zaten o karttaysa işlem yapmaz.
 * - Başlangıç kartına (anchor) tıklanırsa doğrudan başa döner (döngü oluşturmaz).
 * - Yığında daha önce gezilen bir karta tıklanırsa o adıma temizçe sarar.
 * - Derinlik MAX_NETWORK_TRAIL_DEPTH'i aşarsa başlangıç kartını koruyarak en eski ara adımı düşürür.
 */
export function pushNetworkTrail(
  trail: NetworkTrailState,
  nextItem: LexiconItem,
  via: NetworkJumpReason
): NetworkTrailState {
  const current = getActiveTrailItem(trail);
  if (current.id === nextItem.id) {
    return trail;
  }

  if (nextItem.id === trail.anchor.id) {
    return {
      anchor: trail.anchor,
      stack: [],
    };
  }

  const existingIdx = trail.stack.findIndex(
    (node) => node.item.id === nextItem.id
  );
  if (existingIdx !== -1) {
    return {
      anchor: trail.anchor,
      stack: trail.stack.slice(0, existingIdx + 1),
    };
  }

  const nextStack = [...trail.stack, { item: nextItem, via }];
  if (nextStack.length > MAX_NETWORK_TRAIL_DEPTH) {
    nextStack.shift();
  }

  return {
    anchor: trail.anchor,
    stack: nextStack,
  };
}

export function popNetworkTrail(trail: NetworkTrailState): NetworkTrailState {
  if (trail.stack.length === 0) return trail;
  return {
    anchor: trail.anchor,
    stack: trail.stack.slice(0, -1),
  };
}

/**
 * Breadcrumb üzerinde istenen adıma döner:
 * - index < 0: doğrudan kalınan başlangıç kartına (anchor) döner.
 * - 0 <= index < stack.length: o keşif adımına geri sarar.
 */
export function jumpToNetworkTrailIndex(
  trail: NetworkTrailState,
  stackIndex: number
): NetworkTrailState {
  if (stackIndex < 0) {
    return {
      anchor: trail.anchor,
      stack: [],
    };
  }
  if (stackIndex >= trail.stack.length - 1) {
    return trail;
  }
  return {
    anchor: trail.anchor,
    stack: trail.stack.slice(0, stackIndex + 1),
  };
}

/**
 * Kelime ağı dizinini manuel olarak önceden ısıtmak veya benchmark yapmak için.
 */
export function warmWordNetworkIndex(bundle: LexiconBundle): void {
  buildCoreIndex(bundle);
  buildContextIndex(bundle);
}

