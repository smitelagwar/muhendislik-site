export type TtsEngineId = "local-neural" | "browser";

export type TtsAccent = "en-US" | "en-GB";
export type TtsSpeechLang = TtsAccent | "tr-TR";

export interface TtsEngineOption {
  id: TtsEngineId;
  label: string;
  shortBadge: string;
  description: string;
}

export interface TtsVoiceOption {
  id: string;
  label: string;
  shortName: string;
  tone: string;
  gender?: "F" | "M";
  /** Bölge/aksan kodu (ör. en-US, en-GB, tr-TR) */
  lang?: TtsSpeechLang;
  /** Kısa bölge etiketi (US, UK, TR) */
  regionTag?: "US" | "UK" | "TR";
  /** Yerel Nöral (Piper) modeli için yaklaşık boyut (MB) */
  sizeMb?: number;
  /** İndirmeden anında dinlenebilen gerçek Piper ses örneği */
  sampleUrl?: string;
}

export interface TtsDialogueTurn {
  speaker: string;
  text: string;
}

export const TTS_ENGINE_IDS: readonly TtsEngineId[] = [
  "local-neural",
  "browser",
];

/**
 * %100 çevrimdışı, kotasız ve API anahtarı gerektirmeyen Nöral Çevrimdışı
 * motoru varsayılan olarak seçilir; indirilmiş ses paketi yoksa sessizce
 * Cihaz Sesi yedeğine geçer.
 */
export const DEFAULT_TTS_ENGINE: TtsEngineId = "local-neural";
export const DEFAULT_TTS_VOICE = "auto";

export const DEFAULT_LOCAL_NEURAL_US_VOICE = "en_US-lessac-medium";
export const DEFAULT_LOCAL_NEURAL_GB_VOICE = "en_GB-alba-medium";
export const DEFAULT_LOCAL_NEURAL_TR_VOICE = "tr_TR-dfki-medium";

export const TTS_ENGINES: readonly TtsEngineOption[] = [
  {
    id: "local-neural",
    label: "Nöral Çevrimdışı",
    shortBadge: "AI · İnternetsiz",
    description: "Cihaz içi doğal yapay zekâ sesleri · Kotasız",
  },
  {
    id: "browser",
    label: "Cihaz Sesi",
    shortBadge: "Kurulumsuz",
    description: "Telefon ve tarayıcı sesleri · İndirme gerektirmez",
  },
];

export const LOCAL_NEURAL_VOICES: readonly TtsVoiceOption[] = [
  {
    id: "auto",
    label: "Otomatik",
    shortName: "Otomatik",
    tone: "Seçili aksana göre indirilen ses",
    sizeMb: 63,
  },
  {
    id: "en_US-lessac-medium",
    label: "Lessac (US)",
    shortName: "Lessac",
    tone: "Net ve doğal stüdyo",
    gender: "F",
    lang: "en-US",
    regionTag: "US",
    sizeMb: 63,
    sampleUrl: "/voice-samples/en_US-lessac-medium.mp3",
  },
  {
    id: "en_US-ryan-medium",
    label: "Ryan (US)",
    shortName: "Ryan",
    tone: "Tok ve akıcı",
    gender: "M",
    lang: "en-US",
    regionTag: "US",
    sizeMb: 63,
    sampleUrl: "/voice-samples/en_US-ryan-medium.mp3",
  },
  {
    id: "en_US-hfc_female-medium",
    label: "Clara (US)",
    shortName: "Clara",
    tone: "Sıcak ve yumuşak",
    gender: "F",
    lang: "en-US",
    regionTag: "US",
    sizeMb: 63,
    sampleUrl: "/voice-samples/en_US-hfc_female-medium.mp3",
  },
  {
    id: "en_US-joe-medium",
    label: "Joe (US)",
    shortName: "Joe",
    tone: "Dengeli ve anlaşılır",
    gender: "M",
    lang: "en-US",
    regionTag: "US",
    sizeMb: 63,
    sampleUrl: "/voice-samples/en_US-joe-medium.mp3",
  },
  {
    id: "en_GB-alba-medium",
    label: "Alba (UK)",
    shortName: "Alba",
    tone: "Berrak İngiliz aksanı",
    gender: "F",
    lang: "en-GB",
    regionTag: "UK",
    sizeMb: 63,
    sampleUrl: "/voice-samples/en_GB-alba-medium.mp3",
  },
  {
    id: "en_GB-alan-medium",
    label: "Alan (UK)",
    shortName: "Alan",
    tone: "Klasik İngiliz aksanı",
    gender: "M",
    lang: "en-GB",
    regionTag: "UK",
    sizeMb: 63,
    sampleUrl: "/voice-samples/en_GB-alan-medium.mp3",
  },
];

export const DOWNLOADABLE_LOCAL_NEURAL_VOICES: readonly TtsVoiceOption[] =
  LOCAL_NEURAL_VOICES.filter((v) => v.id !== "auto");

export const LOCAL_NEURAL_TR_VOICES: readonly TtsVoiceOption[] = [
  {
    id: "tr_TR-dfki-medium",
    label: "DFKI (Türkçe)",
    shortName: "DFKI",
    tone: "Net ve doğal stüdyo",
    gender: "M",
    lang: "tr-TR",
    regionTag: "TR",
    sizeMb: 63,
    sampleUrl: "/voice-samples/tr_TR-dfki-medium.mp3",
  },
  {
    id: "tr_TR-fahrettin-medium",
    label: "Fahrettin (Türkçe)",
    shortName: "Fahrettin",
    tone: "Tok ve akıcı anlatım",
    gender: "M",
    lang: "tr-TR",
    regionTag: "TR",
    sizeMb: 63,
    sampleUrl: "/voice-samples/tr_TR-fahrettin-medium.mp3",
  },
  {
    id: "tr_TR-fettah-medium",
    label: "Fettah (Türkçe)",
    shortName: "Fettah",
    tone: "Sıcak ve dengeli ton",
    gender: "M",
    lang: "tr-TR",
    regionTag: "TR",
    sizeMb: 63,
    sampleUrl: "/voice-samples/tr_TR-fettah-medium.mp3",
  },
];

export const ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES: readonly TtsVoiceOption[] = [
  ...DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  ...LOCAL_NEURAL_TR_VOICES,
];

export const TTS_PREVIEW_SINGLE_TEXT =
  "I'm burned out — I really need to get away for a few days.";

export const TTS_PREVIEW_TURKISH_TEXT =
  "Sakin ol, düzenli pratikle İngilizceyi akıcı şekilde öğrenebilirsin.";

export function isTtsEngineId(value: unknown): value is TtsEngineId {
  return value === "local-neural" || value === "browser";
}

export function getPresetVoicesForEngine(
  engine: TtsEngineId
): readonly TtsVoiceOption[] {
  if (engine === "local-neural") {
    return LOCAL_NEURAL_VOICES;
  }
  return [];
}

export function getDefaultVoiceForEngine(_engine: TtsEngineId): string {
  void _engine;
  return "auto";
}

export function resolveVoiceForEngine(
  engine: TtsEngineId,
  voice: string | undefined
): string {
  const clean = typeof voice === "string" ? voice.trim() : "";
  if (engine === "local-neural") {
    const match = LOCAL_NEURAL_VOICES.find((v) => v.id === clean);
    return match ? match.id : "auto";
  }
  return clean || "auto";
}

export function getVoiceSampleUrl(voiceId: string): string | null {
  const match = ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES.find(
    (v) => v.id === voiceId
  );
  return match?.sampleUrl ?? null;
}

export function getLocalNeuralVoiceMeta(voiceId: string): TtsVoiceOption | null {
  return (
    ALL_DOWNLOADABLE_LOCAL_NEURAL_VOICES.find((v) => v.id === voiceId) ?? null
  );
}

export function summarizeDownloadedVoices(storedVoiceIds: readonly string[]): {
  count: number;
  englishCount: number;
  turkishCount: number;
  estimatedMb: number;
} {
  let englishCount = 0;
  let turkishCount = 0;
  let estimatedMb = 0;

  for (const id of storedVoiceIds) {
    const meta = getLocalNeuralVoiceMeta(id);
    if (!meta) continue;
    estimatedMb += meta.sizeMb ?? 63;
    if (meta.lang === "tr-TR") {
      turkishCount += 1;
    } else {
      englishCount += 1;
    }
  }

  return {
    count: englishCount + turkishCount,
    englishCount,
    turkishCount,
    estimatedMb,
  };
}

/**
 * Yerel Nöral (Piper) motorunda "auto" seçiliyse hedef aksana ve cihazda
 * indirilmiş ses paketlerine göre en uygun gerçek model kimliğini döndürür.
 */
export function resolveLocalNeuralVoiceId(
  voice: string | undefined,
  accent: TtsAccent,
  storedVoices: readonly string[] = []
): string {
  const normalized = resolveVoiceForEngine("local-neural", voice);
  if (normalized !== "auto") {
    return normalized;
  }

  const preferred =
    accent === "en-GB"
      ? DEFAULT_LOCAL_NEURAL_GB_VOICE
      : DEFAULT_LOCAL_NEURAL_US_VOICE;

  if (storedVoices.includes(preferred)) {
    return preferred;
  }

  const prefix = accent === "en-GB" ? "en_GB-" : "en_US-";
  const sameAccentStored = storedVoices.find((id) => id.startsWith(prefix));
  if (sameAccentStored) {
    return sameAccentStored;
  }

  const anySupportedStored = storedVoices.find((id) =>
    DOWNLOADABLE_LOCAL_NEURAL_VOICES.some((v) => v.id === id)
  );
  if (anySupportedStored) {
    return anySupportedStored;
  }

  return preferred;
}

/**
 * Yerel Nöral (Piper) Türkçe ses kimliğini doğrular; tercih geçersizse cihazda
 * indirilmiş Türkçe modele veya varsayılan DFKI (tr_TR-dfki-medium) sesine döner.
 */
export function resolveLocalNeuralTurkishVoiceId(
  voice: string | undefined,
  storedVoices: readonly string[] = []
): string {
  const clean = typeof voice === "string" ? voice.trim() : "";
  if (LOCAL_NEURAL_TR_VOICES.some((v) => v.id === clean)) {
    return clean;
  }
  if (storedVoices.includes(DEFAULT_LOCAL_NEURAL_TR_VOICE)) {
    return DEFAULT_LOCAL_NEURAL_TR_VOICE;
  }
  const anyStoredTr = storedVoices.find((id) =>
    LOCAL_NEURAL_TR_VOICES.some((v) => v.id === id)
  );
  if (anyStoredTr) {
    return anyStoredTr;
  }
  return DEFAULT_LOCAL_NEURAL_TR_VOICE;
}
