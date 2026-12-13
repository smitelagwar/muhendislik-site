import { getDeckMeta } from "./deck";
import { getLocalNeuralVoiceMeta } from "./tts-catalog";
import type {
  DeckId,
  EnglishSettings,
  ProgressRecord,
  ThemeMode,
} from "./types";

export type SettingsCategoryId =
  | "deck"
  | "general"
  | "study"
  | "audio"
  | "listening"
  | "data";

export type SettingsRoute = "root" | SettingsCategoryId;

export interface SettingsNavState {
  stack: SettingsRoute[];
  direction: 1 | -1;
}

export interface SettingsCategoryMeta {
  id: SettingsCategoryId;
  title: string;
  shortTitle: string;
  description: string;
}

export interface SettingsSearchEntry {
  id: string;
  label: string;
  subtitle: string;
  category: SettingsCategoryId;
  voiceTab?: "en" | "tr";
  requiresActiveDeck?: boolean;
  keywords: readonly string[];
}

export interface SettingsSummaryInput {
  settings: EnglishSettings;
  activeDeck: DeckId | null;
  storedLocalVoices: readonly string[];
  lexiconOfflineReady: boolean;
  audioCacheCount: number;
  audioCacheBytes: number;
  knownCount: number;
  unknownCount: number;
  grammarCompletedUnits?: number;
  grammarSolvedExercises?: number;
  audioQuizAnswered?: number;
}

export interface SettingsProgressStats {
  knownCount: number;
  unknownCount: number;
  reviewedCount: number;
}

export const SETTINGS_CATEGORIES: Record<
  SettingsCategoryId,
  SettingsCategoryMeta
> = {
  deck: {
    id: "deck",
    title: "Aktif Deste",
    shortTitle: "Deste",
    description: "Harfe atla veya desteyi baştan başlat",
  },
  general: {
    id: "general",
    title: "Genel & Görünüm",
    shortTitle: "Genel",
    description: "Tema, örnek cümle düzeni ve okuma rehberi",
  },
  study: {
    id: "study",
    title: "Çalışma & Kartlar",
    shortTitle: "Çalışma",
    description: "Kart yönü, sıralama ve gösterim akışı",
  },
  audio: {
    id: "audio",
    title: "Ses & Telaffuz",
    shortTitle: "Ses",
    description: "Nöral ses paketleri, aksan, hız ve okuma",
  },
  listening: {
    id: "listening",
    title: "Dinleme Modu",
    shortTitle: "Dinleme",
    description: "Ellersiz tekrar, bekleme süresi ve Türkçe ses",
  },
  data: {
    id: "data",
    title: "İlerleme & Veri",
    shortTitle: "Veri",
    description: "Yerel öğrenme özeti, çevrimdışı depolama ve sıfırlama",
  },
};

export const MAIN_SETTINGS_CATEGORY_ORDER: readonly SettingsCategoryId[] = [
  "general",
  "study",
  "audio",
  "listening",
  "data",
];

export const SETTINGS_SEARCH_ENTRIES: readonly SettingsSearchEntry[] = [
  {
    id: "theme",
    label: "Tema (Sistem / Açık / Koyu)",
    subtitle: "Görünüm modunu seçin",
    category: "general",
    keywords: [
      "tema",
      "gorunum",
      "koyu",
      "karanlik",
      "acik",
      "aydinlik",
      "sistem",
      "dark",
      "light",
      "renk",
    ],
  },
  {
    id: "sentence-layout",
    label: "Örnek cümle düzeni",
    subtitle: "Yatay slayt veya dikey liste",
    category: "general",
    keywords: [
      "ornek",
      "cumle",
      "duzen",
      "slayt",
      "yatay",
      "dikey",
      "liste",
      "karusel",
    ],
  },
  {
    id: "reading-guide",
    label: "Cümle okuma rehberi",
    subtitle: "Renkli yapı vurgulama ve canlı ses takibi",
    category: "general",
    keywords: [
      "okuma",
      "rehber",
      "renkli",
      "takip",
      "vurgulama",
      "xray",
      "kalip",
    ],
  },
  {
    id: "haptics",
    label: "Dokunsal titreşim",
    subtitle: "Kart kaydırma, sekme geçişi ve alıştırmalarda hafif titreşim",
    category: "general",
    keywords: [
      "titresim",
      "dokunsal",
      "haptic",
      "vibrate",
      "geri bildirim",
      "mobil",
    ],
  },
  {
    id: "direction",
    label: "Kart yönü",
    subtitle: "EN → TR veya TR → EN çalışma yönü",
    category: "study",
    keywords: ["kart", "yon", "en", "tr", "ingilizce", "turkce", "ceviri"],
  },
  {
    id: "order",
    label: "Kart sırası",
    subtitle: "Sıralı veya karışık deste akışı",
    category: "study",
    keywords: ["sira", "sirali", "karisik", "shuffle", "rastgele", "kart"],
  },
  {
    id: "reveal-immediate",
    label: "Anlamı hemen göster",
    subtitle: "Kart açıldığında Türkçe anlamı doğrudan göster",
    category: "study",
    keywords: ["anlam", "hemen", "goster", "acik", "kart", "on yuz"],
  },
  {
    id: "skip-known",
    label: "Bildiklerimi atla",
    subtitle: "Bildiğim işaretli kelimeleri destede gizle",
    category: "study",
    keywords: ["bildiklerim", "atla", "gizle", "tekrar", "ogrendiklerim"],
  },
  {
    id: "tts-engine",
    label: "Ses motoru & çevrimdışı nöral sesler",
    subtitle: "Nöral çevrimdışı Piper sesleri veya cihaz sesi",
    category: "audio",
    voiceTab: "en",
    keywords: [
      "ses",
      "motor",
      "noral",
      "ai",
      "piper",
      "cihaz",
      "telaffuz",
      "indir",
      "tts",
    ],
  },
  {
    id: "turkish-voices",
    label: "Türkçe nöral sesler",
    subtitle: "Dinleme modu için Türkçe AI sesi indir ve seç",
    category: "audio",
    voiceTab: "tr",
    keywords: [
      "turkce",
      "tr",
      "ses",
      "indir",
      "fahrettin",
      "fettah",
      "dfki",
      "telaffuz",
    ],
  },
  {
    id: "accent",
    label: "Aksan (US / UK)",
    subtitle: "Amerikan veya İngiliz İngilizcesi telaffuzu",
    category: "audio",
    voiceTab: "en",
    keywords: ["aksan", "us", "uk", "amerikan", "ingiliz", "telaffuz"],
  },
  {
    id: "speech-rate",
    label: "Dinleme hızı",
    subtitle: "0.75× yavaş veya 1× normal konuşma hızı",
    category: "audio",
    keywords: ["hiz", "yavas", "normal", "0.75", "1x", "konusma"],
  },
  {
    id: "auto-speak",
    label: "Otomatik seslendir",
    subtitle: "Yeni kart açıldığında İngilizce kelimeyi oku",
    category: "audio",
    keywords: ["otomatik", "seslendir", "oku", "kart", "ses"],
  },
  {
    id: "listening-mode",
    label: "Dinleme modu",
    subtitle: "Kartlar eller serbest otomatik seslendirilsin",
    category: "listening",
    keywords: [
      "dinleme",
      "modu",
      "ellersiz",
      "otomatik",
      "bekleme",
      "suresi",
      "saniye",
    ],
  },
  {
    id: "listening-turkish",
    label: "Türkçe anlamı ve örnek cümleyi seslendir",
    subtitle: "Dinleme modunda okunan adımları özelleştir",
    category: "listening",
    keywords: ["dinleme", "turkce", "anlam", "ornek", "cumle", "oku"],
  },
  {
    id: "section-jump",
    label: "Harfe veya bölüme atla",
    subtitle: "Aktif destede hızlı konum değiştir",
    category: "deck",
    requiresActiveDeck: true,
    keywords: ["harf", "bolum", "atla", "git", "deste", "konum"],
  },
  {
    id: "restart-deck",
    label: "Desteyi baştan başlat / karıştır",
    subtitle: "Aktif destede başa dön",
    category: "deck",
    requiresActiveDeck: true,
    keywords: ["bastan", "basla", "karistir", "deste", "yeniden"],
  },
  {
    id: "offline-storage",
    label: "Çevrimdışı sözlük & ses önbelleği",
    subtitle: "Cihazdaki verileri ve önbelleği yönet",
    category: "data",
    keywords: [
      "cevrimdisi",
      "offline",
      "onbellek",
      "cache",
      "temizle",
      "depolama",
      "veri",
      "sozluk",
    ],
  },
  {
    id: "pwa-install",
    label: "Uygulamayı cihaza yükle",
    subtitle: "Ana ekrana ekle ve tam ekran kullan",
    category: "data",
    keywords: ["uygulama", "yukle", "kur", "pwa", "ana ekran", "cihaz"],
  },
  {
    id: "reset-cards",
    label: "Kart ilerlemesini sıfırla",
    subtitle: "Kelime işaretlemelerini ve deste konumlarını temizle",
    category: "data",
    keywords: [
      "kart",
      "kartlar",
      "sozluk",
      "kelime",
      "deste",
      "sifirla",
      "sil",
      "temizle",
      "ilerleme",
      "reset",
    ],
  },
  {
    id: "reset-grammar",
    label: "Gramer ilerlemesini sıfırla",
    subtitle: "Okunan üniteleri, çözülen alıştırmaları ve zayıf soruları temizle",
    category: "data",
    keywords: [
      "gramer",
      "grammar",
      "dilbilgisi",
      "unite",
      "alistirma",
      "yol haritasi",
      "sifirla",
      "sil",
      "temizle",
      "ilerleme",
      "reset",
    ],
  },
  {
    id: "reset-audio-quiz",
    label: "Duy ve Seç istatistiklerini sıfırla",
    subtitle: "Dinleme testi soru sayısını ve en iyi seriyi temizle",
    category: "data",
    keywords: [
      "duy ve sec",
      "duy",
      "sec",
      "quiz",
      "test",
      "seri",
      "istatistik",
      "sifirla",
      "sil",
      "temizle",
      "reset",
    ],
  },
  {
    id: "reset-progress",
    label: "Tüm ilerlemeyi sıfırla",
    subtitle: "Kartlar, gramer ve Duy ve Seç verilerinin tamamını temizle",
    category: "data",
    keywords: [
      "tumu",
      "hepsi",
      "sifirla",
      "sil",
      "temizle",
      "ilerleme",
      "hesap",
      "veri",
      "reset",
    ],
  },
];

export function createInitialSettingsNav(): SettingsNavState {
  return { stack: ["root"], direction: 1 };
}

export function getCurrentSettingsRoute(
  state: SettingsNavState
): SettingsRoute {
  return state.stack[state.stack.length - 1] ?? "root";
}

export function getParentSettingsRoute(
  state: SettingsNavState
): SettingsRoute | null {
  if (state.stack.length <= 1) return null;
  return state.stack[state.stack.length - 2] ?? "root";
}

export function canGoBackSettings(state: SettingsNavState): boolean {
  return state.stack.length > 1;
}

export function pushSettingsCategory(
  state: SettingsNavState,
  category: SettingsCategoryId
): SettingsNavState {
  const current = getCurrentSettingsRoute(state);
  if (current === category) return state;
  const existingIdx = state.stack.indexOf(category);
  if (existingIdx !== -1) {
    return {
      stack: state.stack.slice(0, existingIdx + 1),
      direction: -1,
    };
  }
  return {
    stack: [...state.stack, category],
    direction: 1,
  };
}

export function popSettingsCategory(state: SettingsNavState): SettingsNavState {
  if (state.stack.length <= 1) return state;
  return {
    stack: state.stack.slice(0, -1),
    direction: -1,
  };
}

export function getSettingsRouteTitle(route: SettingsRoute): string {
  if (route === "root") return "Ayarlar";
  return SETTINGS_CATEGORIES[route].title;
}

export function getSettingsBackLabel(state: SettingsNavState): string {
  const parent = getParentSettingsRoute(state);
  if (!parent || parent === "root") return "Ayarlar";
  return SETTINGS_CATEGORIES[parent].shortTitle;
}

export function normalizeTurkishSearchText(value: string): string {
  return value
    .replace(/İ/g, "i")
    .replace(/I/g, "i")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/\s+/g, " ")
    .trim();
}

export function searchSettingsEntries(
  query: string,
  hasActiveDeck: boolean
): SettingsSearchEntry[] {
  const normalized = normalizeTurkishSearchText(query);
  if (!normalized) return [];
  const tokens = normalized.split(" ").filter(Boolean);

  return SETTINGS_SEARCH_ENTRIES.filter((entry) => {
    if (entry.requiresActiveDeck && !hasActiveDeck) return false;
    const categoryMeta = SETTINGS_CATEGORIES[entry.category];
    const haystack = normalizeTurkishSearchText(
      [
        entry.label,
        entry.subtitle,
        categoryMeta.title,
        ...entry.keywords,
      ].join(" ")
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

export function computeSettingsProgressStats(
  progress?: Record<string, ProgressRecord>
): SettingsProgressStats {
  if (!progress) {
    return { knownCount: 0, unknownCount: 0, reviewedCount: 0 };
  }
  let knownCount = 0;
  let unknownCount = 0;
  for (const record of Object.values(progress)) {
    if (record.status === "biliyorum") knownCount += 1;
    else if (record.status === "bilmiyorum") unknownCount += 1;
  }
  return {
    knownCount,
    unknownCount,
    reviewedCount: knownCount + unknownCount,
  };
}

function formatThemeLabel(theme: ThemeMode): string {
  if (theme === "dark") return "Koyu tema";
  if (theme === "light") return "Açık tema";
  return "Sistem teması";
}

function formatReadingGuideLabel(
  mode: EnglishSettings["sentenceReadingMode"]
): string {
  if (mode === "color-sync") return "Renkli + Takip";
  if (mode === "sync-only") return "Takip";
  return "Rehber kapalı";
}

export function buildSettingsCategorySummaries(
  input: SettingsSummaryInput
): Record<SettingsCategoryId, string> {
  const { settings, activeDeck, storedLocalVoices } = input;

  // 1. Active Deck
  const deckMeta = activeDeck ? getDeckMeta(activeDeck) : null;
  const deckSummary = deckMeta
    ? `${deckMeta.shortLabel} · ${settings.order === "shuffle" ? "Karışık sıra" : "Sıralı akış"}`
    : "Harfe atla veya baştan başla";

  // 2. General & Appearance
  const layoutShort =
    settings.exampleLayout === "carousel" ? "Yatay slayt" : "Dikey liste";
  const generalSummary = `${formatThemeLabel(settings.theme)} · ${layoutShort} · ${formatReadingGuideLabel(settings.sentenceReadingMode)}`;

  // 3. Study & Cards
  const dirShort = settings.direction === "en-tr" ? "EN → TR" : "TR → EN";
  const orderShort = settings.order === "shuffle" ? "Karışık" : "Sıralı";
  const studyExtras: string[] = [];
  if (settings.revealImmediate) studyExtras.push("Hemen göster");
  if (settings.skipKnown) studyExtras.push("Bildiklerimi atla");
  const studySummary = [dirShort, orderShort, ...studyExtras].join(" · ");

  // 4. Audio & Pronunciation
  const engineShort =
    settings.ttsEngine === "local-neural" ? "Nöral" : "Cihaz Sesi";
  const accentShort = settings.accent === "en-GB" ? "UK" : "US";
  const rateShort = settings.rate <= 0.8 ? "0.75×" : "1×";
  const activeNeuralVoice =
    settings.ttsEngine === "local-neural" &&
    storedLocalVoices.includes(settings.ttsVoice)
      ? getLocalNeuralVoiceMeta(settings.ttsVoice)?.shortName
      : null;
  const audioParts = activeNeuralVoice
    ? [activeNeuralVoice, accentShort, rateShort]
    : [engineShort, accentShort, rateShort];
  if (settings.autoSpeak) audioParts.push("Oto oku");
  const audioSummary = audioParts.join(" · ");

  // 5. Listening Mode
  let listeningSummary = "Kapalı · Ellersiz tekrar";
  if (settings.listeningMode) {
    const parts = ["Açık", `${settings.listeningPauseSec} sn`];
    if (settings.listeningSpeakTurkish && settings.listeningSpeakExample) {
      parts.push("TR + Cümle");
    } else if (settings.listeningSpeakTurkish) {
      parts.push("TR anlam");
    } else if (settings.listeningSpeakExample) {
      parts.push("Örnek cümle");
    } else {
      parts.push("Yalnızca EN");
    }
    listeningSummary = parts.join(" · ");
  }

  // 6. Progress & Data
  const dataParts: string[] = [];
  if (input.knownCount > 0) {
    dataParts.push(`${input.knownCount.toLocaleString("tr-TR")} bilinen`);
  }
  if ((input.grammarCompletedUnits ?? 0) > 0) {
    dataParts.push(`${input.grammarCompletedUnits} gramer ünitesi`);
  } else if ((input.grammarSolvedExercises ?? 0) > 0) {
    dataParts.push(`${input.grammarSolvedExercises} gramer sorusu`);
  }
  if (storedLocalVoices.length > 0) {
    dataParts.push(`${storedLocalVoices.length} ses paketi`);
  }
  dataParts.push(
    input.lexiconOfflineReady ? "Çevrimdışı hazır" : "Önbellek hazırlanıyor"
  );
  const dataSummary = dataParts.join(" · ");

  return {
    deck: deckSummary,
    general: generalSummary,
    study: studySummary,
    audio: audioSummary,
    listening: listeningSummary,
    data: dataSummary,
  };
}
