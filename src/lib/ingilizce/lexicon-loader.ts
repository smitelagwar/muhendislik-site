import {
  CEFR_TRACKS,
  PHRASE_TRACKS,
  type LexiconBundle,
  type LexiconItem,
  type LexiconTrack,
  type MasteryStatus,
  type ProgressRecord,
  type StudyFilter,
} from "./types";

export type TrackBadgeTone =
  | "emerald"
  | "teal"
  | "sky"
  | "indigo"
  | "violet"
  | "amber"
  | "rose"
  | "cyan"
  | "orange";

export interface TrackMeta {
  id: LexiconTrack;
  label: string;
  shortLabel: string;
  description: string;
  badgeTone: TrackBadgeTone;
  group: "CEFR" | "PHRASES";
}

export const TRACK_META: Record<LexiconTrack, TrackMeta> = {
  A1: {
    id: "A1",
    label: "A1 Temel",
    shortLabel: "A1",
    description: "Günlük hayatta en sık geçen çekirdek kelimeler",
    badgeTone: "emerald",
    group: "CEFR",
  },
  A2: {
    id: "A2",
    label: "A2 Başlangıç+",
    shortLabel: "A2",
    description: "Temel konuşma ve kısa metinler için yaygın sözcükler",
    badgeTone: "teal",
    group: "CEFR",
  },
  B1: {
    id: "B1",
    label: "B1 Orta",
    shortLabel: "B1",
    description: "Bağımsız okuma, dizi ve iş iletişimi omurgası",
    badgeTone: "sky",
    group: "CEFR",
  },
  B2: {
    id: "B2",
    label: "B2 Orta-İleri",
    shortLabel: "B2",
    description: "Akıcı tartışma, teknik metin ve nüanslı anlatım",
    badgeTone: "indigo",
    group: "CEFR",
  },
  C1: {
    id: "C1",
    label: "C1 İleri",
    shortLabel: "C1",
    description: "Akademik, profesyonel ve incelikli kelime dağarcığı",
    badgeTone: "violet",
    group: "CEFR",
  },
  C2: {
    id: "C2",
    label: "C2 Ustalık",
    shortLabel: "C2",
    description: "Nadir, edebi ve üst düzey ayırt edici ifadeler",
    badgeTone: "amber",
    group: "CEFR",
  },
  PV: {
    id: "PV",
    label: "Phrasal Verbs",
    shortLabel: "PV",
    description: "Film ve günlük konuşmanın 240 çekirdek fiil + edat öbeği",
    badgeTone: "rose",
    group: "PHRASES",
  },
  GK: {
    id: "GK",
    label: "Gündelik Kalıplar",
    shortLabel: "GK",
    description: "Doğal tepki, film deyimleri ve ses kısaltmaları",
    badgeTone: "cyan",
    group: "PHRASES",
  },
  ED: {
    id: "ED",
    label: "Doğal Eşdizimler",
    shortLabel: "ED",
    description: "Türkçe çeviri tuzaklarını kıran 356 hazır kelime bloğu",
    badgeTone: "orange",
    group: "PHRASES",
  },
};

export interface ParticleGuide {
  id: "up" | "out" | "off" | "on" | "over" | "down" | "back" | "through";
  particle: string;
  coreModel: string;
  movieHint: string;
  examples: readonly string[];
}

export const PARTICLE_GUIDES: readonly ParticleGuide[] = [
  {
    id: "up",
    particle: "up",
    coreModel: "Tamamlama, sonuna kadar, artış, ortaya çıkma",
    movieHint:
      "Bir işin dibini sıyırıp bitirme ya da birinin/bir fikrin aniden sahneye çıkma hissi verir.",
    examples: ["end up", "show up", "give up", "make up", "eat up"],
  },
  {
    id: "out",
    particle: "out",
    coreModel: "Dışarı, tükenme, açığa çıkma, çözülme",
    movieHint:
      "Gizli gerçeğin ortaya çıkması, bir düğümün çözülmesi veya kaynağın bitmesi anlamını taşır.",
    examples: ["figure out", "find out", "run out of", "turn out", "work out"],
  },
  {
    id: "off",
    particle: "off",
    coreModel: "Ayrılma, kesme, erteleme, harekete geçme",
    movieHint:
      "Bağı koparma, planı ileri itme ya da uçağın kalkması gibi bir şeyin aniden başlaması.",
    examples: ["put off", "call off", "take off", "show off", "pay off"],
  },
  {
    id: "on",
    particle: "on",
    coreModel: "Devam etme, temas, üstüne giyme, güvenme",
    movieHint:
      "Akışın kesilmeden sürmesi veya birine/bir yüzeye yaslanıp tutunma duygusunu verir.",
    examples: ["carry on", "keep on", "count on", "move on", "hold on"],
  },
  {
    id: "over",
    particle: "over",
    coreModel: "Üstünden aşma, bitirme, inceleme, devretme",
    movieHint:
      "Bir engeli atlayıp geride bırakma ya da metni/planı tepeden baştan sona tarama.",
    examples: ["get over", "think over", "take over", "look over", "go over"],
  },
  {
    id: "down",
    particle: "down",
    coreModel: "Azalma, çökme, not alma, reddetme",
    movieHint:
      "Şiddetin düşmesi, bir teklifin geri çevrilmesi veya sözün kâğıda inmesi anlamını taşır.",
    examples: [
      "break down",
      "calm down",
      "turn down",
      "cut down on",
      "write down",
    ],
  },
  {
    id: "back",
    particle: "back",
    coreModel: "Geri dönüş, karşılık verme, kendini tutma",
    movieHint:
      "Fiziksel veya zamansal geri adım, mesaja dönme ya da duyguyu frenleme refleksi.",
    examples: ["get back", "call back", "pay back", "hold back", "look back on"],
  },
  {
    id: "through",
    particle: "through",
    coreModel: "Baştan sona geçme, zorluğu atlatma, bağlanma",
    movieHint:
      "Bir tünelden öbür uca çıkma: kriz atlatma, belgeyi baştan sona inceleme veya hatta bağlanma.",
    examples: ["go through", "get through", "pull through", "look through"],
  },
];

export interface TrapGuide {
  id:
    | "make-do"
    | "take-have-get-give"
    | "core-verbs"
    | "adj-adv"
    | "prepositions"
    | "patterns";
  title: string;
  wrong: string;
  right: string;
  rule: string;
}

export const TRAP_GUIDES: readonly TrapGuide[] = [
  {
    id: "make-do",
    title: "MAKE vs DO",
    wrong: "❌ do a mistake, make homework",
    right: "✅ make a mistake, do homework",
    rule: "make = üret, karar ver, etki yarat; do = iş, görev veya rutin eylem yap.",
  },
  {
    id: "take-have-get-give",
    title: "Almak / Yapmak (TAKE / HAVE / GET / GIVE)",
    wrong: "❌ make a shower, take fun, give a decision",
    right: "✅ take a shower, have fun, make a decision",
    rule: "Rutin/fırsat = take, deneyim/his = have, durum değişimi = get, tepki/paylaşım = give.",
  },
  {
    id: "core-verbs",
    title: "Çekirdek Fiil Eşdizimleri",
    wrong: "❌ win money, say a lie, open the light",
    right: "✅ make money, tell a lie, turn on the light",
    rule: "Fiili Türkçeden tek başına çevirme; keep, pay, catch, break, save, miss, tell ile hazır blok kur.",
  },
  {
    id: "adj-adv",
    title: "Sıfat + İsim ve Zarf Çiftleri",
    wrong: "❌ strong rain, heavy coffee",
    right: "✅ heavy rain, strong coffee",
    rule: "Yağmur/trafik/uyku → heavy veya deep; kahve/rüzgâr/aksan → strong.",
  },
  {
    id: "prepositions",
    title: "Sabit Edat Tuzakları",
    wrong: "❌ depend of, afraid from, married with, explain me",
    right: "✅ depend on, afraid of, married to, explain it to me",
    rule: "Edatı fiille veya sıfatla yapışık ezberle; Türkçedeki -den/-e/-le ekini birebir çevirme.",
  },
  {
    id: "patterns",
    title: "Fiil Desenleri ve Bağlaç Yapısı",
    wrong: "❌ want to this phone, afford this money, despite it rained",
    right: "✅ want this phone, afford it, although it rained / despite the rain",
    rule: "want + isim ama want to + fiil; although + tam cümle, despite/due to + isim veya -ing.",
  },
];

const TURKISH_FOLD_MAP: Record<string, string> = {
  İ: "i",
  I: "i",
  ı: "i",
  Ş: "s",
  ş: "s",
  Ğ: "g",
  ğ: "g",
  Ç: "c",
  ç: "c",
  Ö: "o",
  ö: "o",
  Ü: "u",
  ü: "u",
  Â: "a",
  â: "a",
  Î: "i",
  î: "i",
  Û: "u",
  û: "u",
};

/**
 * Turkish-safe case & diacritic folding for instant accent-insensitive search.
 * Examples: "İSTANBUL" -> "istanbul", "eşdizim" -> "esdizim", "öğren" -> "ogren".
 */
export function normalizeSearchText(input: string): string {
  if (!input) return "";
  return input
    .replace(/[İIıŞşĞğÇçÖöÜüÂâÎîÛû]/g, (ch) => TURKISH_FOLD_MAP[ch] ?? ch)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const searchIndexCache = new WeakMap<LexiconBundle, string[]>();

export function buildSearchIndex(bundle: LexiconBundle): string[] {
  const cached = searchIndexCache.get(bundle);
  if (cached && cached.length === bundle.items.length) {
    return cached;
  }

  const items = bundle.items;
  const index = new Array<string>(items.length);
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    const combined = `${it.id} ${it.c} ${it.w} ${it.tr} ${it.p ?? ""} ${it.s} ${it.ex ?? ""} ${it.ext ?? ""} ${it.tip ?? ""} ${it.pt ?? ""} ${it.tg ?? ""}`;
    index[i] = normalizeSearchText(combined);
  }

  searchIndexCache.set(bundle, index);
  return index;
}

const LEXICON_BUNDLE_URL = "/data/ingilizce-lexicon.v1.json";

let bundlePromise: Promise<LexiconBundle> | null = null;

/**
 * Loads and caches /data/ingilizce-lexicon.v1.json as a singleton promise,
 * eagerly building the parallel normalized search index.
 */
export function loadLexiconBundle(): Promise<LexiconBundle> {
  if (bundlePromise) {
    return bundlePromise;
  }

  bundlePromise = fetch(LEXICON_BUNDLE_URL, { cache: "force-cache" })
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(
          `Sözlük verisi yüklenemedi (HTTP ${res.status}). Lütfen sayfayı yenileyin.`
        );
      }
      const data = (await res.json()) as LexiconBundle;
      if (!data || data.v !== 1 || !Array.isArray(data.items)) {
        throw new Error("Sözlük verisi beklenen v1 biçiminde değil.");
      }
      buildSearchIndex(data);
      return data;
    })
    .catch((err: unknown) => {
      bundlePromise = null;
      throw err;
    });

  return bundlePromise;
}

export function resetLexiconBundleCache(): void {
  bundlePromise = null;
}

const CEFR_TRACK_SET = new Set<LexiconTrack>(CEFR_TRACKS);
const PHRASE_TRACK_SET = new Set<LexiconTrack>(PHRASE_TRACKS);

function matchesTrack(
  track: LexiconTrack,
  filterTrack: StudyFilter["track"]
): boolean {
  if (filterTrack === "ALL") return true;
  if (filterTrack === "CEFR") return CEFR_TRACK_SET.has(track);
  if (filterTrack === "PHRASES") return PHRASE_TRACK_SET.has(track);
  return track === filterTrack;
}

function matchesStatus(
  status: MasteryStatus,
  filterStatus: StudyFilter["status"]
): boolean {
  if (filterStatus === "ALL") return true;
  if (filterStatus === "WEAK") {
    return status === "bilmiyorum" || status === "emin-degilim";
  }
  if (filterStatus === "KNOWN") {
    return status === "biliyorum" || status === "aktif";
  }
  return status === filterStatus;
}

/**
 * Filters all 9,452 lexicon items in a single pass using the cached normalized search index.
 */
export function filterLexicon(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  filter: StudyFilter
): LexiconItem[] {
  const items = bundle.items;
  const normalizedQuery = normalizeSearchText(filter.query);
  const queryTokens = normalizedQuery ? normalizedQuery.split(" ") : [];
  const searchIndex =
    queryTokens.length > 0 ? buildSearchIndex(bundle) : undefined;

  const sectionFilter =
    filter.section && filter.section !== "ALL" ? filter.section : "";
  const particleFilter =
    filter.particle && filter.particle !== "ALL" ? filter.particle : "";
  const trapGroupFilter =
    filter.trapGroup && filter.trapGroup !== "ALL" ? filter.trapGroup : "";

  const out: LexiconItem[] = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];

    if (!matchesTrack(item.t, filter.track)) continue;

    if (filter.status !== "ALL") {
      const itemStatus: MasteryStatus = progress[item.id]?.status ?? "none";
      if (!matchesStatus(itemStatus, filter.status)) continue;
    }

    if (sectionFilter && item.s !== sectionFilter) continue;
    if (particleFilter && item.pt !== particleFilter) continue;
    if (trapGroupFilter && item.tg !== trapGroupFilter) continue;

    if (searchIndex) {
      const haystack = searchIndex[i];
      let matched = true;
      for (let t = 0; t < queryTokens.length; t += 1) {
        if (!haystack.includes(queryTokens[t])) {
          matched = false;
          break;
        }
      }
      if (!matched) continue;
    }

    out.push(item);
  }

  return out;
}
