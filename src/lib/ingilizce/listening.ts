import type {
  CardDirection,
  LexiconItem,
  ListeningPauseSec,
} from "./types";

export type ListeningSpeakPhase = "word" | "meaning" | "example";

export type ListeningStep =
  | {
      type: "speak";
      text: string;
      phase: ListeningSpeakPhase;
      lang: "en" | "tr";
    }
  | { type: "wait"; ms: number; phase: "think" | "reveal" | "gap" }
  | { type: "reveal" };

export interface ListeningPlanOptions {
  direction: CardDirection;
  revealImmediate: boolean;
  pauseSec: ListeningPauseSec;
  speakExample: boolean;
  /** Türkçe anlamı da seslendir (varsayılan: true → İngilizce kelime · Türkçe anlam · İngilizce cümle) */
  speakTurkish?: boolean;
}

/**
 * Sözlükteki Türkçe anlam metnini sesli okuma için doğal ve akıcı hale getirir:
 * - Parantez içi tüm teknik kısaltmaları, alan etiketlerini ve İngilizce örnek
 *   notlarını temizler (ör. "(mec.)", "(after lunch: öğle yemeğinden sonra)")
 * - Türkçe kısaltmaları ("vb.", "vs.", "ör.", "İng.") okunabilir tam biçimine açar
 * - Üç nokta ("…"), ok ("→") ve ek tirelerini temizler
 * - "/" ve ";" ayırıcılarını doğal virgül duraklarına dönüştürür
 * - Çok uzun eşanlamlı listelerini ilk 3 temel anlamla sınırlar
 */
export function formatTurkishMeaningForSpeech(rawTr: string | undefined): string {
  if (!rawTr) return "";

  let withoutParens = rawTr;
  while (/\([^()]*\)/.test(withoutParens)) {
    withoutParens = withoutParens.replace(/\([^()]*\)/g, " ");
  }

  // Tüm anlam parantez içindeyse boş dönmemek için parantez işaretlerini aç.
  const base = withoutParens.replace(/[.,;:/\s-]+/g, "").trim()
    ? withoutParens
    : rawTr.replace(/[()]/g, " ");

  const cleaned = base
    .replace(/\.\s*Yaygın\s+[^:]+:\s*/gi, ", ")
    .replace(/(^|[\s,(])vb\./gi, "$1ve benzeri")
    .replace(/(^|[\s,(])vs\./gi, "$1vesaire")
    .replace(/(^|[\s,(])ör(?:n)?\./gi, "$1örneğin")
    .replace(/(^|[\s,(])(?:İng|ing)\./g, "$1İngilizce")
    .replace(/\.{3}|…/g, " ")
    .replace(/[→←=]+/g, ", ")
    .replace(/(^|[\s,;])-(?=[a-zA-ZçğıöşüÇĞİÖŞÜ])/g, "$1")
    .replace(/[;/]+/g, ", ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/(?:,\s*){2,}/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/^[,.\s]+|[,.\s]+$/g, "")
    .trim();

  if (!cleaned) return "";

  const parts = cleaned
    .split(",")
    .map((part) => part.replace(/^[-.\s]+|[-.\s]+$/g, "").trim())
    .filter(Boolean);

  if (parts.length === 0) return "";

  const selected: string[] = [];
  let charCount = 0;
  for (const part of parts) {
    if (selected.length >= 3) break;
    if (selected.length > 0 && charCount + part.length > 85) break;
    selected.push(part);
    charCount += part.length + 2;
  }

  return selected.join(", ");
}

/**
 * Eller serbest dinleme modu için tek bir kartın adım dizisini saf olarak üretir.
 * - EN → TR (varsayılan): İngilizce kelime → kısa düşünme payı → anlamı aç → Türkçe anlamı oku → İngilizce örnek cümle → geç
 * - TR → EN: Türkçe anlamı oku → düşünme payı (İngilizce spoiler yok) → İngilizceyi aç → İngilizce kelime → İngilizce örnek cümle → geç
 * - revealImmediate açıksa: İngilizce kelime → Türkçe anlam → İngilizce örnek cümle → bekle
 */
export function buildListeningPlan(
  item: Pick<LexiconItem, "w" | "ex"> & { tr?: string },
  opts: ListeningPlanOptions
): ListeningStep[] {
  const thinkMs = opts.pauseSec * 1000;
  const speakTurkish = opts.speakTurkish ?? true;
  const turkishText = speakTurkish ? formatTurkishMeaningForSpeech(item.tr) : "";
  const exampleText = opts.speakExample ? item.ex?.trim() ?? "" : "";
  const steps: ListeningStep[] = [];

  if (opts.revealImmediate) {
    steps.push({ type: "speak", text: item.w, phase: "word", lang: "en" });
    if (turkishText) {
      steps.push({ type: "wait", ms: 420, phase: "gap" });
      steps.push({
        type: "speak",
        text: turkishText,
        phase: "meaning",
        lang: "tr",
      });
    }
    if (exampleText) {
      steps.push({ type: "wait", ms: 480, phase: "gap" });
      steps.push({
        type: "speak",
        text: exampleText,
        phase: "example",
        lang: "en",
      });
    }
    steps.push({ type: "wait", ms: thinkMs, phase: "reveal" });
    return steps;
  }

  if (opts.direction === "tr-en") {
    // Önce Türkçe yüz görünürken Türkçe anlamı oku, ardından düşünme payı (İngilizce spoiler yok)
    if (turkishText) {
      steps.push({
        type: "speak",
        text: turkishText,
        phase: "meaning",
        lang: "tr",
      });
    }
    steps.push({ type: "wait", ms: thinkMs, phase: "think" });
    steps.push({ type: "reveal" });
    steps.push({ type: "speak", text: item.w, phase: "word", lang: "en" });
    if (exampleText) {
      steps.push({ type: "wait", ms: 480, phase: "gap" });
      steps.push({
        type: "speak",
        text: exampleText,
        phase: "example",
        lang: "en",
      });
    }
    steps.push({ type: "wait", ms: 1500, phase: "reveal" });
    return steps;
  }

  // EN → TR (varsayılan): İngilizce kelime → düşünme payı → anlamı aç → Türkçe anlam → İngilizce cümle → geç
  steps.push({ type: "speak", text: item.w, phase: "word", lang: "en" });
  steps.push({ type: "wait", ms: thinkMs, phase: "think" });
  steps.push({ type: "reveal" });
  if (turkishText) {
    steps.push({ type: "wait", ms: 260, phase: "gap" });
    steps.push({
      type: "speak",
      text: turkishText,
      phase: "meaning",
      lang: "tr",
    });
  }
  if (exampleText) {
    steps.push({ type: "wait", ms: 450, phase: "gap" });
    steps.push({
      type: "speak",
      text: exampleText,
      phase: "example",
      lang: "en",
    });
    steps.push({ type: "wait", ms: 1500, phase: "reveal" });
  } else {
    steps.push({ type: "wait", ms: 1800, phase: "reveal" });
  }

  return steps;
}

/**
 * Web Speech API desteklenmiyorsa veya ses motoru sessiz düşerse
 * kartın takılı kalmaması için tahmini okuma süresini (ms) hesaplar.
 */
export function estimateSpeechDurationMs(text: string, rate: number): number {
  const safeRate = Math.min(2, Math.max(0.5, rate || 1));
  const wordCount = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const rawMs = Math.round(((Math.max(1, wordCount) / 2.6) * 1000) / safeRate);
  return Math.min(3600, Math.max(900, rawMs));
}

/**
 * Bazı mobil tarayıcılarda `utterance.onend` tetiklenmezse
 * otomatik oynatmanın donmaması için üst zaman aşımı süresi (ms).
 */
export function getSpeechSafetyTimeoutMs(text: string, rate: number): number {
  const est = estimateSpeechDurationMs(text, rate);
  return Math.min(14000, Math.max(4500, est * 3));
}
