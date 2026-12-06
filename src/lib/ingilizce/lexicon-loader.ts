import type {
  LexiconBundle,
  LexiconItem,
  LexiconTrack,
  ListFilter,
  MasteryStatus,
  ProgressRecord,
} from "./types";

export interface TrackMeta {
  id: LexiconTrack;
  label: string;
  shortLabel: string;
  group: "CEFR" | "PHRASES";
}

export const TRACK_META: Record<LexiconTrack, TrackMeta> = {
  A1: { id: "A1", label: "A1 Temel", shortLabel: "A1", group: "CEFR" },
  A2: { id: "A2", label: "A2 Başlangıç", shortLabel: "A2", group: "CEFR" },
  B1: { id: "B1", label: "B1 Orta", shortLabel: "B1", group: "CEFR" },
  B2: { id: "B2", label: "B2 Orta-İleri", shortLabel: "B2", group: "CEFR" },
  C1: { id: "C1", label: "C1 İleri", shortLabel: "C1", group: "CEFR" },
  C2: { id: "C2", label: "C2 Ustalık", shortLabel: "C2", group: "CEFR" },
  PV: { id: "PV", label: "Phrasal Verbs", shortLabel: "PV", group: "PHRASES" },
  GK: {
    id: "GK",
    label: "Gündelik Kalıplar",
    shortLabel: "GK",
    group: "PHRASES",
  },
  ED: {
    id: "ED",
    label: "Doğal Eşdizimler",
    shortLabel: "ED",
    group: "PHRASES",
  },
};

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
 * Türkçe harf ve aksan uyumlu arama normalleştiricisi.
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
    const combined = `${it.id} ${it.c} ${it.w} ${it.tr} ${it.p ?? ""} ${it.s} ${it.ex ?? ""} ${it.ext ?? ""}`;
    index[i] = normalizeSearchText(combined);
  }

  searchIndexCache.set(bundle, index);
  return index;
}

const LEXICON_BUNDLE_URL = "/data/ingilizce-lexicon.v1.json";

let bundlePromise: Promise<LexiconBundle> | null = null;

/**
 * /data/ingilizce-lexicon.v1.json sözlüğünü tekil önbellekle yükler
 * ve normalleştirilmiş arama dizinini hazırlar.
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

/**
 * 9.452 kaydı tek geçişte deste, durum ve arama sorgusuna göre süzer.
 */
export function filterLexicon(
  bundle: LexiconBundle,
  progress: Record<string, ProgressRecord>,
  filter: ListFilter
): LexiconItem[] {
  const items = bundle.items;
  const normalizedQuery = normalizeSearchText(filter.query);
  const queryTokens = normalizedQuery ? normalizedQuery.split(" ") : [];
  const searchIndex =
    queryTokens.length > 0 ? buildSearchIndex(bundle) : undefined;

  const out: LexiconItem[] = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];

    if (filter.deck !== "ALL" && item.t !== filter.deck) continue;

    if (filter.status !== "ALL") {
      const itemStatus: MasteryStatus = progress[item.id]?.status ?? "none";
      if (itemStatus !== filter.status) continue;
    }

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
